/**
 * attribution.ts — receipt staleness attribution (issue #1107).
 *
 * When a review receipt or a gate receipt goes stale, the judge already has the
 * delta in hand: the changed paths between the receipt's head and the current
 * head. What it never said is *where each path came from*. This module answers
 * that for every changed path:
 *
 *   1. **Origin** — `main` (the introducing commit is already reachable from
 *      `main`) vs `branch` (born on this unit's side).
 *   2. **Introducing commit** — short sha + subject, the same data
 *      `git log -- <path>` already answers.
 *   3. **Merge resolution** — the path differs from both parents of an
 *      intervening merge commit (`conflict-resolved`: a person touched it while
 *      integrating).
 *   4. **Class** — `non-affecting` / `ceremony-bookkeeping` / `affecting`,
 *      straight from the closed matchers in `scope-manifest` (never a second
 *      copy of the classes).
 *
 * Attribution **explains**, it never exempts (S2): every caller appends this to
 * a reason it already computes; no verdict, exit code or marker moves. An
 * unresolvable delta drops attribution (`attribution: n/a`) instead of inventing
 * one.
 *
 * Performance: the range's commits, paths, parents and subjects come from one
 * `git log` walk; the conflict checks are one `git diff` per merge parent, never
 * a per-path spawn.
 */

import { spawnSync } from "node:child_process";

import { STALENESS_ATTRIBUTION_CLASSES } from "@gtrabanco/agentic-workflow-schema";
import type { StalenessAttributionClass } from "@gtrabanco/agentic-workflow-schema";
import type { GitRun } from "../scope-manifest/index.ts";
import { isCeremonyBookkeeping, isNonAffecting, mergeBase } from "../scope-manifest/index.ts";

export { STALENESS_ATTRIBUTION_CLASSES };

/** Where the path came from: already on the base, or born on this unit's side. */
export type AttributionOrigin = "main" | "branch";

/** The introducing commit, as `git log -- <path>` already answers. */
export interface AttributionCommit {
  sha: string;
  subject: string;
}

/** The closed class a path belongs to, straight from the scope-manifest matchers;
 *  the published set's element type, never a second copy of the strings. */
export type AttributionClass = StalenessAttributionClass;

/** One attributed changed path. */
export interface AttributedPath {
  path: string;
  origin: AttributionOrigin;
  commit: AttributionCommit | null;
  conflict: boolean;
  klass: AttributionClass;
}

/** The grouped summary's counts. */
export interface AttributionGrouping {
  mainIntegrated: number;
  bookkeeping: number;
  branchSubstantive: number;
}

const gitRunAt = (root: string): GitRun => {
  const run = ((...args: string[]) => {
    const result = spawnSync("git", args, { cwd: root, encoding: "buffer", maxBuffer: 64 * 1024 * 1024 });
    return result.status === 0 ? (result.stdout as unknown as Buffer) : null;
  }) as GitRun;
  return run;
};

const out = (gitRun: GitRun, ...args: string[]): string | null => {
  const buffer = gitRun(...args);
  return buffer === null ? null : buffer.toString("utf8");
};

/** The class of one path, from the scope-manifest matchers (fail closed: affecting).
 *  The three names come from the published const, never a local literal. */
export function classOf(relPath: string): AttributionClass {
  const [nonAffecting, ceremonyBookkeeping, affecting] = STALENESS_ATTRIBUTION_CLASSES as readonly [AttributionClass, AttributionClass, AttributionClass];
  if (isNonAffecting(relPath)) return nonAffecting;
  if (isCeremonyBookkeeping(relPath)) return ceremonyBookkeeping;
  return affecting;
}

interface WalkCommit {
  sha: string;
  parents: string[];
  subject: string;
}

/**
 * One batched walk over the delta range: every commit reachable from `head`
 * and not from `from`, with its parents, its subject, and the paths it touched
 * (detected against its first parent — a merge that pulled `main` in names the
 * paths the merge actually brought across). `null` when git cannot resolve the
 * range.
 */
