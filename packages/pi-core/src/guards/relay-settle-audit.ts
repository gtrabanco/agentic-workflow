/**
 * relay-settle-audit.ts — the L3 close-out sha audit for relay packet
 * documents (issue #1037 S3).
 *
 * The L2 bash pre-filter (`relay-bash-guard.ts`) is a closed pattern set: a
 * shell form it does not recognize reaches a packet document with no guard in
 * front of it. This is the net under that filter. At the settle boundary —
 * once per lane, never per tool call — every guarded packet document is
 * hashed before and after; a document whose sha moved is judged:
 *
 *  - **unchanged** → no finding, and the audit says so;
 *  - **changed, attributed to the registered write/edit path** (the session's
 *    own record of what ran, never a re-parse of the bash command text) →
 *    `permitted`, left written;
 *  - **changed with no legitimate writer** → a `finding` with the derived
 *    `undo` and `retry` through the owning writer — never a block.
 *
 * Cost is per settle over the guarded files only: O(guarded documents) hashes,
 * never per tool call (S3).
 *
 * Pure on purpose (the sibling guards' shape): the caller hands in the sha
 * snapshot and the session's attributed writes, so the whole audit is testable
 * with no session and no filesystem beyond what the caller passes.
 */

import { createHash } from "node:crypto";

import { RELAY_PACKET_ROOT } from "@gtrabanco/agentic-workflow/relay/dispatch";

/** The guarded packet documents: the relay packet's closed document set. */
export const RELAY_SETTLE_GUARDED_DOCUMENTS: readonly string[] = Object.freeze([
  "charter.md",
  "status.md",
  "log.md",
  "decisions.md",
]);

/** The relay root as a path prefix, read from the crate's own constant. */
const RELAY_ROOT = `${RELAY_PACKET_ROOT}/`;

/** One tool execution the session's own record attributes to a path. */
export interface SettleAttribution {
  /** The tool the record names: `write`, `edit`, or anything else. */
  toolName: string;
  /** The workspace-relative path the record names (absolute paths are resolved). */
  path: string;
  /** The session's cwd, for an absolute path attribution. */
  cwd?: string;
}

/** The legitimate writers: the two tools of the registered write/edit path. */
const LEGITIMATE_WRITERS: readonly string[] = Object.freeze(["write", "edit"]);

/** One guarded document's before/after sha pair. */
export interface SettleSnapshot {
  /** The packet slug (`<slug>` under the relay root). */
  slug: string;
  /** The guarded document's workspace-relative path. */
  path: string;
  /** The sha-256 hex of the document before the settle, `null` when absent. */
  before: string | null;
  /** The sha-256 hex of the document after the settle, `null` when absent. */
  after: string | null;
}

/** What the L3 audit reports for one settle. */
export interface RelaySettleAudit {
  /** The guarded documents the audit actually read (unchanged ones are silent). */
  audited: number;
  /** The packet slugs whose documents changed during the settle. */
  changed: readonly string[];
  /** The findings the settle produced — one per changed document with no writer. */
  findings: readonly SettleFinding[];
}

/** One L3 finding: the write that had no legitimate writer. */
export interface SettleFinding {
  slug: string;
  path: string;
  /** The before/after sha pair the diff saw. */
  before: string | null;
  after: string | null;
  /** The derived undo: restore the sha before the settle, through the owning writer. */
  undo: string;
  /** The derived retry: write the corrected bytes through the own writer. */
  retry: string;
}

/** The sha-256 hex of a document's bytes; `null` when the document was absent. */
export function shaOf(text: string | null | undefined): string | null {
  if (text === null || text === undefined) return null;
  return createHash("sha256").update(text, "utf8").digest("hex");
}

