/**
 * aggregate.mjs — the merge-to-main aggregator (issue #405, S11).
 *
 * Reads the pending fragments under `.agentic-workflow/journal/`, appends them
 * to `docs/LOGS.md` newest-first with a declared tie-break, deletes the
 * consumed fragments, and refuses anything ambiguous instead of guessing. The
 * module carries no hosting-platform dependency: the example
 * push-to-default-branch workflow and the documented `post-receive` hook both
 * run the same `journal aggregate` command, each in its own CI context — the
 * workflow in the runner's `CI`, the hook with `CI=true` — and a non-CI run
 * is refused before the first byte moves (issue #706, AC5).
 *
 * The decisions worth knowing, each pinned by `test/journal.test.mjs`:
 *
 *  - **Append at the end.** `docs/LOGS.md` is append-only (its own header says
 *    so), so the batch lands after the last entry — the same place a direct
 *    append would have put it — ordered newest-first within the batch, ties
 *    broken branch, then kind, then session, ascending. The committed history
 *    is never reordered.
 *  - **Validate everything, then mutate.** Every fragment is parsed and
 *    checked before the first byte moves, so a refusal leaves the journal and
 *    the carrier exactly as they were (O11).
 *  - **Already-present is not duplicated.** A fragment whose bytes are already
 *    in the journal is consumed without being appended — a crash between the
 *    append and the delete re-runs as a no-op instead of duplicating an entry.
 *  - **One entry per conversation per kind.** The entry slot is
 *    `(sessionId, kind)`, never the bytes (issue #675). The lint refuses a slot
 *    that is not one entry plus its declared corrections, naming every file; the
 *    aggregator keeps the newest of the set and records the fragments it
 *    superseded in its receipt, so a duplicate can neither pass the carrier
 *    nor append twice. The shared `local` slug names no conversation
 *    (`journal-write-grammar@1`), so it never collides.
 *  - **A stale entry is corrected, not rewritten.** A slot may hold one entry
 *    plus the corrections that declare it (issue #676): read newest-first,
 *    every fragment but the oldest names the one immediately older than it in
 *    its `Supersedes` cell, and the oldest (the entry) names nothing. The lint
 *    accepts exactly that chain and refuses every other multi-fragment slot;
 *    the aggregator's newest-wins consume then lands the correction once.
 *  - **The journal is never created.** A missing `docs/LOGS.md` is a refusal:
 *    the project creates its journal once (from the template's shape), the
 *    aggregator never invents one.
 *  - **A mechanical byte fault is quarantined, never a deadlock** (issue #927):
 *    a fragment whose only fault is a mechanical byte fault (missing trailing
 *    newline, wrong heading level, CR, empty) is moved untouched into the
 *    carrier's `quarantine/` dir and named in the receipt's `quarantined` rows,
 *    because the lint refuses the push and `log-immutability` refuses a
 *    session repair — a refusing aggregator left a human as the only writer.
 *    Identity and ambiguity faults keep refusing: those are judgment calls.
 */

import fs from "node:fs";
import path from "node:path";

import { JOURNAL_ERRATA_MARKERS } from "@gtrabanco/agentic-workflow-schema";

import {
  JOURNAL_DIR,
  compareNewestFirst,
  fragmentFault,
  isConversationSession,
  isSharedAnchor,
  sharedChain,
} from "./fragment.ts";
import type { FragmentRecord } from "./fragment.ts";

/** One fragment loaded for aggregation: its identity, bytes, and fault verdict. */
interface LoadedFragment extends FragmentRecord {
  supersedes: string | null;
  content: string;
  byteFault: string | null;
}

/** One refusal line the lint answers per faulty fragment or slot. */
export interface AggregateRefusal {
  name: string;
  names?: string[];
  reason: string;
}

/** One superseded fragment the aggregator consumed without appending. */
export interface SupersededRow {
  name: string;
  supersededBy: string;
}

/** One quarantined fragment: a mechanical byte fault moved aside. */
export interface QuarantinedRow {
  name: string;
  reason: string;
}

/** The lint's answer: ok, how many fragments were checked, and every refusal. */
export interface CheckJournalResult {
  ok: boolean;
  checked: number;
  refusals: AggregateRefusal[];
  journalDir: string;
}

/** The aggregation answer: names (not paths) in every list. */
export interface AggregateJournalResult {
  ok: true;
  appended: string[];
  alreadyPresent: string[];
  removed: string[];
  quarantined: QuarantinedRow[];
  superseded: SupersededRow[];
  log: string;
  fragments: number;
}

