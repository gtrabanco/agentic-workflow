/**
 * ceremony-profile.ts — the runtime half of the `ceremony-profile@1` contract
 * (issue #436) for the plain-`.mjs` dispatch path.
 *
 * The canonical machine contract lives in the schema package
 * (`packages/agentic-workflow-schema/src/ceremony-profile.ts`), and this module
 * imports every vocabulary the contract names — the contract id, the piece,
 * adoption, review-surface and refusal sets — instead of restating them (owner:
 * `vocabulary-residency@1`). What stays here is the *reader*: a plain `.mjs`
 * parser for the block, which the dispatch path reaches without TypeScript. The
 * router corpus (`packages/agentic-workflow/test/ceremony-profile.test.mjs`) pins the dispatch.
 *
 * **Anti-gaming is code, not discipline**: the vocabularies are closed and the
 * reader refuses instead of reading optimistically, so a profile can only
 * narrow ceremony relative to the catalog default. An absent block is a
 * degradation, never an error (`null` — no profile declared, the catalog
 * default stands); a present-but-wrong block is a typed refusal set.
 */

import {
  CEREMONY_PROFILE_ADOPTIONS,
  CEREMONY_PROFILE_CONTRACT_ID,
  CEREMONY_PROFILE_PIECES,
  CEREMONY_PROFILE_REFUSALS,
  CEREMONY_REVIEW_SURFACES,
  MODEL_CAPABILITIES,
  MODEL_CAPABILITY_ROLE_FLOORS,
} from "@gtrabanco/agentic-workflow-schema";
import type {
  CeremonyProfile,
  CeremonyProfileAdoption,
  CeremonyProfilePiece,
  CeremonyProfileRefusal,
  CeremonyProfileRefusalDetail,
  CeremonyProfileResult,
  CeremonyReviewSurface,
  ModelCapability,
} from "@gtrabanco/agentic-workflow-schema";

/** The capability matrix the caller may declare in a profile: the two role
 *  lists, each absent when the profile does not override the role floor. */
export interface CapabilityDeclaration {
  executorCapability?: readonly ModelCapability[] | null;
  reviewerCapability?: readonly ModelCapability[] | null;
}

/** The roles a capability class clears (`cleared`) and does not (`declined`). */
export interface CapabilityRoles {
  cleared: Set<string>;
  declined: Set<string>;
}

export type {
  CeremonyProfile,
  CeremonyProfileAdoption,
  CeremonyProfileRefusal,
  CeremonyProfileRefusalDetail,
  CeremonyProfileResult,
};

/** The contract id, the piece, adoption, review-surface, refusal and capability
 *  sets — the schema package's published consts, re-exported under the names
 *  this crate's dispatch and its callers use. */
export {
  CEREMONY_PROFILE_ADOPTIONS,
  CEREMONY_PROFILE_CONTRACT_ID,
  CEREMONY_PROFILE_PIECES,
  CEREMONY_PROFILE_REFUSALS,
  CEREMONY_REVIEW_SURFACES,
  MODEL_CAPABILITIES,
  MODEL_CAPABILITY_ROLE_FLOORS,
};

/** The rank a capability class holds in the closed vocabulary (ascending).
 *  Returns -1 for a value outside the vocabulary — the caller treats that as
 *  the fail-closed unknown class (keep the full ceremony). */
export function capabilityRank(capability: string): number {
  return (MODEL_CAPABILITIES as readonly string[]).indexOf(capability);
}

/** The ceremony roles a declared capability class clears, given the profile's
 *  own role×capability matrix (the explicit `executor-capability` /
 *  `reviewer-capability` lists when declared) and the published role floors
 *  otherwise. A role the class is granted keeps its ceremony; a role it is not
 *  granted is declined. An unknown class (outside the vocabulary) grants
 *  nothing and therefore declines nothing — fail-closed to the full ceremony. */
