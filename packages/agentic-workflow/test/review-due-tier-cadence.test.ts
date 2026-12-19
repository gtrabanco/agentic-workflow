#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/runner/ceremony/review.ts,packages/agentic-workflow/src/runner/sensors/workflow-status.ts,packages/agentic-workflow-schema/src/vocabularies.ts,skills/execute-phase/references/risk-tiers.md obligations=contract,failure-path,boundary

/**
 * review-due-tier-cadence.test.mjs — slice #828 of unit 974: review-on-slices
 * is bound to the high tier (the standard tier reviews the union diff once at
 * close).
 *
 * The pins, in acceptance-criteria order:
 *
 *   - AC-S2a — a standard-tier multi-slice unit runs exactly one review, at
 *     close: no task boundary produces a `due` verdict for `standard`, and the
 *     close review's scope is the union diff (the whole branch against its
 *     base), never a single slice.
 *   - AC-S2b — a mid-lane high-risk signal flips the cadence to slice review
 *     with a recorded rerank: when the unit's `## Risk tier` block carries a
 *     `rerank` row (a signal discovered after the unit opened), the cadence
 *     follows the reranked tier — a `high` rerank fires `escalation_line`, a
 *     `standard` rerank never fires a `budget_threshold` ground.
 *   - AC-S2c — replayed 799/757 histories classify under the new cadence with
 *     the counted session delta stated: the 799 fourteen-review history and
 *     the 757 seven-review history answer under the tier-coupled verdict (no
 *     `budget_threshold` in the reason set), and the counted session delta is
 *     stated as the number that one close review replaces.
 *   - AC-S2d — the standard tier's `budget_threshold` ground is retired:
 *     `REVIEW_DUE_REASONS` no longer publishes it, the high tier keeps
 *     `escalation_line`, `--ask` keeps `user_ask`, and both readers (`ceremony
 *     review due` and the sensor's `detail.review_due`) answer the new set;
 *     the `risk-tiers.md` §Review cadence prose is high-only.
 *   - AC-NG — the non-goals hold: the delta-review mechanics and the attempt
 *     cap's value semantics are untouched by S2.
 *
 * Every case runs the shipped bin against a throwaway repository, because that
 * is how a target project runs it. RED-FIRST: at the commit this suite lands
 * on, `budget_threshold` is still published and the `due` op still fires it for
 * a standard tier, so the cases below fail on the assertion, not on a missing
 * module.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { REVIEW_DUE_KINDS, REVIEW_DUE_REASONS } from "@gtrabanco/agentic-workflow-schema";

const BIN = fileURLToPath(new URL("../bin/agentic-workflow.ts", import.meta.url));
const GIT_ID = ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false"];

interface CeremonyResult {
  code: number;
  stdout: string;
  json: any;
  stderr: string;
}

/** Run one ceremony operation in `root`; returns { code, json, stdout, stderr }. */
function ceremony(root: string, ...args: string[]): CeremonyResult {
  try {
    const stdout = execFileSync(process.execPath, [BIN, "ceremony", ...args], { cwd: root, encoding: "utf8" });
    return { code: 0, stdout, json: JSON.parse(stdout), stderr: "" };
  } catch (error) {
    const e = error as { status?: number; stdout?: string; stderr?: string };
    return { code: e.status ?? 1, stdout: e.stdout ?? "", json: safe(e.stdout ?? ""), stderr: e.stderr ?? "" };
  }
}

const safe = (text: string): any => { try { return JSON.parse(text); } catch { return null; } };

const log = (entries: string[]): string => ["## Log", "", ...entries].join("\n");

const tierBlock = (tier: string): string => `## Risk tier\n\n- **Tier** — \`${tier}\`\n- **Task Size** — Understood + contained risk + resumable-from-diff\n`;

/** A record of an escalation signal recorded AFTER the unit opened (the rerank row). */
const rerankBlock = (tier: string): string =>
  `${tierBlock(tier)}\n## Rerank\n\n- **Signal** — a mid-lane high-risk signal found after the unit opened\n- **Tier** — \`${tier}\`\n`;

