/**
 * fragment.mjs — the ONE owner of the journal fragment's name and bytes
 * (issue #405, S9/S10; the grammar is published as `journal-fragment-grammar@1`
 * in this package's README).
 *
 * A fragment is one journal entry in its own file under
 * `.agentic-workflow/journal/`, committed in the PR like any other change. The
 * merge-to-main aggregator (`aggregate.mjs`) is the only surface that turns
 * fragments back into `docs/LOGS.md` entries, which is what makes branch-vs-
 * branch conflicts on the journal structurally impossible: two sessions on two
 * branches write two *files*, never two appends to one file.
 *
 * Three rules, each a test in `test/journal.test.ts`:
 *
 *  - **The name is the identity.** `<UTC-second>-<branch-slug>-<kind>-<session-slug>.md`,
 *    parsed back by `parseFragmentName`, never free text. Two sessions on the
 *    same branch differ in their session slug, so their names cannot collide;
 *    a name whose target already exists is refused, never overwritten (S10).
 *  - **The fragment is the entry.** A mechanical fragment's bytes are exactly
 *    `renderEntry(facts)` — feature 394's renderer stays the one owner of the
 *    mechanical entry's bytes — and a narrative fragment is one `## `-headed
 *    entry block, newline-terminated, never CR.
 *  - **The carrier's presence is the opt-in.** Nothing here flips a writer to
 *    fragments on its own: the caller checks the carrier directory first
 *    (`createJournalPublisher` in `../log/publish.ts` owns that routing).
 */

import fs from "node:fs";
import path from "node:path";

import { renderEntry } from "../log/render.ts";
import { errataLinks, placeholderSummaryRefusal, summaryPlaceholder } from "./block.ts";
import { redactCredentials } from "../credential-shapes/index.ts";

/** The fragment root, relative to the project root — the owner decision of 2026-11-05. */
export const JOURNAL_DIR = ".agentic-workflow/journal";

/** The closed kind set. A fragment of another kind does not exist. */
export const FRAGMENT_KINDS: readonly string[] = Object.freeze(["mechanical", "narrative"]);

/** The shared session slug: every writer without a session id uses it. */
export const SHARED_SESSION_SLUG = "local";

/** The identity a fragment name encodes: write-time second, branch, kind, session. */
export interface FragmentIdentity {
  timestamp: string;
  branch: string;
  kind: string;
  sessionId: string;
}

/** A fragment with its identity and bytes — what the read side answers. */
export interface FragmentRecord extends FragmentIdentity {
  name: string;
  supersedes: string | null;
}

/** The closed content fault code, or null for a conforming entry block. */
export type ContentFault = "empty" | "cr" | "newline" | "heading" | null;

/** One redaction row a fragment write applied. */
export interface RedactionRow {
  kind: string;
  count: number;
}

/** What `writeFragment` answers on success. */
export interface WriteFragmentResult {
  ok: true;
  name: string;
  path: string;
  bytes: number;
  redactions: RedactionRow[];
}

/** The options `writeFragment` accepts. */
export interface WriteFragmentOptions {
  root: string;
  dir?: string;
  facts?: Record<string, unknown>;
  content?: string;
  branch?: string;
  kind: string;
  sessionId?: string;
  now?: () => number;
  timestamp?: Date | number | string;
}

/** The result of validating one fragment's identity and bytes. */
export type FragmentFaultResult =
  | { ok: true; parsed: FragmentIdentity; supersedes: string | null }
  | { ok: false; reason: string };

/**
 * Whether a session slug names one conversation — the one predicate both sides
 * of "one entry per conversation per kind" read (the writer's
 * `already-registered` refusal, issue #468 S3; the carrier lint's
 * cross-fragment invariant, issue #675). The shared slug names no conversation:
 * every unflagged write on the machine lands under it, so a match there
 * identifies nothing and the two distinct conversations it is standing in for
 * keep their entries (`journal-write-grammar@1`, the `already-registered` row).
 */
