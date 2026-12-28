#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/runner/ceremony/review.ts,packages/agentic-workflow/src/relay/Packet.ts obligations=contract,failure-path,boundary

/**
 * ceremony-review-relay-inprocess.test.ts — the in-process pure-verdict seam
 * (issue #1040 coverage campaign, D20).
 *
 * Every existing suite for these modules spawns `bin/agentic-workflow.ts` as a
 * child process (a child is not instrumented) and drives only the shipped CLI
 * boundary, leaving the exported *pure* verdict arithmetic unmeasured:
 * `reviewConvergenceCapVerdict`, `reviewDueVerdict`, `reviewTopologyVerdict`
 * (`src/runner/ceremony/review.ts`) and relay `Packet.ts`'s exported grammar /
 * readers (`reviewVerdictOf`, `budgetPacket`, `tiersOf`, `obligationsOf`,
 * `closeoutPacket`, `parseRelayArgs`, `runRelayMode`, …).
 *
 * This suite drives those exported functions directly in-process — one
 * arithmetic, one verdict — and never restates the verdicts as paraphrases of
 * a child's stdout:
 *
 *   - the convergence cap verdict (within / exceeded, count, cap, the stop
 *     line, the owner's options, the contract and the composing budget);
 *   - the review-due verdict (tier read, pending accounting, high-tier
 *     escalation, the degraded assessment receipts, the rerank block, the
 *     --ask ground, the session delta and the scope);
 *   - the topology verdict (declaration validation refusals by name, the
 *     degraded no-tier path, the three recorded tier rows);
 *   - the relay packet's pure grammar and the four mode records.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  REVIEW_CONVERGENCE_CAP_CONTRACT,
  DEFAULT_CONVERGENCE_CAP,
  reviewConvergenceCapVerdict,
  reviewDueVerdict,
  reviewTopologyVerdict,
  REVIEW_TOPOLOGY_CONTRACT_ID,
} from "../src/runner/ceremony/review.ts";
import { splitSections } from "../src/runner/lib.ts";
import {
  PACKET_DOCUMENT_MAX_BYTES,
  PACKET_DOCUMENTS,
  PACKET_OPTIONAL_DOCUMENTS,
  BATON_STATES,
  LEG_ID,
  PHASE_CURSOR,
  RELAY_MODES,
  reviewVerdictOf,
  reviewStateOf,
  receiptBoundaryFault,
  budgetPacket,
  transportOf,
  tiersOf,
  obligationsOf,
  closeoutNext,
  closeoutPacket,
  parseRelayArgs,
  runRelayMode,
  batonOf,
  resolveUnit,
  packetPathOf,
  checkPacket,
} from "../src/relay/Packet.ts";
import { tempRoot } from "../../../scripts/temp-root.ts";

const FIXTURE = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", ".."), "scripts", "fixtures", "unit-route");

const UNIT_DOC = (sections: string[]): string =>
  `# Unit 77-toy\n\n## Objective\n\nShip the thing.\n\n## Acceptance criteria\n\n- AC1 — the toy answers.\n\n${sections.join("\n\n")}\n`;

const parsedOf = (text: string): { lines: string[]; sections: ReturnType<typeof splitSections>["sections"] } => splitSections(text);

// ---------------------------------------------------------------------------
// reviewConvergenceCapVerdict — the delta-review convergence cap (issue #824)
// ---------------------------------------------------------------------------

test("review convergence cap: zero reviews is within cap and carries no stop line", () => {
  const verdict = reviewConvergenceCapVerdict({ text: UNIT_DOC([]) });
  assert.equal(verdict.contract, REVIEW_CONVERGENCE_CAP_CONTRACT);
  assert.equal(verdict.verdict, "within_cap");
  assert.equal(verdict.count, 0);
  assert.equal(verdict.cap, DEFAULT_CONVERGENCE_CAP);
  assert.equal("stop" in verdict, false, "a within-cap receipt names no decision");
  assert.equal("options" in verdict, false);
});

test("review convergence cap: a count equal to the cap stays within it — the attempt PAST it is the refusal", () => {
  const text = UNIT_DOC(["## Log\n\n- **R1** — HEAD abc1234, cycle 1, verdict: PASS\n- **R2** — HEAD def5678, cycle 2, verdict: FAIL"]);
  const verdict = reviewConvergenceCapVerdict({ text });
  assert.equal(verdict.count, 2);
  assert.equal(verdict.verdict, "within_cap", "a count at the cap is the last attempt the cap permits");
});

test("review convergence cap: a count past the cap refuses with the stop line and the owner's three options", () => {
  const text = UNIT_DOC([
    "## Log\n\n- **R1** — HEAD abc1234, cycle 1, verdict: PASS\n- **R2** — HEAD def5678, cycle 2, verdict: FAIL\n- **R3** — HEAD 9876fed, cycle 3, state open",
  ]);
  const verdict = reviewConvergenceCapVerdict({ text });
  assert.equal(verdict.verdict, "cap_exceeded");
  assert.equal(verdict.count, 3);
  assert.match(verdict.stop ?? "", /NEEDS-YOUR-DECISION: the review loop has spent 3 attempts at a cap of 2/u);
  assert.equal(verdict.options?.length, 3, "the owner's three options ride on the refusal");
  assert.equal(verdict.composes_with, "correction-budget@1");
});

test("review convergence cap: an explicit --cap overrides the default bound", () => {
  const text = UNIT_DOC(["## Log\n\n- **R1** — HEAD abc1234, cycle 1, verdict: PASS"]);
  assert.equal(reviewConvergenceCapVerdict({ text, cap: 1 }).verdict, "within_cap");
  const exceeded = reviewConvergenceCapVerdict({ text, cap: 1 });
  assert.equal(exceeded.cap, 1);
  const one = reviewConvergenceCapVerdict({ text, cap: 0 });
  assert.equal(one.verdict, "cap_exceeded", "a cap below the count refuses");
});

// ---------------------------------------------------------------------------
// reviewDueVerdict — the review-on-slices verdict (issue #753)
// ---------------------------------------------------------------------------

const HIGH_TIER = "## Risk tier\n\n- **Tier** — `high`";

test("review due: an absent risk tier is the assessment_missing receipt and never a due ground", () => {
  const parsed = parsedOf(UNIT_DOC(["## Log\n\n- **P1** — phase one"]));
  const verdict = reviewDueVerdict(parsed);
  assert.equal(verdict.kind, "not_due");
  assert.deepEqual(verdict.reasons, ["assessment_missing"]);
  assert.equal(verdict.tier, null);
  assert.equal(verdict.assessment?.state, "missing");
  assert.equal(verdict.pending, 1, "the boundary still counts");
  assert.equal(verdict.phases, 1);
  assert.equal(verdict.reviews, 0);
});

test("review due: a risk-tier block that does not parse is the assessment_failed receipt", () => {
  const parsed = parsedOf(UNIT_DOC(["## Risk tier\n\nno verdict line here", "## Log\n\n- **P1** — one"]));
  const verdict = reviewDueVerdict(parsed);
  assert.equal(verdict.kind, "not_due");
  assert.deepEqual(verdict.reasons, ["assessment_failed"]);
  assert.equal(verdict.assessment?.state, "failed");
});

test("review due: a high tier with a pending boundary owes slice review on escalation_line", () => {
  const parsed = parsedOf(UNIT_DOC([HIGH_TIER, "## Log\n\n- **P1** — one\n- **P2** — two"]));
  const verdict = reviewDueVerdict(parsed);
  assert.equal(verdict.tier, "high");
  assert.equal(verdict.kind, "due");
  assert.deepEqual(verdict.reasons, ["escalation_line"]);
  assert.equal(verdict.pending, 2);
  assert.equal(verdict.scope, "slice");
});

test("review due: a high tier whose last review covers every phase stays not_due", () => {
  const parsed = parsedOf(UNIT_DOC([HIGH_TIER, "## Log\n\n- **P1** — one\n- **R1** — HEAD abc1234, cycle 1, verdict: PASS"]));
  const verdict = reviewDueVerdict(parsed);
  assert.equal(verdict.kind, "not_due");
  assert.equal(verdict.pending, 0);
  assert.equal(verdict.phases, 1);
  assert.equal(verdict.reviews, 1);
  assert.equal(verdict.sessions_replaced, 1, "the close pass stands in for the one recorded review");
});

test("review due: a standard tier with pending phases answers not_due and the union scope", () => {
  const parsed = parsedOf(UNIT_DOC(["## Risk tier\n\n- **Tier** — `standard`", "## Log\n\n- **P1** — one"]));
  const verdict = reviewDueVerdict(parsed);
  assert.equal(verdict.tier, "standard");
  assert.equal(verdict.kind, "not_due", "the standard tier reviews the union at close, never per slice");
  assert.deepEqual(verdict.reasons, []);
  assert.equal(verdict.scope, "union");
});

test("review due: --ask is the unconditional ground over any tier state", () => {
  const parsed = parsedOf(UNIT_DOC(["## Log\n\n- **P1** — one"]));
  const verdict = reviewDueVerdict({ ...parsed, ask: true });
  assert.equal(verdict.kind, "due");
  assert.ok(verdict.reasons.includes("user_ask"));
  assert.equal(verdict.assessment?.state, "missing", "the receipt still reports the missing proof beside the ask");
});

test("review due: a standing rerank block re-raises a standard tier to the high cadence", () => {
  const parsed = parsedOf(
    UNIT_DOC([
      "## Risk tier\n\n- **Tier** — `standard`",
      "## Rerank\n\n- **Signal** — a public surface moved\n- **Tier** — `high`",
      "## Log\n\n- **P1** — one",
    ]),
  );
  const verdict = reviewDueVerdict(parsed);
  assert.equal(verdict.tier, "standard");
  assert.equal(verdict.rerank?.tier, "high");
  assert.equal(verdict.rerank?.signal, "a public surface moved");
  assert.equal(verdict.kind, "due", "the effective high tier fires the escalation line");
  assert.equal(verdict.scope, "slice");
});

test("review due: a rerank block whose tier is unresolvable is no rerank", () => {
  const parsed = parsedOf(UNIT_DOC(["## Rerank\n\n- **Signal** — nothing changed\n- **Tier** — `bogus`", "## Log\n\n- **P1** — one"]));
  const verdict = reviewDueVerdict(parsed);
  assert.equal("rerank" in verdict, false, "an unresolvable tier is no rerank, never a guess");
});

// ---------------------------------------------------------------------------
// reviewTopologyVerdict — the review session topology (issue #823)
// ---------------------------------------------------------------------------

const DECLARATION = {
  schemaVersion: 1,
  contract: "review-topology@1",
  adversarial: "isolated",
  tiers: {
    passive: { mode: "none", fused_session: false, isolated_axes: [] },
    standard: { mode: "fused-inline", fused_session: true, isolated_axes: ["review-security"] },
    high: { mode: "isolated", fused_session: false, isolated_axes: [] },
  },
};

test("review topology: a malformed declaration is a named problem, never a degraded guess", () => {
  const notObject = reviewTopologyVerdict({ text: UNIT_DOC([]), declared: [] });
  assert.match(notObject.problem ?? "", /reviewTopology must be an object/u);

  const wrongVersion = reviewTopologyVerdict({ text: UNIT_DOC([]), declared: { ...DECLARATION, schemaVersion: 2 } });
  assert.match(wrongVersion.problem ?? "", /schemaVersion must be 1/u);

  const wrongContract = reviewTopologyVerdict({ text: UNIT_DOC([]), declared: { ...DECLARATION, contract: "other@1" } });
  assert.match(wrongContract.problem ?? "", /contract must be review-topology@1/u);

  const wrongAdversarial = reviewTopologyVerdict({ text: UNIT_DOC([]), declared: { ...DECLARATION, adversarial: "fused" } });
  assert.match(wrongAdversarial.problem ?? "", /adversarial must be "isolated"/u);
});

test("review topology: the tier set must be exactly the three published tiers", () => {
  const missing = reviewTopologyVerdict({
    text: UNIT_DOC([]),
    declared: { ...DECLARATION, tiers: { passive: DECLARATION.tiers.passive, standard: DECLARATION.tiers.standard } },
  });
  assert.match(missing.problem ?? "", /must declare exactly passive, standard, high/u);

  const badEntry = reviewTopologyVerdict({
    text: UNIT_DOC([]),
    declared: { ...DECLARATION, tiers: { ...DECLARATION.tiers, standard: { mode: "bogus", fused_session: true, isolated_axes: [] } } },
  });
  assert.match(badEntry.problem ?? "", /mode "bogus" is not one of none \| fused-inline \| isolated/u);

  const disagree = reviewTopologyVerdict({
    text: UNIT_DOC([]),
    declared: { ...DECLARATION, tiers: { ...DECLARATION.tiers, standard: { mode: "fused-inline", fused_session: false, isolated_axes: [] } } },
  });
  assert.match(disagree.problem ?? "", /fused_session must agree with mode fused-inline/u);

  const unknownAxis = reviewTopologyVerdict({
    text: UNIT_DOC([]),
    declared: { ...DECLARATION, tiers: { ...DECLARATION.tiers, standard: { mode: "fused-inline", fused_session: true, isolated_axes: ["not-a-pass"] } } },
  });
  assert.match(unknownAxis.problem ?? "", /not-a-pass/u);

  const nonFusedAxes = reviewTopologyVerdict({
    text: UNIT_DOC([]),
    declared: { ...DECLARATION, tiers: { ...DECLARATION.tiers, high: { mode: "isolated", fused_session: false, isolated_axes: ["review-code"] } } },
  });
  assert.match(nonFusedAxes.problem ?? "", /isolated_axes must be empty/u);
});

test("review topology: a catalog with no declaration keeps today's isolated passes and says why", () => {
  const verdict = reviewTopologyVerdict({ text: UNIT_DOC([HIGH_TIER]), declared: undefined });
  assert.equal(verdict.contract, REVIEW_TOPOLOGY_CONTRACT_ID);
  assert.equal(verdict.mode, "isolated");
  assert.equal(verdict.fused_session, false);
  assert.match(verdict.reason ?? "", /declares no reviewTopology/u);
  assert.equal(verdict.tier, "high");
});

test("review topology: a unit with no recorded risk tier degrades with the assessment receipt", () => {
  const verdict = reviewTopologyVerdict({ text: UNIT_DOC([]), declared: DECLARATION });
  assert.equal(verdict.mode, "isolated");
  assert.equal(verdict.assessment?.state, "missing");
  assert.match(verdict.reason ?? "", /records no risk tier/u);
});

test("review topology: a recorded standard tier runs fused-inline and names its isolated axis", () => {
  const text = UNIT_DOC(["## Risk tier\n\n- **Tier** — `standard`"]);
  const verdict = reviewTopologyVerdict({ text, declared: DECLARATION });
  assert.equal(verdict.tier, "standard");
  assert.equal(verdict.mode, "fused-inline");
  assert.equal(verdict.fused_session, true);
  assert.deepEqual(verdict.isolated_axes, ["review-security"]);
  assert.equal(verdict.adversarial_mode, "isolated");
  assert.match(verdict.reason ?? "", /one session/u);
});

test("review topology: a recorded high tier keeps one context-clean session per pass and a passive tier owes none", () => {
  const high = reviewTopologyVerdict({ text: UNIT_DOC([HIGH_TIER]), declared: DECLARATION });
  assert.equal(high.mode, "isolated");
  assert.match(high.reason ?? "", /one context-clean session per applicable pass/u);

  const passive = reviewTopologyVerdict({ text: UNIT_DOC(["## Risk tier\n\n- **Tier** — `passive`"]), declared: DECLARATION });
  assert.equal(passive.mode, "none");
  assert.match(passive.reason ?? "", /owes no review session/u);
});
// ---------------------------------------------------------------------------
// relay Packet — the pure grammar and the mode records
// ---------------------------------------------------------------------------

const packetFixture = (statusText: string, extra: Record<string, string> = {}): { root: string; packet: ReturnType<typeof packetPathOf>; unit: ReturnType<typeof resolveUnit> } => {
  const root = tempRoot("relay-inprocess-");
  fs.mkdirSync(path.join(root, "docs/features/77-toy"), { recursive: true });
  fs.writeFileSync(path.join(root, "docs/features/77-toy/SPEC.md"), UNIT_DOC([]));
  fs.mkdirSync(path.join(root, ".agentic-workflow/relays/77-toy"), { recursive: true });
  fs.writeFileSync(path.join(root, ".agentic-workflow/relays/77-toy/status.md"), statusText);
  fs.writeFileSync(path.join(root, ".agentic-workflow/relays/77-toy/charter.md"), "Goal: test the unit doc `docs/features/77-toy/SPEC.md`.\n");
  fs.writeFileSync(path.join(root, ".agentic-workflow/relays/77-toy/log.md"), "## Leg 1\n\n- did a thing.\n");
  for (const [rel, body] of Object.entries(extra)) fs.writeFileSync(path.join(root, rel), body);
  const unit = resolveUnit(root, "77-toy");
  return { root, unit, packet: packetPathOf(root, unit) };
};

const ACTIVE_STATUS = "# Baton\n\nState: Active\nLegs: 1 → 2\nPhase: P1\n";

test("relay packet grammar: the closed vocabularies and the byte ceiling are the shipped constants", () => {
  assert.ok(PACKET_DOCUMENTS.length === 3 && PACKET_DOCUMENTS.includes("charter.md"));
  assert.ok(PACKET_OPTIONAL_DOCUMENTS.length > 0 && !PACKET_DOCUMENTS.includes(PACKET_OPTIONAL_DOCUMENTS[0]), "an optional document is never a required one");
  assert.ok(BATON_STATES.includes("Active") && BATON_STATES.includes("Complete") && BATON_STATES.includes("Needs help"));
  assert.match("leg-17", LEG_ID);
  assert.match("P10", PHASE_CURSOR);
  assert.equal(PHASE_CURSOR.test("done"), true);
  assert.equal(PACKET_DOCUMENT_MAX_BYTES, 256 * 1024);
  assert.deepEqual([...RELAY_MODES], ["check", "budget", "tiers", "obligations", "closeout"]);
});

test("relay packet resolveUnit: the unit token resolves its directory and refuses an unknown or empty token", () => {
  const root = tempRoot("relay-unit-");
  fs.mkdirSync(path.join(root, "docs/features/77-toy"), { recursive: true });
  fs.writeFileSync(path.join(root, "docs/features/77-toy/SPEC.md"), UNIT_DOC([]));
  const unit = resolveUnit(root, "77-toy");
  assert.equal(unit.slug, "77-toy");
  assert.equal(unit.dir, "docs/features/77-toy");
  assert.throws(() => resolveUnit(root, ""), /a unit token is required/u);
  assert.throws(() => resolveUnit(root, "999-nope"), /unknown unit: 999-nope/u);
});

test("relay packet packetPathOf: the default is the product carrier and an explicit packet wins", () => {
  const resolved = packetPathOf("/tmp/workspace", { dir: "docs/features/801-x", slug: "801-x" }, undefined);
  assert.equal(resolved.relative, ".agentic-workflow/relays/801-x");
  const explicit = packetPathOf("/tmp/workspace", { dir: "docs/features/801-x", slug: "801-x" }, ".pi-web/relays/801-x");
  assert.equal(explicit.relative, ".pi-web/relays/801-x");
});

test("relay packet batonOf: the state and leg cursor read from the status document, a malformed cursor answers null", () => {
  const baton = batonOf(ACTIVE_STATUS);
  assert.equal(baton.state, "Active");
  assert.equal(baton.lastLeg, "1");
  assert.equal(baton.nextLeg, "2");
  assert.equal(baton.phase, "P1");
  const malformed = batonOf("# Baton\n\nState: Active\nLegs: not a cursor\n");
  assert.equal(malformed.nextLeg, null, "a malformed leg cursor answers null, never a guess");
  assert.equal(malformed.phase, null);
});

test("relay packet reviewStateOf: an absent Review line is absent, a current receipt at the head is current, another head is stale", () => {
  assert.equal(reviewStateOf("State: Active\n").state, "absent");
  const sha = "abc1234def567890123456789012345678901234";
  const current = reviewStateOf(`State: Complete\nReview: receipt current at ${sha} · pr https://example.invalid/pr/1\n`);
  assert.equal(current.state, "current");
  assert.equal(current.sha, sha);
  assert.equal(current.pr, "https://example.invalid/pr/1");
  const stale = reviewStateOf(`State: Active\nReview: receipt stale at ${sha}\n`);
  assert.equal(stale.state, "stale");
  const notCurrent = reviewStateOf("State: Active\nReview: pending\n");
  assert.equal(notCurrent.state, "not-current");
});

test("relay packet receiptBoundaryFault: a Complete baton with no current receipt is refused, naming the missing boundary", () => {
  const complete = batonOf(`State: Complete\nLegs: 1 → 2\nPhase: done\nReview: pending\n`);
  const fault = receiptBoundaryFault(complete);
  assert.ok(fault !== null, "a Complete verdict without a current receipt is a fault");
  assert.match(fault ?? "", /carries no current review receipt/u);

  const active = batonOf(ACTIVE_STATUS);
  assert.equal(receiptBoundaryFault(active), null, "a non-Complete baton is never asked");

  const confirmed = batonOf(`State: Complete\nLegs: 1 → 2\nPhase: done\nReview: receipt current at abc1234def567890123456789012345678901234\n`);
  assert.equal(receiptBoundaryFault(confirmed), null, "a current receipt at a Complete verdict binds the boundary");
});

const faultOf = (verdict: ReturnType<typeof reviewVerdictOf>): string => (verdict !== null && "fault" in verdict ? verdict.fault : "");

test("relay packet reviewVerdictOf: an absent block answers null, a well-formed block answers its verdict, a malformed block names its fault", () => {
  assert.equal(reviewVerdictOf(UNIT_DOC([])), null, "a document with no REVIEW-VERDICT block answers null");
  const good = "REVIEW-VERDICT: PASS\n- Findings: 0 material, 2 report-notes\n- Evidence reproduced: yes\n- AC integrity: unchanged from triage\n";
  assert.deepEqual(reviewVerdictOf(`# Unit\n\n${good}`), { verdict: "PASS" });
  const truncated = "REVIEW-VERDICT: PASS\n- Findings: 0 material, 2 report-notes\n";
  assert.match(faultOf(reviewVerdictOf(`# Unit\n\n${truncated}`)), /the block is truncated/u);
  const badVerdict = "REVIEW-VERDICT: MAYBE\n- Findings: 0 material, 2 report-notes\n- Evidence reproduced: yes\n- AC integrity: unchanged from triage\n";
  assert.match(faultOf(reviewVerdictOf(`# Unit\n\n${badVerdict}`)), /verdict line must read/u);
  const fifth = `${good}- a fifth line\n`;
  assert.match(faultOf(reviewVerdictOf(`# Unit\n\n${fifth}`)), /fifth report line/u);
});

test("relay packet budgetPacket: a handover over the declared est ceiling fails closed with the measured number", () => {
  const { root, unit, packet } = packetFixture(ACTIVE_STATUS);
  const manifest = path.join(root, "budgets.json");
  fs.writeFileSync(manifest, JSON.stringify({ relays: { legHandoverEstimateMax: 1 } }));
  const record = budgetPacket({ workspace: root, unit, packet, budgetsPath: manifest, budgetsLabel: "budgets.json" });
  assert.equal(record.exit, 1, "an over-ceiling handover fails closed");
  assert.ok(record.lines.some((line) => /measured \d+ est > ceiling 1 est/u.test(line)), "the receipt names the measured number against the ceiling");
  const generous = path.join(root, "generous.json");
  fs.writeFileSync(generous, JSON.stringify({ relays: { legHandoverEstimateMax: 100000 } }));
  const pass = budgetPacket({ workspace: root, unit, packet, budgetsPath: generous, budgetsLabel: "generous.json" });
  assert.equal(pass.exit, 0);
  assert.match(pass.lines.join("\n"), /^verdict: PASS$/m);
});

test("relay packet budgetPacket: a manifest with no ceiling refuses as a usage error, never measuring silently", () => {
  const { root, unit, packet } = packetFixture(ACTIVE_STATUS);
  const manifest = path.join(root, "empty.json");
  fs.writeFileSync(manifest, JSON.stringify({ relays: {} }));
  assert.throws(
    () => budgetPacket({ workspace: root, unit, packet, budgetsPath: manifest, budgetsLabel: "empty.json" }),
    /declares no relays\.legHandoverEstimateMax/u,
  );
});

test("relay packet checkPacket: a packet that names a missing unit doc fails closed and a valid one passes", () => {
  const { root, unit, packet } = packetFixture(ACTIVE_STATUS);
  const good = checkPacket({ workspace: root, unit, packet });
  assert.equal(good.exit, 0, good.lines.join("\n"));
  assert.match(good.lines.join("\n"), /^verdict: PASS$/m);

  fs.rmSync(path.join(root, "docs/features/77-toy/SPEC.md"));
  const missing = checkPacket({ workspace: root, unit, packet });
  assert.equal(missing.exit, 1, "a packet naming an absent unit doc fails closed");
  assert.ok((missing.faults ?? []).some((fault) => /names no existing unit doc/u.test(fault)));
});

test("relay packet closeoutNext: a stale or absent receipt routes to /review-change, a current receipt with a PR routes to /audit-pr", () => {
  assert.equal(closeoutNext({ slug: "77-toy", receipt: "absent" }), "→ Next: /review-change 77-toy");
  assert.equal(closeoutNext({ slug: "77-toy", receipt: "stale", pr: "https://example.invalid/pr/1" }), "→ Next: /review-change 77-toy");
  assert.equal(closeoutNext({ slug: "77-toy", receipt: "current" }), "→ Next: /review-change 77-toy", "a current receipt with no PR is not routable to the gate");
  assert.equal(
    closeoutNext({ slug: "77-toy", receipt: "current", pr: "https://example.invalid/pr/1" }),
    "→ Next: /audit-pr https://example.invalid/pr/1",
  );
});

test("relay packet closeoutPacket: a non-Complete baton is refused and a Complete baton with a current receipt at the PR head passes", () => {
  const active = packetFixture(ACTIVE_STATUS);
  const refused = closeoutPacket({ workspace: active.root, unit: active.unit, packet: active.packet });
  assert.equal(refused.exit, 1);
  assert.match(refused.lines.join("\n"), /state is `Active`/u);

  const sha = "abc1234def567890123456789012345678901234";
  const complete = packetFixture(`State: Complete\nLegs: 1 → 2\nPhase: done\nReview: receipt current at ${sha} · pr https://example.invalid/pr/1\n`);
  const passed = closeoutPacket({ workspace: complete.root, unit: complete.unit, packet: complete.packet });
  assert.equal(passed.exit, 0, passed.lines.join("\n"));
  assert.match(passed.lines.join("\n"), /^verdict: PASS$/m);
  assert.match(passed.lines.join("\n"), /^→ Next: \/audit-pr https:\/\/example\.invalid\/pr\/1$/m);
});

test("relay packet obligationsOf: a unit with no obligations ledger is a usage refusal, an embedded section is judged", () => {
  const root = tempRoot("relay-obligations-");
  fs.mkdirSync(path.join(root, "docs/features/77-toy"), { recursive: true });
  fs.writeFileSync(path.join(root, "docs/features/77-toy/SPEC.md"), UNIT_DOC([]));
  const unit = resolveUnit(root, "77-toy");
  assert.throws(() => obligationsOf({ workspace: root, unit }), /planning-obligations\.md is missing/u);

  fs.writeFileSync(
    path.join(root, "docs/features/77-toy/SPEC.md"),
    UNIT_DOC(["### Obligations\n\n| obligation-id | required-evidence | status |\n|---|---|---|\n| O1 | tests/x.test.ts:12 | verified |\n"]),
  );
  const record = obligationsOf({ workspace: root, unit });
  assert.equal(record.exit, 0, record.lines.join("\n"));
  assert.match(record.lines.join("\n"), /^verdict: PASS$/m);
});

test("relay packet transportOf: the transport resolves with its source and never throws on an absent declaration", () => {
  const root = tempRoot("relay-transport-");
  const resolved = transportOf({ workspace: root, env: {} });
  assert.ok(resolved.transport.length > 0);
  assert.ok(typeof resolved.source === "string" && resolved.source.length > 0);
});

test("relay packet parseRelayArgs: the mode, unit and flags split from the grammar and unknown flags refuse", () => {
  const parsed = parseRelayArgs(["check", "77-toy", "--packet", "/tmp/p"], { defaultWorkspace: "/tmp" });
  assert.equal(parsed.mode, "check");
  assert.equal(parsed.unitToken, "77-toy");
  assert.equal(parsed.packet, "/tmp/p");
  assert.throws(() => parseRelayArgs(["bogus", "77-toy"], { defaultWorkspace: "/tmp" }), /the first argument names the mode/u);
  assert.throws(() => parseRelayArgs(["check", "77-toy", "--bogus"], { defaultWorkspace: "/tmp" }), /unknown flag: --bogus/u);
  assert.throws(() => parseRelayArgs(["budget"], { defaultWorkspace: "/tmp" }), /exactly one unit token is required/u);
  assert.throws(() => parseRelayArgs(["tiers", "77-toy", "--packet", "/tmp/p"], { defaultWorkspace: "/tmp" }), /--packet does not apply to tiers/u);
});

test("relay packet runRelayMode: the check mode over a fixture packet answers the block with its verdict line", () => {
  const { root, unit, packet } = packetFixture(ACTIVE_STATUS);
  const record = runRelayMode({
    mode: "check",
    workspace: root,
    unitToken: unit.slug,
    packet: packet.relative,
    catalogPath: path.join(root, "catalog.json"),
    catalogLabel: "catalog.json",
    budgetsPath: path.join(root, "budgets.json"),
    budgetsLabel: "budgets.json",
  });
  assert.ok(record.lines.length > 0);
  assert.match(record.lines.join("\n"), /^RELAY-PACKET — 77-toy$/m);
  assert.match(record.lines.join("\n"), /^verdict: /m);
});

test("relay packet runRelayMode: an unknown unit token refuses as a usage error", () => {
  const { root } = packetFixture(ACTIVE_STATUS);
  assert.throws(
    () => runRelayMode({
      mode: "check",
      workspace: root,
      unitToken: "999-nope",
      catalogPath: path.join(root, "catalog.json"),
      catalogLabel: "catalog.json",
      budgetsPath: path.join(root, "budgets.json"),
      budgetsLabel: "budgets.json",
    }),
    /unknown unit: 999-nope/u,
  );
});

test("relay packet runRelayMode: the closeout mode over an Active baton fails closed", () => {
  const { root, unit, packet } = packetFixture(ACTIVE_STATUS);
  const record = runRelayMode({
    mode: "closeout",
    workspace: root,
    unitToken: unit.slug,
    packet: packet.relative,
    catalogPath: path.join(root, "catalog.json"),
    catalogLabel: "catalog.json",
    budgetsPath: path.join(root, "budgets.json"),
    budgetsLabel: "budgets.json",
  });
  assert.equal(record.exit, 1);
  assert.match(record.lines.join("\n"), /^verdict: FAIL$/m);
});
