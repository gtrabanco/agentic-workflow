#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/review-citation/index.mjs obligations=contract,failure-path

/**
 * review-citation.test.mjs — unit 972 P1 (slice 1 / #825 AC1 + AC2): the gate
 * citation step the two retired ceremony passes fold into.
 *
 * The acceptance this suite judges:
 *  - AC1 — a standard-tier review's ceremony axes carry a gate citation: each
 *    named gate class either cites the `gate-receipt@1` receipt (digest as
 *    evidence) or is declared `prose-only` with an owner; no LLM pass spins up
 *    for them;
 *  - AC2 — a stale (or missing, or invalid) receipt produces a `re-run` finding,
 *    never a silent pass — asserted through the receipt's own freshness codes
 *    fixture, the class's `outcome` flipping to `rerun` and the `runs` list
 *    naming the class.
 *
 * `buildCitationReport` takes its judgment as an injected function, so the
 * stale/missing fixtures exercise the identical code path the live run does
 * without needing a gate to run; the real-receipt path is pinned separately
 * through `judgeGateReceipt` on a fixture receipt written by `assembleReceipt`.
 */

import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

import {
  REVIEW_CITATION_CLASSES,
  REVIEW_CITATION_CONTRACT,
  REVIEW_CITATION_OUTCOMES,
  buildCitationReport,
  citationRow,
  inventoryGateIds,
  readReceiptDigest,
} from "../src/review-citation/index.mjs";
import { judgeGateReceipt, assembleReceipt, buildManifest } from "../src/gate-receipt/index.mjs";
import fs from "node:fs";
import os from "node:os";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

/** The fixture receipt document shape, written through the public assembler. */
const currentJudged = (digest = "digest-fixture") => ({
  status: "current",
  verdict: "pass",
  consumed: true,
  blockers: [],
  route: null,
  digest,
});

const staleJudged = (changed = "scripts/local-gate.mjs") => ({
  status: "stale",
  verdict: "fail",
  consumed: false,
  blockers: [`gate receipt is stale: ${changed}`],
  changedPaths: [changed],
  route: "re-run `runner gate-receipt run` before consuming the gate evidence",
  digest: "digest-old",
});

const missingJudged = () => ({
  status: "missing",
  verdict: "fail",
  consumed: false,
  blockers: ["gate receipt is missing: .agentic-workflow/gate/gate-receipt.json"],
  changedPaths: [],
  route: "re-run `runner gate-receipt run` before consuming the gate evidence",
  digest: null,
});

test("a current green receipt folds as a pass row carrying the receipt digest as evidence", async () => {
  const report = await buildCitationReport({
    classes: [{ gate_class: "gate-receipt", evidence: "gate-receipt" }],
    judge: () => currentJudged("sha256-fixture-digest"),
  });
  assert.equal(report.contract, REVIEW_CITATION_CONTRACT);
  assert.equal(report.verdict, "pass");
  const row = report.rows[0];
  assert.equal(row.outcome, "pass");
  assert.equal(row.fresh, "current");
  assert.equal(row.digest, "sha256-fixture-digest", "the receipt digest is the folded evidence");
  assert.equal(report.reruns.length, 0, "no re-run finding on a current green receipt");
});

test("AC2 — a stale receipt produces a re-run finding, never a silent pass", async () => {
  const report = await buildCitationReport({
    classes: [{ gate_class: "gate-receipt", evidence: "gate-receipt" }],
    judge: () => staleJudged("scripts/local-gate.mjs"),
  });
  assert.equal(report.verdict, "fail");
  assert.equal(report.rows[0].outcome, "rerun");
  assert.equal(report.rows[0].fresh, "stale");
  assert.equal(report.reruns.length, 1);
  assert.equal(report.reruns[0].route, "re-run");
  assert.equal(report.reruns[0].gate_class, "gate-receipt");
  assert.match(report.reruns[0].detail, /stale/u);
  assert.equal(report.reruns[0].impact, "blocking");
});

test("AC2 — a missing receipt is a re-run finding, not an absent row", async () => {
  const report = await buildCitationReport({
    classes: [{ gate_class: "gate-receipt", evidence: "gate-receipt" }],
    judge: () => missingJudged(),
  });
  assert.equal(report.verdict, "fail");
  assert.equal(report.rows[0].outcome, "rerun");
  assert.equal(report.rows[0].fresh, "missing");
  assert.equal(report.reruns[0].severity, "BLOCKER", "no receipt is a blocker, never a warning");
});

