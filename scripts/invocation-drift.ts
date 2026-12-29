#!/usr/bin/env node

/**
 * Invocation-drift gate (issue #329, S9) — the enforcement half of the
 * bun-before-node / rg-before-grep discipline.
 *
 * Prose corrections did not stick across four rounds because nothing re-ordered
 * the shell-tool choice at command time and nothing failed when the repo's own
 * artifacts taught the wrong tool. This gate reads fixed tokens only (never a
 * sentence) and fails closed on:
 *
 *   usage-node          a usage string naming node in `scripts/*.mjs` outside the
 *                       declared bootstrap allowlist (S3)
 *   node-command-literal  a `node scripts/…` or `node --test …` literal in
 *                       `skills/**`, `template/**` or the tutorial's
 *                       instruction pages (`docs/workflow/**`) with no fallback
 *                       declaration on the line or the one before it (S3/S4/S11).
 *                       Two declared exemptions: the bootstrap pair stays legal
 *                       in prose (D1), and `docs/workflow/REPOSITORY_STATE.md` is
 *                       frozen receipts — evidence of what ran, never instructions
 *   guide-line          either agent guide missing the normative tool-choice
 *                       sentence (S1)
 *   turn-box            either executor skill missing its per-turn choice box
 *                       (S2)
 *   suite-carve-out     `AGENTS.md` missing the measured suite facts — the
 *                       per-file runners, the per-runtime gate invocation, CI's
 *                       node leg and the bun per-test budget (S10; re-cut when
 *                       the gate gained bun support)
 *   bootstrap-allowlist a declared bootstrap script is gone (stale allowlist)
 *
 * The allowlist is the node-run tooling updater: `update-tools.ts` is declared
 * node-run (#331 S6/AC8). The provisioner left it with issue #858 — `setup-env`
 * is a runner command and its bootstrap form is the launcher at the crate pin,
 * which owes no `node scripts/` literal. Every other
 * script prints the bun form. Its one home is the crate's tool-choice policy
 * (`packages/agentic-workflow/src/tool-choice/policy.ts`, issue #610): the
 * command-time carrier reads the same map, and `tests/tool-choice-parity.test.mjs`
 * refuses a divergence — this gate imports it, it never keeps a copy.
 *
 * Usage
 *   bun scripts/invocation-drift.ts            # this checkout
 *   node scripts/invocation-drift.ts --root <dir>
 *   INVOCATION_DRIFT_ROOT=<dir> node scripts/invocation-drift.ts
 *
 * Exit: 0 PASS, 1 drift or a missing surface, 2 usage error.
 */

import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";

import { BOOTSTRAP_SCRIPTS } from "../packages/agentic-workflow/src/tool-choice/policy.ts";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/**
 * The allowlist this gate reads, re-exported so the parity suite can prove it is
 * the same object the command-time carrier classifies with (issue #610).
 */
export { BOOTSTRAP_SCRIPTS };

/** S1 — the normative sentence both guides must carry, whitespace-normalized. */
export const GUIDE_LINE =
  "Manual invocation runs `bun` before `node` and search runs `rg` before `grep`";

/** S2 — the per-turn box both executor skills must carry. */
export const TURN_BOX =
  "✓ Tool choice re-made this turn — `bun` before `node` on manual invocation, `rg` before `grep` on search; availability checked once with `bunx -y @gtrabanco/agentic-workflow@$(awk -F'\"' '/\"version\"/{print $4; exit}' \"${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json\") setup-env --check` (node and grep stay the documented fallback)";

/** S10/S11 — the suite facts the sweep must carry, never move. */
const SUITE_CARVE_OUT = [
  "bun test scripts/<file>.test.mjs",
  "node --test scripts/<file>.test.mjs",
  "node scripts/run-root-suite.ts",
  "under either runtime",
  "wraps every suite process in two external bounds",
  "the per-test budget defaults to 10s per test",
  "scripts/test-timeout-allowlist.json",
];

const GUIDE_FILES = ["AGENTS.md", "template/AGENTS.md"];
const TURN_BOX_FILES = ["skills/unit-lane/SKILL.md", "skills/execute-phase/SKILL.md"];

/** Tutorial receipts excluded from the literal scan: frozen evidence, not instructions. */
const WORKFLOW_DOC_EXCLUSIONS = new Map([
  ["docs/workflow/REPOSITORY_STATE.md", "frozen Normalized Repository State receipts (read-only facts contract, never instructions)"],
]);

/**
 * The bootstrap pair's node literal stays legal in prose too (D1). Derived from
 * the shared allowlist so a row added there is exempt here without a second edit.
 */
