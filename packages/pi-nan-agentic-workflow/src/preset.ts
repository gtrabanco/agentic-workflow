// src/preset.ts
// The NaN preset's data and its derivation (issue #388, amendments 1 + 2; the
// December fleet and one-pool tariff re-cut by fix #873; the provider-1.10.0
// fleet re-cut by issue #905's correction batch 2).
//
// Everything vendor-specific lives here as data: the provider id, the billing
// class per model, the four approved cost-posture profiles and each one's
// per-command ladder. Nothing derives a hand-ordered surprise: routing picks
// the selected profile's ladder verbatim, and tier routing (on by default)
// demotes only the mechanical one-way passes to the zero-credit chain.
//
// Fleet basis (provider catalog + portal rates table, December 2026): the
// provider bills ONE shared credit pool. A model either carries no counter at
// all (`free` — costs no credits, ever) or draws from that pool (`paid`). There
// is no per-model allowance any more, so a drained pool fails every credit
// model together. Reset the whole surface with one edit here when the provider
// changes either side.
//
// Default posture (owner decision, 2026-11-10): no `presetProfile` selection
// resolves `economy` — the opinionated-but-flexible default. The configuration
// is flexible (any profile name, an ordered fallback list, per-skill
// overrides, user-defined profiles shadowing preset entries); without any of
// it, the shipped ladder is what runs.

import type { ModelChain, RecommendedProfile, RouteFile } from "@gtrabanco/pi-agentic-workflow/dist/config/types.js";

export const PROVIDER = "nan";

/** A preset model reference: `provider/modelId`, the exact shape the router stores. */
const ref = (id: string) => `${PROVIDER}/${id}` as `${typeof PROVIDER}/${string}`;

/**
 * The named cost postures the preset contributes (amendment 2, owner-approved
 * 2026-11-10). Route selection: `presetProfile: "economy"`, or an ordered
 * array (`["quality", "economy"]` — the chain demotes to the next entry when a
 * route fails, e.g. as credits run out).
 */
export const PROFILES = ["quality", "balanced", "economy", "no-credits-continue-working"] as const;
export type ProfileName = (typeof PROFILES)[number];

/** Absent selection → `economy`: the recommended posture for most tasks. */
export const DEFAULT_PROFILE: ProfileName = "economy";

/**
 * Billing class per model (source: the provider's portal rates table and its
 * catalog, December 2026).
 *  - `free`  — no counter at all: costs no credits, ever (bounded by the
 *              model's concurrency and tpm limits).
 *  - `paid`  — draws from the one shared credit pool at the model's per-token
 *              rate. There is no per-model allowance, so every `paid` model
 *              fails together when the pool empties.
 * Re-trigger condition: the provider announces a tariff or plan change →
 * edit here; every ladder derives or is re-cut from these facts.
 */
export type BillingTier = "free" | "paid";

export const NAN_MODELS: Readonly<Record<string, BillingTier>> = {
  // No counter — the unlimited set, in the order the zero-credit chain reads.
  "qwen4-35b-a3b": "free",
  "qwen3.6": "free",
  "gemma4": "free",
  // One shared credit pool — the 15 models the portal prices.
  "deepseek-v4-flash": "paid",
  "glm5.3-flash": "paid",
  "qwen3.8-flash": "paid",
  "mimo-v2.6-flash": "paid",
  "glm5.3": "paid",
  "glm5.4": "paid",
  "kimi-k3.1-pro": "paid",
  "qwen3.8-max": "paid",
  "qwen4-max": "paid",
  "deepseek-v4-pro": "paid",
  "hy4": "paid",
  "hy4-flash": "paid",
  // The December-12 re-cut (issue #905 correction batch 2): the three Anthropic
  // entries carry the executor harness and stay members without a rung — their
  // `opt-in` cache bills the input rate on the executor path (no cache key), so
  // what rung each earns is issue #942's ladder decision, not this capture's.
  "claude-haiku-5-5": "paid",
  "claude-sonnet-5-5": "paid",
  "claude-opus-5-5": "paid",
};

