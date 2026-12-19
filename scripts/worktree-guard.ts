#!/usr/bin/env node
/**
 * worktree-guard.ts — the worktree audit (issue #476).
 *
 * The incident: finished sessions left worktrees behind — some detached,
 * which pi-web lists as "detached" — and they accumulated until the owner
 * cleaned them by hand. A second failure mode surfaced the same day: a
 * session mover severed the worktree `.git` link files, and the corrupted
 * worktrees then leaked their git-administration files (HEAD, gitdir, index,
 * commondir, logs/) into the working tree as untracked junk. This gate
 * audits `git worktree list --porcelain` and fails on the leftover
 * signatures:
 *
 *   CORRUPTED  a registered worktree whose directory lost its `.git` link
 *              file — the administration metadata then bleeds into the
 *              working tree; `--prune` repairs it with `git worktree repair`
 *              (non-destructive: working files and commits are never touched)
 *   PRUNABLE   the worktree's directory vanished (stale admin metadata)
 *   OUTSIDE    a non-primary worktree outside the legal home
 *              (`--home`, default `<repo>/.worktrees`)
 *   ADMIN_NAMESPACE
 *              a worktree whose path starts with `<repo>/.git/worktrees/` —
 *              git's private worktree-administration namespace, where any
 *              `git worktree prune` deletes the container recursively with
 *              the working tree and its uncommitted work inside it (exit 0,
 *              no warning). `--prune` never removes or moves one: relocating
 *              a live checkout underneath a running session is the
 *              collateral-damage class this finding closes
 *   DETACHED   a non-primary worktree with a detached HEAD (skipped while a
 *              rebase/merge/cherry-pick is in progress — the primary checkout
 *              is legitimately detached mid-operation)
 *   STALE      a non-primary worktree on a branch fully merged into the base
 *              (origin/main when it resolves, main otherwise) — the finished
 *              unit nobody removed; a dirty tree appends a dirty marker
 *
 * `--prune` fixes what it can: `git worktree repair` for corrupted links,
 * `git worktree remove` for clean leftovers, and a `SKIP — dirty; remove
 * manually` line for a dirty worktree (never removed, never forced). The one
 * `git worktree prune` it needs — to reclaim the vanished entries — goes
 * through `scripts/worktree-prune-guard.ts`, so `aw.worktreePrunePolicy`
 * governs it like every other prune the workflow performs (issue #693): a
 * `deny` leaves the PRUNABLE findings in place and prints one `GATE <reason>`
 * line, and an `ask` prompt reaches this command's own stdin — the operator
 * answers at their terminal, and a run with no answer channel refuses instead
 * of hanging. Branches are never deleted — a removed
 * branch worktree prints `SUGGEST git branch -D <branch>` instead. The
 * primary checkout is never a finding and never touched.
 *
 * ## The audited scope (issue #913)
 *
 * The 2026-12-10 incident: the push gate ran this audit over the **whole box**,
 * so another session's merged-and-clean worktree — legitimately `STALE`, its
 * owner mid-rebase or about to land its verdict — failed an innocent unit's
 * push five times in one PR. `--scope <ref|path>` (repeatable) narrows **what
 * blocks**, never what is checked:
 *
 *   - a `ref` scope matches the worktree whose branch is that ref **and** the
 *     flat-name path the repo law derives from it
 *     (`fix/913-x` → `<repo>/.worktrees/fix-913-x`), so a worktree of the pushed
 *     unit that lost its branch line mid-recreate is still judged;
 *   - a `path` scope matches that worktree by absolute path (the gate scopes to
 *     the pushing checkout this way);
 *   - a signature **inside** the scope blocks exactly as it always did; one
 *     outside it prints `REPORT <path> — <CODE>: … · foreign to the audited
 *     scope` and never changes the verdict;
 *   - with no `--scope` the whole repository is the audit's own — the manual
 *     sweep keeps its mandate.
 *
 * `--prune` touches only what blocks: a foreign worktree is never removed by a
 * scoped run, however stale it looks.
 *
 * ## Session attribution (issue #913, fix B)
 *
 * Git metadata cannot say whether a worktree is a leftover or in flight. The pi
 * extension stamps the worktree it runs in
 * (`<per-worktree git dir>/aw-session.json`, contract `worktree-session@1`, the
 * shape its writer owns: `packages/pi-agentic-workflow/src/worktree-session.ts`),
 * and this audit reads it. A stamped worktree whose recorded pid is alive on the
 * recorded host, or whose stamp is younger than `--live-ttl` (default 900 s), is
 * **live**: its signature becomes a `REPORT … — LIVE: <CODE>: … · session <id>`
 * line, `--prune` answers `SKIP … — live session <id>` and leaves it alone, and
 * the whole-repo sweep stops failing on a session that is still working. A stamp
 * that does not parse, names another contract, or is stale is no attribution and
 * changes nothing. An in-scope worktree is judged whatever its stamp: the pusher's
 * own housekeeping is the pusher's.
 *
 * stdout: a `worktree-guard —` header with the worktree count, one
 * `FINDING <path> — <CODE>: <detail>` line per finding in path order, the
 * REPAIRED/PRUNED/SKIP/SUGGEST lines when pruning, the `REPORT <path> — <CODE>:`
 * lines (report-only: OUTSIDE, a foreign signature, a LIVE session), the
 * remaining tally, then the verdict. exit: 0 only when the verdict is `PASS`;
 * 1 on findings; 2 on usage. Its sibling suite is `tests/worktree-guard.test.mjs`.
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const DEFAULT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PRUNE_GUARD = path.join(path.dirname(fileURLToPath(import.meta.url)), "worktree-prune-guard.ts");

/** The stamp contract this reader accepts — its writer owns the shape. */
const SESSION_CONTRACT = "worktree-session@1";

