#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/runner/ceremony/review.ts obligations=contract,failure-path,boundary
/**
 * ceremony-review-due.test.ts — the verdict computation of unit 753 (task P3,
 * AC1 + AC2): `ceremony review due <unit>` computes {kind, reasons} over the
 * unit's own ledger and nothing else.
 *
 * The pins, in acceptance-criteria order:
 * - AC1 (boundary parity): a task boundary alone never produces kind `due`.
 *   The boundary decides WHEN the op runs, never WHETHER review starts; the
 *   receipt's reasons must carry a published ground — the boundary accounting
 *   (budget_threshold), the tier's declared escalation (escalation_line), the
 *   explicit ask (user_ask) — or the verdict stays `not_due`. A passive tier
 *   with pending boundaries, and a reviewed boundary with nothing pending,
 *   both answer `not_due` with an empty reason set.
 * - AC2 (failed assessment): the tier/assessment input unavailable or failed
 *   is a named `not_due` receipt (`assessment_*` + the `assessment` field) —
 *   never inferred into `due`, never a preflight transition. The receipt still
 *   reports the missing proof when an explicit ask stands (clause 1's
 *   unconditional ground), and the reasons set names the ask, never the
 *   degraded input.
 * - AC3 (typing): every emitted kind and reason is a member of the
 *   schema-published closed vocabulary; every `due` carries at least one
 *   reason; a read is byte-stable across runs.
 *
 * The tier input is the row-97 classifier's verdict as the unit recorded it
 * (the `## Risk tier` block), read with the same reader `ceremony tier read`
 * uses — two callers, one answer. The boundary signals are the unit doc's own
 * `## Log` entries: `P<n>` phases recorded and `R<n>` reviews decided; a
 * pending boundary is a phase the last review has not covered.
 *
 * Every case runs the shipped bin against a throwaway repository, because that
 * is how a target project runs it.
 */

import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { REVIEW_DUE_KINDS, REVIEW_DUE_REASONS } from "@gtrabanco/agentic-workflow-schema";

const BIN = fileURLToPath(new URL("../bin/agentic-workflow.ts", import.meta.url));

