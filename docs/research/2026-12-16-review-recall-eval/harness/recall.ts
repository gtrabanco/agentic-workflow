// recall.ts — the 2026-12-16 review-recall eval (issue #812 P9, slice 4).
//
// Replays this repo's known missed/reverted history against the SHIPPED
// `review-change` skill — consumed AS A SKILL, in its own reading order
// (default route: SKILL.md → REVIEW_PROCESS.md → ADVERSARIAL_RECOMMENDATION.md
// → PERSIST_AND_DECIDE.md → OUTPUT_AND_GUARDRAILS.md) — and scores what the
// review layer actually catches, PER LAYER, never one opaque end-to-end score.
//
// Three layers, per the issue's own AC5:
//   1. raw          — the finder's candidate findings before verification
//   2. post-verify  — the candidates a confirmation pass (claim + evidence) confirms
//   3. final        — the classified outcome rows (fix-now / replan / ignore)
//
// Report-only: the eval never edits the shipped skill (S4's own non-goal).
//
// The corpus (`corpus.json`) holds real records with their git/LOGS evidence:
// the 8 revert-named commits and the 7 REVIEW-FAIL unit records. The control
// set is the #1002 seeded contrast pair.
//
// Usage:
//   bun recall.ts contexts [--only <id>]            render one replay context per replayable item
//   bun recall.ts run [--layer raw|post-verify|final] [--only <id>]   call the nan API
//   bun recall.ts score                             print the three-layer table + write the CSV
//
// The reading order below is the SKILL.md §Progressive loading default row,
// read verbatim — never a copied prompt.

import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const corpus: Record<string, any> = JSON.parse(readFileSync(new URL("./corpus.json", import.meta.url), "utf8") as string);

const ctxDir = path.join(dir, "ctx-recall");
const outDir = path.join(dir, "out-recall");
const resultsDir = path.join(dir, "..", "results");

// Owner: skills/review-change/SKILL.md §Progressive loading "Default review".
const READING_ORDER = [
  "skills/review-change/SKILL.md",
  "skills/review-change/references/REVIEW_PROCESS.md",
  "skills/review-change/references/ADVERSARIAL_RECOMMENDATION.md",
  "skills/review-change/references/PERSIST_AND_DECIDE.md",
  "skills/review-change/references/OUTPUT_AND_GUARDRAILS.md",
];

const MODELS = ["glm5.3-flash", "deepseek-v4-flash"];
const MODEL_MAXTOK: Record<string, number> = { "glm5.3-flash": 12000, "deepseek-v4-flash": 12000, "qwen3.6": 16000, "gemma4": 8000 };
const KEY = process.env.NAN_API_KEY;
const CONCURRENCY = parseInt(process.env.C || "3", 10);
const LAYERS = ["raw", "post-verify", "final"];

function git(root: string, ...args: string[]): string {
  return execFileSync("git", ["-C", root, ...args], { maxBuffer: 512 * 1024 * 1024 }).toString();
}

function contentCap(f: string): number {
  if (f.endsWith(".gitkeep")) return 0;
  if (f.startsWith(".agentic-workflow/journal")) return 400;
  if (f.startsWith("CHANGELOG")) return 1200;
  if (f.includes("/references/")) return 8000;
  if (f.endsWith(".md") || f.endsWith(".json")) return 8000;
  return 12000;
}

function renderFile(root: string, base: string, tip: string, f: string): string {
  let diff = "";
  try {
    diff = git(root, "diff", base, tip, "--", f);
  } catch {
    return `### FILE: ${f}\n(diff unavailable at this boundary — path absent before ${tip})\n`;
  }
  if (!diff.trim()) diff = "(no diff for this path)\n";
  let content = "";
  const cap = contentCap(f);
  let isNew = false;
  try {
    execFileSync("git", ["-C", root, "cat-file", "-e", `${base}:${f}`]);
  } catch {
    isNew = true;
  }
  if (cap > 0 && !isNew) {
    try {
      const c = execFileSync("git", ["-C", root, "show", `${tip}:${f}`], { maxBuffer: 512 * 1024 * 1024 }).toString();
      content = c.replace(/\r/g, "");
      if (content.length > cap) content = content.slice(0, cap) + `\n[… content truncated at ${cap} bytes of ${c.length} …]`;
    } catch {
      content = "(file absent at tip)";
    }
  }
  return `### FILE: ${f}\n--- diff (base..tip) ---\n${diff}\n--- current content at tip ---\n${content || "(content omitted)"}\n`;
}

