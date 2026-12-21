#!/usr/bin/env node
// test-obligation: protects=scripts/push-identity-check.ts obligations=contract,failure-path

/**
 * push-identity-check.test.ts — the push-range authorship check (issue #514 S4).
 *
 * Layer 2's last resort: the pi guard only sees what the model asks bash to run,
 * and the pre-commit hook only sees commits made in this checkout. A suite that
 * wrote `t <t@example.test>` into the shared config produced commits that were
 * already signed and already valid — nothing in the pipeline looked at *who*
 * wrote them. This checker reads the push range and refuses it when any author
 * or committer is outside the project's approved profile.
 *
 * Every fixture repository is throwaway and every identity is passed with `-c`,
 * so this suite writes no git configuration (issue #514 S7).
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const SCRIPT = path.join(ROOT, "scripts", "push-identity-check.ts");

interface Identity {
  name: string;
  email: string;
}

interface GitIdentityProfile {
  enforce: string;
  approved: Identity;
}

interface Repo {
  root: string;
  base: string;
  globalDir: string;
  approved: Identity;
}

const APPROVED: Identity = { name: "Fixture Human", email: "human@example.com" };
const LEAK: Identity = { name: "t", email: "t@example.test" };

function git(cwd: string, args: string[], identity: Identity = APPROVED): string {
  const result = spawnSync(
    "git",
    ["-c", `user.name=${identity.name}`, "-c", `user.email=${identity.email}`, "-c", "commit.gpgsign=false", ...args],
    { cwd, encoding: "utf8" },
  );
  assert.equal(result.status, 0, `git ${args.join(" ")} failed: ${result.stderr}`);
  return result.stdout;
}

function writeProfile(root: string, gitIdentity: GitIdentityProfile): void {
  fs.mkdirSync(path.join(root, ".pi"), { recursive: true });
  fs.writeFileSync(path.join(root, ".pi", "agentic-workflow.json"), JSON.stringify({ gitIdentity }, null, 2) + "\n");
}

/** A repository with one seed commit the range starts from. */
function fixture(t: TestContext, { gitIdentity, approved = APPROVED }: { gitIdentity?: GitIdentityProfile; approved?: Identity } = {}): Repo {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "push-identity-"));
  const globalDir = fs.mkdtempSync(path.join(os.tmpdir(), "push-identity-global-"));
  t.after(() => {
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(globalDir, { recursive: true, force: true });
  });
  git(root, ["init", "-q"]);
  fs.writeFileSync(path.join(root, "seed.txt"), "seed\n");
  git(root, ["add", "-A"]);
  git(root, ["commit", "-qm", "seed"]);
  const base = git(root, ["rev-parse", "HEAD"]).trim();
  if (gitIdentity !== undefined) writeProfile(root, gitIdentity);
  return { root, base, globalDir, approved };
}

function commitAs(repo: Repo, identity: Identity, message: string): string {
  fs.writeFileSync(path.join(repo.root, `${message}.txt`), `${message}\n`);
  git(repo.root, ["add", "-A"]);
  git(repo.root, ["commit", "-qm", message], identity);
  return git(repo.root, ["rev-parse", "HEAD"]).trim();
}

function run(repo: Repo, extra: string[] = []) {
  return spawnSync(
    process.execPath,
    [SCRIPT, "--root", repo.root, "--base", repo.base, ...extra],
    { encoding: "utf8", env: { ...process.env, PI_CODING_AGENT_DIR: repo.globalDir } },
  );
}

/** The fixture stand-in for a fetched remote: a published ref at one commit. */
function publish(repo: Repo, sha: string, ref: string = "refs/remotes/origin/main"): void {
  git(repo.root, ["update-ref", ref, sha]);
}

const PROFILE: GitIdentityProfile = { enforce: "commit-and-push", approved: { name: APPROVED.name, email: APPROVED.email } };

test("a clean range passes and names the commit count", (t) => {
  const repo = fixture(t, { gitIdentity: PROFILE });
  commitAs(repo, APPROVED, "clean");
  const result = run(repo);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /PUSH IDENTITY — ok: 1 commit\(s\) verified/);
});

test("a misattributed author fails and names the commit and the repair commands", (t) => {
  const repo = fixture(t, { gitIdentity: PROFILE });
  const sha = commitAs(repo, LEAK, "leaked");
  const result = run(repo);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /PUSH IDENTITY — failed: 1 of 1 commit\(s\) outside the approved profile/);
  assert.ok(result.stdout.includes(sha), "the failing commit is named");
  assert.match(result.stdout, /author t <t@example\.test>/);
  assert.match(result.stdout, /git config --show-origin --get-all user\.name/);
  assert.match(result.stdout, /git config --unset user\.name/);
  assert.match(result.stdout, /git var GIT_AUTHOR_IDENT/);
});

