/**
 * session-close — the mechanical half of ending a session.
 *
 * `/log-session` asked a model to append a structured entry to `docs/LOGS.md`
 * and then *remember* to commit it. Two failures followed, both observed in the
 * field (issue #182):
 *
 * 1. The entry rode along **uncommitted** — the skill's own step 5 said so — so
 *    a later review in the same checkout hit a dirty tree authored by a
 *    different conversation and refused to run.
 * 2. "Verify there are no uncommitted changes" stayed a prose box that nothing
 *    checked, so a session could end with real work stranded in the worktree.
 *
 * This script makes both mechanical, and it computes every fact a model used to
 * re-derive by hand (branch, timestamp, commit count and range, files touched).
 *
 * **Why it does not write the log itself.** `docs/LOGS.md` is a durable record,
 * and this repository's `ledger-ownership@1` map allows exactly one non-test
 * script to rewrite a durable ledger (`agentic-workflow ledger-provenance`), and
 * admits no ledger outside `docs/features/` and `docs/fix/`. A session log is
 * therefore written by its own sanctioned writers — `/log-session` for the rich
 * entry, the session hooks for the mechanical one. This script owns the other
 * half: it proves the append was append-only, commits it, and names whatever is
 * still uncommitted. The only thing a model contributes is the prose.
 *
 * Two commands:
 *
 *   render  — print the entry (facts computed here) for the sanctioned writer to
 *             apply. Writes nothing.
 *   close   — refuse unless the log was appended to but not rewritten, commit
 *             it alone, then report leftovers. Exit 0 clean · 2 leftovers ·
 *             1 refused.
 *
 * It deliberately never runs `git add -A`: committing a concurrent
 * conversation's half-finished work is the hazard the entry exists to prevent.
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

import { createHash } from "node:crypto";

import { assertFragment } from "../journal/fragment.ts";
import { currentBranch, readSessionFacts, renderEntryBlockReceipt, resolveBase, summaryPlaceholder } from "../journal/block.ts";
import type { EntryBlockReceipt } from "../journal/block.ts";
import { commitMachineLedgers } from "../machine-ledger/index.ts";

/** The documented default; a project's documentation map may point elsewhere. */
export const DEFAULT_LOG = "docs/LOGS.md";

export interface PorcelainEntry {
  status: string;
  path: string;
}

export interface EntryReceiptInput {
  timestamp: string;
  branch: string;
  kind?: string;
  commits?: { count?: number; range?: string | null };
  files?: string;
  summary?: string;
  decisions?: string;
  next?: string;
}

export interface AppendedOnlyResult {
  ok: boolean;
  reason?: string;
  added?: string;
}

export interface UnsupportedClaim {
  claim: string;
  path: string;
  reason: string;
}

/** A typed refusal naming itself, its shape and the repair (issue #1161, S3). */
export interface CloseRefusal {
  type: "session-close-refused";
  name: string;
  detail: string;
  repair: string;
}

/** The stall a foreign `index.lock` holder produces (issue #1161, S3). */
export interface IndexLockStall {
  type: "index-lock-stall";
  path: string;
  ageMs: number;
  repair: string;
}

/** What a repeat close answers instead of a second commit (issue #1161, S3). */
export interface SessionDedupe {
  found: boolean;
  mode?: "log" | "fragment";
  hash?: string;
  fragment?: string;
}

interface ParsedArgs {
  _: string[];
  summary?: string;
  decisions?: string;
  next?: string;
  kind?: string;
  base?: string;
  log?: string;
}

/** `git status --porcelain` → `{status, path}` for every entry. */
export function parsePorcelain(output: string | null | undefined): PorcelainEntry[] {
  return String(output ?? "")
    .split("\n")
    .map((line) => line.replace(/\s+$/, ""))
    .filter(Boolean)
    .map((line) => ({ status: line.slice(0, 2).trim(), path: line.slice(3).trim() }));
}

