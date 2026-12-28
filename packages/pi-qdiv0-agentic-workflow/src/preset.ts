// src/preset.ts
// The QDivZero preset's data and its derivation (issue #1124 S1/S7/S9).
//
// Everything provider-specific lives here as data: the provider id, the billing
// class per recorded model, the two shipped cost postures and each one's
// per-command ladder. The main package stays provider-neutral — no qdiv0 fact
// enters it — and the seam reads this preset through its registration.
//
// Fleet basis (provider catalog @pi-qdiv0-unlimited@1.11.4 + the portal
// credits endpoint, 2026-12-09/17/22): the plan bills ONE shared AI-Credits
// pool (Pro pool 20,000 cr since the 2026-12-17 refresh). Six `unlimited:*`
// chat models carry no counter at all (`free` — cost no credits, ever); every
// other row draws from that pool (`paid`). A drained pool 402s every credit
// model together.
//
// Three rules bound every ladder (feature #942), adapted to qdiv0's measured
// fleet, and `test/tier-routing.test.ts` pins each one:
//
//   1. **Every chain ends on a no-counter model.** A `unlimited:*` rung is the
//      only thing that keeps working once the pool is empty; the last rung is
//      always `free`.
//   2. **Thinking is declared, never inherited.** Every route names a level
//      that every model in its chain accepts. QDivZero's Qwen rows reject
//      `minimal` and `max` (HTTP 400, measured), and the gateway's other rows
//      accept the full ladder — the shipped rows only name `off`/`medium`/
//      `high`, which every family accepts.
//   3. **The reviewer never shares the executor's family, and the planner
//      never the implementer's.** Execution leads the measured DeepSeek flash
//      class; judgment leads the free GLM head — a different family.
//
// The `quality` posture is **not shipped** (issue #1124 § Non-goals): the
// measured price table makes premium rungs pool-killers with no measured
// quality delta over the free GLM head.
//
// Issue #1124 S2: every profile name carries the provider namespace prefix —
// `qdiv0:balanced`, `qdiv0:unlimited` — so both companion presets can install
// together without profile-name collisions. The bare spellings are gone (IR6):
// `profileName()` still folds a bare catalog member onto its namespaced id, and
// the bare `qdiv0` chain entry keeps resolving the default profile.

import type { ModelChain, RecommendedProfile, RouteFile } from "@gtrabanco/pi-core/config/types";

export const PROVIDER = "qdiv0";

/** A preset model reference: `provider/modelId`, the exact shape the router stores.
 *  QDivZero's model id itself reads `tier/vendor/name`, so the ref is
 *  `qdiv0/unlimited:z.ai/glm-5.3-flash`. */
const ref = (id: string) => `${PROVIDER}/${id}` as `${typeof PROVIDER}/${string}`;

/**
 * The named cost postures the preset contributes (issue #1124 S1). Route
 * selection: `presetProfile: "qdiv0:balanced"`, or an ordered array
 * (`["qdiv0:balanced", "qdiv0:unlimited"]` — the chain demotes to the next
 * entry when a route fails, e.g. as credits run out). Ordered strongest →
 * cheapest, which is also the README's column order.
 */
export const PROFILES = ["qdiv0:balanced", "qdiv0:unlimited"] as const;
export type ProfileName = (typeof PROFILES)[number];

/** Absent selection → `qdiv0:balanced`: the owner-directed cut (issue #1124). */
export const DEFAULT_PROFILE: ProfileName = "qdiv0:balanced";

/**
 * Billing class per recorded model (source: the provider's credits endpoint and
 * its catalog, December 2026 — the snapshot at `catalog/qdiv0-catalog-2026-12.jsonc`).
 *  - `free`  — a `unlimited:*` id: no counter at all, costs no credits, ever
 *              (bounded by fair use and the model's own limits).
 *  - `paid`  — draws from the one shared AI-Credits pool at the model's per-Mtok
 *              rate. There is no per-model allowance, so every `paid` model
 *              fails together when the pool empties.
 * Re-trigger condition: the provider announces a tariff or plan change → edit
 * here; every ladder derives or is re-cut from these facts.
 */
export type BillingTier = "free" | "paid";

