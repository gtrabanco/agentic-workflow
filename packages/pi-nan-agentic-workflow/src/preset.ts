// src/preset.ts
// The NaN preset's data and its derivation (issue #388, amendments 1 + 2; the
// December fleet and one-pool tariff re-cut by fix #873; the 2026-12.2 fleet,
// the `max` posture, the explicit thinking ladder and the unlimited tail by
// feature #942; the 2026-12-15 fixture-validated re-cut by fix #1004).
//
// Everything vendor-specific lives here as data: the provider id, the billing
// class per model, the five approved cost-posture profiles and each one's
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
// Three rules bound every ladder (feature #942), and the sibling suite pins
// each one:
//
//   1. **Every chain ends on a no-counter model.** An alternative rung that is
//      itself paid offers nothing once the pool is empty — it 402s with the
//      rest — so the last rung is always `free`.
//   2. **Thinking is declared, never inherited.** Every route names a level
//      every model in its chain supports (the per-model ladder is the
//      provider's exported fact), so a rung never silently relies on the
//      session's level.
//   3. **The reviewer never shares the executor's family, and the planner never
//      the implementer's** (`unit-lane`'s cross-family elicitation rule and the
//      review pack's adversarial routing). The two families are chosen per
//      posture so this holds by construction.
//
// 2026-12-16 clamp: every route whose chain spends `deepseek-v4-flash` runs
// at `medium` at most — reasoning at `high` hit the provider's per-minute
// limits with a single session. Routes already below `high` are untouched.
//
// `NAN_MODELS` is the **recorded fleet** (every billed member the catalog
// captures, so the capability record can answer for all of them); a **rung** is
// this file's routing decision. The two are deliberately not the same set:
// `claude-haiku-5-5` and `claude-sonnet-5-5` are billed members with no rung,
// and the snapshot says why.
//
// Default posture (owner decision, 2026-12-12): no `presetProfile` selection
// resolves `nan:balanced` — the mainstream posture — replacing the 2026-11-10
// `economy` default. The configuration is flexible (any profile name, an
// ordered fallback list, per-skill overrides, user-defined profiles shadowing
// preset entries); without any of it, the shipped ladder is what runs.
//
// Issue #1124 S2: every profile name carries the provider namespace prefix —
// `nan:max`, `nan:quality`, `nan:balanced`, `nan:economy`,
// `nan:no-credits-continue-working` — so both companion presets can install
// together without profile-name collisions. The bare spellings are gone (IR6):
// `profileName()` still folds a bare catalog member onto its namespaced id (the
// preset's own resolution entry point), and the bare `nan` chain entry keeps
// resolving the default profile.

import type { ModelChain, RecommendedProfile, RouteFile } from "@gtrabanco/pi-core/config/types";

export const PROVIDER = "nan";

/** A preset model reference: `provider/modelId`, the exact shape the router stores. */
const ref = (id: string) => `${PROVIDER}/${id}` as `${typeof PROVIDER}/${string}`;

/**
 * The named cost postures the preset contributes (amendment 2, owner-approved
 * 2026-11-10; `max` added by feature #942). Route selection:
 * `presetProfile: "nan:balanced"`, or an ordered array (`["nan:quality", "nan:economy"]` —
 * the chain demotes to the next entry when a route fails, e.g. as credits run
 * out). Ordered strongest → cheapest, which is also the README's column order.
 */
export const PROFILES = [
  "nan:max",
  "nan:quality",
  "nan:balanced",
  "nan:economy",
  "nan:no-credits-continue-working",
] as const;
export type ProfileName = (typeof PROFILES)[number];

/** Absent selection → `nan:balanced`: the mainstream posture (owner, 2026-12-12). */
export const DEFAULT_PROFILE: ProfileName = "nan:balanced";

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
  // One shared credit pool — the 15 credit models the recorded fleet carries.
  "deepseek-v4-flash": "paid",
  "glm5.3-flash": "paid",
  "qwen3.8-flash": "paid",
  "mimo-v2.6-flash": "paid",
  "glm5.3": "paid",
  "glm5.4": "paid",
  "kimi-k3.1-pro": "paid",
  "claude-opus-5-5": "paid",
  "qwen3.8-max": "paid",
  "qwen4-max": "paid",
  "deepseek-v4-pro": "paid",
  "hy4": "paid",
  "hy4-flash": "paid",
  // The fleet record issue #905's correction batch 2 landed: both are billed
  // members whose rung decision belongs to feature #942, which holds them out
  // of every ladder (see the catalog's `routing` cells). They stay here so the
  // capability record answers for them — a user profile may route them, and its
  // phase batching must read a real posture rather than `model-unknown`.
  "claude-haiku-5-5": "paid",
  "claude-sonnet-5-5": "paid",
};