const ladder = (models: string[], thinking: RouteFile["thinking"] = "inherit"): RouteFile => ({
  model: models.map(ref),
  thinking,
});

const commandRow = (models: string[], thinking: RouteFile["thinking"]): RouteFile => ladder(models, thinking);

/**
 * The four published ladders, re-cut 2026-12-10 against the December fleet, the
 * one-pool tariff, the measured cache-hit traffic and the role-fit principle.
 * Per-task-class rungs:
 *
 *  - merge gates       — `audit-pr`, `product-audit` (thinking high)
 *  - product definition — `unit-lane` (thinking high)
 *  - planning / triage  — `review-change` (thinking high), `triage-issue`,
 *                        `init-workspace`, `advance`
 *  - execution          — `execute-phase`, `fold-findings`,
 *                        `discover-repository-state`, `resolve-repository-state`
 *  - mechanical         — `audit-docs`, `log-session`, `workflow-status`
 *
 * Economy's execution rows lead with the measured implementer and its planning
 * rows with the owner's planner; `no-credits-continue-working` is the pure
 * no-counter chain on every row, because a credit rung 402s with the pool.
 * `hy4-flash` enters as an availability rung at a tariff identical to
 * `deepseek-v4-flash`, never as a price claim. A larger model with no published
 * independent score stays a fleet member without a rung.
 */
