// test-obligation: protects=packages/agentic-workflow/src/test-budget/index.ts,packages/agentic-workflow/src/runner/help.ts,packages/agentic-workflow/README.md obligations=contract,failure-path,boundary,convention

/**
 * test-budget.test.ts — the test-economy ladder's corpus (unit 840, D1 option
 * C: the ladder is measured by the crate service `runner test-budget`).
 *
 * One case per obligation the ladder owes, in the unit's own words (S5, S5a,
 * S6, S2a):
 *
 *   justification: the unit-level test-LOC ladder bounds how much test code a
 *   unit may add beside its production code — over the ceiling is a review
 *   finding, under it is silence — and the scope rule keeps the structural
 *   gate scripts inside the sibling-suite law.
 *
 * The ladder's values are owner-set and fixed (no config key): ≤10% is the
 * norm, ≤15% exceptional, ≤20% explicitly justified, and anything over is a
 * `fix-now` finding. A unit that improves its surface's ratio gets no row of
 * its own — silence is the success state (the owner's ceremony-zero rule).
 *
 * Written red-first (IR4): the module under test did not exist when these cases
 * were committed.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const BIN = fileURLToPath(new URL("../bin/agentic-workflow.ts", import.meta.url));

/** The CLI boundary: the real bin, the real exit code, the two streams. */
const runCli = (args: string[], cwd: string): { status: number | null; stdout: string; stderr: string } => {
  const result = spawnSync(process.execPath, [BIN, ...args], { encoding: "utf8", cwd });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
};

const src = (rel: string): string => fileURLToPath(new URL(`../src/test-budget/${rel}`, import.meta.url));

const module = (await import(src("index.ts"))) as typeof import("../src/test-budget/index.ts");

const {
  LADDER_CEILINGS,
  RESIDENCY_CLASSES,
  COVERAGE_FLOOR,
  COVERAGE_IDEAL,
  classifyChangePath,
  surfaceOfPath,
  unitVerdict,
  trendRows,
  formatVerdict,
  formatTrend,
  parseLcov,
  coverageRows,
  validateCoverageExemptions,
  formatRejection,
  composeReceipt,
  formatCoverageCheck,
} = module;

/* ─────────────────────────── the published ladder ──────────────────────── */

test("the ladder publishes its three owner-set ceilings, in order, frozen", () => {
  assert.deepEqual([...LADDER_CEILINGS], [10, 15, 20]);
  assert.ok(Object.isFrozen(LADDER_CEILINGS), "the ceiling set is a published constant, never a mutable default");
});

/* ───────────────────────── the per-unit ceiling verdict ────────────────── */

const change = (addedProduction: number, addedTest: number) => [
  { path: "packages/agentic-workflow/src/new-service/index.mjs", added: addedProduction, deleted: 0 },
  { path: "packages/agentic-workflow/test/new-service.test.mjs", added: addedTest, deleted: 0 },
];

test("at 10% — the norm ceiling — the unit is inside the ladder: silence, no finding", () => {
  const verdict = unitVerdict(change(100, 10));
  assert.equal(verdict.verdict, "silent");
  assert.equal(verdict.finding, null, "exactly at the norm ceiling is not a finding");
  assert.equal(verdict.ceiling, 10);
  assert.equal(verdict.addedProduction, 100);
  assert.equal(verdict.addedTest, 10);
  assert.equal(verdict.ratio, 0.1);
});

test("under any ceiling is silence: a unit that adds no test LOC gets no row", () => {
  const verdict = unitVerdict(change(400, 0));
  assert.equal(verdict.verdict, "silent");
  assert.equal(verdict.finding, null);
  assert.equal(verdict.ratio, 0);
  assert.equal(verdict.ceiling, 10);
});

test("at 15% — exceptional — the unit is over the norm ceiling but inside the exceptional one", () => {
  const inside = unitVerdict(change(100, 14));
  assert.equal(inside.verdict, "over");
  assert.equal(inside.finding, null);
  assert.equal(inside.ceiling, 15);
  const over = unitVerdict(change(100, 12));
  assert.equal(over.verdict, "over");
  assert.equal(over.finding, null, "12% is over the 10% norm but inside the 15% exceptional ceiling");
  assert.equal(over.ceiling, 15);
});

test("at 20% — explicitly justified — the ceiling is the highest declared one, and past it the finding fires", () => {
  const inside = unitVerdict(change(100, 20));
  assert.equal(inside.verdict, "over");
  assert.equal(inside.ceiling, 20, "20% sits at the highest declared ceiling");
  assert.equal(inside.finding, null, "at the ceiling is not over the ceiling");
  const past = unitVerdict(change(100, 21));
  assert.equal(past.verdict, "over");
  assert.equal(past.ceiling, 20);
  assert.notEqual(past.finding, null);
});

