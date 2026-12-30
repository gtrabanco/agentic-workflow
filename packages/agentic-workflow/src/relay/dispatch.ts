/**
 * relay/dispatch.mjs — the ONE owner of "pending leg → concrete reference"
 * (issue #863).
 *
 * The defect this module replaces: the tier reference existed only in a separate
 * command's output (`relay tiers`), so a leg ran on the conductor's own model
 * whenever nobody copied that line into the dispatch call — two legs of the 859
 * relay did exactly that, one at bootstrap and one after a restart. Three
 * surfaces need the same answer (the packet block `relay check` prints, the pi
 * host's `dispatch_relay` seam, and the router's leg tiers), so it lives here
 * once instead of being re-derived by each of them.
 *
 * Two inputs, no discovery:
 *   - the baton's cursor decides *which* leg is pending — `Phase: P<n>` is the
 *     phase this leg starts, `Phase: done` is the leg after the last phase,
 *     which is the coherence review (`legs = phases + 1`). The baton is what a
 *     restarted lane re-reads, so the restart path resolves without re-running
 *     `relay tiers`.
 *   - the catalog's `relay.legs` + `budget_tier` rows decide the tier, and
 *     `src/passes/resolve.ts` turns that tier into a concrete reference along
 *     the fail-closed chain (issue #798).
 *
 * Read-only, host-free and filesystem-free, like `resolve-passes`: the parsed
 * catalog and the two config texts arrive as arguments (D5), so every consumer
 * can be exercised with no session, no disk and no pi. Inheritance is never an
 * outcome: a route that yields no reference is a `PassesError` naming the JSON
 * path, which each caller translates into its own refusal vocabulary.
 */

import fs from "node:fs";

import { normalizeRelayTransport } from "@gtrabanco/agentic-workflow-schema";
import { PassesError, resolveTierReference } from "../passes/resolve.ts";
import { piWebPresent, sessiondEndpoint } from "../runner/pi-web.ts";

/**
 * The baton reader is published from here rather than mapped as its own
 * subpath: a host resolving the pending leg reads the baton first and composes
 * the reference second, so one mapped relay surface carries both halves of the
 * seam's read side instead of two specifiers a consumer has to pair by hand.
 * The grammar stays `relay/Packet.mjs`'s — this is a re-export, never a copy.
 */
export { batonOf } from "./Packet.ts";

export { DISPATCH_SPAN_RE, LEGS_CURSOR_RE } from "./Packet.ts";

export { CLAIM_ROW_RE } from "./Packet.ts";

import { normalizeRelayLeaseTtl } from "@gtrabanco/agentic-workflow-schema";

import { batonOf, CLAIM_ROW_RE } from "./Packet.ts";

/**
 * The product-owned Relay packet root, relative to the workspace. A packet
 * describes a unit, so it lives where the unit lives and outlives any one host's
 * view of it (issue #799 S7). The router re-exports it as `RELAY_ROOT` and the
 * crate's packet walker defaults to it, so the literal has one home.
 */
export const RELAY_PACKET_ROOT = ".agentic-workflow/relays";

/** The legs the catalog maps, in the block's order. */
export const RELAY_LEG_KINDS = Object.freeze(["execute", "coherence-review"]);

/**
 * The baton states that still owe a leg. The closed set is `BATON_STATES`'s,
 * owned by `relay/Packet.mjs`; this module names the two members that carry a
 * pending leg and the crate's suite pins the subset relation, so the projection
 * cannot drift in silence.
 */
export const PENDING_LEG_STATES = Object.freeze(["Draft — awaiting approval", "Active"]);

const NO_CATALOG_MAPPING = "catalog: no relay leg mapping (`relay.legs`) — the leg tiers have one source and it is missing";

/**
 * pi-web's session-name display budget: the width its namer clips to, which
 * our composed leg name shares so every leg stays legible in the picker
 * (issue #963 D8).
 */
export const RELAY_SESSION_NAME_BUDGET = 60;