export const QDIV0_MODELS: Readonly<Record<string, BillingTier>> = {
  // No counter — the six unlimited:* chat models, in catalog order (the head
  // of the zero-credit chain first).
  "unlimited:z.ai/glm-5.3-flash": "free",
  "unlimited:qwen/qwen4-35b-pi": "free",
  "unlimited:qwen/qwen3.6-35b": "free",
  "unlimited:qwen/qwen-3.8-27b": "free",
  // The sustainable credit class the balanced cut admits — the flash rows.
  "subscription:deepseek/deepseek-v4.1-flash": "paid",
  "subscription:deepseek/deepseek-v4.1-flash-1017": "paid",
  "subscription:deepseek/deepseek-v4.1-flash-1214": "paid",
  "subscription:deepseek/deepseek-v4-flash-0731": "paid",
  "subscription:openai/gpt-6-luna": "paid",
  // Pool-killers (>= 220 cr/Mtok input) — recorded fleet members, never a
  // rung: the catalog says why. Kept here so the tier map answers for them.
  "subscription:thinkingmachines/inkling-2-small": "paid",
  "subscription:z.ai/glm-5.3": "paid",
  "subscription:z.ai/glm-5.3-flash": "paid",
  "subscription:moonshotai/kimi-k3.1-pro": "paid",
  "subscription:openai/gpt-6-astra": "paid",
  "subscription:z.ai/glm-5.4": "paid",
};

/** The thinking levels the ladders declare (a subset of Pi's own — the levels
 *  every family in the fleet accepts; `minimal`/`max` are rejected by the Qwen
 *  rows, so the shipped rows never name them). */
type LadderThinking = Extract<RouteFile["thinking"], "off" | "medium" | "high">;

/**
 * One route: its chain and its declared thinking level. `thinking` is
 * **required** — feature #942 retired the `inherit` default, so a row added
 * without a level is a type error rather than a silent session fallback.
 */
const ladder = (models: string[], thinking: LadderThinking): RouteFile => ({
  model: models.map(ref),
  thinking,
});

/** The free GLM head — the strongest no-counter model, every judgment row's lead. */
const FREE_HEAD = "unlimited:z.ai/glm-5.3-flash";
/** The virtual-model free Qwen head — the cheap lookup and unlimited execution lead. */
const FREE_CHEAP = "unlimited:qwen/qwen4-35b-pi";
/** The measured DeepSeek flash executor. */
const FLASH = "subscription:deepseek/deepseek-v4.1-flash";
/** The paid flash fallback behind the promotional head. */
const FLASH_PAID = "subscription:deepseek/deepseek-v4.1-flash-1017";
/** The older flash row — the tail capacity rung. */
const FLASH_STALE = "subscription:deepseek/deepseek-v4-flash-0731";

/** The full no-counter chain (every free model, in catalog order) — the rows a
 *  mechanical pass and the zero-credit posture publish verbatim. */
const FREE_CHAIN_IDS = [
  "unlimited:z.ai/glm-5.3-flash",
  "unlimited:qwen/qwen4-35b-pi",
  "unlimited:qwen/qwen3.6-35b",
  "unlimited:qwen/qwen-3.8-27b",
];

/**
 * The two published ladders. Per-task-class rungs, with the family each posture
 * pairs (rule 3 above):
 *
 *  - judgment — `audit-pr`, `product-audit`, `unit-lane`, `review-change`,
 *               `init-workspace` (the planner/reviewer rows)
 *  - execution — `execute-phase`, `fold-findings`
 *  - cheap     — `triage-issue`, `batch-scheduler` (a lookup: one free model,
 *               no reasoning)
 *  - mechanical — `audit-docs`, `log-session`, `workflow-status`,
 *               `discover-repository-state`, `resolve-repository-state` (the
 *               two repository-state rows read evidence and write one ledger a
 *               deterministic reader judges — no code edit, no design verdict —
 *               so they ride the no-counter chain like the rest)
 *
 * `qdiv0:balanced` is the owner-directed cut: execution rows head the
 * measured DeepSeek flash class (0 re-priced today, ~27.6/110.4 cr/Mtok input
 * when the promotion lapses — the ladder prices the tariff, not the accident),
 * judgment rows head the free GLM head (`unlimited:z.ai/glm-5.3-flash` at
 * high, 0 cr, 1M ctx, cross-family to the executor), and every chain ends on a
 * no-counter model. `qdiv0:unlimited` is the pure no-counter chain on every
 * row, because a credit rung 402s with the pool.
 */
