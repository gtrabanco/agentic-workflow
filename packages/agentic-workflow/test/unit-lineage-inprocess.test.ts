#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/unit-lineage/index.ts obligations=contract,failure-path,boundary

/**
 * unit-lineage-inprocess.test.ts — the in-process seam over the unit-lineage
 * family (issue #1040 coverage campaign, D20).
 *
 * `test/lane-era-lineage.test.ts` and `test/print-drift.test.ts` spawn
 * `bin/agentic-workflow.ts` for every case: a child's bytes are not
 * instrumented, so the module's exported pure surface — the triage-block
 * reader, the obligation table parser and closure classifier, the ledger
 * resolver, the triage currency comparison, the plan-output check, the printed
 * block reader, the print-drift verdict and the branch resolver — stays
 * unmeasured while the boundary looks pinned. This suite drives the same
 * exported functions in-process against throwaway trees.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { tempRoot } from "../../../scripts/temp-root.ts";

interface UnitLineageModule {
  OBLIGATION_STAGES: readonly string[];
  sectionBody: (text: string, name: string) => string | null;
  parseTriagedBlock: (doc: string) => Record<string, string> | null;
  parseObligationTable: (text: string | null | undefined) => { present: boolean; rows?: Array<{ id: string; status: string; evidence: string; cells: number; malformed?: { got: number; want: number } }>; headerCells?: number };
  classifyObligations: (ledger: unknown, stage?: string) => { ok: boolean; stage: string; count: number; verified: number; notApplicable: number; open: Array<{ id: string }>; faults: string[]; reason: string };
  obligationLedger: (doc: string, separateFileText: string | null) => { source: string; present: boolean; rows: unknown[]; ok?: boolean; reason?: string };
  obligationsVerdict: (input: { doc: string; separateLedgerText?: string | null; stage?: string }) => { ok: boolean; source: string; stage: string; count: number; reason: string };
  compareTriagedLines: (pasted: Record<string, string> | null, rederived: Record<string, string> | null) => string[];
  planOutputsPresent: (doc: string) => boolean;
  printedBlocks: (text: string, sectionName: string) => Array<{ name: string; body: string }>;
  printDriftFindings: (root: string, doc: string, slug: string, triageBlock: string | undefined) => string[];
  resolveUnitFromBranch: (root: string, branch: string) => null | { slug: string; dir: string; kind: string } | { ambiguous: string[] };
}
const api = (await import("../src/unit-lineage/index.ts")) as unknown as UnitLineageModule;

const TRIAGE_BLOCK = ["```text", "TRIAGE — 1-toy", "Steps: 2", "Skipped: 0", "Budget: 12", "```"].join("\n");

const TRIAGE_SECTION = `## Triaged steps\n\n${TRIAGE_BLOCK}\n`;

const TASKS_SECTION = "## Tasks\n\n- P1 — the first phase\n- P2 — the second phase\n";

const OBLIGATION_HEADER = "| obligation-id | required-evidence | status |";

function unitDoc({ obligations = "", tasks = TASKS_SECTION, triage = TRIAGE_SECTION }: { obligations?: string; tasks?: string; triage?: string } = {}): string {
  return ["# 1 — toy", "", "## Acceptance criteria", "", "- **AC1** — the toy answers.", "", triage, tasks, obligations, "## Log", ""].join("\n");
}

/* ------------------------------------------------------------ sectionBody */