/**
 * The metadata namespace our sessions carry: pi-web's namespace root (which
 * its Relays panel already scopes on) plus our own `workflow@1` sub-namespace
 * — our fields, versioned independently, never pi-relay's v1 schema (issue
 * #963 D2/S3a).
 */
export const RELAY_IDENTITY_NAMESPACE = "@jmfederico/pi-relay:workflow@1";

/**
 * The receipt's source vocabulary for a resolved transport (issue #963 S4):
 * the resolved transport and the source that decided it are always recorded,
 * so a leg's dispatch receipt never says only `subagent` without saying why.
 */
export const RELAY_TRANSPORT_SOURCE: {
  readonly extension: (name: string) => string;
  readonly bridge: string;
  readonly subagent: string;
  readonly explicit: (transport: string) => string;
} = Object.freeze({
  /** `auto` resolved to a consented extension transport. */
  extension: (name) => `auto: extension ${name}`,
  /** `auto` resolved to the pi-web bridge. */
  bridge: "auto: bridge present",
  /** `auto` resolved to the subagent transport — the fallback that always runs. */
  subagent: "auto: no bridge, no extension transport",
  /** An explicit `relay.transport` value pinned the transport (the probe never ran). */
  explicit: (transport) => `relay.transport: ${transport}`,
});

/**
 * Whether the pi-web bridge transport is available: the session marker is set
 * **and** the session daemon answers on the endpoint PI WEB itself resolves. A
 * marker with no daemon is a degradation beside the transport, never an
 * available bridge — the dispatch would fail before creating a session.
 *
 * @param {Record<string, string | undefined>} env
 * @param {{ home?: string, cwd?: string }} [options]
 * @returns {boolean}
 */
/** The resolved transport, the source that decided it, and any degradations. */
export interface ResolvedTransport {
  readonly transport: string;
  readonly source: string;
  readonly degradations: string[];
}

/** One leg kind's concrete dispatch reference. */
export interface LegReference {
  readonly kind: string;
  readonly tier: string;
  readonly model: string;
  readonly thinking: string;
  readonly source: string;
}

/** The `@jmfederico/pi-relay:workflow@1` sub-namespace record a dispatch carries. */
export interface LegIdentityMetadata {
  readonly namespace: string;
  readonly schema: number;
  readonly packetPath: string;
  readonly relayName: string;
  readonly leg: string | null;
  readonly kind: string;
  readonly tier: string;
  readonly model: string;
  readonly thinking: string;
}

/** One leg's composed identity: the session name and metadata a dispatch carries. */
export interface LegIdentity {
  readonly leg: string | null;
  readonly kind: string;
  readonly tier: string;
  readonly name: string;
  readonly metadata: LegIdentityMetadata;
}

/** The baton fields the pending-leg answer reads. */
export interface BatonView {
  readonly state?: string | null;
  readonly phase?: string | null;
  readonly nextLeg?: string | null;
}

/** One extension transport candidate and its probe. */
export interface ExtensionCandidate {
  readonly name: string;
  readonly canDispatch?: () => boolean;
}

/** The transport resolution inputs. */
export interface ResolveTransportInput {
  readonly transport?: string | null;
  readonly env?: Record<string, string | undefined>;
  readonly extensions?: readonly ExtensionCandidate[];
  readonly home?: string;
  readonly cwd?: string;
}

export function bridgeAvailable(env: Record<string, string | undefined> = process.env, options: { home?: string; cwd?: string } = {}): boolean {
  if (!piWebPresent(env)) return false;
  const endpoint = sessiondEndpoint(env, options);
  // A TCP endpoint is not a file a probe can read: the marker is all a
  // filesystem probe can judge there.
  if (endpoint.kind !== "socket" || endpoint.path === null) return true;
  try {
    return fs.existsSync(endpoint.path);
  } catch {
    return false;
  }
}

