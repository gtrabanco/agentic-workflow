/**
 * relay-dispatch.ts — the `dispatch_relay` seam's decision half (issue #863).
 *
 * The defect this closes: the tier reference reached the dispatch call only when
 * the conductor copied it out of `relay tiers`' block, so two legs of the 859
 * relay ran on the conductor's own model — one at bootstrap, one after a lane
 * restart that never re-ran `tiers`. Pi's `tool_call` event fires before a tool
 * executes and `event.input` is mutable there, so the reference can be applied
 * where the call is made instead of being remembered.
 *
 * This module is the **decision only**: it is pure, takes the resolution as an
 * injected function, and decides one of three things —
 *
 *   - `pass`: not this tool, an incomplete call, an operator who supplied both
 *     values, or a Relay packet this workflow does not own;
 *   - `fill`: the two fields the caller omitted, from the one crate owner
 *     (`relay/dispatch.mjs`), never overwriting what the operator set;
 *   - `block`: a workflow packet whose tier resolves no reference. The refusal is
 *     the point — the alternative is the inheritance this unit exists to remove —
 *     and the operator's own `model`/`thinkingLevel` stays the escape hatch.
 *
 * It never touches pi-web's human-consent gate, never writes a file, and never
 * edits the call: the wiring applies the patch, so the write is one place.
 */

/** The tool pi-web's relays package registers; this seam fills two of its fields. */
export const RELAY_DISPATCH_TOOL = "dispatch_relay";

/** One concrete dispatch reference. `thinkingLevel` is absent when the tier reads `inherit`. */
export interface RelayDispatchReference {
  model: string;
  thinkingLevel?: string;
}

/**
 * What the caller resolved for one pending leg:
 *   - `reference` — a concrete `provider/modelId` and, when the tier names one,
 *     its thinking level;
 *   - `not-applicable` — nothing to fill, with the reason as machine data;
 *   - `refused` — a workflow packet whose route yields no reference.
 */
export type RelayResolution =
  | { kind: "reference"; reference: RelayDispatchReference }
  | { kind: "not-applicable"; reason: string }
  | { kind: "refused"; reason: string };

/** The seam's verdict for one `tool_call` event. */
export type RelayDispatchDecision =
  | { kind: "pass"; reason: string }
  | { kind: "fill"; patch: { model?: string; thinkingLevel?: string } }
  | { kind: "block"; reason: string };

/** One tool call as the seam sees it: the event's tool, its mutable input, the session's project. */
export interface RelayDispatchCall {
  toolName: string;
  input: Record<string, unknown>;
  cwd: string;
  projectTrusted: boolean;
}

/** What the wiring exposes to the extension entry. */
export interface RelayDispatchSeam {
  onToolCall(call: RelayDispatchCall): RelayDispatchDecision;
}

const text = (value: unknown): string | undefined => (typeof value === "string" && value !== "" ? value : undefined);

/**
 * Decide what happens to one tool call.
 *
 * @param call the event's tool name, its mutable input and the session context
 * @param resolve the pending leg's resolution; called only for a
 *   `dispatch_relay` call whose caller omitted at least one of the two fields
 */
export function decideRelayDispatch(
  call: RelayDispatchCall,
  resolve: (args: { packet: string; leg: string }) => RelayResolution,
): RelayDispatchDecision {
  if (call.toolName !== RELAY_DISPATCH_TOOL) return { kind: "pass", reason: "not-this-tool" };
  const packet = text(call.input.packet);
  const leg = text(call.input.leg);
  // An incomplete call is pi's schema's business, never this seam's: it fills
  // nothing it cannot name.
  if (packet === undefined || leg === undefined) return { kind: "pass", reason: "incomplete-call" };
  // An operator who supplied both values has answered the question this seam
  // exists to answer.
  if (call.input.model !== undefined && call.input.thinkingLevel !== undefined) {
    return { kind: "pass", reason: "operator-complete" };
  }

  const resolution = resolve({ packet, leg });
  if (resolution.kind === "not-applicable") return { kind: "pass", reason: resolution.reason };
  if (resolution.kind === "refused") return { kind: "block", reason: resolution.reason };

  const patch: { model?: string; thinkingLevel?: string } = {};
  // Per field (D4): the operator's instruction wins where it was given, and an
  // omitted field comes from the tier the leg is declared to run on.
  if (call.input.model === undefined) patch.model = resolution.reference.model;
  if (call.input.thinkingLevel === undefined && resolution.reference.thinkingLevel !== undefined) {
    patch.thinkingLevel = resolution.reference.thinkingLevel;
  }
  return Object.keys(patch).length === 0 ? { kind: "pass", reason: "operator-complete" } : { kind: "fill", patch };
}