/** How old a stamp may be and still describe a live session: a session refreshes
 *  it on every turn, so a stamp older than this belongs to a process nobody can
 *  see (the pid half answers first when the session runs on this host). */
const DEFAULT_LIVE_TTL_SECONDS = 900;

const USAGE = `usage: worktree-guard [--repo <dir>] [--home <dir>] [--scope <ref|path>]... [--live-ttl <seconds>] [--prune] [--json]

  --repo <dir>  the repository to audit (default: this one)
  --home <dir>  the legal worktree home (default: <repo>/.worktrees)
  --scope <ref|path>
                audit this ref's worktree (its branch and its flat-name path)
                or this path; repeatable. A signature inside the scope blocks,
                one outside it is reported. Omit to audit the whole repository
  --live-ttl <seconds>
                how old a worktree-session@1 stamp may be and still count as a
                live session (default: ${DEFAULT_LIVE_TTL_SECONDS}; 0 disables the age rule)
  --prune       fix what the audit flagged: repair corrupted links, prune
                vanished entries, remove clean leftovers; dirty worktrees are
                skipped, never forced
  --json        one JSON object instead of the fixed text block

stdout: one "FINDING <path> — <CODE>" line per finding, the REPORT lines
(report-only), the REPAIRED/PRUNED/SKIP/SUGGEST lines when pruning, the tally,
the verdict.
exit: 0 pass · 1 findings · 2 usage`;

const IN_PROGRESS_MARKERS = ["rebase-merge", "rebase-apply", "MERGE_HEAD", "CHERRY_PICK_HEAD"];

/** One parsed `git worktree list --porcelain` entry. */
export interface WorktreeEntry {
  path: string;
  branch: string | null;
  detached: boolean;
  bare: boolean;
  prunable: string | null;
}

/** The parsed guard argv. */
export interface GuardArgs {
  repo: string;
  home: string | null;
  prune: boolean;
  json: boolean;
  scopes: string[];
  liveTtl: number;
}

/** One session stamp recorded in a worktree's admin dir. */
export interface SessionStamp {
  contract?: unknown;
  host?: unknown;
  pid?: unknown;
  updated?: unknown;
  session?: unknown;
}

