// src/config/decision-profiles.ts
// The decision-profile donation seam (unit 1109, S8; #1124 readiness, D4).
//
// The third donation kind beside `embedProfile` and `rerankProfile`:
// `config/presets` carries the embed and rerank donation profiles a companion
// registers; this module carries the decision-profile donation — the endpoint,
// model and auth-variable NAME a provider's decision model needs. It mirrors
// the registration/validate/refuse-loudly pattern of the other two: a profile
// that cannot run is refused at registration, and a refused profile never
// enters the registry.
//
// The seam is provider-neutral: the caller passes the provider id and the
// profile, and no vendor fact lives here (the profile's own data is the donor's
// — clef-2 stays in the companion package). The auth field is a NAME, never a
// value, the same rule the crate's decision vocabulary enforces.

/** The decision-endpoint profile shape: a base URL, a model id, and the NAME
 *  of the env var that carries the credential. No value, only a name. */
export interface DecisionProfile {
  readonly base_url: string;
  readonly model: string;
  readonly auth_env_var: string;
}

/** One registered decision profile: the provider it belongs to and its shape. */
export interface RegisteredDecisionProfile {
  readonly provider: string;
  readonly profile: DecisionProfile;
}

const AUTH_ENV_VAR_NAME = /^[A-Z][A-Z0-9_]*$/u;

// Process-global by contract (a host and its companion are separate embedded
// copies of this module): the shared global symbol gives both copies one Map.
const REGISTRY_KEY = Symbol.for("@gtrabanco/pi-core/config/decision-profiles/registry");
const decisionGlobal = globalThis as unknown as Record<symbol, Map<string, DecisionProfile> | undefined>;
const registry = (decisionGlobal[REGISTRY_KEY] ??= new Map<string, DecisionProfile>());

const requireNonEmptyString = (value: unknown, field: string): void => {
  if (typeof value !== "string" || value.length === 0) {
    throw new TypeError(`${field} must be a non-empty string (got ${JSON.stringify(value)})`);
  }
};

const requireUrl = (value: unknown, field: string): void => {
  requireNonEmptyString(value, field);
  try {
    const url = new URL(value as string);
    if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("protocol");
  } catch {
    throw new TypeError(`${field} must be an http(s) URL (got ${JSON.stringify(value)})`);
  }
};

/**
 * The decision profile's shape rule, spelled once and enforced at registration
 * — a companion with an unusable profile fails loudly at extension-load time
 * instead of staging a decision client that cannot run.
 */
function validateDecisionProfile(profile: DecisionProfile): void {
  if (typeof profile !== "object" || profile === null || Array.isArray(profile)) {
    throw new TypeError(`decisionProfile must be an object (got ${JSON.stringify(profile)})`);
  }
  requireUrl(profile.base_url, "decisionProfile.base_url");
  requireNonEmptyString(profile.model, "decisionProfile.model");
  if (typeof profile.auth_env_var !== "string" || !AUTH_ENV_VAR_NAME.test(profile.auth_env_var)) {
    throw new TypeError(
      `decisionProfile.auth_env_var must be an env-var NAME matching ${AUTH_ENV_VAR_NAME.source} (got ${JSON.stringify(profile.auth_env_var)})`,
    );
  }
}

/**
 * Register a provider's decision profile. A re-registration under the same
 * provider replaces the previous one; a profile whose shape cannot run is
 * refused with a TypeError naming the provider.
 */
export function registerDecisionProfile(entry: RegisteredDecisionProfile): void {
  const provider = entry?.provider;
  if (typeof provider !== "string" || provider.length === 0) {
    throw new TypeError("registerDecisionProfile: provider must be a non-empty string");
  }
  if (entry?.profile === undefined) {
    throw new TypeError("registerDecisionProfile: profile must be an object");
  }
  try {
    validateDecisionProfile(entry.profile);
  } catch (error) {
    throw new TypeError(
      `registerDecisionProfile: ${provider}'s decisionProfile is not a usable decision block — ${
        error instanceof Error ? error.message : String(error)
      }`,
    );
  }
  registry.set(provider, entry.profile);
}

/** Remove one provider's decision profile. */
export function unregisterDecisionProfile(provider: string): void {
  registry.delete(provider);
}

/** Remove every decision profile — test isolation. */
export function clearDecisionProfiles(): void {
  registry.clear();
}

/** The registered decision profiles, in registration order. */
export function getDecisionProfiles(): readonly RegisteredDecisionProfile[] {
  return [...registry.entries()].map(([provider, profile]) => ({ provider, profile }));
}

/** Look one provider's decision profile up by id. */
export function findDecisionProfile(provider: string): DecisionProfile | undefined {
  return registry.get(provider);
}