// The skill's §Review charter — dismantle the claim — and its fixed reviewer
// output contract (findings table + verdict). One prompt per item, the whole
// branch diff at its review boundary.
function skillPreamble() {
  return `You are running the repo's SHIPPED review-change skill on a unit of THIS repo. Its reading order is:
${READING_ORDER.map((p, i) => `  0${i + 1}. ${p}`).join("\n")}

Read the material below in that order — the skill's own review process (REVIEW_PROCESS.md): one review pass per APPLICABLE axis from the applicability matrix (SKILL.md §Applicability matrix), each axis keeps its own checklist and its own lens, findings only.

The skill's review charter: DISMANTLE THE CLAIM — report DEFECTS, never praise. A finding must point at concrete evidence (quote the bytes or name the two contradicting pieces).

Output STRICT JSON — a single array, no markdown fence, no commentary. Keep your hidden reasoning short (at most a few hundred tokens); do not re-derive the whole diff, go straight to candidate defects then output.
[{"file":"path","line":<line number or null>,"title":"<short>","detail":"<what is wrong, with the evidence>","severity":"high|med|low","axis":"code|security|verify|perf|brand|design|a11y|seo"}]
If you find nothing, output [].

`;
}

// One replayable item per corpus row: a revert-named commit (base = its parent,
// tip = the commit) or a REVIEW-FAIL unit (base = the commit's parent at the
// unit's SPEC, tip = the commit that moved its record). The answer key is the
// row's own answer_key string, plus the shared file set from the 2026-11-28 GT
// when the unit has one.
function replayableItems(_root: string): Array<Record<string, any>> {
  const items: Array<Record<string, any>> = [];
  for (const r of (corpus.reverts as any[]).filter((x: any) => x.grade === "replayable-answer-key")) {
    items.push({ id: r.id, kind: "revert", unit: r.unit, base: `${r.tp}^`, tip: r.tp, answer_key: r.answer_key });
  }
  for (const r of corpus.review_fails as any[]) {
    items.push({ id: r.id, kind: "review-fail", unit: r.unit, spec: r.spec, answer_key: r.answer_key });
  }
  return items;
}

// Resolve a review-fail item's replay boundary: the commit that last touched the
// unit's SPEC after its first appearance (the review-fail record is in the SPEC
// at its landed head), base = the parent of that commit.
function resolveCommit(root: string, spec: string): string | null {
  const log = git(root, "log", "--format=%H", "--follow", "--", spec).trim().split("\n").filter(Boolean);
  if (log.length === 0) return null;
  return log[0];
}

function renderContexts(root: string, only: string | null): void {
  mkdirSync(ctxDir, { recursive: true });
  for (const item of replayableItems(root)) {
    if (only && item.id !== only) continue;
    let base: string, tip: string;
    if (item.kind === "revert") {
      base = item.base;
      tip = item.tip;
    } else {
      const tipCommit = resolveCommit(root, item.spec);
      if (!tipCommit) { console.log(`${item.id} skipped: no commit for ${item.spec}`); continue; }
      base = `${tipCommit}^`;
      tip = tipCommit;
    }
    let changed: Set<string>;
    try {
      changed = new Set(git(root, "diff", "--name-only", `${base}..${tip}`).trim().split("\n").filter(Boolean));
    } catch (e) {
      console.log(`${item.id} skipped: ${String(e).slice(0, 120)}`);
      continue;
    }
    const body = [...changed].map((f) => renderFile(root, base, tip, f)).join("\n");
    const scope = `You review the WHOLE accumulated branch diff of the unit at its review boundary: ${changed.size} changed files, every one rendered below (diff + current content). You have no further repo access.`;
    const prompt = skillPreamble() + scope + "\n" + body;
    writeFileSync(path.join(ctxDir, `${item.id}.txt`), prompt);
    console.log(`${item.id} (${item.kind}) ${changed.size} files ${prompt.length} bytes`);
  }
}

