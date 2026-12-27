// provider-presets.test.ts — the provider-preset contribution seam (issue #388).
//
// The main package is provider-neutral: vendor ladders arrive at runtime from
// installed companion packages through `registerProviderPreset`. With no preset
// registered, `recommendedModels: true` is a documented no-op (issue #388 AC2).

import { test } from "node:test";
import assert from "node:assert/strict";

import { mergeConfigs } from "@gtrabanco/pi-core/config/merge";
import { DEFAULT_CONFIG } from "@gtrabanco/pi-core/config/defaults";
import { effectiveProfileOrder, resolveProfileChain } from "@gtrabanco/pi-core/config/profiles";
import {
  registerProviderPreset,
  unregisterProviderPreset,
  clearProviderPresets,
  getProviderPresets,
  findProviderPreset,
  getRerankProfiles,
  presetChainName,
  resolvePresetEntry,
} from "@gtrabanco/pi-core/config/presets";

/** The fixture provider id the seam cases register under. */
const PROVIDER = "acme";

/** A two-command fixture ladder standing in for a companion's data. */
const FIXTURE_PROFILE = {
  default: { model: ["acme/big", "acme/small"], thinking: "inherit" },
  commands: {
    "review-change": { model: ["acme/strong", "acme/big"], thinking: "high" },
    "log-session": { model: ["acme/small"], thinking: "inherit" },
  },
};

function registerFixture() {
  registerProviderPreset({
    provider: "acme",
    resolveProfile: ({ config }: { config: Record<string, any> }) => {
      // The seam hands the merged config over so a companion can honor
      // generic routing switches (e.g. tierRouting) without the main package
      // knowing about them.
      return (config.tierRouting === false
        ? { ...FIXTURE_PROFILE, default: { model: ["acme/small"], thinking: "inherit" } }
        : FIXTURE_PROFILE) as never;
    },
  });
}

export function isolate() {
  return () => clearProviderPresets();
}

test("seam: no preset registered — effectiveProfileOrder is just the base", () => {
  assert.deepEqual(effectiveProfileOrder(DEFAULT_CONFIG, { providerAvailable: () => true }), ["default"]);
});

test("seam: no preset registered — resolveProfileChain is empty (documented no-op)", () => {
  assert.deepEqual(resolveProfileChain(DEFAULT_CONFIG, "review-change", { providerAvailable: () => true }), []);
  assert.deepEqual(resolveProfileChain(DEFAULT_CONFIG, "anything-else", { providerAvailable: () => true }), []);
});

test("seam: a registered preset appends its provider when available and recommendedModels is on", () => {
  registerFixture();
  try {
    const order = effectiveProfileOrder(DEFAULT_CONFIG, { providerAvailable: (p) => p === "acme" });
    assert.deepEqual(order, ["default", "acme"]);
  } finally {
    clearProviderPresets();
  }
});

test("seam: recommendedModels=false disables a registered preset", () => {
  registerFixture();
  try {
    const config = { ...DEFAULT_CONFIG, recommendedModels: false };
    assert.deepEqual(effectiveProfileOrder(config, { providerAvailable: () => true }), ["default"]);
  } finally {
    clearProviderPresets();
  }
});

test("seam: provider down — the registered preset is not appended", () => {
  registerFixture();
  try {
    assert.deepEqual(effectiveProfileOrder(DEFAULT_CONFIG, { providerAvailable: () => false }), ["default"]);
  } finally {
    clearProviderPresets();
  }
});

test("seam: user profileOrder keeps its position — no duplicate", () => {
  registerFixture();
  try {
    const config = mergeConfigs({}, { profileOrder: ["work", "default", "acme"], profiles: {} });
    const order = effectiveProfileOrder(config, { providerAvailable: () => true });
    assert.deepEqual(order, ["work", "default", "acme"]);
  } finally {
    clearProviderPresets();
  }
});

test("seam: resolveProfileChain resolves the registered preset's ladder as built-in", () => {
  registerFixture();
  try {
    const candidates = resolveProfileChain(DEFAULT_CONFIG, "log-session", { providerAvailable: () => true });
    assert.equal(candidates.length, 1);
    assert.equal(candidates[0].profile, "acme");
    assert.equal(candidates[0].builtIn, true);
    assert.deepEqual(candidates[0].route.model, ["acme/small"]);
    assert.equal(candidates[0].declared.model, true);
    assert.equal(candidates[0].declared.thinking, true);
  } finally {
    clearProviderPresets();
  }
});

test("seam: unknown commands fall through to the preset's default route", () => {
  registerFixture();
  try {
    const candidates = resolveProfileChain(DEFAULT_CONFIG, "not-a-command", { providerAvailable: () => true });
    assert.equal(candidates[0].profile, "acme");
    assert.deepEqual(candidates[0].route.model, ["acme/big", "acme/small"]);
  } finally {
    clearProviderPresets();
  }
});

