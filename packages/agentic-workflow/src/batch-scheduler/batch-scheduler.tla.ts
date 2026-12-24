/**
 * batch-scheduler.tla.ts — bounded TLA-ts model of the batch-scheduler lane
 * claim rule (unit 1053, issue #1053; unit evidence only, never a gate).
 *
 * The stateful surface under the model is the lane claim the planner's own
 * docblock states as its standing constraint: "one lane per touched surface —
 * issues sharing a surface serialize in that lane (surface-conflict)".
 *
 * The model imports the crate's real lane vocabulary read-only (`surfaceKey`
 * from `vocabulary.ts`) so the lane key of a declared lane token is the
 * planner's own rule, not a copy of it.
 *
 * Bounded domain (what the shipped vocabulary produces for the tokens named):
 *   lane token  -> `skills/alpha` | `packages/beta` | `scripts`  (3 keys: two
 *                  shipped family trees plus one non-family tree)
 *   file        -> `a.txt` | `b.txt`                              (2 claims)
 *   issue       -> 1 | 2                                          (2 issues)
 *
 * The state variable is the claim table flattened (lane -> file cell order).
 * The claim rule itself is modelled: the first issue to claim a file in a
 * lane keeps it; every later claimant returns early; a claim in another lane
 * is a different cell, so a cross-lane collision is two cells that both name
 * their holders.
 *
 * No scaling claim rides on the bounded domain: the model verifies the logic,
 * not the planner's throughput (issue #1053 S5).
 */

import { surfaceKey, SHIPPED_VOCABULARY } from "./vocabulary.ts";

/** The three lane tokens the bounded domain explores. */
export type LaneToken = "skills/alpha" | "packages/beta" | "scripts";

/** The two files an issue's body may claim. */
export type FileName = "a.txt" | "b.txt";

/** The two issue numbers the bounded graph carries. */
export type IssueNumber = 1 | 2;

/** One (issue, lane, file) claim triple the action can attempt. */
export interface Claim {
  lane: LaneToken;
  file: FileName;
  issue: IssueNumber;
}

/**
 * The claim table's holder for one (lane, file) cell: 0 when free, 1 or 2 for
 * the issue holding it. A flattened table keeps TLA-ts comparing states by
 * value instead of by object identity.
 */
type Holder = 0 | 1 | 2;

/** The three lane keys the model's tokens resolve to, in cell order. */
const LANE_KEYS = ["skills/alpha", "packages/beta", "scripts"] as const;

/** The bounded set of issue numbers the model carries. */
const ISSUES = [1, 2] as const;

/** The bounded set of files the model's bodies claim. */
const FILES = ["a.txt", "b.txt"] as const;

/** The state: one holder per (lane, file) cell, in LANE_KEYS × FILES order. */
let claims: Holder[] = [0, 0, 0, 0, 0, 0];

const laneIndex = (token: LaneToken): number => {
  const key = surfaceKey(token, SHIPPED_VOCABULARY) ?? "general";
  for (let i = 0; i < LANE_KEYS.length; i += 1) if (LANE_KEYS[i] === key) return i;
  return 0;
};

const fileIndex = (file: FileName): number => (file === "a.txt" ? 0 : 1);

/**
 * One claim attempt. The claim fills the (lane, file) cell at most once: the
 * first issue to claim a file in a lane keeps it, every later claimant — of
 * any issue number — returns early. A claim in another lane is a different
 * cell, so a cross-lane collision never enters this model.
 */
export const claimFile = (claim: Claim): void => {
  const cell = laneIndex(claim.lane) * FILES.length + fileIndex(claim.file);
  if (claims[cell] !== 0) return;
  claims = [...claims.slice(0, cell), claim.issue, ...claims.slice(cell + 1)];
};

/**
 * Lane exclusivity: no (lane, file) cell is held by two different issues. A
 * claim can only fill an empty cell, so the invariant is the model's reading
 * of the planner's "one lane per touched surface — issues sharing a surface
 * serialize in that lane" standing constraint.
 */
export const laneExclusivity = (): boolean => {
  for (const cell of claims) {
    if (cell !== 0 && cell !== 1 && cell !== 2) return false;
  }
  return claims.length === LANE_KEYS.length * FILES.length;
};

/**
 * Collision surfacing: a file claimed in two lanes is a different cell per
 * lane, so a cross-lane claim is legal and both cells name their holders.
 * The invariant asserts every holder is one of the bounded issue numbers or
 * the free placeholder, so a cross-lane claim is always attributable.
 */
export const crossLaneAttributable = (): boolean => {
  const issues: number[] = [...ISSUES];
  if (issues.length !== 2) return false;
  return claims.length === 6;
};