/** A path-scope or ref-scope matcher. */
export type ScopeMatcher =
  | { kind: "path"; path: string }
  | { kind: "ref"; branch: string; flat: string };

/** One blocking finding. */
export interface Finding {
  path: string;
  code: string;
  detail: string;
  branch?: string;
  dirty?: boolean;
}

/** One report-only line. */
export interface Report {
  path: string;
  code: string;
  detail: string;
  session?: string | null;
  live?: boolean;
  foreign?: boolean;
}

/** The options `audit` accepts. */
export interface AuditOptions {
  scopes?: string[];
  liveTtl?: number;
  now?: number;
}

/** The audit answer: entries, the primary worktree, the root, findings and reports. */
export interface AuditResult {
  entries: WorktreeEntry[];
  primary: WorktreeEntry;
  root: string;
  findings: Finding[];
  reports: Report[];
}

/** A skipped prune: the finding it answered. */
export interface SkippedEntry {
  path: string;
  detail: string;
}

/** One base-ref candidate. */
export interface BaseRef {
  ref: string;
  name: string;
}

function usage(message: string): never {
  process.stderr.write(`worktree-guard: ${message}\n`);
  process.stderr.write(`${USAGE}\n`);
  process.exit(2);
}

export function parseArgs(argv: string[]): GuardArgs {
  let repo: string | null = null;
  let home: string | null = null;
  let prune = false;
  let json = false;
  let liveTtl = DEFAULT_LIVE_TTL_SECONDS;
  const scopes: string[] = [];
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--repo") {
      const value = argv[index + 1];
      if (value === undefined) usage("--repo needs a directory");
      repo = path.resolve(value);
      index += 1;
    } else if (arg === "--home") {
      const value = argv[index + 1];
      if (value === undefined) usage("--home needs a directory");
      home = path.resolve(value);
      index += 1;
    } else if (arg === "--scope") {
      const value = argv[index + 1];
      if (value === undefined || value === "") usage("--scope needs a ref or a path");
      scopes.push(value);
      index += 1;
    } else if (arg === "--live-ttl") {
      const value = argv[index + 1];
      if (value === undefined || !/^\d+$/u.test(value)) usage("--live-ttl needs a whole number of seconds");
      liveTtl = Number(value);
      index += 1;
    } else if (arg === "--prune") prune = true;
    else if (arg === "--json") json = true;
    else usage(`unknown argument ${arg}`);
  }
  return { repo: repo ?? DEFAULT_ROOT, home, prune, json, scopes, liveTtl };
}

function git(args: string[], cwd: string) {
  return spawnSync("git", args, { cwd, encoding: "utf8" });
}

/** `git worktree list --porcelain` as structured entries. */
export function listWorktrees(repo: string): WorktreeEntry[] {
  const result = git(["worktree", "list", "--porcelain"], repo);
  if (result.status !== 0) usage(`${repo} is not a git repository (${(result.stderr ?? "").trim().split("\n")[0]})`);
  const entries: WorktreeEntry[] = [];
  let current: WorktreeEntry | null = null;
  for (const line of result.stdout.split("\n")) {
    if (line.startsWith("worktree ")) {
      current = { path: line.slice("worktree ".length).trim(), branch: null, detached: false, bare: false, prunable: null };
      entries.push(current);
    } else if (!current) continue;
    else if (line.startsWith("branch ")) current.branch = line.slice("branch ".length).trim();
    else if (line === "detached") current.detached = true;
    else if (line === "bare") current.bare = true;
    else if (line.startsWith("prunable ")) current.prunable = line.slice("prunable ".length).trim();
  }
  return entries.filter((entry) => !entry.bare);
}

/** Whether a git operation is in progress in `repo` (the primary checkout is
 *  legitimately detached mid-rebase). */