export function isConversationSession(sessionId: string): boolean {
  return sessionId !== SHARED_SESSION_SLUG;
}

/**
 * The one newest-first order the writer, the carrier lint and the aggregator
 * read: timestamp descending, then branch, kind, session and name ascending.
 * One comparator, so the three cannot disagree about which fragment is newer.
 */
export function compareNewestFirst<T extends { timestamp: string; branch: string; kind: string; sessionId: string; name: string }>(a: T, b: T): number {
  if (a.timestamp !== b.timestamp) return a.timestamp < b.timestamp ? 1 : -1;
  if (a.branch !== b.branch) return a.branch < b.branch ? -1 : 1;
  if (a.kind !== b.kind) return a.kind < b.kind ? -1 : 1;
  if (a.sessionId !== b.sessionId) return a.sessionId < b.sessionId ? -1 : 1;
  return a.name < b.name ? -1 : 1;
}

/**
 * The shared-slug chain of one kind on one branch, newest first. The shared
 * identity spans every branch, so the chain is scoped per branch slug and kind
 * — the composed log's own unit. The writer and the carrier lint read this one
 * reader, so a correction the writer accepts is never refused by the lint.
 */
export function sharedChain<T extends { sessionId: string; kind: string; branch: string; timestamp: string; name: string }>(fragments: T[], { kind, branch }: { kind: string; branch: string }): T[] {
  const branchSlug = slug(branch);
  return fragments
    .filter((fragment) => fragment.sessionId === SHARED_SESSION_SLUG && fragment.kind === kind && fragment.branch === branchSlug)
    .sort(compareNewestFirst);
}

/**
 * Whether one fragment's declared `Supersedes` cell legally anchors to the
 * shared slug: a narrative conversation fragment naming the newest shared
 * fragment of its own branch and kind, written strictly after it. The writer's
 * `--supersedes` validation and the carrier lint both read this predicate, so
 * the errata contract has one wording on both sides.
 */
export function isSharedAnchor(
  corrector: { supersedes: string | null; sessionId: string; kind: string; branch: string; timestamp: string },
  fragments: Array<{ sessionId: string; kind: string; branch: string; timestamp: string; name: string }>,
): boolean {
  if (corrector.supersedes === null) return false;
  if (!isConversationSession(corrector.sessionId) || corrector.kind !== "narrative") return false;
  const chain = sharedChain(fragments, { kind: corrector.kind, branch: corrector.branch });
  const newest = chain[0];
  return newest !== undefined && newest.name === corrector.supersedes && corrector.timestamp > newest.timestamp;
}

/** A refused fragment write. Named so a caller can tell a refusal from a bug. */
export class FragmentError extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = "FragmentError";
  }
}

/** A branch or session slug: ≤64 chars of `[A-Za-z0-9._-]`, never empty. */
const SLUG_MAX = 64;

/**
 * The filename sanitizer. Runs of characters outside `[A-Za-z0-9._-]` become
 * one `-`, leading/trailing `-` are trimmed, the result is capped and an empty
 * slug falls back to `x` — deterministic in both directions with
 * `parseFragmentName`, which re-slugifies nothing (the name stores slugs).
 */
export function slug(input: unknown): string {
  const cleaned = String(input ?? "")
    .replace(/[^A-Za-z0-9._-]+/gu, "-")
    .replace(/^-+|-+$/gu, "")
    .slice(0, SLUG_MAX)
    .replace(/^-+|-+$/gu, "");
  return cleaned === "" ? "x" : cleaned;
}

/** `Date | number | string` → `YYYYMMDDTHHMMSSZ` (UTC, second precision). */
function utcSecond(timestamp: Date | number | string): string {
  const date = timestamp instanceof Date ? timestamp : new Date(timestamp);
  if (Number.isNaN(date.getTime())) throw new FragmentError(`timestamp is not a date, got ${JSON.stringify(timestamp)}`);
  return date.toISOString().replace(/[-:]/gu, "").replace(/\.\d{3}Z$/u, "Z");
}

