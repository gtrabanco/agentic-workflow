// test-obligation: protects=packages/pi-core/src/config/decision-profiles.ts obligations=contract,failure-path,boundary
/**
 * decision-profiles.test.ts — the decision-profile donation seam (unit 1109,
 * S8/#1124 readiness, D4).
 *
 * The third donation kind beside `embedProfile` and `rerankProfile`: a donor
 * registers a provider's decision-endpoint profile here at extension-load time,
 * and the registry refuses a profile that cannot run. The seam is
 * provider-neutral — it carries no vendor fact, and the clef-2 preset data
 * stays in the companion package.
 */

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  getDecisionProfiles,
  registerDecisionProfile,
  clearDecisionProfiles,
  findDecisionProfile,
  type DecisionProfile,
} from "@gtrabanco/pi-core/config/decision-profiles";

const PROVIDER = "acme";

const FIXTURE: DecisionProfile = {
  base_url: "https://decision.example.test/v1",
  model: "acme-decision-1",
  auth_env_var: "ACME_DECISION_KEY",
};

test("seam: no profile registered — the reader is empty, never a phantom entry", () => {
  clearDecisionProfiles();
  assert.deepEqual(getDecisionProfiles(), []);
  assert.equal(findDecisionProfile(PROVIDER), undefined);
});

test("seam: a registered profile is exposed through getDecisionProfiles", () => {
  clearDecisionProfiles();
  try {
    registerDecisionProfile({ provider: PROVIDER, profile: FIXTURE });
    const profiles = getDecisionProfiles();
    assert.equal(profiles.length, 1);
    assert.equal(profiles[0].provider, PROVIDER);
    assert.deepEqual(profiles[0].profile, FIXTURE);
    assert.deepEqual(findDecisionProfile(PROVIDER), FIXTURE);
  } finally {
    clearDecisionProfiles();
  }
});

test("seam: a re-registration under the same provider replaces the previous profile", () => {
  clearDecisionProfiles();
  try {
    registerDecisionProfile({ provider: PROVIDER, profile: FIXTURE });
    const next: DecisionProfile = { ...FIXTURE, model: "acme-decision-2" };
    registerDecisionProfile({ provider: PROVIDER, profile: next });
    assert.equal(getDecisionProfiles().length, 1);
    assert.deepEqual(findDecisionProfile(PROVIDER), next);
  } finally {
    clearDecisionProfiles();
  }
});

test("seam: a profile is refused loudly at registration when any field is unusable", () => {
  clearDecisionProfiles();
  const bad: Array<[string, Record<string, unknown>]> = [
    ["non-object profile", { profile: "not-an-object" }],
    ["missing base_url", { profile: { ...FIXTURE, base_url: undefined } }],
    ["empty model", { profile: { ...FIXTURE, model: "" } }],
    ["bad auth_env_var (value, not a name)", { profile: { ...FIXTURE, auth_env_var: "sk-live-abc123" } }],
    ["empty auth_env_var", { profile: { ...FIXTURE, auth_env_var: "" } }],
  ];
  for (const [label, patch] of bad) {
    assert.throws(
      () => registerDecisionProfile({ provider: PROVIDER, ...(patch as object) } as never),
      (error: unknown) => {
        assert.ok(error instanceof TypeError, `${label}: expected a TypeError, got ${(error as { constructor?: { name?: string } })?.constructor?.name}`);
        assert.match((error as TypeError).message, /registerDecisionProfile/);
        assert.match((error as TypeError).message, new RegExp(PROVIDER));
        return true;
      },
      `registerDecisionProfile refuses ${label}`,
    );
  }
  assert.deepEqual(getDecisionProfiles(), [], "a refused profile never enters the registry");
});

test("seam: the refusal path is a TypeError and no profile is staged", () => {
  clearDecisionProfiles();
  try {
    assert.throws(() => registerDecisionProfile({ provider: "", profile: FIXTURE } as never), TypeError);
    assert.throws(() => registerDecisionProfile({ provider: PROVIDER, profile: undefined } as never), TypeError);
    assert.deepEqual(getDecisionProfiles(), []);
  } finally {
    clearDecisionProfiles();
  }
});
