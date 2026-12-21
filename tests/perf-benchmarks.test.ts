#!/usr/bin/env node
// test-obligation: protects=scripts/perf-benchmarks.ts,skills/performance-patterns/references/PATTERNS.md,skills/performance-patterns/references/RULES.md obligations=contract,failure-path,convention

/**
 * perf-benchmarks.test.ts — the contract of `scripts/perf-benchmarks.ts`.
 *
 * The bench exists so no performance multiple is published unmeasured (issue
 * #870 S2/S8, resolved by the owner to "measure them here"). Its *numbers* can
 * never be asserted: a root suite runs under a 120s wall-clock killer with a 10s
 * per-test default, so an assertion on machine speed is flaky by construction.
 * What this suite pins is everything the numbers rest on:
 *
 *   * the catalogue ↔ bench parity gate (`--check`) — a documented pattern whose
 *     evidence cell names a case that does not exist is the drift that turns a
 *     measurement into a claim;
 *   * the refusals — an unknown case, a catalogue below the declared minimum, an
 *     evidence cell that names nothing, and a detector that does not compile each
 *     fail closed with one typed line;
 *   * the run itself emits one row per case with the fields a reader needs, and
 *     the exit code never depends on how fast the host is;
 *   * the bench is never composed into the repository gate (a timing gate step is
 *     the defect this repository's anti-flakiness rule forbids);
 *   * a detector reports what its published cell says — R5 never reports the
 *     `Object.freeze` form it excludes and R6 sees a parenthesized-arrow
 *     pipeline, so a rule's behaviour is pinned beside its compilation;
 *   * a flag the selected mode does not take refuses with exit 2 and the usage
 *     block, instead of being accepted and dropped with success.
 *
 * Fixtures live in a throwaway directory under the OS temp root and are removed
 * after each test; the live catalogue is read, never written.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BENCH = path.join(repoRoot, "scripts", "perf-benchmarks.ts");
const CATALOGUE = path.join(repoRoot, "skills", "performance-patterns", "references", "PATTERNS.md");
const RULES = path.join(repoRoot, "skills", "performance-patterns", "references", "RULES.md");

/**
 * The bench is bun-only (its live-store resolver imports `bun:sqlite` and a
 * bare `node` invocation is refused), so spawn bun first like the repository's
 * bun-first rule does, honouring `AGENTIC_WORKFLOW_BUN` as `local-gate` does.
 * When bun is absent, fall back to the current runtime (`process.execPath`)
 * so the suite still runs the bench's refusal path instead of hiding it.
 */
const BUN = process.env.AGENTIC_WORKFLOW_BUN ?? "bun";
const BENCH_RUNTIME = spawnSync(BUN, ["--version"], { stdio: "ignore" }).status === 0 ? BUN : process.execPath;

/** Run the bench; the caller reads `status`/`stdout`/`stderr`/`output`. */
function bench(argv: string[] = [], options: Record<string, unknown> = {}): {
  status: number | null;
  stdout: string;
  stderr: string;
  output: string;
} {
  const result = spawnSync(BENCH_RUNTIME, [BENCH, ...argv], {
    cwd: repoRoot,
    encoding: "utf8",
    ...options,
  });
  return {
    status: result.status,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
    output: `${result.stdout ?? ""}${result.stderr ?? ""}`,
  };
}

/** One throwaway tree with the two catalogue files the check reads. */
function fixture(catalogue: string, rules: string): { dir: string; cataloguePath: string; rulesPath: string } {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "perf-bench-"));
  const cataloguePath = path.join(dir, "PATTERNS.md");
  const rulesPath = path.join(dir, "RULES.md");
  fs.writeFileSync(cataloguePath, catalogue, "utf8");
  fs.writeFileSync(rulesPath, rules, "utf8");
  return { dir, cataloguePath, rulesPath };
}

/** A catalogue body with `count` well-formed rows, each naming `caseId`. */
function catalogueRows(count: number, caseId = "array-lookup"): string {
  const rows: string[] = ["| id | pattern | evidence | where |", "|---|---|---|---|"];
  for (let i = 1; i <= count; i += 1) rows.push(`| P${i} | pattern ${i} | bench:${caseId} | somewhere |`);
  return `${rows.join("\n")}\n`;
}