/** A real `YYYYMMDDTHHMMSSZ` second, or null — the aggregator re-checks this. */
function parseUtcSecond(text: string): number | null {
  const match = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/u.exec(text);
  if (match === null) return null;
  const [, y, m, d, h, min, s] = match;
  const date = new Date(Date.UTC(+y, +m - 1, +d, +h, +min, +s));
  if (
    date.getUTCFullYear() !== +y ||
    date.getUTCMonth() !== +m - 1 ||
    date.getUTCDate() !== +d ||
    date.getUTCHours() !== +h ||
    date.getUTCMinutes() !== +min ||
    date.getUTCSeconds() !== +s
  ) {
    return null;
  }
  return date.getTime();
}

/**
 * The fragment's name from its identity: write-time second, branch slug, kind,
 * session slug. Deterministic from git facts so two sessions cannot collide
 * (S10) — and the caller supplies the session id, because the frozen
 * `log-facts@1` payload does not carry one and stays frozen.
 */
export function fragmentName({ timestamp, branch, kind, sessionId }: { timestamp: Date | number | string; branch?: string; kind: string; sessionId?: string }): string {
  if (!FRAGMENT_KINDS.includes(kind)) {
    throw new FragmentError(`kind must be one of ${FRAGMENT_KINDS.join(", ")}, got ${JSON.stringify(kind)}`);
  }
  const second = utcSecond(timestamp);
  const branchSlug = slug(branch);
  const sessionSlug = slug(sessionId);
  return `${second}-${branchSlug}-${kind}-${sessionSlug}.md`;
}

/**
 * The identity back out of a name, or null when the name is not a fragment —
 * the aggregator refuses names it cannot parse instead of guessing.
 */
export function parseFragmentName(name: string): FragmentIdentity | null {
  const match = /^(\d{8}T\d{6}Z)-([A-Za-z0-9._-]{1,64})-(mechanical|narrative)-([A-Za-z0-9._-]{1,64})\.md$/u.exec(String(name ?? ""));
  if (match === null) return null;
  const [, second, branch, kind, sessionId] = match;
  if (parseUtcSecond(second) === null) return null;
  return { timestamp: second, branch, kind, sessionId };
}

/**
 * One entry block: newline-terminated, CR-free, `## `-headed — the shape both
 * the mechanical renderer and the narrative writers already produce. The
 * predicate is shared with the read side (`fragmentFault`) so the carrier's
 * lint and the writer can never disagree about what a conforming block is.
 *
 * Returns the closed fault code, or `null` for a conforming block. Exported
 * for the push-level write-path gate (`scripts/log-immutability.ts`), which
 * judges blocks already appended to the journal — the same shape predicate,
 * never a second copy of the grammar.
 */
export function contentFault(content: string | unknown): ContentFault {
  if (typeof content !== "string" || content === "") return "empty";
  if (content.includes("\r")) return "cr";
  if (!content.endsWith("\n")) return "newline";
  if (!content.startsWith("## ")) return "heading";
  return null;
}

/** The write-side wording of one content fault. */
function checkedContent(content: string): string {
  switch (contentFault(content)) {
    case "empty":
      throw new FragmentError(`fragment content must be a non-empty string, got ${JSON.stringify(content)}`);
    case "cr":
      throw new FragmentError("fragment content must not contain CR");
    case "newline":
      throw new FragmentError("fragment content must be newline-terminated");
    case "heading":
      throw new FragmentError("fragment content must be one entry block starting with '## '");
    default:
      break;
  }
  const links = errataLinks(content);
  if (links.length > 1) {
    throw new FragmentError(`fragment content declares ${links.length} correction cells — one entry corrects at most one fragment`);
  }
  return content;
}

