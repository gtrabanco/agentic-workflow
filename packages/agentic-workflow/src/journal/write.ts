/**
 * write.mjs — the programmatic fragment writer (issue #452, S1/S2/S7).
 *
 * The failure this removes is not a parser bug: it is a model composing a
 * filename and pasting bytes. Four fragments across 2026-11-07/08 put the writer
 * label in the kind slot or lost their trailing newline, and each one was only
 * discovered hours later by the merge-to-main aggregator, the weekly CI carrier
 * run or the publish gate's package suite.
 *
 * So the writer takes the only thing a model can honestly supply — prose fields
 * (or a rendered block on stdin, so long text never fights shell quoting) — and
 * computes everything else: the UTC second, the branch from git, the session
 * slug, the rendered bytes from the one block owner, and the name from the
 * grammar's one owner. It self-validates the produced name before writing and
 * lands the file through `writeFragment`, whose byte and identity contract is
 * already the library's (S2 — pinned here, never re-implemented).
 *
 * Read-side and write-side validation share one predicate (`fragmentFault`), so
 * the carrier lint and the writer cannot disagree about what a conforming
 * fragment is.
 */

import fs from "node:fs";
import path from "node:path";

import {
  FRAGMENT_KINDS,
  SHARED_SESSION_SLUG,
  FragmentError,
  JOURNAL_DIR,
  compareNewestFirst,
  fragmentName,
  isConversationSession,
  parseFragmentName,
  sharedChain,
  slug,
  writeFragment,
} from "./fragment.ts";
import type { FragmentRecord } from "./fragment.ts";
import { currentBranch, isoSecond, placeholderSummaryRefusal, readSessionFacts, renderEntryBlockReceipt, resolveBase, summaryPlaceholder, supersedesOf } from "./block.ts";
import { mergeRedactions } from "../credential-shapes/index.ts";
import { LogFactsError } from "../log/render.ts";

/** A refused write. The CLI maps this to exit 2, "JOURNAL REFUSAL — <reason>". */
/** The parsed `journal write` invocation. */
export interface WriteArgs {
  args: string[];
  json?: boolean;
  [key: string]: unknown;
}

/** The options `writeJournal` accepts. */
export interface WriteJournalOptions {
  root: string;
  kind: string;
  content?: string;
  summary?: string;
  decisions?: string;
  next?: string;
  facts?: Record<string, unknown>;
  branch?: string;
  session?: string;
  journalDir?: string;
  supersedes?: string;
  base?: string | null;
  timestamp?: Date | number | string;
  now?: () => number;
  [key: string]: unknown;
}

export class JournalWriteError extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = "JournalWriteError";
  }
}

/** The flags the write operation accepts. A name flag is deliberately absent. */
const VALUE_FLAGS = new Set([
  "kind",
  "session",
  "timestamp",
  "title",
  "summary",
  "decisions",
  "next",
  "content",
  "facts",
  "base",
  "journal-dir",
  "dir",
  "supersedes",
]);

/**
 * Parse the write operation's flags. Closed world: an unknown flag is a
 * refusal, and the refusal names it — `--name` included, because a caller that
 * tries to hand a filename has to learn that it cannot.
 */
export function parseWriteArgs(argv: string[]): WriteArgs {
  const flags: WriteArgs = { args: [] };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--json") {
      flags.json = true;
      continue;
    }
    if (token.startsWith("--")) {
      const eq = token.indexOf("=");
      const name = eq === -1 ? token.slice(2) : token.slice(2, eq);
      if (!VALUE_FLAGS.has(name)) {
        throw new JournalWriteError(`unknown flag --${name} — journal write takes fields, never a filename`);
      }
      const value = eq === -1 ? argv[++i] : token.slice(eq + 1);
      if (value === undefined) throw new JournalWriteError(`--${name} needs a value`);
      flags[name] = value;
      continue;
    }
    flags.args.push(token);
  }
  return flags;
}

/** The write's refusal surface, for a CLI that maps named errors to exit 2. */
export const WRITE_REFUSALS: readonly unknown[] = Object.freeze([JournalWriteError, FragmentError, LogFactsError]);

/**
 * The carrier's conforming fragments — the read side of the already-registered
 * check: a fragment's name carries its session's slug, so the carrier itself
 * answers whether this conversation already landed an entry. Unreadable or
 * unparseable entries are skipped; the carrier lint owns them.
 */