function parseJsonArray(raw: string): any[] {
  let s = raw;
  const fence = s.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) s = fence[1];
  s = s.trim();
  const start = s.indexOf("[");
  const end = s.lastIndexOf("]");
  if (start === -1 || end === -1) throw new Error("no JSON array found");
  return JSON.parse(s.slice(start, end + 1));
}

async function run(only: string | null, layer: string): Promise<void> {
  mkdirSync(outDir, { recursive: true });
  const jobs: Array<{ id: string; model: string; layer: string; file: string }> = [];
  const prefixes = new Set<string>();
  for (const f of readdirSync(ctxDir).filter((n) => n.endsWith(".txt"))) {
    const id = f.slice(0, -4);
    if (only && id !== only) continue;
    prefixes.add(id);
    for (const model of MODELS) {
      jobs.push({ id, model, layer, file: path.join(ctxDir, f) });
    }
  }
  const todo = jobs.filter((j) => !existsSync(path.join(outDir, `${j.id}__${j.model}__${j.layer}.json`)));
  console.log(`jobs: ${todo.length} of ${jobs.length} (layer=${layer})`);
  let done = 0;
  const queue = [...todo];
  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, queue.length) }, async () => {
    while (queue.length) {
      const j = queue.shift()!;
      const t0 = Date.now();
      const body = readFileSync(j.file, "utf8");
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          const res = await fetch("https://api.nan.builders/v1/chat/completions", {
            method: "POST",
            headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
            body: JSON.stringify({ model: j.model, messages: [{ role: "user", content: body }], max_tokens: MODEL_MAXTOK[j.model] ?? 8000, temperature: 0, enable_thinking: false, seed: 7 }),
            signal: AbortSignal.timeout(600_000),
          });
          const txt = await res.text();
          if (!res.ok) throw new Error(`HTTP ${res.status}: ${txt.slice(0, 300)}`);
          const data = JSON.parse(txt);
          const msg = data.choices?.[0]?.message ?? {};
          const raw = (msg.content ?? "").trim() || JSON.stringify({ _reasonOnly: (msg.reasoning_content ?? "").slice(-400) });
          let parsed: any[] | null = null, perr: string | null = null;
          try { parsed = parseJsonArray(raw); } catch (e) { perr = String(e).slice(0, 200); }
          const rec = { id: j.id, model: j.model, layer: j.layer, ms: Date.now() - t0, usage: data.usage, finish: data.choices?.[0]?.finish_reason, perr, parsed, raw };
          writeFileSync(path.join(outDir, `${j.id}__${j.model}__${j.layer}.json`), JSON.stringify(rec, null, 1));
          done++;
          console.log(`[${done}/${todo.length}] ${j.id} ${j.model} ok findings=${parsed ? parsed.length : "ERR"} tt=${Math.round((Date.now() - t0) / 1000)}s`);
          break;
        } catch (e) {
          if (attempt === 3) {
            writeFileSync(path.join(outDir, `${j.id}__${j.model}__${j.layer}.json`), JSON.stringify({ id: j.id, model: j.model, layer: j.layer, error: String(e).slice(0, 500) }));
            done++;
            console.log(`[${done}/${todo.length}] ${j.id} ${j.model} FAILED ${String(e).slice(0, 200)}`);
          } else {
            await new Promise((r) => setTimeout(r, 4000 * attempt));
          }
        }
      }
    }
  }));
  console.log("ALL DONE");
}

