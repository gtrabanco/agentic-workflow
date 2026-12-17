/**
 * complete.d.mts — the type projection of `relay/complete.mjs` (issue #1016).
 *
 * One function: the Complete-transition gate the pi package's write-time guard
 * calls instead of re-deriving the packet's fault vocabulary.
 */

import type { Baton } from "./Packet.mjs";

/** The Complete-transition packet gate over a proposed `status.md`. */
export declare function completeTransitionFaults(input: {
  workspace: string;
  packet: string;
  statusText: string;
  catalogPath?: string | null;
}): string[];

export type { Baton };
