/**
 * availability.ts — which preferred tools this host actually has (issue #610).
 *
 * S2 of the unit: the interception layer reads availability from the doctor's
 * resolver, never from a second probe. So this module is one thin reading of
 * `findOnPath` — the same exported primitive `agentic-workflow doctor` probes
 * every documented tool with — and nothing else. The carrier (the pi extension)
 * imports the answer; it owns no `PATH` logic of its own.
 *
 * The failure posture is part of the contract: an unreadable `PATH`, or a
 * resolver that throws, reads as **absent**, which stands the carrier down. A
 * convention is never allowed to cost a session the fallback tool it needs.
 */

import { findOnPath } from "../doctor/probes.ts";

/** The preferred tools the shell-tool-choice policy forwards to. */
export const TOOL_CHOICE_TOOLS: readonly string[] = Object.freeze(["rg", "bun"]);

/** The resolver seam a caller may inject (the suite drives it). */
export interface ToolChoiceAvailabilityOptions {
  find?: (name: string) => string | null;
}

/** Which preferred tools this host actually has. */
export interface ToolChoiceAvailability {
  rg: boolean;
  bun: boolean;
}

/**
 * @param options the resolver, injected by the suite
 * @returns the per-tool availability answer
 */
export function resolveToolChoiceAvailability(options: ToolChoiceAvailabilityOptions = {}): ToolChoiceAvailability {
  const find: (name: string) => string | null = options.find ?? findOnPath;
  const has = (name: string): boolean => {
    try {
      return find(name) !== null;
    } catch {
      // An unreadable PATH is an answer: the tool is not usable.
      return false;
    }
  };
  const availability = {} as ToolChoiceAvailability;
  for (const tool of TOOL_CHOICE_TOOLS) availability[tool as keyof ToolChoiceAvailability] = has(tool);
  return availability;
}
