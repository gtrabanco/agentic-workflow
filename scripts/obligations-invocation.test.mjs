#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/bin/agentic-workflow.mjs,packages/agentic-workflow/src/unit-lineage/index.mjs obligations=contract,failure-path,boundary

/**
 * obligations-invocation.test.mjs — the producer-time invocation point of the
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
 * second copy of the ledger grammar.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const BIN = fileURLToPath(new URL("../packages/agentic-workflow/bin/agentic-workflow.mjs", import.meta.url));
const SLUG = "2999-plan-close";
const LEDGER_HEADER =
  "| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |";

/** A row in the nine-column shape with a real evidence cell. */
const row = (status) =>
  `| O1 | S1 | the plan declares its obligations | P1 | P1 | unit-lane:plan | \`bun test\` | the suite line in \`## Log\` | ${status} |`;
const LEDGER_TABLE = `${LEDGER_HEADER}\n|---|---|---|---|---|---|---|---|---|\n${row("planned")}\n`;

/** The pasted triage block the router prints, in its own shape. */
const TRIAGE_BLOCK =
  "```text\nTRIAGE — 2999-plan-close (fix)\nSteps: plan, implement, evidence\nSkipped: release: not a feature\nBudget: strong\n```\n";

/** A throwaway checkout whose `docs/<tree>/<slug>/SPEC.md` exists. */
function workspace(t, tree = "features") {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "obligations-plan-close-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  fs.mkdirSync(path.join(root, "docs", tree, SLUG), { recursive: true });
  return root;
}

/**
 * A unit doc created by the crate itself, so the section contract is the real
 * one and the fixture cannot drift from it. `plan` decides what is added:
 * `none` (design stage), `plan` (the pasted triage block + a phase bullet) or
 * `plan+embedded` / `plan+separate` (also a ledger home).
 */
function unitDoc(root, tree, { plan = "none", ledger = false } = {}) {
  const created = spawnSync(process.execPath, [BIN, "unit-doc", SLUG, "create", "--dir", root], { encoding: "utf8" });
  assert.equal(created.status, 0, `fixture create failed: ${created.stdout}${created.stderr}`);
  const docPath = path.join(root, "docs", tree, SLUG, "SPEC.md");
  let text = fs.readFileSync(docPath, "utf8");
  if (plan === "plan" || plan === "plan+embedded" || plan === "plan+separate") {
    // the phase bullet the router reads as plan output
    text = text.replace(/^## Tasks$/m, "## Tasks\n\n- P1 — cut the ledger (validator: `bun test` exits 0)\n");
    // the pasted triage block, replacing the template's placeholder quote
    text = text.replace(/(## Triaged steps\n)([\s\S]*?)(\n## )/, `$1\n${TRIAGE_BLOCK}$3`);
  }
  if (ledger) text = text.replace(/^## Evidence$/m, `## Evidence\n\n### Obligations\n\n${LEDGER_TABLE}`);
  fs.writeFileSync(docPath, text);
  if (plan === "plan+separate") fs.writeFileSync(path.join(root, "docs", tree, SLUG, "planning-obligations.md"), LEDGER_TABLE);
  return docPath;
}

const validate = (root) =>
  spawnSync(process.execPath, [BIN, "unit-doc", SLUG, "validate", "--dir", root], { encoding: "utf8", timeout: 120000 });

test("plan done + no ledger home: the producer-time op fails, names the reason and the repair route", (t) => {
  const root = workspace(t);
  unitDoc(root, "features", { plan: "plan" });
  const result = validate(root);
  assert.equal(result.status, 1, `a plan-done doc with no ledger must fail: ${result.stdout}${result.stderr}`);
  const report = JSON.parse(result.stdout);
  assert.equal(report.ok, false, "the machine answer says the document is not ready");
  assert.ok(report.violations.some((v) => /obligation ledger/.test(v)), `the violation names the missing ledger: ${report.violations.join(" | ")}`);
  assert.ok(report.violations.some((v) => /\/execute-phase 2999-plan-close plan/.test(v)), "the violation carries the repair route");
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
  fs.writeFileSync(docPath, fs.readFileSync(docPath, "utf8").replace(/^## Findings$/m, "## FindingsRenamed"));
  const result = validate(root);
  assert.equal(result.status, 1);
  const report = JSON.parse(result.stdout);
  assert.ok(report.violations.some((v) => /Missing section: Findings/.test(v)), `the shape violation survives: ${report.violations.join(" | ")}`);
});
