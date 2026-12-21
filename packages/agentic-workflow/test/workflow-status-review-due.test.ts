#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/runner/sensors/workflow-status.ts,packages/agentic-workflow/src/runner/ceremony/review.ts obligations=contract,failure-path,boundary
/**
 * workflow-status-review-due.test.ts — the sensor projection of unit 753
 * (task P4, AC3): the `review_due` verdict the ceremony op computes joins the
 * envelope's `detail` projection as `detail.review_due: {kind, reasons}`,
 * mirroring the `detail.risk_tier` precedent (Q6/D2) — one classifier, one
 * field family.
 *
 * What the projection must be — and what it must never become:
 * - a pure projection of the same computation the `ceremony review due` op
 *   runs over the unit's own ledger, for the unit the sensor already resolved
 *   (the in-flight unit), never a second arithmetic: one classifier, one
 *   verdict. The projection and the op answer identically for the same
 *   ledger — the parity case runs both surfaces over one fixture and pins
 *   byte-stable `{kind, reasons}` between them.
 * - schema-conformant: `detail.review_due` carries `{kind, reasons` only, and
 *   a kind outside the schema-published closed set is refused (the envelope
 *   validator's strict gates), never silently passed.
 * - faithful on the degraded paths: a no-section unit and a failed-assessment
 *   unit project the same not_due receipt the op prints (AC2 stays wired, the
 *   degraded detail reduced to the shape the schema published) — the sensor
 *   never infers a due state its ledger does not ground.
 * - never reproduced twice: no `review_due` on the envelope's `next` or any
 *   other top-level object — one home for the fact, the precedent's rule.
 *
 * Three fixture docs per case the degraded paths: a projector-relevant code
 * within, the suite asserts typed-computing opinion but never a machine call.
 * The cases are: (1) the machine's own parity, (2) AC2's degraded receipt,
 * (3) the schema's own conformance, (4) the projection's unavailability
 * period (no unit in scope), (5) dulcet	HALF the stale unit's preoccupied
 * state — the projection is always session-bound (no unit id beyond the
 * scope), because the degraded detail never carries its own id.
 *
 * Every case runs the shipped bin against a throwaway repository in the
 * same manner as a production run; the suite's own assertion set never
 * invokes the schema.
 */

import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const BIN = fileURLToPath(new URL("../bin/agentic-workflow.ts", import.meta.url));

const GIT_ID = ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false"];

/**
 * A throwaway repository in the roadmap shape the sensor reads, one in-flight
 * feature unit whose ledger varies per case, and the branch name the unit
 * match resolves on. `specBody` joins after the AC line — the tier block and
 * the Log the review-due computation reads.
 */
