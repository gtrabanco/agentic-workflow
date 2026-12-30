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

const TOOL_NAMES = ["bash", "sh", "git", "awk", "dirname", "sed", "env", "cat"];

function executableOnPath(name: string): string {
  for (const dir of String(process.env.PATH ?? "").split(path.delimiter)) {
    const candidate = path.join(dir, name);
    try {
      if (fs.statSync(candidate).isFile()) return candidate;
    } catch {
      // keep looking
    }
  }
  throw new Error(`missing tool on PATH: ${name}`);
}

function writeExecutable(file: string, body: string): void {
  fs.writeFileSync(file, body);
  fs.chmodSync(file, 0o755);
}

function shellQuote(value: string): string {
  return `'${value.replace(/'/gu, "'\\''")}'`;
}

/** A PATH directory with the fixed tool symlinks and the caller's stubs. */
function toolPath(dir: string, stubs: Record<string, string> = {}): string {
  fs.mkdirSync(dir, { recursive: true });
  for (const name of TOOL_NAMES) {
    if (name in stubs) continue;
    fs.symlinkSync(executableOnPath(name), path.join(dir, name));
  }
  for (const [name, body] of Object.entries(stubs)) writeExecutable(path.join(dir, name), body);
  return dir;
}

/** A PATH stub that records its own name plus argv and exits 0. */
function recordingStub(name: string, record: string): string {
  return `#!/bin/sh\n{ printf '%s\\n' ${shellQuote(name)}; printf '%s\\n' "$@"; } > ${shellQuote(record)}\n`;
}

function writePiManifest(home: string, version: string): void {
  const file = path.join(home, "npm", "node_modules", "@gtrabanco", "pi-agentic-workflow", "package.json");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify({ version }, null, 2)}\n`);
}

function runShim(repo: RepoFixture, args: string[], extraEnv: Record<string, string> = {}) {
  return spawnSync("/bin/bash", [path.join(repo.root, ".agentic-workflow", "hooks", "git-identity-check.sh"), ...args], {
    cwd: repo.root,
    encoding: "utf8",
    env: env({ HOME: repo.home, PI_CODING_AGENT_DIR: repo.home, AGENTIC_WORKFLOW_BIN: "", ...extraEnv }),
  });
}

test("the shim tokenizes a spaced AGENTIC_WORKFLOW_BIN", (t) => {
  // justifies: contract — the issue's reproduction passes `bunx -y …` as one
  // AGENTIC_WORKFLOW_BIN value; the shim must tokenize it rather than exec a
  // filename containing spaces.
  const repo = fixture(t);
  const record = path.join(repo.base, "spaced.argv");
  const stub = path.join(repo.base, "transport");
  writeExecutable(stub, recordingStub("transport", record));

  const result = runShim(repo, ["--root", repo.root], { AGENTIC_WORKFLOW_BIN: `${stub} --flag` });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(fs.readFileSync(record, "utf8").trim().split("\n"), ["transport", "--flag", "git-identity-check", "--root", repo.root]);
});

test("the shim prefers the checkout-local bin over PATH", (t) => {
  // justifies: contract — the documented resolution order is env var,
  // checkout-local bin, PATH, then the package runners; a source checkout's
  // bin (run through bun, the dev graph's own runtime) must win over a
  // global install. The correction batch (external-verify.md 2026-12-29,
  // Advisory 1) runs the `.ts` through bun; the property — checkout-local
  // wins, PATH never reached — is unchanged.
  const repo = fixture(t);
  const localRecord = path.join(repo.base, "local.argv");
  const pathRecord = path.join(repo.base, "path.argv");
  const local = path.join(repo.root, "packages", "agentic-workflow", "bin", "agentic-workflow.ts");
  fs.mkdirSync(path.dirname(local), { recursive: true });
  fs.mkdirSync(path.join(repo.root, "node_modules", "@gtrabanco", "agentic-workflow-schema"), { recursive: true });
  writeExecutable(local, recordingStub("local", localRecord));
  const pathDir = toolPath(path.join(repo.base, "bin-local"), {
    "agentic-workflow": recordingStub("path", pathRecord),
    bun: `#!/bin/sh\nprintf 'bun-ran\\n' > ${shellQuote(path.join(repo.base, "bun.mark"))}\nexec ${shellQuote(local)} "$@"\n`,
    bunx: recordingStub("bunx", pathRecord),
  });

  const result = runShim(repo, ["--root", repo.root], { PATH: pathDir });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(fs.existsSync(path.join(repo.base, "bun.mark")), true, "bun ran the ts bin");
  assert.equal(fs.readFileSync(localRecord, "utf8").trim().split("\n")[0], "local", "the ts bin ran");
  assert.equal(fs.existsSync(pathRecord), false, "the PATH entry was not reached");
});

