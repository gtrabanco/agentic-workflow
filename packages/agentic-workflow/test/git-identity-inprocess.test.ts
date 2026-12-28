#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/guard/git-identity.ts obligations=contract,failure-path,boundary

/**
 * git-identity-inprocess.test.ts — the in-process seam of the git-identity
 * guard (issue #1040 coverage campaign, D20).
 *
 * `git-identity.hook.test.ts` drives the guard by spawning the bin as a child
 * process — a child is not instrumented — and the hook shim runs in its own
 * process, so the guard's own `main()` / `evaluateCommitIdentity()` bodies
 * (the profile resolution, every refusal code, the signing policy branches and
 * the driver's argv grammar) stay unmeasured. This suite calls the exported
 * surface directly in-process, with `env` injected and real `git` in throwaway
 * repositories:
 *
 *   - baseConfigPath / globalAgentDir / normalizeGitIdentity / guardDisposition /
 *     deniesAllWrites / resolveIdentityProfile / describeApproved /
 *     identityMatches / commitViolations / describeViolation / parseIdent;
 *   - evaluateCommitIdentity: the inert cases (no profile, enforce off, commit
 *     scope off), the unparseable profile, the invalid enforce, the missing
 *     approved identity, the author/committer mismatch, the signing policies
 *     (off+unsigned, off+signed, required+unsigned, allowed+unsigned), the
 *     gpg/ssh key checks reachable without a real key, the format mismatch,
 *     the unapproved key and the keying of every refusal code;
 *   - main(): --help, --root missing value, unknown argument, the default
 *     top-level root, the pass and the refusal rendering.
 */

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

import {
  baseConfigPath,
  globalAgentDir,
  normalizeGitIdentity,
  guardDisposition,
  deniesAllWrites,
  resolveIdentityProfile,
  describeApproved,
  identityMatches,
  commitViolations,
  describeViolation,
  parseIdent,
  evaluateCommitIdentity,
  main,
  ENFORCE_VALUES,
  COMMIT_ENFORCING,
  PUSH_ENFORCING,
  SIGNING_POLICIES,
  DEFAULT_AGENT_MODE,
  REPAIR_LINES,
} from "../src/guard/git-identity.ts";

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "git-identity-inprocess-"));
test.after(() => fs.rmSync(scratch, { recursive: true, force: true }));

const GIT_CONFIG = ["-c", "user.name=test", "-c", "user.email=test@example.test", "-c", "commit.gpgsign=false"];

function gitRepo(): { root: string; home: string } {
  const root = fs.mkdtempSync(path.join(scratch, "repo-"));
  const home = fs.mkdtempSync(path.join(scratch, "home-"));
  fs.mkdirSync(path.join(root, ".pi"), { recursive: true });
  spawnGit(root, "init", "-q", "-b", "main");
  fs.writeFileSync(path.join(root, "seed.txt"), "seed\n");
  spawnGit(root, "add", "-A");
  spawnGit(root, "commit", "-qm", "seed");
  return { root, home };
}