/** The options `aggregateJournal` and `checkJournal` accept. */
export interface AggregateOptions {
  root: string;
  journalDir?: string;
  logPath?: string;
}

/** What a slot's fragments share — the identity every refusal names. */
interface SlotIdentity {
  sessionId: string;
  kind: string;
  names: string[];
}

/** A refused aggregation. The CLI maps this to exit 2, "JOURNAL REFUSAL — <reason>". */
export class JournalAggregateError extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = "JournalAggregateError";
  }
}

/** The project journal, relative to the project root. */
export const DEFAULT_LOG = "docs/LOGS.md";

/**
 * The aggregator's execution context: the merge-to-main job, never a local
 * shell (issue #706). A local run consumes every pending fragment — including
 * other sessions' work — and each session used to improvise the identity and
 * the filter. The CLI refuses before the first byte moves; the library stays
 * callable so a test or an embedding job can drive it directly.
 *
 * `CI` is the generic convention every CI runner sets (`CI=true` by default);
 * naming a specific host here would break the crate's host-neutral contract
 * (issue #405 AC5).
 */
export function isCiRun(env: Record<string, string | undefined> = process.env): boolean {
  const value = String(env?.CI ?? "").toLowerCase();
  return value === "true" || value === "1";
}

/**
 * The entry slot the grammar names: one conversation, one kind. The timestamp
 * and the branch are not part of it — a second entry for the slot is a
 * duplicate however it is written (issue #468 S3, read side #675).
 */
function entrySlot(parsed: { kind: string; sessionId: string }): string {
  return `${parsed.kind}\u0000${parsed.sessionId}`;
}

/** `"a"`, `"a" and "b"`, `"a", "b" and "c"` — a refusal that names every file. */
function namedList(names: string[]): string {
  const quoted = names.map((name) => `"${name}"`);
  if (quoted.length === 1) return quoted[0];
  return `${quoted.slice(0, -1).join(", ")} and ${quoted[quoted.length - 1]}`;
}

/** What a slot's fragments have in common, in every chain refusal's wording. */
function slotIdentity({ sessionId, kind, names }: SlotIdentity): string {
  return `fragments ${namedList(names)} carry the same identity — session ${JSON.stringify(sessionId)}'s ${kind} entry; timestamps and branches do not distinguish an entry slot, and the grammar's unit is one entry per conversation per kind`;
}

/** The lint's one line for one slot whose fragments are not a correction chain. */
function chainReason({ identity, fragment, declared, expected }: { identity: SlotIdentity; fragment: string; declared: string | null; expected: string | null }): string {
  const marker = JOURNAL_ERRATA_MARKERS[0];
  if (expected === null) {
    return `${slotIdentity(identity)}; "${fragment}" is the oldest fragment of the slot and declares ${marker} "${declared}" — the oldest fragment is the entry a correction names, never a correction itself`;
  }
  if (declared === null) {
    return `${slotIdentity(identity)}; "${fragment}" declares no ${marker} cell, but "${expected}" is the fragment immediately older than it — a slot is one entry plus the corrections that name their immediate predecessor, so an undeclared second fragment is a duplicate`;
  }
  return `${slotIdentity(identity)}; "${fragment}" declares ${marker} "${declared}", but "${expected}" is the fragment immediately older than it — a slot is one entry plus the corrections that name their immediate predecessor, in order`;
}

/**
 * The lint's one line for one slot whose oldest fragment declares a shared-slug
 * target the writer's shared-anchor rule refuses, naming the scope or order it
 * broke instead of calling the target dangling.
 */
function sharedAnchorReason({ identity, fragment, declared, fragments }: { identity: SlotIdentity; fragment: FragmentRecord; declared: string; fragments: FragmentRecord[] }): string {
  const target = fragments.find((candidate) => candidate.name === declared && !isConversationSession(candidate.sessionId)) as FragmentRecord;
  const prefix = `${slotIdentity(identity)}; "${fragment.name}" is the slot's oldest fragment and declares ${JOURNAL_ERRATA_MARKERS[0]} "${declared}"`;
  if (target.kind !== fragment.kind) {
    return `${prefix} — the correction is a ${fragment.kind} entry and the shared target is a ${target.kind} entry; the shared chain is scoped to the correction's own kind`;
  }
  if (target.branch !== fragment.branch) {
    return `${prefix} — the correction is on branch ${JSON.stringify(fragment.branch)} and the shared target is on branch ${JSON.stringify(target.branch)}; the shared chain is scoped to the correction's own branch`;
  }
  const newest = sharedChain(fragments, { kind: fragment.kind, branch: fragment.branch })[0];
  if (newest.name !== target.name) {
    return `${prefix} — "${newest.name}" is the newest shared fragment on that branch and kind; a correction names the newest shared fragment, never an already-corrected one`;
  }
  return `${prefix} — the correction's second ${fragment.timestamp} is not newer than the shared target's ${target.timestamp}; a correction follows the shared fragment it corrects`;
}

