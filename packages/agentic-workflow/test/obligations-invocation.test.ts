#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/bin/agentic-workflow.ts,packages/agentic-workflow/src/unit-lineage/index.ts obligations=contract,failure-path,boundary

/**
 * obligations-invocation.test.ts — the producer-time invocation point of the
 * obligations rule (issue #842 S2/S7, `AC3`).
 *
 * The rule was coded and audit-only: `classifyObligations` refused an absent,
 * empty or open ledger, and the only thing that ran it was `unit-lineage`,
 * which only `audit-pr` consumes. So a lane could finish its plan step with no
 * ledger at all, every producer-time validator stayed green, and the failure
 * arrived as a merge-gate blocker — the class this unit retires.
 *
 * `unit-doc validate` is the producer-time op, and it now answers the one
 * question the moment the piece is due: *does this plan-done document resolve a
 * ledger home with at least one row?*
 *
 *   · plan-done (a pasted triage block + a `P<n>` bullet) with no ledger home
 *     fails, names the reason and the repair route, and exits non-zero;
 *   · the same document passes with either home (embedded or separate file);
 *   · a design-stage document — the template's own shape, both headings present
 *     and no plan — is not checked at all, because heading presence is not plan
 *     output;
 *   · the fix tree resolves too: a `docs/fix/<slug>` document is validated
 *     instead of answering ENOENT, because the units this defect burned live in
 *     both trees.
 *
 * What a "row" and a closed row mean is `unit-lineage`'s to say (and LEDGERS.md's
 * to own); this suite drives the CLI, so it asserts the invocation, never a
 * second copy of the ledger grammar. `docs/workflow/GATE_INVENTORY.md` cites this
 * file as the gate's suite: the shipped tree answers the plan-close verdict at
 * the producer-time op and again at push.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test, type TestContext } from "node:test";
import { fileURLToPath } from "node:url";

const BIN = fileURLToPath(new URL("../bin/agentic-workflow.ts", import.meta.url));
const SLUG = "2999-plan-close";
const LEDGER_HEADER =
  "| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |";

/** A row in the nine-column shape with a real evidence cell. */
const row = (status: string): string =>
  `| O1 | S1 | the plan declares its obligations | P1 | P1 | unit-lane:plan | \`bun test\` | the suite line in \`## Log\` | ${status} |`;
const LEDGER_TABLE = `${LEDGER_HEADER}\n|---|---|---|---|---|---|---|---|---|\n${row("planned")}\n`;

/** The pasted triage block the router prints, in its own shape. */
const TRIAGE_BLOCK =
  "```text\nTRIAGE — 2999-plan-close (fix)\nSteps: plan, implement, evidence\nSkipped: release: not a feature\nBudget: strong\n```\n";

/** A throwaway checkout whose `docs/<tree>/<slug>/SPEC.md` exists. */
function workspace(t: TestContext, tree = "features"): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "obligations-plan-close-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, "docs", tree, SLUG), { recursive: true });
  return root;
}

/**
 * A unit doc created by the crate itself, so the section contract is the real
 * one and the fixture cannot drift from it. `plan` decides what is added:
 * `none` (design stage — the template's own shape), `plan` (a phase bullet plus
 * the pasted triage block) or `plan+embedded` / `plan+separate` (also a ledger
 * home). The fix tree is served by creating in `docs/features` and moving the
 * document, because `unit-doc create` writes the feature home only.
 */
