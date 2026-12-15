/**
 * fragment.d.mts — the type projection of `fragment.mjs`.
 *
 * Same rule as `log/render.d.mts`: a projection of what the module exports,
 * compared against the module by the suites, never a second contract.
 */

/** A refused fragment write: the name collides, the kind is unknown, or the content is not one entry block. */
export declare class FragmentError extends Error {}

/** The fragment root, relative to the project root — the opt-in signal (issue #405). */
export declare const JOURNAL_DIR: string;

/** The closed kind set: `mechanical` (rendered from `log-facts@1`) and `narrative` (written by `/log-session`). */
export declare const FRAGMENT_KINDS: readonly string[];

/** A branch or session slug: ≤64 chars of `[A-Za-z0-9._-]`, never empty (`x` as the fallback). */
export declare function slug(input: unknown): string;

/** The deterministic fragment name from its identity: write-time second, branch slug, kind, session slug. */
export declare function fragmentName(options: {
  timestamp: Date | number | string;
  branch: string | undefined;
  kind: string;
  sessionId: string | undefined;
}): string;

/** The identity back out of a name, or null when the name is not a fragment. */
export declare function parseFragmentName(name: string): { timestamp: string; branch: string; kind: string; sessionId: string } | null;

/**
 * Write one fragment under `<root>/<dir?>`. `kind: "mechanical"` renders
 * `facts` through `renderEntry`; `kind: "narrative"` redacts the credential
 * shapes out of `content` (issue #935) and then validates it as one entry
 * block. An existing target is refused, never overwritten. `redactions` is the
 * `[{ kind, count }]` row set the write applied — empty when nothing matched.
 */
export declare function writeFragment(options: {
  root: string;
  dir?: string;
  facts?: Record<string, unknown>;
  content?: string;
  branch?: string;
  kind: string;
  sessionId?: string;
  now?: () => number;
  timestamp?: Date | number | string;
}): { ok: true; name: string; path: string; bytes: number; redactions: { kind: string; count: number }[] };

/** The identity and bytes back out of a fragment, or null when it is not readable. */
export declare function readFragment(
  dir: string,
  name: string,
): { timestamp: string; branch: string; kind: string; sessionId: string; content: string } | null;

/** The session slug every unflagged write on the machine lands under — it names no conversation. */
export declare const SHARED_SESSION_SLUG: string;

/** Whether a session slug names one conversation — the shared slug never does (issue #468 S3, #675). */
export declare function isConversationSession(sessionId: string): boolean;

/** Newest-first order for two fragments of one slot: timestamp descending, then branch, kind, session, name ascending (issue #1000). */
export declare function compareNewestFirst(
  a: { timestamp: string; branch: string; kind: string; sessionId: string; name: string },
  b: { timestamp: string; branch: string; kind: string; sessionId: string; name: string },
): number;

/** The shared-slug chain of one kind on one branch, newest first (issue #1000). */
export declare function sharedChain<T extends { sessionId: string; kind: string; branch: string; timestamp: string; name: string }>(
  fragments: T[],
  options: { kind: string; branch: string },
): T[];

/** Whether a conversation's narrative correction legally anchors to the newest shared fragment of its branch and kind (issue #1000). */
export declare function isSharedAnchor(
  corrector: { supersedes: string | null; sessionId: string; kind: string; branch: string; timestamp: string },
  fragments: Array<{ sessionId: string; kind: string; branch: string; timestamp: string; name: string }>,
): boolean;

/** The closed content fault code, or null for a conforming `## `-headed entry block. */
export declare function contentFault(content: string): "empty" | "cr" | "newline" | "heading" | null;

/** The name and body conform, or the reason they do not; `identity: false` skips the identity check. */
export declare function fragmentFault(
  name: string,
  content: string,
  options?: { identity?: boolean },
): { ok: true; parsed: NonNullable<ReturnType<typeof parseFragmentName>>; supersedes: string | null } | { ok: false; reason: string };

/** `fragmentFault` as a thrower: refuse with `FragmentError` instead of branching. */
export declare function assertFragment(name: string, content: string): { timestamp: string; branch: string; kind: string; sessionId: string };
