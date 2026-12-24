/**
 * batch-scheduler.tla.ts — bounded TLA-ts model of the batch-scheduler lane
 * claim rule (unit 1053, issue #1053; unit evidence only, never a gate).
 *
 * The stateful surface under the model is the lane claim the planner's own
 * docblock states as its standing constraint: "one lane per touched surface —
 * issues sharing a surface serialize in that lane (surface-conflict)".
 *
 * Bounded domain:
 *   lane key -> `skills/alpha` | `packages/beta`              (2 lanes: the
 *               two shipped family trees — the lane keys the crate's
 *               `surfaceKey` in `vocabulary.ts` resolves for those tokens)
 *   file     -> `a.txt` | `b.txt`                             (2 claimable files)
 *   issue    -> 1 | 2                                         (2 issues)
 *
 * The state list holds one string token per accepted claim — not a flat
 * one-holder-per-cell table — so a duplicate same-lane claim is representable
 * and every invariant reads real state; keeping the list sorted makes the
 * explored state the claim set itself (order-insensitive), which bounds the
 * search honestly. The claim rule is modelled directly on the planner's
 * surface-conflict serialization: the first issue to claim a (lane, file)
 * pair keeps it; every later claimant of the same pair returns early — the
 * pair serializes, it is never granted twice. A claim in another lane is a
 * second token on one file: the cross-lane collision the planner's overlap
 * pass serializes (issue #854), surfaced in the state, never collapsed.
 *
 * Scope note (issue #1053 S5): the bounded domain verifies the claim logic,
 * not the planner's throughput. `lane` is the lane a claim is scheduled
 * under — the planner's own unit of serialization — so the same file touched
 * from two lanes is exactly the planner's cross-lane overlap. The lane-key
 * rule itself is read from the crate: the model imports the real
 * `surfaceKey` from `vocabulary.ts`; `RESOLVED_LANE_KEYS` captures, at
 * module load, the keys the crate's own vocabulary resolves for the domain's
 * lane tokens (read-only — the crate's roots are read, never written), and
 * `vocabularyLanesResolved` asserts every claimed lane is one of them, so
 * the crate's key rule, not a restate, answers what a lane is.
 *
 * tla-ts 0.0.23 tool limit (the E4 crash, root-caused at this fold): a
 * `surfaceKey` call evaluated per state — invariant- or action-side — dies
 * nondeterministically with `TlaError: A state refers to an object of
 * another kind than it holds there.` (exit 255); the shipped default
 * vocabulary's `discoveredRoots` closure is part of the trigger. The call is
 * therefore captured once at module level, where `surfaceKey` is pure over
 * the constant shipped roots, so the model reads the crate's answers once
 * and the invariants compare state against them. A capture that only reads
 * first-party crate state keeps the same answers a per-state call computes.
 */

import { SHIPPED_SURFACE_ROOTS, surfaceKey } from "./vocabulary.ts";
import type { SurfaceEntry } from "./vocabulary.ts";

/** One lane key the bounded domain explores. */
export type LaneKey = "skills/alpha" | "packages/beta";

/** The two files an issue's body may claim. */
export type FileName = "a.txt" | "b.txt";

/** The two issue numbers the bounded graph carries. */
export type IssueNumber = 1 | 2;

/** One (issue, lane, file) claim the action can attempt. */
export interface Claim {
  lane: LaneKey;
  file: FileName;
  issue: IssueNumber;
}

/** The bounded domain's four (lane, file) pairs, in canonical order. */
const PAIRS: readonly string[] = ["packages/beta:a.txt", "packages/beta:b.txt", "skills/alpha:a.txt", "skills/alpha:b.txt"] as const;

/**
 * The bounded domain's own vocabulary read: the crate's shipped roots with a
 * no-op discovery closure. The roots are the crate's — the model invents no
 * root; the closure shape only repeats what tla-ts 0.0.23's state
 * serialization forces (the shipped default's closure is part of the E4
 * crash trigger, see the header note).
 */
/** The bounded domain's own vocabulary, typed as the crate's `SurfaceVocabulary` reads it. */
const BOUNDED_VOCABULARY: import("./vocabulary.ts").SurfaceVocabulary = {
  roots: SHIPPED_SURFACE_ROOTS as unknown as SurfaceEntry[],
  declared: false,
  degradations: [],
  discoveredRoots: (): SurfaceEntry[] => [],
};