/**
 * The lint's cross-fragment half (issues #675 and #676): group conforming
 * fragments by their entry slot and answer one refusal per slot that is not a
 * correction chain. The shared `local` slug is not a conversation, so it is
 * never grouped; a conversation fragment may anchor its chain to one shared
 * entry only through the writer's own shared-anchor rule (`isSharedAnchor`).
 */
function identityFaults(fragments: FragmentRecord[]): AggregateRefusal[] {
  const refusals: AggregateRefusal[] = [];
  const invalid = new Set<string>();
  for (const fragment of fragments) {
    if (fragment.supersedes === null) continue;
    if (!isConversationSession(fragment.sessionId)) {
      invalid.add(fragment.name);
      refusals.push({
        name: fragment.name,
        names: [fragment.name],
        reason: `fragment "${fragment.name}" carries the shared session slug ${JSON.stringify(fragment.sessionId)} and declares Supersedes "${fragment.supersedes}" — a correction is a conversation's act, and the shared slug never corrects anything (journal-write-grammar@1)`,
      });
    } else if (fragment.kind !== "narrative") {
      invalid.add(fragment.name);
      refusals.push({
        name: fragment.name,
        names: [fragment.name],
        reason: `fragment "${fragment.name}" is a ${fragment.kind} entry and declares Supersedes "${fragment.supersedes}" — --supersedes applies to a narrative entry, so a mechanical fragment's bytes are log render's`,
      });
    }
  }
  const slots = new Map<string, FragmentRecord[]>();
  for (const fragment of fragments) {
    if (!isConversationSession(fragment.sessionId)) continue;
    if (invalid.has(fragment.name)) continue;
    const slot = entrySlot(fragment);
    if (!slots.has(slot)) slots.set(slot, []);
    slots.get(slot)!.push(fragment);
  }
  for (const group of slots.values()) {
    const ordered = [...group].sort(compareNewestFirst);
    const names = ordered.map((fragment) => fragment.name).sort();
    const identity = { sessionId: ordered[0].sessionId, kind: ordered[0].kind, names };
    // A lone fragment chains against nothing: the oldest names nothing, so a
    // lone declared link dangles or points outside the slot (D2/D7) unless it
    // is the one shared anchor the writer's rule accepts.
    if (group.length < 2) {
      const only = ordered[0];
      if (only.supersedes !== null && !isSharedAnchor(only, fragments)) {
        const sharedTarget = fragments.some((candidate) => candidate.name === only.supersedes && !isConversationSession(candidate.sessionId));
        refusals.push({
          name: names[0],
          names,
          reason: sharedTarget
            ? sharedAnchorReason({ identity, fragment: only, declared: only.supersedes, fragments })
            : chainReason({ identity, fragment: only.name, declared: only.supersedes, expected: null }),
        });
      }
      continue;
    }
    for (const [index, fragment] of ordered.entries()) {
      const expected = index + 1 < ordered.length ? ordered[index + 1].name : null;
      if (fragment.supersedes === expected) continue;
      if (expected === null && isSharedAnchor(fragment, fragments)) continue;
      const sharedTarget = expected === null && fragment.supersedes !== null
        && fragments.some((candidate) => candidate.name === fragment.supersedes && !isConversationSession(candidate.sessionId));
      refusals.push({
        name: names[0],
        names,
        reason: sharedTarget
          ? sharedAnchorReason({ identity, fragment, declared: fragment.supersedes as string, fragments })
          : chainReason({ identity, fragment: fragment.name, declared: fragment.supersedes, expected }),
      });
      break;
    }
  }
  return refusals;
}

/**
 * One pending fragment: parsed identity + bytes, validated by the one predicate.
 * A fragment failing only a mechanical byte fault returns `byteFault` instead of
 * throwing — the aggregator's consume is the one door that can clear such bytes
 * (issue #927: the lint refuses the push, `log-immutability` refuses the session
 * repair, so a refusing aggregator left a human as the only writer). Identity
 * faults stay a throw: those are judgment calls, never byte repairs.
 */
