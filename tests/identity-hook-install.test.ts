#!/usr/bin/env node
// test-obligation: protects=docs/workflow/GIT_IDENTITY_HARDENING.md,template/.agentic-workflow/hooks/git-identity-check.sh obligations=contract,failure-path

/**
 * identity-hook-install.test.mjs — the pre-commit identity gate is reachable from
 * every checkout class (issue #894).
 *
 * The installed hook resolves two artifacts: the guard shim in the project store
 * (`.agentic-workflow/hooks/git-identity-check.sh`) and, through it, the CLI. The
 * store belongs to the checkout that installed it, and a linked worktree has none
 * of its own — so rooting the store at `git rev-parse --show-toplevel` sent every
 * worktree commit to a missing file *before* the guard ran, and the sessions in
 * those worktrees committed with `--no-verify`.
 *
 * The corpus is the issue's own reproduction, executed: a fixture whose store
 * exists only in the main checkout, a real `git worktree add`, and a commit made
 * without `--no-verify`. The body under test is **read out of its owner** — the
 * annex's fenced heredoc — and installed into the fixture's hooks directory, so
 * the suite proves the documented hook, never a copy of it. The scaffold mirror is
 * asserted byte-equal, so no carrier can drift back to the root-relative form.
 *
 * Every fixture identity is passed with `-c` and every repository locator is
 * scrubbed (`scripts/git-env.ts`), so no case writes git configuration and no
 * fixture can re-initialise the caller's checkout (issue #514 S7/S9).
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { fileURLToPath } from "node:url";

import { scrubGitEnv } from "../scripts/git-env.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OWNER = path.join(ROOT, "docs", "workflow", "GIT_IDENTITY_HARDENING.md");
const MIRROR = path.join(ROOT, "template", "docs", "workflow", "GIT_IDENTITY_HARDENING.md");
const STORE_README = path.join(ROOT, "template", ".agentic-workflow", "hooks", "README.md");
const SHIM = path.join(ROOT, "template", ".agentic-workflow", "hooks", "git-identity-check.sh");
const CLI = path.join(ROOT, "packages", "agentic-workflow", "bin", "agentic-workflow.ts");

const APPROVED = { name: "Fixture Human", email: "human@example.com" };
const LEAK = { name: "t", email: "t@example.test" };
const GUARD_REFUSAL = "is not the approved identity";

/** The identity a fixture passes to git with `-c` flags. */
interface Identity {
  name: string;
  email: string;
}

/** The options `runGit` accepts: a fixture identity plus extra environment. */
interface RunGitOptions {
  identity?: Identity;
  extraEnv?: Record<string, string>;
}

/** A fixture checkout pair: the main tree, a linked worktree base, and the env to judge them with. */
interface RepoFixture {
  base: string;
  root: string;
  home: string;
  trees: string;
  extraEnv: Record<string, string>;
}

/**
 * The hook body a document carries: the first `<<'SH'` heredoc. The command line
 * is not part of the match on purpose — the body is what is installed, and it is
 * the thing the issue says is wrong.
 */
function hookBody(file: string): string {
  const text = fs.readFileSync(file, "utf8");
  const matches = [...text.matchAll(/<<'SH'\n([\s\S]*?)\nSH\n/gu)];
  assert.equal(matches.length, 1, `${path.relative(ROOT, file)} must carry exactly one installable hook body`);
  return `${matches[0][1]}\n`;
}

const BODY = hookBody(OWNER);

const env = (extra: Record<string, string> = {}): NodeJS.ProcessEnv => ({ ...scrubGitEnv(process.env), ...extra });

function runGit(cwd: string, args: string[], { identity = APPROVED, extraEnv = {} }: RunGitOptions = {}) {
  return spawnSync(
    "git",
    [
      "-c",
      `user.name=${identity.name}`,
      "-c",
      `user.email=${identity.email}`,
      "-c",
      "commit.gpgsign=false",
      ...args,
    ],
    { cwd, encoding: "utf8", env: env(extraEnv) },
  );
}

function git(cwd: string, args: string[], options?: RunGitOptions) {
  const result = runGit(cwd, args, options);
  if (result.status !== 0) throw new Error(`git ${args.join(" ")} failed: ${result.stderr}`);
  return result.stdout.trim();
}

/** Where git keeps this checkout's hooks — asked of git, never guessed. */
function hooksDir(cwd: string): string {
  const printed = git(cwd, ["rev-parse", "--git-path", "hooks"]);
  return path.isAbsolute(printed) ? printed : path.resolve(cwd, printed);
}

function install(body: string, cwd: string): string {
  const dir = hooksDir(cwd);
  fs.mkdirSync(dir, { recursive: true });
  const target = path.join(dir, "pre-commit");
  fs.writeFileSync(target, body, { mode: 0o755 });
  fs.chmodSync(target, 0o755);
  return target;
}

/**
 * A main checkout in the shape this repository has: the store exists there, is
 * not tracked, and therefore does not exist in a linked worktree. The profile is
 * tracked, so the worktree is judged against the same approved identity.
 */
