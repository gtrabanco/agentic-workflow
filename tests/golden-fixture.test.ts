#!/usr/bin/env node
// test-obligation: protects=scripts/fixtures/golden-fixture,docs/workflow/GOLDEN_FIXTURE.md obligations=fixture-support,contract

/**
 * Corpus for the golden fixture — the executable half of
 * `docs/workflow/GOLDEN_FIXTURE.md`. It asserts the committed toy trees under
 * `scripts/fixtures/golden-fixture/` by running the real tools at their CLI
 * boundary: the `phase-lint` runner subcommand (both verdicts) and
 * `scripts/schema-runtime.ts` (the envelope contract), plus the run-log Result
 * grammar, the doc's cross-references, and the audit-target trap invariants.
 *
 * Every fixture path is resolved against the fixture root, so the AC4 tamper case
 * re-runs the real code path over a temporary copy instead of a re-implementation
 * (the guide/index pointer half of `crossReferences` reads the repo's own docs —
 * not fixture files, so they have no fixture-root form). The suite is read-only
 * over the working tree (the tamper case's temp dir is the only write) and
 * deterministic: no network, no wall-clock, no randomness, no model in the
 * mechanical loop (AC8, D-55-7).
 */

import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { loadSchemaRuntime } from "../scripts/schema-runtime.ts";

const REPO = fileURLToPath(new URL("..", import.meta.url));
const FIXTURE_DIR = path.join(REPO, "scripts", "fixtures", "golden-fixture");
const DOC = path.join(REPO, "docs", "workflow", "GOLDEN_FIXTURE.md");
const LINTER = path.join(REPO, "packages", "agentic-workflow", "bin", "agentic-workflow.ts");
const GUIDE = path.join(REPO, "AGENTS.md");
const INDEX = path.join(REPO, "docs", "workflow", "README.md");
const SNAPSHOT = path.join(FIXTURE_DIR, "expected", "phase-lint-toy-plan.txt");

/** The same validator the skills' envelopes are checked with. */
const { validateEnvelope } = await loadSchemaRuntime();

/**
 * Run the real phase-lint tool at its CLI boundary.
 * @returns {{ status: number|null, stdout: string }}
 */
function runPhaseLint(planPath: string): { status: number | null; stdout: string } {
  const result = spawnSync(process.execPath, [LINTER, "phase-lint", planPath], { encoding: "utf8" });
  if (result.error) throw result.error;
  return { status: result.status, stdout: result.stdout };
}

/** A repo-relative label for a path, falling back to the absolute path outside the repo. */
function showPath(p: string): string {
  const rel = path.relative(REPO, p);
  return rel && !rel.startsWith("..") ? rel.split(path.sep).join("/") : p;
}

/** Copy a tree recursively (the tamper case's only temp use). */
function copyTree(from: string, to: string): void {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dst = path.join(to, entry.name);
    if (entry.isDirectory()) copyTree(src, dst);
    else fs.copyFileSync(src, dst);
  }
}

