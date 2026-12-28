// test-obligation: protects=packages/pi-qdiv0-agentic-workflow/src/phase-batching.ts obligations=contract,failure-path,convention
// phase-batching.test.ts — the qdiv0 preset's phase-batching policy (issue
// #1124 S8; the mirror of the nan companion's #632 suite).
//
// The capability record is data derived from the recorded catalog: a model's
// context window, the tool harness it documents, the cache posture its own rate
// pair implies, and the phases its record lets one context hold. The policy
// turns an eligible unit plus that record into the published
// `phase-batching@1` document. It ships OFF, and every fact it cannot read
// fails closed to the posture the workflow already runs — one phase per turn.

import { test } from "node:test";
import assert from "node:assert/strict";

import { PHASE_BATCHING_MAX_PHASES, validatePhaseBatching } from "@gtrabanco/agentic-workflow-schema";

import {
  QDIV0_MODEL_CAPABILITIES,
  QDIV0_PHASE_THRESHOLDS,
  capabilityFor,
  decidePhaseBatching,
  recommendPhaseBatching,
} from "../dist/phase-batching.js";
import { QDIV0_MODELS, PROVIDER, PROFILE_LADDERS, PUBLISHED_LADDER, resolvePresetProfile } from "../dist/preset.js";

/** The eligible unit this suite starts from: standard risk, small size, no
 *  Relay, a whole unit's worth of phases left. */
const ELIGIBLE = Object.freeze({ risk_tier: "standard", size_tier: "small", relay_in_flow: false, phases_remaining: 4 });

/** A routed model with the executor harness and a large enough window. */
const MODEL = `${PROVIDER}/unlimited:z.ai/glm-5.3-flash`;

interface RecommendOverrides {
  model?: string;
  eligibility?: Record<string, unknown>;
  enabled?: boolean;
  [key: string]: unknown;
}

const recommend = (overrides: RecommendOverrides = {}) =>
  recommendPhaseBatching({ model: MODEL, eligibility: ELIGIBLE, enabled: true, ...overrides } as never);

const assertValid = <T>(doc: T, label: string): T => {
  const result = validatePhaseBatching(doc);
  assert.deepEqual(result, { ok: true, errors: [] }, `${label}: ${result.errors.join(" | ")}`);
  return doc;
};

// ── The capability record ────────────────────────────────────────────────

test("capability record: every billed model carries one, and nothing else does", () => {
  assert.deepEqual(Object.keys(QDIV0_MODEL_CAPABILITIES).sort(), Object.keys(QDIV0_MODELS).sort());
  for (const [slug, capability] of Object.entries(QDIV0_MODEL_CAPABILITIES)) {
    assert.ok(capability.context_window > 0, `${slug}: a window is stated`);
    assert.ok(capability.max_phases_per_context >= 1, `${slug}: a phase count is stated`);
    assert.ok(capability.max_phases_per_context <= PHASE_BATCHING_MAX_PHASES, `${slug}: never above the published ceiling`);
    assert.ok(["native", "xml", "unmeasured"].includes(capability.tool_harness), `${slug}: a published harness`);
    assert.ok(["discounted", "flat", "unmeasured"].includes(capability.cache_posture), `${slug}: a published posture`);
  }
});

test("capability record: the declared thresholds are the published ceiling and the fleet's own extremes", () => {
  assert.equal(QDIV0_PHASE_THRESHOLDS.phasesOnLargeWindow, PHASE_BATCHING_MAX_PHASES);
  assert.equal(QDIV0_PHASE_THRESHOLDS.phasesOnSmallWindow, 2);
  assert.equal(QDIV0_PHASE_THRESHOLDS.phasesWithoutHarness, 1);
  assert.ok(QDIV0_PHASE_THRESHOLDS.smallContextWindow < QDIV0_PHASE_THRESHOLDS.largeContextWindow);
});