export const PROFILE_LADDERS: Readonly<Record<ProfileName, RecommendedProfile>> = {
  quality: {
    default: ladder(["kimi-k3.1-pro", "glm5.3", "deepseek-v4-flash"]),
    commands: {
      "audit-pr": commandRow(["glm5.3", "kimi-k3.1-pro", "deepseek-v4-flash"], "high"),
      "product-audit": commandRow(["glm5.3", "kimi-k3.1-pro", "deepseek-v4-flash"], "high"),
      "unit-lane": commandRow(["glm5.3", "kimi-k3.1-pro", "mimo-v2.6-flash"], "high"),
      "review-change": commandRow(["glm5.3-flash", "glm5.3", "deepseek-v4-flash"], "high"),
      "triage-issue": ladder(["glm5.3-flash", "glm5.3", "deepseek-v4-flash"]),
      "init-workspace": ladder(["glm5.3-flash", "glm5.3", "deepseek-v4-flash"]),
      advance: ladder(["glm5.3-flash", "glm5.3", "deepseek-v4-flash"]),
      "execute-phase": ladder(["kimi-k3.1-pro", "glm5.3", "deepseek-v4-flash"]),
      "fold-findings": ladder(["kimi-k3.1-pro", "glm5.3", "deepseek-v4-flash"]),
      "discover-repository-state": ladder(["kimi-k3.1-pro", "glm5.3", "deepseek-v4-flash"]),
      "resolve-repository-state": ladder(["kimi-k3.1-pro", "glm5.3", "deepseek-v4-flash"]),
      "audit-docs": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"]),
      "log-session": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"]),
      "workflow-status": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"]),
    },
  },
  balanced: {
    default: ladder(["deepseek-v4-flash", "glm5.3-flash", "mimo-v2.6-flash"]),
    commands: {
      "audit-pr": commandRow(["glm5.3-flash", "mimo-v2.6-flash", "deepseek-v4-pro"], "high"),
      "product-audit": commandRow(["glm5.3-flash", "mimo-v2.6-flash", "deepseek-v4-pro"], "high"),
      "unit-lane": commandRow(["mimo-v2.6-flash", "glm5.3-flash", "deepseek-v4-pro"], "high"),
      "review-change": commandRow(["glm5.3-flash", "deepseek-v4-flash", "deepseek-v4-pro"], "high"),
      "triage-issue": ladder(["glm5.3-flash", "deepseek-v4-flash", "deepseek-v4-pro"]),
      "init-workspace": ladder(["glm5.3-flash", "deepseek-v4-flash", "deepseek-v4-pro"]),
      advance: ladder(["glm5.3-flash", "deepseek-v4-flash", "deepseek-v4-pro"]),
      "execute-phase": ladder(["deepseek-v4-flash", "hy4-flash", "glm5.3-flash", "mimo-v2.6-flash"]),
      "fold-findings": ladder(["deepseek-v4-flash", "hy4-flash", "glm5.3-flash", "mimo-v2.6-flash"]),
      "discover-repository-state": ladder(["deepseek-v4-flash", "hy4-flash", "glm5.3-flash", "mimo-v2.6-flash"]),
      "resolve-repository-state": ladder(["deepseek-v4-flash", "hy4-flash", "glm5.3-flash", "mimo-v2.6-flash"]),
      "audit-docs": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"]),
      "log-session": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"]),
      "workflow-status": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"]),
    },
  },
  economy: {
    default: ladder(["deepseek-v4-flash", "glm5.3-flash", "mimo-v2.6-flash", "qwen4-35b-a3b"]),
    commands: {
      "audit-pr": commandRow(["mimo-v2.6-flash", "glm5.3-flash", "deepseek-v4-flash"], "high"),
      "product-audit": commandRow(["mimo-v2.6-flash", "glm5.3-flash", "deepseek-v4-flash"], "high"),
      "unit-lane": commandRow(["mimo-v2.6-flash", "glm5.3-flash"], "high"),
      "review-change": commandRow(["glm5.3-flash", "deepseek-v4-flash", "mimo-v2.6-flash", "qwen4-35b-a3b"], "high"),
      "triage-issue": ladder(["glm5.3-flash", "deepseek-v4-flash", "mimo-v2.6-flash", "qwen4-35b-a3b"]),
      "init-workspace": ladder(["glm5.3-flash", "deepseek-v4-flash", "mimo-v2.6-flash", "qwen4-35b-a3b"]),
      advance: ladder(["glm5.3-flash", "deepseek-v4-flash", "mimo-v2.6-flash", "qwen4-35b-a3b"]),
      "execute-phase": ladder(["deepseek-v4-flash", "glm5.3-flash", "mimo-v2.6-flash", "qwen4-35b-a3b"]),
      "fold-findings": ladder(["deepseek-v4-flash", "glm5.3-flash", "mimo-v2.6-flash", "qwen4-35b-a3b"]),
      "discover-repository-state": ladder(["deepseek-v4-flash", "glm5.3-flash", "mimo-v2.6-flash", "qwen4-35b-a3b"]),
      "resolve-repository-state": ladder(["deepseek-v4-flash", "glm5.3-flash", "mimo-v2.6-flash", "qwen4-35b-a3b"]),
      "audit-docs": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"]),
      "log-session": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"]),
      "workflow-status": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"]),
    },
  },
  "no-credits-continue-working": {
    // One pure no-counter chain on every row: nothing here can 402.
    default: ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"]),
    commands: {
      "audit-pr": commandRow(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "high"),
      "product-audit": commandRow(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "high"),
      "unit-lane": commandRow(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "high"),
      "review-change": commandRow(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "high"),
      "triage-issue": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"]),
      "init-workspace": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"]),
      advance: ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"]),
      "execute-phase": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"]),
      "fold-findings": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"]),
      "discover-repository-state": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"]),
      "resolve-repository-state": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"]),
      "audit-docs": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"]),
      "log-session": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"]),
      "workflow-status": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"]),
    },
  },
};

/**
 * Today's published ladder for the mainstream posture — the routing-off
 * reference the README documents table-by-table (the `PUBLISHED_LADDER`
 * byte-pin from amendment 1 now points at the data it always meant: the
 * balanced baseline).
 */
export const PUBLISHED_LADDER: RecommendedProfile = PROFILE_LADDERS.balanced;

/** Every command a profile publishes. */
export const ROUTED_COMMANDS: readonly string[] = [
  "audit-pr",
  "product-audit",
  "unit-lane",
  "review-change",
  "triage-issue",
  "init-workspace",
  "advance",
  "execute-phase",
  "fold-findings",
  "discover-repository-state",
  "resolve-repository-state",
  "audit-docs",
  "log-session",
  "workflow-status",
];