test("the shim falls through bunx, npx and pnpm dlx at the installed package pin", (t) => {
  // justifies: contract — with no env override, no checkout-local bin and no
  // global CLI, the shim resolves the pinned package through bunx, then npx,
  // then pnpm dlx (the issue's package-runner order).
  const repo = fixture(t);
  writePiManifest(repo.home, "9.8.7");
  const cases: Array<{ tools: string[]; expected: string[] }> = [
    { tools: ["bunx", "npx", "pnpm"], expected: ["bunx", "-y", "@gtrabanco/agentic-workflow@9.8.7", "git-identity-check", "--help"] },
    { tools: ["npx", "pnpm"], expected: ["npx", "-y", "@gtrabanco/agentic-workflow@9.8.7", "git-identity-check", "--help"] },
    { tools: ["pnpm"], expected: ["pnpm", "dlx", "@gtrabanco/agentic-workflow@9.8.7", "git-identity-check", "--help"] },
  ];
  for (const row of cases) {
    const dir = fs.mkdtempSync(path.join(repo.base, "pkg-"));
    const record = path.join(dir, "argv");
    const stubs: Record<string, string> = {};
    for (const tool of row.tools) stubs[tool] = recordingStub(tool, record);
    const pathDir = toolPath(path.join(dir, "path"), stubs);

    const result = runShim(repo, ["--help"], { PATH: pathDir });
    assert.equal(result.status, 0, `${row.tools.join(",")}: ${result.stderr}`);
    assert.deepEqual(fs.readFileSync(record, "utf8").trim().split("\n"), row.expected, row.tools.join(","));
  }
});

test("the shim refuses a commit when no CLI transport resolves", (t) => {
  // justifies: failure-path — total absence stays fail-closed with the same
  // message; adding package runners must never turn absence into a pass.
  const repo = fixture(t);
  const pathDir = toolPath(path.join(repo.base, "bin-absent"));
  const result = runShim(repo, ["--help"], { PATH: pathDir });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /agentic-workflow CLI is not installed/u);
  assert.match(result.stderr, /set AGENTIC_WORKFLOW_BIN/u);
});

test("committing with only bunx available passes the identity guard", (t) => {
  // justifies: contract — BUG-1's end-to-end claim: no global install and no
  // env override, only bunx in PATH, and an approved identity commits.
  const repo = fixture(t);
  writePiManifest(repo.home, "9.8.7");
  install(BODY, repo.root);
  const record = path.join(repo.base, "bunx.argv");
  const bunx = `#!/bin/sh\n{ printf '%s\\n' "$@"; } > ${shellQuote(record)}\nshift 2\nexec ${shellQuote(process.execPath)} ${shellQuote(CLI)} "$@"\n`;
  const pathDir = toolPath(path.join(repo.base, "bin-commit"), { bunx });
  fs.writeFileSync(path.join(repo.root, "work.txt"), "work\n");
  git(repo.root, ["add", "work.txt"]);

  const result = runGit(repo.root, ["commit", "-m", "test"], {
    identity: APPROVED,
    extraEnv: { HOME: repo.home, PI_CODING_AGENT_DIR: repo.home, AGENTIC_WORKFLOW_BIN: "", PATH: pathDir },
  });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(fs.readFileSync(record, "utf8").trim().split("\n"), ["-y", "@gtrabanco/agentic-workflow@9.8.7", "git-identity-check"]);
  assert.equal(git(repo.root, ["log", "-1", "--format=%s"]), "test");
});