const BOOTSTRAP_LITERAL = bootstrapLiteral(BOOTSTRAP_SCRIPTS.keys());

/** One violation the gate reports. */
interface Violation {
  id: string;
  location: string;
  detail: string;
}

/** One allowed bootstrap literal. */
interface AllowedRow {
  path: string;
  reason: string;
}

/** The counts the report line prints. */
interface ScanCounts {
  usageStrings: number;
  skillFiles: number;
  docsFiles: number;
  guides: number;
  turnBoxes: number;
}

/** The scan result: violations, allowed rows and counts. */
interface ScanResult {
  violations: Violation[];
  allowed: AllowedRow[];
  counts: ScanCounts;
}

/** The rendered report: verdict and output lines. */
interface Report {
  verdict: string;
  output: string;
}

function bootstrapLiteral(scripts: Iterable<string>): RegExp {
  const names = [...scripts].map((script) => script.replace(/^scripts\//, "").replace(/\.(?:mjs|ts)$/, ""));
  return new RegExp(`^scripts/(${names.join("|")})\\.(?:mjs|ts)$`);
}

/**
 * A literal an agent copies as an invocation: `node scripts/…` (a manual
 * invocation the bun-first rule owns) and `node --test …` (a test invocation,
 * bun-first per file since issue #329's correction). Both are legal only when
 * the adjacent line declares the fallback.
 */
const NODE_SCRIPT_LITERAL = /\bnode\s+(scripts\/[\w./-]+)/g;
const NODE_TEST_LITERAL = /\bnode\s+(--test\b[^\n`]*)/g;
const USAGE_NODE = /\busage:\s*node\b/;

function parseArgs(argv: string[]): { root: string } | { error: string } {
  let root = process.env.INVOCATION_DRIFT_ROOT
    ? path.resolve(process.env.INVOCATION_DRIFT_ROOT)
    : REPO_ROOT;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--root") {
      const value = argv[i + 1];
      if (!value) return { error: "--root needs a directory" };
      root = path.resolve(value);
      i += 1;
      continue;
    }
    return { error: `unknown argument: ${argv[i]}` };
  }
  return { root };
}

const normalize = (text: string): string => text.replace(/\s+/g, " ").trim();

function read(root: string, rel: string): string | null {
  try {
    return fs.readFileSync(path.join(root, rel), "utf8");
  } catch {
    return null;
  }
}

function listScripts(root: string): string[] {
  try {
    return fs
      .readdirSync(path.join(root, "scripts"))
      .filter((name) => (name.endsWith(".mjs") || name.endsWith(".ts")) && !name.endsWith(".test.mjs") && !name.endsWith(".test.ts"))
      .sort()
      .map((name) => `scripts/${name}`);
  } catch {
    return [];
  }
}

function listMarkdown(root: string, top: string): string[] {
  const found: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const abs = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(abs);
      else if (entry.isFile() && entry.name.endsWith(".md")) found.push(path.relative(root, abs).split(path.sep).join("/"));
    }
  };
  try {
    walk(path.join(root, top));
  } catch {
    return [];
  }
  return found.sort();
}

const listSkillMarkdown = (root: string): string[] => listMarkdown(root, "skills");
const listTemplateMarkdown = (root: string): string[] => listMarkdown(root, "template");
const listWorkflowDocs = (root: string): string[] =>
  listMarkdown(root, "docs/workflow").filter((file) => !WORKFLOW_DOC_EXCLUSIONS.has(file));

/** Every `node scripts/…` / `node --test …` literal, with the line it starts on. */
function nodeCommandLiterals(text: string): Array<{ target: string; line: number }> {
  const hits: Array<{ target: string; line: number }> = [];
  for (const pattern of [NODE_SCRIPT_LITERAL, NODE_TEST_LITERAL]) {
    for (const match of text.matchAll(pattern)) {
      const line = text.slice(0, match.index).split("\n").length;
      hits.push({ target: match[1].trim(), line });
    }
  }
  return hits;
}

/**
 * A literal is legal only when the line before it or the line itself declares
 * the fallback (`fallback` or `absent`). The window is fixed (never a sentence
 * parse) so a wrapped literal still has to keep the declaration adjacent.
 */
function declaresFallback(lines: string[], line: number): boolean {
  const window = [lines[line - 2], lines[line - 1]].filter(Boolean);
  return window.some((text) => /fallback|absent/i.test(text));
}

export function scan(root: string): ScanResult {
  const violations: Violation[] = [];
  const allowed: AllowedRow[] = [];
  const counts: ScanCounts = { usageStrings: 0, skillFiles: 0, docsFiles: 0, guides: 0, turnBoxes: 0 };

  for (const script of listScripts(root)) {
    const text = read(root, script);
    if (text === null) continue;
    const lines = text.split("\n");
    lines.forEach((lineText, index) => {
      if (!USAGE_NODE.test(lineText)) return;
      counts.usageStrings += 1;
      const allowedReason = BOOTSTRAP_SCRIPTS.get(script);
      if (allowedReason !== undefined) {
        allowed.push({ path: script, reason: allowedReason });
        return;
      }
      violations.push({
        id: "usage-node",
        location: `${script}:${index + 1}`,
        detail: "usage string teaches node; manual invocation is bun-first (AGENTS.md §Runtime convention)",
      });
    });
  }

  for (const [script, reason] of BOOTSTRAP_SCRIPTS) {
    if (read(root, script) === null) {
      violations.push({
        id: "bootstrap-allowlist",
        location: script,
        detail: `declared bootstrap script is missing — remove its allowlist row (${reason})`,
      });
    }
  }

  for (const file of [...listSkillMarkdown(root), ...listTemplateMarkdown(root)]) {
    const text = read(root, file);
    if (text === null) continue;
    counts.skillFiles += 1;
    const lines = text.split("\n");
    for (const hit of nodeCommandLiterals(text)) {
      if (declaresFallback(lines, hit.line)) continue;
      violations.push({
        id: "node-command-literal",
        location: `${file}:${hit.line}`,
        detail: `\`node ${hit.target}\` teaches the fallback tool — use the preferred invocation or declare the fallback on the line`,
      });
    }
  }

  for (const file of listWorkflowDocs(root)) {
    const text = read(root, file);
    if (text === null) continue;
    counts.docsFiles += 1;
    const lines = text.split("\n");
    for (const hit of nodeCommandLiterals(text)) {
      if (BOOTSTRAP_LITERAL.test(hit.target)) continue;
      if (declaresFallback(lines, hit.line)) continue;
      violations.push({
        id: "node-command-literal",
        location: `${file}:${hit.line}`,
        detail: `\`node ${hit.target}\` teaches the fallback tool — use the preferred invocation or declare the fallback on the line`,
      });
    }
  }

  for (const guide of GUIDE_FILES) {
    const text = read(root, guide);
    if (text === null) {
      violations.push({ id: "guide-line", location: guide, detail: "agent guide is missing" });
      continue;
    }
    counts.guides += 1;
    if (!normalize(text).includes(normalize(GUIDE_LINE))) {
      violations.push({ id: "guide-line", location: guide, detail: `missing the normative sentence: ${GUIDE_LINE}` });
    }
  }

  for (const skill of TURN_BOX_FILES) {
    const text = read(root, skill);
    if (text === null) {
      violations.push({ id: "turn-box", location: skill, detail: "executor skill is missing" });
      continue;
    }
    counts.turnBoxes += 1;
    if (!normalize(text).includes(normalize(TURN_BOX))) {
      violations.push({ id: "turn-box", location: skill, detail: "the per-turn tool-choice box is missing or changed" });
    }
  }

  const guide = read(root, "AGENTS.md") ?? "";
  const missing = SUITE_CARVE_OUT.filter((token) => !guide.includes(token));
  if (missing.length > 0) {
    violations.push({
      id: "suite-carve-out",
      location: "AGENTS.md",
      detail: `the measured suite exception is incomplete; missing: ${missing.join(", ")}`,
    });
  }

  return { violations, allowed, counts };
}

export function report(root: string, scanResult: ScanResult): Report {
  const { violations, allowed, counts } = scanResult;
  const verdict = violations.length === 0 ? "PASS" : "FAIL";
  const lines = [
    "invocation-drift@1",
    `root: ${root}`,
    `verdict: ${verdict}`,
    `checked: ${counts.usageStrings} usage strings · ${counts.skillFiles} skill files · ${counts.docsFiles} tutorial docs · ${counts.guides} guides · ${counts.turnBoxes} turn contracts`,
  ];
  for (const row of allowed) lines.push(`allow: ${row.path} — ${row.reason}`);
  for (const row of violations) lines.push(`violation: ${row.id} | ${row.location} | ${row.detail}`);
  return { verdict, output: lines.join("\n") };
}

function main(argv: string[]): number {
  const parsed = parseArgs(argv);
  if ("error" in parsed) {
    process.stderr.write(`usage: bun scripts/invocation-drift.ts [--root <dir>]\n${parsed.error}\n`);
    return 2;
  }
  const result = report(parsed.root, scan(parsed.root));
  process.stdout.write(`${result.output}\n`);
  return result.verdict === "PASS" ? 0 : 1;
}

if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  process.exit(main(process.argv.slice(2)));
}
