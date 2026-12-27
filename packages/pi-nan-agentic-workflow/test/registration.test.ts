// registration.test.ts — the companion registers its preset into the main
// package's seam (issue #388 AC3), now carrying its named profile catalog
// (amendment 2): installing the companion restores model routing without user
// config changes — under the default `nan:balanced` posture when nothing is
// selected, and under the selected posture when `presetProfile` names one
// (issue #1124 S2: every profile name carries the provider namespace).

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  registerProviderPreset,
  clearProviderPresets,
  findProviderPreset,
} from "@gtrabanco/pi-core/config/presets";
import {
  effectiveProfileOrder,
  resolveProfileChain,
} from "@gtrabanco/pi-core/config/profiles";
import { mergeConfigs } from "@gtrabanco/pi-core/config/merge";
import { DEFAULT_CONFIG } from "@gtrabanco/pi-core/config/defaults";
import extension from "../dist/extension.js";
import { PROVIDER, DEFAULT_PROFILE, PROFILE_LADDERS, resolvePresetProfile } from "../dist/preset.js";

/** The chain entry the preset's default profile travels under: the catalog id
 *  is namespaced (`nan:balanced`), the chain name is the one-dot spelling
 *  (`nan.balanced`), never doubled (issue #1124 S3). */
const defaultEntry = `${PROVIDER}.${DEFAULT_PROFILE.replace(`${PROVIDER}:`, "")}`;

test("extension: importing and invoking the extension registers the preset with its profile catalog", () => {
  try {
    extension({} as never);
    const preset = findProviderPreset(PROVIDER);
    assert.ok(preset, "the preset is registered");
    assert.equal(preset.provider, PROVIDER);
    assert.deepEqual([...(preset.profiles ?? [])], [
      "nan:max",
      "nan:quality",
      "nan:balanced",
      "nan:economy",
      "nan:no-credits-continue-working",
    ]);
    assert.equal(preset.defaultProfile, DEFAULT_PROFILE);
  } finally {
    clearProviderPresets();
  }
});

test("seam sharing: the registry the companion fills is the registry the main package reads", () => {
  try {
    extension({} as never);
    assert.equal(findProviderPreset(PROVIDER)?.provider, PROVIDER);
  } finally {
    clearProviderPresets();
  }
});

test("AC3: with the preset registered, routing resolves without any user config change — balanced by default", () => {
  try {
    extension({} as never);
    const available = (p: string) => p === PROVIDER;
    assert.deepEqual(effectiveProfileOrder(DEFAULT_CONFIG, { providerAvailable: available }), ["default", defaultEntry]);
    const candidates = resolveProfileChain(DEFAULT_CONFIG, "log-session", { providerAvailable: available });
    assert.equal(candidates[0].profile, defaultEntry);
    assert.equal(candidates[0].builtIn, true);
    // tier routing on by default: the mechanical pass rides the zero-credit chain
    assert.equal(candidates[0].route.model[0], `${PROVIDER}/qwen4-35b-a3b`);
    assert.equal(defaultEntry, `${PROVIDER}.balanced`, "the preset's own default is the entry the seam appends");
  assert.equal(DEFAULT_PROFILE, "nan:balanced", "the catalog id carries the provider namespace");
  } finally {
    clearProviderPresets();
  }
});

test("presetProfile selection travels through the merged config to the preset's resolver", () => {
  try {
    extension({} as never);
    const available = (p: string) => p === PROVIDER;
    const config = mergeConfigs({ presetProfile: ["nan:quality", "nan:economy"] }, {});
    assert.deepEqual(effectiveProfileOrder(config, { providerAvailable: available }), [
      "default",
      "nan.quality",
      "nan.economy",
    ]);
    const candidates = resolveProfileChain(config, "audit-pr", { providerAvailable: available });
    assert.equal(candidates[0].profile, "nan.quality");
    assert.deepEqual(candidates[0].route, PROFILE_LADDERS["nan:quality"].commands["audit-pr"]);
    // the listed fallback is right behind it, under the same provider
    assert.equal(candidates[1].profile, "nan.economy");
    assert.deepEqual(candidates[1].route, PROFILE_LADDERS["nan:economy"].commands["audit-pr"]);
  } finally {
    clearProviderPresets();
  }
});

test("tierRouting:false in the merged config restores the selected profile's published ladder through the seam", () => {
  try {
    extension({} as never);
    const config = mergeConfigs({ tierRouting: false, presetProfile: "nan:balanced" }, {});
    const candidates = resolveProfileChain(config, "execute-phase", { providerAvailable: () => true });
    assert.deepEqual(candidates[0].route, PROFILE_LADDERS["nan:balanced"].commands["execute-phase"]);
  } finally {
    clearProviderPresets();
  }
});