function fixture(t: TestContext, { guard = true }: { guard?: boolean } = {}): RepoFixture {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "aw-hook-install-"));
  const root = path.join(base, "main");
  const home = path.join(base, "home");
  const trees = path.join(base, "trees");
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  for (const dir of [root, home, trees]) fs.mkdirSync(dir, { recursive: true });

  git(root, ["init", "-q", "-b", "main"]);

  if (guard) {
    const store = path.join(root, ".agentic-workflow", "hooks");
    fs.mkdirSync(store, { recursive: true });
    fs.copyFileSync(SHIM, path.join(store, "git-identity-check.sh"));
    fs.chmodSync(path.join(store, "git-identity-check.sh"), 0o755);
  }

  fs.mkdirSync(path.join(root, ".pi"), { recursive: true });
  fs.writeFileSync(
    path.join(root, ".pi", "agentic-workflow.json"),
    `${JSON.stringify({ gitIdentity: { enforce: "commit", approved: APPROVED } }, null, 2)}\n`,
  );
  fs.writeFileSync(path.join(root, "seed.txt"), "seed\n");
  git(root, ["add", "seed.txt", ".pi/agentic-workflow.json"]);
  git(root, ["commit", "-qm", "seed"]);

  return { base, root, home, trees, extraEnv: { HOME: home, PI_CODING_AGENT_DIR: home, AGENTIC_WORKFLOW_BIN: CLI } };
}

/** A linked worktree with one staged file, ready for the commit under test. */
function worktree(repo: RepoFixture): string {
  const target = path.join(repo.trees, "wt");
  git(repo.root, ["worktree", "add", "-q", target, "-b", "feature"]);
  fs.writeFileSync(path.join(target, "work.txt"), "work\n");
  git(target, ["add", "work.txt"]);
  return target;
}

function commit(cwd: string, repo: RepoFixture, identity: Identity = APPROVED) {
  return runGit(cwd, ["commit", "-m", "test"], { identity, extraEnv: repo.extraEnv });
}

test("the documented body resolves the store from git's common directory", () => {
  assert.match(BODY, /^#!\/usr\/bin\/env bash\n/u, "the body must be an executable hook");
  assert.match(BODY, /\$top" rev-parse --git-common-dir/u, "the store root is git's common directory, anchored at the worktree top");
  assert.match(
    BODY,
    /\$main\/\.agentic-workflow\/hooks\/git-identity-check\.sh/u,
    "the first candidate is the main checkout's store",
  );
  assert.match(
    BODY,
    /\$top\/\.agentic-workflow\/hooks\/git-identity-check\.sh/u,
    "the worktree root stays the second candidate — a scaffold that tracks its store has it there",
  );
  assert.ok(
    !/exec bash "\$root\/\.agentic-workflow/u.test(BODY),
    "the retired root-relative exec is the defect this unit repairs",
  );
});

test("every carrier holds the same body", () => {
  assert.equal(hookBody(MIRROR), BODY, "the scaffold mirror teaches the same hook the annex owns");
  const readme = fs.readFileSync(STORE_README, "utf8");
  const bodies = [...readme.matchAll(/<<'SH'\n([\s\S]*?)\nSH\n/gu)].map((match) => match[1]);
  assert.ok(
    bodies.every((body) => !body.includes("git-identity-check.sh")),
    "the store README cites the body's owner instead of carrying a second copy that can drift",
  );
  assert.match(readme, /GIT_IDENTITY_HARDENING\.md/u, "the README still points at the annex");
});

test("a linked worktree commit is judged by the guard, not killed by a missing file", (t) => {
  const repo = fixture(t);
  install(BODY, repo.root);
  const tree = worktree(repo);

  const refused = commit(tree, repo, LEAK);
  assert.notEqual(refused.status, 0, "a leaked identity must not commit in a worktree");
  assert.match(
    refused.stderr,
    new RegExp(GUARD_REFUSAL, "u"),
    `the guard must be the one refusing, not a dead hook: ${refused.stderr}`,
  );

  const accepted = commit(tree, repo, APPROVED);
  assert.equal(accepted.status, 0, `the approved identity commits in a worktree: ${accepted.stderr}`);
  assert.equal(git(tree, ["log", "-1", "--format=%s"]), "test");
});

test("the main checkout still judges a commit", (t) => {
  const repo = fixture(t);
  install(BODY, repo.root);
  fs.writeFileSync(path.join(repo.root, "work.txt"), "work\n");
  git(repo.root, ["add", "work.txt"]);

  const refused = commit(repo.root, repo, LEAK);
  assert.notEqual(refused.status, 0);
  assert.match(refused.stderr, new RegExp(GUARD_REFUSAL, "u"));

  const accepted = commit(repo.root, repo, APPROVED);
  assert.equal(accepted.status, 0, accepted.stderr);
});

test("a checkout with no guard refuses the commit and names the missing path", (t) => {
  const repo = fixture(t, { guard: false });
  install(BODY, repo.root);
  fs.writeFileSync(path.join(repo.root, "work.txt"), "work\n");
  git(repo.root, ["add", "work.txt"]);

  const result = commit(repo.root, repo, APPROVED);
  assert.notEqual(result.status, 0, "an install with no guard is never a silent pass");
  assert.match(result.stderr, /git identity:/u);
  assert.match(result.stderr, /git-identity-check\.sh/u);
});