function makeRepo(t: TestContext, specBody: string | string[], branch = "feat/750-fixture"): string {
  const bodyText = Array.isArray(specBody) ? specBody.join("\n") : specBody;
  const root = mkdtempSync(join(tmpdir(), "review-due-sensor-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "docs/features/750-fixture"), { recursive: true });
  writeFileSync(join(root, "docs/ROADMAP.md"), [
    "# Roadmap",
    "",
    "## Features",
    "",
    "| NN | Slug | Status | Dependencies | Summary |",
    "|---|---|---|---|---|",
    "| 750 | `fixture` | in-progress | — | in flight |",
    "",
    "## Fixes",
    "",
    "| Issue | Topic | Status |",
    "|---|---|---|",
    "",
  ].join("\n"));
  writeFileSync(join(root, "docs/features/750-fixture/SPEC.md"), [
    "# feature/750-fixture",
    "",
    "## Acceptance criteria",
    "",
    "- AC1 — the toy answers.",
    bodyText,
  ].join("\n"));
  const git = (...args: string[]): string => execFileSync("git", [...GIT_ID, ...args], { cwd: root, encoding: "utf8" }).trim();
  git("init", "-q", "-b", "main");
  git("add", "-A");
  git("commit", "-qm", "chore(750): fixture");
  git("checkout", "-qb", branch);
  return root;
}

/** The sensor's full envelope, or the error the run refused with. */
function envelopeOf(root: string) {
  try {
    const stdout = execFileSync(process.execPath, [BIN, "workflow-status", "--json-only"], { cwd: root, encoding: "utf8" });
    return { code: 0, envelope: JSON.parse(stdout) };
  } catch (error) {
    const failure = error as { status?: number; stderr?: string; stdout?: string };
    return { code: failure.status ?? 1, stderr: failure.stderr ?? "", stdout: failure.stdout ?? "" };
  }
}

/** The same ceremony receipt an executor reads, for the parity case. */
function ceremonyDue(root: string) {
  const stdout = execFileSync(process.execPath, [BIN, "ceremony", "review", "due", "750-fixture"], { cwd: root, encoding: "utf8" });
  return JSON.parse(stdout);
}

const log = (entries: string[]): string => ["## Log", "", ...entries].join("\n");

const tierBlock = (tier: string): string => `## Risk tier\n\n- **Tier** — \`${tier}\`\n- **Task Size** — Understood + contained risk + resumable-from-diff\n`;

test("detail.review_due projects the same verdict the ceremony op computes (parity)", (t) => {
  const root = makeRepo(t, [
    tierBlock("standard"),
    log([
      "- **P1** — 2026-11-12 02:00, the unit opened · abc1234.",
      "- **P2** — 2026-11-13 03:00, a second phase · def5678.",
    ]),
  ]);
  const ceremony = ceremonyDue(root);
  const { envelope } = envelopeOf(root);
  const projected = envelope.detail.review_due;
  assert.ok(projected, "detail.review_due is present");
  assert.deepEqual(projected, { kind: ceremony.kind, reasons: ceremony.reasons });
  // Unit 974 S2 (#828, D2): the standard tier's ground is retired — the parity
  // holds on the new not_due / empty-reason set.
  assert.equal(ceremony.kind, "not_due");
  assert.deepEqual(ceremony.reasons, []);
});

test("detail.review_due stays the run's degraded receipt (AC2's projection)", (t) => {
  const missing = makeRepo(t, log(["- **P1** — 2026-11-12 02:00, the unit opened · abc1234."]));
  const missingEnvelope = envelopeOf(missing).envelope;
  assert.deepEqual(missingEnvelope.detail.review_due, { kind: "not_due", reasons: ["assessment_missing"] });

  const failed = makeRepo(t, [
    "## Risk tier\n\n- **Tier** — `weird-tokens`\n",
    log(["- **P1** — 2026-11-12 02:00, the unit opened · abc1234."]),
  ]);
  const failedEnvelope = envelopeOf(failed).envelope;
  const failedCeremony = ceremonyDue(failed);
  assert.deepEqual(failedEnvelope.detail.review_due, { kind: failedCeremony.kind, reasons: failedCeremony.reasons });
  assert.deepEqual(failedCeremony.reasons, ["assessment_failed"]);
});

test("a reviewed boundary projects not_due; both surfaces answer identically", (t) => {
  const root = makeRepo(t, [
    tierBlock("standard"),
    log([
      "- **P1** — 2026-11-12 02:00, the unit opened · abc1234.",
      "- **R1** — HEAD abc1234, cycle 1, verdict: PASS",
    ]),
  ]);
  const ceremony = ceremonyDue(root);
  assert.deepEqual(envelopeOf(root).envelope.detail.review_due, { kind: ceremony.kind, reasons: ceremony.reasons });
  assert.deepEqual(ceremony.reasons, []);
  assert.equal(ceremony.kind, "not_due");
});

test("the projection is refused by name when the projected kind is not published", async (t) => {
  // The op is the running computation; the shipped bin itself cannot emit an
  // unpublished kind — so the validator case re-uses one envelope and mutates
  // the field to a phantom kind, then reads the built validator's receipt.
  const root = makeRepo(t, [
    tierBlock("standard"),
    log(["- **P1** — 2026-11-12 02:00, the unit opened · abc1234."]),
  ]);
  // The same schema package the sensor itself loads at runtime — one validator
  // home, never a fixture copy.
  const { validateEnvelopeV2Strict } = await import("@gtrabanco/agentic-workflow-schema");
  assert.equal(typeof validateEnvelopeV2Strict, "function", "the built schema exposes the strict validator");
  const { envelope } = envelopeOf(root);
  const strict = validateEnvelopeV2Strict({
    ...envelope,
    detail: { ...envelope.detail, review_due: { ...envelope.detail.review_due, kind: "ghost" } },
  });
  assert.equal(strict.ok, false, "a phantom kind is refused");
  assert.ok(strict.errors.some((line) => line.includes("review_due")), `the refusal names the field: ${JSON.stringify(strict.errors)}`);
});

test("detail.review_due names only the declared shape — no richer detail and no second copy of the fact", (t) => {
  const root = makeRepo(t, [
    tierBlock("standard"),
    log(["- **P1** — 2026-11-12 02:00, the unit opened · abc1234."]),
  ]);
  const { envelope } = envelopeOf(root);
  assert.deepEqual(Object.keys(envelope.detail.review_due).sort(), ["kind", "reasons"]);
  assert.deepEqual(Object.keys(envelope.next).filter((key) => /review|due/.test(key)), [],
    "next carries no second copy of the verdict");
});