/**
 * Resolve one concrete transport for a leg (issue #963 S4/S5, D6). The one
 * owner of the resolution: `relay tiers`, `relay check`, the router addendum
 * and the pi package's dispatch tool all read this answer, so they cannot
 * disagree about which transport a leg runs on.
 *
 * The owner's order (D6) IS `auto`: a consented extension transport first,
 * then the pi-web bridge when running inside pi-web with its daemon answering,
 * then the subagent transport — which is always available (S8: a leg with
 * pi-web absent still runs; `relay: unavailable` is never a dead end for the
 * flow itself). An explicit value skips the probe: `pi-web` with no bridge
 * fails closed named, never a silent fallback to `subagent`.
 *
 * An extension that fails (or answers no to) its probe degrades on the receipt
 * with its reason and the probe falls through to the next source — the
 * degradation is always recorded, never swallowed.
 *
 * @param {{ transport?: string | null, env?: Record<string, string | undefined>, extensions?: Array<{ name: string, canDispatch?: () => boolean }>, home?: string, cwd?: string }} [input]
 * @returns {{ transport: string, source: string, degradations: string[] }}
 * @throws {PassesError} when an explicit transport is unavailable
 */
export function resolveTransport({ transport = null, env = process.env, extensions = [], home = "", cwd = process.cwd() }: ResolveTransportInput = {}): ResolvedTransport {
  // The configured value is the schema package's own normalization: the closed
  // vocabulary is its owner, and an absent or unknown value reads `auto` there.
  const configured = normalizeRelayTransport(transport);
  if (configured !== "auto") {
    if (configured === "pi-web") {
      if (bridgeAvailable(env, { home, cwd })) {
        return { transport: "pi-web", source: RELAY_TRANSPORT_SOURCE.explicit("pi-web"), degradations: [] };
      }
      throw new PassesError(
        "relay.transport: pi-web is unavailable — PI WEB's session dispatch bridge is not present in this session, so the leg cannot dispatch on it; an explicit value pins one transport and never falls back (set relay.transport: auto or subagent)",
      );
    }
    // `subagent` is the shipped fallback transport and is always available.
    return { transport: "subagent", source: RELAY_TRANSPORT_SOURCE.explicit("subagent"), degradations: [] };
  }

  const degradations: string[] = [];
  for (const extension of extensions) {
    try {
      if (extension?.canDispatch?.() === true) {
        return { transport: extension.name, source: RELAY_TRANSPORT_SOURCE.extension(extension.name), degradations };
      }
      degradations.push(`extension ${extension?.name ?? "<unnamed>"} answered no to its dispatch probe`);
    } catch (error) {
      degradations.push(`extension ${extension?.name ?? "<unnamed>"} probe failed: ${(error as Error)?.message ?? String(error)}`);
    }
  }
  if (bridgeAvailable(env, { home, cwd })) {
    return { transport: "pi-web", source: RELAY_TRANSPORT_SOURCE.bridge, degradations };
  }
  if (piWebPresent(env)) {
    const endpoint = sessiondEndpoint(env, { home, cwd });
    degradations.push(
      `pi-web bridge unavailable: PI WEB's session marker is set but no session daemon answers at ${endpoint.endpoint} — falling back to the subagent transport`,
    );
  }
  return { transport: "subagent", source: RELAY_TRANSPORT_SOURCE.subagent, degradations };
}

/** Clip to the session-name budget, by codepoint, never leaving a ragged edge. */
function clipName(value: string): string {
  const characters = [...value];
  return characters.length <= RELAY_SESSION_NAME_BUDGET
    ? value
    : characters.slice(0, RELAY_SESSION_NAME_BUDGET).join("").trimEnd();
}

/**
 * Each leg kind's tier, read from the catalog's `relay.legs` → step →
 * `budget_tier` rows. `null` when the catalog maps no leg; a mapped leg with no
 * step or no tier is a refusal, never a silent cheap default.
 *
 * @param {object} catalog the parsed `catalog.json`
 * @returns {Record<string, "cheap" | "strong"> | null}
 * @throws {PassesError} on a leg with no step, or a step with no tier
 */
/** The catalog fields the leg-tier read touches (all optional — a malformed catalog is a refusal, never a crash). */
interface CatalogLegView {
  readonly relay?: { readonly legs?: Readonly<Record<string, { readonly step?: unknown } | undefined>> };
  readonly catalog?: Readonly<Record<string, { readonly budget_tier?: unknown } | undefined>>;
}

