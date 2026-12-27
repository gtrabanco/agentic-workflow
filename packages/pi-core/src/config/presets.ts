// src/config/presets.ts
// The provider-preset contribution seam (issue #388).
//
// The package ships provider-neutral: a vendor's model ladder lives in an
// optional companion package, which registers a preset here at extension-load
// time. This module knows the
// *shape* of a preset — provider id + a resolver that turns the merged config
// into a ladder — and never a provider name. With nothing registered,
// `recommendedModels: true` is a documented no-op.
//
// The registry is deliberately process-global and synchronous: profile
// resolution runs inside a routed dispatch and cannot await discovery, and
// companion extensions load before any command dispatch (Pi loads every
// installed package's extension at startup).

import type { EffectiveConfig, RecommendedProfile } from "./types.js";
import type { ProviderConfig } from "@gtrabanco/agentic-workflow/doc/config";
import { validateProviderConfig } from "@gtrabanco/agentic-workflow/doc/config";

/** The provider's `provider` block shape — re-exported so a companion package
 *  can type its own embed profile against the crate's schema without depending
 *  on the crate itself (issue #541). */
export type { ProviderConfig } from "@gtrabanco/agentic-workflow/doc/config";

/**
 * Issue #941 S3: a provider's **rerank profile** — the data a query-funnel
 * reranker needs to address the provider's rerank model and to stay inside the
 * limits that provider states. It is shape only: this package never learns a
 * provider name, and the consumer (#911's crate-side seam) owns the wiring.
 *
 * - `model`  — the catalog slug the request addresses (e.g. `rerank`).
 * - `path`   — the request path, relative to the provider's base URL.
 * - `top_n`  — how many rows one query asks back; never more than `pool`.
 * - `pool`   — how many candidate documents the funnel may hand one query.
 * - `pacing.requestsPerMinute` — the provider's per-key rerank request cap.
 */
export interface RerankProfile {
  model: string;
  path: string;
  top_n: number;
  pool: number;
  pacing: { requestsPerMinute: number };
}

/** A positive integer, or the name of the field that is not one. */
function requirePositiveInteger(value: unknown, field: string): void {
  if (typeof value !== "number" || !Number.isInteger(value) || value <= 0) {
    throw new TypeError(`${field} must be a positive integer (got ${JSON.stringify(value)})`);
  }
}

/** A non-empty string, or the name of the field that is not one. */
function requireNonEmptyString(value: unknown, field: string): void {
  if (typeof value !== "string" || value.length === 0) {
    throw new TypeError(`${field} must be a non-empty string (got ${JSON.stringify(value)})`);
  }
}

/**
 * The rerank profile's shape rule. It is this package's own (there is no crate
 * schema for a rerank block yet — #911's seam owns the runtime), so it is spelled
 * out once here and enforced at registration: a companion with an unusable
 * profile fails loudly at extension-load time instead of staging a reranker that
 * cannot run.
 */
function validateRerankProfile(profile: RerankProfile): void {
  if (typeof profile !== "object" || profile === null || Array.isArray(profile)) {
    throw new TypeError(`rerankProfile must be an object (got ${JSON.stringify(profile)})`);
  }
  requireNonEmptyString(profile.model, "rerankProfile.model");
  requireNonEmptyString(profile.path, "rerankProfile.path");
  requirePositiveInteger(profile.top_n, "rerankProfile.top_n");
  requirePositiveInteger(profile.pool, "rerankProfile.pool");
  const pacing: unknown = profile.pacing;
  if (pacing === null || pacing === undefined) {
    throw new TypeError(`rerankProfile.pacing must be an object (got ${JSON.stringify(pacing)})`);
  }
  if (typeof pacing !== "object" || Array.isArray(pacing)) {
    throw new TypeError(`rerankProfile.pacing must be an object (got ${JSON.stringify(pacing)})`);
  }
  requirePositiveInteger((pacing as { requestsPerMinute?: unknown }).requestsPerMinute, "rerankProfile.pacing.requestsPerMinute");
  if (profile.top_n > profile.pool) {
    throw new TypeError(`rerankProfile.top_n (${profile.top_n}) must not exceed the pool it ranks (${profile.pool})`);
  }
}

/** What a preset's resolver receives: the merged, validated config, plus —
 *  amendment 2 — the named profile the chain asked for. `profile` is present
 *  only when a catalog profile is addressed (a `<provider>.<profile>` chain
 *  name, or the preset's own default); absent means the preset's whole-catalog
 *  default. */
