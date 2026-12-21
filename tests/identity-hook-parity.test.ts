#!/usr/bin/env node
// test-obligation: protects=scripts/push-identity-check.ts,scripts/git-config-writes.ts obligations=contract,failure-path

/**
 * identity-hook-parity.test.ts — one contract, one implementation, two carriers, one corpus
 * (issue #514 S3/S4).
 *
 * Layer 2 has two carriers: the commit hook — a shim a target project installs
 * into `.git/hooks/` that resolves and execs the universal CLI — and the
 * push-range check, a repo script. Since unit 554 both answer from the crate
 * module (`src/guard/git-identity.mjs`), so drift means a carrier stopped
 * reaching that module (resolution, argv or environment), never one carrier
 * learning a rule the other does not.
 *
 * So they are held to the same corpus: the same fixture repository, the same
 * profile file, the same identity, and an assertion that both answer the same
 * verdict — plus the rows where the split is deliberate (`enforce: commit` is
 * the hook's half, `enforce: push` is the checker's half), asserted as an
 * asymmetry so it cannot silently become agreement or a gap.
 *
 * Every fixture identity is passed with `-c`, so this suite writes no git
 * configuration (issue #514 S7).
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const HOOK = path.join(ROOT, "template", ".agentic-workflow", "hooks", "git-identity-check.sh");
const CHECKER = path.join(ROOT, "scripts", "push-identity-check.ts");
// The hook is a shim since unit 554: it execs the universal CLI, which owns the
// decision. The corpus asserts the same verdicts as before; only the carrier's
// entry point is named here.
const CLI = path.join(ROOT, "packages", "agentic-workflow", "bin", "agentic-workflow.ts");

interface Identity {
  name?: string;
  email?: string;
}

interface CorpusRow {
  label: string;
  enforce: string | null;
  approved: Identity | null;
  identity: Identity;
  hook: number;
  checker: number;
}

interface FixtureOptions {
  enforce: string | null;
  approved: Identity | null;
  identity: Identity;
  jsonc?: boolean;
}

interface Fixture {
  root: string;
  home: string;
  base: string;
  identity: Identity;
}

const APPROVED: Identity = { name: "Fixture Human", email: "human@example.com" };
const LEAK: Identity = { name: "t", email: "t@example.test" };

/** `<enforce> | <approved json> | <commit identity> | <expected>` where expected
 *  is `<hook exit>+<checker exit>`; `-` means "the carrier is not responsible". */
const CORPUS: CorpusRow[] = [
  { label: "both halves agree on a matching identity", enforce: "commit-and-push", approved: APPROVED, identity: APPROVED, hook: 0, checker: 0 },
  { label: "both halves agree a name is wrong", enforce: "commit-and-push", approved: APPROVED, identity: LEAK, hook: 1, checker: 1 },
  { label: "both halves agree an email is wrong", enforce: "commit-and-push", approved: APPROVED, identity: { name: APPROVED.name, email: LEAK.email }, hook: 1, checker: 1 },
  { label: "no profile is inert in both", enforce: null, approved: null, identity: LEAK, hook: 0, checker: 0 },
  { label: "enforce=off is inert in both", enforce: "off", approved: APPROVED, identity: LEAK, hook: 0, checker: 0 },
  { label: "enforce=commit is the hook's half only", enforce: "commit", approved: APPROVED, identity: LEAK, hook: 1, checker: 0 },
  { label: "enforce=push is the checker's half only", enforce: "push", approved: APPROVED, identity: LEAK, hook: 0, checker: 1 },
  { label: "only the declared facts are checked — name only", enforce: "commit-and-push", approved: { name: APPROVED.name }, identity: { name: APPROVED.name, email: LEAK.email }, hook: 0, checker: 0 },
  { label: "only the declared facts are checked — email only", enforce: "commit-and-push", approved: { email: APPROVED.email }, identity: { name: LEAK.name, email: APPROVED.email }, hook: 0, checker: 0 },
  // Issue #546: the scope values. `push-upstream` is the checker's half only, and
  // the checker is asked no remote here, so the fail-closed reading (D9) applies.
  { label: "enforce=push-upstream leaves the commit half inert and judges the unnamed push", enforce: "push-upstream", approved: APPROVED, identity: LEAK, hook: 0, checker: 1 },
  { label: "enforce=commit-and-push-upstream is both halves", enforce: "commit-and-push-upstream", approved: APPROVED, identity: LEAK, hook: 1, checker: 1 },
  { label: "enforce=commit-and-push-upstream accepts a matching identity in both", enforce: "commit-and-push-upstream", approved: APPROVED, identity: APPROVED, hook: 0, checker: 0 },
];