function registeredFragments(root: string, carrier: string): FragmentRecord[] {
  let names: string[];
  try {
    names = fs.readdirSync(path.join(root, carrier));
  } catch {
    return [];
  }
  const fragments: FragmentRecord[] = [];
  for (const name of names) {
    const parsed = parseFragmentName(name);
    if (parsed !== null) fragments.push({ name, ...parsed, supersedes: null });
  }
  return fragments;
}

/**
 * The carrier's fragments of one entry slot, newest first — the fragment
 * owner's one order, so the writer, the aggregator and the lint cannot
 * disagree about which fragment the entry is and which are its corrections.
 */
function slotFragments(fragments: FragmentRecord[], sessionSlug: string, kind: string): FragmentRecord[] {
  return fragments
    .filter((fragment) => fragment.sessionId === sessionSlug && fragment.kind === kind)
    .sort(compareNewestFirst);
}

/**
 * Write one fragment from fields.
 *
 * `kind: "narrative"` needs `content` or at least `summary`; the block is
 * rendered from the fields plus the session's git facts when `content` is
 * absent. `kind: "mechanical"` needs `facts` (`log-facts@1`) and nothing else —
 * its bytes stay `renderEntry`'s.
 *
 * `supersedes: <fragment-name>` is the sanctioned errata path (issue #676): a
 * stale entry is corrected by a NEW fragment whose block declares the one it
 * corrects, never by rewriting the stale bytes. It names the slot's newest
 * fragment, must belong to the same conversation and kind, and applies to a
 * narrative entry only — a mechanical fragment's bytes are the renderer's.
 *
 * Returns `{ ok, kind, name, path, bytes, branch, session }` plus `supersedes`
 * when the write is a correction; every failure is one of the named refusals
 * above, never a partial write.
 */