function walkRange(gitRun: GitRun, from: string, head: string): { commits: WalkCommit[]; introduced: Map<string, WalkCommit> } | null {
  const log = out(gitRun, "log", "--no-renames", "--diff-merges=first-parent", "--format=%H%x09%P%x09%s", "--name-only", `${from}..${head}`);
  if (log === null) return null;
  const commits: WalkCommit[] = [];
  const introduced = new Map<string, WalkCommit>();
  let current: WalkCommit | null = null;
  for (const line of log.split("\n")) {
    if (line === "") continue;
    if (line.includes("\t")) {
      const [sha, parents, ...subject] = line.split("\t");
      current = { sha, parents: parents === "" ? [] : parents.split(" "), subject: subject.join("\t") };
      commits.push(current);
      continue;
    }
    if (current === null) continue;
    // A merge commit's first-parent diff names whatever the merge brought from
    // the other side — those paths were introduced by the commits now reachable
    // through the merge, and the walk visits them too. So a merge never claims
    // introducing-commit attribution; the non-merge commits do.
    if (current.parents.length > 1) continue;
    if (!introduced.has(line)) introduced.set(line, current);
  }
  return { commits, introduced };
}

/** Is `sha` already reachable from the base (`main`)? */
function isOnMain(gitRun: GitRun, sha: string): boolean {
  return gitRun("merge-base", "--is-ancestor", sha, "main") !== null;
}

/** The origin of the path: the introducing commit is on `main` → `main`, else
 *  `branch`. A path a merge brought in (no non-merge commit in the range touched
 *  it) is still `main` when the path's content is reachable from `main`. */
function originOfWalk(gitRun: GitRun, walk: { introduced: Map<string, WalkCommit>; commits: WalkCommit[] }, relPath: string): AttributionOrigin | null {
  const introduced = walk.introduced.get(relPath);
  if (introduced !== undefined) return isOnMain(gitRun, introduced.sha) ? "main" : "branch";
  // No non-merge commit in the range introduced it: the range may simply not
  // cover the main-side commit (the base moved past the receipt). Ask git
  // whether `main` knows the path at all.
  if (gitRun("cat-file", "-e", `main:${relPath}`) !== null) return "main";
  return "branch";
}

/**
 * `originOf` — `main` when the commit that introduced the path is already
 * reachable from `main`, `branch` when it is born on this unit's side. `null`
 * when the delta cannot be resolved.
 */
export function originOf(root: string, from: string, head: string, relPath: string): AttributionOrigin | null {
  return originOfCommand(gitRunAt(root), from, head, relPath);
}

export function originOfCommand(gitRun: GitRun, from: string, head: string, relPath: string): AttributionOrigin | null {
  const walk = walkRange(gitRun, from, head);
  if (walk === null) return null;
  return originOfWalk(gitRun, walk, relPath);
}

/** `introducingCommitFor` — the short sha + subject of the commit that
 *  introduced the path inside the delta range. `null` when unresolved. */
export function introducingCommitFor(root: string, from: string, head: string, relPath: string): AttributionCommit | null {
  return introduceCommitOfCommand(gitRunAt(root), from, head, relPath);
}

export function introduceCommitOfCommand(gitRun: GitRun, from: string, head: string, relPath: string): AttributionCommit | null {
  const walk = walkRange(gitRun, from, head);
  if (walk === null) return null;
  const introduced = walk.introduced.get(relPath);
  if (!introduced) return null;
  return { sha: introduced.sha.slice(0, 7), subject: introduced.subject };
}

/**
 * `conflictResolvedPaths` — every changed path that differs from BOTH parents
 * of a merge commit in the delta range: the merge resolved it by hand. One
 * `git diff --name-only` per merge parent, never a spawn per path. An empty
 * set when nothing in the range is a merge.
 */
export function conflictResolvedPaths(root: string, from: string, head: string, changedPaths: readonly string[]): Set<string> {
  return conflictResolvedPathsCommand(gitRunAt(root), from, head, changedPaths);
}

export function conflictResolvedPathsCommand(gitRun: GitRun, from: string, head: string, changedPaths: readonly string[]): Set<string> {
  const resolved = new Set<string>();
  const walk = walkRange(gitRun, from, head);
  if (walk === null) return resolved;
  const wanted = new Set(changedPaths);
  for (const merge of walk.commits) {
    const [first, second] = merge.parents;
    if (!first || !second) continue;
    // A path is conflict-resolved when it differs from both parents: a file the
    // merge took whole from either side was not hand-touched.
    const diffOne = out(gitRun, "diff", "--no-renames", "--name-only", first, merge.sha);
    const diffTwo = out(gitRun, "diff", "--no-renames", "--name-only", second, merge.sha);
    if (diffOne === null || diffTwo === null) continue;
    const one = new Set(diffOne.split("\n").filter(Boolean));
    const two = new Set(diffTwo.split("\n").filter(Boolean));
    for (const candidate of wanted) {
      if (one.has(candidate) && two.has(candidate)) resolved.add(candidate);
    }
  }
  return resolved;
}