test("AC1 — a prose-only class is declared with its owner, not passed off as a receipt", async () => {
  const report = await buildCitationReport({
    classes: [
      { gate_class: "commit-format", evidence: "prose-only", owner: "AGENTS.md § Working rules" },
    ],
    judge: () => {
      throw new Error("prose-only classes never consult the receipt");
    },
  });
  assert.equal(report.verdict, "pass");
  assert.equal(report.rows[0].outcome, "pass");
  assert.equal(report.rows[0].fresh, "prose-only");
  assert.match(report.rows[0].detail, /AGENTS\.md § Working rules/u);
});

test("a gate-receipt class whose gate the inventory does not declare is refused (no invented gates)", async () => {
  const report = await buildCitationReport({
    classes: [{ gate_class: "phantom-gate", evidence: "gate-receipt" }],
    inventory: ["gate-receipt", "catalog-vocabulary"],
    judge: () => currentJudged(),
  });
  assert.equal(report.refused, "unknown-gate-class");
  assert.deepEqual(report.unknown, ["phantom-gate"]);
});

test("the citation map's receipt classes all resolve against this repo's own gate inventory", async () => {
  const inventory = inventoryGateIds(repoRoot);
  const receiptClasses = REVIEW_CITATION_CLASSES
    .filter((entry) => entry.evidence === "gate-receipt")
    .map((entry) => entry.gate_class);
  for (const gateClass of receiptClasses) {
    assert.ok(inventory.includes(gateClass), `${gateClass} is a declared gate id in GATE_INVENTORY`);
  }
});

test("the outcome vocabulary is closed and every built row stays inside it", async () => {
  const report = await buildCitationReport({
    classes: [
      { gate_class: "gate-receipt", evidence: "gate-receipt" },
      { gate_class: "commit-format", evidence: "prose-only", owner: "AGENTS.md" },
    ],
    judge: () => currentJudged(),
  });
  for (const row of report.rows) assert.ok(REVIEW_CITATION_OUTCOMES.includes(row.outcome));
});

test("rerun rows sort ahead of pass rows, so a blocker is never buried", async () => {
  const report = await buildCitationReport({
    classes: [
      { gate_class: "workspace-state", evidence: "gate-receipt" },
      { gate_class: "gate-receipt", evidence: "gate-receipt" },
    ],
    judge: (entry) => (entry.gate_class === "workspace-state" ? staleJudged() : currentJudged()),
  });
  assert.equal(report.rows[0].gate_class, "workspace-state");
  assert.equal(report.rows[0].outcome, "rerun");
});

test("the live judge path folds a real current receipt as pass and a stale one as re-run", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "review-citation-"));
  try {
    await fs.promises.mkdir(path.join(dir, ".agentic-workflow/gate"), { recursive: true });
    await fs.promises.mkdir(path.join(dir, "scripts"), { recursive: true });
    await fs.promises.writeFile(path.join(dir, "scripts/local-gate.mjs"), "// gate\n");
    await fs.promises.writeFile(path.join(dir, "bun.lock"), "lock\n");
    const entries = await buildManifest(dir);
    const receipt = await assembleReceipt({
      root: dir,
      argv: ["runner", "gate-receipt", "run"],
      now: "2026-12-17T00:00:00.000Z",
      headSha: "0".repeat(40),
      entries,
      steps: [{ id: "gate", status: "passed", duration_ms: 1 }],
      failedExit: null,
      durationMs: 1,
      logRef: "gate-receipt.log",
    });
    await fs.promises.writeFile(
      path.join(dir, ".agentic-workflow/gate/gate-receipt.json"),
      JSON.stringify(receipt),
    );
    const fresh = await judgeGateReceipt({ root: dir });
    const reportFresh = await buildCitationReport({
      classes: [{ gate_class: "gate-receipt", evidence: "gate-receipt" }],
      judge: async () => ({ ...fresh, digest: readReceiptDigest(dir) }),
    });
    assert.equal(reportFresh.verdict, "pass", "a freshly assembled current receipt folds as pass");
    assert.equal(reportFresh.rows[0].digest, receipt.manifest.digest);

    // Mutate a signed byte: the receipt is now stale and must route to re-run.
    await fs.promises.writeFile(path.join(dir, "scripts/local-gate.mjs"), "// gate changed\n");
    const stale = await judgeGateReceipt({ root: dir });
    const reportStale = await buildCitationReport({
      classes: [{ gate_class: "gate-receipt", evidence: "gate-receipt" }],
      judge: async () => ({ ...stale, digest: readReceiptDigest(dir) }),
    });
    assert.equal(reportStale.verdict, "fail");
    assert.equal(reportStale.reruns.length, 1, "a mutated signed byte yields a re-run finding");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