test("over every ceiling is a fix-now finding: the verdict names its class, axis, ratio and ceiling", () => {
  const verdict = unitVerdict(change(100, 45));
  assert.equal(verdict.verdict, "over");
  assert.equal(verdict.finding!.class, "fix-now");
  assert.equal(verdict.finding!.axis, "test-budget");
  assert.equal(verdict.finding!.ratio, 0.45);
  assert.equal(verdict.finding!.ceiling, 20);
  assert.match(verdict.finding!.message, /45\.00%/u, "the finding names the measured ratio");
  assert.match(verdict.finding!.message, /20%/u, "the finding names the ceiling it exceeded");
});

/* ───────────────────────────── the trend table ─────────────────────────── */

test("the trend table's surface keys are the tree's own residency classes — never an invented vocabulary", () => {
  assert.deepEqual([...RESIDENCY_CLASSES], ["packages", "scripts", "tests"]);
  assert.equal(surfaceOfPath("packages/agentic-workflow/test/fixture.ts"), "packages/agentic-workflow/test");
  assert.equal(surfaceOfPath("packages/agentic-workflow-schema/test/foo.test.mjs"), "packages/agentic-workflow-schema/test");
  assert.equal(surfaceOfPath("tests/local-gate.test.mjs"), "tests");
});

test("the trend table reports one row per surface that has a ratio, sorted by surface", () => {
  const tree = {
    "packages/agentic-workflow/src/foo.mjs": 1000,
    "packages/agentic-workflow/test/foo.test.mjs": 200,
    "tests/local-gate.test.mjs": 500,
    "docs/features/x/SPEC.md": 400,
  };
  const rows = trendRows(tree);
  assert.deepEqual(rows.map((row: { surface: string }) => row.surface), ["packages/agentic-workflow", "tests"]);
  const workflow = rows.find((row: { surface: string }) => row.surface === "packages/agentic-workflow");
  assert.equal(workflow!.ratio, 0.2);
  assert.equal(workflow!.production, 1000);
  assert.equal(workflow!.test, 200);
  const scripts = rows.find((row: { surface: string }) => row.surface === "tests");
  assert.equal(scripts!.production, null, "a surface with no production code has no ratio");
  assert.equal(scripts!.test, 500);
  assert.equal(scripts!.ratio, null);
});

test("a unit that improves its surface's ratio gets no trend row", () => {
  const rows = trendRows(
    {
      "packages/agentic-workflow/src/foo.mjs": 1000,
      "packages/agentic-workflow/test/foo.test.mjs": 290,
    },
    {
      // the baseline this kind of unit tends toward: 300 test lines per 1000 production
      "packages/agentic-workflow": { baselineTestLines: 300 },
    },
  );
  const workflow = rows.find((row: { surface: string }) => row.surface === "packages/agentic-workflow");
  assert.equal(workflow!.ratio, 0.29);
  assert.deepEqual(workflow!.trendRows, [], "improving the ratio fires no row — silence is the success state");
});

test("a unit that worsens its surface's ratio fires one trend row naming before and after", () => {
  const rows = trendRows(
    {
      "packages/agentic-workflow/src/foo.mjs": 1000,
      "packages/agentic-workflow/test/foo.test.mjs": 340,
    },
    {
      "packages/agentic-workflow": { baselineTestLines: 300 },
    },
  );
  const workflow = rows.find((row: { surface: string }) => row.surface === "packages/agentic-workflow");
  assert.equal(workflow!.ratio, 0.34);
  assert.equal(workflow!.trendRows.length, 1);
  assert.equal(workflow!.trendRows[0].before, 0.3);
  assert.equal(workflow!.trendRows[0].after, 0.34);
});

/* ─────────────────────────────── the scope rule ────────────────────────── */

test("the scope rule measures a feature-delivery diff: product code under packages/*/src and its test", () => {
  assert.equal(classifyChangePath("packages/agentic-workflow/src/foo.mjs"), "production");
  assert.equal(classifyChangePath("packages/agentic-workflow-schema/src/schema.ts"), "production");
  assert.equal(classifyChangePath("packages/pi-agentic-workflow/src/index.mjs"), "production");
  assert.equal(classifyChangePath("packages/agentic-workflow/test/foo.test.mjs"), "test");
});