/** The packet slug a guarded document path belongs to, `null` when it is not one. */
export function packetSlugOf(path: string, cwd?: string): string | null {
  let resolved = path.replaceAll("\\", "/");
  if (resolved.startsWith("/")) {
    // An absolute path is only a guarded document once its cwd is known to
    // contain it: without that answer it cannot be mapped to a packet.
    if (!cwd) return null;
    const root = cwd.replace(/\/+$/u, "");
    if (root !== "" && !resolved.startsWith(`${root}/`)) return null;
    resolved = root !== "" ? resolved.slice(root.length + 1) : resolved.slice(1);
  }
  if (!resolved.startsWith(RELAY_ROOT)) return null;
  const rest = resolved.slice(RELAY_ROOT.length);
  if (rest.startsWith("..")) return null;
  const match = /^([^/]+)\/([^/]+)$/u.exec(rest);
  if (match === null) return null;
  const [, slug, document] = match;
  if (!RELAY_SETTLE_GUARDED_DOCUMENTS.includes(document)) return null;
  return slug;
}

/**
 * Do two path spellings name the same file: separator-normalized path equality
 * — never a suffix comparison (F1), which let an embedded copy of a packet path
 * (`backup/.agentic-workflow/…`) or an unrelated same-basename file answer the
 * audit for a document its record never touched. An absolute path is resolved
 * against its own `cwd` before the comparison; a path left absolute (no cwd, or
 * outside it) never equals a relative snapshot path.
 */
function samePath(a: string, b: string, cwdOf: (path: string) => string | undefined): boolean {
  return normalPathOf(a, cwdOf) === normalPathOf(b, cwdOf);
}

/** The workspace-relative, separator-normalized spelling of a record path. */
function normalPathOf(path: string, cwdOf: (path: string) => string | undefined): string {
  let resolved = path.replaceAll("\\", "/");
  if (resolved.startsWith("/")) {
    const cwd = cwdOf(path)?.replace(/\/+$/u, "");
    if (!cwd || cwd === "" || !resolved.startsWith(`${cwd}/`)) return resolved;
    resolved = resolved.slice(cwd.length + 1);
  }
  return resolved;
}

/**
 * Audit one settle. Everything the audit knows about what wrote a changed
 * document comes from the session's own record (`attributions`), never from
 * reading a bash command's text (S3/S4): a record naming the write/edit path
 * makes the change `permitted` and leaves it written; a record naming any
 * other tool, or no record at all, makes it a finding with a derived undo and
 * retry — never a block.
 */
export function auditRelaySettle(
  snapshots: readonly SettleSnapshot[],
  attributions: readonly SettleAttribution[],
): RelaySettleAudit {
  const changed: string[] = [];
  const findings: SettleFinding[] = [];
  for (const snapshot of snapshots) {
    if (snapshot.before === snapshot.after) continue;
    const legit = attributions.some(
      (entry) =>
        LEGITIMATE_WRITERS.includes(entry.toolName) &&
        samePath(entry.path, snapshot.path, (path) =>
          attributions.find((candidate) => candidate.path === path)?.cwd,
        ) &&
        (packetSlugOf(snapshot.path) === snapshot.slug || packetSlugOf(snapshot.path) === null),
    );
    if (!changed.includes(snapshot.slug)) changed.push(snapshot.slug);
    if (legit) continue;
    findings.push({
      slug: snapshot.slug,
      path: snapshot.path,
      before: snapshot.before,
      after: snapshot.after,
      undo:
        `undo: restore ${snapshot.path} to the sha reported before the settle ` +
        `(${snapshot.before ?? "absent"}) — write the packet through the legitimate write/edit path, ` +
        `then run \`runner relay check ${snapshot.slug}\` to PASS.`,
      retry:
        `retry: write the corrected ${snapshot.path} through the legitimate write/edit path, ` +
        `then run \`runner relay check ${snapshot.slug}\` to PASS.`,
    });
  }
  return { audited: snapshots.length, changed, findings };
}

/**
 * A snapshot row for one guarded document: the caller reads the bytes before
 * and after the settle and this fills the sha pair — the audit never reads the
 * filesystem itself.
 */
export function settleSnapshotOf(
  slug: string,
  document: string,
  before: string | null | undefined,
  after: string | null | undefined,
): SettleSnapshot {
  return {
    slug,
    path: `${RELAY_PACKET_ROOT}/${slug}/${document}`,
    before: shaOf(before),
    after: shaOf(after),
  };
}
