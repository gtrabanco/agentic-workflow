// P9 — verification semantics: complete `stopOnFailure` sequencing + attribution
// (F65, SPEC S4/D3/AC2) and the AC5 authoritative-entry + determinism evidence
// for the published canonical vectors (F72).
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  assertDiagnosticAt,
  assertDiagnosticOn,
  assertOnlyDiagnostic,
  codesOf,
  describeDiagnostics,
} from "./fixtures/verification-diagnostics.mjs";
import {
  VERIFICATION_PLAN_CONTRACT_ID,
  VERIFICATION_RECEIPT_CONTRACT_ID,
  validateVerificationPlanV1,
  validateVerificationReceiptAgainstPlan,
  deriveVerificationVerdict,
  canonicalizeVerificationPlan,
  canonicalizeVerificationReceipt,
  digestVerificationPlan,
  digestVerificationReceipt,
  compareVerificationReceiptToCurrent,
  VERIFICATION_CANONICAL_VECTORS,
} from "../dist/index.js";
import { planVector, receiptVector } from "./fixtures/verification-vectors.mjs";

function command(id: string, stage: string, stopOnFailure: boolean): Record<string, any> {
  return {
    id,
    stage,
    executable: "npm",
    args: ["test"],
    workingDirectoryPolicy: "candidate-root",
    workingDirectory: null,
    timeoutMs: 30000,
    stopOnFailure,
    costClass: "cheap",
  };
}

// Declared order: lint (fast, stops) → test (fast) → build (fast) → deploy (full).
const PLAN: Record<string, any> = {
  contract: VERIFICATION_PLAN_CONTRACT_ID,
  commands: [command("lint", "fast", true), command("test", "fast", false), command("build", "fast", false), command("deploy", "full", true)],
};

function row(commandId: string, status: string, skipReason: string | null = null): Record<string, any> {
  const ran = status === "passed" || status === "failed";
  return {
    commandId,
    status,
    exitCode: ran ? (status === "passed" ? 0 : 1) : null,
    signal: null,
    startedAt: "2025-01-01T00:00:00Z",
    endedAt: "2025-01-01T00:00:01Z",
    stdout: null,
    stderr: null,
    skipReason,
  };
}

async function receiptFor(results: unknown, verdict: unknown, stageRequested = "full"): Promise<Record<string, any>> {
  return {
    contract: VERIFICATION_RECEIPT_CONTRACT_ID,
    planDigest: await digestPlan(PLAN),
    candidateSnapshotDigest: "e".repeat(64),
    acceptanceFingerprint: "f".repeat(64),
    stageRequested,
    results,
    verdict,
  };
}

const validatePlan = (plan: unknown): any => validateVerificationPlanV1(plan as never);
const validateReceipt = (receipt: unknown, plan: unknown): any => validateVerificationReceiptAgainstPlan(receipt as never, plan as never);
const verdict = (receipt: unknown, plan: unknown): string => deriveVerificationVerdict(receipt as never, plan as never) as string;
const canonicalPlan = (plan: unknown): string => canonicalizeVerificationPlan(plan as never) as string;
const canonicalReceipt = (receipt: unknown): string => canonicalizeVerificationReceipt(receipt as never) as string;
const digestPlan = (plan: unknown): any => digestVerificationPlan(plan as never);
const digestReceipt = (receipt: unknown): any => digestVerificationReceipt(receipt as never);
const compareCurrent = (receipt: unknown, plan: unknown, snap: string, fp: string): any =>
  compareVerificationReceiptToCurrent(receipt as never, plan as never, snap as never, fp as never);

// ---------------------------------------------------------------------------
// F65 — valid fail-fast chains
// ---------------------------------------------------------------------------

test("accepts the canonical fail-fast chain: every later row skipped with the trigger id", async () => {
  const receipt = await receiptFor(
    [
      row("lint", "failed"),
      row("test", "skipped", "lint"),
      row("build", "skipped", "lint"),
      row("deploy", "skipped", "lint"),
    ],
    "fail",
  );
  const result = await validateReceipt(receipt, PLAN);
  assert.equal(result.ok, true, describeDiagnostics(result));
  assert.equal(verdict(receipt, PLAN), "fail");
});

test("accepts a chain that stops early — a later command with NO row stays representable", async () => {
  // D7: missing rows are not a schema error; they surface as incompleteness.
  const receipt = await receiptFor(
    [row("lint", "failed"), row("test", "skipped", "lint")],
    "incomplete",
  );
  const result = await validateReceipt(receipt, PLAN);
  assert.equal(result.ok, true, describeDiagnostics(result));
});