export function legTiersOf(catalog: unknown): Record<string, string> | null {
  const c = (catalog ?? null) as CatalogLegView | null;
  const legs = c?.relay?.legs;
  if (legs === undefined || legs === null) return null;
  const tiers: Record<string, string> = {};
  for (const kind of RELAY_LEG_KINDS) {
    const step = legs[kind]?.step;
    if (typeof step !== "string") throw new PassesError(`catalog: relay leg ${kind} names no step`);
    const tier = c?.catalog?.[step]?.budget_tier;
    if (tier !== "cheap" && tier !== "strong") {
      throw new PassesError(`catalog: step ${step} has no budget_tier (expected cheap or strong)`);
    }
    tiers[kind] = tier;
  }
  return tiers;
}

/**
 * Which leg the baton has pending: the coherence review once the phase cursor
 * reads `done`, an execution leg while it names a phase, and nothing at all when
 * the relay is complete, help-blocked or the cursor is unreadable.
 *
 * @param {{ state?: string | null, phase?: string | null }} baton the fields
 *   `batonOf` read
 * @returns {"execute" | "coherence-review" | null}
 */
export function legKindOf(baton: BatonView | null | undefined): "execute" | "coherence-review" | null {
  const state = baton?.state ?? null;
  const phase = baton?.phase ?? null;
  if (state === null || !(PENDING_LEG_STATES as readonly string[]).includes(state)) return null;
  if (phase === null) return null;
  return phase === "done" ? "coherence-review" : "execute";
}

/**
 * One leg kind's concrete dispatch reference. The tier names its route; the
 * route's model **is** the leg's reference, its thinking level the flag the
 * dispatch sets, and `source` the route it resolved from (issue #798).
 *
 * @param {{ catalog: object, kind: string, globalText?: string | null, projectText?: string | null }} input
 * @returns {{ kind: string, tier: string, model: string, thinking: string, source: string }}
 * @throws {PassesError} when the catalog maps no leg, or the tier's route holds
 *   no reference to dispatch with
 */
export function legReferenceOf({
  catalog,
  kind,
  globalText = null,
  projectText = null,
}: { catalog: unknown; kind: string; globalText?: string | null; projectText?: string | null }): LegReference {
  if (!(RELAY_LEG_KINDS as readonly string[]).includes(kind)) {
    throw new PassesError(`leg kind must be one of ${RELAY_LEG_KINDS.join(", ")}, got ${JSON.stringify(kind)}`);
  }
  const tiers = legTiersOf(catalog);
  if (tiers === null) throw new PassesError(NO_CATALOG_MAPPING);
  const tier = tiers[kind];
  return { kind, tier, ...(resolveTierReference({ tier, globalText, projectText }) as Omit<LegReference, "kind" | "tier">) };
}

/**
 * The pending leg's reference — the question `relay check`, the host seam and
 * the router all ask. `null` when no leg is pending (the baton is complete,
 * blocked, in an unreadable state, or its cursor is missing).
 *
 * @param {{ baton: { state?: string | null, phase?: string | null }, catalog: object, globalText?: string | null, projectText?: string | null }} input
 * @returns {{ kind: string, tier: string, model: string, thinking: string, source: string } | null}
 * @throws {PassesError} when a leg is pending and its route yields no reference
 */
export function pendingLegReference({
  baton,
  catalog,
  globalText = null,
  projectText = null,
}: { baton: BatonView | null | undefined; catalog: unknown; globalText?: string | null; projectText?: string | null }): LegReference | null {
  const kind = legKindOf(baton);
  if (kind === null) return null;
  return legReferenceOf({ catalog, kind, globalText, projectText });
}

