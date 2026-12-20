// worktree-session.test.ts — the session stamp on a linked worktree (issue
// #913, fix B). Pi-free: the module knows git, the filesystem and the session
// id it is handed, and nothing about events or the host.
//
// The stamp is the attribution the guard was missing: a worktree of a live
// session (`<per-worktree git dir>/aw-session.json`, contract
// `worktree-session@1`) is reported and never pruned, while a worktree with no
// stamp — or a dead one — stays a leftover. Two properties are load-bearing and
// pinned here: the file lives in the **per-worktree** admin dir (git's local
// scope in a linked worktree writes the shared config, which would stamp every
// worktree — the measurement in `docs/fix/913-worktree-guard-scoping/SPEC.md`
// D1), and a failure is an outcome, never a throw, because the writer runs on a
// lifecycle event that must not break the session.
//
// The reader is the guard's (`scripts/worktree-guard.ts`); this suite pins the
// bytes it reads, so the two halves of the contract cannot drift silently.

import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { sandboxGitEnv } from "./git-sandbox.mjs";
import { SESSION_CONTRACT, stampWorktreeSession, stampPath } from "../dist/worktree-session.js";

/** A throwaway repository with one commit and (unless `worktree` is null) one
 *  linked worktree under `<root>/wts/<name>`. */
function repo<T>(run: (input: { root: string; linked: string | null; git: (args: string[], cwd?: string) => string }) => T, { worktree = "unit" }: { worktree?: string | null } = {}): T {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "worktree-session-"));
  const git = (args: string[], cwd: string = root): string =>
    execFileSync("git", ["-c", "user.name=fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", "-C", cwd, ...args], {
      encoding: "utf8",
      env: sandboxGitEnv(),
    }).trim();
  git(["init", "-q", "-b", "main"]);
  fs.writeFileSync(path.join(root, "README.md"), "# fixture\n");
  git(["add", "."]);
  git(["commit", "-q", "-m", "seed"]);
  const linked = worktree === null ? null : path.join(root, "wts", worktree);
  if (linked !== null) git(["worktree", "add", "-q", "-b", `fix/${worktree}`, linked]);
  try {
    return run({ root, linked, git });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

test("a linked worktree gains the session stamp in its own admin dir, never the shared config", () => {
  repo(({ root, linked, git }) => {
    const outcome = stampWorktreeSession({ cwd: linked as string, session: "session-a", now: () => 1_700_000_000_000, pid: 4321, host: "fixture-host" }) as Record<string, any>;
    assert.equal(outcome.written, true, `the stamp is written (${JSON.stringify(outcome)})`);
    const expectedDir = path.join(root, ".git", "worktrees", "unit");
    assert.equal(outcome.path, path.join(expectedDir, "aw-session.json"), "the file belongs to the worktree, not the shared dir");
    const stamp = JSON.parse(fs.readFileSync(outcome.path, "utf8"));
    assert.deepEqual(stamp, {
      contract: SESSION_CONTRACT,
      session: "session-a",
      pid: 4321,
      host: "fixture-host",
      updated: 1_700_000_000_000,
    });
    // D1: the git-config spelling would have stamped the whole repository.
    const shared = fs.readFileSync(path.join(root, ".git", "config"), "utf8");
    assert.equal(shared.includes("session"), false, "the shared config is untouched");
  });
});

test("a turn refreshes the same stamp instead of growing a second one", () => {
  repo(({ linked }) => {
    const first = stampWorktreeSession({ cwd: linked as string, session: "session-a", now: () => 1_000, pid: 4321, host: "fixture-host" }) as Record<string, any>;
    assert.equal(first.written, true);
    const second = stampWorktreeSession({ cwd: linked as string, session: "session-a", now: () => 2_500, pid: 4321, host: "fixture-host" }) as Record<string, any>;
    assert.equal(second.path, first.path, "one file per worktree");
    const stamp = JSON.parse(fs.readFileSync(second.path, "utf8"));
    assert.equal(stamp.updated, 2_500, "the heartbeat moved");
    assert.deepEqual(fs.readdirSync(path.dirname(second.path)).filter((name) => name.endsWith(".json")), ["aw-session.json"]);
  });
});

test("the primary checkout is never stamped: it is not a worktree another session can confuse with a leftover", () => {
  repo(({ root }) => {
    const outcome = stampWorktreeSession({ cwd: root, session: "session-a", now: () => 1, pid: 1, host: "h" }) as Record<string, any>;
    assert.equal(outcome.written, false);
    assert.equal(outcome.reason, "primary-checkout");
    assert.equal(fs.existsSync(path.join(root, ".git", "aw-session.json")), false);
  }, { worktree: null });
});

test("a directory that is not a repository is an outcome, never a throw", () => {
  const plain = fs.mkdtempSync(path.join(os.tmpdir(), "worktree-session-plain-"));
  try {
    const outcome = stampWorktreeSession({ cwd: plain, session: "session-a" }) as Record<string, any>;
    assert.equal(outcome.written, false);
    assert.equal(outcome.reason, "not-a-repository");
  } finally {
    fs.rmSync(plain, { recursive: true, force: true });
  }
});

test("a write that fails is reported with its reason, never thrown into the session", () => {
  repo(({ linked }) => {
    const outcome = stampWorktreeSession({
      cwd: linked as string,
      session: "session-a",
      now: () => 1,
      writeFile: () => {
        throw new Error("EACCES: permission denied");
      },
    } as never) as Record<string, any>;
    assert.equal(outcome.written, false);
    assert.equal(outcome.reason, "write-failed");
    assert.match(outcome.detail, /EACCES/);
  });
});

test("the stamp path is the worktree's own admin dir, resolved from git", () => {
  repo(({ root, linked }) => {
    assert.equal(stampPath(linked as string), path.join(root, ".git", "worktrees", "unit", "aw-session.json"));
    assert.equal(stampPath(root), null, "the primary checkout has no per-worktree admin dir");
  });
});