export const PROFILE_LADDERS: Readonly<Record<ProfileName, RecommendedProfile>> = {
  "qdiv0:balanced": {
    default: ladder([FREE_CHEAP], "off"),
    commands: {
      "audit-pr": ladder([FREE_HEAD, FREE_CHEAP], "high"),
      "product-audit": ladder([FREE_HEAD, FREE_CHEAP], "high"),
      "unit-lane": ladder([FREE_HEAD, FREE_CHEAP], "high"),
      "review-change": ladder([FREE_HEAD, FREE_CHEAP], "high"),
      "triage-issue": ladder([FREE_CHEAP], "off"),
      "batch-scheduler": ladder([FREE_CHEAP], "off"),
      "init-workspace": ladder([FREE_HEAD, FREE_CHEAP], "high"),
      "execute-phase": ladder([FLASH, FLASH_PAID, FLASH_STALE, FREE_CHEAP], "medium"),
      "fold-findings": ladder([FLASH, FLASH_PAID, FLASH_STALE, FREE_CHEAP], "medium"),
      "discover-repository-state": ladder(FREE_CHAIN_IDS, "off"),
      "resolve-repository-state": ladder(FREE_CHAIN_IDS, "off"),
      "audit-docs": ladder(FREE_CHAIN_IDS, "off"),
      "log-session": ladder(FREE_CHAIN_IDS, "off"),
      "workflow-status": ladder(FREE_CHAIN_IDS, "off"),
    },
  },
  "qdiv0:unlimited": {
    default: ladder([FREE_CHEAP], "off"),
    commands: {
      "audit-pr": ladder([FREE_HEAD, FREE_CHEAP], "high"),
      "product-audit": ladder([FREE_HEAD, FREE_CHEAP], "high"),
      "unit-lane": ladder([FREE_HEAD, FREE_CHEAP], "high"),
      "review-change": ladder([FREE_HEAD, FREE_CHEAP], "high"),
      "triage-issue": ladder([FREE_CHEAP], "off"),
      "batch-scheduler": ladder([FREE_CHEAP], "off"),
      "init-workspace": ladder([FREE_HEAD, FREE_CHEAP], "high"),
      "execute-phase": ladder([FREE_CHEAP, "unlimited:qwen/qwen3.6-35b", "unlimited:qwen/qwen-3.8-27b"], "medium"),
      "fold-findings": ladder([FREE_CHEAP, "unlimited:qwen/qwen3.6-35b", "unlimited:qwen/qwen-3.8-27b"], "medium"),
      "discover-repository-state": ladder(FREE_CHAIN_IDS, "off"),
      "resolve-repository-state": ladder(FREE_CHAIN_IDS, "off"),
      "audit-docs": ladder(FREE_CHAIN_IDS, "off"),
      "log-session": ladder(FREE_CHAIN_IDS, "off"),
      "workflow-status": ladder(FREE_CHAIN_IDS, "off"),
    },
  },
};

/**
 * Today's published ladder for the balanced posture — the routing-off
 * reference the README documents table-by-table (the mirror of the nan
 * companion's PUBLISHED_LADDER, which is also the default).
 */
export const PUBLISHED_LADDER: RecommendedProfile = PROFILE_LADDERS["qdiv0:balanced"];

