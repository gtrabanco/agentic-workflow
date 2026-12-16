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
 *     `src/passes/resolve.mjs` turns that tier into a concrete reference along
 *     the fail-closed chain (issue #798).
 *
 * Read-only, host-free and filesystem-free, like `resolve-passes`: the parsed
 * catalog and the two config texts arrive as arguments (D5), so every consumer
 * can be exercised with no session, no disk and no pi. Inheritance is never an
 * outcome: a route that yields no reference is a `PassesError` naming the JSON
 * path, which each caller translates into its own refusal vocabulary.
 */

import { PassesError, resolveTierReference } from "../passes/resolve.mjs";

/**
 * The baton reader is published from here rather than mapped as its own
 * subpath: a host resolving the pending leg reads the baton first and composes
 * the reference second, so one mapped relay surface carries both halves of the
 * seam's read side instead of two specifiers a consumer has to pair by hand.
 * The grammar stays `relay/Packet.mjs`'s — this is a re-export, never a copy.
 */
export { batonOf } from "./Packet.mjs";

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

/** Clip to the session-name budget, by codepoint, never leaving a ragged edge. */
function clipName(value) {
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
export function legTiersOf(catalog) {
  const legs = catalog?.relay?.legs;
  if (legs === undefined || legs === null) return null;
  const tiers = {};
  for (const kind of RELAY_LEG_KINDS) {
    const step = legs[kind]?.step;
    if (typeof step !== "string") throw new PassesError(`catalog: relay leg ${kind} names no step`);
    const tier = catalog?.catalog?.[step]?.budget_tier;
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
export function legKindOf(baton) {
  const state = baton?.state ?? null;
  const phase = baton?.phase ?? null;
  if (state === null || !PENDING_LEG_STATES.includes(state)) return null;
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
export function legReferenceOf({ catalog, kind, globalText = null, projectText = null }) {
  if (!RELAY_LEG_KINDS.includes(kind)) {
    throw new PassesError(`leg kind must be one of ${RELAY_LEG_KINDS.join(", ")}, got ${JSON.stringify(kind)}`);
  }
  const tiers = legTiersOf(catalog);
  if (tiers === null) throw new PassesError(NO_CATALOG_MAPPING);
  const tier = tiers[kind];
  return { kind, tier, ...resolveTierReference({ tier, globalText, projectText }) };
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
export function pendingLegReference({ baton, catalog, globalText = null, projectText = null }) {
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
export function legIdentityOf({ baton, catalog, relayName, packetPath, globalText = null, projectText = null }) {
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
export function refusalOf(error) {
  return error instanceof PassesError ? error.message : null;
}

/** One reference as the block's fixed shape: `tier · model · thinking · source`. */
export function referenceCells(reference) {
  return `tier ${reference.tier} · model ${reference.model} · thinking ${reference.thinking} · source ${reference.source}`;
}