/** The thinking levels the ladders declare (a subset of Pi's own). */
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

/**
 * The five published ladders. Per-task-class rungs, with the family each
 * posture pairs (rule 3 above):
 *
 *  - merge gate         — `audit-pr`, `product-audit` (high): the independent
 *                         reviewer, never the executor's family
 *  - product definition — `unit-lane` (high): the planner's family
 *  - review pass        — `review-change` (high)
 *  - setup              — `init-workspace`
 *  - execution          — `execute-phase`, `fold-findings`
 *  - cheap              — `triage-issue`, `batch-scheduler` (a lookup: one
 *                         no-counter model, no reasoning)
 *  - mechanical         — `audit-docs`, `log-session`, `workflow-status`,
 *                         `discover-repository-state`,
 *                         `resolve-repository-state` (the two repository-state
 *                         rows read evidence and write one `repository-state@1`
 *                         ledger a deterministic reader judges — no code edit,
 *                         no design verdict — so they ride the no-counter chain
 *                         like the rest of the class; fix #1004)
 *
 * `max` executes on `kimi-k3.1-pro` — the best independently measured agentic
 * coder in the fleet — with GLM 5.4 second and opus demoted to the third
 * execution rung (fix #1004: a frontier executor ingested 2.91M input tokens
 * with zero cache hits and was 402-killed at 22 messages by a user credit cap);
 * `quality` executes on the measured `deepseek-v4-flash` (the 1214 snapshot
 * passed the executor fixture fully) with `kimi-k3.1-pro` as the escape rung
 * and GLM 5.4 on judgment; `nan:balanced`/`nan:economy` pair the measured implementer
 * with a GLM planner and reviewer — `economy`'s merge gate leads the
 * smoke-validated `glm5.3-flash` with the independent Xiaomi reviewer right
 * behind it. `nan:no-credits-continue-working` is the free chain on every row,
 * because a credit rung 402s with the pool. `glm5.3` names no rung anywhere: its
 * successor is cheaper and its fast sibling covers the fast slots.
 */