test("the identity annex, mirror and hooks README state the package-runner resolution", () => {
  // justifies: docs-only — the install wording the issue names as owner must
  // state the checkout-local step and the package-runner fallbacks.
  for (const [label, file] of [
    ["annex", OWNER],
    ["mirror", MIRROR],
    ["hooks README", STORE_README],
  ] as Array<[string, string]>) {
    const text = fs.readFileSync(file, "utf8");
    assert.match(text, /checkout-local bin/u, `${label} names the checkout-local bin`);
    assert.match(text, /bunx -y/u, `${label} names bunx -y`);
    assert.match(text, /npx -y/u, `${label} names npx -y`);
    assert.match(text, /pnpm dlx/u, `${label} names pnpm dlx`);
  }
});

test("the checkout-local launcher precedes the checkout-local ts bin", (t) => {
  // justifies: contract — the correction batch (external-verify.md 2026-12-29,
  // Advisory 1): in the checkout that carries both, the built launcher must
  // win because it runs under plain node and bun; the `.ts` dev bin is the
  // fallback that bun executes.
  const repo = fixture(t);
  const launcherRecord = path.join(repo.base, "launcher.argv");
  const tsRecord = path.join(repo.base, "ts.argv");
  fs.mkdirSync(path.join(repo.root, "packages", "agentic-workflow", "dist", "bin"), { recursive: true });
  fs.mkdirSync(path.join(repo.root, "packages", "agentic-workflow", "bin"), { recursive: true });
  fs.mkdirSync(path.join(repo.root, "packages", "agentic-workflow", "node_modules", "@gtrabanco", "agentic-workflow-schema"), { recursive: true });
  writeExecutable(
    path.join(repo.root, "packages", "agentic-workflow", "dist", "bin", "agentic-workflow.js"),
    recordingStub("launcher", launcherRecord),
  );
  writeExecutable(path.join(repo.root, "packages", "agentic-workflow", "bin", "agentic-workflow.ts"), recordingStub("ts", tsRecord));
  const pathDir = toolPath(path.join(repo.base, "bin-launcher"), {
    "agentic-workflow": recordingStub("path", launcherRecord),
    node: "#!/bin/sh\nexit 0\n",
  });

  const result = runShim(repo, ["--root", repo.root], { PATH: pathDir });
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(fs.readFileSync(launcherRecord, "utf8").trim().split("\n"), ["launcher", "git-identity-check", "--root", repo.root]);
  assert.equal(fs.existsSync(tsRecord), false, "the .ts bin was reached");
});

test("the checkout-local launcher is skipped when the crate graph is unfetched", (t) => {
  // justifies: contract — T1 of the receipt's 2026-12-30 triage (external-verify.md): a
  // launcher whose graph cannot load must never replace the shim's refusal with a node
  // traceback; the shim skips it and falls through.
  const repo = fixture(t);
  fs.mkdirSync(path.join(repo.root, "packages", "agentic-workflow", "dist", "bin"), { recursive: true });
  writeExecutable(
    path.join(repo.root, "packages", "agentic-workflow", "dist", "bin", "agentic-workflow.js"),
    "#!/usr/bin/env node\nprintf 'traceback\\n'\nexit 1\n",
  );
  const pathDir = toolPath(path.join(repo.base, "bin-graph"), {
    node: "#!/bin/sh\nprintf 'traceback\\n'\nexit 1\n",
  });

  const result = runShim(repo, ["--root", repo.root], { PATH: pathDir });
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /agentic-workflow CLI is not installed/u, result.stderr);
  assert.doesNotMatch(result.stderr, /traceback/u, result.stderr);
});

test("the checkout-local launcher is skipped when node is absent", (t) => {
  // justifies: failure-path — the launcher's shebang interpreter must exist on the host;
  // a candidate that cannot exec (missing node) must fall through to PATH and the package
  // runners instead of a bare exec failure.
  const repo = fixture(t);
  fs.mkdirSync(path.join(repo.base, "graph", "node_modules", "@gtrabanco", "agentic-workflow-schema"), { recursive: true });
  fs.mkdirSync(path.join(repo.root, "packages", "agentic-workflow", "dist", "bin"), { recursive: true });
  writeExecutable(
    path.join(repo.root, "packages", "agentic-workflow", "dist", "bin", "agentic-workflow.js"),
    "#!/usr/bin/env node\nprintf 'traceback\\n'\nexit 1\n",
  );
  const record = path.join(repo.base, "bunx.argv");
  const pathDir = toolPath(path.join(repo.base, "bin-nonode"), {
    bunx: recordingStub("bunx", record),
  });
  writePiManifest(repo.home, "9.8.7");

  const result = runShim(repo, ["--root", repo.root], { PATH: pathDir });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(fs.readFileSync(record, "utf8").trim().split("\n")[0], "bunx", "the bunx stub ran via the package-runner branch");
  assert.match(fs.readFileSync(record, "utf8"), /git-identity-check/u, record);
});