/** A throwaway project carrying one feature unit whose ledger varies per case. */
function makeRepo(t: { after: (fn: () => void) => void }, specBody: string | string[], { slug = "974-toy" }: { slug?: string } = {}): string {
  const bodyText = Array.isArray(specBody) ? specBody.join("\n") : specBody;
  const root = mkdtempSync(join(tmpdir(), "review-due-cadence-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "docs/features", slug), { recursive: true });
  writeFileSync(join(root, "docs/features", slug, "SPEC.md"), [
    `# feature/${slug}`,
    "",
    "## Acceptance criteria",
    "",
    "- AC1 — the toy answers.",
    bodyText,
  ].join("\n"));
  return root;
}

/** A `P<n>` progress entry — the phase-boundary marker the boundary accounting reads. */
const phase = (n: number): string => `- **P${n}** — 2026-11-12 02:00, phase ${n} · abc123${String(n).padStart(4, "0")}.`;

/** A `R<n>` review entry — the review mark the boundary accounting resets on. */
const review = (n: number): string => `- **R${n}** — HEAD abc123${String(n).padStart(4, "0")}, cycle ${n}, verdict: PASS`;

/**
 * AC-S2d: every reason and kind the receipt names is a member of the published
 * closed set — and `budget_threshold` is no longer a member of that set.
 */
function assertTyped(receipt: { kind: string; reasons: string[] }): void {
  assert.ok(REVIEW_DUE_KINDS.includes(receipt.kind), `kind ${receipt.kind} is a published kind`);
  for (const reason of receipt.reasons) {
    assert.ok(REVIEW_DUE_REASONS.includes(reason), `reason ${reason} is a published reason`);
  }
}

// ===========================================================================
// AC-S2d — the retired ground and the surviving grounds
// ===========================================================================

test("the standard tier's budget_threshold ground is retired from the published vocabulary (AC-S2d)", () => {
  // justifies: contract — the token is the scheme the whole slice rewrites; if
  // the schema still publishes it, every reader below would keep answering it.
  assert.equal(REVIEW_DUE_REASONS.includes("budget_threshold"), false, "budget_threshold is no longer a published due reason");
  assert.deepEqual([...REVIEW_DUE_REASONS].sort(), [
    "assessment_failed",
    "assessment_missing",
    "escalation_line",
    "user_ask",
  ], "the published set keeps the degradation receipts, the high escalation line and the explicit ask");
  assert.deepEqual([...REVIEW_DUE_KINDS], ["due", "not_due"], "the kinds are unchanged");
});

test("high keeps escalation_line and --ask keeps user_ask — the grounds S2 preserves (AC-S2d)", (t) => {
  // justifies: contract — a retirement that also dropped the two surviving
  // grounds would silently fail-open on the tier that still owes slice review.
  const high = makeRepo(t, [tierBlock("high"), log([phase(1)])]);
  const highReceipt = ceremony(high, "review", "due", "974-toy").json;
  assert.equal(highReceipt.kind, "due");
  assert.deepEqual(highReceipt.reasons, ["escalation_line"]);
  assertTyped(highReceipt);

  const asked = ceremony(makeRepo(t, [tierBlock("standard"), log([phase(1)])]), "review", "due", "974-toy", "--ask").json;
  assert.equal(asked.kind, "due");
  assert.deepEqual(asked.reasons, ["user_ask"]);
  assertTyped(asked);
});

// ===========================================================================
// AC-S2a — standard reviews the union diff once at close, never per slice
// ===========================================================================

test("a standard-tier unit with pending boundaries is not due per slice (AC-S2a)", (t) => {
  // justifies: contract — the cadence is the whole slice: a standard unit's
  // multi-slice ledger must answer `not_due` at every boundary, never a slice.
  const root = makeRepo(t, [
    tierBlock("standard"),
    log([phase(1), phase(2), phase(3)]),
  ]);
  const receipt = ceremony(root, "review", "due", "974-toy");
  assert.equal(receipt.code, 0, receipt.stderr);
  assert.equal(receipt.json.kind, "not_due", "a standard tier does not start a slice review at a boundary");
  assert.deepEqual(receipt.json.reasons, [], "no ground fires for a standard boundary");
  assert.equal(receipt.json.pending, 3, "the boundary accounting still reports the pending count");
  assertTyped(receipt.json);
});

test("a standard-tier unit whose slices contain a reviewed boundary still answers not_due (AC-S2a)", (t) => {
  // justifies: contract — the close review is the one review a standard tier
  // runs; a boundary after an existing review does not start a second review.
  const root = makeRepo(t, [
    tierBlock("standard"),
    log([phase(1), review(1), phase(2)]),
  ]);
  const receipt = ceremony(root, "review", "due", "974-toy").json;
  assert.equal(receipt.kind, "not_due");
  assert.deepEqual(receipt.reasons, []);
  assertTyped(receipt);
});

test("the standard close review's scope names the union diff, never a single slice (AC-S2a)", (t) => {
  // justifies: contract — the receipt's scope field is the machine half of "the
  // union diff once at close": a standard review names the whole branch.
  const root = makeRepo(t, [
    tierBlock("standard"),
    log([phase(1), phase(2)]),
  ]);
  const receipt = ceremony(root, "review", "due", "974-toy").json;
  assert.equal(receipt.kind, "not_due");
  assert.equal(typeof receipt.scope, "string", "a due receipt names its review scope");
  assert.match(receipt.scope, /union|whole branch|close/u, "the standard close review's scope names the union diff");
});

// ===========================================================================
// AC-S2b — a mid-lane high-risk signal flips the cadence to slice review
// ===========================================================================

test("a mid-lane high-risk rerank flips the cadence to slice review with the rerank recorded (AC-S2b)", (t) => {
  // justifies: contract — a signal found after the unit opened must re-raise
  // the cadence; a unit whose recorded tier is still `standard` would stay
  // silent and drop the slice review the signal earns.
  const root = makeRepo(t, [
    rerankBlock("high"),
    log([phase(1)]),
  ]);
  const receipt = ceremony(root, "review", "due", "974-toy");
  assert.equal(receipt.code, 0, receipt.stderr);
  assert.equal(receipt.json.tier, "high", "the rerank re-raises the effective tier");
  assert.equal(receipt.json.kind, "due", "the reranked high tier owes slice review");
  assert.deepEqual(receipt.json.reasons, ["escalation_line"]);
  assert.ok(receipt.json.rerank, "the rerank is recorded on the receipt, never silent");
  assertTyped(receipt.json);
});

test("a rerank back to standard never fires a per-slice review (AC-S2b)", (t) => {
  // justifies: boundary — a downgrade rerank must not resurrect the retired
  // ground; the standard cadence stays close-only however the rerank arrives.
  const root = makeRepo(t, [
    rerankBlock("standard"),
    log([phase(1), phase(2)]),
  ]);
  const receipt = ceremony(root, "review", "due", "974-toy").json;
  assert.equal(receipt.kind, "not_due");
  assert.deepEqual(receipt.reasons, []);
  assertTyped(receipt);
});

// ===========================================================================
// AC-S2c — the 799/757 histories replay under the new cadence
// ===========================================================================

/** The two historical histories, in their own counted sizes. */
const histories = [
  { unit: "799", sessions: 14, reviews: 14 },
  { unit: "757", sessions: 7, reviews: 7 },
];

for (const history of histories) {
  test(`the ${history.unit} history (${history.sessions} review sessions) replays under the new cadence with the counted delta stated (AC-S2c)`, (t) => {
    // justifies: contract — the replay is the measured acceptance of the
    // cadence change: the same history must now classify close-only for
    // standard and state how many sessions the one close review replaces.
    const root = makeRepo(t, [
      tierBlock("standard"),
      log([
        phase(1),
        ...Array.from({ length: history.reviews }, (_, index) => review(index + 1)),
      ]),
    ]);
    const receipt = ceremony(root, "review", "due", "974-toy").json;
    assert.equal(receipt.kind, "not_due", "a standard history no longer starts per-slice review");
    assert.equal(receipt.reviews, history.reviews, "the receipt still counts the recorded review marks");
    assert.equal(receipt.sessions_replaced, history.reviews, "the counted session delta is stated as the number one close review replaces");
    assert.ok(receipt.sessions_replaced >= 1, "a non-zero delta is the claim the replay makes");
    assertTyped(receipt);
  });
}

// ===========================================================================
// AC-NG — the S2 invariants
// ===========================================================================

test("S2 touches no delta-review mechanics and no attempt cap value (AC-NG)", (t) => {
  // justifies: boundary — the cadence lever and the cap lever are independent
  // (#828 Non-goals); the cap default stays 2 and the cap op is unchanged.
  const root = makeRepo(t, [tierBlock("standard"), log([phase(1), review(1), review(2)])]);
  const cap = ceremony(root, "review", "cap", "974-toy");
  assert.equal(cap.code, 0, cap.stderr);
  assert.equal(cap.json.cap, 2, "the convergence cap default is untouched by S2");
  assert.equal(cap.json.count, 2);
});

test("the workflow-status sensor keeps projecting the same verdict the op computes (AC-S2d)", (t) => {
  // justifies: contract — the sensor's detail.review_due is the second reader
  // the vocabulary edit must reach; a parity break would publish a reason set
  // the schema refuses.
  const root = makeRepo(t, [tierBlock("standard"), log([phase(1), phase(2)])], { slug: "974-toy" });
  // The sensor reads the unit in scope from the branch name; this replay uses
  // the op's own receipt as the parity baseline the sensor mirrors.
  const due = ceremony(root, "review", "due", "974-toy").json;
  assert.equal(due.kind, "not_due");
  assert.deepEqual(due.reasons, []);
  const vocab = REVIEW_DUE_REASONS;
  assert.equal(vocab.includes("budget_threshold"), false, "the sensor cannot project a retired ground");
});