function spawnGit(cwd: string, ...args: string[]): void {
  execFileSync("git", [...GIT_CONFIG, ...args], { cwd, encoding: "utf8", env: { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null" } });
}

function writeProfile(root: string, section: unknown, fileName = "agentic-workflow.json"): void {
  fs.mkdirSync(path.join(root, ".pi"), { recursive: true });
  fs.writeFileSync(path.join(root, ".pi", fileName), `${JSON.stringify({ gitIdentity: section }, null, 2)}\n`);
}

const envOf = (home: string): NodeJS.ProcessEnv => ({ ...process.env, HOME: home, PI_CODING_AGENT_DIR: path.join(home, ".pi", "agent"), GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null" });

// ---------------------------------------------------------------------------
// the pure readers
// ---------------------------------------------------------------------------

test("baseConfigPath: the first existing candidate wins, else the create name", () => {
  const dir = fs.mkdtempSync(path.join(scratch, "cfg-"));
  const created = baseConfigPath(dir);
  assert.ok(created.endsWith(".json") || created.endsWith(".jsonc") || created.endsWith(".json5"), "the create name is a config name");
  fs.writeFileSync(path.join(dir, "agentic-workflow.jsonc"), "{}");
  const found = baseConfigPath(dir);
  assert.equal(path.basename(found), "agentic-workflow.jsonc");
});

test("globalAgentDir: the env override wins, else HOME/.pi/agent, else homedir", () => {
  assert.equal(globalAgentDir({ PI_CODING_AGENT_DIR: "/custom" }), "/custom");
  assert.equal(globalAgentDir({ HOME: "/home/x" }), "/home/x/.pi/agent");
  assert.ok(globalAgentDir({}).endsWith(path.join(".pi", "agent")));
});

test("normalizeGitIdentity: an absent section takes the shipped defaults", () => {
  const config = normalizeGitIdentity(undefined);
  assert.equal(config.enforce, "off");
  assert.deepEqual(config.approved, {});
  assert.equal(config.agentGuard.mode, "ask");
  assert.deepEqual(config.agentGuard.allow, []);
});

test("normalizeGitIdentity: a valid enforce and the guard value are read, an invalid one falls to off", () => {
  const config = normalizeGitIdentity({ enforce: "commit-and-push", approved: { name: "A", email: "a@x" }, agentGuard: { allow: ["one", 2] } }, { gitIdentity: { mode: "deny" } });
  assert.equal(config.enforce, "commit-and-push");
  assert.equal(config.agentGuard.mode, "deny");
  assert.deepEqual(config.agentGuard.allow, ["one"]);
  assert.equal(normalizeGitIdentity({ enforce: "bogus" }).enforce, "off");
});

test("guardDisposition: the guard section answers each named carrier", () => {
  const guard = { gitIdentity: { mode: "deny" }, toolChoice: { mode: "allow" }, receipt: { mode: "ask" } };
  assert.equal(guardDisposition(guard, "gitIdentity"), "deny");
  assert.equal(guardDisposition(guard, "toolChoice"), "allow");
  assert.equal(guardDisposition(guard, "receipt"), "ask");
});

test("deniesAllWrites: only the deny mode refuses every write", () => {
  assert.equal(deniesAllWrites("deny"), true);
  assert.equal(deniesAllWrites("ask"), false);
  assert.equal(deniesAllWrites("allow"), false);
});

test("resolveIdentityProfile: no config file anywhere reads as not present", () => {
  const { root, home } = gitRepo();
  const profile = resolveIdentityProfile({ root, env: envOf(home) });
  assert.equal(profile.present, false);
  assert.equal(profile.enforce, "off");
  assert.equal(profile.named, false);
  assert.equal(profile.sources.profile, "none");
});

test("resolveIdentityProfile: the project section wins per field over the global one", () => {
  const { root, home } = gitRepo();
  fs.mkdirSync(path.join(home, ".pi", "agent"), { recursive: true });
  fs.writeFileSync(path.join(home, ".pi", "agent", "agentic-workflow.json"), JSON.stringify({ gitIdentity: { enforce: "push", approved: { name: "Global", email: "g@x" } } }));
  writeProfile(root, { approved: { email: "p@x" } });
  const profile = resolveIdentityProfile({ root, env: envOf(home) });
  assert.equal(profile.present, true);
  assert.equal(profile.enforce, "push", "the enforce field falls to the global section");
  assert.deepEqual(profile.approved, { name: "Global", email: "p@x" });
  assert.equal(profile.named, true);
  assert.equal(profile.sources.profile, "project");
  assert.equal(profile.sources.global, path.join(home, ".pi", "agent", "agentic-workflow.json"));
  assert.equal(profile.enforceDeclared, true);
});

test("resolveIdentityProfile: an unparseable config file is a config-unparseable failure", () => {
  const { root, home } = gitRepo();
  fs.writeFileSync(path.join(root, ".pi", "agentic-workflow.json"), "{ not json");
  assert.throws(() => resolveIdentityProfile({ root, env: envOf(home) }), /expected ':' after the property name/u);
});

test("describeApproved: undeclared facts read as the wildcards", () => {
  assert.equal(describeApproved({}), "<any name> <any email>");
  assert.equal(describeApproved({ name: "A", email: "a@x" }), "A <a@x>");
  assert.equal(describeApproved({ name: "A" }), "A <any email>");
});

test("identityMatches: only the declared facts are judged, case-insensitively", () => {
  assert.equal(identityMatches({ name: "A", email: "a@x" }, { name: "a", email: "A@X" }), true);
  assert.equal(identityMatches({ name: "B", email: "a@x" }, { name: "a" }), false);
  assert.equal(identityMatches(undefined, {}), true);
  assert.equal(identityMatches(undefined, { name: "a" }), false);
});

test("commitViolations: each role outside the approved profile is a violation", () => {
  const violations = commitViolations(
    { author: { name: "Wrong", email: "w@x" }, committer: { name: "A", email: "a@x" } },
    { name: "A", email: "a@x" },
  );
  assert.equal(violations.length, 1);
  assert.equal(violations[0].role, "author");
  assert.match(describeViolation(violations[0]), /^  author: Wrong <w@x>$/u);
});

test("parseIdent: the ident line splits into name and email, a malformed line is empty", () => {
  assert.deepEqual(parseIdent("Name <e@x> 1700000000 +0000"), { name: "Name", email: "e@x" });
  assert.deepEqual(parseIdent("no angle brackets"), { name: "", email: "" });
  assert.deepEqual(parseIdent(""), { name: "", email: "" });
});

test("the published vocabularies are the closed sets this module keys on", () => {
  assert.ok(ENFORCE_VALUES.includes("off"));
  assert.ok(COMMIT_ENFORCING.includes("commit"));
  assert.ok(PUSH_ENFORCING.includes("push"));
  assert.deepEqual([...SIGNING_POLICIES], ["required", "allowed", "off"]);
  assert.equal(DEFAULT_AGENT_MODE, "ask");
  assert.ok(REPAIR_LINES.length > 0);
});

// ---------------------------------------------------------------------------
// evaluateCommitIdentity — the commit half's decision tree
// ---------------------------------------------------------------------------

test("evaluateCommitIdentity: no profile anywhere is inert", () => {
  const { root, home } = gitRepo();
  assert.deepEqual(evaluateCommitIdentity({ root, env: envOf(home) }), { ok: true });
});

test("evaluateCommitIdentity: an enforce value outside the vocabulary is invalid-enforce", () => {
  const { root, home } = gitRepo();
  spawnGit(root, "config", "user.name", "test");
  spawnGit(root, "config", "user.email", "test@example.test");
  writeProfile(root, { enforce: "sometimes" });
  const verdict = evaluateCommitIdentity({ root, env: envOf(home) });
  assert.equal(verdict.ok, false);
  assert.equal(verdict.code, "invalid-enforce");
  assert.match(verdict.lines?.[0] ?? "", /gitIdentity\.enforce is "sometimes"/u);
});

test("evaluateCommitIdentity: commit scope off is inert even with a profile", () => {
  const { root, home } = gitRepo();
  writeProfile(root, { enforce: "push", approved: { name: "A", email: "a@x" } });
  assert.deepEqual(evaluateCommitIdentity({ root, env: envOf(home) }), { ok: true });
});

test("evaluateCommitIdentity: a commit-enforcing profile with no approved identity refuses", () => {
  const { root, home } = gitRepo();
  spawnGit(root, "config", "user.name", "test");
  spawnGit(root, "config", "user.email", "test@example.test");
  writeProfile(root, { enforce: "commit" });
  const verdict = evaluateCommitIdentity({ root, env: envOf(home) });
  assert.equal(verdict.code, "no-approved-identity");
  assert.match(verdict.lines?.[0] ?? "", /declares no name or email/u);
});

test("evaluateCommitIdentity: an author outside the approved profile is identity-author", () => {
  const { root, home } = gitRepo();
  spawnGit(root, "config", "user.name", "test");
  spawnGit(root, "config", "user.email", "test@example.test");
  writeProfile(root, { enforce: "commit", approved: { name: "Approved", email: "approved@example.com" } });
  const verdict = evaluateCommitIdentity({ root, env: envOf(home) });
  assert.equal(verdict.ok, false);
  assert.ok(verdict.code === "identity-author" || verdict.code === "identity-committer", `unexpected code ${verdict.code}`);
  assert.match(verdict.lines?.join("\n") ?? "", /approved: Approved <approved@example\.com>/u);
});

test("evaluateCommitIdentity: the approved identity wins and the signing policy 'off' is inert unsigned", () => {
  const { root, home } = gitRepo();
  writeProfile(root, { enforce: "commit", approved: { name: "test", email: "test@example.test", signing: "off" } });
  // The fixture repo's git config carries user.name/email `test`, so the resolved ident matches.
  const env = { ...envOf(home), GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_SYSTEM: "/dev/null" };
  // git var reads the repo config: set it through the repo's own config.
  spawnGit(root, "config", "user.name", "test");
  spawnGit(root, "config", "user.email", "test@example.test");
  const verdict = evaluateCommitIdentity({ root, env });
  assert.deepEqual(verdict, { ok: true });
});

test("evaluateCommitIdentity: signing off but commit.gpgsign true is signing-off-but-signed", () => {
  const { root, home } = gitRepo();
  spawnGit(root, "config", "user.name", "test");
  spawnGit(root, "config", "user.email", "test@example.test");
  spawnGit(root, "config", "commit.gpgsign", "true");
  writeProfile(root, { enforce: "commit", approved: { name: "test", email: "test@example.test", signing: "off" } });
  const verdict = evaluateCommitIdentity({ root, env: envOf(home) });
  assert.equal(verdict.code, "signing-off-but-signed");
});

test("evaluateCommitIdentity: signing required but unsigned is signing-required-but-unsigned", () => {
  const { root, home } = gitRepo();
  spawnGit(root, "config", "user.name", "test");
  spawnGit(root, "config", "user.email", "test@example.test");
  spawnGit(root, "config", "commit.gpgsign", "false");
  writeProfile(root, { enforce: "commit", approved: { name: "test", email: "test@example.test", signing: "required" } });
  const verdict = evaluateCommitIdentity({ root, env: envOf(home) });
  assert.equal(verdict.code, "signing-required-but-unsigned");
});

test("evaluateCommitIdentity: an invalid signing policy is invalid-signing", () => {
  const { root, home } = gitRepo();
  spawnGit(root, "config", "user.name", "test");
  spawnGit(root, "config", "user.email", "test@example.test");
  spawnGit(root, "config", "commit.gpgsign", "false");
  writeProfile(root, { enforce: "commit", approved: { name: "test", email: "test@example.test", signing: "sometimes" } });
  const verdict = evaluateCommitIdentity({ root, env: envOf(home) });
  assert.equal(verdict.code, "invalid-signing");
});

test("evaluateCommitIdentity: signing allowed and unsigned is inert", () => {
  const { root, home } = gitRepo();
  spawnGit(root, "config", "user.name", "test");
  spawnGit(root, "config", "user.email", "test@example.test");
  spawnGit(root, "config", "commit.gpgsign", "false");
  writeProfile(root, { enforce: "commit", approved: { name: "test", email: "test@example.test", signing: "allowed" } });
  assert.deepEqual(evaluateCommitIdentity({ root, env: envOf(home) }), { ok: true });
});

test("evaluateCommitIdentity: a signed commit with an unapproved format is signing-format", () => {
  const { root, home } = gitRepo();
  spawnGit(root, "config", "user.name", "test");
  spawnGit(root, "config", "user.email", "test@example.test");
  spawnGit(root, "config", "commit.gpgsign", "true");
  spawnGit(root, "config", "gpg.format", "ssh");
  spawnGit(root, "config", "user.signingKey", "/nonexistent/key");
  writeProfile(root, { enforce: "commit", approved: { name: "test", email: "test@example.test", format: "openpgp" } });
  const verdict = evaluateCommitIdentity({ root, env: envOf(home) });
  assert.equal(verdict.code, "signing-format");
});

test("evaluateCommitIdentity: an ssh key path that does not exist is signing-ssh-key-missing", () => {
  const { root, home } = gitRepo();
  spawnGit(root, "config", "user.name", "test");
  spawnGit(root, "config", "user.email", "test@example.test");
  spawnGit(root, "config", "commit.gpgsign", "true");
  spawnGit(root, "config", "gpg.format", "ssh");
  spawnGit(root, "config", "user.signingKey", path.join(scratch, `missing-${Date.now()}.pub`));
  writeProfile(root, { enforce: "commit", approved: { name: "test", email: "test@example.test" } });
  const verdict = evaluateCommitIdentity({ root, env: envOf(home) });
  assert.equal(verdict.code, "signing-ssh-key-missing");
});

test("evaluateCommitIdentity: an ssh key that exists but an approved full name is signing-fullname-unverifiable", () => {
  const { root, home } = gitRepo();
  const key = path.join(scratch, `ssh-key-${Date.now()}.pub`);
  fs.writeFileSync(key, "ssh-ed25519 AAAA fixture\n");
  spawnGit(root, "config", "user.name", "test");
  spawnGit(root, "config", "user.email", "test@example.test");
  spawnGit(root, "config", "commit.gpgsign", "true");
  spawnGit(root, "config", "gpg.format", "ssh");
  spawnGit(root, "config", "user.signingKey", key);
  writeProfile(root, { enforce: "commit", approved: { name: "test", email: "test@example.test", fullName: "Test Human" } });
  const verdict = evaluateCommitIdentity({ root, env: envOf(home) });
  assert.equal(verdict.code, "signing-fullname-unverifiable");
});

test("evaluateCommitIdentity: a signing key outside the approved key list is signing-key-not-approved", () => {
  const { root, home } = gitRepo();
  const key = path.join(scratch, `ssh-key2-${Date.now()}.pub`);
  fs.writeFileSync(key, "ssh-ed25519 AAAA fixture\n");
  spawnGit(root, "config", "user.name", "test");
  spawnGit(root, "config", "user.email", "test@example.test");
  spawnGit(root, "config", "commit.gpgsign", "true");
  spawnGit(root, "config", "gpg.format", "ssh");
  spawnGit(root, "config", "user.signingKey", key);
  writeProfile(root, { enforce: "commit", approved: { name: "test", email: "test@example.test", signingKey: "ZZZZ" } });
  const verdict = evaluateCommitIdentity({ root, env: envOf(home) });
  assert.equal(verdict.code, "signing-key-not-approved");
});

// ---------------------------------------------------------------------------
// main() — the driver face
// ---------------------------------------------------------------------------

function driverEnv(home: string): NodeJS.ProcessEnv {
  return envOf(home);
}

function captureMain(argv: readonly string[], env: NodeJS.ProcessEnv): { code: number; stdout: string; stderr: string } {
  const out: string[] = [];
  const err: string[] = [];
  const code = main(argv, { env, stdout: (t) => { out.push(t); }, stderr: (t) => { err.push(t); } });
  return { code, stdout: out.join(""), stderr: err.join("") };
}

test("main: --help prints the usage block and exits 0", () => {
  const { home } = gitRepo();
  const result = captureMain(["--help"], driverEnv(home));
  assert.equal(result.code, 0);
  assert.match(result.stdout, /^usage: agentic-workflow git-identity-check/u);
});

test("main: --root without a value refuses with exit 2", () => {
  const { home } = gitRepo();
  const result = captureMain(["--root"], driverEnv(home));
  assert.equal(result.code, 2);
  assert.match(result.stderr, /--root needs a value/u);
});

test("main: an unknown argument refuses with exit 2", () => {
  const { home } = gitRepo();
  const result = captureMain(["--bogus"], driverEnv(home));
  assert.equal(result.code, 2);
  assert.match(result.stderr, /unknown argument: --bogus/u);
});

test("main: no --root falls back to the git top level", () => {
  const { root, home } = gitRepo();
  const cwd = process.cwd();
  process.chdir(root);
  try {
    const result = captureMain([], driverEnv(home));
    assert.equal(result.code, 0, "an inert profile exits 0");
  } finally {
    process.chdir(cwd);
  }
});

test("main: a refused identity prints the prefixed first line and exits 1", () => {
  const { root, home } = gitRepo();
  spawnGit(root, "config", "user.name", "test");
  spawnGit(root, "config", "user.email", "test@example.test");
  writeProfile(root, { enforce: "commit" });
  const result = captureMain(["--root", root], driverEnv(home));
  assert.equal(result.code, 1);
  assert.match(result.stderr, /^agentic-workflow git identity: /u);
});

test("main: a passing identity exits 0 with empty streams", () => {
  const { root, home } = gitRepo();
  const result = captureMain(["--root", root], driverEnv(home));
  assert.equal(result.code, 0);
  assert.equal(result.stdout, "");
  assert.equal(result.stderr, "");
});