/** A rules table whose single detector compiles. */
const GOOD_RULES = "| rule | detector | severity |\n|---|---|---|\n| R1 | `/readFileSync\\([^)]*,\\s*[\"']utf8/u` | Warning |\n";

// ── The shipped catalogue is in step with the bench (S2/S8, O2/O3/O4) ──────

test("the shipped catalogue and the bench agree (S2, S8)", () => {
  const result = bench(["--check"]);
  assert.equal(result.status, 0, `--check refused the shipped catalogue:\n${result.output}`);
  assert.match(result.stdout, /^catalogue: \d+ rows · bench: \d+ cases · rules: \d+$/mu, result.output);
  const counts = /^catalogue: (\d+) rows · bench: (\d+) cases · rules: (\d+)$/mu.exec(result.stdout);
  assert.ok(counts !== null, `--check printed the counts line:\n${result.output}`);
  assert.ok(Number(counts[1]) >= 15, `the catalogue carries ${counts[1]} rows — the floor is 15`);
  assert.ok(Number(counts[2]) >= 1, "the bench carries at least one case");
  assert.ok(Number(counts[3]) >= 1, "the rules file carries at least one detector");
});

test("--list prints every case the catalogue cites (S2, S8)", () => {
  const listed = bench(["--list"]);
  assert.equal(listed.status, 0, listed.output);
  const ids = listed.stdout.split("\n").map((line) => line.trim()).filter(Boolean);
  assert.ok(ids.length >= 1, "at least one case id");
  assert.deepEqual([...ids].sort(), ids, "case ids print sorted");

  const cited = [...fs.readFileSync(CATALOGUE, "utf8").matchAll(/bench:([a-z0-9-]+)/gu)].map((m) => m[1]);
  assert.ok(cited.length >= 1, "the catalogue cites at least one bench case");
  for (const id of new Set(cited)) assert.ok(ids.includes(id), `catalogue cites ${id}, which --list never prints`);
});

// ── The refusals are typed and fail closed (S3, S8, O4/O5) ────────────────