export const PROFILE_LADDERS: Readonly<Record<ProfileName, RecommendedProfile>> = {
  "nan:max": {
    // Cost-no-object: `kimi-k3.1-pro` executes (the strongest measured agentic
    // coder), GLM 5.4 plans and judges on price evidence, and the review rows
    // keep their three-family shape with opus only ever their last paid rung.
    default: ladder(["qwen4-35b-a3b"], "off"),
    commands: {
      "audit-pr": ladder(["kimi-k3.1-pro", "glm5.4", "claude-opus-5-5", "qwen4-35b-a3b"], "high"),
      "product-audit": ladder(["kimi-k3.1-pro", "glm5.4", "claude-opus-5-5", "qwen4-35b-a3b"], "high"),
      "unit-lane": ladder(["glm5.4", "kimi-k3.1-pro", "qwen4-35b-a3b"], "high"),
      "review-change": ladder(["kimi-k3.1-pro", "glm5.4", "claude-opus-5-5", "qwen4-35b-a3b"], "high"),
      "triage-issue": ladder(["qwen4-35b-a3b"], "off"),
      "batch-scheduler": ladder(["qwen4-35b-a3b"], "off"),
      "init-workspace": ladder(["glm5.4", "glm5.3-flash", "kimi-k3.1-pro", "qwen4-35b-a3b"], "high"),
      "execute-phase": ladder(["kimi-k3.1-pro", "glm5.4", "claude-opus-5-5", "qwen4-35b-a3b"], "high"),
      "fold-findings": ladder(["kimi-k3.1-pro", "glm5.4", "claude-opus-5-5", "qwen4-35b-a3b"], "high"),
      "discover-repository-state": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "off"),
      "resolve-repository-state": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "off"),
      "audit-docs": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "off"),
      "log-session": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "off"),
      "workflow-status": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "off"),
    },
  },
  "nan:quality": {
    // The best *sustainable* posture (fix #1004): the measured executor
    // (`deepseek-v4-flash`, the 1214 snapshot behind the same id) heads
    // execution with `kimi-k3.1-pro` as the escape rung, GLM 5.4 plans and
    // reviews on price evidence (7.2 typical cr against glm5.3's 11.5 and its
    // capability claims still vendor-reported), and the GLM flash keeps setup.
    default: ladder(["qwen4-35b-a3b"], "off"),
    commands: {
      "audit-pr": ladder(["glm5.4", "kimi-k3.1-pro", "qwen4-35b-a3b"], "high"),
      "product-audit": ladder(["glm5.4", "kimi-k3.1-pro", "qwen4-35b-a3b"], "high"),
      "unit-lane": ladder(["glm5.4", "kimi-k3.1-pro", "qwen4-35b-a3b"], "high"),
      "review-change": ladder(["glm5.4", "kimi-k3.1-pro", "qwen4-35b-a3b"], "high"),
      "triage-issue": ladder(["qwen4-35b-a3b"], "off"),
      "batch-scheduler": ladder(["qwen4-35b-a3b"], "off"),
      "init-workspace": ladder(["glm5.3-flash", "glm5.4", "qwen4-35b-a3b"], "high"),
      "execute-phase": ladder(["deepseek-v4-flash", "kimi-k3.1-pro", "glm5.4", "qwen4-35b-a3b"], "medium"),
      "fold-findings": ladder(["deepseek-v4-flash", "kimi-k3.1-pro", "glm5.4", "qwen4-35b-a3b"], "medium"),
      "discover-repository-state": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "off"),
      "resolve-repository-state": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "off"),
      "audit-docs": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "off"),
      "log-session": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "off"),
      "workflow-status": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "off"),
    },
  },
  "nan:balanced": {
    // The default posture: the measured implementer, the owner's planner, an
    // independent reviewer, and hy4-flash as the identical-tariff capacity rung.
    // same-family: review kept glm5.3-flash — cross-family candidates are weaker-than-executor; weaker-review rejected at the default posture
    //
    // (fix #1004 A4: the three-family ideal yields here — the only cross-family
    // alternatives are weaker than the executor (haiku below the 1214 snapshot
    // on TB/SWE-w; mimo unsmoked) and the review rule "never weaker than the
    // writer" outranks family decorrelation at the default posture.)
    default: ladder(["qwen4-35b-a3b"], "off"),
    commands: {
      "audit-pr": ladder(["glm5.3-flash", "mimo-v2.6-flash", "qwen4-35b-a3b"], "high"),
      "product-audit": ladder(["glm5.3-flash", "mimo-v2.6-flash", "qwen4-35b-a3b"], "high"),
      "unit-lane": ladder(["glm5.3-flash", "mimo-v2.6-flash", "qwen4-35b-a3b"], "high"),
      "review-change": ladder(["glm5.3-flash", "deepseek-v4-flash", "qwen4-35b-a3b"], "medium"),
      "triage-issue": ladder(["qwen4-35b-a3b"], "off"),
      "batch-scheduler": ladder(["qwen4-35b-a3b"], "off"),
      "init-workspace": ladder(["glm5.3-flash", "deepseek-v4-flash", "qwen4-35b-a3b"], "medium"),
      "execute-phase": ladder(["deepseek-v4-flash", "hy4-flash", "glm5.3-flash", "qwen4-35b-a3b"], "medium"),
      "fold-findings": ladder(["deepseek-v4-flash", "hy4-flash", "glm5.3-flash", "qwen4-35b-a3b"], "medium"),
      "discover-repository-state": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "off"),
      "resolve-repository-state": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "off"),
      "audit-docs": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "off"),
      "log-session": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "off"),
      "workflow-status": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "off"),
    },
  },
  "nan:economy": {
    // The cheapest sustainable posture (fix #1004 A3): the executor head stays
    // the measured `deepseek-v4-flash`, and every reviewer/planner row leads the
    // smoke-validated GLM flash (the best audit of the 2026-12-15 fixture) —
    // the independent Xiaomi rung sits right behind it on the merge gate,
    // product audit and lane rows, and third on `review-change` (deepseek sits
    // between) — mimo was never smoked, so it no longer leads a merge gate.
    default: ladder(["qwen4-35b-a3b"], "off"),
    commands: {
      "audit-pr": ladder(["glm5.3-flash", "mimo-v2.6-flash", "deepseek-v4-flash", "qwen4-35b-a3b"], "medium"),
      "product-audit": ladder(["glm5.3-flash", "mimo-v2.6-flash", "deepseek-v4-flash", "qwen4-35b-a3b"], "medium"),
      "unit-lane": ladder(["glm5.3-flash", "mimo-v2.6-flash", "qwen4-35b-a3b"], "high"),
      "review-change": ladder(["glm5.3-flash", "deepseek-v4-flash", "mimo-v2.6-flash", "qwen4-35b-a3b"], "medium"),
      "triage-issue": ladder(["qwen4-35b-a3b"], "off"),
      "batch-scheduler": ladder(["qwen4-35b-a3b"], "off"),
      "init-workspace": ladder(["glm5.3-flash", "deepseek-v4-flash", "mimo-v2.6-flash", "qwen4-35b-a3b"], "medium"),
      "execute-phase": ladder(["deepseek-v4-flash", "glm5.3-flash", "mimo-v2.6-flash", "qwen4-35b-a3b"], "medium"),
      "fold-findings": ladder(["deepseek-v4-flash", "glm5.3-flash", "mimo-v2.6-flash", "qwen4-35b-a3b"], "medium"),
      "discover-repository-state": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "off"),
      "resolve-repository-state": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "off"),
      "audit-docs": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "off"),
      "log-session": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "off"),
      "workflow-status": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "off"),
    },
  },
  "nan:no-credits-continue-working": {
    // One pure no-counter chain on every row: nothing here can 402.
    default: ladder(["qwen4-35b-a3b"], "off"),
    commands: {
      "audit-pr": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "high"),
      "product-audit": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "high"),
      "unit-lane": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "high"),
      "review-change": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "high"),
      "triage-issue": ladder(["qwen4-35b-a3b"], "off"),
      "batch-scheduler": ladder(["qwen4-35b-a3b"], "off"),
      "init-workspace": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "medium"),
      "execute-phase": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "medium"),
      "fold-findings": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "high"),
      "discover-repository-state": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "off"),
      "resolve-repository-state": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "off"),
      "audit-docs": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "off"),
      "log-session": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "off"),
      "workflow-status": ladder(["qwen4-35b-a3b", "qwen3.6", "gemma4"], "off"),
    },
  },
};