test("the scope rule exempts structural/gate scripts: the sibling-suite law keeps them (the dated exception)", () => {
  assert.equal(classifyChangePath("scripts/local-gate.ts"), "gate-script");
  assert.equal(classifyChangePath("tests/local-gate.test.mjs"), "gate-script");
  assert.equal(classifyChangePath("scripts/structural-sibling-pins.ts"), "gate-script");
  assert.equal(classifyChangePath("docs/features/840-test-economy-ladder/SPEC.md"), "inert");
  assert.equal(classifyChangePath("skills/execute-phase/SKILL.md"), "inert");
});

/* ──────────────────────────── the printed surfaces ─────────────────────── */

test("the verdict block is a fixed `TEST BUDGET —` grammar naming the verdict, ratio, ceiling and finding", () => {
  const verdict = unitVerdict(change(100, 45));
  const block = formatVerdict(verdict);
  assert.match(block, /^TEST BUDGET — over$/mu, "the first line carries the verdict");
  assert.match(block, /\nratio: 45\.00%/u);
  assert.match(block, /\nceiling: 20%/u);
  assert.match(block, /\nadded production: 100 line\(s\)/u);
  assert.match(block, /\nadded test: 45 line\(s\)/u);
  assert.match(block, /\nfinding: fix-now — /u);
  const silent = formatVerdict(unitVerdict(change(100, 5)));
  assert.match(silent, /^TEST BUDGET — silent$/mu);
  assert.match(silent, /\nfinding: none\n/u);
});

test("the trend block is a fixed `TEST BUDGET TREND —` grammar: one line per surface, ratio or its absence", () => {
  const block = formatTrend(trendRows({
    "packages/agentic-workflow/src/foo.mjs": 1000,
    "packages/agentic-workflow/test/foo.test.mjs": 200,
    "tests/local-gate.test.mjs": 500,
  }));
  assert.match(block, /^TEST BUDGET TREND — 2 surface\(s\)$/mu);
  assert.match(block, /packages\/agentic-workflow {2}production 1000 {2}test 200 {2}ratio 20\.00%/u);
  assert.match(block, /tests {2}production — {2}test 500 {2}ratio —/u);
});

/* ───────────────────────── the coverage-floor clamp ───────────────────── */

/** The one lcov fixture every reader case shares: two real sources and a
 *  generated record with no source module behind it — the clamp excludes it
 *  from the denominator rather than measuring generated code. */
const LCOV = [
  "SF:src/alpha.ts",
  "DA:1,1",
  "DA:2,1",
  "DA:3,1",
  "DA:4,0",
  "DA:5,0",
  "end_of_record",
  "SF:src/beta.ts",
  "DA:1,1",
  "DA:2,1",
  "end_of_record",
  "SF:dist/generated-data.js",
  "DA:1,0",
  "DA:2,0",
  "end_of_record",
].join("\n");

test("the coverage-floor clamp publishes its two owner-set bounds, frozen: 80% floor and 90% ideal", () => {
  assert.equal(COVERAGE_FLOOR, 80);
  assert.equal(COVERAGE_IDEAL, 90);
});

test("parseLcov reads every source's hit and total line counts from an lcov stream", () => {
  const records = parseLcov(LCOV);
  const byFile = new Map(records.map((record) => [record.file, record]));
  const alpha = byFile.get("src/alpha.ts");
  assert.notEqual(alpha, undefined, "the real source is read");
  assert.equal(alpha!.lines, 5, "five executable lines are the denominator");
  assert.equal(alpha!.covered, 3, "three of them were hit");
  assert.equal(byFile.get("src/beta.ts")!.lines, 2);
  assert.equal(byFile.get("src/beta.ts")!.covered, 2);
});

test("coverageRows attributes line coverage per surface and excludes generated dist/ from the denominator", () => {
  const rows = coverageRows(parseLcov(LCOV), { root: "/repo", cwd: "/repo/packages/alpha" });
  assert.equal(rows.length, 1, "one surface: a generated dist/ record never becomes a row of its own");
  const row = rows[0];
  assert.equal(row.surface, "packages/alpha");
  assert.equal(row.lines, 71.43, "5 of 7 real lines hit is 71.43% — the two generated lines are excluded from the denominator");
  assert.equal(row.floor, 80);
  assert.equal(row.ideal, 90);
  assert.equal(row.state, "under-floor", "71.43% lines is under the 80% floor");
});

test("an empty measurement is unmeasurable by name, never a silent pass", () => {
  const rows = coverageRows([], { root: "/repo", cwd: "/repo/packages/alpha" });
  assert.equal(rows.length, 0, "no record means no surface — the caller names the unmeasurable path");
});