test("accepts a non-passed row after a failing command that does NOT stop on failure", async () => {
  // `test`/`build` declare stopOnFailure: false, so a run may keep going; only a
  // trigger (non-passed row of a stopOnFailure command) freezes the rest.
  const plan = {
    contract: VERIFICATION_PLAN_CONTRACT_ID,
    commands: [command("lint", "fast", false), command("test", "fast", false)],
  };
  const receipt = {
    contract: VERIFICATION_RECEIPT_CONTRACT_ID,
    planDigest: await digestPlan(plan),
    candidateSnapshotDigest: "e".repeat(64),
    acceptanceFingerprint: "f".repeat(64),
    stageRequested: "full",
    results: [row("lint", "failed"), row("test", "passed")],
    verdict: "fail",
  };
  const result = await validateReceipt(receipt, plan);
  assert.equal(result.ok, true, describeDiagnostics(result));
});

// ---------------------------------------------------------------------------
// F65 — sequencing violations (red before this phase: all four were accepted)
// ---------------------------------------------------------------------------

test("rejects a passed row that ran after the stopOnFailure trigger", async () => {
  const receipt = await receiptFor(
    [row("lint", "failed"), row("test", "passed"), row("build", "skipped", "lint"), row("deploy", "skipped", "lint")],
    "fail",
  );
  const result = await validateReceipt(receipt, PLAN);
  assert.equal(result.ok, false, "a row after the stop cannot have executed");
  assertDiagnosticOn(result, "invalid-fail-fast", "status");
});

test("rejects a second non-passed row after the trigger — the run already stopped", async () => {
  const receipt = await receiptFor(
    [row("lint", "failed"), row("test", "failed"), row("build", "skipped", "lint"), row("deploy", "skipped", "lint")],
    "fail",
  );
  const result = await validateReceipt(receipt, PLAN);
  assert.equal(result.ok, false);
  assertDiagnosticOn(result, "invalid-fail-fast", "status");
});

test("rejects timed-out and infrastructure-error rows after the trigger", async () => {
  for (const status of ["timed-out", "infrastructure-error"]) {
    const receipt = await receiptFor(
      [row("lint", "failed"), row("test", status), row("build", "skipped", "lint"), row("deploy", "skipped", "lint")],
      "fail",
    );
    const result = await validateReceipt(receipt, PLAN);
    assert.equal(result.ok, false, `${status} after the stop must be rejected`);
  }
});

test("rejects a skipped row after the trigger attributed to another command", async () => {
  // The receipt below was ACCEPTED before F65: `test` is earlier than `build`,
  // non-passed and stopOnFailure, so D3's per-row check approved `build`'s reason —
  // but the run stopped at `lint`, so `test` never ran and cannot be the reason.
  const plan = {
    contract: VERIFICATION_PLAN_CONTRACT_ID,
    commands: [command("lint", "fast", true), command("test", "fast", true), command("build", "fast", false), command("deploy", "full", false)],
  };
  const receipt = {
    contract: VERIFICATION_RECEIPT_CONTRACT_ID,
    planDigest: await digestPlan(plan),
    candidateSnapshotDigest: "e".repeat(64),
    acceptanceFingerprint: "f".repeat(64),
    stageRequested: "full",
    results: [
      row("lint", "failed"),
      row("test", "failed"),          // ran after the stop -> sequencing violation
      row("build", "skipped", "test"), // attributed to a command that never ran
      row("deploy", "skipped", "lint"),
    ],
    verdict: "fail",
  };
  const result = await validateReceipt(receipt, plan);
  assert.equal(result.ok, false, describeDiagnostics(result));
  assertDiagnosticOn(result, "invalid-fail-fast", "skipReason");
});

test("an unattributed skip after the trigger stays valid but incomplete (D3 null rule)", async () => {
  // D3: a skipped row MAY carry null and then yields verdict `incomplete` — the
  // sequencing rule must not turn a representable gap into an invalid receipt.
  const receipt = await receiptFor(
    [row("lint", "failed"), row("test", "skipped"), row("build", "skipped", "lint"), row("deploy", "skipped", "lint")],
    "incomplete",
  );
  const result = await validateReceipt(receipt, PLAN);
  assert.equal(result.ok, true, describeDiagnostics(result));
});