export interface PresetResolutionInput {
  config: EffectiveConfig;
  /** The profile name the chain selected — a catalog member, never the
   *  compound chain name. */
  profile?: string;
}

/**
 * One provider preset. `resolveProfile` is called per resolution and must be
 * pure — the same config must derive the same ladder — so a companion can
 * honor generic switches (e.g. `tierRouting`) without this package knowing
 * their meaning.
 */
export interface ProviderPreset {
  /** The provider id the preset routes to (`provider/modelId` prefix) and the
   *  profile name it contributes to the chain. */
  provider: string;
  /** Amendment 2: the named profiles the preset contributes, in the order the
   *  provider documents them. Defined → the chain names each entry
   *  `provider.profile`; undefined → the single legacy profile carried under
   *  the bare provider name. */
  profiles?: readonly string[];
  /** Which catalog profile the bare provider name (and an empty or fully
   *  unknown `presetProfile` selection) resolves to. Required whenever
   *  `profiles` is set. */
  defaultProfile?: string;
  /**
   * Issue #541: the provider's **doc-index embedding profile** — the literal
   * `.agentic-workflow/index.json` `provider` block this preset wants a project
   * to use (endpoint, model, key variable, chunk limit, pacing). It is config
   * data, never behaviour: this package carries it to the surface that writes it
   * and the runner crate validates it against its own schema, so the crate stays
   * provider-neutral and no vendor name enters this package.
   *
   * A profile the crate would refuse is refused **here**, at registration, so a
   * broken companion fails loudly instead of staging an unusable config later.
   */
  embedProfile?: ProviderConfig;
  /**
   * Issue #941 S3: the provider's **rerank profile** — the model, path and
   * limits a query-funnel reranker addresses. Additive and optional: a preset
   * without it keeps exactly the pre-#941 behaviour, so no existing companion
   * is affected. The donor issue #911's crate-side seam consumes.
   *
   * A profile whose shape cannot run is refused **here**, at registration, the
   * same way a bad `embedProfile` is.
   */
  rerankProfile?: RerankProfile;
  resolveProfile(input: PresetResolutionInput): RecommendedProfile;
}

// Host packages embed the core at build time, so one Pi process can load two
// copies of this module. The registry is process-global by contract; the shared
// global symbol is what makes two copies read the same Map.
const REGISTRY_KEY = Symbol.for("@gtrabanco/pi-core/config/presets/registry");
const presetsGlobal = globalThis as unknown as Record<symbol, Map<string, ProviderPreset> | undefined>;
const registry = (presetsGlobal[REGISTRY_KEY] ??= new Map<string, ProviderPreset>());

