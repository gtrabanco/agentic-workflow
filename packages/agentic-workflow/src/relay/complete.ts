/**
 * relay/complete.mjs — the Complete-transition packet gate (issue #1016).
 *
 * The detection already exists: `checkPacket` refuses a `Complete` baton with
 * no current review receipt (issue #680). It used to run only when a person
 * ran `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") relay check` after the fact, so a relay could record
 * `State: Complete` with no PR and no receipt while nothing in the execution
 * path noticed. This module is the one owner of the gate the transition itself
 * calls: it reads the proposed `status.md` bytes, runs the same packet check
 * over them (the existing fault vocabulary is the receipt surface — no new
 * fault code) and returns the faults. A non-Complete baton owes nothing here.
 */

import { batonOf, checkPacket, packetPathOf, resolveUnit } from "./Packet.ts";
import type { UnitRef } from "./Packet.ts";

/**
 * Run the packet check over a proposed baton.
 *
 * @param {{ workspace: string, packet: string, statusText: string, catalogPath?: string | null }} input
 * @returns {string[]} the existing `relay check` faults; empty when the
 *   proposed status is not `Complete` or the packet passes.
 */
export function completeTransitionFaults({
  workspace,
  packet,
  statusText,
  catalogPath = null,
}: {
  workspace: string;
  packet: string;
  statusText: string;
  catalogPath?: string | null;
}): string[] {
  if (batonOf(statusText).state !== "Complete") return [];
  const relative = String(packet ?? "").replace(/^\.\//u, "").replace(/\/+$/u, "");
  const slug = relative.split("/").pop();
  let unit: UnitRef;
  try {
    unit = resolveUnit(workspace, slug);
  } catch (error) {
    return [(error as Error | undefined)?.message ?? String(error)];
  }
  const resolved = packetPathOf(workspace, unit, relative);
  const result = checkPacket({
    workspace,
    unit,
    packet: resolved,
    catalogPath,
    statusText,
  }) as { faults: string[] };
  return result.faults;
}
