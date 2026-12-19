#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/review-citation/index.ts obligations=contract,failure-path

/**
 * review-citation.test.ts — unit 972 P1 (slice 1 / #825 AC1 + AC2): the gate
 * citation step the two retired ceremony passes fold into.
 *
 * The acceptance this suite judges:
 *  - AC1 — a standard-tier review's ceremony axes carry a gate citation: each
 *    gate class cites the `gate-receipt@1` receipt (digest as evidence) or is
 *    declared `prose-only` with an owner; no LLM pass spins up for them;
 *  - AC2 — a stale (or missing, or invalid) receipt produces a `re-run` finding,
 *    never a silent pass — asserted through the receipt's own freshness fixture,
 *    the class's `outcome` flipping to `rerun` and the `reruns` list naming it.
 *
 * `buildCitationReport` takes its judgment as an injected function, so the
 * stale/missing fixtures exercise the identical code path the live run does
 * without needing a gate to run; the real-receipt path is pinned separately
 * through `judgeGateReceipt` on a fixture receipt written by `assembleReceipt`.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

import {
  REVIEW_CITATION_CONTRACT,
  REVIEW_CITATION_OUTCOMES,
  REVIEW_CITATION_SCOPE,
  RETRIAGE_CONTRACT,
  RETRIAGE_DISPOSITIONS,
  buildCitationReport,
  classOfRow,
  inventoryRows,
  inventoryGateIds,
  readReceiptDigest,
  retriageReport,
  reviewCitationClasses,
} from "../src/review-citation/index.ts";
import type { CitationClass, CitationRefusal, CitationReport, JudgedReceipt, RetriageRow } from "../src/review-citation/index.ts";
import { judgeGateReceipt, assembleReceipt, buildManifest } from "../src/gate-receipt/index.ts";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

/** A fixture judgment (the shape `judge` returns); `changedPaths` is the stale fixture's extra field. */
type FixtureJudgement = JudgedReceipt & { changedPaths?: string[] };

const currentJudged = (digest = "digest-fixture"): FixtureJudgement => ({
  status: "current",
  verdict: "pass",
  consumed: true,
  blockers: [],
  route: null,
  digest,
});

const staleJudged = (changed = "scripts/local-gate.mjs"): FixtureJudgement => ({
  status: "stale",
  verdict: "fail",
  consumed: false,
  blockers: [`gate receipt is stale: ${changed}`],
  changedPaths: [changed],
  route: "re-run `runner gate-receipt run` before consuming the gate evidence",
  digest: "digest-old",
});

const missingJudged = (): FixtureJudgement => ({
  status: "missing",
  verdict: "fail",
  consumed: false,
  blockers: ["gate receipt is missing: .agentic-workflow/gate/gate-receipt.json"],
  changedPaths: [],
  route: "re-run `runner gate-receipt run` before consuming the gate evidence",
  digest: null,
});

/** A fixture class: these fixtures omit `carrier` (the inventory row's carrier is not read on the judge path). */
const citationClass = (entry: Omit<CitationClass, "carrier"> & { carrier?: string }): CitationClass => ({
  carrier: "script",
  ...entry,
});

/** Narrow the `buildCitationReport` union to its report arm (the refusal arm is asserted separately). */
const asReport = (result: CitationReport | CitationRefusal): CitationReport => {
  assert.ok(!("refused" in result), `expected a CitationReport, got refusal ${JSON.stringify(result)}`);
  return result as CitationReport;
};

test("a current green receipt folds as a pass row carrying the receipt digest as evidence", async () => {
  const report = asReport(await buildCitationReport({
    classes: [citationClass({ gate_class: "commit-format", evidence: "gate-receipt" })],
    judge: () => currentJudged("sha256-fixture-digest"),
  }));
  assert.equal(report.contract, REVIEW_CITATION_CONTRACT);
  assert.equal(report.verdict, "pass");
  const row = report.rows[0];
  assert.equal(row.outcome, "pass");
  assert.equal(row.fresh, "current");
  assert.equal(row.digest, "sha256-fixture-digest", "the receipt digest is the folded evidence");
  assert.equal(report.reruns.length, 0, "no re-run finding on a current green receipt");
});