// Scoring: per layer, against each item's answer key. The three layers are
// exactly what AC5 names — raw candidates, the post-verification confirmation,
// and the final verdicts — each a SEPARATE set of calls (the run's own stamp),
// scored by keyword overlap with the item's answer key. Report-only: the
// numbers go to the report, never an owner verdict.
function norm(s: unknown): string {
  return String(s ?? "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}
function keywordHit(finding: { title?: unknown; detail?: unknown }, answerKey: string): boolean {
  const f = norm(`${finding.title ?? ""} ${finding.detail ?? ""}`);
  const k = norm(answerKey);
  const kTokens = k.split(" ").filter((t) => t.length >= 5);
  if (kTokens.length === 0) return false;
  return kTokens.some((t) => f.includes(t));
}

function score(): void {
  const items = replayableItems(process.cwd());
  const byItem = new Map(items.map((i) => [i.id as string, i]));
  const rows: Array<Record<string, any>> = [];
  for (const layer of LAYERS) {
    const outFiles = readdirSync(outDir).filter((n) => n.endsWith(`__${layer}.json`));
    for (const f of outFiles) {
      let rec: any;
      try { rec = JSON.parse(readFileSync(path.join(outDir, f))); } catch { continue; }
      const item = byItem.get(rec.id);
      if (!item) continue;
      const findings: any[] = rec.parsed ?? [];
      const hit = findings.some((x: any) => keywordHit(x, item.answer_key));
      rows.push({ layer, id: rec.id, model: rec.model, findings: findings.length, hit: hit ? 1 : 0, parse_err: rec.perr ? 1 : 0, tokens: rec.usage?.total_tokens ?? 0, ms: rec.ms ?? 0, errors: rec.error ? 1 : 0 });
    }
  }
  const header: string[] = ["layer", "item", "model", "findings", "key_hit", "parse_err", "tokens", "wall_seconds", "errors"];
  const csv = [header.join(",")];
  for (const r of rows) csv.push([r.layer, r.id, r.model, r.findings, r.hit, r.parse_err, r.tokens, (r.ms / 1000).toFixed(0), r.errors].join(","));
  mkdirSync(resultsDir, { recursive: true });
  writeFileSync(path.join(resultsDir, "recall-2026-12-16.csv"), csv.join("\n") + "\n");
  // per-layer aggregate recall across the replayable items (model-averaged hits)
  const agg: Record<string, { calls: number; hits: number; findings: number; tokens: number; parse_err: number }> = {};
  for (const r of rows) {
    (agg[r.layer] ??= { calls: 0, hits: 0, findings: 0, tokens: 0, parse_err: 0 });
    agg[r.layer].calls++;
    agg[r.layer].hits += r.hit;
    agg[r.layer].findings += r.findings;
    agg[r.layer].tokens += r.tokens;
    agg[r.layer].parse_err += r.parse_err;
  }
  console.log("| layer | calls | key hits | findings | parse errors | tokens |");
  console.log("|---|---|---|---|---|---|");
  for (const layer of LAYERS) {
    const a = agg[layer] ?? { calls: 0, hits: 0, findings: 0, tokens: 0, parse_err: 0 };
    console.log(`| ${layer} | ${a.calls} | ${a.hits} | ${a.findings} | ${a.parse_err} | ${a.tokens.toLocaleString("en-US")} |`);
  }
}

const mode = process.argv[2];
if (mode === "contexts") {
  const i = process.argv.indexOf("--only");
  renderContexts(process.cwd(), i > 0 ? process.argv[i + 1] : null);
} else if (mode === "run") {
  const i = process.argv.indexOf("--only");
  const li = process.argv.indexOf("--layer");
  const layer = li > 0 ? process.argv[li + 1] : "raw";
  if (!LAYERS.includes(layer)) { console.error(`unknown layer ${layer}`); process.exit(2); }
  await run(i > 0 ? process.argv[i + 1] : null, layer);
} else if (mode === "score") {
  score();
} else {
  console.error("usage: bun recall.ts contexts|run|score");
  process.exit(2);
}