test("sectionBody: a ## section's body stops at the next heading and is fence-aware", () => {
  const text = ["# doc", "", "## One", "", "body one", "```md", "## fake heading", "```", "tail one", "", "## Two", "", "body two", ""].join("\n");
  const body = api.sectionBody(text, "One");
  assert.ok(body !== null);
  assert.match(String(body), /body one/u);
  assert.match(String(body), /## fake heading/u, "a fenced heading is quoted text, never a boundary");
  assert.match(String(body), /tail one/u);
  assert.equal(api.sectionBody(text, "Missing"), null);
  assert.equal(api.sectionBody(text, "Two")?.trim(), "body two");
});

/* ---------------------------------------------------------- parseTriagedBlock */

test("parseTriagedBlock: reads the Steps/Skipped/Budget lines of the first fenced block", () => {
  const doc = unitDoc();
  const block = api.parseTriagedBlock(doc);
  assert.deepEqual(block, { Steps: "Steps: 2", Skipped: "Skipped: 0", Budget: "Budget: 12" });
});

test("parseTriagedBlock: answers null for a missing section, an unfenced block and a block missing one of the three lines", () => {
  assert.equal(api.parseTriagedBlock("# no triage here\n"), null);
  assert.equal(api.parseTriagedBlock(unitDoc({ triage: "## Triaged steps\n\nSteps: 2\nSkipped: 0\nBudget: 12\n" })), null);
  assert.equal(api.parseTriagedBlock(unitDoc({ triage: "## Triaged steps\n\n```text\nSteps: 2\nSkipped: 0\n```\n" })), null);
});

/* --------------------------------------------------------- obligation table */

test("parseObligationTable: reads rows with their status/evidence cells and ends at the first non-row line", () => {
  const text = [
    OBLIGATION_HEADER,
    "|---|---|---|",
    "| O1 | tests/x.test.ts:12 | verified |",
    "| O2 | — | planned |",
    "",
    "| obligation-id | other | status |",
    "| O9 | late table | verified |",
  ].join("\n");
  const table = api.parseObligationTable(text);
  assert.equal(table.present, true);
  assert.equal(table.headerCells, 3);
  assert.deepEqual(table.rows?.map((row) => [row.id, row.status, row.evidence]), [
    ["O1", "verified", "tests/x.test.ts:12"],
    ["O2", "planned", "—"],
  ], "the later table after the blank line is never read as this one's rows");
});

test("parseObligationTable: a short row is reported malformed with got/want instead of being reshaped", () => {
  const table = api.parseObligationTable([OBLIGATION_HEADER, "|---|---|---|", "| O1 | verified |"].join("\n"));
  assert.equal(table.rows?.length, 1);
  assert.deepEqual(table.rows?.[0].malformed, { got: 2, want: 3 });
});

test("parseObligationTable: absent or header-less text answers present:false", () => {
  assert.deepEqual(api.parseObligationTable(null), { present: false });
  assert.deepEqual(api.parseObligationTable("no table here\n"), { present: false });
});

/* ------------------------------------------------------ obligationLedger */

const OBLIGATIONS_ROW = (status: string, evidence = "tests/x.test.ts:12"): string => `| O1 | ${evidence} | ${status} |`;
const OBLIGATIONS_SECTION = `### Obligations\n\n${OBLIGATION_HEADER}\n|---|---|---|\n${OBLIGATIONS_ROW("verified")}\n`;

test("obligationLedger: the embedded subsection is the source, and a separate ledger beside it answers both and refuses", () => {
  const embedded = api.obligationLedger(unitDoc({ obligations: OBLIGATIONS_SECTION }), null);
  assert.equal(embedded.source, "embedded");
  assert.equal(embedded.present, true);

  const separateOnly = api.obligationLedger(unitDoc(), `${OBLIGATION_HEADER}\n|---|---|---|\n| O1 | tests/x.test.ts:12 | verified |\n`);
  assert.equal(separateOnly.source, "separate");
  assert.equal(separateOnly.present, true);

  const both = api.obligationLedger(unitDoc({ obligations: OBLIGATIONS_SECTION }), `${OBLIGATION_HEADER}\n|---|---|---|\n| O1 | tests/x.test.ts:12 | verified |\n`);
  assert.equal(both.source, "both");
  assert.equal(both.ok, false);
  assert.match(String(both.reason), /never both/u);

  const absent = api.obligationLedger(unitDoc(), null);
  assert.equal(absent.source, "absent");
  assert.equal(absent.present, false);
});

test("obligationLedger: a separate-file n/a note discharges the ledger without a table", () => {
  const ledger = api.obligationLedger(unitDoc(), "n/a: no obligations for this unit\n");
  assert.equal(ledger.source, "separate");
  assert.equal(ledger.present, true);
});

/* ---------------------------------------------------- classifyObligations */

test("classifyObligations: absent, failing and empty ledgers refuse at both stages", () => {
  const absent = api.classifyObligations({ present: false }, "close");
  assert.equal(absent.ok, false);
  assert.match(absent.reason, /no obligation ledger found/u);

  const failed = api.classifyObligations({ ok: false, present: true, rows: [], reason: "pre-classification refused" }, "close");
  assert.equal(failed.ok, false);
  assert.equal(failed.reason, "pre-classification refused");

  const empty = api.classifyObligations({ present: true, rows: [] }, "plan");
  assert.equal(empty.ok, false);
  assert.match(empty.reason, /obligation ledger is empty/u);
});

test("classifyObligations: verified closes at both stages, planned only at plan, evidenced n/a closes", () => {
  const ledger = api.obligationLedger(unitDoc({ obligations: `### Obligations\n\n${OBLIGATION_HEADER}\n|---|---|---|\n| O1 | tests/x.test.ts:1 | verified |\n| O2 | — | planned |\n| O3 | n/a: not applicable here | n/a |\n| O4 | tests/y.test.ts:9 | n/a |\n` }), null);

  const plan = api.classifyObligations(ledger, "plan");
  assert.equal(plan.ok, true, plan.reason);
  assert.equal(plan.count, 4);
  assert.equal(plan.verified, 1);
  assert.equal(plan.notApplicable, 2);

  const close = api.classifyObligations(ledger, "close");
  assert.equal(close.ok, false, "planned closes only at plan");
  assert.deepEqual(close.open.map((row) => row.id), ["O2"]);
  assert.match(close.reason, /open obligation rows: O2/u);
});

test("classifyObligations: an unevidenced n/a row keeps its own fault and a malformed row never closes", () => {
  const ledger = api.obligationLedger(unitDoc({ obligations: `### Obligations\n\n${OBLIGATION_HEADER}\n|---|---|---|\n| O1 | — | n/a |\n| O2 | verified |\n` }), null);
  const close = api.classifyObligations(ledger, "close");
  assert.equal(close.ok, false);
  assert.ok(close.faults.includes("O1: n/a without evidence"), close.faults.join(" | "));
  assert.ok(close.faults.some((fault) => /a table row carries 2 cells; the table's header declares 3/u.test(fault)), close.faults.join(" | "));
});

/* ------------------------------------------------------- obligationsVerdict */

test("obligationsVerdict: carries the resolved source beside the classification and defaults to close", () => {
  const doc = unitDoc({ obligations: `### Obligations\n\n${OBLIGATION_HEADER}\n|---|---|---|\n| O1 | tests/x.test.ts:1 | verified |\n` });
  const verdict = api.obligationsVerdict({ doc });
  assert.equal(verdict.ok, true, verdict.reason);
  assert.equal(verdict.stage, "close");
  assert.equal(verdict.source, "embedded");
  assert.equal(verdict.count, 1);
  assert.deepEqual(api.OBLIGATION_STAGES, ["plan", "close"]);

  const plan = api.obligationsVerdict({ doc, stage: "plan" });
  assert.equal(plan.stage, "plan");
});

/* ------------------------------------------------------- compareTriagedLines */

test("compareTriagedLines: identical blocks answer no difference, a changed line is named, and a missing block names all three", () => {
  const one = { Steps: "Steps: 2", Skipped: "Skipped: 0", Budget: "Budget: 12" };
  const two = { Steps: "Steps: 3", Skipped: "Skipped: 0", Budget: "Budget: 9" };
  assert.deepEqual(api.compareTriagedLines(one, one), []);
  assert.deepEqual(api.compareTriagedLines(one, two), ["Steps", "Budget"]);
  assert.deepEqual(api.compareTriagedLines(null, one), ["Steps", "Skipped", "Budget"]);
  assert.deepEqual(api.compareTriagedLines(one, null), ["Steps", "Skipped", "Budget"]);
});

/* ------------------------------------------------------- planOutputsPresent */

test("planOutputsPresent: needs the pasted triage block and at least one real Tasks phase; a fenced example bullet is no plan", () => {
  assert.equal(api.planOutputsPresent(unitDoc()), true);
  assert.equal(api.planOutputsPresent(unitDoc({ triage: "" })), false, "no triage block is no plan output");
  assert.equal(api.planOutputsPresent(unitDoc({ tasks: "## Tasks\n\nprose only\n" })), false, "an empty Tasks section is no plan output");
  assert.equal(api.planOutputsPresent(unitDoc({ tasks: "## Tasks\n\n```md\n- P1 — quoted example\n```\n" })), false, "a fenced example bullet is quoted text");
});

/* ---------------------------------------------------------- printedBlocks */

test("printedBlocks: a marker-less block is no print obligation and both markers are recognised", () => {
  const triageDoc = unitDoc();
  const blocks = api.printedBlocks(triageDoc, "Triaged steps");
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0].name, "Triaged steps");
  assert.match(blocks[0].body, /^TRIAGE — 1-toy$/mu);

  const markerless = api.printedBlocks("## Triaged steps\n\n```text\nSteps: 2\nSkipped: 0\nBudget: 12\n```\n", "Triaged steps");
  assert.deepEqual(markerless, []);

  const openQuestions = api.printedBlocks("## Open questions\n\n```text\nopen-questions@1\n{ \"closed\": [] }\n```\n", "Open questions");
  assert.equal(openQuestions.length, 1);
  assert.equal(openQuestions[0].name, "open-questions@1");

  assert.deepEqual(api.printedBlocks(unitDoc(), "Missing"), []);
});

/* -------------------------------------------------------- printDriftFindings */

test("printDriftFindings: a matching triage block emits no drift, a hand-added line and a missing required line are named", () => {
  const root = tempRoot("unit-lineage-inprocess-");
  fs.mkdirSync(path.join(root, "docs/features/1-toy"), { recursive: true });
  fs.writeFileSync(path.join(root, "docs/features/1-toy/SPEC.md"), unitDoc());

  const emitted = ["TRIAGE — 1-toy", "Steps: 2", "Skipped: 0", "Budget: 12"].join("\n");
  assert.deepEqual(api.printDriftFindings(root, unitDoc(), "1-toy", emitted), []);

  const drifted = emitted.replace("Budget: 12", "Budget: 99");
  const findings = api.printDriftFindings(root, unitDoc(), "1-toy", drifted);
  assert.equal(findings.length, 1);
  assert.match(findings[0], /print-drift — the `Triaged steps` block no longer matches/u);

  const missing = ["TRIAGE — 3-other", "Steps: 2", "Skipped: 0", "Budget: 12"].join("\n");
  assert.equal(api.printDriftFindings(root, unitDoc(), "1-toy", missing).length, 1, "a differing TRIAGE header is drift");

  // Without an emitted block the triage half is skipped; a marker-less open-questions doc emits nothing.
  assert.deepEqual(api.printDriftFindings(root, unitDoc(), "1-toy", undefined), []);
});

/* ---------------------------------------------------- resolveUnitFromBranch */

test("resolveUnitFromBranch: a branch number selects its unit, scoped by the branch type", () => {
  const root = tempRoot("unit-lineage-inprocess-branch-");
  for (const dir of ["docs/features/11-planned-unit", "docs/fix/11-fixy-unit", "docs/fix/12-alone"]) {
    fs.mkdirSync(path.join(root, dir), { recursive: true });
    fs.writeFileSync(path.join(root, dir, "SPEC.md"), "# unit\n");
  }
  assert.deepEqual(api.resolveUnitFromBranch(root, "feat/11-x"), {
    slug: "11-planned-unit",
    dir: path.join(root, "docs/features/11-planned-unit"),
    kind: "feature",
  });
  assert.deepEqual(api.resolveUnitFromBranch(root, "fix/11-x"), {
    slug: "11-fixy-unit",
    dir: path.join(root, "docs/fix/11-fixy-unit"),
    kind: "fix",
  });
  assert.deepEqual(api.resolveUnitFromBranch(root, "fix/12"), { slug: "12-alone", dir: path.join(root, "docs/fix", "12-alone"), kind: "fix" });

  assert.equal(api.resolveUnitFromBranch(root, ""), null);
  assert.equal(api.resolveUnitFromBranch(root, "nobranch"), null);
  assert.equal(api.resolveUnitFromBranch(root, "feat/x"), null, "a branch without a number names no unit");
  assert.equal(api.resolveUnitFromBranch(root, "fix/99-x"), null, "no matching folder is a legal null, never a guess");
});

test("resolveUnitFromBranch: an unscoped branch type searches both trees and reports ambiguity by name", () => {
  const root = tempRoot("unit-lineage-inprocess-ambiguous-");
  for (const dir of ["docs/features/11-planned-unit", "docs/fix/11-fixy-unit"]) {
    fs.mkdirSync(path.join(root, dir), { recursive: true });
    fs.writeFileSync(path.join(root, dir, "SPEC.md"), "# unit\n");
  }
  // An unscoped branch type searches both trees in order: docs/fix first, and a
  // single match there is the answer (the tree order is the contract).
  const unscoped = api.resolveUnitFromBranch(root, "work/11-x");
  assert.ok(unscoped !== null && !("ambiguous" in unscoped));
  assert.equal(unscoped.kind, "fix");
  assert.equal(unscoped.slug, "11-fixy-unit");

  // Ambiguity is reported by name when one tree carries several matching folders.
  const onlyFeatures = tempRoot("unit-lineage-inprocess-feature-only-");
  fs.mkdirSync(path.join(onlyFeatures, "docs/features/11-a"), { recursive: true });
  fs.writeFileSync(path.join(onlyFeatures, "docs/features/11-a/SPEC.md"), "# a\n");
  const reversed = api.resolveUnitFromBranch(onlyFeatures, "work/11-x");
  assert.ok(reversed !== null && !("ambiguous" in reversed));
  assert.equal(reversed.kind, "feature");

  fs.mkdirSync(path.join(root, "docs/fix/13-dupe-a"), { recursive: true });
  fs.writeFileSync(path.join(root, "docs/fix/13-dupe-a/SPEC.md"), "# a\n");
  fs.mkdirSync(path.join(root, "docs/fix/13-dupe-b"), { recursive: true });
  fs.writeFileSync(path.join(root, "docs/fix/13-dupe-b/SPEC.md"), "# b\n");
  const sameTree = api.resolveUnitFromBranch(root, "fix/13-x");
  assert.ok(sameTree !== null && "ambiguous" in sameTree);
  assert.deepEqual(sameTree.ambiguous.sort(), ["13-dupe-a", "13-dupe-b"]);
});