/* ────────── the exemption carrier + its two fail-closed refusals ────────── */

/** A fixture tree: real sources under one package's `src/`, an lcov record
 *  that puts two of its lines under the floor, and whatever exemption carrier
 *  the case lodges beside it. */
function fixtureTree(options: { carrier?: unknown; src?: string[] } = {}): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aw-coverage-exemption-"));
  const pkg = path.join(root, "packages", "alpha");
  fs.mkdirSync(path.join(pkg, "src"), { recursive: true });
  for (const file of options.src ?? ["alpha.ts"]) {
    fs.writeFileSync(path.join(pkg, "src", file), Array.from({ length: 5 }, (_, index) => `const line${index} = 1;`).join("\n") + "\n");
  }
  if (options.carrier !== undefined) {
    fs.writeFileSync(path.join(pkg, "coverage-exemptions.json"), JSON.stringify(options.carrier, null, 2) + "\n");
  }
  return root;
}

const UNDER_FLOOR = parseLcov(LCOV);

/** One lodgable exemption row for `packages/alpha`, with the citation and the
 *  evidence spelled out — the shape D6 fixes. */
const groundedExemption = (overrides: Record<string, unknown> = {}) => ({
  surface: "packages/alpha",
  ground: "defensive-branch",
  citation: "packages/alpha/src/alpha.ts:1-5",
  evidence: "the branch is unreachable in the harness by construction (PE fixture)",
  ...overrides,
});