function loadFragment(dir: string, name: string): LoadedFragment {
  let content: string;
  try {
    content = fs.readFileSync(path.join(dir, name), "utf8");
  } catch {
    throw new JournalAggregateError(`fragment "${name}" is not readable`);
  }
  const fault = fragmentFault(name, content, { identity: false });
  if (!fault.ok && fault.reason.startsWith("unparseable fragment name")) {
    throw new JournalAggregateError(fault.reason);
  }
  const identity = fault.ok ? fault.parsed : (fault as unknown as { parsed: FragmentRecord }).parsed;
  return {
    name,
    timestamp: identity?.timestamp ?? "",
    branch: identity?.branch ?? "",
    kind: identity?.kind ?? "",
    sessionId: identity?.sessionId ?? "",
    supersedes: (fault.ok ? fault.supersedes : null) as string | null,
    content,
    byteFault: fault.ok ? null : fault.reason,
  };
}

/**
 * The carrier's lint: validate every pending fragment, list every fault, move
 * no byte (issue #452 S3). `aggregate` refuses at the first fault because it
 * must not half-apply; a lint's job is the whole list, so a PR author sees all
 * of it in one run.
 *
 * Returns `{ ok, checked, refusals, journalDir }`; `ok` is true only for a
 * conforming carrier (which includes the `.gitkeep` placeholder, skipped by
 * the same rule the aggregator uses).
 */
export function checkJournal(options: AggregateOptions): CheckJournalResult {
  const root = options?.root;
  if (typeof root !== "string" || root === "") throw new JournalAggregateError("checkJournal: root is required");
  const journalDir = options?.journalDir ?? JOURNAL_DIR;
  const dir = path.join(root, journalDir);
  if (!fs.existsSync(dir)) return { ok: true, checked: 0, refusals: [], journalDir };
  if (!fs.statSync(dir).isDirectory()) throw new JournalAggregateError(`${journalDir} is not a directory`);
  const names = fs
    .readdirSync(dir)
    .filter((name) => fs.statSync(path.join(dir, name)).isFile() && name !== ".gitkeep")
    .sort();
  const refusals: AggregateRefusal[] = [];
  const conforming: FragmentRecord[] = [];
  for (const name of names) {
    let content: string;
    try {
      content = fs.readFileSync(path.join(dir, name), "utf8");
    } catch {
      refusals.push({ name, reason: `fragment "${name}" is not readable` });
      continue;
    }
    const fault = fragmentFault(name, content);
    if (!fault.ok) refusals.push({ name, reason: fault.reason });
    else conforming.push({ name, ...fault.parsed, supersedes: fault.supersedes });
  }
  // The second half (issues #675/#676): the entry slot is compared across
  // fragments, which the per-fragment loop can never see.
  refusals.push(...identityFaults(conforming));
  return { ok: refusals.length === 0, checked: names.length, refusals, journalDir };
}

/**
 * Aggregate the pending fragments into the journal.
 *
 * Returns `{ ok: true, appended, alreadyPresent, superseded, removed, log,
 * fragments }` — names, not paths, in every list — or throws
 * `JournalAggregateError` with the refusal reason. A missing or empty carrier
 * directory is a no-op receipt, not an error: there is nothing to aggregate.
 *
 * A colliding identity slot is consumed newest-first (issue #675, decision D1):
 * the set is already sorted newest-first, so the first fragment of a slot is
 * appended and every later one is consumed without appending and named in
 * `superseded` with the fragment that superseded it. The rule is the slot's,
 * never byte coincidence, and it consumes nothing when `docs/LOGS.md` is absent.
 */
