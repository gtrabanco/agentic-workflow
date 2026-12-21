// campaign.ts — the 2026-12-16 review campaign (issue #812 P5: slices 7 + 8).
//
// Two questions, one dataset, the existing harness's semantics (see the
// 2026-11-28 run in ../README.md):
//
//   S7 (#836) — does delegating the four prose-reading review axes
//   (review-seo, review-a11y, review-brand, review-design) to a cheap model
//   match the strong solo reviewer inside the harness's scoring tolerance at
//   the cost drop?  The delegate arm is the same context with an
//   axis-restricted prompt (the four passes' checklist items, no other axis).
//
//   S8 (#839) — does the parallel form (N=2 independent reviewers, unioned)
//   lift recall over a single reviewer on a real repo unit?  Measure-first
//   before any ladder flip; nothing auto-runs.
//
// Both grids score against the committed ground truth (gt.json, the two real
// defect ledgers) by the same file-match semantics score.mjs owns — the arms
// read identical material and differ only in reader shape.
//
// Usage:
//   bun campaign.ts contexts <repoRoot>            render the campaign contexts
//   bun campaign.ts run [--only <id-substr>]       call the nan API into out-campaign/
//   bun campaign.ts score                          print the recall table + write the CSV
//
// The Nov-28 harness files (build-contexts.ts, run-reviews.ts, score.ts)
// stay the record of that session; this module reuses their config and gt.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const cfg: Record<string, any> = JSON.parse(readFileSync(new URL("./config.json", import.meta.url), "utf8") as string);
const gt: Record<string, any> = JSON.parse(readFileSync(new URL("./gt.json", import.meta.url), "utf8") as string);
const campaign: Record<string, any> = JSON.parse(readFileSync(new URL("./campaign.json", import.meta.url), "utf8") as string);

const ctxDir = path.join(dir, "ctx-campaign");
const outDir = path.join(dir, "out-campaign");
const resultsDir = path.join(dir, "..", "results");

const AXIS_PROMPT = `You are one review pass of the agentic-workflow repo's own delivery flow, restricted to FOUR PROSE-READING AXES: review-seo, review-a11y, review-brand, review-design. Report ONLY defects that belong to those axes — a page/route indexing or metadata defect (seo), an accessibility defect (keyboard, focus, contrast, semantics, ARIA, labels), a brand/copy defect (voice, terminology, honesty of claims, placeholders, error copy), or a UI/design defect (states, responsiveness, design-system reuse, i18n, hierarchy). Do not report code, security, performance, workflow or spec-drift defects — another pass owns those.

Severity: high (breaks a contract or a gate), med (a repair the unit must ship), low (note).
Report ONLY defects you can point at with concrete evidence (quote the bytes or name the two contradicting pieces). No style nits, no rephrasing suggestions, no praise.
Output STRICT JSON — a single array, no markdown fence, no commentary. Keep your hidden reasoning short (at most a few hundred tokens); do not re-derive the whole diff, go straight to candidate defects then output.
[{"file":"path","line":<line number or null>,"title":"<short>","detail":"<what is wrong, with the evidence>","severity":"high|med|low","axis":"seo|a11y|brand|design"}]
If you find nothing, output [].

`;

function git(root: string, ...args: string[]): string {
  return execFileSync("git", ["-C", root, ...args], { maxBuffer: 512 * 1024 * 1024 }).toString();
}

function contentCap(f: string): number {
  if (f.endsWith(".gitkeep")) return 0;
  if (f.startsWith("scripts/fixtures/unit-route/src/")) return 400;
  if (f.startsWith("CHANGELOG")) return 1200;
  if (f.includes("packages/pi-agentic-workflow/skills/") && !f.endsWith("package.json")) return 4000;
  if (f.includes("/references/")) return 9000;
  if (f.endsWith(".md") || f.endsWith(".json")) return 9000;
  return 12000;
}

