#!/usr/bin/env node
// test-obligation: protects=scripts/git-env.ts obligations=contract,failure-path

/**
 * git-env.test.ts — a gate step must not inherit the caller's repository.
 *
 * `git push` runs its `pre-push` hook with `GIT_DIR` (and friends) exported. A
 * fixture that spawns `git init <dir>` inside a suite then re-initializes the
 * *real* repository instead of the throwaway one, and its commits move the
 * caller's branch: that happened on 2026-11-05, when the local gate ran from the
 * hook and clobbered the working checkout's branch pointer.
 *
 * The scrub is one definition (`scripts/git-env.ts`) used by both entry points
 * that spawn suites (`scripts/local-gate.ts`, `scripts/run-root-suite.ts`).
 * These cases pin the vocabulary and the parts it must NOT touch: `GIT_CONFIG_*`
 * is how the root gate disables commit signing, and `GIT_AUTHOR_*` is how a
 * fixture sets its own identity.
 */

import assert from "node:assert/strict";
import { test } from "node:test";

const { GIT_LOCATOR_VARS, GIT_TRACE_VARS, SERVICE_ENV_PREFIXES, SERVICE_ENV_EXACT, scrubServiceEnv, scrubGitEnv, scrubGitLocator } = await import("../scripts/git-env.ts");

test("every variable that points git at a repository is scrubbed", () => {
  const dirty = {
    GIT_DIR: "/real/.git",
    GIT_WORK_TREE: "/real",
    GIT_INDEX_FILE: "/real/.git/index",
    GIT_OBJECT_DIRECTORY: "/real/.git/objects",
    GIT_ALTERNATE_OBJECT_DIRECTORIES: "/other/objects",
    GIT_COMMON_DIR: "/real/.git",
    GIT_PREFIX: "sub/dir/",
    GIT_NAMESPACE: "ns",
    GIT_QUARANTINE_PATH: "/tmp/q",
  };
  for (const name of Object.keys(dirty)) {
    assert.ok(GIT_LOCATOR_VARS.includes(name), `${name} must be in the published scrub set`);
    assert.equal(scrubGitLocator(dirty)[name], undefined, `${name} must not reach a step`);
  }
});

test("the configuration and identity variables survive: the gate sets them on purpose", () => {
  const env = {
    GIT_DIR: "/real/.git",
    GIT_CONFIG_COUNT: "1",
    GIT_CONFIG_KEY_0: "commit.gpgsign",
    GIT_CONFIG_VALUE_0: "false",
    GIT_AUTHOR_NAME: "Fixture",
    GIT_AUTHOR_EMAIL: "fixture@example.com",
    GIT_DEFAULT_BRANCH: "main",
    PATH: "/usr/bin",
    HOME: "/home/someone",
  };
  const clean = scrubGitLocator(env);
  assert.equal(clean.GIT_DIR, undefined);
  assert.equal(clean.GIT_CONFIG_COUNT, "1");
  assert.equal(clean.GIT_CONFIG_KEY_0, "commit.gpgsign");
  assert.equal(clean.GIT_CONFIG_VALUE_0, "false");
  assert.equal(clean.GIT_AUTHOR_NAME, "Fixture");
  assert.equal(clean.GIT_AUTHOR_EMAIL, "fixture@example.com");
  assert.equal(clean.GIT_DEFAULT_BRANCH, "main");
  assert.equal(clean.PATH, "/usr/bin");
  assert.equal(clean.HOME, "/home/someone");
});

test("the scrub never mutates the environment it is handed", () => {
  const env = { GIT_DIR: "/real/.git", PATH: "/usr/bin" };
  scrubGitLocator(env);
  assert.equal(env.GIT_DIR, "/real/.git", "the caller's object is left alone");
});

test("an env with no git locator is returned intact", () => {
  const env = { PATH: "/usr/bin", HOME: "/home/someone" };
  assert.deepEqual(scrubGitLocator(env), env);
});

/* ── the suite boundary: ambient tracing, not just location (owner-routed S15) ── */

test("the suite boundary drops the caller's ambient git tracing, and the two vocabularies stay distinct", () => {
  // `GIT_TRACE=1 git push` reaches every suite through the hook's environment:
  // the product's own `git` calls then write `git.c:479 trace: …` to stderr and
  // fail a test that pins an empty stderr (observed 2026-11-16, feedback.test.mjs).
  const env = {
    GIT_TRACE: "1",
    GIT_TRACE2: "/tmp/trace2",
    GIT_DIR: "/real/.git",
    GIT_CONFIG_COUNT: "1",
    GIT_CONFIG_KEY_0: "commit.gpgsign",
    GIT_CONFIG_VALUE_0: "false",
    GIT_AUTHOR_NAME: "Fixture",
    GIT_AUTHOR_EMAIL: "fixture@example.com",
    PATH: "/usr/bin",
  };
  const clean = scrubGitEnv(env);
  assert.equal(clean.GIT_TRACE, undefined, "GIT_TRACE must not reach a suite");
  assert.equal(clean.GIT_TRACE2, undefined, "GIT_TRACE2 must not reach a suite");
  assert.equal(clean.GIT_DIR, undefined, "the locators still go");
  assert.equal(clean.GIT_CONFIG_COUNT, "1", "config passes through: the gate sets it on purpose");
  assert.equal(clean.GIT_CONFIG_KEY_0, "commit.gpgsign");
  assert.equal(clean.GIT_CONFIG_VALUE_0, "false");
  assert.equal(clean.GIT_AUTHOR_NAME, "Fixture", "identity passes through: a fixture sets its own");
  assert.equal(clean.PATH, "/usr/bin", "the rest of the environment is inherited");
  assert.deepEqual(GIT_TRACE_VARS, ["GIT_TRACE", "GIT_TRACE2"], "the trace vocabulary is closed");
  assert.ok(!GIT_LOCATOR_VARS.includes("GIT_TRACE"), "the locator set stays locator-only — a trace does not point git at a repository");
  assert.equal(scrubGitLocator(env).GIT_TRACE, "1", "scrubGitLocator keeps its published locator-only meaning");
  assert.equal(env.GIT_TRACE, "1", "the caller's object is left alone");
});