/**
 * One leg's composed identity — the one owner of the session name and metadata
 * a dispatched leg carries (issue #963 S2/D8). `leg` is the baton's next leg
 * cursor, `kind`/`tier` the resolved leg kind and its catalog tier, the name
 * `Leg <leg> (<kind> · <tier>) – Relay <name>` clipped to the 60-char
 * session-name budget, and `metadata` the `@jmfederico/pi-relay:workflow@1`
 * sub-namespace record. The tier resolves through `pendingLegReference`, so
 * the identity and the dispatch reference share one source and cannot drift.
 *
 * @param {{ baton: { state?: string | null, phase?: string | null, nextLeg?: string | null }, catalog: object, relayName: string, packetPath: string, globalText?: string | null, projectText?: string | null }} input
 * @returns {{ leg: string, kind: string, tier: string, name: string, metadata: object } | null}
 * @throws {PassesError} when a leg is pending and its route yields no reference
 */
export function legIdentityOf({
  baton,
  catalog,
  relayName,
  packetPath,
  globalText = null,
  projectText = null,
}: {
  baton: BatonView | null | undefined;
  catalog: unknown;
  relayName: string;
  packetPath: string;
  globalText?: string | null;
  projectText?: string | null;
}): LegIdentity | null {
  const reference = pendingLegReference({ baton, catalog, globalText, projectText });
  if (reference === null) return null;
  const leg = baton?.nextLeg ?? null;
  const name = clipName(`Leg ${leg} (${reference.kind} · ${reference.tier}) – Relay ${relayName}`);
  return {
    leg,
    kind: reference.kind,
    tier: reference.tier,
    name,
    metadata: {
      namespace: RELAY_IDENTITY_NAMESPACE,
      schema: 1,
      packetPath,
      relayName,
      leg,
      kind: reference.kind,
      tier: reference.tier,
      model: reference.model,
      thinking: reference.thinking,
    },
  };
}

/**
 * The message a resolution failure carries, or `null` when the error is not one.
 * Callers translate it into their own refusal vocabulary instead of importing
 * the chain's error class — one owner of how a failure reads, three consumers.
 */
export function refusalOf(error: unknown): string | null {
  return error instanceof PassesError ? error.message : null;
}

/** One reference as the block's fixed shape: `tier · model · thinking · source`. */
export function referenceCells(reference: LegReference): string {
  return `tier ${reference.tier} · model ${reference.model} · thinking ${reference.thinking} · source ${reference.source}`;
}

/**
 * The dispatch cursor's typed refusal (issue #1161, S1): a re-dispatch over a
 * live cursor names the holder and the repair instead of overwriting it — the
 * defect the audit recorded was two sessions on one checkout, never a cursor
 * that briefly disagreed. `override` is the owner's recorded `--force`.
 */
export class DispatchCursorRefusal extends PassesError {
  readonly holder: { readonly session: string; readonly transport: string };
  constructor(holder: { readonly session: string; readonly transport: string }) {
    super(
      `relay cursor: leg is already dispatched (session ${holder.session} · transport ${holder.transport}) — ` +
        "the single-writer rule keeps one holder per checkout; wait for that session, or pass the owner's `--force` override to replace it and record the decision",
    );
    this.name = "DispatchCursorRefusal";
    this.holder = holder;
  }
}

/**
 * The dispatch seam's write half (issue #1161, S1): marks the pending leg
 * dispatched by appending the transport-typed span behind the leg arrow.
 *
 * The write is idempotent for the same dispatch (same leg, session and
 * transport re-composes the identical baton), refuses a live cursor with a
 * typed `DispatchCursorRefusal` naming its holder, and passes only over the
 * owner's recorded override — which replaces the span and sets `override` on
 * the result so the decision is durable, never silent.
 */
export function markDispatched({
  statusText,
  leg,
  session,
  transport,
  force = false,
}: {
  statusText: string;
  leg: string;
  session: string;
  transport: string;
  force?: boolean;
}): { statusText: string; override: boolean } {
  const baton = batonOf(statusText);
  if (baton.lastLeg === null || baton.nextLeg === null) {
    throw new PassesError("relay cursor: the baton carries no readable `Legs: <leg> → <leg>` cursor to mark dispatched");
  }
  if (baton.nextLeg !== leg) {
    throw new PassesError(
      `relay cursor: the baton's pending leg is ${baton.nextLeg} — dispatching leg ${leg} over it would rewrite the cursor`,
    );
  }
  if (baton.session !== null && baton.transport !== null) {
    if (baton.session === session && baton.transport === transport) return { statusText, override: false };
    if (!force) throw new DispatchCursorRefusal({ session: baton.session, transport: baton.transport });
  }
  const cursor = `${baton.lastLeg} → ${baton.nextLeg}`;
  const span = `${cursor} · dispatched (session ${session} · transport ${transport})`;
  const line = `Legs: ${span}`;
  const replaced = statusText.replace(/^Legs:[ \t]*.*$/mu, () => line);
  if (replaced === statusText) {
    throw new PassesError("relay cursor: the baton carries no `Legs:` line to write the dispatch span into");
  }
  return { statusText: replaced, override: force && baton.session !== null };
}