test("seam: a user override wins over the registered preset", () => {
  registerFixture();
  try {
    const config = mergeConfigs({}, { commands: { "log-session": { model: "x/1", thinking: "low" } }, profiles: {} });
    const candidates = resolveProfileChain(config, "log-session", { providerAvailable: () => true });
    assert.equal(candidates[0].profile, "default");
    assert.deepEqual(candidates[0].route, { model: "x/1", thinking: "low" });
    assert.equal(candidates[1].profile, "acme");
  } finally {
    clearProviderPresets();
  }
});

test("seam: an explicit inherit declaration stops the preset fallback", () => {
  registerFixture();
  try {
    const config = mergeConfigs({}, { commands: { "log-session": { model: "inherit" } }, profiles: {} });
    const candidates = resolveProfileChain(config, "log-session", { providerAvailable: () => true });
    assert.equal(candidates[0].profile, "default");
    assert.equal(candidates[0].route.model, "inherit");
    assert.equal(candidates[1].profile, "acme");
  } finally {
    clearProviderPresets();
  }
});

test("seam: per-key independence — default declares thinking only, preset declares model", () => {
  registerFixture();
  try {
    const config = mergeConfigs({}, { commands: { "log-session": { thinking: "max" } }, profiles: {} });
    const candidates = resolveProfileChain(config, "log-session", { providerAvailable: () => true });
    assert.equal(candidates[0].profile, "default");
    assert.equal(candidates[0].declared.model, false);
    assert.equal(candidates[0].declared.thinking, true);
    assert.equal(candidates[1].profile, "acme");
    assert.equal(candidates[1].declared.model, true);
  } finally {
    clearProviderPresets();
  }
});

test("seam: a user-defined profile with the preset's name is not built-in", () => {
  registerFixture();
  try {
    const config = mergeConfigs({}, { profiles: { acme: { default: { model: "u/1", thinking: "low" } } }, profileOrder: ["acme", "default"] });
    const candidates = resolveProfileChain(config, "log-session", { providerAvailable: () => true });
    assert.equal(candidates[0].profile, "acme");
    assert.equal(candidates[0].builtIn, false);
    assert.deepEqual(candidates[0].route.model, "u/1");
  } finally {
    clearProviderPresets();
  }
});

test("seam: the merged config is handed to the preset's resolver", () => {
  let seen: Record<string, any> | undefined;
  registerProviderPreset({
    provider: "acme",
    resolveProfile: (input: { config: Record<string, any> }) => {
      seen = input.config;
      return FIXTURE_PROFILE as never;
    },
  });
  try {
    const config = mergeConfigs({}, { tierRouting: false, profiles: {} });
    resolveProfileChain(config, "log-session", { providerAvailable: () => true });
    assert.equal(seen!.tierRouting, false);
    assert.equal(seen!.recommendedModels, true);
  } finally {
    clearProviderPresets();
  }
});

test("seam: registry read/clear helpers", () => {
  assert.deepEqual(getProviderPresets(), []);
  assert.equal(findProviderPreset("acme"), undefined);
  registerFixture();
  assert.equal(findProviderPreset("acme")?.provider, "acme");
  unregisterProviderPreset("acme");
  assert.deepEqual(getProviderPresets(), []);
});

// --- the rerankProfile slot (issue #941 S3, AC-S3's named checks; originally
// --- flighted in its own suite file, relocated here so this file — the one
// --- AC-S3's check command names — carries the seam's shape tests).
// --- The donor is #911's crate-side query-funnel seam. The seam carries the
// --- profile as data, exactly as it carries the embed profile (#541): the
// --- main package never learns a provider name, and the profile is refused
// --- at registration when its shape is not one a consumer can act on. The
// --- fixture provider is deliberately fake (S5 of #541 keeps the package
// --- provider-neutral).

/** A rerank profile standing in for a companion's data. */
const RERANK_FIXTURE = {
  model: "acme-rerank-1",
  path: "/rerank",
  top_n: 20,
  pool: 100,
  pacing: { requestsPerMinute: 1000 },
};

/** A minimal preset carrying one rerank profile (and nothing else new). */
const presetWithRerank = (rerankProfile?: unknown) => ({
  provider: PROVIDER,
  rerankProfile,
  resolveProfile: () => ({ default: { model: ["acme/big"], thinking: "inherit" }, commands: {} }),
}) as never;

