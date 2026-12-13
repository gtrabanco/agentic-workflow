// rerank-profile.test.mjs — the provider preset's doc-index rerank profile
// (issue #941 S3; the donor issue #911's crate-side query-funnel seam consumes).
//
// The seam carries the profile as data, exactly as it carries the embed profile
// (#541): the main package never learns a provider name, and the profile is
// refused here — at registration — when its shape is not one a consumer can
// act on. The fixture provider is deliberately fake (S5 of #541 keeps the
// package provider-neutral).
//
// test-obligation-tag@1
// surface: packages/pi-agentic-workflow/src/config/presets.ts
// kind: contract
// obligations: OB-03, OB-04
//   OB-03 — an invalid rerankProfile is refused at registration, loudly, and the
//           refusal names the provider and the offending value (#541 S4/S7's
//           shape rule, applied to the sibling slot).
//   OB-04 — the seam stays provider-neutral with the slot present: the package
//           carries shape only, and a preset without the slot is unaffected.

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  clearProviderPresets,
  findProviderPreset,
  getRerankProfiles,
  registerProviderPreset,
} from "../dist/config/presets.js";

const PROVIDER = "acme";

/** A rerank profile standing in for a companion's data. */
const FIXTURE_RERANK = {
  model: "acme-rerank-1",
  path: "/rerank",
  top_n: 20,
  pool: 100,
  pacing: { requestsPerMinute: 1000 },
};

/** A minimal preset carrying one rerank profile (and nothing else new). */
const presetWith = (rerankProfile) => ({
  provider: PROVIDER,
  rerankProfile,
  resolveProfile: () => ({ default: { model: ["acme/big"], thinking: "inherit" }, commands: {} }),
});

/** Register one preset and assert the expected TypeError message fragment. */
function assertRefused(rerankProfile, fragment) {
  clearProviderPresets();
  assert.throws(
    () => registerProviderPreset(presetWith(rerankProfile)),
    (error) => {
      assert.ok(error instanceof TypeError, `expected a TypeError, got ${error?.constructor?.name}`);
      assert.match(error.message, /registerProviderPreset/);
      assert.match(error.message, new RegExp(PROVIDER), "the refusal names the provider");
      assert.match(error.message, new RegExp(fragment), `the refusal names the offending value — got: ${error.message}`);
      return true;
    },
  );
  assert.equal(findProviderPreset(PROVIDER), undefined, "a refused preset never enters the registry");
}

test("rerank: a preset carrying no rerank profile contributes nothing (additive slot)", () => {
  clearProviderPresets();
  try {
    registerProviderPreset(presetWith(undefined));
    assert.deepEqual(getRerankProfiles(), [], "the reader is empty, never a phantom entry");
    assert.equal(findProviderPreset(PROVIDER)?.rerankProfile, undefined);
  } finally {
    clearProviderPresets();
  }
});

test("rerank: the seam exposes the registered profile through getRerankProfiles", () => {
  clearProviderPresets();
  try {
    registerProviderPreset(presetWith(FIXTURE_RERANK));
    const profiles = getRerankProfiles();
    assert.equal(profiles.length, 1);
    assert.equal(profiles[0].provider, PROVIDER);
    assert.deepEqual(profiles[0].profile, FIXTURE_RERANK);
  } finally {
    clearProviderPresets();
  }
});

test("rerank: registration refuses a non-object profile", () => {
  assertRefused("acme-rerank-1", "must be an object");
});

test("rerank: registration refuses a missing or empty model", () => {
  assertRefused({ ...FIXTURE_RERANK, model: "" }, "model must be a non-empty string");
  const { model: _omitted, ...withoutModel } = FIXTURE_RERANK;
  assertRefused(withoutModel, "model must be a non-empty string");
});

test("rerank: registration refuses a missing or empty path", () => {
  assertRefused({ ...FIXTURE_RERANK, path: "" }, "path must be a non-empty string");
  const { path: _omitted, ...withoutPath } = FIXTURE_RERANK;
  assertRefused(withoutPath, "path must be a non-empty string");
});

test("rerank: registration refuses a top_n that is not a positive integer", () => {
  assertRefused({ ...FIXTURE_RERANK, top_n: 0 }, "top_n must be a positive integer");
  assertRefused({ ...FIXTURE_RERANK, top_n: 1.5 }, "top_n must be a positive integer");
  assertRefused({ ...FIXTURE_RERANK, top_n: "20" }, "top_n must be a positive integer");
});

test("rerank: registration refuses a top_n above the pool it ranks", () => {
  assertRefused({ ...FIXTURE_RERANK, top_n: 101, pool: 100 }, "top_n (101) must not exceed pool (100)");
});

test("rerank: registration refuses a pool that is not a positive integer", () => {
  assertRefused({ ...FIXTURE_RERANK, pool: 0 }, "pool must be a positive integer");
  assertRefused({ ...FIXTURE_RERANK, pool: 2.5 }, "pool must be a positive integer");
});

test("rerank: registration refuses a pacing block without a positive request cap", () => {
  assertRefused({ ...FIXTURE_RERANK, pacing: {} }, "pacing.requestsPerMinute must be a positive integer");
  assertRefused({ ...FIXTURE_RERANK, pacing: { requestsPerMinute: 0 } }, "pacing.requestsPerMinute must be a positive integer");
  const { pacing: _omitted, ...withoutPacing } = FIXTURE_RERANK;
  assertRefused(withoutPacing, "pacing.requestsPerMinute must be a positive integer");
});

test("rerank: the slot is independent of the embed profile (both ride one registration)", () => {
  clearProviderPresets();
  try {
    registerProviderPreset({
      ...presetWith(FIXTURE_RERANK),
      embedProfile: {
        baseUrl: "https://acme.example/v1",
        model: "acme-embed-1",
        envVar: "ACME_API_KEY",
      },
    });
    const preset = findProviderPreset(PROVIDER);
    assert.deepEqual(preset?.rerankProfile, FIXTURE_RERANK, "the rerank slot survives beside the embed profile");
    assert.equal(preset?.embedProfile?.model, "acme-embed-1");
  } finally {
    clearProviderPresets();
  }
});