/** Every command a profile publishes. */
export const ROUTED_COMMANDS: readonly string[] = [
  "audit-pr",
  "product-audit",
  "unit-lane",
  "review-change",
  "triage-issue",
  "batch-scheduler",
  "init-workspace",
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
 * zero-credit chain. The two repository-state rows are mechanical ledger passes,
 * so they ride the free chain like the rest. Every profile already publishes
 * that chain on them, so the demotion is a no-op for the shipped data and
 * stays as the policy that keeps it true for a user profile that overrides a
 * row.
 */
export const ROUTING_DEMOTE_COMMANDS: readonly string[] = [
  "log-session",
  "workflow-status",
  "audit-docs",
  "discover-repository-state",
  "resolve-repository-state",
];

/**
 * The task-class catalog for work skills spawn (subagents, child sessions,
 * conductor continuations, cheap catalog passes). A strength-sensitive class
 * resolves its command row — the same ladder the row publishes — and a
 * low-stakes class resolves the zero-credit chain: the free tier is the floor,
 * and anything that needs more says so here rather than inheriting a posture
 * by accident.
 */
export const TASK_CLASSES: Readonly<Record<string, { strengthSensitive: boolean; command?: string }>> = {
  "review-axis": { strengthSensitive: true, command: "review-change" },
  "audit-verdict": { strengthSensitive: true, command: "audit-pr" },
  planning: { strengthSensitive: true, command: "unit-lane" },
  summarization: { strengthSensitive: false },
  triage: { strengthSensitive: false },
  "mechanical-logging": { strengthSensitive: false },
  "catalog-step": { strengthSensitive: false },
  conduction: { strengthSensitive: false },
};

/** The tier-routing opt-out, exactly the config key's shape (issue #388). */
export type TierRoutingSetting = boolean | { enabled?: boolean; skills?: Record<string, boolean> } | undefined;

export interface TierRoutingOptions {
  tierRouting?: TierRoutingSetting;
  /** Which named profile resolves. Unknown names fall back to `DEFAULT_PROFILE`
   *  — a typo must pick a sane posture, never crash. */
  profile?: string;
}

/** The zero-credit chain, derived from the tier map in catalog order. */
export function freeChain(): ModelChain {
  return Object.entries(QDIV0_MODELS)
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

/**
 * The catalog id one profile name addresses (issue #1124 S2). A namespaced
 * spelling resolves itself; a bare catalog member (`balanced`) folds onto its
 * namespaced id (`qdiv0:balanced`) so a caller holding the prefixless name keeps
 * addressing the same posture; anything else is not a catalog member.
 */
export function profileName(name: string | undefined): ProfileName | undefined {
  if (name === undefined) return undefined;
  if ((PROFILES as readonly string[]).includes(name)) return name as ProfileName;
  const prefixed = `${PROVIDER}:${name}`;
  return (PROFILES as readonly string[]).includes(prefixed) ? (prefixed as ProfileName) : undefined;
}

/** The selected profile's name: a catalog member, else the default posture. */
export function resolveProfileName(profile: string | undefined): ProfileName {
  return profileName(profile) ?? DEFAULT_PROFILE;
}

/** The profile segment of a compound chain name (`qdiv0.balanced` → `balanced`). */
const segment = (name: string | undefined): string | undefined => name?.split(".").at(-1);

/**
 * The catalog ladder one selection addresses (issue #1124 S2). The selection
 * arrives as the catalog member — never the compound chain name — so a chain
 * name's profile segment (`qdiv0.balanced` → `balanced`) or its namespaced
 * spelling (`qdiv0:balanced`) both reach the same ladder.
 */
function ladderFor(profile: string | undefined): RecommendedProfile {
  const name = profileName(profile) ?? profileName(segment(profile)) ?? DEFAULT_PROFILE;
  return PROFILE_LADDERS[name];
}

/** Derive one skill's route from the selected profile + tier policy (pure). */
export function deriveCommandRoute(skill: string, opts: TierRoutingOptions = {}): RouteFile {
  const profileLadder = ladderFor(opts.profile);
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

/**
 * Route one spawned task class under the same tier policy. A strength-sensitive
 * class resolves the row it names (and that row's thinking); every other class
 * — and an unknown one — resolves the zero-credit chain, never a posture's paid
 * ladder.
 */
export function resolveTaskRoute(taskClass: string, opts: TierRoutingOptions = {}): RouteFile {
  const classification = TASK_CLASSES[taskClass];
  const profileLadder = ladderFor(opts.profile);
  if (classification?.strengthSensitive && classification.command !== undefined) {
    return { ...(profileLadder.commands[classification.command] ?? profileLadder.default) };
  }
  return { ...profileLadder.default };
}
