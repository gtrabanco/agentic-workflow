/**
 * Persisted approvals for the git identity guard (issue #514 S2, D3; origin record:
 * issue #763 S3).
 *
 * A guard that asks the same question every time trains the operator to answer
 * without reading, and a guard that cannot be answered at all makes the workflow
 * unusable — the two failure modes the discarded generic permission gates hit.
 * So an approval is remembered, per project, keyed by the *scope and key* of the
 * write (`local:user.name`), not by the value: approving "this project may set
 * its own user.name" is the decision; the value is the operator's to keep.
 *
 * A grant is only ever answered for the origin that requested it (issue #763 S3).
 * An identity write whose provenance is not an explicit operator request may not
 * create, renew or consume an approval, so each grant records the `requestedBy`
 * surface it was minted from and `approved()` refuses a grant whose recorded
 * origin is anything but `operator`. A store written before this rule carries a
 * bare array and no origin: it can no longer prove an operator asked, so it
 * answers nothing — the fail-closed direction.
 *
 * The store is a file of its own beside the config, never inside it: writing
 * state must not rewrite configuration, and reading config must not depend on
 * state. Every failure is soft and answers "not approved" — the guard then asks
 * again or blocks, which is the safe direction.
 */

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";

const STORE_KEY = "gitIdentityConsent";
const STORE_FILE = "git-identity-consent.json";

/** The only origin a stored grant may be answered for (issue #763 S3). */
export type GitIdentityConsentOrigin = "operator" | "agent";

/** The consent file's path, beside the package's config and state. */
export const gitIdentityConsentPath = (agentDir: string): string => join(agentDir, STORE_FILE);

export interface GitIdentityConsentStore {
  /** Whether this project approved this consent key from this origin. */
  approved(projectKey: string, consent: string, origin?: GitIdentityConsentOrigin): boolean;
  /** Record an approval minted from this origin. False when the state could not be written. */
  remember(projectKey: string, consent: string, origin?: GitIdentityConsentOrigin): boolean;
}

export interface ConsentStoreOptions {
  path: string;
  now?: () => string;
  readFile?: (path: string) => string | null;
  writeFile?: (path: string, text: string) => void;
}

const readOrNull = (path: string): string | null => {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return null;
  }
};

const writeThrough = (path: string, text: string): void => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
};

interface ProjectGrant {
  /** The scope+key approvals this project holds. */
  consents: string[];
  /** The origin each consent was minted from, keyed by the same consent string. */
  requestedBy: Record<string, GitIdentityConsentOrigin>;
}

interface StoreDocument {
  [STORE_KEY]?: Record<string, ProjectGrant | string[]>;
}

function parseDocument(text: string | null): StoreDocument {
  if (text === null || text.trim() === "") return {};
  try {
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return {};
    return parsed as StoreDocument;
  } catch {
    // A corrupt state file is "no approvals", never a crash: the guard asks again.
    return {};
  }
}

/** One project's grant, normalized from either shape the file may hold. A legacy
 *  bare array keeps its entries but records no origin, so it authorizes nothing. */
function readGrant(document: StoreDocument, projectKey: string): ProjectGrant {
  const raw = document[STORE_KEY]?.[projectKey];
  if (Array.isArray(raw)) {
    // A store written before issue #763: the consents exist, their origin is unknown.
    return { consents: raw.filter((entry): entry is string => typeof entry === "string"), requestedBy: {} };
  }
  if (typeof raw === "object" && raw !== null) {
    const consents = Array.isArray(raw.consents) ? raw.consents.filter((entry): entry is string => typeof entry === "string") : [];
    const requestedBy =
      typeof raw.requestedBy === "object" && raw.requestedBy !== null ? (raw.requestedBy as Record<string, GitIdentityConsentOrigin>) : {};
    return { consents, requestedBy };
  }
  return { consents: [], requestedBy: {} };
}

export function createGitIdentityConsentStore({
  path,
  now = () => new Date().toISOString(),
  readFile = readOrNull,
  writeFile = writeThrough,
}: ConsentStoreOptions): GitIdentityConsentStore {
  return {
    approved(projectKey, consent, origin = "agent") {
      // Only an operator-origin read can be answered, and only by a grant the
      // operator minted: an agent read is refused before the file is consulted.
      if (origin !== "operator") return false;
      const grant = readGrant(parseDocument(readFile(path)), projectKey);
      return grant.consents.includes(consent) && grant.requestedBy[consent] === "operator";
    },
    remember(projectKey, consent, origin = "agent") {
      // Nothing but an operator request may mint an approval (issue #763 S3).
      if (origin !== "operator") return false;
      const document = parseDocument(readFile(path));
      const byProject = document[STORE_KEY] ?? {};
      const grant = readGrant(document, projectKey);
      if (!grant.consents.includes(consent)) grant.consents.push(consent);
      grant.requestedBy[consent] = "operator";
      byProject[projectKey] = grant;
      document[STORE_KEY] = byProject;
      // The stamp makes the file readable by a human auditing what was approved
      // and when; it is state, never configuration (issue #514 S2).
      (document as StoreDocument & { updatedAt?: string }).updatedAt = now();
      try {
        writeFile(path, `${JSON.stringify(document, null, 2)}\n`);
        return true;
      } catch {
        return false;
      }
    },
  };
}
