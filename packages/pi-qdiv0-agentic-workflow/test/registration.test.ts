// test-obligation: protects=packages/pi-qdiv0-agentic-workflow/src/extension.ts,packages/pi-qdiv0-agentic-workflow/src/preset.ts obligations=contract,failure-path,convention
// registration.test.ts — the qdiv0 companion registers its preset into the main
// package's provider-preset seam at load time (issue #1124 S1/S2/S3; the mirror
// of the nan companion's `test/registration.test.ts`).
//
// Every profile name carries the provider namespace (`qdiv0:balanced`,
// `qdiv0:unlimited`), so both companions can install together without a
// profile-name collision: the both-registered case pins that the seam resolves
// distinct chain entries per provider, and the AC1 pair
// (`["nan:balanced","qdiv0:unlimited"]`) yields exactly those two postures.

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  clearProviderPresets,
  findProviderPreset,
  registerProviderPreset,
} from "@gtrabanco/pi-core/config/presets";
import {
  effectiveProfileOrder,
  resolveProfileChain,
} from "@gtrabanco/pi-core/config/profiles";
import { mergeConfigs } from "@gtrabanco/pi-core/config/merge";
import { DEFAULT_CONFIG } from "@gtrabanco/pi-core/config/defaults";
import extension from "../dist/extension.js";
import {
  PROVIDER,
  PROFILES,
  DEFAULT_PROFILE,
  PROFILE_LADDERS,
  resolvePresetProfile,
} from "../dist/preset.js";

/** The chain entry the preset's default profile travels under: the catalog id
 *  is namespaced (`qdiv0:balanced`), the chain name is the one-dot spelling
 *  (`qdiv0.balanced`), never doubled (issue #1124 S3). */
const defaultEntry = `${PROVIDER}.${DEFAULT_PROFILE.replace(`${PROVIDER}:`, "")}`;

/** A minimal second preset standing in for the nan companion — the same seam
 *  shape the real nan package registers — so the both-registered cases run
 *  without depending on the other package's install. */
function registerNanPeer(): void {
  registerProviderPreset({
    provider: "nan",
    profiles: [
      "nan:max",
      "nan:quality",
      "nan:balanced",
      "nan:economy",
      "nan:no-credits-continue-working",
    ],
    defaultProfile: "nan:balanced",
    resolveProfile: ({ profile }) => ({
      default: { model: [`nan/probe-${profile ?? "default"}`], thinking: "off" },
      commands: {},
    }),
  });
}

test("extension: importing and invoking the extension registers the preset with its two-profile catalog", () => {
  try {
    extension({} as never);
    const preset = findProviderPreset(PROVIDER);
    assert.ok(preset, "the preset is registered");
    assert.equal(preset.provider, PROVIDER);
    assert.deepEqual([...PROFILES], ["qdiv0:balanced", "qdiv0:unlimited"]);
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
    // tier routing on by default: the mechanical pass rides the zero-credit chain,
    // whose first rung is the strongest no-counter model
    assert.equal(candidates[0].route.model[0], `${PROVIDER}/unlimited:z.ai/glm-5.3-flash`);
    assert.equal(DEFAULT_PROFILE, "qdiv0:balanced", "the catalog id carries the provider namespace");
  } finally {
    clearProviderPresets();
  }
});

test("presetProfile selection travels through the merged config to the preset's resolver", () => {
  try {
    extension({} as never);
    const available = (p: string) => p === PROVIDER;
    const config = mergeConfigs({ presetProfile: ["qdiv0:balanced", "qdiv0:unlimited"] }, {});
    assert.deepEqual(effectiveProfileOrder(config, { providerAvailable: available }), [
      "default",
      "qdiv0.balanced",
      "qdiv0.unlimited",
    ]);
    const candidates = resolveProfileChain(config, "audit-pr", { providerAvailable: available });
    assert.equal(candidates[0].profile, "qdiv0.balanced");
    assert.deepEqual(candidates[0].route, PROFILE_LADDERS["qdiv0:balanced"].commands["audit-pr"]);
    // the listed fallback is right behind it, under the same provider
    assert.equal(candidates[1].profile, "qdiv0.unlimited");
    assert.deepEqual(candidates[1].route, PROFILE_LADDERS["qdiv0:unlimited"].commands["audit-pr"]);
  } finally {
    clearProviderPresets();
  }
});