test("AC2 — a stale receipt produces a re-run finding, never a silent pass", async () => {
  const report = asReport(await buildCitationReport({
    classes: [citationClass({ gate_class: "commit-format", evidence: "gate-receipt" })],
    judge: () => staleJudged("scripts/local-gate.mjs"),
  }));
  assert.equal(report.verdict, "fail");
  assert.equal(report.rows[0].outcome, "rerun");
  assert.equal(report.rows[0].fresh, "stale");
  assert.equal(report.reruns.length, 1);
  assert.equal(report.reruns[0].route, "re-run");
  assert.equal(report.reruns[0].gate_class, "commit-format");
  assert.match(report.reruns[0].detail, /stale/u);
  assert.equal(report.reruns[0].impact, "blocking");
});

test("AC2 — a missing receipt is a re-run finding, not an absent row", async () => {
  const report = asReport(await buildCitationReport({
    classes: [citationClass({ gate_class: "commit-format", evidence: "gate-receipt" })],
    judge: () => missingJudged(),
  }));
  assert.equal(report.verdict, "fail");
  assert.equal(report.rows[0].outcome, "rerun");
  assert.equal(report.rows[0].fresh, "missing");
  assert.equal(report.reruns[0].severity, "BLOCKER", "no receipt is a blocker, never a warning");
});

test("AC1 — a prose-only class is declared with its owner, not passed off as a receipt", async () => {
  const report = asReport(await buildCitationReport({
    classes: [citationClass({ gate_class: "ask-dont-infer", evidence: "prose-only", owner: "skills/unit-lane/references/DESIGN.md#block:ask-dont-infer@1" })],
    judge: () => {
      throw new Error("prose-only classes never consult the receipt");
    },
  }));
  assert.equal(report.verdict, "pass");
  assert.equal(report.rows[0].outcome, "pass");
  assert.equal(report.rows[0].fresh, "prose-only");
  assert.match(report.rows[0].detail, /prose-only — owner /u);
});

test("a class the inventory does not declare is refused (no invented gates)", async () => {
  const report = await buildCitationReport({
    classes: [citationClass({ gate_class: "phantom-gate", evidence: "gate-receipt" })],
    inventory: ["commit-format", "docs-language"],
    judge: () => currentJudged(),
  });
  assert.ok("refused" in report, "an unknown gate class is a refusal, not a report");
  assert.equal((report as CitationRefusal).refused, "unknown-gate-class");
  assert.deepEqual((report as CitationRefusal).unknown, ["phantom-gate"]);
});

test("the citation scope resolves entirely against this repo's own gate inventory", () => {
  const inventory = inventoryGateIds(repoRoot);
  for (const gateClass of REVIEW_CITATION_SCOPE) {
    assert.ok(inventory.includes(gateClass), `${gateClass} is a declared gate id in GATE_INVENTORY`);
  }
});

test("each citation class takes its evidence kind from the inventory row's carrier", () => {
  const rows = inventoryRows(repoRoot);
  const proseRow = rows.find((row) => row.carrier === "prose" && REVIEW_CITATION_SCOPE.includes(row["gate-id"]));
  assert.ok(proseRow, "the scope includes at least one prose-only class");
  const proseClass = classOfRow(proseRow);
  assert.equal(proseClass.evidence, "prose-only");
  assert.equal(proseClass.owner, proseRow.rederive);
  const scriptRow = rows.find((row) => row.carrier !== "prose" && REVIEW_CITATION_SCOPE.includes(row["gate-id"]));
  assert.equal(classOfRow(scriptRow!).evidence, "gate-receipt");
});