export function aggregateJournal(options: AggregateOptions): AggregateJournalResult {
  const root = options?.root;
  if (typeof root !== "string" || root === "") throw new JournalAggregateError("aggregateJournal: root is required");
  const dir = path.join(root, options?.journalDir ?? JOURNAL_DIR);
  const logPath = path.join(root, options?.logPath ?? DEFAULT_LOG);

  if (!fs.existsSync(dir)) {
    return { ok: true, appended: [], alreadyPresent: [], removed: [], quarantined: [], superseded: [], log: options?.logPath ?? DEFAULT_LOG, fragments: 0 };
  }
  if (!fs.statSync(dir).isDirectory()) {
    throw new JournalAggregateError(`${options?.journalDir ?? JOURNAL_DIR} is not a directory`);
  }
  if (!fs.existsSync(logPath)) {
    throw new JournalAggregateError(`no journal at ${options?.logPath ?? DEFAULT_LOG} — the aggregator never creates one`);
  }

  const names = fs.readdirSync(dir).filter((name) => fs.statSync(path.join(dir, name)).isFile());
  // The carrier's one declared placeholder: a git repository cannot track an
  // empty directory, and an opted-in project's carrier IS empty between
  // aggregations — without the placeholder the directory would vanish from
  // the tree and the opt-in ("the directory's presence is the opt-in") would
  // silently evaporate after every full aggregation. The placeholder is
  // zero-byte and stays zero-byte (notes live in `journal.md` beside the
  // carrier), so it is skipped, never consumed; any other non-fragment name is
  // still refused (issue #374's differential found the gap, D13).
  const pending = names.filter((name) => name !== ".gitkeep");
  if (pending.length === 0) {
    return { ok: true, appended: [], alreadyPresent: [], removed: [], quarantined: [], superseded: [], log: options?.logPath ?? DEFAULT_LOG, fragments: 0 };
  }

  // Validate everything before the first byte moves. A fragment whose only
  // fault is a mechanical byte fault is quarantined — moved into the carrier's
  // quarantine dir untouched and named in the receipt — instead of refusing an
  // aggregation no other writer could ever clear (issue #927). Its slot plays
  // no part in the consume: its bytes never append and its identity never wins
  // a slot, so a quarantine cannot shadow a conforming correction.
  const loaded = pending.map((name) => loadFragment(dir, name));
  const quarantined: QuarantinedRow[] = [];
  const fragments: LoadedFragment[] = [];
  for (const fragment of loaded) {
    if (fragment.byteFault !== null) quarantined.push({ name: fragment.name, reason: fragment.byteFault });
    else fragments.push(fragment);
  }
  fragments.sort(compareNewestFirst);
  if (quarantined.length > 0) {
    const quarantineDir = path.join(dir, "quarantine");
    fs.mkdirSync(quarantineDir, { recursive: true });
    for (const entry of quarantined) {
      fs.renameSync(path.join(dir, entry.name), path.join(quarantineDir, entry.name));
    }
  }

  // Issue #675: one entry per conversation per kind. The sorted set is
  // newest-first, so the first fragment of a slot is the entry and the rest are
  // superseded — a differing timestamp is not a second entry slot, and the
  // decision never depends on the bytes (the old accidental rule).
  const kept: LoadedFragment[] = [];
  const superseded: SupersededRow[] = [];
  const winners = new Map<string, LoadedFragment>();
  // Every declared link, whichever identity declares it: a shared-slug fragment
  // is corrected by a conversation's entry, so it leaves the carrier by the same
  // rule a conversation's stale entry does instead of appending as current text.
  const corrected = new Map<string, string>(
    fragments.filter((fragment) => fragment.supersedes != null).map((fragment) => [fragment.supersedes as string, fragment.name]),
  );
  for (const fragment of fragments) {
    if (!isConversationSession(fragment.sessionId)) {
      const corrector = corrected.get(fragment.name);
      if (corrector !== undefined) superseded.push({ name: fragment.name, supersededBy: corrector });
      else kept.push(fragment);
      continue;
    }
    const slot = entrySlot(fragment);
    const winner = winners.get(slot);
    if (winner === undefined) {
      winners.set(slot, fragment);
      kept.push(fragment);
      continue;
    }
    superseded.push({ name: fragment.name, supersededBy: winner.name });
  }

  const log = fs.readFileSync(logPath, "utf8");
  const appended: string[] = [];
  const alreadyPresent: string[] = [];
  for (const fragment of kept) {
    if (log.includes(fragment.content)) {
      // A crash between the append and the delete re-presents this fragment;
      // consuming it keeps the re-run a no-op instead of duplicating an entry.
      alreadyPresent.push(fragment.name);
    } else {
      fs.appendFileSync(logPath, `\n${fragment.content}`);
      appended.push(fragment.name);
    }
    fs.rmSync(path.join(dir, fragment.name));
  }
  for (const fragment of superseded) fs.rmSync(path.join(dir, fragment.name));

  return {
    ok: true,
    appended,
    alreadyPresent,
    superseded,
    quarantined,
    removed: fragments.map((fragment) => fragment.name),
    log: options?.logPath ?? DEFAULT_LOG,
    fragments: fragments.length,
  };
}