test("a catalogue row naming an unknown case refuses", () => {
  const { dir, cataloguePath, rulesPath } = fixture(catalogueRows(15, "no-such-case"), GOOD_RULES);
  try {
    const result = bench(["--check", "--catalogue", cataloguePath, "--rules", rulesPath]);
    assert.equal(result.status, 1, `expected exit 1:\n${result.output}`);
    assert.match(result.stdout, /^unknown-case no-such-case$/mu, result.output);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("a catalogue below the declared minimum refuses", () => {
  const { dir, cataloguePath, rulesPath } = fixture(catalogueRows(3), GOOD_RULES);
  try {
    const result = bench(["--check", "--catalogue", cataloguePath, "--rules", rulesPath]);
    assert.equal(result.status, 1, `expected exit 1:\n${result.output}`);
    assert.match(result.stdout, /^too-few-rows 3$/mu, result.output);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("an evidence cell that names nothing refuses", () => {
  const body = `${catalogueRows(14)}\n| P15 | pattern 15 | unverified | somewhere |\n`;
  const { dir, cataloguePath, rulesPath } = fixture(body, GOOD_RULES);
  try {
    const result = bench(["--check", "--catalogue", cataloguePath, "--rules", rulesPath]);
    assert.equal(result.status, 1, `expected exit 1:\n${result.output}`);
    assert.match(result.stdout, /^missing-evidence P15$/mu, result.output);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("a detector that does not compile refuses", () => {
  const bad = "| rule | detector | severity |\n|---|---|---|\n| R1 | `/(unclosed/u` | Warning |\n";
  const { dir, cataloguePath, rulesPath } = fixture(catalogueRows(15), bad);
  try {
    const result = bench(["--check", "--catalogue", cataloguePath, "--rules", rulesPath]);
    assert.equal(result.status, 1, `expected exit 1:\n${result.output}`);
    assert.match(result.stdout, /^bad-detector R1$/mu, result.output);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("an unknown flag is a usage error", () => {
  const result = bench(["--not-a-flag"]);
  assert.equal(result.status, 2, `expected exit 2:\n${result.output}`);
  assert.match(result.output, /--not-a-flag/u, result.output);
});

// ── The run emits one row per case, and speed never decides the exit ───────

test("--smoke --json emits one row per case with the reader's fields", () => {
  const result = bench(["--smoke", "--json"]);
  assert.equal(result.status, 0, `the smoke run failed:\n${result.output}`);
  const parsed = JSON.parse(result.stdout);
  assert.ok(Array.isArray(parsed.cases) && parsed.cases.length >= 1, "cases is a non-empty array");
  for (const row of parsed.cases) {
    assert.equal(typeof row.id, "string", "every row names its case");
    assert.equal(typeof row.baseline, "string", `${row.id} names its baseline`);
    assert.equal(typeof row.candidate, "string", `${row.id} names its candidate`);
    assert.equal(typeof row.verdict, "string", `${row.id} carries a verdict`);
    assert.ok(Number.isFinite(row.ratio), `${row.id} carries a numeric ratio`);
    assert.ok(Number.isInteger(row.samples) && row.samples >= 1, `${row.id} counts its samples`);
  }
});

test("the bench is never composed into the repository gate", () => {
  const gate = fs.readFileSync(path.join(repoRoot, "scripts", "local-gate.ts"), "utf8");
  assert.doesNotMatch(gate, /perf-benchmarks/u, "a timing step in local-gate is the flaky gate this repository forbids");
});

// ── The D4 dimension-cut A/B fixture (issue #975 S4) ────────────────────────

test("dim-funnel-ab runs and names the fused top-K disagreement rate and its decision", () => {
  const result = bench(["--case", "dim-funnel-ab", "--smoke", "--json"]);
  assert.equal(result.status, 0, `dim-funnel-ab must exit 0:\n${result.output}`);
  const parsed = JSON.parse(result.stdout);
  const row = parsed.cases.find((entry: { id: string }) => entry.id === "dim-funnel-ab");
  assert.ok(row, "--case dim-funnel-ab emits its row");
  assert.ok(Number.isFinite(row.disagreementRate), "the row names the disagreement rate as a number");
  assert.ok(row.disagreementRate >= 0 && row.disagreementRate <= 1, "the rate is a share in [0, 1]");
  assert.match(row.disagreement, /top-10 fused slots disagree/u, "the row spells the metric out");
  assert.equal(typeof row.dataset, "string", "the row names the measured dataset (live-store or synthetic)");
  assert.equal(row.threshold, 0.05, "the D4 ship bar is 5% disagreement");
  assert.ok(["ship", "measured-negative"].includes(row.verdict), `the verdict is the D4 decision:\n${row.verdict}`);
  assert.equal(
    row.verdict,
    row.disagreementRate <= row.threshold ? "ship" : "measured-negative",
    "the decision maps the measured rate through the 5% bar",
  );
});

test("dim-funnel-ab is listed and the shipped catalogue cites it", () => {
  const listed = bench(["--list"]);
  assert.equal(listed.status, 0, listed.output);
  assert.ok(listed.stdout.split("\n").includes("dim-funnel-ab"), "--list prints dim-funnel-ab");
  const catalogue = fs.readFileSync(CATALOGUE, "utf8");
  assert.match(catalogue, /bench:dim-funnel-ab/u, "the catalogue cites the case (the parity gate requires it)");
});

test("dim-funnel-ab's row is also valid in the table form (the rate and verdict are printed)", () => {
  const result = bench(["--case", "dim-funnel-ab", "--smoke"]);
  assert.equal(result.status, 0, `the table form must exit 0:\n${result.output}`);
  assert.match(result.stdout, /dim-funnel-ab/u, "the row names its case");
  assert.match(result.stdout, /top-10 fused slots disagree/u, "the table prints the disagreement line");
  assert.match(result.stdout, /(ship|measured-negative)/u, "the table prints the D4 decision");
});

test("dim-funnel-ab degrades to the synthetic corpus when the store cannot be read", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dim-funnel-bad-"));
  const store = path.join(dir, "unreadable-store.db");
  fs.writeFileSync(store, "not a sqlite database", "utf8");
  try {
    const result = bench(["--case", "dim-funnel-ab", "--smoke", "--json"], {
      env: { ...process.env, PERF_DIM_FUNNEL_STORE: store },
    });
    assert.equal(result.status, 0, `an unreadable store must not fail the smoke run:\n${result.output}`);
    const row = JSON.parse(result.stdout).cases.find((entry: { id: string }) => entry.id === "dim-funnel-ab");
    assert.ok(row, "--case dim-funnel-ab emits its row");
    assert.equal(row.skipped, undefined, `a corrupt store degrades, never skips:\n${row.skipped}`);
    assert.equal(row.dataset, "synthetic", "the row names the pool it actually measured");
    assert.ok(["ship", "measured-negative"].includes(row.verdict), "the D4 decision still resolves");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// ── A detector's behaviour, not only its compilation (S3, external verify B2/A4) ──

/** One throwaway source file for `--scan`; removed by the caller. */
function sourceFile(body: string): { dir: string; file: string } {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "perf-scan-"));
  const file = path.join(dir, "sample.mjs");
  fs.writeFileSync(file, body, "utf8");
  return { dir, file };
}

test("R5 never reports the `Object.freeze` form its cell excludes", () => {
  const { dir, file } = sourceFile(
    ["export const FROZEN_ONE = Object.freeze({ a: 1 });", "export const PLAIN_TWO = { b: 2 };", ""].join("\n"),
  );
  try {
    const result = bench(["--scan", file]);
    assert.equal(result.status, 0, `the advisory scan stays exit 0:\n${result.output}`);
    assert.match(result.stdout, /R5 .*PLAIN_TWO/u, `the unfrozen export is the finding:\n${result.output}`);
    assert.doesNotMatch(result.stdout, /FROZEN_ONE/u, `the frozen export is what the cell excludes:\n${result.output}`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("R6 reports a parenthesized-arrow pipeline and keeps the identifier form", () => {
  const { dir, file } = sourceFile(
    [
      "const a = values.map(scale).filter(isEven);",
      "const b = values.map((v) => v * 2).filter((v) => v % 3 === 0);",
      "",
    ].join("\n"),
  );
  try {
    const result = bench(["--scan", file]);
    assert.equal(result.status, 0, result.output);
    const reported = result.stdout.split("\n").filter((line) => line.includes("R6"));
    assert.equal(reported.length, 2, `both eager pipelines are the same rule:\n${result.output}`);
    assert.match(result.stdout, /R6 .*const a =/u, `the identifier callback still reports:\n${result.output}`);
    assert.match(result.stdout, /R6 .*const b =/u, `the arrow callback with nested parens must report too:\n${result.output}`);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// ── An option the selected mode does not take refuses, never drops (external verify B3) ──

test("a flag outside the selected mode is a usage error, not a silent success", () => {
  const { dir, file } = sourceFile("export const PLAIN = 1;\n");
  try {
    const refusals = [
      ["--check", "--json"],
      ["--list", "--json"],
      ["--scan", file, "--json"],
      ["--catalogue", CATALOGUE],
      ["--case", "array-lookup", "--check"],
    ];
    for (const argv of refusals) {
      const result = bench(argv);
      assert.equal(result.status, 2, `expected exit 2 for \`${argv.join(" ")}\`:\n${result.output}`);
      assert.match(result.stderr, /usage:/u, `a refusal prints the usage block:\n${result.output}`);
    }
    // The combinations each mode does declare keep their previous behaviour.
    assert.equal(bench(["--check"]).status, 0, "--check alone still runs");
    assert.equal(bench(["--list"]).status, 0, "--list alone still runs");
    assert.equal(bench(["--smoke", "--json"]).status, 0, "--smoke --json still runs");
    assert.equal(bench(["--check", "--catalogue", CATALOGUE, "--rules", RULES]).status, 0, "--check with its two options still runs");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