test("the outcome vocabulary is closed and every built row stays inside it", async () => {
  const report = asReport(await buildCitationReport({
    classes: [
      citationClass({ gate_class: "commit-format", evidence: "gate-receipt" }),
      citationClass({ gate_class: "ask-dont-infer", evidence: "prose-only", owner: "DESIGN.md" }),
    ],
    judge: () => currentJudged(),
  }));
  for (const row of report.rows) assert.ok(REVIEW_CITATION_OUTCOMES.includes(row.outcome));
});

test("rerun rows sort ahead of pass rows, so a blocker is never buried", async () => {
  const report = asReport(await buildCitationReport({
    classes: [
      citationClass({ gate_class: "docs-language", evidence: "gate-receipt" }),
      citationClass({ gate_class: "commit-format", evidence: "gate-receipt" }),
    ],
    judge: (entry) => (entry.gate_class === "docs-language" ? staleJudged() : currentJudged()),
  }));
  assert.equal(report.rows[0].gate_class, "docs-language");
  assert.equal(report.rows[0].outcome, "rerun");
});

test("the live judge path folds a real current receipt as pass and a stale one as re-run", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "review-citation-"));
  try {
    fs.mkdirSync(path.join(dir, ".agentic-workflow/gate"), { recursive: true });
    fs.mkdirSync(path.join(dir, "scripts"), { recursive: true });
    fs.writeFileSync(path.join(dir, "scripts/local-gate.mjs"), "// gate\n");
    fs.writeFileSync(path.join(dir, "bun.lock"), "lock\n");
    const entries = await buildManifest(dir);
    const receipt = await assembleReceipt({
      root: dir,
      argv: ["runner", "gate-receipt", "run"],
      now: "2026-12-17T00:00:00.000Z",
      headSha: "0".repeat(40),
      entries,
      result: { schema: "local-gate-result@1", steps: [{ id: "gate", status: "passed" }] },
      exitCode: 0,
      durationMs: 1,
      logRef: "gate-receipt.log",
    });
    fs.writeFileSync(
      path.join(dir, ".agentic-workflow/gate/gate-receipt.json"),
      JSON.stringify(receipt),
    );
    const fresh = await judgeGateReceipt({ root: dir });
    const reportFresh = asReport(await buildCitationReport({
      classes: [citationClass({ gate_class: "commit-format", evidence: "gate-receipt" })],
      judge: async () => ({ ...fresh, digest: readReceiptDigest(dir) }),
    }));
    assert.equal(reportFresh.verdict, "pass", "a freshly assembled current receipt folds as pass");
    assert.equal(reportFresh.rows[0].digest, receipt.manifest.digest);

    // Mutate a signed byte: the receipt is now stale and must route to re-run.
    fs.writeFileSync(path.join(dir, "scripts/local-gate.mjs"), "// gate changed\n");
    const stale = await judgeGateReceipt({ root: dir });
    const reportStale = asReport(await buildCitationReport({
      classes: [citationClass({ gate_class: "commit-format", evidence: "gate-receipt" })],
      judge: async () => ({ ...stale, digest: readReceiptDigest(dir) }),
    }));
    assert.equal(reportStale.verdict, "fail");
    assert.equal(reportStale.reruns.length, 1, "a mutated signed byte yields a re-run finding");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("reviewCitationClasses builds one class per in-scope inventory row", () => {
  const classes = reviewCitationClasses(repoRoot);
  assert.equal(classes.length, REVIEW_CITATION_SCOPE.length);
  for (const entry of classes) {
    assert.ok(["gate-receipt", "prose-only"].includes(entry.evidence));
    assert.ok(entry.gate_class.length > 0);
  }
});

// --- P3 (slice 1 / #825 S3): the prose-gate-inventory re-triage -------------

/** Read the machine-checked re-triage sweep report out of the inventory doc. */
const retriageRows = (): string[] => {
  const text = fs.readFileSync(path.join(repoRoot, "docs", "workflow", "GATE_INVENTORY.md"), "utf8");
  const lines = text.split("\n");
  const marker = lines.findIndex((line) => line.trim() === RETRIAGE_CONTRACT);
  assert.ok(marker > 0 && lines[marker - 1].trim() === "```text", `GATE_INVENTORY.md carries the ${RETRIAGE_CONTRACT} fenced block`);
  const rows: string[] = [];
  for (let index = marker + 1; index < lines.length; index += 1) {
    const trimmed = lines[index].trim();
    if (trimmed.startsWith("```")) break;
    if (trimmed === "" || trimmed.startsWith("#")) continue;
    rows.push(trimmed);
  }
  return rows;
};

test("P3 — the re-triage reports one disposition per in-scope class, never a silent skip", () => {
  const report = retriageReport(repoRoot);
  assert.equal(report.contract, RETRIAGE_CONTRACT);
  assert.equal(report.verdict, "pass", report.errors.map((e) => `${e.gate_class}: ${e.reason} — ${e.detail}`).join("\n"));
  assert.deepEqual(report.errors, []);
  assert.equal(report.rows.length, REVIEW_CITATION_SCOPE.length, "every citation-scope class carries a disposition");
  for (const row of report.rows) {
    assert.ok((RETRIAGE_DISPOSITIONS as readonly string[]).includes(row.disposition), `${row.gate_class}: disposition in the closed set`);
    assert.ok(row.gate_class.length > 0);
  }
});

test("P3 — a script/cli carrier's disposition names its machine owner; a prose carrier is an honest prose-only declaration", () => {
  const report = retriageReport(repoRoot);
  const byId = new Map(report.rows.map((row) => [row.gate_class, row]));
  const classes = reviewCitationClasses(repoRoot);
  for (const entry of classes) {
    const row = byId.get(entry.gate_class);
    assert.ok(row, `${entry.gate_class} carries a re-triage disposition`);
    if (entry.evidence === "gate-receipt") {
      assert.equal(row.disposition, "machine-owner", `${entry.gate_class} cites the gate receipt (a machine owner)`);
      assert.ok(row.owner.length > 0, `${entry.gate_class} names the machine that answers for it`);
    } else {
      assert.equal(row.disposition, "prose-only", `${entry.gate_class} is an honest prose-only declaration`);
      assert.ok(row.owner.length > 0, `${entry.gate_class} names its rederive owner`);
    }
  }
});

test("P3 — the sweep report names exactly the remaining prose-only checks, each with its disposition, and no class is skipped", () => {
  const rows = retriageRows();
  const header = rows.shift();
  assert.match(header!, /^gate_class \| disposition \| owner \| note$/u, "the re-triage block keeps its closed column order");
  const reported = new Set(rows.map((line) => line.split("|")[0].trim()));
  for (const gateClass of REVIEW_CITATION_SCOPE) {
    assert.ok(reported.has(gateClass), `${gateClass} is reported by the re-triage sweep`);
  }
  assert.equal(reported.size, REVIEW_CITATION_SCOPE.length, "the sweep reports the citation scope exactly once each");
});

test("P3 — a class the sweep report omits is refused, never silently dropped", () => {
  const report = retriageReport(repoRoot, { reportRows: [] });
  assert.equal(report.verdict, "fail");
  assert.ok(report.errors.some((error) => error.reason === "missing-disposition"));
});

test("P3 — a disposition that disagrees with the inventory row's carrier is refused", () => {
  const rows = inventoryRows(repoRoot);
  const proseRow = rows.find((row) => row.carrier === "prose" && REVIEW_CITATION_SCOPE.includes(row["gate-id"]));
  assert.ok(proseRow, "the scope includes at least one prose-only class");
  const forged: RetriageRow[] = [{ gate_class: proseRow["gate-id"], disposition: "machine-owner", owner: "forged", note: "forged" }];
  const report = retriageReport(repoRoot, { reportRows: forged });
  assert.equal(report.verdict, "fail");
  assert.ok(report.errors.some((error) => error.reason === "disposition-mismatch"), "a prose row cannot claim a machine owner");
});