function git(cwd: string, args: string[], identity: Identity = APPROVED): string {
  const result = spawnSync(
    "git",
    ["-c", `user.name=${identity.name}`, "-c", `user.email=${identity.email}`, "-c", "commit.gpgsign=false", ...args],
    { cwd, encoding: "utf8", env: { ...process.env, HOME: cwd } },
  );
  assert.equal(result.status, 0, `git ${args.join(" ")} failed: ${result.stderr}`);
  return result.stdout;
}

function fixture(t: TestContext, { enforce, approved, identity, jsonc = false }: FixtureOptions): Fixture {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "identity-parity-"));
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "identity-parity-home-"));
  t.after(() => {
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(home, { recursive: true, force: true });
  });
  fs.writeFileSync(path.join(root, "seed.txt"), "seed\n");
  git(root, ["init", "-q", "-b", "main"]);
  git(root, ["add", "-A"]);
  git(root, ["commit", "-qm", "seed"]);
  const base = git(root, ["rev-parse", "HEAD"]).trim();
  fs.writeFileSync(path.join(root, "change.txt"), "change\n");
  git(root, ["add", "-A"]);
  git(root, ["commit", "-qm", "change"], identity);

  if (enforce !== null) {
    fs.mkdirSync(path.join(root, ".pi"), { recursive: true });
    const section = { enforce, approved };
    const body = jsonc
      ? ["{", "  // the approved identity", '  "gitIdentity": {', `    "enforce": "${enforce}",`, "    /* declared facts */", `    "approved": ${JSON.stringify(approved)},`, "  },", "}", ""].join("\n")
      : JSON.stringify({ gitIdentity: section }, null, 2) + "\n";
    fs.writeFileSync(path.join(root, ".pi", "agentic-workflow.json"), body);
  }
  return { root, home, base, identity };
}

function runHook({ root, home, identity }: Fixture) {
  return spawnSync("bash", [HOOK], {
    cwd: root,
    encoding: "utf8",
    env: {
      ...process.env,
      HOME: home,
      PI_CODING_AGENT_DIR: home,
      AGENTIC_WORKFLOW_BIN: CLI,
      GIT_AUTHOR_NAME: identity.name,
      GIT_AUTHOR_EMAIL: identity.email,
      GIT_COMMITTER_NAME: identity.name,
      GIT_COMMITTER_EMAIL: identity.email,
    },
  });
}

function runChecker({ root, home, base }: Fixture) {
  return spawnSync(process.execPath, [CHECKER, "--root", root, "--base", base], {
    encoding: "utf8",
    env: { ...process.env, HOME: home, PI_CODING_AGENT_DIR: home },
  });
}

for (const row of CORPUS) {
  test(`parity — ${row.label}`, (t) => {
    const repo = fixture(t, row);
    const hook = runHook(repo);
    const checker = runChecker(repo);
    assert.equal(hook.status, row.hook, `hook: ${hook.stderr}`);
    assert.equal(checker.status, row.checker, `checker: ${checker.stdout}${checker.stderr}`);
  });
}

test("parity — a JSONC profile reads the same in both carriers", (t) => {
  const matching = fixture(t, { enforce: "commit-and-push", approved: APPROVED, identity: APPROVED, jsonc: true });
  assert.equal(runHook(matching).status, 0);
  assert.equal(runChecker(matching).status, 0);

  const leaked = fixture(t, { enforce: "commit-and-push", approved: APPROVED, identity: LEAK, jsonc: true });
  assert.equal(runHook(leaked).status, 1);
  assert.equal(runChecker(leaked).status, 1);
});

test("parity — both carriers refuse a profile that does not parse", (t) => {
  const repo = fixture(t, { enforce: "commit-and-push", approved: APPROVED, identity: APPROVED });
  fs.writeFileSync(path.join(repo.root, ".pi", "agentic-workflow.json"), '{ "gitIdentity": { "enforce": "commit-and-push", }\n');
  assert.equal(runHook(repo).status, 1, "the hook refuses to commit on an unreadable profile");
  assert.equal(runChecker(repo).status, 2, "the checker refuses to pass on an unreadable profile");
});

test("parity — neither carrier writes: the profile keeps its bytes", (t) => {
  const repo = fixture(t, { enforce: "commit-and-push", approved: APPROVED, identity: LEAK });
  const profilePath = path.join(repo.root, ".pi", "agentic-workflow.json");
  const before = fs.readFileSync(profilePath, "utf8");
  const configBefore = spawnSync("git", ["config", "--local", "--list"], { cwd: repo.root, encoding: "utf8" }).stdout;
  runHook(repo);
  runChecker(repo);
  assert.equal(fs.readFileSync(profilePath, "utf8"), before);
  const configAfter = spawnSync("git", ["config", "--local", "--list"], { cwd: repo.root, encoding: "utf8" }).stdout;
  assert.equal(configAfter, configBefore);
});