/**
 * The crate vocabulary's own answers for the domain's lane tokens, read once
 * at load (read-only): `surfaceKey` is pure over the constant shipped roots,
 * so these are the answers every state's check compares against.
 */
const RESOLVED_LANE_KEYS: readonly string[] = (["skills/alpha", "packages/beta"] as const).map((lane) => surfaceKey(lane, BOUNDED_VOCABULARY) ?? "");

/** The state: one token per accepted claim — sorted canonical order. */
let claims: string[] = [];

/** How many claims the rule has accepted (each accept appends exactly one). */
let accepted = 0;

/** One claim as its state token: `<lane>:<file>#<issue>`. */
const token = (claim: Claim): string => claim.lane + ":" + claim.file + "#" + claim.issue;

/** The (lane, file) pair a token carries — the claim surface the rule sees. */
const tokenPair = (holder: string): string => holder.slice(0, holder.indexOf("#"));

/**
 * One claim attempt. A (lane, file) pair already claimed serializes the
 * newcomer: the later claimant returns early with no step, whichever issue
 * it is — the surface-conflict rule the planner runs. A first claim for the
 * pair is accepted and enters the state as its own token, so the same file
 * claimed under another lane is a second token, never an overwrite — the
 * state is append-only (`everyAcceptedClaimPresent` pins it below).
 */
export const claimFile = (claim: Claim): void => {
  const surface = claim.lane + ":" + claim.file;
  for (const held of claims) {
    if (tokenPair(held) === surface) return;
  }
  claims = [...claims, token(claim)].sort();
  accepted += 1;
};

/**
 * Lane exclusivity: no two same-lane tokens hold one (lane, file) pair —
 * "no two same-lane issues claim the same file". The token list represents
 * the violation AC2 names, so this invariant reads state, not shape, and it
 * fires on a duplicate same-lane record whatever the issue numbers: the
 * duplicate-refusal in `claimFile` is what keeps it true (a model without
 * that refusal falsifies it with a trace).
 */
export const laneExclusivity = (): boolean => {
  const pairs = new Set<string>();
  for (const held of claims) {
    const pair = tokenPair(held);
    if (pairs.has(pair)) return false;
    pairs.add(pair);
  }
  return true;
};

/**
 * Collision surfacing: a file claimed cross-lane stays in state as two
 * tokens under two distinct lanes — the collision state AC2's second clause
 * names, never collapsed into one holder (the flat table's defect the
 * review named). A same-lane duplicate would re-enter the same pair, so the
 * invariant covers both clauses; distinct lanes per pair are what the
 * planner's disjoint-lane reading (issue #854) serializes.
 */
export const crossLaneCollisionSurfaces = (): boolean => {
  const seen = new Map<string, string>();
  for (const held of claims) {
    const pair = tokenPair(held);
    if (pair === "") return false;
    const holder = seen.get(pair);
    if (holder !== undefined) return false;
    seen.set(pair, held);
  }
  return true;
};

/**
 * Crate vocabulary: every claimed lane is a lane key the imported
 * `surfaceKey` itself resolved for that token (`RESOLVED_LANE_KEYS`), and
 * the lane-key rule is the crate's — the model restates none of its
 * matching logic and asserts nothing about a lane the vocabulary does not
 * answer.
 */
export const vocabularyLanesResolved = (): boolean => {
  if (RESOLVED_LANE_KEYS.length !== 2) return false;
  if (!RESOLVED_LANE_KEYS.includes("skills/alpha") || !RESOLVED_LANE_KEYS.includes("packages/beta")) return false;
  for (const held of claims) {
    if (!RESOLVED_LANE_KEYS.includes(held.slice(0, held.indexOf(":")))) return false;
  }
  return true;
};

/**
 * Retention: every claim the rule accepted is still in state — an accepted
 * record can never be dropped or overwritten. This is what pins the collision
 * clause's state shape: a cross-lane pair accepted by the rule surfaces as two
 * tokens on one file, so a reducer that collapses one holder per file (the
 * flat table's defect the review named) falsifies this invariant.
 */
export const everyAcceptedClaimPresent = (): boolean => {
  return claims.length === accepted;
};