/**
 * The entry block, in the log's own documented format. The layout is the crate
 * owner's (`src/journal/block.ts`, issue #452 S1/S7) so the session writer and
 * `journal write` cannot drift; `kind` selects the prose cells, exactly as it
 * always has.
 */
export function renderEntryReceipt({ timestamp, branch, kind = "manual", commits, files, summary, decisions, next }: EntryReceiptInput): EntryBlockReceipt {
  return renderEntryBlockReceipt({
    timestamp,
    branch,
    label: kind,
    commits,
    files,
    summary,
    decisions,
    next,
    prose: kind === "manual",
  });
}

/** The block alone — the shape the sanctioned writer appends. */
export function renderEntry(cells: EntryReceiptInput): string {
  return renderEntryReceipt(cells).block;
}

/**
 * The log may only ever grow. Anything else — a rewritten header, an edited old
 * entry, a truncated file — means the append did not happen and must not be
 * committed under a session-log message.
 */
export function appendedOnly(baseline: string | null | undefined, current: string | null | undefined): AppendedOnlyResult {
  const before = String(baseline ?? "");
  const after = String(current ?? "");
  if (!after.startsWith(before)) return { ok: false, reason: "the recorded log is not a prefix of the current one" };
  const added = after.slice(before.length);
  if (added.trim().length === 0) return { ok: false, reason: "nothing was appended" };
  // Filler bookkeeping never satisfies append-detection (issue #1161, S3).
  if (fillerBookkeeping(added)) {
    return { ok: false, reason: "only filler bookkeeping was appended (a placeholder Summary or facts-only stub is not an entry)" };
  }
  return { ok: true, added };
}

/** The `**Summary:**` lines, newest last. */
/**
 * The identity hash of one entry's first lines (issue #1161, S3): the dedupe
 * key `close` uses to answer a repeat close from the committed history instead
 * of writing a second commit or a stub. The first `## ` heading plus the
 * header's own lines up to the first blank line — what names the entry, not
 * its trailing prose. Leading preamble (`# Session log`) is skipped so a block
 * hashes the same whether it was read from the log or the appended bytes.
 */
export function entryHash(text: string | null | undefined): string {
  const lines = String(text ?? "")
    .split("\n")
    .map((line) => line.replace(/\s+$/u, ""));
  const start = lines.findIndex((line) => line.startsWith("## "));
  const window: string[] = [];
  for (let i = start === -1 ? 0 : start; i < lines.length; i++) {
    const line = lines[i];
    if (i > (start === -1 ? 0 : start) && (line.trim() === "" || line.startsWith("## "))) break;
    window.push(line);
  }
  return createHash("sha256").update(window.join("\n")).digest("hex").slice(0, 16);
}