/**
 * `attachAttribution` — the whole attribution table for one delta. One batched
 * walk answers origin, introducing commit and conflict for every path at once;
 * `null` when the delta cannot be resolved (fail closed: attribution is omitted,
 * never invented), `[]` for an empty delta.
 */
export function attachAttribution({
  root,
  from,
  head,
  changedPaths,
}: {
  root: string;
  from: string;
  head: string;
  changedPaths: readonly string[];
}): AttributedPath[] | null {
  if (changedPaths.length === 0) return [];
  const gitRun = gitRunAt(root);
  const walk = walkRange(gitRun, from, head);
  if (walk === null) return null;
  const resolved = conflictResolvedPathsCommand(gitRun, from, head, changedPaths);
  const rows: AttributedPath[] = [];
  for (const relPath of changedPaths) {
    const introduced = walk.introduced.get(relPath);
    const origin = originOfWalk(gitRun, walk, relPath) ?? "branch";
    rows.push({
      path: relPath,
      origin,
      commit: introduced !== undefined ? { sha: introduced.sha.slice(0, 7), subject: introduced.subject } : null,
      conflict: resolved.has(relPath),
      klass: classOf(relPath),
    });
  }
  return rows;
}

/**
 * `groupAttribution` — the one-line grouped summary's counts.
 *
 *   main-integrated      paths whose introducing commit is already on `main`
 *                        (re-reviewed work from another PR)
 *   bookkeeping          paths in the closed ceremony/non-affecting classes
 *   branch-substantive   the affecting paths this unit's own side introduced
 *
 * The two axes are orthogonal: a main-integrated bookkeeping path counts in
 * both columns.
 */
export function groupAttribution(rows: readonly AttributedPath[]): AttributionGrouping {
  const [nonAffecting, ceremonyBookkeeping, affecting] = STALENESS_ATTRIBUTION_CLASSES as readonly [AttributionClass, AttributionClass, AttributionClass];
  let mainIntegrated = 0;
  let bookkeeping = 0;
  let branchSubstantive = 0;
  for (const row of rows) {
    if (row.origin === "main") mainIntegrated += 1;
    if (row.klass === ceremonyBookkeeping || row.klass === nonAffecting) bookkeeping += 1;
    if (row.origin === "branch" && row.klass === affecting) branchSubstantive += 1;
  }
  return { mainIntegrated, bookkeeping, branchSubstantive };
}

/** `renderGroupedLine` — the one read line the stale block prints. */
export function renderGroupedLine(group: AttributionGrouping): string {
  const mainLabel = group.mainIntegrated === 1 ? "path" : "paths";
  return `main-integrated: ${group.mainIntegrated} ${mainLabel} · bookkeeping: ${group.bookkeeping} · branch-substantive: ${group.branchSubstantive}`;
}

/** One per-path attribution line: `<path> — <origin> · <sha> <subject> · <class>`. */
export function renderAttributionLine(row: AttributedPath): string {
  const commit = row.commit ? `${row.commit.sha} ${row.commit.subject}` : "no introducing commit";
  return `${row.path} — ${row.origin} · ${commit} · ${row.klass}${row.conflict ? " · conflict-resolved" : ""}`;
}

/**
 * `forgeAttributionBlock` — the block appended to a stale reason: the one-line
 * grouped summary plus one attribution line per path. Returns the explicit
 * `attribution: n/a` marker when the delta cannot be resolved, and `null` for
 * an empty delta (nothing to attribute). It never rewrites the reason it is
 * appended to (S2: attribution explains, never exempts).
 */
export function forgeAttributionBlock({
  root,
  from,
  head,
  changedPaths,
}: {
  root: string;
  from: string;
  head: string;
  changedPaths: readonly string[];
}): string | null {
  if (changedPaths.length === 0) return null;
  const rows = attachAttribution({ root, from, head, changedPaths });
  if (rows === null) return "attribution: n/a";
  return [renderGroupedLine(groupAttribution(rows)), ...rows.map(renderAttributionLine)].join("\n");
}

/** The merge-base of `main` and `head`, or `null` — kept beside the walk so a
 *  caller that wants it does not re-derive through a second import. */
export function baseOf(root: string, head: string): string | null {
  return mergeBase(gitRunAt(root), "main", head);
}
