// config-schema-preset-profile.test.ts — the `presetProfile` config key
// (issue #388 amendment 2).
//
// Generic selection surface for multi-profile presets: the profile names a
// companion contributes (`quality`, `economy`, …), as one string or an ordered
// array (first entry = most preferred; the chain probes them in order, so a
// profile whose routes fail demotes to the next). The parser is strict
// (fail-closed, same discipline as `tierRouting`); the values themselves are
// companion-defined — the main package validates the *shape* only, and the
// registry filters unknown names at chain build. Absent = each preset resolves
// its own default profile.

import { test } from "node:test";
import assert from "node:assert/strict";

import { parseConfigFile } from "@gtrabanco/pi-core/config/schema";
import { mergeConfigs } from "@gtrabanco/pi-core/config/merge";

const valid = (json: string, label: string) => {
  const result = parseConfigFile(json);
  assert.equal(result.ok, true, `${label}: expected valid, got ${JSON.stringify((result as { issues?: unknown[] }).issues ?? [])}`);
  return (result as { config: Record<string, any> }).config;
};

test("presetProfile: a single profile name parses", () => {
  assert.equal(valid('{"presetProfile": "economy"}', "string").presetProfile, "economy");
});

test("presetProfile: an ordered array parses, order preserved", () => {
  const cfg = valid('{"presetProfile": ["quality", "economy"]}', "array");
  assert.deepEqual(cfg.presetProfile, ["quality", "economy"]);
});

test("presetProfile: an empty array is rejected (a declared selection must select)", () => {
  const result = parseConfigFile('{"presetProfile": []}');
  assert.equal(result.ok, false);
  assert.deepEqual(result.issues.map((i) => i.path), ["$.presetProfile"]);
});

test("presetProfile: non-slug names are rejected", () => {
  for (const bad of ['{"presetProfile": "Economy"}', '{"presetProfile": "my profile"}', '{"presetProfile": ""}']) {
    const result = parseConfigFile(bad);
    assert.equal(result.ok, false, bad);
    assert.deepEqual(result.issues.map((i) => i.path), ["$.presetProfile"], bad);
  }
});

// --- the provider namespace spelling (issue #1124 S3, AC2) ------------------
// A companion profile name carries its provider prefix: `nan:balanced`,
// `qdiv0:unlimited`. The colon is legal ONLY in the provider-prefixed form a
// companion contributes — one colon, a provider slug before it, a profile slug
// after it. The rest of the config grammar (`COMMAND_NAME` consumers: command
// names, skill names, model-route keys) stays the strict slug.

test("presetProfile: a provider-namespaced name parses (the colon is legal in the prefixed form)", () => {
  assert.equal(valid('{"presetProfile": "nan:balanced"}', "string").presetProfile, "nan:balanced");
  assert.equal(valid('{"presetProfile": "qdiv0:unlimited"}', "string").presetProfile, "qdiv0:unlimited");
});

test("presetProfile: an ordered array of namespaced names keeps order", () => {
  const cfg = valid('{"presetProfile": ["nan:balanced", "qdiv0:unlimited"]}', "namespaced array");
  assert.deepEqual(cfg.presetProfile, ["nan:balanced", "qdiv0:unlimited"]);
});

test("presetProfile: a malformed namespace is rejected and the offending entry is named", () => {
  for (const bad of [
    '{"presetProfile": "nan:"}',
    '{"presetProfile": ":balanced"}',
    '{"presetProfile": "nan:balanced:extra"}',
    '{"presetProfile": "nan:Bad"}',
    '{"presetProfile": "nan:bad name"}',
  ]) {
    const result = parseConfigFile(bad);
    assert.equal(result.ok, false, bad);
    assert.deepEqual(result.issues.map((i) => i.path), ["$.presetProfile"], bad);
  }
});

test("presetProfile: the colon grammar is scoped to presetProfile — COMMAND_NAME consumers stay strict slugs", () => {
  const bad = parseConfigFile('{"commands": {"nan:balanced": {"model": "x/1"}}}');
  assert.equal(bad.ok, false, "a colon is still not a command name");
  const badProfile = parseConfigFile('{"profiles": {"nan:balanced": {"default": {"model": "x/1"}}}}');
  assert.equal(badProfile.ok, false, "a colon is still not a user profile key");
});

test("presetProfile: array entries must each be slugs; the bad entry is named", () => {
  const result = parseConfigFile('{"presetProfile": ["quality", "Bad Name"]}');
  assert.equal(result.ok, false);
  assert.deepEqual(result.issues.map((i) => i.path), ["$.presetProfile.1"]);
});

test("presetProfile: number, boolean and object are rejected", () => {
  for (const bad of ['{"presetProfile": 3}', '{"presetProfile": true}', '{"presetProfile": {"name": "quality"}}']) {
    const result = parseConfigFile(bad);
    assert.equal(result.ok, false, bad);
    assert.deepEqual(result.issues.map((i) => i.path), ["$.presetProfile"], bad);
  }
});

test("presetProfile: shallow array nesting is rejected", () => {
  const result = parseConfigFile('{"presetProfile": [["quality"]]}');
  assert.equal(result.ok, false);
});

test("presetProfile merge: project wins over global wholesale (same rule as profileOrder)", () => {
  const merged = mergeConfigs({ presetProfile: ["quality", "balanced"] }, { presetProfile: ["economy"] });
  assert.deepEqual(merged.presetProfile, ["economy"]);
});

test("presetProfile merge: global is used when the project does not declare it", () => {
  const merged = mergeConfigs({ presetProfile: "balanced" }, {});
  assert.deepEqual(merged.presetProfile, "balanced");
});

test("presetProfile merge: absent in both scopes stays absent (resolved shape carries no undefined key)", () => {
  const merged = mergeConfigs({}, {});
  assert.equal("presetProfile" in merged, false);
});