test("a misattributed committer fails even when the author matches", (t) => {
  const repo = fixture(t, { gitIdentity: PROFILE });
  fs.writeFileSync(path.join(repo.root, "mixed.txt"), "mixed\n");
  git(repo.root, ["add", "-A"]);
  git(repo.root, ["-c", `user.name=${LEAK.name}`, "-c", `user.email=${LEAK.email}`, "commit", "-qm", "mixed"]);
  const result = run(repo);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /committer t <t@example\.test>/);
});

test("no profile, or an enforce value that excludes push, is skipped and passes", (t) => {
  const none = fixture(t, {});
  commitAs(none, LEAK, "leaked");
  const skip = run(none);
  assert.equal(skip.status, 0, skip.stdout + skip.stderr);
  assert.match(skip.stdout, /PUSH IDENTITY — skipped: no approved identity profile/);

  for (const enforce of ["off", "commit"] as string[]) {
    const repo = fixture(t, { gitIdentity: { enforce, approved: { name: APPROVED.name, email: APPROVED.email } } });
    commitAs(repo, LEAK, "leaked");
    const result = run(repo);
    assert.equal(result.status, 0, `${enforce}: ${result.stdout}${result.stderr}`);
    assert.match(result.stdout, new RegExp(`PUSH IDENTITY — skipped: gitIdentity\\.enforce is "${enforce}"`));
  }
});

test("the project profile wins over the global one", (t) => {
  const repo = fixture(t, {});
  fs.mkdirSync(path.join(repo.globalDir), { recursive: true });
  fs.writeFileSync(
    path.join(repo.globalDir, "agentic-workflow.json"),
    JSON.stringify({ gitIdentity: { enforce: "push", approved: { name: APPROVED.name, email: APPROVED.email } } }) + "\n",
  );
  writeProfile(repo.root, { enforce: "push", approved: { name: "Someone Else", email: "else@example.com" } });
  commitAs(repo, APPROVED, "clean-under-global-only");
  const result = run(repo);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /failed: 1 of 1/);
});

test("the check is read-only: the repository and its config keep their bytes", (t) => {
  const repo = fixture(t, { gitIdentity: PROFILE });
  commitAs(repo, LEAK, "leaked");
  const before = spawnSync("git", ["config", "--local", "--list"], { cwd: repo.root, encoding: "utf8" }).stdout;
  const profilePath = path.join(repo.root, ".pi", "agentic-workflow.json");
  const profileBefore = fs.readFileSync(profilePath, "utf8");
  assert.equal(run(repo).status, 1);
  assert.equal(run(repo).status, 1);
  const after = spawnSync("git", ["config", "--local", "--list"], { cwd: repo.root, encoding: "utf8" }).stdout;
  assert.equal(after, before, "no configuration was written");
  assert.equal(fs.readFileSync(profilePath, "utf8"), profileBefore, "the profile was not repaired");
});

test("a JSONC profile (full-line comments, block comments, trailing comma) is read", (t) => {
  const repo = fixture(t, {});
  fs.mkdirSync(path.join(repo.root, ".pi"), { recursive: true });
  fs.writeFileSync(
    path.join(repo.root, ".pi", "agentic-workflow.json"),
    [
      "{",
      "  // the approved identity, per project",
      '  "gitIdentity": {',
      '    "enforce": "push",',
      "    /* the corporate case: name, email, cert */",
      '    "approved": { "name": "Fixture Human", "email": "human@example.com" },',
      "  },",
      "}",
      "",
    ].join("\n"),
  );
  commitAs(repo, APPROVED, "clean");
  const result = run(repo);
  assert.equal(result.status, 0, result.stdout + result.stderr);
});

test("usage errors exit 2", (t) => {
  const repo = fixture(t, { gitIdentity: PROFILE });
  assert.equal(spawnSync(process.execPath, [SCRIPT, "--nope"], { encoding: "utf8" }).status, 2);
  // no --base and no upstream to fall back on
  const bare = spawnSync(process.execPath, [SCRIPT, "--root", repo.root], {
    encoding: "utf8",
    env: { ...process.env, PI_CODING_AGENT_DIR: repo.globalDir },
  });
  assert.equal(bare.status, 2, bare.stdout + bare.stderr);
});