/** Register one preset and assert the expected TypeError message fragment. */
function assertRerankRefused(rerankProfile: unknown, fragment: string) {
  clearProviderPresets();
  assert.throws(
    () => registerProviderPreset(presetWithRerank(rerankProfile)),
    (error) => {
      const failure = error as TypeError;
      assert.ok(error instanceof TypeError, `expected a TypeError, got ${(error as { constructor?: { name?: string } })?.constructor?.name}`);
      assert.match(failure.message, /registerProviderPreset/);
      assert.match(failure.message, new RegExp(PROVIDER), "the refusal names the provider");
      assert.match(failure.message, new RegExp(fragment), `the refusal names the offending value — got: ${failure.message}`);
      return true;
    },
  );
  assert.equal(findProviderPreset(PROVIDER), undefined, "a refused preset never enters the registry");
}

test("rerank: a preset carrying no rerank profile contributes nothing (additive slot)", () => {
  clearProviderPresets();
  try {
    registerProviderPreset(presetWithRerank(undefined));
    assert.deepEqual(getRerankProfiles(), [], "the reader is empty, never a phantom entry");
    assert.equal(findProviderPreset(PROVIDER)?.rerankProfile, undefined);
  } finally {
    clearProviderPresets();
  }
});

test("rerank: the seam exposes the registered profile through getRerankProfiles", () => {
  clearProviderPresets();
  try {
    registerProviderPreset(presetWithRerank(RERANK_FIXTURE));
    const profiles = getRerankProfiles();
    assert.equal(profiles.length, 1);
    assert.equal(profiles[0].provider, PROVIDER);
    assert.deepEqual(profiles[0].profile, RERANK_FIXTURE);
  } finally {
    clearProviderPresets();
  }
});

test("rerank: registration refuses a non-object profile", () => {
  assertRerankRefused("acme-rerank-1", "must be an object");
});

test("rerank: registration refuses a missing or empty model", () => {
  assertRerankRefused({ ...RERANK_FIXTURE, model: "" }, "model must be a non-empty string");
  const { model: _omitted, ...withoutModel } = RERANK_FIXTURE;
  assertRerankRefused(withoutModel, "model must be a non-empty string");
});

test("rerank: registration refuses a missing or empty path", () => {
  assertRerankRefused({ ...RERANK_FIXTURE, path: "" }, "path must be a non-empty string");
  const { path: _omitted, ...withoutPath } = RERANK_FIXTURE;
  assertRerankRefused(withoutPath, "path must be a non-empty string");
});

test("rerank: registration refuses a top_n that is not a positive integer", () => {
  assertRerankRefused({ ...RERANK_FIXTURE, top_n: 0 }, "top_n must be a positive integer");
  assertRerankRefused({ ...RERANK_FIXTURE, top_n: 1.5 }, "top_n must be a positive integer");
  assertRerankRefused({ ...RERANK_FIXTURE, top_n: "20" }, "top_n must be a positive integer");
});

test("rerank: registration refuses a top_n above the pool it ranks", () => {
  assertRerankRefused({ ...RERANK_FIXTURE, top_n: 101, pool: 100 }, "top_n \\(101\\) must not exceed the pool it ranks \\(100\\)");
});

test("rerank: registration refuses a pool that is not a positive integer", () => {
  assertRerankRefused({ ...RERANK_FIXTURE, pool: 0 }, "pool must be a positive integer");
  assertRerankRefused({ ...RERANK_FIXTURE, pool: 2.5 }, "pool must be a positive integer");
});

test("rerank: registration refuses a pacing block without a positive request cap", () => {
  assertRerankRefused({ ...RERANK_FIXTURE, pacing: {} }, "pacing.requestsPerMinute must be a positive integer");
  assertRerankRefused({ ...RERANK_FIXTURE, pacing: { requestsPerMinute: 0 } }, "pacing.requestsPerMinute must be a positive integer");
  const { pacing: _omitted, ...withoutPacing } = RERANK_FIXTURE;
  assertRerankRefused(withoutPacing, "pacing must be an object");
});

test("rerank: the slot is independent of the embed profile (both ride one registration)", () => {
  clearProviderPresets();
  try {
    registerProviderPreset({
      ...(presetWithRerank(RERANK_FIXTURE) as Record<string, unknown>),
      embedProfile: {
        baseUrl: "https://acme.example/v1",
        model: "acme-embed-1",
        envVar: "ACME_API_KEY",
      },
    } as never);
    const preset = findProviderPreset(PROVIDER);
    assert.deepEqual(preset?.rerankProfile, RERANK_FIXTURE, "the rerank slot survives beside the embed profile");
    assert.equal(preset?.embedProfile?.model, "acme-embed-1");
  } finally {
    clearProviderPresets();
  }
});

// Host packages embed the core at build time (bun build), so two hosts in one
// Pi process load two module copies of this file. The registry is documented
// process-global; it must survive that duplication through the shared global
// symbol, or a companion's donated preset never reaches the host's console.
test("seam: the provider registry is process-global and shared across module copies", async () => {
  clearProviderPresets();
  try {
    registerProviderPreset({ provider: "acme-copy", resolveProfile: () => FIXTURE_PROFILE as never });
    const copy = (await import("../src/config/presets.ts?copy=2")) as typeof import("../src/config/presets.ts");
    assert.ok(copy.findProviderPreset("acme-copy"), "a second module copy reads the same process-global registry");
    copy.clearProviderPresets();
    assert.equal(findProviderPreset("acme-copy"), undefined, "clearing through one copy clears the shared registry");
  } finally {
    clearProviderPresets();
  }
});

