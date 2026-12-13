/**
 * worktree-session.ts — the session stamp on a linked worktree (issue #913, B).
 *
 * The guard's problem was attribution: git metadata cannot say whether a
 * worktree is a leftover or a session still in flight, so a push gate either
 * blocked on a stranger's housekeeping or removed it. This module writes the one
 * fact git does not carry — *which session is working here* — into the worktree's
 * own git administration directory, and the guard
 * (`scripts/worktree-guard.mjs`) reads it back.
 *
 * Two decisions, both measured in `docs/fix/913-worktree-guard-scoping/SPEC.md`
 * and worth keeping next to the code:
 *
 *  - **The carrier is a marker file, not `git config aw.session`.** In a linked
 *    worktree `git config --local` writes the **shared** `$GIT_COMMON_DIR/config`,
 *    so the stamp would name one session for every worktree of the repository,
 *    and `git config --worktree` refuses unless `extensions.worktreeConfig` is
 *    enabled repo-wide — a shared side effect this module has no business
 *    imposing. `<per-worktree git dir>/aw-session.json` is per-worktree by
 *    construction, invisible to the working tree (so the guard's dirty check
 *    cannot see it) and removed by git with the worktree.
 *  - **Every failure is an outcome.** The writer runs on `session_start` and on
 *    `turn_start`; a repository that is not one, a primary checkout, or a
 *    filesystem that refuses must never throw into the session. The caller
 *    ignores the answer; the shape exists so a suite can hold it.
 *
 * The file's shape is this module's — the reader cites it rather than restating
 * it, and its `contract` token is what a future reader versions against.
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

import { sandboxGitEnv } from "./auto-log-session.js";

/** The stamp contract this module owns — its reader accepts nothing else. */
export const SESSION_CONTRACT = "worktree-session@1";

/** The stamp's file name inside the worktree's git administration directory. */
export const SESSION_FILE = "aw-session.json";

/** What the writer records. `updated` is epoch milliseconds: the reader decides
 *  liveness from it and from `pid` + `host`. */
export interface WorktreeSessionStamp {
  readonly contract: typeof SESSION_CONTRACT;
  readonly session: string;
  readonly pid: number;
  readonly host: string;
  readonly updated: number;
}

/** Why no stamp was written. Each is a stated skip, never a silent one. */
export type StampRefusal = "not-a-repository" | "primary-checkout" | "write-failed";

export type StampOutcome =
  | { readonly written: true; readonly path: string; readonly stamp: WorktreeSessionStamp }
  | { readonly written: false; readonly reason: StampRefusal; readonly detail: string };

/** The seams a suite owns: the git reader, the writer, the clock and the identity. */
export interface StampDeps {
  readonly git?: (args: readonly string[]) => string | null;
  readonly writeFile?: (file: string, text: string) => void;
  readonly rename?: (from: string, to: string) => void;
  readonly now?: () => number;
  readonly pid?: number;
  readonly host?: string;
}

/** `git` in `cwd`, or `null` when the command failed — the ambient git location
 *  environment is stripped so a tooling checkout cannot answer for the project. */
function gitIn(cwd: string): (args: readonly string[]) => string | null {
  return (args) => {
    try {
      return execFileSync("git", ["-C", cwd, ...args], { encoding: "utf8", env: sandboxGitEnv(), stdio: ["ignore", "pipe", "pipe"] }).trim();
    } catch {
      return null;
    }
  };
}

/**
 * The stamp path for the worktree at `cwd`, or `null` when `cwd` is not a linked
 * worktree (its git dir and its common dir are the same directory).
 */
export function stampPath(cwd: string, deps: StampDeps = {}): string | null {
  const git = deps.git ?? gitIn(cwd);
  const gitDir = git(["rev-parse", "--path-format=absolute", "--git-dir"]);
  const commonDir = git(["rev-parse", "--path-format=absolute", "--git-common-dir"]);
  if (gitDir === null || commonDir === null || gitDir === "") return null;
  if (path.resolve(gitDir) === path.resolve(commonDir)) return null;
  return path.join(path.resolve(gitDir), SESSION_FILE);
}

/** The writer's input: the worktree and the session, plus the seams a suite owns. */
export interface StampInput extends StampDeps {
  readonly cwd: string;
  readonly session: string;
}

/**
 * Record this session on the worktree at `cwd`.
 *
 * @param {StampInput} input
 * @returns {StampOutcome}
 */
export function stampWorktreeSession({ cwd, session, ...deps }: StampInput): StampOutcome {
  const git = deps.git ?? gitIn(cwd);
  let file: string | null = null;
  try {
    file = stampPath(cwd, { ...deps, git });
  } catch (error) {
    return { written: false, reason: "not-a-repository", detail: error instanceof Error ? error.message : String(error) };
  }
  if (file === null) {
    const probed = git(["rev-parse", "--path-format=absolute", "--git-dir"]);
    return probed === null || probed === ""
      ? { written: false, reason: "not-a-repository", detail: `${cwd} is not a git repository` }
      : { written: false, reason: "primary-checkout", detail: `${cwd} is the primary checkout, not a linked worktree` };
  }
  const stamp: WorktreeSessionStamp = {
    contract: SESSION_CONTRACT,
    session,
    pid: deps.pid ?? process.pid,
    host: deps.host ?? os.hostname(),
    updated: (deps.now ?? Date.now)(),
  };
  const writeFile = deps.writeFile ?? ((target: string, text: string) => fs.writeFileSync(target, text));
  const rename = deps.rename ?? ((from: string, to: string) => fs.renameSync(from, to));
  // Write beside the target and rename: a reader mid-turn never sees a half
  // written stamp, and a crash leaves the previous one intact.
  const temporary = `${file}.${process.pid}.tmp`;
  try {
    writeFile(temporary, `${JSON.stringify(stamp)}\n`);
    rename(temporary, file);
  } catch (error) {
    try {
      fs.rmSync(temporary, { force: true });
    } catch {
      // The temp file is the only thing left behind; the session continues.
    }
    return { written: false, reason: "write-failed", detail: error instanceof Error ? error.message : String(error) };
  }
  return { written: true, path: file, stamp };
}