test("tierRouting:false in the merged config restores the selected profile's published ladder through the seam", () => {
  try {
    extension({} as never);
    const config = mergeConfigs({ tierRouting: false, presetProfile: "qdiv0:balanced" }, {});
    const candidates = resolveProfileChain(config, "execute-phase", { providerAvailable: () => true });
    assert.deepEqual(candidates[0].route, PROFILE_LADDERS["qdiv0:balanced"].commands["execute-phase"]);
  } finally {
    clearProviderPresets();
  }
});

// ── AC1: both companions registered together ──────────────────────────────

test("AC1: both companions installed resolve distinct chain entries per provider and the exact two postures", () => {
  try {
    extension({} as never);
    registerNanPeer();
    const available = (p: string) => p === PROVIDER || p === "nan";
    const config = mergeConfigs({ presetProfile: ["nan:balanced", "qdiv0:unlimited"] }, {});
    const order = effectiveProfileOrder(config, { providerAvailable: available });
    assert.equal(order[0], "default", "the default profile always leads the chain");
    assert.deepEqual(new Set(order.slice(1)), new Set(["nan.balanced", "qdiv0.unlimited"]), "exactly the two named postures");
    assert.equal(order.length, 3, "no third entry appears");
    assert.ok(!order.some((name) => name.includes(":")), "the namespaced selection never double-prefixes a chain name");
    const candidates = resolveProfileChain(config, "execute-phase", { providerAvailable: available });
    assert.deepEqual(new Set(candidates.map((c) => c.profile)), new Set(["nan.balanced", "qdiv0.unlimited"]));
  } finally {
    clearProviderPresets();
  }
});

test("AC1: a selection naming only one provider still falls back to the other preset's default entry", () => {
  try {
    extension({} as never);
    registerNanPeer();
    const available = (p: string) => p === PROVIDER || p === "nan";
    const config = mergeConfigs({ presetProfile: ["nan:balanced"] }, {});
    const order = effectiveProfileOrder(config, { providerAvailable: available });
    assert.deepEqual(new Set(order), new Set(["default", "nan.balanced", defaultEntry]), "the unnamed provider contributes its default entry");
    assert.equal(order.length, 3);
  } finally {
    clearProviderPresets();
  }
});

test("AC3: an unknown selection falls back to each preset's default entry (legacy behavior pinned)", () => {
  try {
    extension({} as never);
    const available = (p: string) => p === PROVIDER;
    const config = mergeConfigs({ presetProfile: ["qdiv0:not-a-profile"] }, {});
    assert.deepEqual(effectiveProfileOrder(config, { providerAvailable: available }), ["default", defaultEntry]);
  } finally {
    clearProviderPresets();
  }
});

test("profileName: the namespaced catalog id is selectable and the bare spelling folds onto it", () => {
  try {
    extension({} as never);
    assert.deepEqual(resolvePresetProfile({ tierRouting: false, profile: "qdiv0:unlimited" }), PROFILE_LADDERS["qdiv0:unlimited"]);
    assert.deepEqual(resolvePresetProfile({ tierRouting: false, profile: "unlimited" }), PROFILE_LADDERS["qdiv0:unlimited"]);
    assert.deepEqual(resolvePresetProfile({ tierRouting: false, profile: "not-a-profile" }), PROFILE_LADDERS[DEFAULT_PROFILE]);
  } finally {
    clearProviderPresets();
  }
});