// --- the provider-namespaced selection spelling (issue #1124 S2, S3) --------
// A companion's profile name may carry its namespace prefix — the provider id
// followed by a colon (`nan:balanced`, `qdiv0:unlimited`) — while the chain
// entry it produces stays the ONE dot spelling `provider.profile`. The seam
// strips the prefix when the selection entry arrives already namespaced, so
// the chain name is never double-prefixed (`nan.nan:balanced`).

test("namespace: presetChainName strips a provider prefix instead of double-prefixing", () => {
  const preset = { provider: "acme", profiles: ["balanced"] } as never;
  assert.equal(presetChainName(preset, "acme:balanced"), "acme.balanced");
  assert.equal(presetChainName(preset, "balanced"), "acme.balanced");
});

test("namespace: resolvePresetEntry resolves a provider-prefixed profile name to its preset", () => {
  registerProviderPreset({
    provider: "acme",
    profiles: ["balanced"],
    defaultProfile: "balanced",
    resolveProfile: () => FIXTURE_PROFILE as never,
  });
  try {
    const namespaced = resolvePresetEntry("acme:balanced");
    assert.ok(namespaced, "the namespaced name resolves");
    assert.equal(namespaced?.preset.provider, "acme");
    assert.equal(namespaced?.profile, "balanced");
    assert.deepEqual(resolvePresetEntry("acme.balanced"), namespaced, "the dot and colon spellings resolve identically");
  } finally {
    clearProviderPresets();
  }
});

test("namespace: a namespaced selection builds the single-dot chain entry, never the doubled spelling", () => {
  registerProviderPreset({
    provider: "acme",
    profiles: ["balanced", "acme:balanced", "frugal"],
    defaultProfile: "frugal",
    resolveProfile: () => FIXTURE_PROFILE as never,
  });
  try {
    // The catalog carries the namespaced spelling a companion ships; the entry
    // the chain receives is the one-dot chain name `provider.profile`.
    const config = mergeConfigs({}, { presetProfile: ["acme:balanced"], profiles: {} });
    const order = effectiveProfileOrder(config, { providerAvailable: () => true });
    assert.deepEqual(order, ["default", "acme.balanced"]);
    assert.ok(!order.includes("acme.acme:balanced"), "the chain name is not double-prefixed");
  } finally {
    clearProviderPresets();
  }
});

test("namespace: a shipped catalog of namespaced ids resolves its one-dot chain entry to the provider's ladder", () => {
  registerProviderPreset({
    provider: "acme",
    profiles: ["acme:balanced", "acme:frugal"],
    defaultProfile: "acme:frugal",
    resolveProfile: (input: { profile?: string }) => ({
      default: { model: ["acme/big"], thinking: "inherit" },
      commands: { "audit-pr": { model: [input.profile === "balanced" ? "acme/big" : "acme/small"], thinking: "high" } },
    }) as never,
  });
  try {
    const entry = resolvePresetEntry("acme.balanced");
    assert.ok(entry, "the chain entry the seam builds resolves back to its preset");
    assert.equal(entry?.preset.provider, "acme");
    assert.equal(entry?.profile, "balanced", "the resolver receives the prefixless catalog member, never the namespaced id");
    const config = mergeConfigs({ presetProfile: ["acme:balanced"] }, {});
    const order = effectiveProfileOrder(config, { providerAvailable: () => true });
    assert.deepEqual(order, ["default", "acme.balanced"]);
    const candidates = resolveProfileChain(config, "audit-pr", { providerAvailable: () => true });
    assert.equal(candidates[0]?.profile, "acme.balanced");
    assert.deepEqual(candidates[0]?.route.model, ["acme/big"], "the namespaced selection reaches its own ladder through the seam");
  } finally {
    clearProviderPresets();
  }
});

test("namespace: an unknown selection falls back to the preset's default entry (pin of the documented legacy behavior)", () => {
  registerProviderPreset({
    provider: "acme",
    profiles: ["balanced", "frugal"],
    defaultProfile: "frugal",
    resolveProfile: () => FIXTURE_PROFILE as never,
  });
  try {
    const config = mergeConfigs({}, { presetProfile: ["acme:does-not-exist"], profiles: {} });
    const order = effectiveProfileOrder(config, { providerAvailable: () => true });
    assert.deepEqual(order, ["default", "acme.frugal"], "a typo must not silently drop the provider from the chain");
  } finally {
    clearProviderPresets();
  }
});