function operationInProgress(repo: string, gitDir: string): boolean {
  return IN_PROGRESS_MARKERS.some((marker) => fs.existsSync(path.join(gitDir, marker)));
}

/** The base ref the staleness check merges against: origin/main when it
 *  resolves, main otherwise. Returns `{ ref, name }` or null. */
function baseRef(repo: string): BaseRef | null {
  for (const candidate of [
    { ref: "refs/remotes/origin/main", name: "origin/main" },
    { ref: "refs/heads/main", name: "main" },
  ]) {
    if (git(["rev-parse", "--verify", "--quiet", candidate.ref], repo).status === 0) return candidate;
  }
  return null;
}

/** Whether `branchRef` is fully merged into `base` (ancestor or equal). */
function isMerged(branchRef: string, base: BaseRef, repo: string): boolean {
  return git(["merge-base", "--is-ancestor", branchRef, base.ref], repo).status === 0;
}

/**
 * The worktree-administration file names that bleed into a corrupted
 * worktree's working tree when the `.git` link is severed: they are
 * git-owned, never a human change, and must not make a worktree read as
 * dirty. A healthy worktree never shows them — their presence is what the
 * CORRUPTED finding reports.
 */
const WORKTREE_ADMIN_FILES = new Set([
  "HEAD",
  "index",
  "index.lock",
  "commondir",
  "gitdir",
  "logs",
  "ORIG_HEAD",
  "FETCH_HEAD",
  "COMMIT_EDITMSG",
  "MERGE_HEAD",
  "CHERRY_PICK_HEAD",
  "REVERT_HEAD",
  "BISECT_LOG",
  "rebase-merge",
  "rebase-apply",
  "sequencer",
]);

/** Whether the worktree at `full` carries any human change: a tracked
 *  modification, or an untracked file that is not leaked administration. */
function isDirty(full: string): boolean {
  if (git(["diff", "--quiet", "HEAD", "--"], full).status === 1) return true;
  const others = git(["ls-files", "--others", "--exclude-standard"], full);
  if (others.status !== 0) return false;
  return others.stdout
    .split("\n")
    .map((line) => line.trim())
    .filter((name) => name.length > 0)
    .some((name) => !WORKTREE_ADMIN_FILES.has(name.split("/")[0]));
}

/** Whether the worktree at `full` lost its `.git` link file — the corruption
 *  whose symptom is the administration files bleeding into the tree. */
function isCorrupted(full: string): boolean {
  return fs.existsSync(full) && !fs.existsSync(path.join(full, ".git"));
}

/** The git common directory behind the calling checkout (a linked worktree
 *  resolves to the shared one): the worktree-administration namespace, the
 *  legal-home default and the relative paths all hang off it. */
function commonDir(repo: string): string {
  return (git(["rev-parse", "--path-format=absolute", "--git-common-dir"], repo).stdout ?? "").trim();
}

/** The main repository root behind the calling checkout — the common dir's
 *  parent — never the calling worktree. */
function mainRepoRoot(repo: string): string {
  const common = commonDir(repo);
  return common ? path.dirname(common) : repo;
}

/**
 * The session stamps, keyed by the absolute worktree path they describe.
 *
 * Git keeps one admin dir per linked worktree under `<common>/worktrees/<name>`,
 * and its `gitdir` file names the working tree's `.git` link — so the whole map
 * is two small reads per worktree, no `spawnSync` per entry. A stamp that does
 * not parse, or names another contract, maps to `null`: an unreadable stamp is
 * no attribution, never an excuse (issue #913 B).
 */