function renderFile(root: string, base: string, tip: string, f: string): string {
  let diff = "";
  try {
    diff = git(root, "diff", base, tip, "--", f);
  } catch {
    return `### FILE: ${f}\n(diff failed)`;
  }
  if (!diff.trim()) diff = "(no diff for this path — anchor file, unchanged by the unit)\n";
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

function basePreamble(unit: string, summary: string, scopeText: string): string {
  return `You are one reviewer pass of \`review-change\` inside the agentic-workflow repo's own delivery flow. The unit being reviewed: "${unit}". ${summary}

${scopeText}

Find DEFECTS in the material provided. Judge against these axes:
- code: correctness, error handling, dead/duplicated code, broken behavior
- workflow: the change contradicts the repo's own declared contracts (gate/verdict/ledger vocabularies it itself states elsewhere in this material)
- usage-docs: what the docs claim about behavior does not match what the code in this material does, or a documented invocation fails
- spec-drift: receipts/claims in the unit's own documents contradict each other or the recorded state
- security: unbounded injection/length/escape issues
- perf: budget/ceiling/threshold values that contradict a declared rule visible in this material
- brand: undisclosed limitations, honest-copy violations

Severity: high (breaks a contract or a gate), med (a repair the unit must ship), low (note).
Report ONLY defects you can point at with concrete evidence (quote the bytes or name the two contradicting pieces). No style nits, no rephrasing suggestions, no praise.
Output STRICT JSON — a single array, no markdown fence, no commentary. Keep your hidden reasoning short (at most a few hundred tokens); do not re-derive the whole diff, go straight to candidate defects then output.
[{"file":"path","line":<line number or null>,"title":"<short>","detail":"<what is wrong, with the evidence>","severity":"high|med|low","axis":"code|workflow|usage-docs|spec-drift|security|perf|brand"}]
If you find nothing, output [].
`;
}

function renderContexts(root: string): void {
  for (const unit of campaign.units) {
    const U = cfg[unit];
    if (!U) throw new Error(`campaign config names unknown unit ${unit}`);
    const changed = new Set<string>(git(root, "diff", "--name-only", `${U.base}..${U.tip}`).trim().split("\n"));
    const outUnitDir = path.join(ctxDir, unit);
    mkdirSync(outUnitDir, { recursive: true });
    const scopeMono = `You review the WHOLE accumulated branch diff of the unit at its review boundary: ${changed.size} changed files, every one rendered below (diff + current content). You have no further repo access.`;
    const body = [...changed, ...Object.keys(U.anchors || {})].map((f) => renderFile(root, U.base, U.tip, f)).join("\n");
    for (const [job, prefix] of campaign.jobs as Array<[string, string]>) {
      const prompt = prefix + (job.endsWith("-delegate") ? AXIS_PROMPT : basePreamble(U.unit, U.summary, scopeMono)) + "\n" + body;
      const file = path.join(outUnitDir, `${job}.txt`);
      writeFileSync(file, prompt);
      process.stdout.write(`${unit} ${job} ${prompt.length} bytes\n`);
    }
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

const KEY = process.env.NAN_API_KEY;
const MAXTOK: Record<string, number> = { default: 12000 };

async function run(only: string | null): Promise<void> {
  mkdirSync(outDir, { recursive: true });
  const jobs: Array<{ id: string; unit: string; job: string; model: string; run: number; file: string }> = [];
  for (const unit of campaign.units as string[]) {
    const unitDir = path.join(ctxDir, unit);
    if (!existsSync(unitDir)) continue;
    for (const f of readdirSync(unitDir)) {
      if (!f.endsWith(".txt")) continue;
      const job = f.slice(0, -4);
      const spec = (campaign.grids as any[]).find((g: any) => g.job === job);
      if (!spec) continue;
      for (const model of spec.models as string[]) {
        for (const r of spec.runs) {
          jobs.push({ id: `campaign__${unit}__${job}__${model}__r${r}`, unit, job, model, run: r, file: path.join(unitDir, f) });
        }
      }
    }
  }
  const todo = jobs.filter((j) => !only || j.id.toLowerCase().includes(only.toLowerCase())).filter((j) => !existsSync(path.join(outDir, j.id + ".json")));
  console.log(`jobs: ${todo.length} of ${jobs.length} (skipping existing)`);
  const concurrency = parseInt(process.env.C || "3", 10);
  let done = 0;
  const one = async (j: { id: string; unit: string; job: string; model: string; run: number; file: string }): Promise<void> => {
    const t0 = Date.now();
    const body = readFileSync(j.file, "utf8");
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const res = await fetch("https://api.nan.builders/v1/chat/completions", {
          method: "POST",
          headers: { Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" },
          body: JSON.stringify({ model: j.model, messages: [{ role: "user", content: body }], max_tokens: MAXTOK[j.model] ?? MAXTOK.default, temperature: 0, enable_thinking: false, seed: j.run * 1000 + 7 }),
          signal: AbortSignal.timeout(600_000),
        });
        const txt = await res.text();
        if (!res.ok) throw new Error(`HTTP ${res.status}: ${txt.slice(0, 300)}`);
        const data = JSON.parse(txt);
        const msg = data.choices?.[0]?.message ?? {};
        const raw = (msg.content ?? "").trim() || JSON.stringify({ _reasonOnly: (msg.reasoning_content ?? "").slice(-400) });
        let parsed: any[] | null = null;
        let perr: string | null = null;
        try {
          parsed = parseJsonArray(raw);
        } catch (e) {
          perr = String(e).slice(0, 200);
        }
        const rec = { id: j.id, unit: j.unit, job: j.job, model: j.model, run: j.run, ms: Date.now() - t0, usage: data.usage, finish: data.choices?.[0]?.finish_reason, perr, parsed, raw };
        writeFileSync(path.join(outDir, j.id + ".json"), JSON.stringify(rec, null, 1));
        done++;
        console.log(`[${done}/${todo.length}] ${j.id} ok findings=${parsed ? parsed.length : "ERR"} tt=${Math.round((Date.now() - t0) / 1000)}s`);
        return;
      } catch (e) {
        if (attempt === 3) {
          writeFileSync(path.join(outDir, j.id + ".json"), JSON.stringify({ id: j.id, unit: j.unit, job: j.job, model: j.model, run: j.run, error: String(e).slice(0, 500) }));
          done++;
          console.log(`[${done}/${todo.length}] ${j.id} FAILED ${String(e).slice(0, 200)}`);
        } else {
          await new Promise((r) => setTimeout(r, 4000 * attempt));
        }
      }
    }
  };
  const queue = [...todo];
  await Promise.all(Array.from({ length: Math.min(concurrency, queue.length) }, async () => {
    while (queue.length) {
      const j = queue.shift();
      await one(j);
    }
  }));
  console.log("ALL DONE");
}

function norm(p: unknown): string {
  let s = String(p ?? "").trim();
  while (s.startsWith("./")) s = s.slice(2);
  return s.toLowerCase();
}
function fileHit(finding: { file?: unknown }, gtFiles: string[]): boolean {
  const f = norm(finding.file);
  return gtFiles.some((g) => {
    const g2 = norm(g);
    return f === g2 || f.endsWith(g2) || g2.startsWith(f);
  });
}

function score(): void {
  const rows: Array<Record<string, any>> = [];
  const byCell: Record<string, any[]> = {};
  for (const f of readdirSync(outDir).filter((n) => n.startsWith("campaign__") && n.endsWith(".json"))) {
    let rec: any;
    try {
      rec = JSON.parse(readFileSync(path.join(outDir, f)));
    } catch {
      continue;
    }
    const key = `${rec.unit}|${rec.job}|${rec.model}|${rec.run}`;
    (byCell[key] ??= []).push(rec);
  }
  const cells = Object.keys(byCell).sort();
  for (const key of cells) {
    const [unit, job, model, run] = key.split("|");
    const recs = byCell[key];
    let findings: any[] = [];
    for (const r of recs) findings = findings.concat(r.parsed ?? []);
    const matched = (gt[unit] as any[]).filter((g: any) => findings.some((x: any) => fileHit(x, g.files))).map((g: any) => g.id);
    const tokens = recs.reduce((a, r) => a + (r.usage?.total_tokens ?? 0), 0);
    const ms = recs.reduce((a, r) => a + (r.ms ?? 0), 0);
    const rec = { unit, job, model, run: Number(run), matched: matched.length, ids: matched.join("+"), findings: findings.length, tokens, ms, errors: recs.filter((r) => r.error || r.perr).length };
    rows.push(rec);
  }
  // `union_runs` grids: one review is N parallel reviewers — union their findings
  // into one arm row so the recall is compared as a review, not as one call.
  for (const spec of (campaign.grids as any[]).filter((g: any) => g.union_runs)) {
    for (const unit of campaign.units) {
      for (const model of spec.models as string[]) {
        const recs = Object.values(byCell).flat().filter((r: any) => r.unit === unit && r.job === spec.job && r.model === model);
        if (recs.length === 0) continue;
        let findings: any[] = [];
        for (const r of recs) findings = findings.concat(r.parsed ?? []);
        const matched = (gt[unit] as any[]).filter((g: any) => findings.some((x: any) => fileHit(x, g.files))).map((g: any) => g.id);
        const tokens = recs.reduce((a, r) => a + (r.usage?.total_tokens ?? 0), 0);
        const ms = recs.reduce((a, r) => a + (r.ms ?? 0), 0);
        rows.push({ unit, job: `${spec.job}-union`, model, run: 0, matched: matched.length, ids: matched.join("+"), findings: findings.length, tokens, ms, errors: recs.filter((r) => r.error || r.perr).length });
      }
    }
  }
  const csv: string[] = ["unit,job,model,run,matched,ids,findings,tokens,wall_seconds,errors"];
  for (const r of rows) csv.push([r.unit, r.job, r.model, r.run, r.matched, r.ids, r.findings, r.tokens, (r.ms / 1000).toFixed(0), r.errors].join(","));
  mkdirSync(resultsDir, { recursive: true });
  writeFileSync(path.join(resultsDir, "campaign-2026-12-16.csv"), csv.join("\n") + "\n");

  console.log("| unit | job | model | run | matched GT ids | findings | tokens | wall s |");
  console.log("|---|---|---|---|---|---|---|---|");
  for (const r of rows) console.log(`| ${r.unit} | ${r.job} | ${r.model} | ${r.run} | ${r.matched} (${r.ids || "—"}) | ${r.findings} | ${r.tokens.toLocaleString("en-US")} | ${(r.ms / 1000).toFixed(0)} |`);
}

const mode = process.argv[2];
if (mode === "contexts") {
  renderContexts(process.argv[3] || process.cwd());
} else if (mode === "run") {
  const i = process.argv.indexOf("--only");
  await run(i > 0 ? process.argv[i + 1] : null);
} else if (mode === "score") {
  score();
} else {
  console.error("usage: bun campaign.ts contexts|run|score");
  process.exit(2);
}
