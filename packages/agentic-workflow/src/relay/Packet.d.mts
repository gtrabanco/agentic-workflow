/**
 * Packet.d.mts — the type projection of `relay/Packet.mjs`.
 *
 * Same rule as `tool-choice/policy.d.mts`: the shape of what the module exports,
 * never a second contract. The projection covers the surface a library consumer
 * reads — the baton reader the pi host's dispatch seam needs (issue #863) — and
 * the module stays the owner of every behaviour behind it.
 */

/** The baton's closed state vocabulary (pi-web's Relay runner owns the meaning). */
export declare const BATON_STATES: readonly string[];

/** One baton, as the one reader returns it: `null` for every field it cannot read. */
export interface Baton {
  /** The state, or `null` when it is outside the closed set. */
  state: string | null;
  /** The state line verbatim, for a fault message. */
  stateCell: string;
  /** The leg that last completed, or `null`. */
  lastLeg: string | null;
  /** The leg the baton hands off to, or `null`. */
  nextLeg: string | null;
  /** The `Legs:` cell verbatim. */
  legsCell: string;
  /** The phase cursor: `P<n>`, `done`, or `null`. */
  phase: string | null;
  /** The `Phase:` cell verbatim. */
  phaseCell: string;
  /** The receipt state the `Review:` line records. */
  review: string;
  /** The reviewed head, or `null`. */
  reviewSha: string | null;
  /** The PR url the line records, or `null`. */
  reviewPr: string | null;
  /** The `Review:` cell verbatim. */
  reviewCell: string | null;
}

/** The one reader of the baton's state, leg cursor, phase cursor and receipt line. */
export declare function batonOf(statusText: string | null | undefined): Baton;
