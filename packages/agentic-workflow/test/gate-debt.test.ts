#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/gate-receipt/debt.ts obligations=contract,failure-path,routing

/**
 * gate-debt.test.ts — the standing-red debt counter (unit 1162 S6 / P10).
 *
 * The audit's seventh leak family: an identical out-of-scope gate red repeats
 * forever without forcing the fix lane. Every unit in sos repeated "the
 * pre-existing CSV-BOM assertion (fix #)" and the fix unit never opened.
 *
 * `gate-receipt run` folds each run's identical failed test ids into a bounded
 * cross-run ledger; past N (default 3) a failed test id answers a typed
 * `fix-debt` finding, which `workflow-status` emits routed to triage.
 *
 * Every assertion is against the module the runner consumes — never a copy.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";

import {
  GATE_DEBT_CONTRACT,
  GATE_DEBT_DEFAULT_THRESHOLD,
  GATE_DEBT_PATH,
  failFingerprint,
  readGateDebt,
  recordGateDebt,
  standingRedFindings,
} from "../src/gate-receipt/debt.ts";

const scratch = (): string => mkdtempSync(path.join(tmpdir(), "gate-debt-"));

test("gate-debt: the ledger path and the default threshold are published by the one owner", () => {
  assert.equal(GATE_DEBT_CONTRACT, "gate-debt@1");
  assert.equal(GATE_DEBT_PATH, ".agentic-workflow/gate/gate-debt.json");
  assert.equal(GATE_DEBT_DEFAULT_THRESHOLD, 3);
});

test("gate-debt: the failing test id is the fingerprint — a fragment without one is not a debt", () => {
  assert.equal(failFingerprint("not ok 1 - the CSV-BOM assertion"), "not ok 1 - the CSV-BOM assertion");
  // A fragment that names no test id cannot be counted across runs: two runs
  // that both fail must be proven the same red, never merely both red.
  assert.equal(failFingerprint("error: something went wrong"), null);
  assert.equal(failFingerprint(""), null);
});

test("gate-debt: the gate's own failure fragments are fingerprinted for both runtimes", () => {
  // Bun's runner prints `(fail) <title> [<duration>]`; node's spec reporter
  // prints `✖ <title> (<duration>)`. Both name the test title, never a TAP id.
  assert.equal(failFingerprint("(fail) the CSV-BOM assertion [4.29ms]"), "the CSV-BOM assertion");
  assert.equal(failFingerprint("✖ the CSV-BOM assertion (1.856782ms)"), "the CSV-BOM assertion");
  // The same test title in either reporter is one debt id, not two.
  assert.equal(
    failFingerprint("(fail) the CSV-BOM assertion [4.29ms]"),
    failFingerprint("✖ the CSV-BOM assertion (1.856782ms)"),
    "the two reporter shapes name the same test",
  );
  // A red whose fragment carries no test title is still not a debt.
  assert.equal(failFingerprint("error: boom"), null);
  assert.equal(failFingerprint(" 1 fail"), null);
});

test("gate-debt: a run of identical bun fragments past N answers one fix-debt finding", () => {
  const root = scratch();
  try {
    const shapecase = "(fail) the CSV-BOM assertion [4.29ms]";
    recordGateDebt({ root, failed: [shapecase], now: "2026-12-31T00:00:00Z" });
    recordGateDebt({ root, failed: [shapecase], now: "2026-12-31T01:00:00Z" });
    const third = recordGateDebt({ root, failed: [shapecase], now: "2026-12-31T02:00:00Z" });
    assert.equal(third.counts["the CSV-BOM assertion"], 3);
    const findings = standingRedFindings(third);
    assert.equal(findings.length, 1);
    assert.equal(findings[0].failed_id, "the CSV-BOM assertion");
    assert.equal(findings[0].runs, 3);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("gate-debt: identical failed test ids accumulate across runs and past N become a fix-debt finding", () => {
  const root = scratch();
  try {
    const first = recordGateDebt({ root, failed: ["not ok 1 - CSV-BOM assertion"], now: "2026-12-31T00:00:00Z" });
    assert.equal(first.counts["not ok 1 - CSV-BOM assertion"], 1);
    assert.deepEqual(standingRedFindings(first), [], "one sighting is below the threshold");

    recordGateDebt({ root, failed: ["not ok 1 - CSV-BOM assertion"], now: "2026-12-31T01:00:00Z" });
    const third = recordGateDebt({ root, failed: ["not ok 1 - CSV-BOM assertion"], now: "2026-12-31T02:00:00Z" });
    assert.equal(third.counts["not ok 1 - CSV-BOM assertion"], 3);

    const findings = standingRedFindings(third);
    assert.equal(findings.length, 1, "past N the standing red is a typed finding");
    assert.equal(findings[0].code, "fix-debt");
    assert.equal(findings[0].failed_id, "not ok 1 - CSV-BOM assertion");
    assert.equal(findings[0].runs, 3);
    assert.equal(findings[0].route, "triage");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("gate-debt: a run that passes the id resets its streak — a fixed red is no debt", () => {
  const root = scratch();
  try {
    recordGateDebt({ root, failed: ["not ok 1 - CSV-BOM assertion"], now: "2026-12-31T00:00:00Z" });
    recordGateDebt({ root, failed: ["not ok 1 - CSV-BOM assertion"], now: "2026-12-31T01:00:00Z" });
    const green = recordGateDebt({ root, failed: [], now: "2026-12-31T02:00:00Z" });
    assert.equal(green.counts["not ok 1 - CSV-BOM assertion"], undefined, "the id leaves the ledger once it passes");

    // And past N from a fresh streak, on a second id, is still a finding.
    recordGateDebt({ root, failed: ["not ok 2 - second red"], now: "2026-12-31T03:00:00Z" });
    recordGateDebt({ root, failed: ["not ok 2 - second red"], now: "2026-12-31T04:00:00Z" });
    const past = recordGateDebt({ root, failed: ["not ok 2 - second red"], now: "2026-12-31T05:00:00Z" });
    assert.equal(standingRedFindings(past).length, 1);
    assert.equal(standingRedFindings(past)[0].failed_id, "not ok 2 - second red");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("gate-debt: the ledger is bounded, a missing or corrupt ledger is empty (never a fabricated debt)", () => {
  const root = scratch();
  try {
    assert.deepEqual(readGateDebt(root).counts, {}, "a missing ledger is empty");
    fs.mkdirSync(path.join(root, ".agentic-workflow/gate"), { recursive: true });
    fs.writeFileSync(path.join(root, GATE_DEBT_PATH), "{not json", "utf8");
    assert.deepEqual(readGateDebt(root).counts, {}, "a corrupt ledger is empty, never a fabricated debt");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("gate-debt: the recorded ledger stays on disk under the gitignored gate dir", () => {
  const root = scratch();
  try {
    recordGateDebt({ root, failed: ["not ok 1 - CSV-BOM assertion"], now: "2026-12-31T00:00:00Z" });
    const persisted = JSON.parse(fs.readFileSync(path.join(root, GATE_DEBT_PATH), "utf8"));
    assert.equal(persisted.contract, GATE_DEBT_CONTRACT);
    assert.equal(persisted.counts["not ok 1 - CSV-BOM assertion"], 1);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