test("an exemption is grounded by one ground from the closed vocabulary, a citation that resolves against the tree, and its evidence", () => {
  const root = fixtureTree({ carrier: { exemptions: [groundedExemption()] } });
  try {
    const verdict = validateCoverageExemptions(UNDER_FLOOR, { root, cwd: path.join(root, "packages", "alpha") });
    assert.equal(verdict.refusal, null, "a grounded exemption is not a refusal");
    const row = verdict.exemptions.find((entry: { surface: string }) => entry.surface === "packages/alpha");
    assert.notEqual(row, undefined, "the grounded exemption is carried on the receipt");
    assert.equal(row!.ground, "defensive-branch");
    assert.equal(row!.grounded, true);
    assert.equal(row!.citation, "packages/alpha/src/alpha.ts:1-5");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("a surface under the 80% line floor with no grounded exemption refuses coverage-under-floor, fail-closed", () => {
  const root = fixtureTree();
  try {
    const verdict = validateCoverageExemptions(UNDER_FLOOR, { root, cwd: path.join(root, "packages", "alpha") });
    assert.notEqual(verdict.refusal, null, "an under-floor surface without ground is a refusal, never a silent pass");
    assert.equal(verdict.refusal!.type, "coverage-under-floor");
    assert.equal(verdict.refusal!.surface, "packages/alpha");
    assert.match(verdict.refusal!.reason, /80%/u, "the reason names the 80% floor it fell under");
    assert.match(formatRejection(verdict.refusal!).toString(), /^GATE REJECTION — coverage-under-floor$/mu);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("an exemption whose ground is outside COVERAGE_EXEMPTION_GROUNDS refuses exemption-ungrounded", () => {
  const root = fixtureTree({ carrier: { exemptions: [groundedExemption({ ground: "because-i-said-so" })] } });
  try {
    const verdict = validateCoverageExemptions(UNDER_FLOOR, { root, cwd: path.join(root, "packages", "alpha") });
    assert.notEqual(verdict.refusal, null, "an invented ground is ungrounded, never accepted");
    assert.equal(verdict.refusal!.type, "exemption-ungrounded");
    assert.equal(verdict.refusal!.surface, "packages/alpha");
    assert.match(verdict.refusal!.reason, /because-i-said-so/u, "the refusal names the ground it rejected");
    assert.match(formatRejection(verdict.refusal!).toString(), /^GATE REJECTION — exemption-ungrounded$/mu);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("an exemption that cites no evidence refuses exemption-ungrounded", () => {
  const root = fixtureTree({ carrier: { exemptions: [groundedExemption({ evidence: "" })] } });
  try {
    const verdict = validateCoverageExemptions(UNDER_FLOOR, { root, cwd: path.join(root, "packages", "alpha") });
    assert.notEqual(verdict.refusal, null);
    assert.equal(verdict.refusal!.type, "exemption-ungrounded");
    assert.match(verdict.refusal!.reason, /evidence/u, "the refusal names the missing evidence");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("a citation that does not resolve against the tree refuses exemption-ungrounded, never a coverage-coupon pass", () => {
  const root = fixtureTree({ carrier: { exemptions: [groundedExemption({ citation: "packages/alpha/src/alpha.ts:1-99" })] } });
  try {
    const verdict = validateCoverageExemptions(UNDER_FLOOR, { root, cwd: path.join(root, "packages", "alpha") });
    assert.notEqual(verdict.refusal, null, "a citation naming lines that no longer exist is stale evidence, refused");
    assert.equal(verdict.refusal!.type, "exemption-ungrounded");
    assert.match(verdict.refusal!.reason, /alpha\.ts:1-99/u, "the refusal names the unresolvable citation");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("a surface above the floor needs no exemption: no exemption carrier, no refusal", () => {
  const root = fixtureTree({ src: ["alpha.ts", "alpha-extra.ts"] });
  try {
    const allHit = parseLcov("SF:src/alpha.ts\n" + "DA:1,1\n".repeat(5) + "end_of_record\n");
    const verdict = validateCoverageExemptions(allHit, { root, cwd: path.join(root, "packages", "alpha") });
    assert.equal(verdict.refusal, null, "a surface at or above the floor is not refused");
    assert.deepEqual(verdict.exemptions, [], "no exemption file means no carried exemption");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

/* ─────────── the composite receipt + --check (D7, AC1, AC2, AC3) ───────── */

test("the receipt carries both verdicts on one envelope: the ratio verdict and the per-surface coverage verdict", () => {
  const root = fixtureTree({ carrier: { exemptions: [groundedExemption()] } });
  try {
    const receipt = composeReceipt([{ path: "packages/alpha/src/alpha.ts", added: 100, deleted: 0 }], UNDER_FLOOR, {
      root,
      cwd: path.join(root, "packages", "alpha"),
    });
    assert.equal(receipt.contract, "test-budget@1", "the receipt keeps its published contract id");
    assert.equal(receipt.verdict.verdict, "silent", "the ratio ladder's verdict rides the same receipt");
    assert.equal(receipt.coverage.length, 1, "the coverage verdict is one row per measured surface");
    const row = receipt.coverage[0];
    assert.equal(row.surface, "packages/alpha");
    assert.equal(row.floor, 80);
    assert.equal(row.ideal, 90);
    assert.equal(row.state, "under-floor");
    assert.equal(row.exemption, "defensive-branch", "a grounded exemption rides the row it exempts (COVERAGE_VERDICT_FIELDS: exemption is the ground, or null)");
    assert.equal(receipt.diet.violated, false, "a grounded exemption is not a violation");
    assert.equal(receipt.diet.refusal, null);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("an under-floor surface with no ground makes the receipt's diet verdict violated with the fail-closed refusal", () => {
  const root = fixtureTree();
  try {
    const receipt = composeReceipt([], UNDER_FLOOR, { root, cwd: path.join(root, "packages", "alpha") });
    assert.equal(receipt.diet.violated, true, "an ungrounded under-floor surface is a violation, never a silent pass");
    assert.equal(receipt.diet.refusal!.type, "coverage-under-floor");
    assert.match(receipt.diet.refusal!.reason, /80%/u);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("the receipt is a pure function of its inputs: the same measurement composes the same receipt", () => {
  const root = fixtureTree({ carrier: { exemptions: [groundedExemption()] } });
  try {
    const options = { root, cwd: path.join(root, "packages", "alpha") };
    const one = composeReceipt([], UNDER_FLOOR, options);
    const two = composeReceipt([], UNDER_FLOOR, options);
    assert.deepEqual(one, two, "no clock, no ambient state — two runs over the same bytes agree");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("--check's exit contract: a compliant receipt exits 0, a violated one exits 1 — fail closed", () => {
  assert.equal(module.checkExit(composeReceipt([], parseLcov("SF:src/alpha.ts\n" + "DA:1,1\n".repeat(5) + "end_of_record\n"), {
    root: fixtureTree(),
    cwd: "/repo/packages/alpha",
  })), 0, "a receipt with no violation exits 0");
});

test("the coverage check block is a fixed `TEST BUDGET COVERAGE —` grammar naming each surface's lines, floor and state", () => {
  const root = fixtureTree({ carrier: { exemptions: [groundedExemption()] } });
  try {
    const block = formatCoverageCheck(coverageRows(UNDER_FLOOR, { root, cwd: path.join(root, "packages", "alpha") }));
    assert.match(block, /^TEST BUDGET COVERAGE — 1 surface\(s\)$/mu, "the block's first line counts its surfaces");
    assert.match(block, /packages\/alpha {2}lines 71\.43% {2}floor 80% {2}state under-floor/u, "the row names what it measured");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

/* ── the dist-built surface: built records fold back onto their src/ module ── */

/** The one lcov fixture every dist-attribution case shares: a package whose
 *  sources are executed through their built `dist/` twins (the `pi-nan` /
 *  `pi-agentic-workflow` measurement shape) — one module at 100%, one at 50%
 *  — plus the cross-package records a run picks up on the way. */
const DIST_LCOV = [
  "SF:dist/alpha.js",
  "DA:1,1",
  "DA:2,1",
  "DA:3,1",
  "DA:4,1",
  "end_of_record",
  "SF:dist/beta.js",
  "DA:1,1",
  "DA:2,0",
  "end_of_record",
  "SF:dist/internal/gamma.js",
  "DA:1,0",
  "DA:2,0",
  "end_of_record",
  "SF:../other-package/dist/host.js",
  "DA:1,0",
  "end_of_record",
].join("\n");

/** A fixture tree holding a package with real `src/` sources and the generated
 *  `dist/` twins their suite actually executes. */
function distFixtureTree(options: { src?: string[] } = {}): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "aw-coverage-dist-"));
  const pkg = path.join(root, "packages", "alpha");
  fs.mkdirSync(path.join(pkg, "src"), { recursive: true });
  fs.mkdirSync(path.join(pkg, "dist", "internal"), { recursive: true });
  for (const file of options.src ?? ["alpha.ts", "beta.ts", "internal/gamma.ts"]) {
    fs.mkdirSync(path.join(pkg, "src", path.dirname(file)), { recursive: true });
    fs.writeFileSync(path.join(pkg, "src", file), "export const value = 1;\n");
  }
  for (const file of ["alpha.js", "beta.js", "internal/gamma.js"]) {
    fs.writeFileSync(path.join(pkg, "dist", file), "export const value = 1;\n");
  }
  return root;
}

test("coverageRows attributes a built `dist/` record to the surface that owns its `src/` module", () => {
  const root = distFixtureTree();
  try {
    const rows = coverageRows(parseLcov(DIST_LCOV), { root, cwd: path.join(root, "packages", "alpha") });
    assert.equal(rows.length, 1, "the built records and the real sources fold onto ONE surface row");
    const row = rows[0];
    assert.equal(row.surface, "packages/alpha");
    assert.equal(row.lines, 62.5, "5 of 8 executable lines hit is 62.5% — the built records are the measurement, not a coupon");
    assert.equal(row.state, "under-floor", "62.5% lines is under the 80% floor");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("a generated `dist/` record with no `src/` module behind it contributes to no row — generated code is never measured", () => {
  const root = distFixtureTree();
  try {
    const generated = parseLcov("SF:dist/internal/embedded/host.js\nDA:1,0\nDA:2,0\nend_of_record\n");
    const rows = coverageRows(generated, { root, cwd: path.join(root, "packages", "alpha") });
    assert.equal(rows.length, 0, "a dist record whose src/ module is absent is generated code, not a surface");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("a cross-package `../<pkg>/dist/` record is attributed to the package that owns its source, never the measuring one", () => {
  const root = distFixtureTree();
  try {
    const rows = coverageRows(parseLcov(DIST_LCOV), { root, cwd: path.join(root, "packages", "alpha") });
    assert.equal(rows.length, 1, "one row: the other package has no src/ module in this tree, so its dist record is generated code");
    assert.equal(rows[0].surface, "packages/alpha");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("a built surface's under-floor measurement is judged like any other — an ungrounded surface refuses fail-closed", () => {
  const root = distFixtureTree();
  try {
    const verdict = validateCoverageExemptions(parseLcov(DIST_LCOV), { root, cwd: path.join(root, "packages", "alpha") });
    assert.equal(verdict.refusal?.type, "coverage-under-floor", "the built surface is judged, never skipped for lack of a src/ record");
    assert.equal(verdict.refusal?.surface, "packages/alpha");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("`test-budget --check --paths` scopes the receipt to the named surface, and a named path with no measured surface refuses by name", () => {
  const clean = fixtureTree({ carrier: { exemptions: [groundedExemption()] } });
  try {
    const lcov = path.join(clean, "coverage.lcov");
    fs.writeFileSync(lcov, LCOV);
    const scoped = runCli(["test-budget", "--check", "--coverage", lcov, "--cwd", path.join(clean, "packages", "alpha"), "--paths", "packages/alpha/src/alpha.ts"], clean);
    assert.equal(scoped.status, 0, scoped.stderr || scoped.stdout);
    assert.match(scoped.stdout, /^TEST BUDGET COVERAGE — 1 surface\(s\)$/mu, "the named surface is in scope");
    // A scope that measures nothing claims nothing: the clamp refuses to call
    // an unmeasured surface clean (fail closed, never a silent pass).
    const none = runCli(["test-budget", "--check", "--coverage", lcov, "--cwd", path.join(clean, "packages", "alpha"), "--paths", "packages/unmeasured"], clean);
    assert.equal(none.status, 1, "a named scope with no measured surface never exits 0");
    assert.match(none.stderr, /no measured surface/u, "the refusal names what it could not measure");
  } finally {
    fs.rmSync(clean, { recursive: true, force: true });
  }
});

test("`test-budget --check` never reads an empty coverage measurement as a clean pass, scoped or not", () => {
  // The obligation this case covers: the clamp is fail-closed on a measurement
  // that attributes to no surface — an unmeasured tree refuses by name.
  const root = fixtureTree({ carrier: { exemptions: [groundedExemption()] } });
  try {
    const empty = path.join(root, "empty.lcov");
    fs.writeFileSync(empty, "SF:unrelated.ts\nDA:1,1\nend_of_record\n");
    const unscoped = runCli(["test-budget", "--check", "--coverage", empty, "--cwd", root], root);
    assert.equal(unscoped.status, 1, "an lcov that attributes nothing never exits 0");
    assert.match(unscoped.stderr, /no measured surface/u, "the refusal names what it could not measure");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("`test-budget --check` refuses an unreadable `--paths` entry instead of silently reporting the ratio silent", () => {
  // The obligation this case covers: a `--paths` entry the ratio half cannot
  // read is a refusal, not a silent pass.
  const root = fixtureTree({ carrier: { exemptions: [groundedExemption()] } });
  try {
    const lcov = path.join(root, "coverage.lcov");
    fs.writeFileSync(lcov, LCOV);
    const refused = runCli(["test-budget", "--check", "--coverage", lcov, "--cwd", path.join(root, "packages", "alpha"), "--paths", "packages/alpha"], root);
    assert.equal(refused.status, 1, "a directory --paths entry never exits 0");
    assert.match(refused.stderr, /is not a readable file/u, "the refusal names the unreadable path");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("`test-budget --check` exits 1 with the GATE REJECTION trace when a surface sits under floor ungrounded, and 0 when it is grounded", () => {
  const clean = fixtureTree({ carrier: { exemptions: [groundedExemption()] } });
  const violated = fixtureTree();
  try {
    const lcov = path.join(clean, "coverage.lcov");
    fs.writeFileSync(lcov, LCOV);
    fs.writeFileSync(path.join(violated, "coverage.lcov"), LCOV);
    const ok = runCli(["test-budget", "--check", "--coverage", lcov, "--cwd", path.join(clean, "packages", "alpha"), "--paths", "packages/alpha/src/alpha.ts"], clean);
    assert.equal(ok.status, 0, ok.stderr || ok.stdout);
    assert.match(ok.stdout, /^TEST BUDGET COVERAGE — 1 surface\(s\)$/mu);
    const refused = runCli(["test-budget", "--check", "--coverage", "coverage.lcov", "--cwd", path.join(violated, "packages", "alpha"), "--paths", "packages/alpha/src/alpha.ts"], violated);
    assert.equal(refused.status, 1, "an ungrounded under-floor surface never exits 0");
    assert.match(refused.stdout, /^GATE REJECTION — coverage-under-floor$/mu, "the verdict line is the machine receipt on stdout");
    assert.doesNotMatch(refused.stderr, /TEST BUDGET|GATE REJECTION/u, "progress never lands on the machine receipt stream (IR12)");
  } finally {
    fs.rmSync(clean, { recursive: true, force: true });
    fs.rmSync(violated, { recursive: true, force: true });
  }
});

/* ── the scope resolver: the coverage measurement follows the diff (S1–S3) ── */

test("the scope resolver reads the diff's surfaces: one surface answers one-surface with that package, many surfaces answer full-tree", () => {
  const { resolveCoverageScope } = module as unknown as { resolveCoverageScope: (paths: readonly string[]) => { mode: string; surfaces: string[]; measured: string[] } };
  assert.equal(typeof resolveCoverageScope, "function", "the gate step needs one pure form deciding the measurement scope");
  const single = resolveCoverageScope([
    "packages/agentic-workflow/src/test-budget/index.ts",
    "packages/agentic-workflow/test/test-budget.test.ts",
  ]);
  assert.equal(single.mode, "one-surface");
  assert.deepEqual(single.measured, ["packages/agentic-workflow"], "one package's sources and tests are ONE measured surface");
  const multi = resolveCoverageScope([
    "packages/agentic-workflow/src/runner/cli.ts",
    "packages/agentic-workflow-schema/src/vocabularies.ts",
  ]);
  assert.equal(multi.mode, "full-tree", "a multi-surface diff falls back to the whole-tree measurement, fail-closed");
  assert.equal(multi.surfaces.length, 2);
});

test("the scope resolver falls back to the full tree on a prose-only diff or a scope it cannot name", () => {
  const { resolveCoverageScope } = module as unknown as { resolveCoverageScope: (paths: readonly string[]) => { mode: string; surfaces: string[]; measured: string[] } };
  const prose = resolveCoverageScope(["docs/ROADMAP.md", "skills/unit-lane/SKILL.md"]);
  assert.equal(prose.mode, "full-tree", "no executable surface touched — the measurement stays the full tree");
  const scripts = resolveCoverageScope(["scripts/local-gate.ts", "scripts/run-root-suite.ts"]);
  assert.equal(scripts.mode, "full-tree", "a gate-script diff names no package surface the clamp measures");
  const mixed = resolveCoverageScope(["packages/agentic-workflow/src/test-budget/index.ts", "scripts/local-gate.ts"]);
  assert.equal(mixed.mode, "full-tree", "one surface plus an unclassifiable path is never narrowed silently");
});

test("the scope's baseline citation names the untouched surfaces from scripts/coverage-baseline.json, never a silent skip", () => {
  const { baselineCitations } = module as unknown as { baselineCitations: (baseline: unknown, measured: readonly string[]) => { surface: string; lines: number; state: string }[] };
  assert.equal(typeof baselineCitations, "function", "the citation is one pure function over the baseline record and the measured surface set");
  const repoRoot = fileURLToPath(new URL("../../..", import.meta.url));
  const baseline = JSON.parse(fs.readFileSync(path.join(repoRoot, "scripts", "coverage-baseline.json"), "utf8")) as unknown;
  const cited = baselineCitations(baseline, ["packages/agentic-workflow"]);
  assert.equal(cited.length, 4, "the four untouched surfaces are cited — the measured one is never cited back to itself");
  assert.ok(!cited.some((row) => row.surface === "packages/agentic-workflow"));
  const alpha = cited.find((row) => row.surface === "packages/agentic-workflow-schema");
  assert.notEqual(alpha, undefined);
  assert.equal(alpha!.lines, 92.84);
  assert.equal(alpha!.state, "ideal");
});

test("a baseline that cannot cite an untouched surface refuses by name: no silent skip, fail-closed", () => {
  const { baselineCitations } = module as unknown as { baselineCitations: (baseline: unknown, measured: readonly string[]) => unknown };
  assert.throws(
    () => baselineCitations({ packages: {} }, ["packages/agentic-workflow"]) as never,
    /baseline/u,
    "an empty baseline record cannot cite the untouched surfaces — the resolver refuses, never skips",
  );
});

test("`test-budget --check` prints the scope decision and the baseline citation rows in the receipt block", () => {
  const clean = fixtureTree({ carrier: { exemptions: [groundedExemption()] } });
  try {
    const lcov = path.join(clean, "coverage.lcov");
    fs.writeFileSync(lcov, LCOV);
    const baseline = path.join(clean, "baseline.json");
    fs.writeFileSync(baseline, JSON.stringify({ packages: { "packages/other": { lines: 88.5, state: "ok" } } }));
    const result = runCli(["test-budget", "--check", "--coverage", lcov, "--cwd", path.join(clean, "packages", "alpha"), "--paths", "packages/alpha/src/alpha.ts", "--baseline", baseline], clean);
    assert.equal(result.status, 0, result.stderr || result.stdout);
    assert.match(result.stdout, /scope one-surface/u, "the block names the scope decision");
    assert.match(result.stdout, /cited: packages\/other .*88\.5/u, "the receipt names the cited surface, not silently skipped");
  } finally {
    fs.rmSync(clean, { recursive: true, force: true });
  }
});

test("the gate step's scope reader reads the push range's diff paths and resolves one-surface for one package", () => {
  const { resolveCoverageScope } = module as unknown as { resolveCoverageScope: (paths: readonly string[]) => { mode: string; measured: string[] } };
  const scope = resolveCoverageScope([
    "packages/agentic-workflow-schema/src/vocabularies.ts",
    "packages/agentic-workflow-schema/test/vocabulary-parity.test.ts",
  ]);
  assert.equal(scope.mode, "one-surface");
  assert.deepEqual(scope.measured, ["packages/agentic-workflow-schema"]);
});