test("the checkout-local ts bin is skipped when the crate graph is unfetched even with bun on PATH", (t) => {
  // justifies: contract — bun cannot resolve the crate's workspace graph when node_modules
  // is unfetched; running the dev bin there would print a traceback, so the shim skips the
  // candidate until the graph resolves and keeps the fail-closed answer.
  const repo = fixture(t);
  fs.mkdirSync(path.join(repo.root, "packages", "agentic-workflow", "bin"), { recursive: true });
  writeExecutable(
    path.join(repo.root, "packages", "agentic-workflow", "bin", "agentic-workflow.ts"),
    "#!/usr/bin/env node\nprintf 'traceback\\n'\nexit 1\n",
  );
  const bunMark = path.join(repo.base, "bun.mark");
  const pathDir = toolPath(path.join(repo.base, "bin-tsnograph"), {
    bun: `#!/bin/sh\nprintf 'traceback\\n'\nprintf 'bun-ran\\n' > ${shellQuote(bunMark)}\nexit 1\n`,
  });

  const result = runShim(repo, ["--root", repo.root], { PATH: pathDir });
  assert.equal(result.status, 1, result.stderr);
  assert.match(result.stderr, /agentic-workflow CLI is not installed/u, result.stderr);
  assert.equal(fs.existsSync(bunMark), false, "bun never reached the unfetched-graph ts bin");
  assert.doesNotMatch(result.stderr, /traceback/u, result.stderr);
});

test("a partial checkout whose ts bin cannot load refuses with the shim message", (t) => {
  // justifies: failure-path — the advisory's reproducer (external-verify.md
  // 2026-12-29, Advisory 1; sharpened by the 2026-12-30 T1 triage): src/ and
  // node_modules absent (an unfetched graph) — neither bun nor node can answer
  // there, so the shim must skip both checkout-local candidates and answer
  // with its own refusal, never a node traceback.
  const repo = fixture(t);
  fs.mkdirSync(path.join(repo.root, "packages", "agentic-workflow", "bin"), { recursive: true });
  writeExecutable(path.join(repo.root, "packages", "agentic-workflow", "bin", "agentic-workflow.ts"), "#!/usr/bin/env node\nthrow new Error('module graph absent');\n");
  const bunMark = path.join(repo.base, "partial.bun");
  const pathDir = toolPath(path.join(repo.base, "bin-partial"), {
    bun: `#!/bin/sh\nprintf 'bun-ran\\n' > ${shellQuote(bunMark)}\nexit 0\n`,
  });

  const withBun = runShim(repo, ["--root", repo.root], { PATH: pathDir });
  assert.equal(withBun.status, 1, withBun.stderr);
  assert.match(withBun.stderr, /agentic-workflow CLI is not installed/u, withBun.stderr);
  assert.doesNotMatch(withBun.stderr, /traceback|module graph absent/u, withBun.stderr);
  assert.equal(fs.existsSync(bunMark), false, "bun never reached the unfetched-graph ts bin");

  const withoutBun = runShim(repo, ["--root", repo.root], {
    PATH: toolPath(path.join(repo.base, "bin-partial-nobun"), {
      node: `#!/bin/sh\nprintf 'node-traceback\\n'\nexit 1\n`,
    }),
  });
  assert.equal(withoutBun.status, 1, withoutBun.stderr);
  assert.match(withoutBun.stderr, /agentic-workflow CLI is not installed/u, withoutBun.stderr);
  assert.doesNotMatch(withoutBun.stderr, /node-traceback/u, withoutBun.stderr);
});