function unitDoc(root: string, tree: string, { plan = "none", ledger = false }: { plan?: string; ledger?: boolean } = {}): string {
  fs.mkdirSync(path.join(root, "docs", "features", SLUG), { recursive: true });
  const created = spawnSync(process.execPath, [BIN, "unit-doc", SLUG, "create", "--dir", root], { encoding: "utf8" });
  assert.equal(created.status, 0, `fixture create failed: ${created.stdout}${created.stderr}`);
  let docPath = path.join(root, "docs", "features", SLUG, "SPEC.md");
  let text = fs.readFileSync(docPath, "utf8");
  if (plan !== "none") {
    // the phase bullet the router reads as plan output
    text = text.replace(/^## Tasks$/m, "## Tasks\n\n- P1 — cut the ledger (validator: `bun test` exits 0)");
    // the pasted triage block, as its own section at the document's end
    text = `${text.trimEnd()}\n\n## Triaged steps\n\n${TRIAGE_BLOCK}`;
  }
  if (ledger) text = text.replace(/^## Evidence$/m, `## Evidence\n\n### Obligations\n\n${LEDGER_TABLE}`);
  fs.writeFileSync(docPath, text);
  if (plan === "plan+separate") fs.writeFileSync(path.join(root, "docs", "features", SLUG, "planning-obligations.md"), LEDGER_TABLE);
  if (tree !== "features") {
    const moved = path.join(root, "docs", tree, SLUG);
    fs.mkdirSync(moved, { recursive: true });
    for (const entry of fs.readdirSync(path.join(root, "docs", "features", SLUG))) {
      fs.renameSync(path.join(root, "docs", "features", SLUG, entry), path.join(moved, entry));
    }
    fs.rmSync(path.join(root, "docs", "features", SLUG), { recursive: true, force: true });
    docPath = path.join(moved, "SPEC.md");
  }
  return docPath;
}

const validate = (root: string) =>
  spawnSync(process.execPath, [BIN, "unit-doc", SLUG, "validate", "--dir", root], { encoding: "utf8", timeout: 120000 });

test("plan done + no ledger home: the producer-time op fails, names the reason and the repair route", (t) => {
  const root = workspace(t);
  unitDoc(root, "features", { plan: "plan" });
  const result = validate(root);
  assert.equal(result.status, 1, `a plan-done doc with no ledger must fail: ${result.stdout}${result.stderr}`);
  const report = JSON.parse(result.stdout);
  assert.equal(report.ok, false, "the machine answer says the document is not ready");
  assert.ok(report.violations.some((v: string) => /obligation ledger/.test(v)), `the violation names the missing ledger: ${report.violations.join(" | ")}`);
  assert.ok(report.violations.some((v: string) => /\/execute-phase 2999-plan-close plan/.test(v)), "the violation carries the repair route");
});

test("plan done + the embedded home: the producer-time op passes", (t) => {
  const root = workspace(t);
  unitDoc(root, "features", { plan: "plan+embedded", ledger: true });
  const result = validate(root);
  assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
  assert.deepEqual(JSON.parse(result.stdout), { ok: true, violations: [] });
});

test("plan done + the separate-file home: the producer-time op passes", (t) => {
  const root = workspace(t);
  unitDoc(root, "features", { plan: "plan+separate" });
  const result = validate(root);
  assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
  assert.deepEqual(JSON.parse(result.stdout), { ok: true, violations: [] });
});

test("design stage: both headings present and no plan output — the check never fires", (t) => {
  const root = workspace(t);
  unitDoc(root, "features", { plan: "none" });
  const result = validate(root);
  assert.equal(result.status, 0, `a design-stage doc is not checked: ${result.stdout}${result.stderr}`);
  assert.deepEqual(JSON.parse(result.stdout), { ok: true, violations: [] });
});

test("the fix tree resolves: a docs/fix plan-done doc is judged, never ENOENT", (t) => {
  const root = workspace(t, "fix");
  unitDoc(root, "fix", { plan: "plan" });
  const result = validate(root);
  assert.equal(result.status, 1, `a fix unit is judged like a feature: ${result.stdout}${result.stderr}`);
  assert.doesNotMatch(result.stderr, /ENOENT/, "the fix home is resolved, not refused");
  assert.equal(JSON.parse(result.stdout).ok, false);
});

test("a ledger followed by another table in the same section is read as its own table", (t) => {
  const root = workspace(t);
  const docPath = unitDoc(root, "features", { plan: "plan" });
  // `### Obligations` inserted right under `## Evidence`, so the Evidence table
  // follows it: the reader must stop at the table's own end instead of reading
  // that table's rows as ledger rows.
  fs.writeFileSync(docPath, fs.readFileSync(docPath, "utf8").replace(/^## Evidence$/m, `## Evidence\n\n### Obligations\n\n${LEDGER_TABLE}`));
  const result = validate(root);
  assert.equal(result.status, 0, `a ledger followed by a table must pass: ${result.stdout}${result.stderr}`);
  assert.deepEqual(JSON.parse(result.stdout), { ok: true, violations: [] });
});

test("the negative case is a real scan: a plan-done doc whose ledger has zero rows fails", (t) => {
  const root = workspace(t);
  unitDoc(root, "features", { plan: "plan" });
  const docPath = path.join(root, "docs", "features", SLUG, "SPEC.md");
  fs.writeFileSync(docPath, fs.readFileSync(docPath, "utf8").replace(/^## Evidence$/m, `## Evidence\n\n### Obligations\n\n${LEDGER_HEADER}\n|---|---|---|---|---|---|---|---|---|\n`));
  const result = validate(root);
  assert.equal(result.status, 1, `a vacuous ledger is a refusal, not a pass: ${result.stdout}`);
  assert.equal(JSON.parse(result.stdout).ok, false);
});

test("the section contract still refuses on its own — the plan-close check adds to it, never replaces it", (t) => {
  const root = workspace(t);
  const docPath = unitDoc(root, "features", { plan: "none" });
  fs.writeFileSync(docPath, fs.readFileSync(docPath, "utf8").replace(/^## Next$/m, "## NextStep"));
  const result = validate(root);
  assert.equal(result.status, 1);
  const report = JSON.parse(result.stdout);
  assert.ok(report.violations.some((v: string) => /Missing section: Next/.test(v)), `the shape violation survives: ${report.violations.join(" | ")}`);
});

// ── consumed fences (issue #917) ────────────────────────────────────────────
//
// The op is the plan-close chokepoint, so it is also where a unit's ledgers are
// consumed. Issue #917's field data: a corrupted `residual-promise@1` block in
// `decisions.md` (assumptions prose nested inside the record plus a stray second
// opener) survived two relay legs while this op answered `violations: []`,
// because it never opened the file at all. A record that cannot be read
// unambiguously now refuses here, naming the file and the offending opener.

/** The issue's corruption, verbatim in shape: prose nested, then a second opener. */
const CORRUPT_LEDGER = [
  "# decisions",
  "",
  "```text",
  "residual-promise@1",
  "surface | consumer | date | owner",
  "`theThing` | unit:docs/fix/2999-plan-close | 2026-12-10 | owner",
  "",
  "### Assumptions",
  "",
  "- this prose belongs to the unit, not to the record",
  "",
  "```text",
  "`other` | row:2999 | 2026-12-10 | owner",
  "```",
  "",
].join("\n");

const BALANCED_LEDGER = [
  "# decisions",
  "",
  "```text",
  "residual-promise@1",
  "surface | consumer | date | owner",
  "`theThing` | unit:docs/fix/2999-plan-close | 2026-12-10 | owner",
  "```",
  "",
].join("\n");

test("a corrupt consumed ledger refuses the plan-close op, naming the file and the opener line", (t) => {
  const root = workspace(t, "fix");
  unitDoc(root, "fix", { plan: "plan+separate" });
  const ledger = path.join(root, "docs", "fix", SLUG, "decisions.md");
  fs.writeFileSync(ledger, CORRUPT_LEDGER);
  const result = validate(root);
  assert.equal(result.status, 1, `a record nobody can read unambiguously must refuse: ${result.stdout}${result.stderr}`);
  const report = JSON.parse(result.stdout);
  assert.equal(report.ok, false);
  const fence = report.violations.filter((v: string) => /consumed-fence/.test(v));
  assert.equal(fence.length, 1, `one fence violation expected: ${report.violations.join(" | ")}`);
  assert.match(fence[0], /nested-opener/u);
  assert.match(fence[0], /docs\/fix\/2999-plan-close\/decisions\.md:\d+/u, "the message names the file and the opener line");
  assert.match(fence[0], /residual-promise@1/u);
});

test("a balanced consumed ledger keeps the plan-close op green", (t) => {
  const root = workspace(t, "fix");
  unitDoc(root, "fix", { plan: "plan+separate" });
  fs.writeFileSync(path.join(root, "docs", "fix", SLUG, "decisions.md"), BALANCED_LEDGER);
  const result = validate(root);
  assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
  assert.deepEqual(JSON.parse(result.stdout), { ok: true, violations: [] });
});
