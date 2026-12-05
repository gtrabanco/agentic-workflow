/**
 * The machine-region retirement report's vocabulary (feature 808, issue #808).
 *
 * The guide's always-loaded machine region — `normative-surfaces@1` and
 * `rendered-facts@1` in `AGENTS.md` — only ever grew, and IR6 fires on a
 * *superseded* surface only: a row whose recorded vocabulary lost its last live
 * consumer was never superseded, never removed, and invisible to every gate. This
 * module is that gap's machine surface, the one home of the tokens `runner
 * machine-region-retirement` prints. The report is a **recommendation**: it names
 * a row `retirement-eligible` and the owner decides the removal, so no token here
 * is an action.
 *
 * Three rules the shape enforces rather than documents:
 *
 *   * **Eligibility is affirmative evidence, never an absence.** A row is
 *     `retirement-eligible` only when every consumer class was counted and every
 *     one came back empty; a class that could not be read is
 *     `consumer-unreadable`, a source that cannot be parsed is
 *     `unresolvable-source`, and a recompute source that is no published schema
 *     export is `no-schema-export-source`. There is no "unknown, therefore
 *     removable".
 *   * **A found consumer always vetoes.** `consumer-found` outranks every other
 *     verdict, so a hand-trimmed table can never talk the report into a removal.
 *   * **The refusal set is the gate's own.** When the guide cannot be read at all
 *     the report refuses (`GUIDE_UNREADABLE`, `GUIDE_MISSING_TABLE`) rather than
 *     reporting a tree whose region it never saw — the same fail-closed posture as
 *     the drift gate the removal rides.
 */

/** The report's contract id. */
export const MACHINE_REGION_RETIREMENT_CONTRACT_ID = "agentic-workflow/machine-region-retirement";

/** The schema token the report block carries. */
export const MACHINE_REGION_RETIREMENT_SCHEMA = "machine-region-retirement@1";

/** The version constant: adding or changing a verdict, reason or class bumps this. */
export const MACHINE_REGION_RETIREMENT_VERSION = 1;

/**
 * The closed verdict set, in reporting order.
 *
 * `/retirement-eligible/` — every consumer class was counted and every one is
 * empty: the only value that recommends a removal. `/not-eligible/` — a typed
 * `reason` vetoed (a consumer exists, or the input could not be resolved).
 * `/cleared/` — the row's vocabulary is still published and a consumer imports
 * it, which is the ordinary case; it is distinct from `not-eligible` because no
 * question was asked of the row at all. `/retired/` — the last live consumer went
 * away, and the row's own removal belongs to the owner.
 */
export const MACHINE_REGION_VERDICTS = Object.freeze([
  "retirement-eligible",
  "not-eligible",
  "cleared",
  "retired",
] as const);
export type MachineRegionVerdict = (typeof MACHINE_REGION_VERDICTS)[number];

/**
 * The closed reason set — why a row is not `retirement-eligible`, or why it is.
 *
 * `/consumer-found/` — a live consumer names the vocabulary (the veto).
 * `/no-schema-export-source/` — the row's recompute source is not a published
 * schema export (`count:`, `package:`, a block/fenced/table/frontmatter grammar),
 * so there is no vocabulary whose consumers could be counted.
 * `/unresolvable-source/` — the cell names an export the named source file does
 * not publish, or the export is empty: the source cannot be trusted to decide.
 * `/consumer-unreadable/` — a consumer root could not be read, so the emptiness of
 * a class is unproven. `/no-consumer-classes/` — the closed root set resolved to
 * nothing, so "zero consumers" would be a tautology.
 * `/vocabulary-unpublished/` — `retired`: the vocabulary left its source and no
 * consumer names it. `/publication-cited/` — `cleared`: the vocabulary is still
 * published, cited by a consumer that names the row's own declaration surface.
 */
export const MACHINE_REGION_REASONS = Object.freeze([
  "consumer-found",
  "consumer-unreadable",
  "no-consumer-classes",
  "no-schema-export-source",
  "unresolvable-source",
  "vocabulary-unpublished",
  "publication-cited",
] as const);
export type MachineRegionReason = (typeof MACHINE_REGION_REASONS)[number];

/**
 * The closed consumer-class set — the D3 root list as a vocabulary, so a driver
 * reads which classes the report counted instead of parsing the prose.
 * `/published-source/` is the row's own declaration surface: on its own it proves
 * nothing (a declaration is not a consumer), which is why a row whose only hits
 * live there is `cleared` and never `none`.
 */
export const MACHINE_REGION_CONSUMER_CLASSES = Object.freeze([
  "schema-source",
  "runner-source",
  "runner-test",
  "companion-source",
  "companion-test",
  "project-script",
  "skill-prose",
  "published-source",
] as const);
export type MachineRegionConsumerClass = (typeof MACHINE_REGION_CONSUMER_CLASSES)[number];

/**
 * The closed refusal set: why the report never ran. `GUIDE_MISSING_TABLE` — the
 * guide carries no such versioned block; `GUIDE_UNREADABLE` — the guide or a
 * source it names was refused by the filesystem. A refusal exits 2 and reports no
 * eligibility at all.
 */
export const MACHINE_REGION_REFUSALS = Object.freeze([
  "GUIDE_MISSING_TABLE",
  "GUIDE_UNREADABLE",
] as const);
export type MachineRegionRefusal = (typeof MACHINE_REGION_REFUSALS)[number];

/** The advisory every report carries: this command never removes anything. */
export const MACHINE_REGION_ADVISORY = "recommendation-only — the report removes nothing; the owner decides each row's removal";

/** The two machine-region tables the report reads, in table order. */
export const MACHINE_REGION_TABLES = Object.freeze(["normative-surfaces@1", "rendered-facts@1"]);

/** True when `value` is a member of the closed verdict set. */
export function isMachineRegionVerdict(value: unknown): value is MachineRegionVerdict {
  return typeof value === "string" && (MACHINE_REGION_VERDICTS as readonly string[]).includes(value);
}

/** True when `value` is a member of the closed reason set. */
export function isMachineRegionReason(value: unknown): value is MachineRegionReason {
  return typeof value === "string" && (MACHINE_REGION_REASONS as readonly string[]).includes(value);
}

/** True when `value` is a member of the closed consumer-class set. */
export function isMachineRegionConsumerClass(value: unknown): value is MachineRegionConsumerClass {
  return typeof value === "string" && (MACHINE_REGION_CONSUMER_CLASSES as readonly string[]).includes(value);
}

/** True when `value` is a member of the closed refusal set. */
export function isMachineRegionRefusal(value: unknown): value is MachineRegionRefusal {
  return typeof value === "string" && (MACHINE_REGION_REFUSALS as readonly string[]).includes(value);
}