/**
 * The checkout lease's typed refusal (issue #1161, S5): a live `Claims:` row is
 * held by another session — the lease names the holder and the repair instead
 * of reclaiming silently. A claim older than the TTL reads as stale and is
 * reclaimed with the previous holder named on the receipt (`reclaimedFrom`).
 */
export class CheckoutLeaseRefusal extends PassesError {
  readonly holder: { readonly session: string; readonly leg: string; readonly claimedAt: string };
  constructor(holder: { readonly session: string; readonly leg: string; readonly claimedAt: string }) {
    super(
      `relay lease: checkout is claimed by session ${holder.session} (leg ${holder.leg} · claimed ${holder.claimedAt}) — ` +
        "the single-writer-per-checkout rule keeps one holder per tree; wait for that holder or reclaim once the claim is older than the stale-lease TTL (`relay.leaseTtl`)",
    );
    this.name = "CheckoutLeaseRefusal";
    this.holder = holder;
  }
}

/**
 * The checkout lease's write half (issue #1161, S5): writes the `Claims:` row
 * and the dispatched cursor together for the holder session, so the baton's
 * lease and its dispatched span name the same holder. A claim older than
 * `ttlSeconds` (the configured `relay.leaseTtl`, default 900 s) reads as stale
 * and is reclaimed — the previous holder is named in `reclaimedFrom`, never
 * dropped silently. A live claim held by another session refuses typed with
 * `CheckoutLeaseRefusal`; the same holder re-claiming is idempotent (the claim
 * and its timestamp stay byte-identical).
 */
export function claimLease({
  statusText,
  leg,
  session,
  transport,
  now = new Date(),
  ttlSeconds = normalizeRelayLeaseTtl(undefined),
  force = false,
}: {
  statusText: string;
  leg: string;
  session: string;
  transport: string;
  now?: Date;
  ttlSeconds?: number;
  force?: boolean;
}): { statusText: string; reclaimedFrom: string | null; override: boolean } {
  const baton = batonOf(statusText);
  const claimedAt = now.toISOString().replace(/\.\d{3}Z$/u, "Z");
  let reclaimedFrom: string | null = null;
  let override = false;
  if (baton.claim !== null) {
    if (baton.claim.session === session) {
      // The same holder re-claiming is idempotent: keep the original instant.
      return { statusText, reclaimedFrom: null, override: false };
    }
    const claimedMs = Date.parse(baton.claim.claimedAt.replace(/Z$/u, "+00:00"));
    const ageSeconds = Math.floor((now.getTime() - claimedMs) / 1000);
    const stale = Number.isNaN(ageSeconds) || ageSeconds > ttlSeconds;
    if (!stale && !force) throw new CheckoutLeaseRefusal({ session: baton.claim.session, leg: baton.claim.leg, claimedAt: baton.claim.claimedAt });
    reclaimedFrom = baton.claim.session;
    override = force && !stale;
  }
  const row = `Claims: ${session} holds leg ${leg} · claimed ${claimedAt}`;
  const withClaim = CLAIM_ROW_RE.test(statusText)
    ? statusText.replace(CLAIM_ROW_RE, () => row)
    : `${statusText.replace(/\n*$/u, "\n")}${row}\n`;
  const marked = markDispatched({ statusText: withClaim, leg, session, transport, force: true });
  return { statusText: marked.statusText, reclaimedFrom, override };
}