/** A throwaway project carrying one fix unit; the log and tier blocks vary per case. */
function makeRepo(t: TestContext, specBody: string | string[]): string {
  const bodyText = Array.isArray(specBody) ? specBody.join("\n") : specBody;
  const root = mkdtempSync(join(tmpdir(), "review-due-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "docs/fix/77-toy"), { recursive: true });
  writeFileSync(join(root, "docs/fix/77-toy/SPEC.md"), [
    "# fix/77-toy",
    "",
    "## Acceptance criteria",
    "",
    "- AC1 — the toy answers.",
    bodyText,
  ].join("\n"));
  return root;
}

/** Run one ceremony operation in `root`; returns { code, json, stdout, stderr }. */
function ceremony(root: string, ...args: string[]) {
  try {
    const stdout = execFileSync(process.execPath, [BIN, "ceremony", ...args], { cwd: root, encoding: "utf8" });
    return { code: 0, stdout, json: JSON.parse(stdout), stderr: "" };
  } catch (error) {
    const failure = error as { status?: number; stdout?: string; stderr?: string };
    return { code: failure.status ?? 1, stdout: failure.stdout ?? "", json: safe(failure.stdout ?? ""), stderr: failure.stderr ?? "" };
  }
}

const safe = (text: string): unknown => { try { return JSON.parse(text); } catch { return null; } };

/** AC3 typing: every receipt carries the closed vocabulary and a due state it can ground. */
function assertTyped(receipt: { kind: string; reasons: string[] }): void {
  assert.ok(REVIEW_DUE_KINDS.includes(receipt.kind), `kind ${receipt.kind} is a published kind`);
  for (const reason of receipt.reasons) {
    assert.ok(REVIEW_DUE_REASONS.includes(reason), `reason ${reason} is a published reason`);
  }
  if (receipt.kind === "due") assert.ok(receipt.reasons.length > 0, "a due verdict names its ground");
}

/** The ## Log the boundary accounting reads; `reviews` carries R lines, `phases` P lines. */
const log = (entries: string[]): string => ["## Log", "", ...entries].join("\n");

const tierBlock = (tier: string): string => `## Risk tier\n\n- **Tier** — \`${tier}\`\n- **Task Size** — Understood + contained risk + resumable-from-diff\n`;

test("due: a task boundary alone never produces kind due (AC1)", (t) => {
  const root = makeRepo(t, [
    tierBlock("passive"),
    log([
      "- **P1** — 2026-11-12 02:00, the unit opened · abc1234.",
      "- **P2** — 2026-11-13 03:00, a second phase · def5678.",
    ]),
  ]);

  // A boundary event is the trigger for the computation, never a ground: the
  // passive tier owes no slice review, so two pending boundaries alone answer
  // not_due with an empty reason set.
  const receipt = ceremony(root, "review", "due", "77-toy");
  assert.equal(receipt.code, 0, receipt.stderr);
  assert.equal(receipt.json.kind, "not_due");
  assert.deepEqual(receipt.json.reasons, []);
  assert.equal(receipt.json.pending, 2);
  assert.equal(receipt.json.phases, 2);
  assert.equal(receipt.json.reviews, 0);
  assert.equal(receipt.json.tier, "passive");
  assertTyped(receipt.json);
});

test("due: a reviewed boundary advances only by a review, never by a boundary event (AC1)", (t) => {
  // Every recorded phase sits behind the last review: the accounting is
  // covered, so another boundary crossing answers not_due — a boundary event
  // does not advance the reviewed boundary.
  const root = makeRepo(t, [
    tierBlock("standard"),
    log([
      "- **P1** — 2026-11-12 02:00, the unit opened · abc1234.",
      "- **R1** — HEAD abc1234, cycle 1, verdict: PASS",
      "- **P2** — 2026-11-13 03:00, a second phase · def5678.",
    ]),
  ]);
  assert.equal(ceremony(root, "review", "due", "77-toy").json.pending, 1);

  const covered = makeRepo(t, [
    tierBlock("standard"),
    log([
      "- **P1** — 2026-11-12 02:00, the unit opened · abc1234.",
      "- **R1** — HEAD abc1234, cycle 1, verdict: PASS",
    ]),
  ]);
  const receipt = ceremony(covered, "review", "due", "77-toy");
  assert.equal(receipt.code, 0, receipt.stderr);
  assert.equal(receipt.json.kind, "not_due", "nothing pending is not due");
  assert.deepEqual(receipt.json.reasons, []);
  assert.equal(receipt.json.pending, 0);
  assertTyped(receipt.json);
});

test("due: the computed grounds are the tier's declared escalation, never a standard boundary", (t) => {
  // Unit 974 S2 (#828, D2): `budget_threshold` is retired — a standard tier
  // answers `not_due` at a boundary and reviews the union diff once at close;
  // the high tier's declared escalation line stands.
  const standard = makeRepo(t, [
    tierBlock("standard"),
    log([
      "- **P1** — 2026-11-12 02:00, the unit opened · abc1234.",
      "- **P2** — 2026-11-13 03:00, a second phase · def5678.",
    ]),
  ]);
  const standardReceipt = ceremony(standard, "review", "due", "77-toy").json;
  assert.equal(standardReceipt.kind, "not_due");
  assert.deepEqual(standardReceipt.reasons, [], "a standard tier fires no per-boundary due");
  assertTyped(standardReceipt);

  // A high tier declares escalation on the verdict itself: the named high-risk
  // item is the reason review arrives at each boundary, so the receipt names
  // the tier's line, never the boundary event.
  const high = makeRepo(t, [
    tierBlock("high"),
    log(["- **P1** — 2026-11-12 02:00, the unit opened · abc1234."]),
  ]);
  const highReceipt = ceremony(high, "review", "due", "77-toy").json;
  assert.equal(highReceipt.kind, "due");
  assert.deepEqual(highReceipt.reasons, ["escalation_line"]);
  assertTyped(highReceipt);
});

test("due: the explicit ask is the caller-side ground, over any tier state (AC1, clause 1)", (t) => {
  const root = makeRepo(t, [
    tierBlock("passive"),
    log(["- **P1** — 2026-11-12 02:00, the unit opened · abc1234."]),
  ]);
  const receipt = ceremony(root, "review", "due", "77-toy", "--ask").json;
  assert.equal(receipt.kind, "due", "an explicit user ask starts review on its own");
  assert.deepEqual(receipt.reasons, ["user_ask"]);
  assertTyped(receipt);

  // The ask also stands when nothing is pending — the user decides, not the
  // boundary accounting.
  const covered = makeRepo(t, [
    tierBlock("standard"),
    log([
      "- **P1** — 2026-11-12 02:00, the unit opened · abc1234.",
      "- **R1** — HEAD abc1234, cycle 1, verdict: PASS",
    ]),
  ]);
  assert.deepEqual(ceremony(covered, "review", "due", "77-toy", "--ask").json.reasons, ["user_ask"]);
});

test("due: an unavailable assessment is a named not_due receipt (AC2)", (t) => {
  // No `## Risk tier` section at all: the assessment input is missing, named,
  // and never inferred — any number of pending boundaries stay not_due.
  const missing = makeRepo(t, log(["- **P1** — 2026-11-12 02:00, the unit opened · abc1234."]));
  const missingReceipt = ceremony(missing, "review", "due", "77-toy").json;
  assert.equal(missingReceipt.kind, "not_due");
  assert.deepEqual(missingReceipt.reasons, ["assessment_missing"]);
  assert.deepEqual(missingReceipt.assessment, { input: "risk-tier", state: "missing" });
  assert.equal(missingReceipt.tier, null);
  assert.equal(missingReceipt.pending, 1);
  assertTyped(missingReceipt);

  // A section is present but the classifier's verdict does not resolve from
  // it: the assessment is recorded as failed, with the same fail-closed shape.
  const failed = makeRepo(t, [
    "## Risk tier\n\n- **Tier** — `weird-tokens`\n",
    log(["- **P1** — 2026-11-12 02:00, the unit opened · abc1234."]),
  ]);
  const failedReceipt = ceremony(failed, "review", "due", "77-toy").json;
  assert.equal(failedReceipt.kind, "not_due");
  assert.deepEqual(failedReceipt.reasons, ["assessment_failed"]);
  assert.deepEqual(failedReceipt.assessment, { input: "risk-tier", state: "failed" });
  assertTyped(failedReceipt);
});

test("due: the missing proof is still reported when an explicit ask stands (AC1 + AC2)", (t) => {
  const root = makeRepo(t, log(["- **P1** — 2026-11-12 02:00, the unit opened · abc1234."]));
  const receipt = ceremony(root, "review", "due", "77-toy", "--ask").json;
  assert.equal(receipt.kind, "due", "the ask is clause 1's own ground and is not gated by the assessment");
  assert.deepEqual(receipt.reasons, ["user_ask"], "the reasons never name the degraded input as a due ground");
  assert.deepEqual(receipt.assessment, { input: "risk-tier", state: "missing" }, "the missing proof is recorded on the receipt");
  assertTyped(receipt);
});

test("due: the op joins the review object's closed op set, and usage outside it is the usage class", (t) => {
  const root = makeRepo(t, log(["- **P1** — 2026-11-12 02:00, the unit opened · abc1234."]));

  const unknownOp = ceremony(root, "review", "teleport");
  assert.equal(unknownOp.code, 1);
  assert.equal(unknownOp.json.error, "unknown-op");
  assert.ok(unknownOp.json.ops.includes("due"), "the closed-world receipt names the op it carries");

  const noUnit = ceremony(root, "review", "due");
  assert.equal(noUnit.code, 1);
  assert.equal(noUnit.json.error, "missing-unit");

  const unknownSlug = ceremony(root, "review", "due", "99-absent");
  assert.equal(unknownSlug.code, 1);
  assert.equal(unknownSlug.json.error, "unknown-slug");

  const unknownFlag = ceremony(root, "review", "due", "77-toy", "--ghost");
  assert.equal(unknownFlag.code, 1);
  assert.equal(unknownFlag.json.error, "unknown-flag");

  const conflicting = ceremony(root, "review", "due", "77-toy", "--slug", "88-other");
  assert.equal(conflicting.code, 1);
  assert.equal(conflicting.json.error, "conflicting-unit");
});

test("due: the read is byte-stable across runs", (t) => {
  const root = makeRepo(t, [
    tierBlock("high"),
    log(["- **P1** — 2026-11-12 02:00, the unit opened · abc1234."]),
  ]);
  const first = ceremony(root, "review", "due", "77-toy").stdout;
  const second = ceremony(root, "review", "due", "77-toy").stdout;
  assert.equal(first, second, "same ledger, same receipt");
  assert.doesNotMatch(first, /"timestamp"|"generated/u, "no clock in a receipt");
});
