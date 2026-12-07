#!/usr/bin/env node
// test-obligation: protects=scripts/perf-benchmarks.mjs,skills/performance-patterns/references/PATTERNS.md obligations=contract,failure-path,convention

/**
 * perf-benchmarks.test.mjs — the contract of `scripts/perf-benchmarks.mjs`.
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
 *     the defect this repository's anti-flakiness rule forbids).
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
const BENCH = path.join(repoRoot, "scripts", "perf-benchmarks.mjs");
const CATALOGUE = path.join(repoRoot, "skills", "performance-patterns", "references", "PATTERNS.md");
const RULES = path.join(repoRoot, "skills", "performance-patterns", "references", "RULES.md");

/** Run the bench; the caller reads `status`/`stdout`/`stderr`/`output`. */
function bench(argv = [], options = {}) {
  const result = spawnSync(process.execPath, [BENCH, ...argv], {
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
function fixture(catalogue, rules) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "perf-bench-"));
  const cataloguePath = path.join(dir, "PATTERNS.md");
  const rulesPath = path.join(dir, "RULES.md");
  fs.writeFileSync(cataloguePath, catalogue, "utf8");
  fs.writeFileSync(rulesPath, rules, "utf8");
  return { dir, cataloguePath, rulesPath };
}

/** A catalogue body with `count` well-formed rows, each naming `caseId`. */
function catalogueRows(count, caseId = "array-lookup") {
  const rows = ["| id | pattern | evidence | where |", "|---|---|---|---|"];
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
  const gate = fs.readFileSync(path.join(repoRoot, "scripts", "local-gate.mjs"), "utf8");
  assert.doesNotMatch(gate, /perf-benchmarks/u, "a timing step in local-gate is the flaky gate this repository forbids");
});