/** The last `## ` block of a journal text — the entry a close last appended. */
export function lastEntryBlock(text: string | null | undefined): string {
  const blocks = String(text ?? "")
    .split(/^(?=## )/mu)
    .filter((block) => block.startsWith("## "));
  return blocks[blocks.length - 1] ?? "";
}

/**
 * Whether the appended bytes are filler bookkeeping alone — a placeholder
 * `Summary: x` stub, whitespace, or a facts-only mechanical line with no
 * summary cell (issue #1161, S3). Filler never satisfies append-detection.
 */
export function fillerBookkeeping(added: string | null | undefined): boolean {
  const text = String(added ?? "");
  if (text.trim() === "") return true;
  const cells = text.replace(/^## .*$/gmu, "").replace(/^- \*\*Commits:\*\*.*$/gmu, "").replace(/^- \*\*Files:\*\*.*$/gmu, "");
  if (cells.trim() === "") return true;
  const found = summaries(text);
  if (found.length === 0) return true;
  return found.every((summary) => summaryPlaceholder(summary) || /^[_\-\s]+$/u.test(summary));
}

/**
 * The dedupe read for `close` (issue #1161, S3): is this entry already in the
 * committed history — either a block in the log whose first lines hash to the
 * loaded entry's, or a committed fragment whose name carries this session?
 */
export function sessionDedupe(
  source: string | { fragments: string[] },
  entryOrName: string,
): SessionDedupe {
  if (typeof source === "string") {
    const loaded = entryHash(entryOrName);
    for (const block of String(source).split(/^(?=## )/mu)) {
      if (!block.startsWith("## ")) continue;
      if (entryHash(block) === loaded) return { found: true, mode: "log", hash: loaded };
    }
    return { found: false };
  }
  const fragments = source.fragments;
  if (fragments.includes(entryOrName)) {
    return { found: true, mode: "fragment", fragment: entryOrName };
  }
  return { found: false };
}

/** A typed close refusal: name, detail, repair — printed as one stderr line. */
export function closeRefusal(name: string, detail: string, repair?: string): CloseRefusal {
  return {
    type: "session-close-refused",
    name,
    detail,
    repair: repair ?? "write the entry with `session-close render` + /log-session, then re-run close",
  };
}

/** The typed stall a held `index.lock` is: cooperated with, never removed. */
export function gitIndexLock(state: { present: boolean; path?: string; ageMs?: number }): IndexLockStall | null {
  if (!state.present) return null;
  return {
    type: "index-lock-stall",
    path: state.path ?? ".git/index.lock",
    ageMs: state.ageMs ?? 0,
    repair: "another git process holds index.lock — wait for it to finish and retry (a stale lock older than 60s may be removed by its owner)",
  };
}

/** The shared stall message: names the lock and the repair, one line. */
function formatIndexLockStall(stall: IndexLockStall): string {
  return `${stall.type}: ${stall.path} is held (${stall.ageMs}ms) — ${stall.repair}`;
}

export function summaries(text: string | null | undefined): string[] {
  return [...String(text ?? "").matchAll(/^- \*\*Summary:\*\* (.*)$/gm)].map((match) => match[1].trim());
}

/** A one-line commit subject from the appended summary — first sentence, capped. */
export function commitSubject(summary: string | null | undefined, fallback = "log session"): string {
  const flat = String(summary ?? "")
    .replace(/\s+/g, " ")
    .trim();
  const first = flat.split(/(?<=[.!?])\s/)[0] || fallback;
  return first.length > 72 ? `${first.slice(0, 71)}…` : first;
}

/**
 * The subject body spliced after `docs(log): `, normalized so it passes the
 * scaffold's own commitlint conventions (issue #1161, S2; audit Fmw-33 —
 * `subject-case` refused a sentence-cased body, webs ×2). The default
 * `subject-case` rule forbids sentence-case / start-case / pascal-case /
 * upper-case bodies: lowercase the first ASCII letter and drop a trailing full
 * stop (`subject-full-stop`), so the spliced header is conventional.
 */
export function commitlintSubject(summary: string | null | undefined, fallback = "log session"): string {
  let body = commitSubject(summary, fallback);
  body = body.replace(/^([^A-Za-z]*)([A-Za-z])/u, (_whole, lead: string, letter: string) => `${lead}${letter.toLowerCase()}`);
  body = body.replace(/[.]+$/u, "");
  return body;
}

// ---------------------------------------------------------------------------
// Adapters
// ---------------------------------------------------------------------------

interface GitResult {
  status: number | null;
  stdout: string;
  stderr: string;
  error?: Error;
}

function git(args: string[]): GitResult {
  // maxBuffer: the session log is a durable journal that only grows — it has
  // already outgrown spawnSync's 1 MB default, so `git show HEAD:<log>` (the
  // append-only baseline read) returned ENOBUFS and `close` crashed with exit 1
  // instead of committing. 64 MB keeps every reader well clear of that edge.
  const result = spawnSync("git", args, {
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
    // #1129: the close's own commit must not pay the telemetry pre-commit hook
    // — the hook runs the reconstructor and re-stages the carriers inside the
    // commit, which is exactly the hook+sweep composition that multiplied a
    // commit per close attempt (same hatch `commitMachineLedgers`' git() sets).
    env: { ...process.env, AGENTIC_WORKFLOW_SKIP_TELEMETRY_HOOK: "1" },
  });
  if (result.error) throw new Error(`git not runnable: ${result.error.message}`);
  return {
    status: result.status,
    stdout: typeof result.stdout === "string" ? result.stdout : String(result.stdout ?? ""),
    stderr: typeof result.stderr === "string" ? result.stderr : String(result.stderr ?? ""),
  };
}

function mustGit(args: string[]): string {
  const result = git(args);
  if (result.status !== 0) throw new Error(`git ${args.join(" ")} failed: ${(result.stderr || "").trim()}`);
  return result.stdout;
}

/** The repository's base branch, resolved the same way the skills do. An
 * explicit `--base` that does not resolve is a usage error, never a silent
 * fallback to `origin/main` (issue #182 F7). The resolution itself lives with
 * the facts it bounds (`src/journal/block.ts`). */
function baseOf(explicit?: string): string | null {
  return resolveBase(process.cwd(), explicit);
}


/**
 * Prose that claims a path is absent, contradicted by the tree (#318 S9 4b).
 *
 * The entry's facts are computed here, but `Summary`/`Decisions`/`Next` are prose
 * a model supplies, and prose is where a stale view of the branch becomes a claim
 * nobody re-derives. The first session on this feature logged "Skipped: S3 (no
 * .github/PR template exists)" while both templates sat on disk carrying the very
 * section, and "40 rows, all planned" against a ledger at 38 verified — a log that
 * lies is worse than no log, because the next reader trusts it.
 *
 * A model may not assert that something does not exist without the check that
 * settles it, so any path a narrative names with an absence verb must actually be
 * absent, and any path it names with an existence verb must actually exist. The
 * test is deliberately narrow: it reads paths, never opinions, because a sentence
 * about design has nothing to verify and an opinion is not a claim.
 *
 * @param {string} text — the prose cells of one entry
 * @param {string} root — the repository root paths resolve against
 * @returns {Array<{claim: string, path: string, reason: string}>}
 */
export function unsupportedFileClaims(text: string, root: string): UnsupportedClaim[] {
  const prose = String(text ?? "");
  const pathPattern = /`([\w./-]+\.(?:md|mjs|js|ts|json|yml|yaml)|[\w-]+\/[\w./-]+)`/g;
  const absentVerb = /\b(?:no|not|without|missing|absent|does not exist|doesn't exist)\b/i;
  const presentVerb = /\b(?:exists|present|carries|ships|landed|is there)\b/i;
  const found = [];
  for (const line of prose.split("\n")) {
    for (const match of line.matchAll(pathPattern)) {
      const candidate = match[1];
      if (!candidate.includes("/") && !candidate.endsWith(".md") && !candidate.endsWith(".mjs")) continue;
      const exists = fs.existsSync(path.join(root, candidate));
      // The verb must be near the path, not anywhere in the line: a line listing
      // several paths says different things about each.
      const around = line.slice(Math.max(0, match.index - 60), match.index + candidate.length + 60);
      if (absentVerb.test(around) && exists) {
        found.push({ claim: line.trim(), path: candidate, reason: "claimed absent but it exists" });
      } else if (presentVerb.test(line) && !absentVerb.test(around) && !exists) {
        found.push({ claim: line.trim(), path: candidate, reason: "claimed present but it does not exist" });
      }
    }
  }
  return found;
}

const USAGE = `usage: session-close <command> [options]

  render  --summary <text|@file|-> [--decisions <text>] [--next <text>]
          [--kind manual|auto] [--base <ref>]
          Print the entry block with the git facts filled in. Writes nothing;
          the sanctioned writer (\\\`/log-session\\\`, the session hook) applies it.

  close   [--log <path>] [--base <ref>]
          Refuse unless the log was appended to (never rewritten), commit it
          alone, then commit the pending machine-owned ledger class and report
          what is still uncommitted (issue #727 S1b — the class's commit point
          for a skills-only install, where no extension teardown exists).
          In a fragment-carrier project (issue #405), refuse unless new
          fragments were added under .agentic-workflow/journal/ and
          docs/LOGS.md was NOT touched — the aggregator owns the journal there.
          --log names the journal that guard protects (docs/LOGS.md by default).
          Exit 0 clean · 2 leftovers (named) · 1 refused.
`;

const VALUE_FLAGS = new Set(["--summary", "--decisions", "--next", "--kind", "--base", "--log"]);

/** Closed flag set: an unknown or misspelled flag is a usage error, never a
 * silent default, and `--flag=value` is accepted (issue #182 F5). */
function parseArgs(argv: string[]): ParsedArgs {
  const opts: ParsedArgs = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (!token.startsWith("-") || token === "-") {
      opts._.push(token);
      continue;
    }
    const eq = token.indexOf("=");
    const rawName = eq === -1 ? token : token.slice(0, eq);
    const inline = eq === -1 ? undefined : token.slice(eq + 1);
    if (!VALUE_FLAGS.has(rawName)) throw new Error(`unknown flag: ${rawName}`);
    const value = inline ?? argv[++i];
    if (value === undefined) throw new Error(`${rawName} needs a value`);
    opts[rawName.slice(2) as keyof ParsedArgs] = value as never;
  }
  return opts;
}

function readValue(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  if (value === "-") return fs.readFileSync(0, "utf8");
  if (value.startsWith("@")) return fs.readFileSync(value.slice(1), "utf8");
  return value;
}

/**
 * `git show HEAD:<rel>` — an untracked log has an empty baseline. Only the
 * *absent* case is an empty baseline: a HEAD that does not resolve, or a
 * committed path git cannot read, fails closed instead of emptying the baseline
 * and letting `appendedOnly` accept any rewrite (issue #182 F8).
 */
function baselineOf(rel: string): string {
  const spec = `HEAD:${rel}`;
  if (git(["rev-parse", "--verify", "--quiet", "HEAD"]).status !== 0) {
    throw new Error(`cannot establish the ${rel} baseline: HEAD does not resolve`);
  }
  if (git(["cat-file", "-e", spec]).status !== 0) return "";
  const result = git(["show", spec]);
  if (result.status !== 0) {
    throw new Error(`git could not read the committed ${rel}: ${(result.stderr || "").trim() || "unknown error"}`);
  }
  return result.stdout;
}

function relativeToRoot(logPath: string): string {
  const top = mustGit(["rev-parse", "--show-toplevel"]).trim();
  return path.relative(top, logPath).split(path.sep).join("/");
}

/** The session-log fragment carrier, relative to the project root (issue #405). */
export const FRAGMENT_DIR = ".agentic-workflow/journal";

/**
 * Whether the project opted into the fragment carrier: the directory's presence
 * is the opt-in, and it flips `close` from "the log grew" to "fragments were
 * added and the journal was not touched" (AC1).
 */
function carrierMode(top: string): boolean {
  try {
    return fs.statSync(path.join(top, FRAGMENT_DIR)).isDirectory();
  } catch {
    return false;
  }
}

/** The names HEAD tracks under the carrier, sorted — an uncommitted carrier is an empty baseline. */
function committedFragments(rel: string): string[] {
  if (git(["rev-parse", "--verify", "--quiet", "HEAD"]).status !== 0) {
    throw new Error(`cannot establish the ${rel} baseline: HEAD does not resolve`);
  }
  const result = git(["ls-tree", "-r", "--name-only", "HEAD", "--", rel]);
  if (result.status !== 0) {
    throw new Error(`git could not list the committed fragments: ${(result.stderr || "").trim() || "unknown error"}`);
  }
  // ls-tree answers full paths; the carrier's namespace is the directory itself.
  return result.stdout
    .split("\n")
    .filter(Boolean)
    .map((entry) => (entry.startsWith(`${rel}/`) ? entry.slice(rel.length + 1) : entry))
    .sort();
}

/** The git directory's own `index.lock`, when a foreign holder has it — a
 * typed stall, cooperated with and never deleted (issue #1161, S3). */
function heldIndexLock(): IndexLockStall | null {
  const gitPath = git(["rev-parse", "--git-path", "index.lock"]);
  if (gitPath.status !== 0) return null;
  const lockPath = path.isAbsolute(gitPath.stdout.trim())
    ? gitPath.stdout.trim()
    : path.join(mustGit(["rev-parse", "--show-toplevel"]).trim(), gitPath.stdout.trim());
  let ageMs = 0;
  try {
    ageMs = Math.max(0, Date.now() - fs.statSync(lockPath).mtimeMs);
  } catch {
    return null;
  }
  return gitIndexLock({ present: true, path: lockPath, ageMs });
}

/** The fragment close: new fragments committed alone, the journal file untouchable.
 * `journalRel` is the file the guard protects — `--log` when the caller names one,
 * so the explicit flag selects which journal must stay untouched, never ignored. */
function closeFragments(rel: string, journalRel: string) {
  const top = mustGit(["rev-parse", "--show-toplevel"]).trim();
  const dir = path.join(top, rel);
  const committed = committedFragments(rel);
  const working = fs.readdirSync(dir).filter((name) => fs.statSync(path.join(dir, name)).isFile()).sort();

  const deleted = committed.filter((name) => !working.includes(name));
  if (deleted.length > 0) {
    throw new Error(`committed fragment(s) were deleted (${deleted.join(", ")}) — a deletion is a lost entry, not a session entry`);
  }
  const modified = committed.filter((name) => baselineOf(`${rel}/${name}`) !== fs.readFileSync(path.join(dir, name), "utf8"));
  if (modified.length > 0) {
    throw new Error(`committed fragment(s) were edited (${modified.join(", ")}) — append-only holds at fragment level too`);
  }
  const added = working.filter((name) => !committed.includes(name));
  if (added.length === 0) {
    // A repeat close on a session already closed: the fragment this session
    // wrote is already committed — no new fragment is a dedupe answer, not a
    // refusal (issue #1161, S3), and no stub is ever written for it.
    const last = committed[committed.length - 1];
    if (last !== undefined) {
      const dedupe: SessionDedupe = { found: true, mode: "fragment", fragment: last };
      const leftovers = parsePorcelain(git(["status", "--porcelain"]).stdout).map((item) => `${item.status} ${item.path}`);
      return {
        committed: false,
        sha: mustGit(["rev-parse", "HEAD"]).trim().slice(0, 8),
        carrier: rel,
        log: journalRel,
        fragments: 0,
        dedupe,
        machineLedgers: sweepMachineLedgers(top),
        preExistingDirty: leftovers,
        leftovers,
        clean: leftovers.length === 0,
      };
    }
    throw new Error(`no new fragment under ${rel} — write the entry first (a fragment per session), then re-run close`);
  }

  // Issue #452 S5 / D1 (validate-at-close): every added fragment answers the
  // same predicate the aggregator and the carrier lint use, before the first
  // `git add`. The incident fragment — a writer label in the kind slot, a body
  // without its terminator — used to be committed here silently and only
  // refused hours later by the weekly aggregation or the publish gate.
  const addedContent = new Map<string, string>();
  for (const name of added) {
    const text = fs.readFileSync(path.join(dir, name), "utf8");
    try {
      assertFragment(name, text);
    } catch (error) {
      throw new Error(`${(error as Error).message} — refusing to commit a fragment the aggregator cannot read`);
    }
    addedContent.set(name, text);
  }

  // The carrier's contract (AC1): in fragment mode nothing may touch the
  // journal directly — the merge-to-main aggregator is its only writer.
  const logStatus = git(["status", "--porcelain", "--", journalRel]);
  if (logStatus.stdout.trim() !== "") {
    throw new Error(
      `${journalRel} was modified while the fragment carrier is opted in (${rel}) — write a fragment instead; the aggregator owns the journal`,
    );
  }

  const first = addedContent.get(added[0]) as string;
  // The commit subject is the entry's own Summary when it has one, else the heading.
  const summary = /^- \*\*Summary:\*\* (.*)$/mu.exec(first)?.[1];
  const heading = /^## (.*)$/mu.exec(first)?.[1];
  const subject = commitSubject(summary ?? heading ?? "", "journal fragment");
  const splice = commitlintSubject(summary ?? heading ?? "", "journal fragment");
  const stall = heldIndexLock();
  if (stall !== null) throw new Error(formatIndexLockStall(stall));
  const preDirty = parsePorcelain(git(["status", "--porcelain"]).stdout);
  mustGit(["add", "--", ...added.map((name) => `${rel}/${name}`)]);
  mustGit(["commit", "-m", `docs(log): ${splice}`, "--", rel]);
  const sha = mustGit(["rev-parse", "HEAD"]).trim();
  const machineLedgers = sweepMachineLedgers(top);

  const leftovers = parsePorcelain(git(["status", "--porcelain"]).stdout).map((item) => `${item.status} ${item.path}`);
  return {
    committed: true,
    sha: sha.slice(0, 8),
    carrier: rel,
    log: journalRel,
    fragments: added.length,
    subject,
    machineLedgers,
    preExistingDirty: preDirty.map((item) => item.path),
    leftovers,
    clean: leftovers.length === 0,
  };
}

/**
 * The machine-owned ledgers this close leaves pending, committed by the class's
 * own reader (issue #727 S1b). The log or the fragment was committed above, by
 * this command, alone; what remains is the telemetry ledger and any fragment a
 * previous writer left behind. A clean class and a held lock are both `clean`
 * outcomes for the session — the class is append-only, so the next cycle carries
 * the row — while a failed commit is reported by name.
 */
function sweepMachineLedgers(top: string) {
  const outcome = commitMachineLedgers({ root: top, zone: "auto" });
  return { status: outcome.status, sha: outcome.sha, paths: outcome.paths, subject: outcome.subject };
}

/** The command: `render` prints the entry's facts, `close` refuses unless the log
 * was appended to, commits it alone and reports what is left. The project it
 * acts on is the working directory, exactly as it always was.
 */
function run(argv: string[]): number | void {
  const command = argv[0];
  if (!command || command === "--help" || command === "-h") {
    process.stdout.write(USAGE);
    return;
  }
  if (!["render", "close"].includes(command)) throw new Error(`unknown command "${command}"\n\n${USAGE}`);
  const opts = parseArgs(argv.slice(1));

  if (command === "render") {
    const summary = readValue(opts.summary);
    const kind = opts.kind ?? "manual";
    if (kind === "manual" && !String(summary ?? "").trim()) {
      throw new Error("--summary is required: the facts are computed here, but the narrative is yours");
    }
    // #318 S9 4b: the narrative may not assert the tree's state without the check
    // that settles it. A path the prose calls absent must be absent; one it calls
    // present must exist. Refusing here keeps a false claim out of the log, which
    // is the only place it can no longer be corrected in place.
    const claims = unsupportedFileClaims([summary, opts.decisions, opts.next].filter(Boolean).join("\n"), process.cwd());
    if (claims.length > 0) {
      const lines = claims.map((claim) => `  ${claim.path} — ${claim.reason}\n    in: ${claim.claim}`);
      throw new Error(
        `the narrative contradicts the tree (${claims.length} claim(s)) — re-derive it before logging:\n${lines.join("\n")}`,
      );
    }
    const facts = readSessionFacts(process.cwd(), baseOf(opts.base));
    const branch = currentBranch(process.cwd());
    // The composer redacts the credential shapes out of the prose (issue #935),
    // and the count goes to stderr: the block is the machine answer this command
    // prints, while the warning is progress — the writer's own receipt channel.
    const passage = renderEntryReceipt({
      timestamp: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
      branch,
      kind,
      commits: facts.commits,
      files: facts.files,
      summary,
      decisions: opts.decisions,
      next: opts.next,
    });
    process.stdout.write(passage.block);
    if (passage.redactions.length > 0) {
      const total = passage.redactions.reduce((sum, row) => sum + row.count, 0);
      const counted = passage.redactions.map((row) => `${row.kind} ×${row.count}`).join(", ");
      process.stderr.write(
        `session-close: redacted ${total} credential shape${total === 1 ? "" : "s"} in the entry — ${counted}. The block above is what the journal takes; the values never reach it.\n`,
      );
    }
    return;
  }

  // close
  const top = mustGit(["rev-parse", "--show-toplevel"]).trim();
  if (carrierMode(top)) {
    // `--log` stays meaningful in carrier mode: it names the journal the guard
    // protects, so an explicit path is honored instead of silently ignored.
    const journalRel = opts.log === undefined ? DEFAULT_LOG : relativeToRoot(path.resolve(opts.log));
    const report = closeFragments(FRAGMENT_DIR, journalRel);
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
    process.exitCode = report.clean ? 0 : 2;
    return;
  }
  const logPath = path.resolve(opts.log ?? DEFAULT_LOG);
  if (!fs.existsSync(logPath)) {
    throw new Error(`no session log at ${logPath} — create it (see template/docs/LOGS.md) or pass --log`);
  }
  const rel = relativeToRoot(logPath);
  const baseline = baselineOf(rel);
  const current = fs.readFileSync(logPath, "utf8");
  const verdict = appendedOnly(baseline, current);
  if (!verdict.ok) {
    // A repeat close on a session already committed is exit 0 with a dedupe
    // answer, never a second commit and never a filler stub (issue #1161, S3).
    const loaded = sessionDedupe(current, lastEntryBlock(baseline));
    if (loaded.found) {
      const dedupe: SessionDedupe = { found: true, mode: "log", hash: loaded.hash };
      const leftovers = parsePorcelain(git(["status", "--porcelain"]).stdout).map((item) => `${item.status} ${item.path}`);
      const report = {
        committed: false,
        sha: mustGit(["rev-parse", "HEAD"]).trim().slice(0, 8),
        log: rel,
        dedupe,
        machineLedgers: sweepMachineLedgers(top),
        preExistingDirty: leftovers,
        leftovers,
        clean: leftovers.length === 0,
      };
      process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
      process.exitCode = report.clean ? 0 : 2;
      return;
    }
    const refusal = closeRefusal("not-appended", `${rel} was not appended to (${verdict.reason})`);
    throw new Error(`${refusal.name}: ${refusal.detail} — ${refusal.repair}`);
  }
  const stall = heldIndexLock();
  if (stall !== null) throw new Error(formatIndexLockStall(stall));

  const appended = summaries(verdict.added);
  const subject = commitSubject(appended[appended.length - 1], "session entry");
  const splice = commitlintSubject(appended[appended.length - 1], "session entry");
  const preDirty = parsePorcelain(git(["status", "--porcelain"]).stdout);
  mustGit(["add", "--", rel]);
  mustGit(["commit", "-m", `docs(log): ${splice}`, "--", rel]);
  const sha = mustGit(["rev-parse", "HEAD"]).trim();
  const machineLedgers = sweepMachineLedgers(top);

  const leftovers = parsePorcelain(git(["status", "--porcelain"]).stdout).map((item) => `${item.status} ${item.path}`);
  const report = {
    committed: true,
    sha: sha.slice(0, 8),
    log: rel,
    subject,
    machineLedgers,
    preExistingDirty: preDirty.map((item) => item.path),
    leftovers,
    clean: leftovers.length === 0,
  };
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  // A clean close is exit 0. Anything left over is named and is exit 2: the
  // session may still finish, but the tree it leaves behind is not silent.
  process.exitCode = report.clean ? 0 : 2;
}

/**
 * The command's entry: a git or filesystem failure is a named refusal (exit 1),
 * never a stack trace, and the process's own exit code is left to `run`.
 */
export function main(argv: string[] = process.argv.slice(2)): number | void {
  try {
    return run(argv);
  } catch (error) {
    process.stderr.write(`session-close: ${(error as Error).message}\n`);
    return 1;
  }
}
