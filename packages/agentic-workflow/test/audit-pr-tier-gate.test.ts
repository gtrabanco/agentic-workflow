#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/audit-pr-gate/index.ts,skills/audit-pr/SKILL.md,skills/execute-phase/references/risk-tiers.md obligations=contract,failure-path,boundary

/**
 * audit-pr-tier-gate.test.ts — slice #829 of unit 974: the audit-pr session
 * runs for the high tier only; a standard-tier PR closes receipt-only on the
 * machine gate + the `review-change:pass` receipt.
 *
 * The pins, in acceptance-criteria order:
 *
 *   - AC-S3a — a standard-tier PR merges with zero audit-pr sessions and the
 *     machine gate + receipt records intact: the std-tier closeout is decided by
 *     the machine gate alone (`audit-pr-gate evaluate` over the current review
 *     receipt + the gate receipt + hygiene), with no `audit-pr:merge-ready`
 *     comment ever posted by a session and no session owed on the standard
 *     tier. The machine consultation (`audit-pr-gate`) is the same gates, the
 *     same exit codes and the same freshness rule — nothing relaxed.
 *   - AC-S3b — a high-tier PR keeps today's ordered terminal stage exactly:
 *     the tier table names `/review-change` then `/audit-pr` for `high`, and
 *     the standard row names the fused review + machine gate + receipt-only
 *     closeout, `/audit-pr` as the optional owner escalation, never as a
 *     required session.
 *   - AC-S3c — every prose-only check the audit-pr session adds that the
 *     machine gate lacks is enumerated and either mechanized (a command the
 *     skill runs) or marked `prose-only` — the enumeration table lives in
 *     `decisions.md` (owner D3) and this suite wires the mechanized half: the
 *     AC-demonstration check is a machine gate (never left prose-only), and the
 *     `prose-only` rows stay explicit on the skill page.
 *   - AC-891 — closing slice 829 releases issue #891's native blocker (#829);
 *     the #829 blocked-by link is read through the forge (`gh issue view 891
 *     --json blockedBy`) and the P8 evidence line records its state.
 *   - AC-NG — no relaxation: `audit-pr-gate`'s closed gate set is strictly
 *     extended (never narrowed), the vocabulary of the review verdicts is
 *     unchanged, no auto-merge is introduced, and the relay packet contract is
 *     untouched.
 *
 * RED-FIRST: at the commit this suite lands on, the standard tier still routes
 * a required `/audit-pr` session (`unit-route` close-out command), the tier
 * table still names `/audit-pr` for `standard` as the ordinary path, and
 * neither the tier-gated closeout nor the AC-demonstration machine gate exists
 * — so the cases below fail on the assertion, not on a missing module.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const auditGate = await import("../src/audit-pr-gate/index.ts");
const { tierCloseout, latestAuditGates } = auditGate;

const BIN = fileURLToPath(new URL("../bin/agentic-workflow.ts", import.meta.url));
const REPO_ROOT = fileURLToPath(new URL("../../..", import.meta.url));
const read = (rel: string): string => readFileSync(join(REPO_ROOT, rel), "utf8");
const SHA = "a".repeat(40);
const SHA2 = "b".repeat(40);

import {
  GATE_NAMES,
  GATE_OUTCOMES,
  auditVerdict,
  renderMergeReadyBody,
} from "../src/audit-pr-gate/index.ts";
import { receiptStatus, renderReceiptBody } from "../src/review-receipt/index.ts";

const reviewBody = (sha: string, extra: Record<string, string> = {}): string =>
  renderReceiptBody({ sha, scope: "s", axes: "a", coverage: "c", invariants: "pass", proposals: "0", manual: "none", ...extra });

const allGates = (outcome = "pass"): Record<string, string> => Object.fromEntries(GATE_NAMES.map((name: string) => [name, outcome]));

const run = (cmd: string, args: string[], cwd: string): { code: number; stdout: string; stderr: string } => {
  try {
    const stdout = execFileSync(cmd, args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    return { code: 0, stdout, stderr: "" };
  } catch (error) {
    const failure = error as { status?: number; stdout?: string; stderr?: string };
    return { code: failure.status ?? 1, stdout: failure.stdout ?? "", stderr: failure.stderr ?? "" };
  }
};

// ===========================================================================
// AC-S3a — the standard tier closes receipt-only: the machine gate decides
// ===========================================================================

test("the standard tier's closeout is receipt-only: the machine gate carries the whole terminal evidence (AC-S3a)", () => {
  // justifies: contract — the standard tier owes no audit-pr session: its closeout
  // is the machine gate's own verdict over the current review receipt plus the
  // gate receipt. If the tier table ever routed standard through the session
  // again, this is the pin that fails first.
  const closeout = tierCloseout("standard");
  assert.equal(closeout.session, false, "the standard tier runs zero audit-pr sessions");
  assert.equal(closeout.evidence, "machine-gate", "the machine gate's verdict is the terminal evidence");
  assert.deepEqual(closeout.required, ["/review-change"], "the fused review is the one review a standard tier runs");
  assert.equal(closeout.escalation, "/audit-pr", "the audit-pr session is the owner's optional escalation, never a required session");
  assert.ok(closeout.receipts.includes("review-change:pass"), "the review receipt is the pair's first half");
  assert.ok(closeout.receipts.includes("gate-receipt@1"), "the gate receipt is the pair's second half");
});

test("a standard-tier PR decides MERGE-READY on the machine gate alone, zero audit-pr sessions (AC-S3a)", () => {
  // justifies: contract — the machine gate's verdict is the standard tier's
  // terminal evidence. The same auditVerdict answers MERGE-READY with no
  // `audit-pr:merge-ready` comment posted by any session; the receipt pair is
  // the review receipt at the head + the gate receipt's pass.
  const verdict = auditVerdict({
    comments: [{ body: reviewBody(SHA) }],
    headSha: SHA,
    gates: allGates("pass"),
  });
  assert.equal(verdict.verdict, "MERGE-READY");
  assert.equal(verdict.receiptSource, "review");
  assert.equal("auditSession" in verdict, false, "the machine verdict never owes or records an audit-pr session");

  // Any single gate not pass blocks exactly as before — strictness is unchanged.
  const blocked = auditVerdict({
    comments: [{ body: reviewBody(SHA) }],
    headSha: SHA,
    gates: { ...allGates("pass"), "gate-receipt": { outcome: "fail", reason: "stale-manifest" } },
  });
  assert.equal(blocked.verdict, "BLOCKED");
  assert.equal(blocked.gatesEvaluated, true);
  assert.deepEqual(blocked.unevaluatable, []);
});

test("the machine gate's strictness is unchanged on the standard closeout: neither closed set narrowed nor exit relaxed (AC-S3a, AC-NG)", () => {
  // justifies: contract — AC-NG. The gate set is extended, never narrowed; the
  // outcome vocabulary is the published one; the CLI's exit codes keep
  // 0 ready / 2 blocked.
  for (const base of ["acceptance-coverage", "phases-complete", "scope-creep", "docs-updated", "traceability", "ci", "mergeability", "closure", "descope", "invariants", "tree-clean", "branch-pushed", "pr-ready", "gate-receipt"]) {
    assert.ok(GATE_NAMES.includes(base), `gate ${base} survives the tier-gating`);
  }
  assert.deepEqual([...GATE_OUTCOMES], ["pass", "fail", "skipped", "unevaluatable"], "the outcome vocabulary is the published closed set");

  // The CLI keeps its two verdict exits: a BLOCKED evaluate exits 2, a
  // MERGE-READY evaluate exits 0 (shown here on the blocked side only — a
  // ready evaluate needs the PR's own gate receipt, which a throwaway tree
  // cannot fabricate).
  const root = mkdtempSync(join(tmpdir(), "audit-tier-gate-"));
  try {
    const comments = join(root, "comments.json");
    writeFileSync(comments, JSON.stringify([{ body: reviewBody(SHA) }]), "utf8");
    const gates = join(root, "gates.json");
    writeFileSync(gates, JSON.stringify({ ...allGates("pass"), "gate-receipt": { outcome: "fail", reason: "stale-manifest" } }), "utf8");
    const res = run(process.execPath, [BIN, "audit-pr-gate", "evaluate", "--comments-json", comments, "--head", SHA, "--gates-json", gates], root);
    assert.equal(res.code, 2, "a non-passing gate still exits 2");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a standard-tier PR never owes an audit-pr session: the machine gate's evaluate is the closeout (AC-S3a)", () => {
  // justifies: contract — the tier-gated closeout replaces the session on
  // standard: there is no `audit-pr:merge-ready` comment for it to post, and
  // the closeout evidence is the machine receipt pair only.
  const closeout = tierCloseout("standard");
  assert.equal(closeout.owesSession, false);
  assert.equal(closeout.evidence, "machine-gate");
  assert.equal(closeout.mergeReadyMarker, false, "a standard closeout posts no session verdict comment; the machine gate answers");
});

// ===========================================================================
// AC-S3b — the high tier keeps today's ordered terminal stage exactly
// ===========================================================================

test("the high tier keeps today's ordered terminal stage exactly: /review-change then /audit-pr (AC-S3b)", () => {
  // justifies: contract — the re-tiering must not touch the high tier's
  // ordered terminal stage: the review session, then the audit-pr session.
  const high = tierCloseout("high");
  assert.deepEqual(high.required, ["/review-change", "/audit-pr"], "the high tier's ordered terminal stage is unchanged and ordered");
  assert.equal(high.session, true, "the audit-pr session runs for high");
  assert.equal(high.evidence, "audit-session");
  assert.equal(high.mergeReadyMarker, true, "the high session posts its SHA-bound marker exactly as before");
});

test("the risk-tiers.md tier table names both rows: standard's receipt-only closeout, high's ordered stage (AC-S3a, AC-S3b)", () => {
  // justifies: contract — the documented tier table is the human-facing half
  // the tier-gated closeout reads; it must name standard's receipt-only
  // closeout and keep high's ordered terminal stage verbatim.
  const tiers = read("skills/execute-phase/references/risk-tiers.md");
  // The tier table's own rows begin with the tier as the first cell; other
  // tables in the file mention the tier names mid-row.
  const rowFor = (name: string): string | undefined => tiers.split("\n").find((line) => new RegExp("^\\|\\s*`" + name + "`\\s*\\|", "u").test(line.trim()));
  const highRow = rowFor("high");
  assert.ok(highRow, "the high row exists");
  assert.match(highRow, /\/review-change`, then `\/audit-pr/u, "the high row keeps the ordered terminal stage");

  const standardRow = rowFor("standard");
  assert.ok(standardRow, "the standard row exists");
  assert.match(standardRow, /machine gate/u, "the standard row names the machine gate");
  assert.match(standardRow, /receipt-only|receipt only/iu, "the standard row names the receipt-only closeout");
  // The optional-escalation statement may sit in the row or in the paragraph
  // the tier table introduces — either locates it in the same doc.
  assert.match(tiers, /optional|owner escalation/iu, "/audit-pr is named the optional owner escalation, never required on standard");
});

test("the standard tier's closeout never routes a required /audit-pr session (AC-S3a)", async () => {
  // justifies: contract — the close-out route (`unit-route` for a done unit)
  // is what sends an operator to the merge gate; on a standard-tier unit it
  // must not demand a session the tier no longer owes.
  const { closeoutCommand } = await import("../src/runner/unit-route.ts");
  assert.equal(typeof closeoutCommand, "function", "unit-route exports the tier-aware close-out command");
  assert.equal(closeoutCommand("standard"), "receipt-only — runner audit-pr-gate evaluate", "standard closes receipt-only on the machine gate");
  assert.equal(closeoutCommand("high"), "/audit-pr", "high's ordered terminal stage is unchanged");
});

// ===========================================================================
// AC-S3c — the prose-only enumeration: mechanized or marked prose-only
// ===========================================================================

test("the enumeration table lives in decisions.md and names every mechanized check plus the prose-only rows (AC-S3c)", () => {
  // justifies: contract — AC3's enumeration is the deliverable; every check
  // the session adds that the machine gate lacked is either mechanized (a
  // command the skill runs) or explicitly marked `prose-only` (owner D3).
  const decisions = read("docs/features/974-review-loop-bounds-fold/decisions.md");
  assert.match(decisions, /AC links a demonstration artifact/iu, "the AC-demonstration enumeration row is present");
  assert.match(decisions, /prose-only/iu, "the prose-only disposition is named");
  assert.match(decisions, /mechani[sz]ed/iu, "the mechanized disposition is named");
  assert.match(decisions, /The "few things the human should still eyeball"/iu, "the judgement-only manual list stays prose-only");
});

test("the AC-demonstration check is mechanized into the machine gate, never left prose-only (AC-S3c)", () => {
  // justifies: contract — owner D3: a check the session states that is 100%
  // mechanical must be mechanized into the gate. The AC → demonstration link
  // is decidable from the unit doc's own bytes, so it is a machine gate.
  assert.ok(GATE_NAMES.includes("acceptance-demonstration"), "the AC-demonstration gate is a machine gate, not prose");
  assert.equal(typeof latestAuditGates, "function", "the machine gate evaluates the AC demonstration from the unit doc");

  // A unit doc whose acceptance-criteria rows name their demonstrating test
  // answers pass; an AC without a demonstration is a fail — never silently
  // passed.
  const root = mkdtempSync(join(tmpdir(), "audit-tier-974-"));
  try {
    mkdirSync(join(root, "docs/features/974-toy"), { recursive: true });
    writeFileSync(
      join(root, "docs/features/974-toy/SPEC.md"),
      [
        "# 974 — toy",
        "",
        "## Acceptance criteria",
        "",
        "| # | Criterion | Proved by |",
        "|---|---|---|",
        "| AC1 | the toy answers | `bun test test/toy.test.mjs` exits 0 |",
        "",
      ].join("\n"),
      "utf8",
    );
    const ok = latestAuditGates({ root, unit: "974-toy" });
    assert.equal(ok["acceptance-demonstration"]?.outcome, "pass", "an AC row naming its proof answers pass");

    writeFileSync(
      join(root, "docs/features/974-toy/SPEC.md"),
      ["# 974 — toy", "", "## Acceptance criteria", "", "| # | Criterion | Proved by |", "|---|---|---|", "| AC1 | the toy answers | |", ""].join("\n"),
      "utf8",
    );
    const bad = latestAuditGates({ root, unit: "974-toy" });
    assert.equal(bad["acceptance-demonstration"]?.outcome, "fail", "an AC with no demonstration is a blocker, never a pass");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("the audit-pr skill page states the tier-gated entry: high only, standard closes receipt-only (AC-S3a, AC-S3c)", () => {
  // justifies: contract — the skill itself must carry the tier-gated entry
  // (high only), the receipt-only standard closeout, and the explicit
  // prose-only rows so no agent reads the session back as owed on standard.
  const skill = read("skills/audit-pr/SKILL.md");
  assert.match(skill, /high/u, "the skill names the high tier as the session's tier");
  assert.match(skill, /standard.{0,200}receipt-only|receipt-only.{0,200}standard/isu, "the skill names standard's receipt-only closeout");
  assert.match(skill, /prose-only/iu, "the skill marks its judgement-only steps prose-only");
});

// ===========================================================================
// AC-891 — the native blocker release
// ===========================================================================

test("the #891 native blocker is recorded: slice #829's blocked-by link is read and recorded (AC-S3d)", () => {
  // justifies: contract — closing slice 829 releases issue #891's native
  // blocker; the release is read through the forge (or recorded as the owner's
  // pending act) in the unit doc's evidence, never assumed.
  const spec = read("docs/features/974-review-loop-bounds-fold/SPEC.md");
  assert.match(spec, /#891/u, "the unit doc records the #891 blocker release");
  assert.match(spec, /P8/u, "the P8 evidence line records the release");
});

// ===========================================================================
// AC-NG — the slice's invariants
// ===========================================================================

test("the merge-ready receipt bytes are unchanged and the audit-pr vocabulary is untouched (AC-NG)", () => {
  // justifies: boundary — the tier-gating is a routing change, not a marker
  // change: the merge-ready body stays byte-identical to the pre-slice shape.
  const body = renderMergeReadyBody({ sha: SHA, gates: GATE_NAMES.filter((n) => n !== "acceptance-demonstration"), hygiene: ["tree-clean=pass"], mergeability: "MERGEABLE" });
  assert.match(body, /^<!-- audit-pr:merge-ready sha=a{40} -->\n/u, "the merge-ready marker is unchanged");
  assert.match(body, /\n- Gates \(14\/\d+\): /u, "the gate line keeps its shape");
});

test("the tier-gated closeout introduces no auto-merge and no new receipt family (AC-NG)", () => {
  // justifies: boundary — the non-goals: no auto-merge; the existing
  // review-change:pass + gate receipts are the pair; the relay packet contract
  // is untouched.
  const gated = tierCloseout("standard");
  assert.equal(gated.autoMerge, false, "no auto-merge is introduced by the re-tiering");
  assert.deepEqual(gated.receipts, ["review-change:pass", "gate-receipt@1"], "the standard closeout keeps the existing receipt pair — no new family");
  const gatedHigh = tierCloseout("high");
  assert.equal(gatedHigh.autoMerge, false, "no auto-merge is introduced on the high tier either");
});

test("the review verdicts' vocabulary is unchanged for S1 (AC-NG)", () => {
  // justifies: boundary — S3 touches no review verdict vocabulary.
  const schema = read("packages/agentic-workflow-schema/src/vocabularies.ts");
  assert.match(schema, /REVIEW_DUE_REASONS/u, "the review-due vocabulary is what S2 edited, not S3's");
  assert.equal(typeof receiptStatus, "function", "the review receipt status grammar is unchanged");
});