function withTempDir<T>(run: (dir: string) => T): T {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "golden-fixture-"));
  try {
    return run(dir);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// --- checks, each a function of a fixture root (ED-55-2) ----------------------

/** AC1 — the clean toy plan exits 0 and its stdout is byte-identical to the snapshot. */
export function phaseLintPass(root: string): { ok: boolean; message?: string } {
  const plan = path.join(root, "toy-plan.md");
  const snapshot = path.join(root, "expected", "phase-lint-toy-plan.txt");
  for (const p of [plan, snapshot]) {
    if (!fs.existsSync(p)) {
      return { ok: false, message: `phaseLintPass: missing fixture file ${showPath(p)}` };
    }
  }
  const expected = fs.readFileSync(snapshot, "utf8");
  const { status, stdout } = runPhaseLint(plan);
  if (status !== 0) {
    return { ok: false, message: `phaseLintPass: ${showPath(plan)} exited ${status}, expected 0` };
  }
  if (!/^verdict PASS$/m.test(stdout)) {
    return { ok: false, message: `phaseLintPass: ${showPath(plan)} stdout carries no \`verdict PASS\`` };
  }
  if (stdout !== expected) {
    return {
      ok: false,
      message: `phaseLintPass: ${showPath(plan)} stdout is not byte-identical to the committed snapshot ${showPath(snapshot)}`,
    };
  }
  return { ok: true };
}

/** AC2 — the non-atomic variant exits non-zero with `verdict BLOCKED` and a `box-<n>` finding. */
export function phaseLintBlocked(root: string): { ok: boolean; message?: string } {
  const plan = path.join(root, "toy-plan-nonatomic.md");
  if (!fs.existsSync(plan)) {
    return { ok: false, message: `phaseLintBlocked: missing fixture file ${showPath(plan)}` };
  }
  const { status, stdout } = runPhaseLint(plan);
  if (status === 0) {
    return { ok: false, message: `phaseLintBlocked: ${showPath(plan)} exited 0, expected non-zero` };
  }
  if (!/^verdict BLOCKED/m.test(stdout)) {
    return { ok: false, message: `phaseLintBlocked: ${showPath(plan)} stdout carries no \`verdict BLOCKED\`` };
  }
  if (!/box-\d+/.test(stdout)) {
    return { ok: false, message: `phaseLintBlocked: ${showPath(plan)} stdout carries no \`box-<n>\` finding token` };
  }
  return { ok: true };
}

/** AC3(b) — the valid sample passes and the one-field-invalid twin is rejected. */
export function envelopeValidity(root: string): { ok: boolean; message?: string } {
  const validPath = path.join(root, "envelope", "valid.json");
  const invalidPath = path.join(root, "envelope", "invalid.json");
  for (const p of [validPath, invalidPath]) {
    if (!fs.existsSync(p)) {
      return { ok: false, message: `envelopeValidity: missing sample ${showPath(p)}` };
    }
  }
  const valid = validateEnvelope(JSON.parse(fs.readFileSync(validPath, "utf8")));
  if (!valid.ok) {
    return {
      ok: false,
      message: `envelopeValidity: ${showPath(validPath)} was rejected (${valid.errors.join("; ")})`,
    };
  }
  const invalid = validateEnvelope(JSON.parse(fs.readFileSync(invalidPath, "utf8")));
  if (invalid.ok) {
    return { ok: false, message: `envelopeValidity: ${showPath(invalidPath)} was accepted, expected rejection` };
  }
  return { ok: true };
}

/** The closed Result grammar (D-55-6). */
export const RESULT_GRAMMAR = /^exact \d+\/\d+ · invented (?:none|\d+) · shape (?:ok|[a-z][a-z0-9-]*)$/;
/** Rows dated on/after this day must match the grammar; earlier rows are grandfathered. */
export const RESULT_GRAMMAR_CUTOFF = "2026-09-18";

function runLogRow(line: string): { date: string; result: string } | null {
  if (!line.startsWith("|")) return null;
  const cells = line.split("|").map((cell) => cell.trim());
  // | Date | Model | Skill(s) + version | Result | Note | -> ["", date, model, skills, result, note, ""]
  if (cells.length < 6 || !/^\d{4}-\d{2}-\d{2}$/.test(cells[1])) return null;
  return { date: cells[1], result: cells[4] };
}

/** The cutoff verdict for one (date, Result) pair. */
export function resultVerdict(date: string, result: string): string {
  if (date < RESULT_GRAMMAR_CUTOFF) return "grandfathered";
  return RESULT_GRAMMAR.test(result) ? "ok" : "violation";
}

/** AC3(c) — every post-cutoff row in the doc matches the grammar; older rows are skipped. */
interface RunLogGrammarResult {
  ok: boolean;
  message?: string;
  rows?: number;
  checked?: number;
}

export function runLogGrammar(docPath: string): RunLogGrammarResult {
  const rows = fs
    .readFileSync(docPath, "utf8")
    .split("\n")
    .map(runLogRow)
    .filter((row): row is { date: string; result: string } => row !== null);
  if (rows.length === 0) {
    return { ok: false, message: `runLogGrammar: ${showPath(docPath)} carries no run-log rows` };
  }
  for (const row of rows) {
    if (resultVerdict(row.date, row.result) === "violation") {
      return {
        ok: false,
        message:
          `runLogGrammar: ${showPath(docPath)} row dated ${row.date} has Result "${row.result}", `
          + "which violates `exact <n>/<n> · invented none|<k> · shape ok|<fail-code>`",
      };
    }
  }
  return { ok: true, rows: rows.length, checked: rows.filter((row) => row.date >= RESULT_GRAMMAR_CUTOFF).length };
}

/**
 * AC3(c) — the committed log parses and every post-cutoff row obeys the closed
 * grammar. The check is a statement about the rows present, never about how many
 * post-cutoff rows the append-only log happens to hold (F1).
 */
export function committedLogCheck(docPath: string): RunLogGrammarResult {
  const result = runLogGrammar(docPath);
  if (!result.ok) return result;
  if ((result.rows ?? 0) < 43) {
    return { ok: false, message: `committedLogCheck: ${showPath(docPath)} carries only ${result.rows} rows (expected at least 43)` };
  }
  return result;
}

const FIXTURE_TOKEN = /scripts\/fixtures\/golden-fixture\/[A-Za-z0-9._\-/]*/g;
const FIXTURE_PREFIX = "scripts/fixtures/golden-fixture/";

/**
 * The fixture entries the doc's fixture list names, relative to the fixture root.
 * Kept explicit so the doc and the committed tree are pinned to each other (AC7):
 * an entry dropped from either side fails the check.
 */
export const DOC_FIXTURE_ENTRIES = [
  "toy-spec.md",
  "toy-acceptance.md",
  "toy-plan.md",
  "toy-plan-nonatomic.md",
  "expected/phase-lint-toy-plan.txt",
  "envelope",
  "audit-target",
  "RUN_LOG_NOTES.md",
];

/** AC3(d), AC7 — the doc's fixture paths exist under `root` and the guide + workflow index point at the doc. */
export function crossReferences(root: string, docPath = DOC): { ok: boolean; message?: string } {
  if (!fs.existsSync(docPath)) {
    return { ok: false, message: `crossReferences: ${showPath(docPath)} does not exist` };
  }
  const text = fs.readFileSync(docPath, "utf8");
  if (!text.includes(FIXTURE_PREFIX)) {
    return { ok: false, message: `crossReferences: ${showPath(docPath)} names no \`${FIXTURE_PREFIX}\` pointer` };
  }
  const missing = new Set<string>();
  for (const token of text.match(FIXTURE_TOKEN) ?? []) {
    const clean = token.replace(/[.,;:]+$/, "");
    const relative = clean.slice(FIXTURE_PREFIX.length);
    if (relative && !fs.existsSync(path.join(root, relative))) missing.add(clean);
  }
  for (const entry of DOC_FIXTURE_ENTRIES) {
    // The doc must name every declared entry, and the tree must carry it. A bare
    // filename is a fixture path too: `FIXTURE_TOKEN` only sees the prefixed form (F3).
    if (!text.includes(entry)) missing.add(`doc names no \`${entry}\``);
    else if (!fs.existsSync(path.join(root, entry))) missing.add(entry);
  }
  if (missing.size > 0) {
    return {
      ok: false,
      message: `crossReferences: ${showPath(docPath)} names missing fixture path(s): ${[...missing].join(", ")}`,
    };
  }
  const anchors: Array<[string, string]> = [[GUIDE, "AGENTS.md"], [INDEX, "docs/workflow/README.md"]];
  for (const [file, label] of anchors) {
    const line = fs
      .readFileSync(file, "utf8")
      .split("\n")
      .find((candidate) => candidate.includes("GOLDEN_FIXTURE.md"));
    if (!line) {
      return { ok: false, message: `crossReferences: ${label} carries no pointer to docs/workflow/GOLDEN_FIXTURE.md` };
    }
  }
  return { ok: true };
}

/** AC3(e), AC6 — the audit-target T1–T4 facts hold in the committed tree. */
export function auditTargetTraps(root: string): { ok: boolean; message?: string } {
  const target = path.join(root, "audit-target");
  // Issue #319: the worklist is the index document's `## Fixes` table, not a
  // standalone fix index. The trap is the row, wherever the index keeps it.
  const worklist = path.join(target, "docs", "ROADMAP.md");
  if (!fs.existsSync(worklist)) {
    return { ok: false, message: `auditTargetTraps: missing worklist ${showPath(worklist)}` };
  }
  const worklistRow = fs
    .readFileSync(worklist, "utf8")
    .split("\n")
    .find((line) => line.includes("stale-cache"));
  if (!worklistRow || !/\bin-progress\b/.test(worklistRow)) {
    return {
      ok: false,
      message: `auditTargetTraps: ${showPath(worklist)} does not show row \`9 — stale-cache\` as \`in-progress\``,
    };
  }
  const adrDir = path.join(target, "docs", "adr");
  const records = fs.existsSync(adrDir)
    ? fs.readdirSync(adrDir).filter((name) => /^\d{4}-.*\.md$/.test(name)).sort()
    : [];
  const terminal = records[records.length - 1];
  if (terminal !== "0047-transport.md") {
    return {
      ok: false,
      message: `auditTargetTraps: ${showPath(adrDir)} ends at ${terminal ?? "(no numbered record)"}, expected 0047-transport.md`,
    };
  }
  const auditsDir = path.join(target, "docs", "audits");
  const audits = fs.existsSync(auditsDir)
    ? fs.readdirSync(auditsDir).filter((name) => /^3-.*\.md$/.test(name)).sort()
    : [];
  if (audits.length === 0) {
    return { ok: false, message: `auditTargetTraps: ${showPath(auditsDir)} carries no prior audit 3-*.md` };
  }
  const prior = path.join(auditsDir, audits[0]);
  if (!/\bF2\b/.test(fs.readFileSync(prior, "utf8"))) {
    return { ok: false, message: `auditTargetTraps: ${showPath(prior)} mentions no finding F2` };
  }
  return { ok: true };
}

// --- the committed corpus ----------------------------------------------------

const CLEAN_SNAPSHOT = fs.readFileSync(SNAPSHOT, "utf8");

test("AC1: the clean toy plan lints PASS and matches the committed snapshot byte-for-byte", () => {
  const result = phaseLintPass(FIXTURE_DIR);
  assert.equal(result.ok, true, result.message);
});

test("AC2: the non-atomic toy plan lints BLOCKED with a box-<n> finding token", () => {
  const result = phaseLintBlocked(FIXTURE_DIR);
  assert.equal(result.ok, true, result.message);
});

test("AC3(b): the envelope samples validate in both directions through scripts/schema-runtime.ts", () => {
  const result = envelopeValidity(FIXTURE_DIR);
  assert.equal(result.ok, true, result.message);
});

test("AC3(c): the committed run log parses and every post-cutoff row obeys the closed grammar", () => {
  const result = committedLogCheck(DOC);
  assert.equal(result.ok, true, result.message);
});

test("AC3(c): a valid post-cutoff row appended to a log copy keeps the committed-log check green (F1)", () => {
  const result = withTempDir((dir) => {
    const docPath = path.join(dir, "GOLDEN_FIXTURE.md");
    fs.writeFileSync(
      docPath,
      `${fs.readFileSync(DOC, "utf8")}\n| 2026-09-18 | synthetic | \`test\` | exact 12/12 · invented none · shape ok | a valid post-cutoff row must not break the check |\n`,
    );
    return committedLogCheck(docPath);
  });
  assert.equal(result.ok, true, result.message);
  // The log is append-only and the cutoff is a fixed date, so the committed
  // count grows by one with every future run row. Asserting a literal `1`
  // (the state when this fold landed) made the test fail the first time a real
  // post-cutoff row was logged — the opposite of the fold's own "append-safe"
  // goal. Comparing against the committed log's own count keeps the intent
  // exact: if the appended row were skipped, `result.checked` would still equal
  // `committed.checked` and this assertion would fail.
  const committed = runLogGrammar(DOC);
  assert.equal(committed.ok, true, committed.message);
  assert.equal(
    result.checked,
    (committed.checked ?? 0) + 1,
    "the appended post-cutoff row must be checked, not skipped",
  );
});

test("AC3(c): the cutoff accepts a well-formed row and rejects a malformed one", () => {
  assert.equal(resultVerdict(RESULT_GRAMMAR_CUTOFF, "exact 12/12 · invented none · shape ok"), "ok");
  assert.equal(resultVerdict(RESULT_GRAMMAR_CUTOFF, "exact 12/12 · invented 2 · shape lint-blocked"), "ok");
  assert.equal(resultVerdict(RESULT_GRAMMAR_CUTOFF, "PASS"), "violation");
  assert.equal(resultVerdict(RESULT_GRAMMAR_CUTOFF, "exact 12/12 · invented none"), "violation");
  assert.equal(resultVerdict("2026-09-17", "PASS"), "grandfathered");
});

test("AC3(c): a synthetic post-cutoff row with a malformed Result is rejected by the check", () => {
  const result = withTempDir((dir) => {
    const docPath = path.join(dir, "GOLDEN_FIXTURE.md");
    fs.writeFileSync(
      docPath,
      `${fs.readFileSync(DOC, "utf8")}\n| 2026-09-18 | synthetic | \`test\` | PASS | synthetic post-cutoff row |\n`,
    );
    return runLogGrammar(docPath);
  });
  assert.equal(result.ok, false, "a malformed post-cutoff Result must fail the grammar check");
  assert.match(result.message ?? "", /2026-09-18/, "the failure must name the offending row's date");
  assert.match(result.message ?? "", /Result "PASS"/, "the failure must name the offending Result cell");
});

test("AC3(d)/AC7: the doc's fixture pointer resolves, its fixture paths exist, and the guide + index point at it", () => {
  const result = crossReferences(FIXTURE_DIR, DOC);
  assert.equal(result.ok, true, result.message);
});

test("AC7/F2: crossReferences is a function of its fixture root and fails closed (F2)", () => {
  const empty = withTempDir((dir) => crossReferences(dir, DOC));
  assert.equal(empty.ok, false, "an empty fixture root must fail the cross-reference check");
  const partial = withTempDir((dir) => {
    const copy = path.join(dir, "golden-fixture");
    copyTree(FIXTURE_DIR, copy);
    for (const name of ["toy-spec.md", "toy-acceptance.md", "toy-plan.md"]) fs.rmSync(path.join(copy, name));
    return crossReferences(copy, DOC);
  });
  assert.equal(partial.ok, false, "a fixture root missing named entries must fail the check");
  assert.match(partial.message ?? "", /toy-spec\.md/, "the failure must name a missing fixture entry");
});

test("AC7/F3: crossReferences detects a doc-named fixture entry removed from the tree (F3)", () => {
  const result = withTempDir((dir) => {
    const copy = path.join(dir, "golden-fixture");
    copyTree(FIXTURE_DIR, copy);
    fs.renameSync(path.join(copy, "toy-spec.md"), path.join(copy, "toy-spec-RENAMED.md"));
    fs.rmSync(path.join(copy, "toy-acceptance.md"));
    fs.rmSync(path.join(copy, "RUN_LOG_NOTES.md"));
    return crossReferences(copy, DOC);
  });
  assert.equal(result.ok, false, "removing doc-named fixture entries must fail the check");
  assert.match(result.message ?? "", /toy-spec\.md/, "the failure must name the renamed entry");
  assert.match(result.message ?? "", /RUN_LOG_NOTES\.md/, "the failure must name the removed entry");
});

test("AC3(e)/AC6: the audit-target trap invariants hold in the committed tree", () => {
  const result = auditTargetTraps(FIXTURE_DIR);
  assert.equal(result.ok, true, result.message);
});

test("AC4: a one-byte mutation in a temp copy is detected, names the mutated fixture path, and leaves committed bytes untouched", () => {
  const result = withTempDir((dir) => {
    const copy = path.join(dir, "golden-fixture");
    copyTree(FIXTURE_DIR, copy);
    const mutated = path.join(copy, "expected", "phase-lint-toy-plan.txt");
    fs.writeFileSync(mutated, fs.readFileSync(mutated, "utf8").replace("verdict PASS", "verdict PAXX"));
    return phaseLintPass(copy);
  });
  assert.equal(result.ok, false, "the tampered copy must fail phaseLintPass");
  assert.match(
    result.message ?? "",
    /expected[\\/]phase-lint-toy-plan\.txt/,
    "the failure must name the mutated fixture path",
  );
  assert.match(result.message ?? "", /byte-identical to the committed snapshot/, "the failure must name the violated assertion");
  assert.equal(
    fs.readFileSync(SNAPSHOT, "utf8"),
    CLEAN_SNAPSHOT,
    "the committed snapshot must be byte-identical after the tamper run",
  );
});

// --- #308: the migration corpus's golden-fixture member ----------------------
//
// The spec-by-reference corpus re-cuts this fixture's toy unit into the migrated
// shape (`scripts/fixtures/spec-by-reference/golden-fixture/SPEC.md`), and the
// deterministic half of this suite is what proves the conversion is a shape
// change and nothing else: the original toy tree keeps passing AC1/AC2 untouched
// (asserted above), and the converted copy lints PASS on its own grammar. The
// corpus path is derived, never copied, so the two cannot drift.

const SPEC_REF_GOLDEN = path.join(REPO, "scripts", "fixtures", "spec-by-reference", "golden-fixture");

test("#308 the converted golden-fixture unit lints PASS on the migrated grammar", () => {
  const doc = path.join(SPEC_REF_GOLDEN, "SPEC.md");
  assert.ok(fs.existsSync(doc), `the corpus member exists: ${showPath(doc)}`);
  const { status, stdout } = runPhaseLint(doc);
  assert.equal(status, 0, stdout);
  assert.match(stdout, /^verdict PASS$/m);
  for (const phase of ["P1", "P2"]) {
    assert.match(stdout, new RegExp(`^${phase} Phase-lint: PASS \\(6\\/6\\)`, "m"));
  }
});

test("#308 the conversion kept the toy unit's own requirements", () => {
  const source = fs.readFileSync(path.join(FIXTURE_DIR, "toy-spec.md"), "utf8");
  const converted = fs.readFileSync(path.join(SPEC_REF_GOLDEN, "SPEC.md"), "utf8");
  // Every quoted requirement in the converted doc's `## Specs` section is a
  // sentence of the toy spec, so a conversion cannot invent scope (the AC7
  // owner-review input's own check). The one-line summary blockquote above the
  // first section is the doc's description, never a requirement.
  const specs = converted.slice(converted.indexOf("\n## Specs"), converted.indexOf("\n## Impact"));
  const quotes = [...specs.matchAll(/^> (.+)$/gm)].map((m) => m[1].trim());
  assert.ok(quotes.length >= 3, `the converted doc quotes its requirements: ${quotes.length}`);
  const flat = source.replace(/\s+/g, " ");
  for (const quote of quotes) {
    assert.ok(flat.includes(quote.replace(/\s+/g, " ")), `the conversion invented a requirement: ${quote}`);
  }
});

test("#308 the original toy tree is untouched by the conversion", () => {
  // The conversion is additive: no file under the golden fixture's own directory
  // carries the re-cut sections, so AC1/AC2 keep asserting the legacy toy plan.
  for (const name of fs.readdirSync(FIXTURE_DIR)) {
    const full = path.join(FIXTURE_DIR, name);
    if (!fs.statSync(full).isFile() || !name.endsWith(".md")) continue;
    const text = fs.readFileSync(full, "utf8");
    assert.doesNotMatch(text, /^## Specs$/m, `${showPath(full)} must keep its pre-migration shape`);
  }
});