// ---------------------------------------------------------------------------
// Issue #539 — judge only never-published commits
// ---------------------------------------------------------------------------

test("PASS: a commit already published on origin/main is not judged (S3)", (t) => {
  const repo = fixture(t, { gitIdentity: PROFILE });
  const published = commitAs(repo, LEAK, "published-leak");
  publish(repo, published);
  commitAs(repo, APPROVED, "own");
  const result = run(repo);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /PUSH IDENTITY — ok: 1 commit\(s\) verified/);
  assert.ok(!result.stdout.includes(published), "the published commit is not named as an offender");
});

test("PASS: a push that merges origin/main skips its published commits and judges its own (S3)", (t) => {
  // The incident's exact range shape: base = the pushed branch's own remote tip,
  // and the range carries origin/main's already-published commits because the
  // branch merged them.
  const repo = fixture(t, { gitIdentity: PROFILE });
  const published = commitAs(repo, LEAK, "published-leak");
  publish(repo, published);
  publish(repo, repo.base, "refs/remotes/origin/fix-539");
  git(repo.root, ["checkout", "-q", "-b", "work", repo.base]);
  commitAs(repo, APPROVED, "own-1");
  git(repo.root, ["merge", "--no-ff", "-q", "-m", "merge main", published]);
  commitAs(repo, APPROVED, "own-2");
  const result = run(repo);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /PUSH IDENTITY — ok: 3 commit\(s\) verified/);
});

test("FAIL: a new misattributed commit is still refused beside a published ref (S4)", (t) => {
  const repo = fixture(t, { gitIdentity: PROFILE });
  const published = commitAs(repo, LEAK, "published-leak");
  publish(repo, published);
  const fresh = commitAs(repo, LEAK, "fresh-leak");
  const result = run(repo);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /PUSH IDENTITY — failed: 1 of 1 commit\(s\) outside the approved profile/);
  assert.ok(result.stdout.includes(fresh), "the new commit is the one named");
  assert.ok(!result.stdout.includes(published), "the published commit is not re-judged");
});

test("PASS: a published approved commit is skipped and the new one is verified (S4)", (t) => {
  const repo = fixture(t, { gitIdentity: PROFILE });
  publish(repo, commitAs(repo, APPROVED, "published-approved"));
  commitAs(repo, APPROVED, "own");
  const result = run(repo);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /PUSH IDENTITY — ok: 1 commit\(s\) verified/);
});

// ---------------------------------------------------------------------------
// Issue #546 — the push range is judged against the remote it is pushed to
// ---------------------------------------------------------------------------

/** The scope values, with the same two declared facts every case shares. */
const SCOPE = (enforce: string): GitIdentityProfile => ({ enforce, approved: { name: APPROVED.name, email: APPROVED.email } });

/**
 * The multi-remote layout the issue's scenario table names: a fork the
 * contributor may push to (`origin`) and the upstream the project publishes
 * from (`upstream`), with the current branch tracking the upstream one.
 * Remote URLs are throwaway paths — nothing is contacted, no network call runs.
 */
function withRemotes(repo: Repo): { branch: string; upstream: string; fork: string } {
  const branch = git(repo.root, ["branch", "--show-current"]).trim();
  for (const name of ["origin", "upstream"]) {
    git(repo.root, ["remote", "add", name, path.join(repo.root, ".git", `${name}.git`)]);
  }
  git(repo.root, ["update-ref", `refs/remotes/upstream/${branch}`, repo.base]);
  git(repo.root, ["config", `branch.${branch}.remote`, "upstream"]);
  git(repo.root, ["config", `branch.${branch}.merge`, `refs/heads/${branch}`]);
  return { branch, upstream: "upstream", fork: "origin" };
}

test("PASS: enforce=push-upstream skips a push to a remote that is not the tracked upstream (S2)", (t) => {
  const repo = fixture(t, { gitIdentity: SCOPE("push-upstream") });
  const remotes = withRemotes(repo);
  commitAs(repo, LEAK, "leaked-on-fork");
  const result = run(repo, ["--remote", remotes.fork]);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /PUSH IDENTITY — skipped: /);
  assert.ok(result.stdout.includes(`"${remotes.fork}"`), "the skipped remote is named");
  assert.ok(result.stdout.includes(`"${remotes.upstream}"`), "the tracked upstream is named");
});