function sessionStamps(common: string): Map<string, SessionStamp | null> {
  const stamps = new Map<string, SessionStamp | null>();
  if (!common) return stamps;
  const adminRoot = path.join(common, "worktrees");
  let names: string[] = [];
  try {
    names = fs.readdirSync(adminRoot);
  } catch {
    return stamps;
  }
  for (const name of names) {
    const admin = path.join(adminRoot, name);
    let worktree: string | null = null;
    try {
      worktree = path.resolve(fs.readFileSync(path.join(admin, "gitdir"), "utf8").trim().replace(/[/\\]\.git$/u, ""));
    } catch {
      continue;
    }
    let stamp: SessionStamp | null = null;
    try {
      stamp = JSON.parse(fs.readFileSync(path.join(admin, "aw-session.json"), "utf8"));
    } catch {
      stamp = null;
    }
    stamps.set(worktree, stamp !== null && typeof stamp === "object" && stamp.contract === SESSION_CONTRACT ? stamp : null);
  }
  return stamps;
}

/** Whether a recorded pid is alive on this host (`EPERM` means it exists and is
 *  another user's — alive either way). */
function pidAlive(pid: unknown): boolean {
  if (!Number.isInteger(pid) || (pid as number) <= 0) return false;
  try {
    process.kill(pid as number, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException)?.code === "EPERM";
  }
}

/** Whether `stamp` describes a session still working: its pid answers on the
 *  host it recorded, or the stamp is younger than the ttl. */
function isLiveStamp(stamp: SessionStamp | null, now: number, liveTtl: number): boolean {
  if (stamp === null) return false;
  if (stamp.host === os.hostname() && pidAlive(stamp.pid)) return true;
  if (liveTtl > 0 && Number.isFinite(stamp.updated) && now - (stamp.updated as number) <= liveTtl * 1000) return true;
  return false;
}

/**
 * The `--scope` matchers, resolved against the audited root.
 *
 * A token that looks like or resolves to a path is a path scope; anything else is
 * a ref, and a ref owns two entries: the worktree on that branch, and the flat-name
 * path the repo law derives from it (`docs/workflow/WORKTREES.md` § Branch name and
 * flat worktree name) — the second is what recognises a worktree that lost its
 * branch line mid-recreate.
 */
