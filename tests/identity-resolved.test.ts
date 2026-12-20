#!/usr/bin/env node
// test-obligation: protects=scripts/identity-resolved.ts obligations=contract,failure-path

/**
 * identity-resolved.test.ts — the suite-borne identity verification gate
 * (issue #763 S4/AC4).
 *
 * The profile (`gitIdentity.approved`) was consulted at commit time by the
 * opt-in pre-commit hook and at push time by the range check — both after the
 * offending commit already exists. This gate answers the same question *in the
 * suite*, before anything is published: what identity would a commit carry here,
 * and is it the one the project approved?
 *
 * Resolution follows R4's own words: `git config --show-origin --get-all
 * user.name` / `user.email` are the primary answer, and the wrapper's `git var`
 * reading is the fallback — the same pair the refusal text teaches an operator to
 * run. A repository with no approved profile is inert, so installing the scaffold
 * never fails a project that never configured identity.
 *
 * Every fixture is a throwaway repository and every identity is passed with `-c`
 * or written to a private `HOME`, so this suite writes no shared git configuration.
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
const SCRIPT = path.join(ROOT, "scripts", "identity-resolved.ts");

interface Identity {
  name: string;
  email: string;
}

interface GitIdentityProfile {
  enforce: string;
  approved: Identity;
}

interface FixtureOptions {
  gitIdentity?: GitIdentityProfile;
  identity?: Identity;
  globalIdentity?: Identity | null;
}

interface Fixture {
  root: string;
  home: string;
}

const APPROVED: Identity = { name: "Fixture Human", email: "human@example.com" };
const LEAK: Identity = { name: "t", email: "t@example.test" };

/** A throwaway repository with a private HOME and a throwaway global config. */
function fixture(t: TestContext, { gitIdentity, identity = APPROVED, globalIdentity = null }: FixtureOptions = {}): Fixture {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "identity-resolved-"));
  const home = fs.mkdtempSync(path.join(os.tmpdir(), "identity-resolved-home-"));
  t.after(() => {
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(home, { recursive: true, force: true });
  });
  const git = (args: string[]) =>
    spawnSync("git", ["-C", root, ...args], {
      encoding: "utf8",
      env: { ...process.env, HOME: home, GIT_CONFIG_NOSYSTEM: "1" },
    });
  assert.equal(git(["init", "-q", "-b", "main"]).status, 0);

  // The repository-local identity this checkout would commit as. Written as a
  // config file, never through `git config`, so this fixture writes no git
  // configuration through the command line the guard protects (issue #514 S7).
  fs.writeFileSync(
    path.join(root, ".git", "config"),
    `[core]\n\trepositoryformatversion = 0\n\tfilemode = true\n\tbare = false\n[user]\n\tname = ${identity.name}\n\temail = ${identity.email}\n`,
  );

  if (globalIdentity !== null) {
    const globalFile = path.join(home, ".gitconfig");
    fs.writeFileSync(
      globalFile,
      `[user]\n\tname = ${globalIdentity.name}\n\temail = ${globalIdentity.email}\n`,
    );
  }

  if (gitIdentity !== undefined) {
    fs.mkdirSync(path.join(root, ".pi"), { recursive: true });
    fs.writeFileSync(path.join(root, ".pi", "agentic-workflow.json"), JSON.stringify({ gitIdentity }, null, 2) + "\n");
  }
  return { root, home };
}

function run(repo: Fixture, extra: string[] = []) {
  return spawnSync(process.execPath, [SCRIPT, "--root", repo.root, ...extra], {
    encoding: "utf8",
    env: { ...process.env, HOME: repo.home, PI_CODING_AGENT_DIR: repo.home, GIT_CONFIG_NOSYSTEM: "1" },
  });
}

const PROFILE: GitIdentityProfile = { enforce: "commit", approved: { name: APPROVED.name, email: APPROVED.email } };

test("RESOLVED-1 — a matching resolved identity passes and names what it verified", (t) => {
  const repo = fixture(t, { gitIdentity: PROFILE });
  const result = run(repo);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /IDENTITY RESOLVED — ok/);
  assert.match(result.stdout, /Fixture Human <human@example\.com>/);
});

test("RESOLVED-2 — a mismatched identity fails with a printing refusal and the repair block", (t) => {
  const repo = fixture(t, { gitIdentity: PROFILE, identity: LEAK });
  const result = run(repo);
  assert.notEqual(result.status, 0, "a misconfigured identity surfaces here, before the commit");
  const printed = `${result.stdout}${result.stderr}`;
  assert.match(printed, /IDENTITY RESOLVED — failed/);
  assert.match(printed, /t <t@example\.test>/, "the offender is named");
  assert.match(printed, /approved profile: Fixture Human <human@example\.com>/);
  assert.match(printed, /git config --show-origin --get-all user\.name/, "the repair block is the operator's own commands");
});

test("RESOLVED-3 — the global scope is read too: a profile naming the global identity passes", (t) => {
  const repo = fixture(t, {
    gitIdentity: { enforce: "commit", approved: { name: "Global Human", email: "global@example.com" } },
    identity: { name: "Global Human", email: "global@example.com" },
    globalIdentity: { name: "Global Human", email: "global@example.com" },
  });
  const result = run(repo);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /Global Human <global@example\.com>/);
});

test("RESOLVED-4 — a repository with no approved profile is inert: the gate skips", (t) => {
  const repo = fixture(t, { identity: LEAK });
  const result = run(repo);
  assert.equal(result.status, 0, "an unconfigured project is never failed by the scaffold");
  assert.match(result.stdout, /IDENTITY RESOLVED — skipped/);
  assert.match(result.stdout, /no approved identity profile/);
});

test("RESOLVED-5 — an unparseable profile refuses: it is never read as 'no profile'", (t) => {
  const repo = fixture(t, {});
  fs.mkdirSync(path.join(repo.root, ".pi"), { recursive: true });
  fs.writeFileSync(path.join(repo.root, ".pi", "agentic-workflow.json"), '{ "gitIdentity": { "enforce": "commit", }\n');
  const result = run(repo);
  assert.equal(result.status, 2, "a configuration error is its own exit status");
  assert.match(`${result.stdout}${result.stderr}`, /config error/);
});