test("capability record: every routed model documents the executor harness and reaches its window's phase ceiling", () => {
  for (const [slug, record] of Object.entries(QDIV0_MODEL_CAPABILITIES)) {
    assert.equal(record.tool_harness, "native", `${slug}: the provider documents OpenAI tools for every routed model`);
    assert.equal(
      record.max_phases_per_context,
      record.context_window >= QDIV0_PHASE_THRESHOLDS.largeContextWindow
        ? QDIV0_PHASE_THRESHOLDS.phasesOnLargeWindow
        : QDIV0_PHASE_THRESHOLDS.phasesOnSmallWindow,
      `${slug}: the phase count is the declared threshold applied to its window`,
    );
  }
});

test("capability record: the cache posture is unmeasured for every qdiv0 row — the provider publishes no cache mode", () => {
  for (const [slug, record] of Object.entries(QDIV0_MODEL_CAPABILITIES)) {
    assert.equal(record.cache_posture, "unmeasured", `${slug}: the provider states no cache economics; the policy fails closed`);
  }
});

test("capability record: a model is looked up by its exact `provider/modelId` reference", () => {
  assert.deepEqual(capabilityFor(MODEL), QDIV0_MODEL_CAPABILITIES["unlimited:z.ai/glm-5.3-flash"]);
  assert.equal(capabilityFor("unlimited:z.ai/glm-5.3-flash"), undefined, "a bare id is not a route reference");
  assert.equal(capabilityFor(`${PROVIDER}/not-a-model`), undefined);
  assert.equal(capabilityFor("other/unlimited:z.ai/glm-5.3-flash"), undefined, "another provider's model is not this preset's");
  assert.equal(capabilityFor(""), undefined);
});

test("capability record: a malformed model reference is a caller error, never a silent recommendation", () => {
  assert.throws(() => recommendPhaseBatching({ model: "unlimited:z.ai/glm-5.3-flash", eligibility: ELIGIBLE, enabled: true }), TypeError);
  assert.throws(() => recommendPhaseBatching({ model: "", eligibility: ELIGIBLE, enabled: true }), TypeError);
});

// ── The policy ───────────────────────────────────────────────────────────

test("the shipped posture: with the key off the answer is one phase per turn and nothing was inspected", () => {
  const doc = assertValid(recommend({ enabled: false }), "config off");
  assert.equal(doc.decision, "one-phase-per-turn");
  assert.equal(doc.phases_per_context, 1);
  assert.equal(doc.reason, "config-off");
  assert.equal(doc.capability, null, "nothing was inspected, so nothing is claimed");
  assert.deepEqual(doc.degradations, []);
});

test("an unknown model fails closed and says so inline", () => {
  const doc = assertValid(recommend({ model: `${PROVIDER}/unlimited:not-a-model` }), "unknown model");
  assert.equal(doc.decision, "one-phase-per-turn");
  assert.equal(doc.reason, "model-unknown");
  assert.equal(doc.capability, null);
  assert.deepEqual(doc.degradations, ["unknown-model"]);
});

test("the eligibility gates: a high tier, a large unit or a Relay leg each decline for their own reason", () => {
  const cases = [
    [{ risk_tier: "high" }, "risk-tier-high"],
    [{ size_tier: "large" }, "size-tier-large"],
    [{ relay_in_flow: true }, "relay-in-flow"],
  ];
  for (const [patch, expected] of cases as Array<[Record<string, unknown>, string]>) {
    const doc = assertValid(recommend({ eligibility: { ...ELIGIBLE, ...patch } }), expected);
    assert.equal(doc.reason, expected);
    assert.equal(doc.decision, "one-phase-per-turn");
    assert.equal(doc.phases_per_context, 1);
  }
});