test("a timeout is a trigger too — later rows must be skipped with its id", async () => {
  const timedOut = await receiptFor(
    [row("lint", "timed-out"), row("test", "skipped", "lint"), row("build", "skipped", "lint"), row("deploy", "skipped", "lint")],
    "fail",
  );
  assert.equal((await validateReceipt(timedOut, PLAN)).ok, true);

  // Self-attribution (`test` naming itself) is not the trigger id.
  const drifted = { ...timedOut, results: [row("lint", "timed-out"), row("test", "skipped", "test"), ...timedOut.results.slice(2)] };
  const bad = await validateReceipt(drifted, PLAN);
  assert.equal(bad.ok, false, "self-attribution must be rejected");
});

// F98 (adversarial review @3112e34): a skip reason must identify a command
// that actually failed, timed out, or hit infrastructure error. A skipped row
// never ran and therefore cannot trigger fail-fast for another row.
test("rejects fail-fast attribution to a skipped command while accepting a failed trigger", async () => {
  const plan = {
    contract: VERIFICATION_PLAN_CONTRACT_ID,
    commands: [command("a", "fast", true), command("b", "fast", false)],
  };
  const base = {
    contract: VERIFICATION_RECEIPT_CONTRACT_ID,
    planDigest: await digestPlan(plan),
    candidateSnapshotDigest: "e".repeat(64),
    acceptanceFingerprint: "f".repeat(64),
    stageRequested: "fast",
  };

  const skippedTrigger = await validateReceipt(
    { ...base, results: [row("a", "skipped"), row("b", "skipped", "a")], verdict: "incomplete" },
    plan,
  );
  assertOnlyDiagnostic(skippedTrigger, "invalid-skip", "/results/1/skipReason");

  const failedTrigger = await validateReceipt(
    { ...base, results: [row("a", "failed"), row("b", "skipped", "a")], verdict: "fail" },
    plan,
  );
  assert.equal(failedTrigger.ok, true, describeDiagnostics(failedTrigger));
});

// ---------------------------------------------------------------------------
// F72 — AC5: authoritative entries + determinism on the published vectors
// ---------------------------------------------------------------------------

test("both published vectors pass their authoritative public entries", async () => {
  const plan = planVector();
  const planRes = validatePlan(plan);
  assert.equal(planRes.ok, true, "plan vector must pass the sole plan entry");

  const receipt = receiptVector(await digestPlan(planRes.plan));
  const receiptRes = await validateReceipt(receipt, planRes.plan);
  assert.equal(receiptRes.ok, true, "receipt vector must pass the sole receipt entry");
  assert.equal(receiptRes.receipt.verdict, "pass");
});

test("vector payloads are the ones the published digests lock", async () => {
  assert.equal(VERIFICATION_CANONICAL_VECTORS[0].digest, await digestPlan(planVector()));
  assert.equal(VERIFICATION_CANONICAL_VECTORS[1].digest, await digestReceipt(receiptVector(await digestPlan(planVector()))));
});

test("repeated canonicalize, digest and verdict calls are deeply equal", async () => {
  const plan = planVector();
  const receipt = receiptVector(await digestPlan(plan));

  assert.deepStrictEqual(canonicalPlan(plan), canonicalPlan(plan));
  assert.deepStrictEqual(canonicalReceipt(receipt), canonicalReceipt(receipt));
  assert.deepStrictEqual(await digestPlan(plan), await digestPlan(plan));
  assert.deepStrictEqual(await digestReceipt(receipt), await digestReceipt(receipt));
  assert.deepStrictEqual(verdict(receipt, plan), verdict(receipt, plan));
  assert.deepStrictEqual(verdict(receipt, plan), "pass");
});

test("repeated freshness comparisons are deeply equal", async () => {
  const plan = planVector();
  const receipt = receiptVector(await digestPlan(plan));
  const first = await compareCurrent(receipt, plan, "a".repeat(64), "b".repeat(64));
  const second = await compareCurrent(receipt, plan, "a".repeat(64), "b".repeat(64));
  assert.deepStrictEqual(second, first);
  assert.deepStrictEqual(first, { fresh: true });
});

test("canonical calls do not mutate the submitted vectors", async () => {
  const plan = planVector();
  const receipt = receiptVector(await digestPlan(plan));
  const planBefore = JSON.parse(JSON.stringify(plan));
  const receiptBefore = JSON.parse(JSON.stringify(receipt));
  canonicalPlan(plan);
  canonicalReceipt(receipt);
  await digestPlan(plan);
  await digestReceipt(receipt);
  await verdict(receipt, plan);
  assert.deepStrictEqual(plan, planBefore);
  assert.deepStrictEqual(receipt, receiptBefore);
});