/** Register a preset; a re-registration under the same provider replaces it. */
export function registerProviderPreset(preset: ProviderPreset): void {
  if (!preset || typeof preset.provider !== "string" || preset.provider.length === 0) {
    throw new TypeError("registerProviderPreset: preset.provider must be a non-empty string");
  }
  if (typeof preset.resolveProfile !== "function") {
    throw new TypeError("registerProviderPreset: preset.resolveProfile must be a function");
  }
  if (preset.embedProfile !== undefined) {
    // Issue #541: the shape is the crate's, so its validator is the judge — a
    // second set of checks here would drift from the one that loads the file.
    try {
      validateProviderConfig(preset.embedProfile);
    } catch (error) {
      throw new TypeError(
        `registerProviderPreset: ${preset.provider}'s embedProfile is not a valid index provider block — ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
  if (preset.rerankProfile !== undefined) {
    try {
      validateRerankProfile(preset.rerankProfile);
    } catch (error) {
      throw new TypeError(
        `registerProviderPreset: ${preset.provider}'s rerankProfile is not a usable rerank block — ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
  registry.set(preset.provider, preset);
}

/** Remove one preset by provider id. */
export function unregisterProviderPreset(provider: string): void {
  registry.delete(provider);
}

/** Remove every preset — test isolation. */
export function clearProviderPresets(): void {
  registry.clear();
}

/** The registered presets, in registration order. */
export function getProviderPresets(): readonly ProviderPreset[] {
  return [...registry.values()];
}

/** Look one preset up by provider id. */
export function findProviderPreset(provider: string): ProviderPreset | undefined {
  return registry.get(provider);
}

/**
 * The doc-index embedding profiles the registered presets carry, in registration
 * order (issue #541). The materialization surface reads this; a preset without a
 * profile contributes nothing here, so every existing companion is unaffected.
 */
export function getEmbedProfiles(): readonly { provider: string; profile: ProviderConfig }[] {
  return [...registry.values()]
    .filter((preset): preset is ProviderPreset & { embedProfile: ProviderConfig } => preset.embedProfile !== undefined)
    .map((preset) => ({ provider: preset.provider, profile: preset.embedProfile }));
}

/**
 * The rerank profiles the registered presets carry, in registration order (issue
 * #941 S3) — the donor reader #911's crate-side query-funnel seam consumes. A
 * preset without a profile contributes nothing, so every existing companion is
 * unaffected.
 */
export function getRerankProfiles(): readonly { provider: string; profile: RerankProfile }[] {
  return [...registry.values()]
    .filter((preset): preset is ProviderPreset & { rerankProfile: RerankProfile } => preset.rerankProfile !== undefined)
    .map((preset) => ({ provider: preset.provider, profile: preset.rerankProfile }));
}

/**
 * Issue #1124 S3: a companion profile name carries its provider namespace as a
 * colon prefix — `provider:profile`, the spelling both companions ship — so
 * both install together without profile-name collisions. The chain entry the
 * seam builds stays the ONE dot spelling `provider.profile`; this strips a
 * prefix the entry already carries, so a namespaced selection never
 * double-prefixes (`provider.provider:profile`). A bare prefixless name passes
 * through untouched.
 */
function stripProviderPrefix(preset: ProviderPreset, profileName: string): string {
  const prefix = `${preset.provider}:`;
  return profileName.startsWith(prefix) ? profileName.slice(prefix.length) : profileName;
}

/** The chain name one preset profile travels under: bare provider for the
 *  legacy single-profile shape, `provider.profile` for a catalog member — the
 *  profile name stripped of its provider namespace prefix when it carries
 *  one (issue #1124 S3). */
export function presetChainName(preset: ProviderPreset, profileName: string | undefined): string {
  return profileName === undefined ? preset.provider : `${preset.provider}.${stripProviderPrefix(preset, profileName)}`;
}

/**
 * Issue #1124 S3: whether one preset's catalog carries a profile segment. A
 * catalog member is declared either bare (`balanced`) or under the provider
 * namespace (`acme:balanced`) — the spelling the shipped companions carry — so
 * both spellings match, and the catalog member's bare segment is what the
 * preset's resolver receives and what the one-dot chain entry builds from.
 */
function catalogCarries(preset: ProviderPreset, profile: string): boolean {
  return preset.profiles?.some((member) => member === profile || member === `${preset.provider}:${profile}`) ?? false;
}

/** One catalog member with the provider namespace stripped: `acme:balanced` →
 *  `balanced`, the segment the resolver's `profile` input carries. */
function bareCatalogMember(preset: ProviderPreset, member: string): string {
  return stripProviderPrefix(preset, member);
}

/** Which preset (and which of its catalog profiles) one chain name addresses.
 *  An exact provider hit wins (legacy bare name, resolved to the preset's
 *  default profile when it carries a catalog); otherwise a first-dot split —
 *  or a provider-namespaced `provider:profile` selection (issue #1124 S3) —
 *  must hit a registered provider whose catalog contains the profile. */
export function resolvePresetEntry(name: string): { preset: ProviderPreset; profile: string | undefined } | undefined {
  const exact = findProviderPreset(name);
  if (exact) {
    return {
      preset: exact,
      profile: exact.profiles ? bareCatalogMember(exact, exact.defaultProfile ?? exact.profiles[0]) : undefined,
    };
  }
  const dot = name.indexOf(".");
  if (dot > 0 && dot < name.length - 1) {
    const preset = findProviderPreset(name.slice(0, dot));
    const profile = name.slice(dot + 1);
    if (preset && catalogCarries(preset, profile)) return { preset, profile };
  }
  const colon = name.indexOf(":");
  if (colon > 0 && colon < name.length - 1) {
    const preset = findProviderPreset(name.slice(0, colon));
    const profile = name.slice(colon + 1);
    if (preset && catalogCarries(preset, profile)) return { preset, profile };
  }
  return undefined;
}