/* ── the per-file and per-suite entry points (issue #514 S9) ───────────── */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PRELOAD = path.join(REPO_ROOT, "scripts", "test-preload.ts");

/** Every bunfig the repository ships must preload the one scrub module. */
test("each bunfig preloads the repository-locator scrub", () => {
  const configs = ["bunfig.toml", ...fs.readdirSync(path.join(REPO_ROOT, "packages")).map((name) => path.join("packages", name, "bunfig.toml"))];
  let found = 0;
  for (const relative of configs) {
    const absolute = path.join(REPO_ROOT, relative);
    if (!fs.existsSync(absolute)) continue;
    found += 1;
    const text = fs.readFileSync(absolute, "utf8");
    assert.match(text, /^\[test\]$/m, `${relative} declares a [test] table`);
    assert.match(text, /preload\s*=\s*\[[^\]]*test-preload\.ts/, `${relative} preloads scripts/test-preload.ts`);
  }
  assert.ok(found >= 5, `every suite entry point is covered — found ${found}`);
});

/** The claim the whole entry-point fix rests on: bun runs the preload in the
 *  test process, before the suite body, so a fixture never sees GIT_DIR. */
test("a real `bun test` run reaches the suite with the locators already gone", (t) => {
  const bun = ["bun", "bunx"].find((candidate) => spawnSync(candidate, ["--version"], { encoding: "utf8" }).status === 0);
  if (!bun) {
    t.skip("bun is not installed; the node fallback documents its own --import form");
    return;
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "preload-proof-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.writeFileSync(
    path.join(dir, "bunfig.toml"),
    `[test]\npreload = [${JSON.stringify(PRELOAD)}]\n`,
  );
  fs.writeFileSync(
    path.join(dir, "proof.test.mjs"),
    [
      'import assert from "node:assert/strict";',
      'import { test } from "node:test";',
      'test("the suite body sees no repository locator", () => {',
      '  assert.equal(process.env.GIT_DIR, undefined, "GIT_DIR");',
      '  assert.equal(process.env.GIT_WORK_TREE, undefined, "GIT_WORK_TREE");',
      '  assert.equal(process.env.GIT_INDEX_FILE, undefined, "GIT_INDEX_FILE");',
      '  assert.equal(process.env.GIT_TRACE, undefined, "GIT_TRACE");',
      '  assert.equal(process.env.AGENTIC_WORKFLOW_DOC_EMBEDDINGS_API_KEY, undefined, "the ambient embed profile");',
      '  assert.equal(process.env.NAN_API_KEY, undefined, "the ambient provider key");',
      "});",
      "",
    ].join("\n"),
  );
  // A suite is never handed its parent's test-runner context: with
  // NODE_TEST_CONTEXT set, node's runner skips the file and exits 0.
  const env: NodeJS.ProcessEnv = { ...process.env, GIT_DIR: "/real/.git", GIT_WORK_TREE: "/real", GIT_INDEX_FILE: "/real/.git/index", GIT_TRACE: "1", AGENTIC_WORKFLOW_DOC_EMBEDDINGS_API_KEY: "k", NAN_API_KEY: "ambient-key" };
  delete env.NODE_TEST_CONTEXT;
  const result = spawnSync(bun, ["test", "proof.test.mjs"], { cwd: dir, encoding: "utf8", env });
  const output = `${result.stdout}\n${result.stderr}`;
  assert.equal(result.status, 0, output);
  // bun writes the per-file report to stderr when it is not attached to a tty.
  assert.match(output, /the suite body sees no repository locator/, "the proof suite actually ran");
});

test("the suite boundary drops the caller's ambient embeddings profile (issue #872)", () => {
  // Issue #872: an authoring session whose shell carries the doc-index embed
  // variables leaks them into the crate's in-process suites, which then
  // evaluate a *live* provider where their contract says "no provider
  // configured". The profile is a locator for a remote service, so it is
  // scrubbed beside the repository locators, never asserted around per suite.
  const env = {
    AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BASE_URL: "https://embed.example.test",
    AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MODEL: "m",
    AGENTIC_WORKFLOW_DOC_EMBEDDINGS_API_KEY: "k",
    AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MAX_REQUEST_CHARS: "2048",
    NAN_API_KEY: "ambient-key",
    PATH: process.env.PATH,
  };
  const clean = scrubServiceEnv(env);
  for (const name of Object.keys(env)) {
    if (name.startsWith("AGENTIC_WORKFLOW_DOC_EMBEDDINGS_")) {
      assert.equal(clean[name], undefined, `${name} must not reach a suite`);
    }
  }
  assert.equal(clean.NAN_API_KEY, undefined, "the provider key the embed profile falls back to must not reach a suite either");
  assert.equal(clean.PATH, process.env.PATH, "the rest of the environment is inherited");
  assert.equal(env.AGENTIC_WORKFLOW_DOC_EMBEDDINGS_API_KEY, "k", "the caller's environment is never mutated");
  assert.deepEqual([...SERVICE_ENV_PREFIXES], ["AGENTIC_WORKFLOW_DOC_EMBEDDINGS_"], "the published prefix vocabulary is the one the scrub reads");
  assert.deepEqual([...SERVICE_ENV_EXACT], ["NAN_API_KEY"], "the exact-name vocabulary is the one the scrub reads");
});