test("FAIL: the same range pushed to the tracked upstream remote is refused (S2)", (t) => {
  const repo = fixture(t, { gitIdentity: SCOPE("push-upstream") });
  const remotes = withRemotes(repo);
  const sha = commitAs(repo, LEAK, "leaked");
  const result = run(repo, ["--remote", remotes.upstream]);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /PUSH IDENTITY — failed: 1 of 1 commit\(s\) outside the approved profile/);
  assert.ok(result.stdout.includes(sha), "the offender is named");
});

test("FAIL: enforce=push judges a push to any remote (S2)", (t) => {
  const repo = fixture(t, { gitIdentity: SCOPE("push") });
  const remotes = withRemotes(repo);
  commitAs(repo, LEAK, "leaked-on-fork");
  const result = run(repo, ["--remote", remotes.fork]);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /PUSH IDENTITY — failed: 1 of 1/);
});

test("FAIL: enforce=push-upstream with no --remote keeps the check (D9)", (t) => {
  const repo = fixture(t, { gitIdentity: SCOPE("push-upstream") });
  withRemotes(repo);
  commitAs(repo, LEAK, "leaked");
  const result = run(repo);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /PUSH IDENTITY — failed: 1 of 1/, "an unnamed remote can never be proven to be the upstream one");
});

test("PASS: commit-and-push-upstream skips the fork remote (S2)", (t) => {
  const repo = fixture(t, { gitIdentity: SCOPE("commit-and-push-upstream") });
  const remotes = withRemotes(repo);
  commitAs(repo, LEAK, "leaked-on-fork");
  const result = run(repo, ["--remote", remotes.fork]);
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /PUSH IDENTITY — skipped: /);
});

test("FAIL: commit-and-push-upstream judges the tracked upstream remote (S2)", (t) => {
  const repo = fixture(t, { gitIdentity: SCOPE("commit-and-push-upstream") });
  const remotes = withRemotes(repo);
  commitAs(repo, LEAK, "leaked");
  const result = run(repo, ["--remote", remotes.upstream]);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stdout, /PUSH IDENTITY — failed: 1 of 1/);
});

test("the tracked upstream falls back to the current branch's remote when no remote-tracking ref exists (S2)", (t) => {
  // A brand-new branch pushing for the first time: `@{upstream}` cannot resolve
  // yet, but `branch.<name>.remote` already names the remote git will set.
  const repo = fixture(t, { gitIdentity: SCOPE("push-upstream") });
  const branch = git(repo.root, ["branch", "--show-current"]).trim();
  git(repo.root, ["remote", "add", "origin", path.join(repo.root, ".git", "origin.git")]);
  git(repo.root, ["remote", "add", "upstream", path.join(repo.root, ".git", "upstream.git")]);
  git(repo.root, ["config", `branch.${branch}.remote`, "upstream"]);
  git(repo.root, ["config", `branch.${branch}.merge`, `refs/heads/${branch}`]);
  commitAs(repo, LEAK, "leaked");
  const skipped = run(repo, ["--remote", "origin"]);
  assert.equal(skipped.status, 0, skipped.stdout + skipped.stderr);
  const judged = run(repo, ["--remote", "upstream"]);
  assert.equal(judged.status, 1, judged.stdout + judged.stderr);
});

test("--remote naming a remote git does not know is a usage error (S3)", (t) => {
  const repo = fixture(t, { gitIdentity: SCOPE("push-upstream") });
  withRemotes(repo);
  commitAs(repo, APPROVED, "clean");
  const result = run(repo, ["--remote", "nowhere"]);
  assert.equal(result.status, 2, result.stdout + result.stderr);
  assert.match(result.stderr, /nowhere/);
});

/* ── issue #763 S2/AC1: the hatch cannot skip attribution ───────────────── */

// The `pre-push` hook is a generated bash body (`hookBody()` in `local-gate.ts`).
// Two facts are asserted, in the order the contract states them: the identity
// check runs *before* the hatch exit — so `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1`
// can never stand it down — and a failing check refuses the push. The body is
// read as the script a clone installs, never a transcription of it.
import { hookBody as emittedHookBody } from "../scripts/local-gate.ts";
import type { TestContext } from "node:test";

const harness = (marker: string): number => emittedHookBody().indexOf(marker);

test("HATCH-1 — the emitted hook runs the identity check before the hatch exit", () => {
  const body = emittedHookBody();
  const check = harness("push-identity-check.ts");
  const hatch = harness('"${AGENTIC_WORKFLOW_SKIP_LOCAL_GATE:-}" = "1"');
  assert.notEqual(check, -1, "the hook runs the push-range identity check");
  assert.notEqual(hatch, -1, "the hatch still exists: an environment-broken suite must not trap a push");
  assert.ok(check < hatch, "the identity check precedes the hatch, so the hatch cannot skip it");
});

