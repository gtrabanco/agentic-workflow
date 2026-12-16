/**
 * dispatch.d.mts — the type projection of `relay/dispatch.mjs` (issue #863).
 *
 * Same rule as `tool-choice/policy.d.mts`: a projection of what the module
 * exports, kept beside it for the package that consumes it as a library — the pi
 * host's `dispatch_relay` seam — never a second contract. The module itself owns
 * the behaviour; this file only says what a typed consumer sees.
 */

/** The legs the catalog maps: the execution leg and the coherence review. */
export declare const RELAY_LEG_KINDS: readonly string[];

/** The baton states that still owe a leg — a projection of `BATON_STATES`. */
export declare const PENDING_LEG_STATES: readonly string[];

/** The product-owned Relay packet root, relative to the workspace. */
export declare const RELAY_PACKET_ROOT: string;

/** pi-web's session-name display budget (`Leg <n> (<kind> · <tier>) – Relay <name>`). */
export declare const RELAY_SESSION_NAME_BUDGET: number;

/** The `@jmfederico/pi-relay:workflow@1` metadata namespace our sessions carry. */
export declare const RELAY_IDENTITY_NAMESPACE: string;

/** The receipt's source vocabulary for a resolved transport (issue #963 S4). */
export declare const RELAY_TRANSPORT_SOURCE: {
  extension: (name: string) => string;
  bridge: string;
  subagent: string;
  explicit: (transport: string) => string;
};

/** Whether the pi-web bridge transport is available in this environment. */
export declare function bridgeAvailable(
  env?: Record<string, string | undefined>,
  options?: { home?: string; cwd?: string },
): boolean;

/** The resolved transport plus the source that decided it and any degradations. */
export interface ResolvedTransport {
  transport: string;
  source: string;
  degradations: string[];
}

/** Resolve one concrete transport for a leg (issue #963 S4/S5, D6). */
export declare function resolveTransport(input?: {
  transport?: string | null;
  env?: Record<string, string | undefined>;
  extensions?: Array<{ name: string; canDispatch?: () => boolean }>;
  home?: string;
  cwd?: string;
}): ResolvedTransport;

/** One leg's composed identity: the session name and metadata a dispatch carries. */
export interface LegIdentity {
  /** The baton's next-leg cursor. */
  leg: string | null;
  /** The leg kind the cursor named. */
  kind: string;
  /** The catalog's `budget_tier` for that kind. */
  tier: string;
  /** `Leg <n> (<kind> · <tier>) – Relay <name>`, clipped to the 60-char budget. */
  name: string;
  /** The `@jmfederico/pi-relay:workflow@1` sub-namespace record. */
  metadata: {
    namespace: string;
    schema: number;
    packetPath: string;
    relayName: string;
    leg: string | null;
    kind: string;
    tier: string;
    model: string;
    thinking: string;
  };
}

/** One leg's resolved dispatch reference. */
export interface LegReference {
  /** The leg kind the cursor named. */
  kind: string;
  /** The catalog's `budget_tier` for that kind: `cheap` or `strong`. */
  tier: string;
  /** The concrete `provider/modelId` the tier's route holds. */
  model: string;
  /** The level the dispatch sets, or `inherit` — the flag it then omits. */
  thinking: string;
  /** The route the reference resolved from, e.g. `commands.execute-phase`. */
  source: string;
}

/** Each leg kind's tier, or `null` when the catalog maps no leg at all. */
export declare function legTiersOf(catalog: unknown): Record<string, string> | null;

/** Which leg the baton has pending, or `null` when none is. */
export declare function legKindOf(baton: { state?: string | null; phase?: string | null } | null): string | null;

/** One leg kind's concrete dispatch reference. */
export declare function legReferenceOf(input: {
  catalog: unknown;
  kind: string;
  globalText?: string | null;
  projectText?: string | null;
}): LegReference;

/** The pending leg's reference, or `null` when the baton owes no leg. */
export declare function pendingLegReference(input: {
  baton: { state?: string | null; phase?: string | null } | null;
  catalog: unknown;
  globalText?: string | null;
  projectText?: string | null;
}): LegReference | null;

/** One leg's composed identity, or `null` when the baton owes no leg. */
export declare function legIdentityOf(input: {
  baton: { state?: string | null; phase?: string | null; nextLeg?: string | null } | null;
  catalog: unknown;
  relayName: string;
  packetPath: string;
  globalText?: string | null;
  projectText?: string | null;
}): LegIdentity | null;

/** The message a resolution failure carries, or `null` when it is not one. */
export declare function refusalOf(error: unknown): string | null;

/** One reference as the block's fixed shape: `tier · model · thinking · source`. */
export declare function referenceCells(reference: LegReference): string;

/**
 * The baton read the pending-leg resolution starts from, re-exported so the
 * seam's whole read side answers one mapped subpath. The grammar is
 * `relay/Packet.d.mts`'s `batonOf`; this line only publishes it here.
 */
export { batonOf } from "./Packet.mjs";