export function writeJournal(options: WriteJournalOptions): unknown {
  const root = options?.root;
  if (typeof root !== "string" || root === "") throw new JournalWriteError("writeJournal: root is required");
  const kind = options?.kind;
  if (!FRAGMENT_KINDS.includes(kind)) {
    throw new JournalWriteError(`--kind must be one of ${FRAGMENT_KINDS.join(", ")}, got ${JSON.stringify(kind ?? "")}`);
  }
  // The carrier directory's presence is the opt-in (issue #405), so the writer
  // never creates it: a single write that sprang the directory into existence
  // would flip `session-close close` into carrier mode and hand the project's
  // journal to an aggregator nobody wired. Opting in stays a deliberate act.
  const carrier = options?.journalDir ?? JOURNAL_DIR;
  if (!fs.existsSync(path.join(root, carrier))) {
    throw new JournalWriteError(
      `the fragment carrier ${carrier} does not exist — its presence is the opt-in (issue #405), so this writer never creates it; opt the project in deliberately (mkdir -p ${carrier}) and re-run`,
    );
  }

  let timestamp: Date | number | string;
  try {
    timestamp = options?.timestamp ?? Date.now();
    isoSecond(timestamp as Parameters<typeof isoSecond>[0]);
  } catch (error) {
    throw new JournalWriteError((error as Error).message);
  }
  const session = options?.session ?? "local";
  const sessionSlug = slug(session);
  const correction = options?.supersedes;
  const branch = (kind === "mechanical" ? (options?.facts as { branch?: string } | undefined)?.branch : options?.branch ?? currentBranch(root)) as string;
  const name = fragmentName({ timestamp, branch, kind, sessionId: session });
  // S1's self-check: a name the aggregator could not parse back is never written.
  if (parseFragmentName(name) === null) {
    throw new JournalWriteError(
      `the computed fragment name ${JSON.stringify(name)} does not parse back to its identity — refusing to write a fragment the aggregator cannot read`,
    );
  }
  // The already-registered check (issue #468 S3): before writing, ask the
  // carrier whether this conversation already landed an entry — a fragment
  // whose name carries this session's slug. The unit is the conversation PER
  // KIND, exactly as `journal-write-grammar@1` states it: the auto-log writes
  // the mechanical entry at shutdown and `/log-session` writes the narrative
  // one, both naming the same session, so a kind-wide refusal would refuse the
  // shipped flow (`docs/fix/468-log-immutability`: correction batch 1). Scoped
  // to an explicit `--session`: the fallback slug (`local`) is shared by every
  // unflagged write on the machine, so a match there identifies no
  // conversation, and an explicit `local` slugs to the same shared identity and
  // gets the same exemption. The computed name itself is excluded — an
  // identical name is the grammar's own collision refusal below (same entry
  // slot), never an "already registered"; and a fragment this conversation and
  // kind already hold (the SessionEnd hook names its own) is the entry being
  // rewritten, so it is never the reason to refuse a new one.
  //
  // The refusal routes to the sanctioned errata path (issue #676): a stale
  // entry is corrected by a NEW fragment that declares the one it corrects,
  // never by rewriting the stale bytes — so `--supersedes` is the door, and it
  // must name the slot's head (the fragment a correction supersedes is always
  // the newest one, because corrections are ordered).
  const fragments = registeredFragments(root, carrier);
  const slot = isConversationSession(sessionSlug) && options?.session !== undefined
    ? slotFragments(fragments, sessionSlug, kind)
    : [];
  if (correction !== undefined) {
    if (options?.session === undefined) {
      throw new JournalWriteError(
        `--supersedes needs an explicit --session — the shared ${SHARED_SESSION_SLUG} slug is not a conversation, so it holds no entry slot a correction could name`,
      );
    }
    if (!isConversationSession(sessionSlug)) {
      throw new JournalWriteError(
        `--supersedes cannot correct the shared ${SHARED_SESSION_SLUG} identity — it is not a conversation, and an errata corrects one conversation's entry (journal-write-grammar@1)`,
      );
    }
    if (kind !== "narrative") {
      throw new JournalWriteError(
        "--supersedes applies to a narrative entry — a mechanical fragment's bytes are log render's, so it cannot carry the correction link",
      );
    }
    // A correction names a fragment of this conversation's chain or one of the
    // shared slug's entries: `local` is not a conversation, so it can never
    // correct anything, but it is exactly the identity whose stale entries had
    // no door at all (measured 2026-12-09: both refusals fired for the same
    // fragment, so such an entry could never be marked and appended as current
    // text forever). The chain rule is the same on both sides — a correction
    // names the newest fragment still uncorrected.
    // The shared slug spans every branch, so its chain is scoped per branch and
    // kind by the fragment owner's one reader — the composed log's own unit:
    // without the bound, a stale entry on one branch could not be corrected
    // while any newer shared entry existed anywhere.
    const shared = sharedChain(fragments as Array<{ sessionId: string; kind: string; branch: string; timestamp: string; name: string }>, { kind, branch });
    const ownTarget = slot.find((entry) => entry.name === correction);
    const sharedTarget = shared.find((entry) => entry.name === correction);
    const target = ownTarget ?? sharedTarget;
    if (target === undefined) {
      const held = [...slot, ...shared].length === 0
        ? "the carrier holds no fragment"
        : `the carrier holds ${[...slot, ...shared].map((entry) => entry.name).join(", ")}`;
      throw new JournalWriteError(
        `--supersedes ${JSON.stringify(correction)}: ${held} for session ${JSON.stringify(sessionSlug)}'s or the shared ${JSON.stringify(SHARED_SESSION_SLUG)} slug's ${kind} entry — a correction names a fragment of its own conversation, or a shared one, in the same kind and still in the carrier`,
      );
    }
    // A correction of a shared entry is legal only for the slot's OLDEST
    // fragment: that link is the entry a chain hangs from, and the carrier lint
    // reads exactly that (`identityFaults`). A conversation that already holds
    // an entry therefore corrects its own entry, never a shared one — accepting
    // it wrote a slot the lint refuses, and the malformed carrier then blocked
    // every push (measured 2026-12-09 on this repository: three refusals on
    // `origin/main`, written by the commit that opened this door).
    if (ownTarget === undefined && slot.length > 0) {
      throw new JournalWriteError(
        `--supersedes ${JSON.stringify(correction)}: session ${JSON.stringify(sessionSlug)}'s ${kind} entry already holds ${slot[0].name} — a shared ${JSON.stringify(SHARED_SESSION_SLUG)} entry can be corrected only by a conversation's oldest fragment, and this conversation already has one; re-run with --supersedes ${slot[0].name} to correct its own entry`,
      );
    }
    const chain = ownTarget === undefined ? shared : slot;
    if ((chain[0] as FragmentRecord).name !== target.name) {
      throw new JournalWriteError(
        `--supersedes must name the entry slot's newest fragment — ${(chain[0] as FragmentRecord).name}; ${target.name} is already corrected, so a correction of it would be a second entry in the chain`,
      );
    }
    const second = isoSecond(timestamp as Parameters<typeof isoSecond>[0]).replace(/[-:]/gu, "");
    if (second <= target.timestamp) {
      throw new JournalWriteError(
        `the correction's second ${second} is not newer than ${target.name} — a correction follows the fragment it corrects, and the aggregator consumes newest-first`,
      );
    }
  } else if (slot.some((entry) => entry.name !== name)) {
    const head = slot.find((entry) => entry.name !== name) as FragmentRecord;
    throw new JournalWriteError(
      `already registered: ${carrier}/${head.name} already carries session ${JSON.stringify(sessionSlug)}'s ${kind} entry — one entry per conversation per kind; a second ${kind} entry for this conversation is a duplicate, and another --session id is a different conversation. To correct a stale entry, re-run with --supersedes ${head.name} — the writer marks the correction and the aggregator lands the newest, never a rewrite of the stale bytes`,
    );
  }

  let content = "";
  let composed: { kind: string; count: number }[] = [];
  if (kind === "narrative") {
    if (options?.content !== undefined && (options?.summary !== undefined || options?.decisions !== undefined || options?.next !== undefined)) {
      throw new JournalWriteError("give --content or the prose fields, never both — one entry, one body");
    }
    if (options?.content !== undefined) {
      content = options.content;
    } else if (String(options?.summary ?? "").trim() === "") {
      throw new JournalWriteError("a narrative write needs --summary (or --content <block|->): the prose is the only thing a model supplies");
    } else if (summaryPlaceholder(options?.summary as string | undefined)) {
      // A placeholder `Summary: x` stub is a bare-retry artefact, never a prose
      // entry (issue #1161, S2; audit Fst-S2) — refused before the block exists.
      throw new JournalWriteError(placeholderSummaryRefusal(options?.summary as string | undefined));
    } else {
      const facts = readSessionFacts(root, resolveBase(root, options?.base as string | null | undefined));
      // The composer redacts the prose cells, so the block below is already
      // clean; its count is carried into the receipt beside the byte owner's
      // own pass (which finds nothing left to do on this route).
      const rendered = renderEntryBlockReceipt({
        timestamp: isoSecond(timestamp as Parameters<typeof isoSecond>[0]),
        branch,
        label: (options?.title as string | undefined) ?? "narrative",
        ...facts,
        summary: options?.summary,
        decisions: options?.decisions,
        next: options?.next,
        supersedes: correction,
      });
      content = rendered.block;
      composed = rendered.redactions as { kind: string; count: number }[];
    }
    // A supplied block cannot silently disagree with the flag: the link the lint
    // reads must be the one the caller declared.
    if (correction !== undefined && supersedesOf(content) !== correction) {
      const declared = supersedesOf(content);
      throw new JournalWriteError(
        `--supersedes ${JSON.stringify(correction)} but the block declares ${declared === null ? "no correction" : JSON.stringify(declared)} — the flag and the bytes must agree`,
      );
    }
    // The flag is the only producer of a correction link (D1/D7): a supplied
    // block that declares one without it would land a link none of the flag's
    // rules — slot head, newer second, same conversation — ever checked.
    if (correction === undefined && supersedesOf(content) !== null) {
      throw new JournalWriteError(
        `the block declares Supersedes "${supersedesOf(content)}" but --supersedes was not given — a correction link is produced by --supersedes only, which validates the target`,
      );
    }
  } else if (options?.facts === undefined || options?.facts === null || typeof options.facts !== "object") {
    throw new JournalWriteError("a mechanical write needs --facts <path|-> (a log-facts@1 payload)");
  }

  const receipt = writeFragment({
    root,
    dir: options?.journalDir,
    kind,
    content,
    facts: options?.facts,
    branch,
    sessionId: session,
    timestamp,
  });
  return {
    ...receipt,
    kind,
    branch,
    session,
    redactions: mergeRedactions(composed as Parameters<typeof mergeRedactions>[0], receipt.redactions as Parameters<typeof mergeRedactions>[1]),
    ...(correction === undefined ? {} : { supersedes: correction }),
  };
}