test("HATCH-2 — a failing identity check refuses the push and says why", () => {
  const body = emittedHookBody();
  // The refusal is wired to the check's own exit status, and the exit is non-zero.
  assert.match(body, /if ! identity_check; then[\s\S]*?exit 1\n/);
  assert.match(body, /every author and committer of the unpublished commits must be the approved identity/);
  assert.match(body, /bun "\$root\/scripts\/push-identity-check\.ts"/, "the hook runs the checker under bun");
  assert.match(body, /node "\$root\/scripts\/push-identity-check\.ts"/, "and under node, the documented fallback");
  assert.match(body, /return \$\?/, "the helper forwards the checker's own exit status");
});

test("HATCH-3 — the hatch keeps its stated purpose: a clean range still publishes", (t) => {
  // The hatch's reason for existing is unchanged: an environment-broken suite must
  // not trap a push whose commits are correctly attributed. The identity check
  // passes such a range, which is what lets the hatch stand the rest down.
  const repo = fixture(t, { gitIdentity: PROFILE });
  const clean = commitAs(repo, APPROVED, "clean-under-hatch");
  const result = run(repo, ["--head", clean]);
  assert.equal(result.status, 0, `a clean range passes the identity check, so the hatch may stand down the rest: ${result.stdout}${result.stderr}`);
  assert.match(result.stdout, /PUSH IDENTITY — ok: 1 commit\(s\) verified/);

  const leaked = fixture(t, { gitIdentity: PROFILE });
  const bad = commitAs(leaked, LEAK, "leaked-under-hatch");
  const refused = run(leaked, ["--head", bad]);
  assert.equal(refused.status, 1, "the same check refuses a misattributed range");
  assert.match(refused.stdout, /PUSH IDENTITY — failed: 1 of 1 commit\(s\) outside the approved profile/);
});

test("HATCH-4 — the installed hook executes the identity check before the hatch (AC1, run not read)", (t) => {
  // AC1's own words: under AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1 a range pushes only
  // if the identity check itself passes. HATCH-1/HATCH-2 pin the emitted order and
  // the refusal wiring as text, HATCH-3 the checker's verdicts; this case runs the
  // installed hook the way git runs it — a stand-in checker answers 1 (a
  // misattributed range) and 0 (a clean one), so the composed bash is what is
  // judged: the check runs before the hatch either way, and its exit status alone
  // decides the push (external-verify #763 B4).
  const repo = fixture(t);
  const hook = path.join(repo.root, ".git", "hooks", "pre-push");
  fs.writeFileSync(hook, emittedHookBody());
  const checker = path.join(repo.root, "scripts", "push-identity-check.ts");
  const runHook = (checkExit: number) => {
    fs.mkdirSync(path.dirname(checker), { recursive: true });
    fs.writeFileSync(
      checker,
      `process.stderr.write("identity check ran (stub exit ${checkExit})\\n");\nprocess.exit(${checkExit});\n`,
    );
    // One publishable ref with a proven remote tip, so the hook has a range to judge.
    const refLine = `refs/heads/main ${repo.base} refs/heads/main ${repo.base}\n`;
    return spawnSync("bash", [hook, "origin", "git@example.test:fixture/repo.git"], {
      cwd: repo.root,
      input: refLine,
      encoding: "utf8",
      env: { ...process.env, AGENTIC_WORKFLOW_SKIP_LOCAL_GATE: "1" },
    });
  };

  const refused = runHook(1);
  const refusedOutput = `${refused.stdout}${refused.stderr}`;
  assert.equal(refused.status, 1, `a failing identity check refuses the push under the hatch: ${refusedOutput}`);
  assert.match(refusedOutput, /identity check ran \(stub exit 1\)/, "the check really ran, before the hatch");
  assert.match(refusedOutput, /the push-range identity check refused this push/);
  assert.doesNotMatch(refusedOutput, /SKIPPED by AGENTIC_WORKFLOW_SKIP_LOCAL_GATE/, "the hatch never answered this push");

  const allowed = runHook(0);
  const allowedOutput = `${allowed.stdout}${allowed.stderr}`;
  assert.equal(allowed.status, 0, `a passing identity check lets the hatch stand the rest down: ${allowedOutput}`);
  assert.match(allowedOutput, /identity check ran \(stub exit 0\)/, "the check runs even when the hatch is set");
  assert.match(allowedOutput, /SKIPPED by AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1 \(the push-range identity check already ran\)/);
});