/**
 * Under tier routing (on by default) only these mechanical, one-way passes —
 * whose output review re-checks or whose stakes are nil — demote to the
 * zero-credit chain. Everything else (executor phases included) keeps its
 * profile's ladder. Every profile publishes this same chain on those rows, so
 * routing-on and routing-off agree for them.
 */
export const ROUTING_DEMOTE_COMMANDS: readonly string[] = ["log-session", "workflow-status", "audit-docs"];

/**
 * The task-class catalog for work skills spawn (subagents, child sessions,
 * conductor continuations, cheap catalog passes): `strengthSensitive: false`
 * resolves to the zero-credit chain under tier routing (issue #388 S3).
 */
export const TASK_CLASSES: Readonly<Record<string, { strengthSensitive: boolean }>> = {
  "review-axis": { strengthSensitive: true },
  "audit-verdict": { strengthSensitive: true },
  "planning": { strengthSensitive: true },
  "summarization": { strengthSensitive: false },
  "triage": { strengthSensitive: false },
  "mechanical-logging": { strengthSensitive: false },
  "catalog-step": { strengthSensitive: false },
  "conduction": { strengthSensitive: false },
};

/** The tier-routing opt-out, exactly the config key's shape (issue #388). */
export type TierRoutingSetting = boolean | { enabled?: boolean; skills?: Record<string, boolean> } | undefined;

export interface TierRoutingOptions {
  tierRouting?: TierRoutingSetting;
  /** Amendment 2: which named profile resolves. Unknown names fall back to
   *  `DEFAULT_PROFILE` — a typo must pick a sane posture, never crash. */
  profile?: string;
}

/** The zero-credit chain, derived from the tier map in catalog order. */
export function freeChain(): ModelChain {
  return Object.entries(NAN_MODELS)
    .filter(([, tier]) => tier === "free")
    .map(([id]) => ref(id));
}

/** Whether tier routing applies to one skill, given the opt-out setting. */
export function routingEnabledFor(skill: string, tierRouting: TierRoutingSetting = undefined): boolean {
  const tr = tierRouting;
  if (tr === false) return false;
  if (tr === true || tr === undefined) return true;
  if (tr.skills && skill in tr.skills) return tr.skills[skill];
  return tr.enabled !== false;
}

/** The selected profile's name: a catalog member, else the default posture. */
export function resolveProfileName(profile: string | undefined): ProfileName {
  return (PROFILES as readonly string[]).includes(profile ?? "") ? (profile as ProfileName) : DEFAULT_PROFILE;
}

/** Derive one skill's route from the selected profile + tier policy (pure). */
export function deriveCommandRoute(skill: string, opts: TierRoutingOptions = {}): RouteFile {
  const profileLadder = PROFILE_LADDERS[resolveProfileName(opts.profile)];
  const published = profileLadder.commands[skill] ?? profileLadder.default;
  if (!routingEnabledFor(skill, opts.tierRouting)) return { ...published };
  if (ROUTING_DEMOTE_COMMANDS.includes(skill)) return { model: freeChain(), thinking: published.thinking };
  return { ...published };
}

/** The full preset ladder for one resolution (pure). */
export function resolvePresetProfile(opts: TierRoutingOptions = {}): RecommendedProfile {
  const commands: Record<string, RouteFile> = {};
  for (const skill of ROUTED_COMMANDS) {
    commands[skill] = deriveCommandRoute(skill, opts);
  }
  return { default: deriveCommandRoute("(unclassified)", opts), commands };
}

/** Route one spawned task class under the same tier policy (issue #388 S3). */
export function resolveTaskRoute(taskClass: string, opts: TierRoutingOptions = {}): RouteFile {
  const classification = TASK_CLASSES[taskClass];
  const profileLadder = PROFILE_LADDERS[resolveProfileName(opts.profile)];
  const published = profileLadder.default ?? { model: freeChain(), thinking: "inherit" as const };
  if (!classification) return { ...published };
  if (!classification.strengthSensitive && routingEnabledFor(taskClass, opts.tierRouting)) {
    return { model: freeChain(), thinking: published.thinking ?? "inherit" };
  }
  return { ...published };
}