/**
 * Today's published ladder for the mainstream posture — the routing-off
 * reference the README documents table-by-table (the `PUBLISHED_LADDER`
 * byte-pin from amendment 1 now points at the data it always meant: the
 * balanced baseline, which is also the default).
 */
export const PUBLISHED_LADDER: RecommendedProfile = PROFILE_LADDERS["nan:balanced"];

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
 * zero-credit chain. The two repository-state rows are mechanical ledger passes
 * (read evidence, write one `repository-state@1` snapshot a deterministic
 * reader judges — no code edit, no design verdict), so they ride the free chain
 * like the rest (fix #1004). Every profile already publishes that chain on
 * them, so the demotion is a no-op for the shipped data and stays as the policy
 * that keeps it true for a user profile that overrides a row.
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
 * low-stakes class resolves the zero-credit chain (issue #388 S3, feature
 * #942): the free tier is the floor, and anything that needs more says so
 * here rather than inheriting a posture by accident.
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

/**
 * The catalog id one profile name addresses (issue #1124 S2). A namespaced
 * spelling resolves itself; a bare catalog member (`balanced`) folds onto its
 * namespaced id (`nan:balanced`) so a caller holding the prefixless name keeps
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

/**
 * The catalog ladder one selection addresses (issue #1124 S2). The selection
 * arrives as the catalog member — never the compound chain name — so a chain
 * name's profile segment (`nan.balanced` → `balanced`) or its namespaced
 * spelling (`nan:balanced`) both reach the same ladder.
 */
function ladderFor(profile: string | undefined): RecommendedProfile {
  const name = profileName(profile) ?? profileName(segment(profile)) ?? DEFAULT_PROFILE;
  return PROFILE_LADDERS[name];
}

/** The profile segment of a compound chain name (`nan.balanced` → `balanced`). */
const segment = (name: string | undefined): string | undefined => name?.split(".").at(-1);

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
 * Route one spawned task class under the same tier policy (issue #388 S3).
 * A strength-sensitive class resolves the row it names (and that row's
 * thinking); every other class — and an unknown one — resolves the
 * zero-credit chain, never a posture's paid ladder.
 */
export function resolveTaskRoute(taskClass: string, opts: TierRoutingOptions = {}): RouteFile {
  const classification = TASK_CLASSES[taskClass];
  const profileLadder = ladderFor(opts.profile);
  if (classification?.strengthSensitive && classification.command !== undefined) {
    return { ...(profileLadder.commands[classification.command] ?? profileLadder.default) };
  }
  // Every low-stakes class — and every unclassified one — resolves the
  // posture's unclassified route, which is the strongest no-counter model.
  return { ...profileLadder.default };
}