export function capabilityRoles(capability: string, profile: CapabilityDeclaration = {}): CapabilityRoles {
  const rank = capabilityRank(capability);
  if (rank < 0) return { cleared: new Set(), declined: new Set() };
  const declared: Record<string, readonly ModelCapability[] | null> = {
    executor: profile.executorCapability ?? null,
    reviewer: profile.reviewerCapability ?? null,
  };
  const cleared = new Set<string>();
  const declined = new Set<string>();
  for (const role of Object.keys(MODEL_CAPABILITY_ROLE_FLOORS)) {
    const allowed = declared[role];
    const granted = allowed === null ? rank >= capabilityRank(MODEL_CAPABILITY_ROLE_FLOORS[role as keyof typeof MODEL_CAPABILITY_ROLE_FLOORS]) : allowed.includes(capability as ModelCapability);
    if (granted) cleared.add(role);
    else declined.add(role);
  }
  return { cleared, declined };
}

const MARKER_PREFIX = "ceremony-profile@";
const LINE = /^([a-zA-Z][a-zA-Z-]*):\s*(.*)$/u;
const LIST_SEPARATOR = /\s*,\s*/u;
const NONE = "none";

const FENCE_OPEN = /^\s*(`{3,}|~{3,})/u;

function fenceOpener(line: string): string | null {
  const open = FENCE_OPEN.exec(line);
  if (!open) return null;
  const marker = open[1];
  const rest = line.trimEnd().slice(marker.length);
  if (marker[0] === "`" && rest.includes("`")) return null;
  return marker;
}

function isFenceClose(line: string, marker: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.startsWith(marker[0].repeat(marker.length))) return false;
  return trimmed === marker[0].repeat(trimmed.length);
}

function refusal(reason: CeremonyProfileRefusal, detail: string): CeremonyProfileRefusalDetail {
  return { reason, detail };
}

function isPiece(value: unknown): value is CeremonyProfilePiece {
  return (CEREMONY_PROFILE_PIECES as readonly unknown[]).includes(value);
}

function isSurface(value: string): value is CeremonyReviewSurface {
  return (CEREMONY_REVIEW_SURFACES as readonly string[]).includes(value);
}

function isCapability(value: string): value is ModelCapability {
  return (MODEL_CAPABILITIES as readonly string[]).includes(value);
}

const CAPABILITY_KEYS: readonly string[] = ["model-capability", "executor-capability", "reviewer-capability"];

/**
 * Extract the first fenced block whose first non-empty line carries the
 * `ceremony-profile@` marker. `null` when none matches; typed refusals when
 * the version token is not the contract's.
 */
type ExtractedBlock =
  | { version: string; body: string[] }
  | { refusals: CeremonyProfileRefusalDetail[] };

function extractProfileBlock(doc: string): ExtractedBlock | null {
  const lines = doc.split("\n");
  let fence = null;
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (fence === null) {
      const opener = fenceOpener(line);
      if (opener) fence = opener;
      continue;
    }
    if (fence !== null && isFenceClose(line, fence)) {
      fence = null;
      continue;
    }
    const trimmed = line.trim();
    if (!trimmed.startsWith(MARKER_PREFIX)) continue;
    const version = trimmed.slice(MARKER_PREFIX.length).trim();
    const body = [];
    for (let cursor = index + 1; cursor < lines.length; cursor += 1) {
      if (isFenceClose(lines[cursor], fence)) break;
      body.push(lines[cursor]);
    }
    if (version !== CEREMONY_PROFILE_CONTRACT_ID.slice(MARKER_PREFIX.length)) {
      return {
        refusals: [refusal("bad-contract-id", `expected ${CEREMONY_PROFILE_CONTRACT_ID}, found ${MARKER_PREFIX}${version || "<empty>"}`)],
      };
    }
    return { version, body };
  }
  return null;
}

/**
 * Read the ceremony profile from a document's text — same contract as the
 * schema package's `readCeremonyProfile`. `null` when no block is present; a
 * typed refusal set when a block is present but wrong; the parsed profile
 * otherwise.
 */
export function readCeremonyProfile(doc: string): CeremonyProfileResult | null {
  const extracted = extractProfileBlock(doc);
  if (extracted === null) return null;
  if ("refusals" in extracted) return { ok: false, refusals: extracted.refusals };

  const refusals: CeremonyProfileRefusalDetail[] = [];
  const adoption: Partial<Record<CeremonyProfilePiece, CeremonyProfileAdoption>> = {};
  let reviewPasses: CeremonyReviewSurface[] | null = null;
  let modelCapability: ModelCapability | null = null;
  let executorCapability: ModelCapability[] | null = null;
  let reviewerCapability: ModelCapability[] | null = null;

  for (const raw of extracted.body) {
    const line = raw.trim();
    if (line === "" || line.startsWith("#")) continue;
    const match = LINE.exec(line);
    if (!match) {
      refusals.push(refusal("malformed-line", line));
      continue;
    }
    const key = match[1];
    const value = match[2];
    if (CAPABILITY_KEYS.includes(key)) {
      if (
        (key === "model-capability" && modelCapability !== null) ||
        (key === "executor-capability" && executorCapability !== null) ||
        (key === "reviewer-capability" && reviewerCapability !== null)
      ) {
        refusals.push(refusal("duplicate-piece", key));
        continue;
      }
      const capability = value.trim();
      if (key === "model-capability") {
        if (!isCapability(capability)) {
          refusals.push(refusal("unknown-capability", capability || "<empty>"));
          continue;
        }
        modelCapability = capability;
        continue;
      }
      if (capability === "") {
        refusals.push(refusal("empty-capability", line));
        continue;
      }
      const classes: ModelCapability[] = [];
      let bad = false;
      for (const name of capability.split(LIST_SEPARATOR)) {
        const entry = name.trim();
        if (!isCapability(entry)) {
          refusals.push(refusal("unknown-capability", entry));
          bad = true;
          continue;
        }
        if (!classes.includes(entry)) classes.push(entry);
      }
      if (bad) continue;
      if (key === "executor-capability") executorCapability = classes;
      else reviewerCapability = classes;
      continue;
    }
    if (!isPiece(key)) {
      refusals.push(refusal("unknown-piece", key));
      continue;
    }
    if (adoption[key] !== undefined || (key === "review-passes" && reviewPasses !== null)) {
      refusals.push(refusal("duplicate-piece", key));
      continue;
    }
    if (key === "review-passes") {
      const names = value.trim();
      if (names === "") {
        refusals.push(refusal("empty-review-passes", line));
        continue;
      }
      if (names === NONE) {
        reviewPasses = [];
        continue;
      }
      const surfaces: CeremonyReviewSurface[] = [];
      let bad = false;
      for (const name of names.split(LIST_SEPARATOR)) {
        const surface = name.trim();
        if (!isSurface(surface)) {
          refusals.push(refusal("unknown-review-surface", surface));
          bad = true;
          continue;
        }
        if (!surfaces.includes(surface)) surfaces.push(surface);
      }
      if (!bad) reviewPasses = surfaces;
      continue;
    }
    if (!(CEREMONY_PROFILE_ADOPTIONS as readonly string[]).includes(value.trim())) {
      refusals.push(refusal("unknown-adoption", value.trim() || "<empty>"));
      continue;
    }
    adoption[key as CeremonyProfilePiece] = value.trim() as CeremonyProfileAdoption;
  }

  if (refusals.length > 0) return { ok: false, refusals };
  return {
    ok: true,
    profile: {
      contract: CEREMONY_PROFILE_CONTRACT_ID,
      adoption,
      reviewPasses,
      modelCapability,
      executorCapability,
      reviewerCapability,
    },
  };
}

/**
 * The guide source the router reads the block from: the `## Project charter`
 * section of the project guide, when that section carries a profile block.
 * Returns the section text (or `""` when the guide has no charter section —
 * the caller treats both as "no profile declared").
 */
export function charterSectionOf(guideText: string): string {
  const lines = guideText.split("\n");
  let start = -1;
  let level = 0;
  for (let index = 0; index < lines.length; index += 1) {
    const heading = /^(#{1,6})\s+(.*)$/.exec(lines[index]);
    if (!heading) continue;
    if (start === -1) {
      if (heading[2].trim() === "Project charter") {
        start = index;
        level = heading[1].length;
      }
      continue;
    }
    if (heading[1].length <= level) return lines.slice(start, index).join("\n");
  }
  return start === -1 ? "" : lines.slice(start).join("\n");
}