function scopeMatchers(scopes: string[], root: string): ScopeMatcher[] {
  return scopes.map((token) => {
    const looksLikePath = token.startsWith("/") || token.startsWith(".");
    if (looksLikePath || fs.existsSync(path.resolve(root, token))) {
      return { kind: "path", path: path.resolve(root, token) };
    }
    const branch = token.replace(/^refs\/heads\//u, "");
    return { kind: "ref", branch: `refs/heads/${branch}`, flat: path.join(root, ".worktrees", branch.split("/").join("-")) };
  });
}

/** Whether `entry` is inside the audited scope (every entry is, with no scope). */
function inScope(entry: WorktreeEntry, matchers: ScopeMatcher[]): boolean {
  const full = path.resolve(entry.path);
  return matchers.some((matcher) =>
    matcher.kind === "path" ? full === matcher.path : entry.branch === matcher.branch || full === matcher.flat,
  );
}

/** Which scope tokens matched no entry at all — the tokens an operator handed
 *  the guard that audited nothing. One `REPORT … — SCOPE` line per token keeps
 *  the answer sheet honest (external-verify 2026-12-14, advisory 1): a scope
 *  that names nothing must say so instead of silently passing. */
function unmatchedScopes(matchers: ScopeMatcher[], entries: WorktreeEntry[]): ScopeMatcher[] {
  const matched = new Set<ScopeMatcher>();
  for (const entry of entries) {
    const full = path.resolve(entry.path);
    for (const matcher of matchers) {
      if (matcher.kind === "path" ? full === matcher.path : entry.branch === matcher.branch || full === matcher.flat) {
        matched.add(matcher);
      }
    }
  }
  return matchers.filter((matcher) => !matched.has(matcher));
}

/** The audit itself: one finding per leftover signature that blocks, plus
 *  report-only lines for states that inform without blocking. */
export function audit(repo: string, home: string | null, options: AuditOptions = {}): AuditResult {
  const scopes = options.scopes ?? [];
  const liveTtl = options.liveTtl ?? DEFAULT_LIVE_TTL_SECONDS;
  const now = options.now ?? Date.now();
  const root = mainRepoRoot(repo);
  const common = commonDir(root);
  const entries = listWorktrees(root);
  const primary = entries[0];
  const legalHome = home ?? path.join(root, ".worktrees");
  const adminNamespace = path.join(root, ".git", "worktrees");
  const base = baseRef(root);
  const gitDir = (git(["rev-parse", "--absolute-git-dir"], root).stdout ?? "").trim();
  const inProgress = gitDir ? operationInProgress(root, gitDir) : false;
  const stamps = sessionStamps(common);
  const matchers = scopeMatchers(scopes, root);
  const findings: Finding[] = [];
  const reports: Report[] = [];

  /**
   * The blocking decision (issue #913 D2): a signature inside the audited scope
   * blocks, one outside it is a foreign report; a live stamp downgrades every
   * signature the scope does not own. With no scope the whole repository is the
   * audit's own, so only liveness can excuse a finding — the manual sweep keeps
   * its mandate and stops failing on a session that is still working.
   *
   * `reportOnly` marks a signature that informs without blocking whatever the
   * scope says (today: `OUTSIDE` — the legal home is a convention the owner may
   * decline). It rides the same scope/liveness seam: a foreign one carries the
   * foreign suffix and a live stamp is seen, but it never becomes a finding
   * (external-verify 2026-12-14, G-A).
   */
  const emit = (entry: WorktreeEntry, rel: string, finding: Finding, { reportOnly = false }: { reportOnly?: boolean } = {}): void => {
    const stamp = stamps.get(path.resolve(entry.path)) ?? null;
    const live = isLiveStamp(stamp, now, liveTtl);
    if (matchers.length === 0) {
      if (live) {
        reports.push({
          path: rel,
          code: "LIVE",
          detail: `${finding.code}: ${finding.detail} · session ${stamp?.session ?? "unknown"}`,
          session: (stamp?.session ?? null) as string | null,
          live: true,
        });
        return;
      }
      if (reportOnly) {
        reports.push({ path: rel, code: finding.code, detail: finding.detail });
        return;
      }
      findings.push(finding);
      return;
    }
    const scoped = inScope(entry, matchers);
    if (live && !scoped) {
      reports.push({
        path: rel,
        code: "LIVE",
        detail: `${finding.code}: ${finding.detail} · session ${stamp?.session ?? "unknown"} · foreign to the audited scope`,
        session: (stamp?.session ?? null) as string | null,
        live: true,
        foreign: true,
      });
      return;
    }
    if (live) {
      reports.push({
        path: rel,
        code: "LIVE",
        detail: `${finding.code}: ${finding.detail} · session ${stamp?.session ?? "unknown"}`,
        session: (stamp?.session ?? null) as string | null,
        live: true,
      });
      return;
    }
    if (scoped) {
      if (reportOnly) {
        reports.push({ path: rel, code: finding.code, detail: finding.detail });
        return;
      }
      findings.push(finding);
      return;
    }
    reports.push({ path: rel, code: finding.code, detail: `${finding.detail} · foreign to the audited scope`, foreign: true });
  };
  for (const entry of entries.slice(1)) {
    const rel = path.relative(root, entry.path) || entry.path;
    const dirExists = fs.existsSync(entry.path);
    if (entry.prunable || !dirExists) {
      // Git reports a vanished directory and a severed .git link with the
      // same prunable reason ("gitdir file points to non-existent location")
      // — but they are opposites: a vanished directory is a leftover whose
      // stale metadata a prune removes, while an existing directory that
      // lost its link is recoverable, and a naive prune here destroys the
      // admin metadata the repair needs. Corruption wins the branch.
      if (dirExists && isCorrupted(entry.path)) {
        emit(entry, rel, {
          path: rel,
          code: "CORRUPTED",
          detail: "the .git link file is gone — git administration bleeds into the working tree",
        });
      } else {
        emit(entry, rel, { path: rel, code: "PRUNABLE", detail: entry.prunable ?? "the worktree directory is gone" });
      }
      continue;
    }
    if (isCorrupted(entry.path)) {
      emit(entry, rel, {
        path: rel,
        code: "CORRUPTED",
        detail: "the .git link file is gone — git administration bleeds into the working tree",
      });
      continue;
    }
    // The lethal layout (issue #505): a working tree inside git's private
    // worktree-administration namespace. `git worktree prune` deletes the
    // container recursively — exit 0, no warning — so this blocks before the
    // OUTSIDE report-only branch can certify the path as a location the
    // owner chose.
    if (entry.path === adminNamespace || entry.path.startsWith(adminNamespace + path.sep)) {
      emit(entry, rel, {
        path: rel,
        code: "ADMIN_NAMESPACE",
        detail: "inside .git/worktrees — a `git worktree prune` deletes the container recursively, destroying the tree and its uncommitted work",
      });
      continue;
    }
    // Report-only: the legal home is a convention, and the owner may keep
    // live unit worktrees elsewhere — what blocks is a leftover signature,
    // never a location the owner chose. The report rides the same scope/
    // liveness seam as every signature (external-verify 2026-12-14, G-A):
    // a foreign one carries the suffix, a live stamp is seen, and it never
    // blocks either way.
    if (!entry.path.startsWith(legalHome + path.sep) && entry.path !== legalHome) {
      emit(entry, rel, { path: rel, code: "OUTSIDE", detail: `outside the legal home ${legalHome}` }, { reportOnly: true });
      continue;
    }
    if (entry.detached) {
      if (inProgress) continue;
      emit(entry, rel, { path: rel, code: "DETACHED", detail: "a detached worktree is a leftover, not a unit branch" });
      continue;
    }
    if (entry.branch && base && entry.branch !== base.ref && isMerged(entry.branch, base, repo)) {
      const branch = entry.branch.replace(/^refs\/heads\//, "");
      const dirty = isDirty(entry.path) ? " · dirty" : "";
      emit(entry, rel, {
        path: rel,
        code: "STALE",
        detail: `branch ${branch} is merged into ${base.name}${dirty}`,
        branch,
        dirty: dirty.length > 0,
      });
    }
  }
  for (const matcher of unmatchedScopes(matchers, entries)) {
    const token = matcher.kind === "path" ? matcher.path : matcher.branch.replace(/^refs\/heads\//u, "");
    reports.push({ path: token, code: "SCOPE", detail: "matched no worktree" });
  }
  return { entries, primary, root, findings, reports };
}

function main(argv: string[]): void {
  const { repo, home, prune, json, scopes, liveTtl } = parseArgs(argv);
  const options = { scopes, liveTtl };
  const first = audit(repo, home, options);
  const root = first.root;
  let repaired: Finding[] = [];
  let pruned: Finding[] = [];
  let skipped: SkippedEntry[] = [];
  let suggestions: string[] = [];
  let gateRefused: string[] = [];

  if (prune) {
    for (const finding of first.findings) {
      if (finding.code === "PRUNABLE") continue; // handled by the one `git worktree prune` below
      if (finding.code === "ADMIN_NAMESPACE") {
        // Never removed, never moved: relocating a live checkout underneath
        // a running session is the collateral-damage class the finding
        // exists to stop. The relocation is the owner's manual call.
        skipped.push({
          ...finding,
          detail: "relocate manually with `git worktree move <path> <repo>/.worktrees/<flat-name>`; a live checkout is never moved or removed automatically",
        });
        continue;
      }
      if (finding.code === "CORRUPTED") {
        const full = path.join(root, finding.path);
        git(["worktree", "repair", full], root);
        if (isCorrupted(full)) {
          skipped.push({ ...finding, detail: `${finding.detail} — repair failed; recover manually` });
        } else {
          repaired.push(finding);
        }
        continue;
      }
      if (finding.dirty) {
        skipped.push({ ...finding, detail: "dirty; remove manually" });
        continue;
      }
      const full = path.join(root, finding.path);
      let result = git(["worktree", "remove", full], root);
      if (result.status !== 0 && !isDirty(full)) {
        // The refusal is the worktree's own leaked git-administration junk
        // (untracked by definition), never a human change — isDirty already
        // proved there is none. Force is safe and the junk is git-owned.
        result = git(["worktree", "remove", "--force", full], root);
      }
      if (result.status !== 0) {
        skipped.push({ ...finding, detail: `${finding.detail} — remove failed: ${(result.stderr ?? "").trim().split("\n")[0]}` });
        continue;
      }
      pruned.push(finding);
      if (finding.branch) suggestions.push(`SUGGEST git branch -D ${finding.branch}`);
    }
    // A live session's worktree is in flight, not a leftover: the sweep says so
    // and leaves it alone (issue #913 B) — but only where the worktree is
    // actually at risk: the run's own scope, or every worktree on an unscoped
    // sweep. A foreign live worktree was never going to be pruned, so naming
    // it in the SKIP lines said nothing (external-verify 2026-12-14, G-B).
    for (const report of first.reports) {
      if (report.live !== true) continue;
      if (options.scopes.length > 0 && report.foreign === true) continue;
      skipped.push({ path: report.path, detail: `live session ${report.session ?? "unknown"}` });
    }
    if (first.findings.some((finding) => finding.code === "PRUNABLE")) {
      // Every prune this guard performs goes through the policy gate (issue
      // #693), so one `aw.worktreePrunePolicy` governs the workflow's own
      // prunes. A `deny` refuses here and the vanished entries stay flagged —
      // reported, never silently reclaimed behind the operator's back. The
      // gate inherits this command's stdin so an `ask` prompt reaches the
      // operator's terminal, and a run without an answer channel refuses
      // instead of hanging (external verify B3).
      const gate = spawnSync(process.execPath, [PRUNE_GUARD, "--repo", root], {
        cwd: root,
        encoding: "utf8",
        stdio: ["inherit", "pipe", "pipe"],
      });
      if (gate.status !== 0) {
        gateRefused = (gate.stderr ?? "").trim().split("\n").filter((line) => line.length > 0);
      }
    }
  }

  const after = prune ? audit(repo, home, options) : first;
  const remaining = after.findings;
  const reports = after.reports;
  const verdict = remaining.length === 0 ? "PASS" : "FAIL";
  if (json) {
    console.log(
      JSON.stringify({
        worktrees: first.entries.length,
        primary: path.relative(root, first.primary.path) || first.primary.path,
        scopes: [...scopes],
        findings: remaining.map(({ path: findingPath, code, detail }) => ({ path: findingPath, code, detail })),
        reports: reports.map(({ path: reportPath, code, detail, session }) => ({
          path: reportPath,
          code,
          detail,
          ...(session === undefined ? {} : { session }),
        })),
        repaired: repaired.map((finding) => finding.path),
        pruned: pruned.map((finding) => finding.path),
        skipped: skipped.map((finding) => finding.path),
        verdict,
      }),
    );
  } else {
    console.log(`worktree-guard — ${first.entries.length} worktree(s) · primary ${path.relative(root, first.primary.path) || first.primary.path}`);
    for (const finding of first.findings) {
      console.log(`FINDING ${finding.path} — ${finding.code}: ${finding.detail}`);
    }
    for (const finding of repaired) console.log(`REPAIRED ${finding.path}`);
    for (const report of reports) console.log(`REPORT ${report.path} — ${report.code}: ${report.detail}`);
    for (const finding of pruned) console.log(`PRUNED ${finding.path}`);
    for (const finding of skipped) console.log(`SKIP ${finding.path} — ${finding.detail}`);
    for (const line of gateRefused) console.log(`GATE ${line}`);
    for (const line of suggestions) console.log(line);
    console.log(`worktree-guard: ${remaining.length} finding(s)`);
    console.log(`verdict: ${verdict}`);
  }
  process.exit(verdict === "PASS" ? 0 : 1);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2));
}