/** The read-side wording of one content fault, carrying the fragment's name. */
function contentFaultReason(name: string, fault: ContentFault): string {
  if (fault === "cr") return `fragment "${name}" contains CR`;
  if (fault === "heading") return `fragment "${name}" does not start with an entry heading`;
  return `fragment "${name}" is not a newline-terminated entry block`;
}

/** The entry block's identity line: `## <timestamp> — <branch> — <label>`. The
 *  name and the bytes must agree on the branch, or the fragment is refused:
 *  a name that parses but describes another entry is the 440 incident (a
 *  committed fragment whose filename contradicted its own header). */
const ENTRY_HEADING = /^## .+? — (.+?) — .+$/u;

/**
 * Refuse a fragment whose name and bytes describe different entries.
 *
 * The name is the fragment's identity and the aggregator trusts it, so the one
 * place that can stop a contradiction is the write: the produced name must
 * round-trip through `parseFragmentName`, and a narrative block's heading must
 * name the same branch the name records. A refusal is never a partial write.
 */
function checkedIdentity(content: string, identity: FragmentIdentity | null): void {
  if (identity === null) {
    throw new FragmentError("the fragment name does not parse back to its identity — refusing to write a fragment the aggregator cannot read");
  }
  const headingLine = content.slice(0, content.indexOf("\n"));
  const heading = ENTRY_HEADING.exec(headingLine);
  if (heading === null) {
    throw new FragmentError(
      `fragment heading must be '## <timestamp> — <branch> — <label>', got ${JSON.stringify(headingLine)}`,
    );
  }
  if (slug(heading[1]) !== identity.branch) {
    throw new FragmentError(
      `fragment name records branch ${JSON.stringify(identity.branch)} but its heading names ${JSON.stringify(heading[1])} — a fragment's name and bytes must agree`,
    );
  }
}

/**
 * Validate one fragment's identity and bytes — the ONE predicate
 * `journal aggregate --check`, `session-close close` and the write CLI share
 * (issue #452, S2/S3/S5). Returns `{ ok: true, parsed }` or
 * `{ ok: false, reason }` in the read side's wording; it never repairs.
 *
 * `identity: false` keeps the aggregator's documented contract: it validates
 * the name's grammar and the body's shape and then trusts the name (S6 forbids
 * moving that contract). The heading/name contradiction is caught one step
 * earlier — at the write, at the carrier lint and at the close — where it can
 * still be repaired by the session that made it.
 */
export function fragmentFault(name: string, content: string, options: { identity?: boolean } = {}): FragmentFaultResult {
  const parsed = parseFragmentName(name);
  if (parsed === null) return { ok: false, reason: `unparseable fragment name "${name}" — a fragment's name is its identity` };
  const fault = contentFault(content);
  if (fault !== null) return { ok: false, reason: contentFaultReason(name, fault) };
  // The errata link (issue #676): at most one, because the slot's chain is read
  // from it and an entry naming two predecessors has no chain to read.
  const links = errataLinks(content);
  if (links.length > 1) return { ok: false, reason: `fragment "${name}" declares ${links.length} correction cells — one entry corrects at most one fragment` };
  const supersedes = links[0] ?? null;
  if (options.identity === false) return { ok: true, parsed, supersedes };
  try {
    checkedIdentity(content, parsed);
  } catch (error) {
    // The predicate's wording names the contradiction; a lint line must also
    // name the file it belongs to, so a multi-fault carrier stays actionable.
    if (error instanceof FragmentError) return { ok: false, reason: `fragment "${name}": ${error.message}` };
    throw error;
  }
  return { ok: true, parsed, supersedes };
}

/** `fragmentFault` as a thrower: a caller that must refuse uses one call, not a branch. */
export function assertFragment(name: string, content: string): FragmentIdentity {
  const fault = fragmentFault(name, content);
  if (!fault.ok) throw new FragmentError(fault.reason);
  return fault.parsed;
}

