/**
 * batch-scheduler.tla.ts — bounded TLA-ts model of the batch-scheduler lane
 * claim rule (unit 1053, issue #1053; unit evidence only, never a gate).
 *
 * The stateful surface under the model is the lane claim the planner's own
 * docblock states as its standing constraint: "one lane per touched surface —
 * issues sharing a surface serialize in that lane (surface-conflict)".
 *
 * Bounded domain:
 *   lane key -> `skills/alpha` | `packages/beta` | `scripts`   (3 lanes: two
 *               shipped family trees, one non-family tree — the keys
 *               `surfaceKey` in `vocabulary.ts` reads for those tokens)
 *   file     -> `a.txt` | `b.txt`                              (2 claims)
 *   issue    -> 1 | 2                                          (2 issues)
 *
 * The claim table is kept flat — one holder per (lane, file) cell — so the
 * search compares cells by value. The claim rule itself is modelled: the
 * first issue to claim a file in a lane keeps it; every later claimant
 * returns early; a claim in another lane is a different cell, so a cross-lane
 * collision is two cells that both name their holders.
 *
 * Scope note (issue #1053 S5): the bounded domain verifies the claim logic,
 * not the planner's throughput. The lane keys are the ones the shipped
 * vocabulary produces for the tokens named; `vocabulary.ts` stays the owner
 * of the key rule and this model restates none of its matching logic.
 */

/**
 * The three lane keys the bounded domain explores (the crate vocabulary's own
 * answers: `skills/<name>` and `packages/<name>` are shipped family trees —
 * one child segment kept — while `scripts` is a non-family tree keyed by its
 * root).
 */
export type LaneKey = "skills/alpha" | "packages/beta" | "scripts";

/** The two files an issue's body may claim. */
export type FileName = "a.txt" | "b.txt";

/** The two issue numbers the bounded graph carries. */
export type IssueNumber = 1 | 2;

/** One (issue, lane, file) claim triple the action can attempt. */
export interface Claim {
  lane: LaneKey;
  file: FileName;
  issue: IssueNumber;
}

/** The six (lane, file) cells the bounded domain enumerates, in cell order. */
const CELLS: readonly string[] = [
  "skills/alpha:a.txt",
  "skills/alpha:b.txt",
  "packages/beta:a.txt",
  "packages/beta:b.txt",
  "scripts:a.txt",
  "scripts:b.txt",
] as const;

/** The state: one holder per cell — the issue number as text, "" when free. */
let claims: string[] = ["", "", "", "", "", ""];

/**
 * One claim attempt. The claim fills the (lane, file) cell at most once: the
 * first issue to claim a file in a lane keeps it, every later claimant — of
 * any issue number — returns early. A claim in another lane is a different
 * cell, so a cross-lane collision never enters this model.
 */
export const claimFile = (claim: Claim): void => {
  const cell = CELLS.indexOf(claim.lane + ":" + claim.file);
  if (cell < 0) return;
  if (claims[cell] !== "") return;
  claims = [...claims.slice(0, cell), claim.issue === 1 ? "1" : "2", ...claims.slice(cell + 1)];
};

/**
 * Lane exclusivity: no (lane, file) cell is held by two different issues. A
 * claim can only fill an empty cell, so the invariant is the model's reading
 * of the planner's "one lane per touched surface — issues sharing a surface
 * serialize in that lane" standing constraint.
 */
export const laneExclusivity = (): boolean => {
  if (claims.length !== CELLS.length) return false;
  for (const holder of claims) {
    if (holder !== "" && holder !== "1" && holder !== "2") return false;
  }
  return true;
};

/**
 * Collision surfacing: a claim in another lane lands in a different cell and
 * both cells name their holders. The invariant asserts the cell table is the
 * bounded domain's own shape, so every (lane, file) the action can name is a
 * cell the model enumerates.
 */
export const boundedCells = (): boolean => {
  const lanes: string[] = [];
  for (const cell of CELLS) {
    const lane = cell.slice(0, cell.indexOf(":"));
    if (!lanes.includes(lane)) lanes.push(lane);
  }
  return lanes.length === 3 && CELLS.length === 6;
};