test("an unmeasured cache posture declines, and a measured one that saves nothing declines differently", () => {
  const nativeRecord = { ...QDIV0_MODEL_CAPABILITIES["unlimited:z.ai/glm-5.3-flash"] };
  const unmeasured = assertValid(
    decidePhaseBatching({ model: MODEL, capability: { ...nativeRecord, cache_posture: "unmeasured" }, eligibility: ELIGIBLE, enabled: true }),
    "unmeasured cache",
  );
  assert.equal(unmeasured.reason, "cache-posture-unmeasured");
  assert.deepEqual(unmeasured.degradations, ["unmeasured-capability"]);

  const flat = assertValid(
    decidePhaseBatching({ model: MODEL, capability: { ...nativeRecord, cache_posture: "flat" }, eligibility: ELIGIBLE, enabled: true }),
    "flat cache",
  );
  assert.equal(flat.reason, "cache-posture-flat");
  assert.deepEqual(flat.degradations, [], "a measured posture owes no degradation");
});

test("a model without the executor harness never batches", () => {
  const unmeasured = assertValid(
    decidePhaseBatching({
      model: MODEL,
      capability: { ...QDIV0_MODEL_CAPABILITIES["unlimited:z.ai/glm-5.3-flash"], tool_harness: "unmeasured" },
      eligibility: ELIGIBLE,
      enabled: true,
    }),
    "unmeasured harness",
  );
  assert.equal(unmeasured.reason, "tool-harness-unmeasured");
  assert.deepEqual(unmeasured.degradations, ["unmeasured-capability"]);
});

test("the phase count is the smallest of the model's ceiling and what remains, on a measured-cache record", () => {
  // The qdiv0 provider publishes no cache mode, so at decision time every
  // shipped row declines on `cache-posture-unmeasured`; the ceiling itself is
  // proven at the policy level by handing it a measured posture.
  const nativeRecord = { ...QDIV0_MODEL_CAPABILITIES["unlimited:z.ai/glm-5.3-flash"], cache_posture: "discounted" as const };
  assert.equal(nativeRecord.max_phases_per_context, 4, "the 1M window reaches four phases");
  const four = decidePhaseBatching({ model: MODEL, capability: nativeRecord, eligibility: ELIGIBLE, enabled: true });
  assert.equal(four.phases_per_context, 4);
  assert.equal(four.decision, "batched-phases");
  assert.equal(four.reason, "phases-batched");
  const two = decidePhaseBatching({ model: MODEL, capability: nativeRecord, eligibility: { ...ELIGIBLE, phases_remaining: 2 }, enabled: true });
  assert.equal(two.phases_per_context, 2);
  const single = decidePhaseBatching({ model: MODEL, capability: nativeRecord, eligibility: { ...ELIGIBLE, phases_remaining: 1 }, enabled: true });
  assert.equal(single.reason, "single-phase");
  assert.equal(single.phases_per_context, 1);
});

test("a routed model with the shipped unmeasured cache declines at decision time", () => {
  const doc = assertValid(recommend(), "shipped unmeasured posture");
  assert.equal(doc.reason, "cache-posture-unmeasured");
  assert.deepEqual(doc.degradations, ["unmeasured-capability"]);
  assert.equal(doc.decision, "one-phase-per-turn");
});

test("the policy is deterministic: the same inputs answer the same document", () => {
  const first = recommend();
  const second = recommend();
  assert.deepEqual(first, second);
  assert.notEqual(first, second, "a fresh document every call, never a shared mutable one");
});

test("the routing data is untouched: the shipped ladders are byte-identical", () => {
  assert.deepEqual(resolvePresetProfile({ tierRouting: false, profile: "qdiv0:balanced" }), PUBLISHED_LADDER);
  assert.deepEqual(resolvePresetProfile({ tierRouting: false, profile: "qdiv0:unlimited" }), PROFILE_LADDERS["qdiv0:unlimited"]);
  assert.equal(PUBLISHED_LADDER, PROFILE_LADDERS["qdiv0:balanced"], "the reference ladder is still the same object");
});