/**
 * Write one fragment. Returns `{ ok: true, name, path, bytes }`, or throws
 * `FragmentError` — a refusal is never a partial write.
 *
 *  - `kind: "mechanical"` requires `facts` (`log-facts@1`); the bytes are
 *    `renderEntry(facts)` and nothing else — its frozen payload carries no
 *    prose, so there is nothing for the redaction to touch.
 *  - `kind: "narrative"` requires `content` (the entry block the writer
 *    rendered) plus the `branch` the name records; the block's own heading must
 *    name that same branch. The credential shapes the push gate enforces are
 *    redacted **before** the shape and identity predicates run (issue #935), so
 *    a redaction that broke the block is refused rather than written, and the
 *    receipt names what it changed (`redactions`).
 *  - `timestamp` defaults to `options.now()` (write-time clock, second
 *    precision); passing it pins the name in tests.
 *  - A target that already exists is refused, never overwritten (S10).
 */
export function writeFragment(options: WriteFragmentOptions): WriteFragmentResult {
  const root = options?.root;
  if (typeof root !== "string" || root === "") throw new FragmentError("writeFragment: root is required");
  const kind = options?.kind;
  if (!FRAGMENT_KINDS.includes(kind)) {
    throw new FragmentError(`writeFragment: kind must be one of ${FRAGMENT_KINDS.join(", ")}, got ${JSON.stringify(kind)}`);
  }
  const sealed = kind === "mechanical" ? null : (redactCredentials(options?.content ?? "") as { text: string; redactions: RedactionRow[] });
  const content = kind === "mechanical" ? renderEntry(options?.facts as unknown as Parameters<typeof renderEntry>[0]) : checkedContent(sealed!.text);
  const redactions = sealed === null ? [] : sealed.redactions;
  const now = options?.now ?? (() => Date.now());
  const timestamp = options?.timestamp ?? now();
  const name = fragmentName({
    timestamp,
    branch: kind === "mechanical" ? ((options?.facts as { branch?: string } | undefined)?.branch) : options?.branch,
    kind,
    sessionId: options?.sessionId,
  });
  const dir = path.join(root, options?.dir ?? JOURNAL_DIR);
  const identity = kind === "narrative" ? parseFragmentName(name) : null;
  if (kind === "narrative") checkedIdentity(content, identity);
  // A narrative block whose Summary cell is a placeholder stub never ships
  // (issue #1161, S2; audit Fst-S2): a supplied `--content` block carrying
  // `Summary: x` is refused exactly like the field path refuses it. Runs after
  // the structural checks so a broken heading keeps its own, earlier refusal.
  if (kind === "narrative") {
    const summary = /^- \*\*Summary:\*\* (.*)$/mu.exec(content)?.[1];
    if (summary !== undefined && summaryPlaceholder(summary)) {
      throw new FragmentError(placeholderSummaryRefusal(summary));
    }
  }
  const target = path.join(dir, name);
  // Exclusive create is the collision rule itself: a check-then-write lets a
  // racing second writer pass the check and overwrite the first entry. `wx`
  // makes the filesystem the arbiter and leaves the loser's refusal explicit.
  try {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(target, content, { flag: "wx" });
  } catch (error) {
    if ((error as NodeJS.ErrnoException)?.code === "EEXIST") {
      throw new FragmentError(`fragment ${name} already exists — a collision is refused, never overwritten`);
    }
    throw error;
  }
  return { ok: true, name, path: target, bytes: Buffer.byteLength(content, "utf8"), redactions };
}

/** The identity back out of a fragment's bytes and name, in one call. */
export function readFragment(dir: string, name: string): (FragmentIdentity & { content: string }) | null {
  const parsed = parseFragmentName(name);
  if (parsed === null) return null;
  let content;
  try {
    content = fs.readFileSync(path.join(dir, name), "utf8");
  } catch {
    return null;
  }
  return { ...parsed, content };
}
