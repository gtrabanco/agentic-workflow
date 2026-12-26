#!/usr/bin/env node
/**
 * git-identity-guard.test.ts — the agent-side config-write guard (issue #514
 * S2). Every case is a command line a model could hand the bash tool and the
 * verdict the guard must return, plus the consent lifecycle that keeps the guard
 * from asking forever or from asking nobody.
 *
 * The guard is pure: no Pi value, no session, and the consent store is a file in
 * a temp directory. That is what lets the whole contract be asserted here instead
 * of against a live session.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

import {
  applyGitIdentityGuard,
  consentKey,
  decideGitConfigCall,
  findGitConfigWrites,
  guardOptions,
  isIdentityKey,
  normalizeGitIdentity,
  scratchDirs,
} from "@gtrabanco/pi-core/guards/git-identity";
import { createGitIdentityConsentStore } from "@gtrabanco/pi-core/guards/git-identity-consent";

const CWD = "/work/project";
const SCRATCH = scratchDirs({ TMPDIR: "/tmp" });
// Issue #626: the disposition is a `guard.gitIdentity` value, never a
// `gitIdentity.approved.agentGuard.mode` one. `BLOCK` names today's internal
// verdict for a `deny` disposition, so the whole #514 corpus keeps its meaning.
import type { GitIdentityAgentMode, GitIdentityGuardOptions } from "@gtrabanco/pi-core/guards/git-identity";
const ASK = (overrides: Record<string, any> = {}, mode: GitIdentityAgentMode = "ask"): GitIdentityGuardOptions => guardOptions({ ...overrides }, CWD, SCRATCH, mode);
const BLOCK = (overrides: Record<string, any> = {}): GitIdentityGuardOptions => guardOptions({ ...overrides }, CWD, SCRATCH, "deny");
const ALLOW = (overrides: Record<string, any> = {}): GitIdentityGuardOptions => guardOptions({ ...overrides }, CWD, SCRATCH, "allow");

const verdict = (command: string, options: GitIdentityGuardOptions = ASK()) => decideGitConfigCall(command, options).action;

test("both syntaxes: a legacy flag write and a modern subcommand write both ask", () => {
  for (const command of [
    "git config user.email t@example.test",
    "git config user.name Fixture",
    "git config --unset user.name",
    "git config --unset-all user.email",
    "git config --replace-all user.signingkey ABC",
    "git config --add user.email second@example.test",
    "git config set user.name Fixture",
    "git config unset user.email",
    "git config remove-section user",
    "git config rename-section user account",
    "git config edit",
    "git config commit.gpgsign true",
    "git config gpg.format ssh",
    "git config user.signingkey ABCDEF",
  ]) {
    assert.deepEqual(verdict(command), "ask", command);
  }
});

test("a block-mode project never asks — it blocks the same writes", () => {
  assert.deepEqual(verdict("git config user.email t@example.test", BLOCK()), "block");
  assert.deepEqual(verdict("git config unset user.email", BLOCK()), "block");
});

test("issue #626: an allow disposition passes the same writes untouched", () => {
  for (const command of [
    "git config user.email t@example.test",
    "git config user.name Fixture",
    "git config --unset user.name",
    "git config remove-section user",
    "git config --file /work/project/.git/config core.autocrlf true",
  ]) {
    assert.deepEqual(verdict(command, ALLOW()), "allow", command);
  }
});

test("read-only invocations and per-invocation -c passthrough pass", () => {
  for (const command of [
    "git config --get user.name",
    "git config --get-all user.email",
    "git config --get-regexp ^user",
    "git config --list",
    "git config -l --show-origin",
    "git config --show-origin --get-all user.name",
    "git config get user.email",
    "git config list --show-origin",
    "git -c user.name=one-off commit -m message",
    "git -c commit.gpgsign=false -c user.email=fixture@example.test commit -m message",
  ]) {
    assert.deepEqual(verdict(command), "allow", command);
  }
});

test("a read-only invocation still passes with the key named after the verb", () => {
  const writes = findGitConfigWrites("git config --get user.name");
  assert.deepEqual(writes, []);
});

test("scope escalation asks even for a non-identity key, and a scratch --file passes", () => {
  assert.deepEqual(verdict("git config --global user.name Example"), "ask");
  assert.deepEqual(verdict("git config --system core.autocrlf true"), "ask");
  assert.deepEqual(verdict("git config --worktree user.name Example"), "ask");
  assert.deepEqual(verdict("git config --file ~/.gitconfig user.email x@example.test"), "ask");
  assert.deepEqual(verdict("git config --file /work/project/.git/config user.name Example"), "ask");
  assert.deepEqual(verdict("git config --file /tmp/fixture.gitconfig user.email t@example.test"), "allow");
  assert.deepEqual(verdict("git config --file /var/tmp/fixture.gitconfig user.email t@example.test"), "allow");
});

test("the override allows a named local write and keeps every other rule", () => {
  const options = ASK({ agentGuard: { mode: "ask", allow: ["user.name", "User.Email"] } });
  assert.deepEqual(verdict("git config user.name Fixture", options), "allow");
  assert.deepEqual(verdict("git config user.email human@example.com", options), "allow");
  assert.deepEqual(verdict("git config user.signingkey ABC", options), "ask", "an unlisted key still asks");
  assert.deepEqual(verdict("git config --global user.name Fixture", options), "ask", "the allow list never opens a shared file");
  assert.deepEqual(verdict("git config --unset user.name", options), "ask", "the allow list never authorises a removal");
  assert.deepEqual(verdict("git config --file /tmp/x.gitconfig user.name Fixture", options), "allow", "scratch stays hermetic");
});

test("non-identity git operations always pass", () => {
  for (const command of [
    "git status --porcelain",
    "git commit -m message",
    "git push origin HEAD",
    "git config core.autocrlf true",
    "git config merge.docs-generated.driver 'node scripts/driver.mjs %O %A %B'",
    "git log --oneline -3",
    "bun test tests/x.test.mjs",
  ]) {
    assert.deepEqual(verdict(command), "allow", command);
  }
});

test("a multi-write command is judged on its offending write, not its first", () => {
  assert.deepEqual(verdict("git config core.autocrlf true && git config user.email t@example.test"), "ask");
  assert.deepEqual(verdict("git config core.autocrlf true; git config core.filemode false"), "allow");
  const verdictBlocked = decideGitConfigCall("git config core.autocrlf true && git config user.email t@example.test", BLOCK());
  assert.equal(verdictBlocked.action, "block");
  assert.match((verdictBlocked as { reason?: string }).reason ?? "", /user\.email/);
});

test("the reason names the diagnosis and never the inverted repair form", () => {
  for (const command of ["git config user.email t@example.test", "git config --unset user.name", "git config --global gpg.format ssh"]) {
    const decision = decideGitConfigCall(command, ASK());
    assert.match((decision as { reason?: string }).reason ?? "", /git config --show-origin --get-all/);
    assert.doesNotMatch((decision as { reason?: string }).reason ?? "", /user\.name --unset/, "the inverted form must never be suggested");
  }
  const destructive = decideGitConfigCall("git config --unset user.name", ASK());
  assert.match((destructive as { reason?: string }).reason ?? "", /git config --unset user\.name/, "the correct form is stated for a removal");
});

test("the identity-key class is what the guard protects", () => {
  for (const key of ["user.name", "user.email", "user.signingkey", "commit.gpgsign", "tag.gpgsign", "gpg.format", "gpg.ssh.program", "author.name", "committer.email"]) {
    assert.equal(isIdentityKey(key), true, key);
  }
  for (const key of ["core.autocrlf", "merge.docs-generated.driver", "advice.detachedhead", null]) {
    assert.equal(isIdentityKey(key), false, String(key));
  }
});

test("the boundary is stated, not implied: variable indirection is not seen", () => {
  assert.deepEqual(findGitConfigWrites("c=config; git $c user.email t@example.test"), []);
  assert.deepEqual(verdict("c=config; git $c user.email t@example.test"), "allow");
});

/* ── reads are not writes: the positional rule (issue #618) ───────────── */

const IDENTITY_KEYS = ["user.name", "user.email", "user.signingkey", "commit.gpgsign", "tag.gpgsign", "gpg.format", "author.name", "committer.email"];

test("R1: the filed reproducer — one positional derives no write and passes", () => {
  assert.deepEqual(findGitConfigWrites("git config user.name"), []);
  assert.equal(verdict("git config user.name"), "allow");
  assert.equal(verdict("git config user.name", BLOCK()), "allow", "a read is not a write, so the headless posture has nothing to block");
});

test("R2: every identity key reads with one positional, in both postures", () => {
  for (const key of IDENTITY_KEYS) {
    assert.deepEqual(findGitConfigWrites(`git config ${key}`), [], key);
    assert.equal(verdict(`git config ${key}`), "allow", key);
    assert.equal(verdict(`git config ${key}`, BLOCK()), "allow", key);
  }
});

test("R3: a quoted key is the same read", () => {
  for (const command of ["git config 'user.name'", 'git config "user.email"', "git config 'commit.gpgsign'", "git config 'user.signingkey'"]) {
    assert.deepEqual(findGitConfigWrites(command), [], command);
    assert.equal(verdict(command), "allow", command);
  }
});

test("R4: a scope flag with one positional is a read in that scope, not a write", () => {
  for (const command of ["git config --global user.name", "git config --system user.email", "git config --worktree user.name", "git config --local user.email"]) {
    assert.deepEqual(findGitConfigWrites(command), [], command);
    assert.equal(verdict(command), "allow", command);
  }
});

test("R5: a file or type option with one positional is the same read", () => {
  for (const command of [
    "git config --file /tmp/aw618-fixture.gitconfig user.name",
    "git config --file /work/project/.git/config user.email",
    "git config -f /tmp/aw618-fixture.gitconfig commit.gpgsign",
    "git config --type=bool commit.gpgsign",
  ]) {
    assert.deepEqual(findGitConfigWrites(command), [], command);
    assert.equal(verdict(command), "allow", command);
  }
});

test("R6: the compound command that fired in the wild passes whole", () => {
  const command = "git config user.name; git config user.email; git config commit.gpgsign";
  assert.deepEqual(findGitConfigWrites(command), []);
  assert.equal(verdict(command), "allow");
  assert.equal(verdict(command, BLOCK()), "allow");
});

test("R7: the bare read and the recommended diagnostic agree", () => {
  for (const key of ["user.name", "user.email"]) {
    assert.equal(verdict(`git config ${key}`), "allow", "the bare read passes");
    assert.equal(verdict(`git config --show-origin --get-all ${key}`), "allow", "the form the refusal recommends passes too");
  }
});

test("W1: two positionals are still the implicit set write", () => {
  for (const command of ["git config user.name Fixture", "git config user.email t@example.test", "git config commit.gpgsign false"]) {
    assert.deepEqual(findGitConfigWrites(command), [{ verb: "set", key: command.split(" ")[2], scope: "local" }], command);
    assert.equal(verdict(command), "ask", command);
  }
});

test("W2: three positionals are still a write", () => {
  for (const command of ["git config user.name Fixture Person", "git config user.email t@example.test extra"]) {
    assert.equal(findGitConfigWrites(command).length, 1, command);
    assert.equal(verdict(command), "ask", command);
  }
});

test("W3: an empty value is a value, so it is a write", () => {
  assert.equal(findGitConfigWrites("git config user.name ''").length, 1);
  assert.equal(verdict("git config user.name ''"), "ask");
});

test("W4: a flag after the key is a value, exactly as git reads it", () => {
  for (const command of ["git config user.name --get", "git config user.name --unset", "git config user.name --local"]) {
    assert.equal(findGitConfigWrites(command).length, 1, command);
    assert.equal(verdict(command), "ask", command);
  }
});

/* ── what the shell runs, and what it only carries (issue #618 S7) ────── */

/** A heredoc body quoting the issue's own reproduction, one write per line and one compound line. */
const HEREDOC_BODY = [
  "## Reproduction steps",
  "",
  "- run `git config user.name` and read the value",
  "- git config user.email t@example.test; git config commit.gpgsign false",
  "",
];

function heredocCommand(open: string, close: string = "EOF") {
  return [`gh issue create --repo owner/project --title ISSUE --body-file - ${open}`, ...HEREDOC_BODY, close].join("\n");
}

test("H1: a quoted heredoc delimiter carries data, never commands", () => {
  const command = heredocCommand("<<'EOF'");
  assert.deepEqual(findGitConfigWrites(command), []);
  assert.equal(verdict(command, BLOCK()), "allow");
});

test("H2: a bare heredoc delimiter does the same", () => {
  const command = heredocCommand("<<EOF");
  assert.deepEqual(findGitConfigWrites(command), []);
  assert.equal(verdict(command, BLOCK()), "allow");
});

test("H3: a tab-stripped heredoc delimiter does the same", () => {
  const command = ["gh issue create --body-file - <<-EOF", ...HEREDOC_BODY.map((line) => `\t${line}`), "\tEOF"].join("\n");
  assert.deepEqual(findGitConfigWrites(command), []);
  assert.equal(verdict(command, BLOCK()), "allow");
});

test("H4: the live capture shape — a heredoc nested in a quoted command substitution", () => {
  const command = [`gh issue create --repo owner/project --title ISSUE --body "$(cat <<'EOF'`, ...HEREDOC_BODY, "EOF", `)"`].join("\n");
  assert.deepEqual(findGitConfigWrites(command), []);
  assert.equal(verdict(command, BLOCK()), "allow");
});

test("H5: a write on its own line is still a write — the newline is a statement boundary", () => {
  for (const command of ["git config user.email t@example.test\ngit status --porcelain", "cd /work/project\ngit config commit.gpgsign true"]) {
    assert.equal(findGitConfigWrites(command).length, 1, command);
    assert.equal(verdict(command), "ask", command);
  }
});

test("H6: the body ends at its terminator — a write after it is judged", () => {
  const command = ["cat <<'EOF' > /tmp/aw618-note.md", "git config user.name Fixture", "EOF", "git config user.email t@example.test"].join("\n");
  assert.deepEqual(findGitConfigWrites(command), [{ verb: "set", key: "user.email", scope: "local" }]);
  assert.equal(verdict(command), "ask");
});

test("H8: a heredoc with no terminator is ordinary text — bash runs the command anyway", () => {
  for (const command of ["cat <<EOF", "cat <<< 'note'", "echo 'a << b'", "echo \"a << b\" && git status --porcelain"]) {
    assert.deepEqual(findGitConfigWrites(command), [], command);
  }
});

test("B1: backtick substitution is a command, so a write inside it asks", () => {
  assert.equal(verdict("echo `git config user.email t@example.test`"), "ask");
  assert.equal(verdict("for k in x; do echo `git config commit.gpgsign false`; done"), "ask");
});

test("B2: the stated boundary — a backtick span inside a quoted string stays data", () => {
  assert.deepEqual(findGitConfigWrites('echo "`git config user.email t@example.test`"'), []);
});

test("normalizeGitIdentity fills the shipped values and refuses a foreign mode", () => {
  assert.deepEqual(normalizeGitIdentity(undefined, undefined), { enforce: "off", approved: {}, agentGuard: { mode: "ask", allow: [] } });
  assert.deepEqual(normalizeGitIdentity({ enforce: "nope", agentGuard: { allow: ["user.name", 7] } }, { default: "allow" }), {
    enforce: "off",
    approved: {},
    agentGuard: { mode: "allow", allow: ["user.name"] },
  });
  assert.equal(normalizeGitIdentity({ enforce: "commit-and-push" }).enforce, "commit-and-push");
  // Issue #546: the push scope and its commit-and-push combination are values,
  // never normalized away as foreign.
  assert.equal(normalizeGitIdentity({ enforce: "push-upstream" }).enforce, "push-upstream");
  assert.equal(normalizeGitIdentity({ enforce: "commit-and-push-upstream" }).enforce, "commit-and-push-upstream");
});

test("issue #626: the disposition is resolved from `guard`, and a retired mode is inert", () => {
  // The guard's own entry wins over the global default.
  assert.equal(normalizeGitIdentity({}, { default: "allow", gitIdentity: { mode: "deny" } }).agentGuard.mode, "deny");
  // A written `agentGuard.mode` is the retired key: it does not decide anything.
  assert.equal(normalizeGitIdentity({ agentGuard: { mode: "block" } }, undefined).agentGuard.mode, "ask");
  assert.equal(normalizeGitIdentity({ agentGuard: { mode: "allow" } }, undefined).agentGuard.mode, "ask");
});

/* ── the consent lifecycle (O6) ───────────────────────────────────────── */

function tempStore(t: { after: (fn: () => void) => void }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "identity-consent-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return { path: path.join(dir, "state.json"), dir };
}

test("an approval is per project and per scope+key, and it persists", (t) => {
  const { path: file } = tempStore(t);
  const store = createGitIdentityConsentStore({ path: file, now: () => "2026-11-12T00:00:00Z" });
  assert.equal(store.approved("/work/project", "local:user.name", "operator"), false);
  assert.equal(store.remember("/work/project", "local:user.name", "operator"), true);
  assert.equal(store.approved("/work/project", "local:user.name", "operator"), true);
  assert.equal(store.approved("/work/project", "local:user.email", "operator"), false, "a key approval is not a blanket approval");
  assert.equal(store.approved("/work/other", "local:user.name", "operator"), false, "another project is not covered");
  const reread = createGitIdentityConsentStore({ path: file });
  assert.equal(reread.approved("/work/project", "local:user.name", "operator"), true, "the approval survives a new session");
});

test("a corrupt consent file is no approval, never a crash", (t) => {
  const { path: file } = tempStore(t);
  fs.writeFileSync(file, "{ not json");
  const store = createGitIdentityConsentStore({ path: file });
  assert.equal(store.approved("/work/project", "local:user.name", "operator"), false);
  assert.equal(store.remember("/work/project", "local:user.name", "operator"), true);
  assert.equal(store.approved("/work/project", "local:user.name", "operator"), true);
});

function host(overrides: Record<string, any> = {}) {
  const asks: string[] = [];
  const remembered: string[] = [];
  return {
    asks,
    remembered,
    interactive: true,
    approved: (_key: string, _origin: string) => false,
    remember: (key: string, _origin?: string) => {
      remembered.push(key);
      return true;
    },
    confirm: async (question: string) => {
      asks.push(question);
      return overrides.answer ?? true;
    },
    notify: () => {},
  };
}

test("a headless session blocks instead of asking, and says why", async () => {
  const h = { ...host(), interactive: false };
  const result = await applyGitIdentityGuard("git config user.email t@example.test", ASK(), h);
  assert.equal(result.block, true);
  assert.match((result as { reason?: string }).reason ?? "", /cannot ask/);
  assert.equal(h.asks.length, 0, "no prompt is possible headless");
});

test("an interactive approval is remembered and never asked twice", async () => {
  // Issue #763 S3 scopes this to the provenance a stored grant answers: an
  // operator-origin write. A model's own call (the default `agent` origin) never
  // reuses the grant — that is pinned by the ORIGIN cases below.
  const h = host();
  const first = await applyGitIdentityGuard("git config user.name Fixture", { ...ASK(), origin: "operator" } as never, h);
  assert.equal(first.block, false);
  assert.equal(h.asks.length, 1);
  assert.deepEqual(h.remembered, ["local:user.name"]);

  const approved = new Set(h.remembered);
  // The host must be built so `confirm` pushes into the very array the assertion
  // reads — spreading a fresh host and then shadowing `asks` left the prompt
  // invisible (external-verify #763 B1).
  const second = host();
  second.approved = (key: string) => approved.has(key);
  const again = await applyGitIdentityGuard("git config user.name Another", { ...ASK(), origin: "operator" } as never, second);
  assert.equal(again.block, false);
  assert.equal(second.asks.length, 0, "the stored consent answers the question");
});

test("a refused prompt blocks the write", async () => {
  const h = host({ answer: false });
  const result = await applyGitIdentityGuard("git config user.email t@example.test", ASK(), h);
  assert.equal(result.block, true);
  assert.match((result as { reason?: string }).reason ?? "", /Not approved/);
  assert.deepEqual(h.remembered, [], "a refusal is never persisted as consent");
});

test("the consent key names scope and key, so a value change is the same decision", () => {
  assert.equal(consentKey({ verb: "set", key: "user.name", scope: "local" }), "local:user.name");
  assert.equal(consentKey({ verb: "unset", key: "user.email", scope: "local" }), "local:user.email");
});

/* ── the disposition on the wired path (issue #655) ───────────────────── */

// The mode is the project's configured posture (issue #626), and the applier is
// the only path the extension runs: `allow` stands down, `deny` refuses without
// asking, `ask` keeps the consent lifecycle. A headless session blocks in every
// mode except `allow` — an unanswered prompt is not consent, but a disposition
// that never asks has no prompt to wait for.
const ASKING_WRITES = [
  "git config user.name Fixture",
  "git config --global user.email t@example.test",
  "git config --unset user.signingkey",
];

test("M1 — `deny` refuses without opening a dialog, for every write that asks", async () => {
  for (const command of ASKING_WRITES) {
    const h = host();
    const result = await applyGitIdentityGuard(command, BLOCK(), h);
    assert.equal(h.asks.length, 0, `deny never opens a dialog: ${command}`);
    assert.equal(result.block, true, command);
    assert.match((result as { reason?: string }).reason ?? "", /show-origin/, `the write's own repair survives: ${command}`);
  }
});

test("M2 — a `deny` refusal names the disposition, so the silence is never read as a bug", async () => {
  const result = await applyGitIdentityGuard("git config user.name Fixture", BLOCK(), host());
  assert.match((result as { reason?: string }).reason ?? "", /guard\.gitIdentity\.mode/);
  assert.match((result as { reason?: string }).reason ?? "", /deny/);
  assert.match((result as { reason?: string }).reason ?? "", /--show-origin --get-all user\.name/, "the write's own repair survives");
});

test("M3 — `allow` stands down: no dialog, the write passes, nothing is remembered", async () => {
  const h = host();
  for (const command of ASKING_WRITES) {
    const result = await applyGitIdentityGuard(command, ALLOW(), h);
    assert.equal(result.block, false, command);
  }
  assert.equal(h.asks.length, 0, "allow asks nothing");
  assert.deepEqual(h.remembered, [], "allow stores no consent for a later switch back to ask");
});

test("M4 — a headless session blocks in every mode except `allow`", async () => {
  const allowed = { ...host(), interactive: false };
  const allowedResult = await applyGitIdentityGuard("git config user.email t@example.test", ALLOW(), allowed);
  assert.equal(allowedResult.block, false, "allow needs no dialog, so the missing UI is irrelevant");
  assert.equal(allowed.asks.length, 0);

  const denied = { ...host(), interactive: false };
  const deniedResult = await applyGitIdentityGuard("git config user.email t@example.test", BLOCK(), denied);
  assert.equal(deniedResult.block, true);
  assert.doesNotMatch((deniedResult as { reason?: string }).reason ?? "", /cannot ask/, "deny refuses on its own terms, not for want of a UI");
});

test("M5 — the pure decision and the applied verdict agree for every command × mode", async () => {
  const corpus = [
    ...ASKING_WRITES,
    "git config commit.gpgsign true",
    "git config user.email t@example.test; git config commit.gpgsign true",
    "git config core.autocrlf true",
    "git config --file /tmp/probe.gitconfig user.email t@example.test",
    "git config user.name",
    "git status --porcelain",
    "git config user.name Fixture # core.autocrlf false",
  ];
  let checked = 0;
  for (const command of corpus) {
    for (const mode of ["allow", "deny", "ask"] as GitIdentityAgentMode[]) {
      const options = guardOptions({ agentGuard: { allow: ["commit.gpgsign"] } } as never, CWD, SCRATCH, mode);
      const decision = decideGitConfigCall(command, options);
      const interactive = host();
      const applied = await applyGitIdentityGuard(command, options, interactive);
      const label = `${mode} · ${command}`;
      if (decision.action === "allow") {
        assert.equal(applied.block, false, label);
        assert.equal(interactive.asks.length, 0, label);
      } else if (decision.action === "block") {
        assert.equal(applied.block, true, label);
        assert.equal(interactive.asks.length, 0, label);
      } else {
        assert.equal(decision.action, "ask", label);
        assert.equal(applied.block, false, label);
        assert.equal(interactive.asks.length, 1, label);
      }
      const headless = { ...host(), interactive: false };
      const headlessVerdict = await applyGitIdentityGuard(command, options, headless);
      assert.equal(headless.asks.length, 0, label);
      assert.equal(headlessVerdict.block, decision.action !== "allow", label);
      checked += 1;
    }
  }
  assert.equal(checked, corpus.length * 3);
});

test("M6 — a stored consent never overrides `deny`", async () => {
  const h = { ...host(), approved: () => true };
  const result = await applyGitIdentityGuard("git config user.name Fixture", BLOCK(), h);
  assert.equal(result.block, true, "the disposition outranks a consent recorded under `ask`");
  assert.equal(h.asks.length, 0);
});

test("M7 — a write that needs no consent never reaches the disposition", async () => {
  const options = guardOptions({ agentGuard: { allow: ["core.autocrlf"] } } as never, CWD, SCRATCH, "deny");
  for (const command of [
    "git config --file /tmp/probe.gitconfig user.email t@example.test",
    "git config core.autocrlf true",
    "git config --get user.name",
  ]) {
    const h = host();
    const result = await applyGitIdentityGuard(command, options, h);
    assert.equal(result.block, false, `deny changes how an asking write is answered, not which writes ask: ${command}`);
    assert.equal(h.asks.length, 0, command);
  }
});

test("M7a — issue #763 S1: `deny` overrides the allow-list for an asking write", async () => {
  // The row M7 used to carry under this name: `git config user.name` with
  // `user.name` allow-listed passed under `deny`. Issue #763 S1 closes that escape —
  // an allow-listed identity key is still an asking write, so `deny` refuses it.
  const options = guardOptions({ agentGuard: { allow: ["user.name"] } } as never, CWD, SCRATCH, "deny");
  const h = host();
  const result = await applyGitIdentityGuard("git config user.name Fixture", options, h);
  assert.equal(result.block, true, "the allow-list never becomes the deny escape");
  assert.equal(h.asks.length, 0, "deny opens no dialog");
  assert.equal(h.remembered.length, 0, "deny records no consent");
});

/* ── the shipped entry's tool_call wiring (S2) ────────────────────────── */

/** A Pi double: the entry registers its handlers here and returns nothing. */
function piDouble() {
  const handlers = new Map<string, Array<(...args: any[]) => any>>();
  const api = {
    on: (event: string, handler: (...args: any[]) => any) => {
      if (!handlers.has(event)) handlers.set(event, []);
      handlers.get(event)!.push(handler);
    },
    registerCommand: () => {},
    getCommands: () => [],
    getMcpServers: () => [],
    sendUserMessage: () => {},
    setModel: () => {},
    getThinkingLevel: () => "off",
    setThinkingLevel: () => {},
  };
  return {
    api,
    handlers,
    handler: (event: string) => handlers.get(event)?.[0],
  };
}

function wiredContext(cwd: string, { hasUI = false, confirmed = true, notified = [] as unknown[], asked = [] as unknown[] }: { hasUI?: boolean; confirmed?: boolean; notified?: unknown[]; asked?: unknown[] } = {}) {
  return {
    cwd,
    hasUI,
    mode: hasUI ? "tui" : "print",
    model: { provider: "anthropic", id: "claude-sonnet-4-5" },
    isIdle: () => true,
    isProjectTrusted: () => true,
    ui: {
      notify: (message: string, kind?: string) => notified.push([message, kind]),
      select: () => undefined,
      input: () => undefined,
      confirm: async (question: string) => {
        asked.push(question);
        return confirmed;
      },
    },
    modelRegistry: { find: () => undefined, hasConfiguredAuth: () => false, getAll: () => [] },
  };
}

async function shippedEntry(cwd: string, agentDir: string) {
  const previous = process.env.PI_CODING_AGENT_DIR;
  process.env.PI_CODING_AGENT_DIR = agentDir;
  try {
    const { default: extension } = await import("../dist/extension/index.js");
    const double = piDouble();
    extension(double.api as never);
    return double;
  } finally {
    if (previous === undefined) delete process.env.PI_CODING_AGENT_DIR;
    else process.env.PI_CODING_AGENT_DIR = previous;
  }
}

test("wiring: a headless bash `git config user.email` write is blocked before it runs", async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "identity-wiring-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const cwd = path.join(root, "repo");
  const agentDir = path.join(root, "agent");
  fs.mkdirSync(cwd, { recursive: true });
  fs.mkdirSync(agentDir, { recursive: true });

  const entry = await shippedEntry(cwd, agentDir);
  const toolCall = entry.handler("tool_call")!;
  const decision = await toolCall({ toolName: "bash", input: { command: "git config user.email t@example.test" } }, wiredContext(cwd));
  assert.equal(decision.block, true);
  assert.match((decision as { reason?: string }).reason ?? "", /show-origin/);
});

test("wiring: read-only and non-config bash calls pass the guard untouched", async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "identity-wiring-ok-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const cwd = path.join(root, "repo");
  const agentDir = path.join(root, "agent");
  fs.mkdirSync(cwd, { recursive: true });
  fs.mkdirSync(agentDir, { recursive: true });

  const entry = await shippedEntry(cwd, agentDir);
  const toolCall = entry.handler("tool_call")!;
  for (const command of ["git config --get user.name", "git -c user.name=one-off commit -m x", "git status --porcelain"]) {
    assert.equal(await toolCall({ toolName: "bash", input: { command } }, wiredContext(cwd)), undefined, command);
  }
});

test("R9 wiring: a headless session runs a bare identity read — the whole call is no longer a write", async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "identity-wiring-read-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const cwd = path.join(root, "repo");
  const agentDir = path.join(root, "agent");
  fs.mkdirSync(cwd, { recursive: true });
  fs.mkdirSync(agentDir, { recursive: true });

  const entry = await shippedEntry(cwd, agentDir);
  const toolCall = entry.handler("tool_call")!;
  for (const command of ["git config user.name", "git config user.name; git config user.email; git config commit.gpgsign"]) {
    assert.equal(await toolCall({ toolName: "bash", input: { command } }, wiredContext(cwd)), undefined, command);
  }
});

test("H7 wiring: a headless heredoc carrier of the same prose passes", async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "identity-wiring-heredoc-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const cwd = path.join(root, "repo");
  const agentDir = path.join(root, "agent");
  fs.mkdirSync(cwd, { recursive: true });
  fs.mkdirSync(agentDir, { recursive: true });

  const entry = await shippedEntry(cwd, agentDir);
  const command = heredocCommand("<<'EOF'");
  assert.equal(await entry.handler("tool_call")!({ toolName: "bash", input: { command } }, wiredContext(cwd)), undefined);
});

test("wiring: an interactive approval is asked once and remembered", async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "identity-wiring-ask-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const cwd = path.join(root, "repo");
  const agentDir = path.join(root, "agent");
  fs.mkdirSync(cwd, { recursive: true });
  fs.mkdirSync(agentDir, { recursive: true });

  const entry = await shippedEntry(cwd, agentDir);
  const toolCall = entry.handler("tool_call")!;
  const notified: any[] = [];
  const first = await toolCall({ toolName: "bash", input: { command: "git config user.name Fixture" } }, wiredContext(cwd, { hasUI: true, notified }));
  assert.equal(first, undefined, "an approved write proceeds");
  assert.ok(notified.some(([message]: any[]) => /approved/.test(message)), "the approval is announced");

  const second = await toolCall({ toolName: "bash", input: { command: "git config user.name Another" } }, wiredContext(cwd, { hasUI: true }));
  assert.equal(second, undefined, "the stored consent answers the second question");
  assert.equal(fs.existsSync(path.join(agentDir, "git-identity-consent.json")), true);
});

test("wiring: a refused prompt blocks and persists nothing", async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "identity-wiring-no-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const cwd = path.join(root, "repo");
  const agentDir = path.join(root, "agent");
  fs.mkdirSync(cwd, { recursive: true });
  fs.mkdirSync(agentDir, { recursive: true });

  const entry = await shippedEntry(cwd, agentDir);
  const decision = await entry.handler("tool_call")!(
    { toolName: "bash", input: { command: "git config user.email t@example.test" } },
    wiredContext(cwd, { hasUI: true, confirmed: false }),
  );
  assert.equal(decision.block, true);
  assert.equal(fs.existsSync(path.join(agentDir, "git-identity-consent.json")), false);
});

/** A project whose base config file declares one disposition (issue #626/#655). */
function dispositionProject(t: { after: (fn: () => void) => void }, prefix: string, mode: string) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const cwd = path.join(root, "repo");
  const agentDir = path.join(root, "agent");
  fs.mkdirSync(path.join(cwd, ".pi"), { recursive: true });
  fs.mkdirSync(agentDir, { recursive: true });
  fs.writeFileSync(path.join(cwd, ".pi", "agentic-workflow.json"), JSON.stringify({ guard: { gitIdentity: { mode } } }));
  return { cwd, agentDir };
}

test("W1 — wiring: `guard.gitIdentity.mode: deny` blocks without a dialog, even where the host could ask", async (t) => {
  const { cwd, agentDir } = dispositionProject(t, "identity-wiring-deny-", "deny");
  const entry = await shippedEntry(cwd, agentDir);
  const asked: any[] = [];
  const decision = await entry.handler("tool_call")!(
    { toolName: "bash", input: { command: "git config --global user.name Fixture" } },
    wiredContext(cwd, { hasUI: true, asked }),
  );
  assert.equal(decision.block, true);
  assert.equal(asked.length, 0, "deny opens no dialog");
  assert.match((decision as { reason?: string }).reason ?? "", /guard\.gitIdentity\.mode/);
  assert.equal(fs.existsSync(path.join(agentDir, "git-identity-consent.json")), false);
});

test("W2 — wiring: `guard.gitIdentity.mode: allow` passes the write untouched, with no dialog", async (t) => {
  const { cwd, agentDir } = dispositionProject(t, "identity-wiring-allow-", "allow");
  const entry = await shippedEntry(cwd, agentDir);
  const asked: any[] = [];
  const decision = await entry.handler("tool_call")!(
    { toolName: "bash", input: { command: "git config --global user.name Fixture" } },
    wiredContext(cwd, { hasUI: true, asked }),
  );
  assert.equal(decision, undefined, "the call reaches the tool untouched");
  assert.equal(asked.length, 0, "allow opens no dialog");
  assert.equal(fs.existsSync(path.join(agentDir, "git-identity-consent.json")), false);
});

/* ── issue #763: attribution is non-escapable (S1/AC2) ─────────────────── */

// The #514 corpus, judged under `deny`: every shape that asks in `ask` mode must
// be refused in `deny` mode, whatever else the project configured. The allow-list
// and a persisted consent are the two escapes this unit closes.
const DENY_CORPUS = [
  "git config user.name Fixture",
  "git config user.email t@example.test",
  "git config --global user.name Fixture",
  "git config --global user.email t@example.test",
  "git config --unset user.signingkey",
  "git config --add user.name Fixture",
  "git config --replace-all user.email t@example.test",
  "git config set user.name Fixture",
];

test("DENY-1 — `deny` refuses every write shape in the #514 corpus, with no dialog", async () => {
  for (const command of DENY_CORPUS) {
    const h = host();
    const result = await applyGitIdentityGuard(command, BLOCK(), h);
    assert.equal(result.block, true, `deny refuses: ${command}`);
    assert.equal(h.asks.length, 0, `deny never opens a dialog: ${command}`);
    assert.deepEqual(h.remembered, [], `deny records no consent: ${command}`);
  }
});

test("DENY-2 — `deny` outranks the allow-list: an allow-listed identity key is still refused", async () => {
  const options = guardOptions({ agentGuard: { allow: ["user.name", "user.email"] } } as never, CWD, SCRATCH, "deny");
  for (const command of ["git config user.name Fixture", "git config --global user.email t@example.test"]) {
    const h = host();
    const result = await applyGitIdentityGuard(command, options, h);
    assert.equal(result.block, true, `the allow-list never bypasses deny: ${command}`);
    assert.equal(h.asks.length, 0, command);
    assert.deepEqual(h.remembered, [], command);
  }
});

test("DENY-3 — `deny` needs no host: the refusal is decided before the store is read", async () => {
  let read = 0;
  const h = { ...host(), approved: () => { read += 1; return true; } };
  const result = await applyGitIdentityGuard("git config user.name Fixture", BLOCK(), h);
  assert.equal(result.block, true);
  assert.equal(read, 0, "the consent store is never consulted under deny, so a stale grant cannot be reached");
});

/* ── issue #763: consent requires an explicit operator origin (S3/AC3) ──── */

// `applyGitIdentityGuard` gains an `origin` option: who asked for this write.
// Only `operator` may open the consent dialog or be answered by a stored grant;
// an `agent` origin is refused with the reason naming the missing request.
test("ORIGIN-1 — an agent-origin write cannot reach a stored grant headless; the dialog is the operator request", async () => {
  // A model's own bash call declares `agent`. Headless it can prove no operator
  // asked, so it is refused; interactive the dialog IS the operator request, so the
  // human answering it grants the write.
  const options = { ...ASK(), origin: "agent" } as GitIdentityGuardOptions;
  const headless = { ...host(), interactive: false };
  const refused = await applyGitIdentityGuard("git config user.name Fixture", options, headless);
  assert.equal(refused.block, true, "an agent may not mint its own approval");
  assert.equal(headless.asks.length, 0, "no prompt is possible headless");
  assert.deepEqual(headless.remembered, [], "nothing is persisted for a headless agent-origin write");

  const interactive = host();
  const asked = await applyGitIdentityGuard("git config user.name Fixture", { ...options, origin: "agent" } as GitIdentityGuardOptions, interactive);
  assert.equal(interactive.asks.length, 1, "the dialog is the operator request, so an agent-origin write may ask a present human");
  assert.equal(asked.block, false);
  assert.deepEqual(interactive.remembered, ["local:user.name"], "the human's answer is recorded under operator provenance");
});

test("ORIGIN-2 — a grant persisted earlier cannot authorize an agent-origin write", async (t) => {
  // An operator approved this project's `local:user.name` once; a later agent
  // instruction must not be answered by that standing grant.
  const { path: file } = tempStore(t);
  const store = createGitIdentityConsentStore({ path: file });
  assert.equal(store.remember(CWD, "local:user.name", "operator"), true, "the operator's grant is recorded");

  // Headless, the agent-origin write has nothing to prove an operator asked now.
  const headless = { ...host(), interactive: false, approved: (key: string, origin: string) => store.approved(CWD, key, origin as never) };
  const result = await applyGitIdentityGuard("git config user.name Fixture", { ...ASK(), origin: "agent" } as never, headless);
  assert.equal(result.block, true, "the operator's grant does not cover an agent-origin write");
  assert.equal(headless.asks.length, 0);

  // The same standing grant still answers a write the operator drove itself.
  const operator = { ...host(), approved: (key: string, origin: string) => store.approved(CWD, key, origin as never) };
  const granted = await applyGitIdentityGuard("git config user.name Fixture", { ...ASK(), origin: "operator" } as never, operator);
  assert.equal(granted.block, false, "the same grant still answers an operator-origin write");
  assert.equal(operator.asks.length, 0, "the operator's grant answers without asking again");

  // And it never makes the model's own interactive call silent: origin `agent`
  // asks the human again (issue #763 S3) — the re-ask the README and the guard
  // docstring state (external-verify #763 B1).
  const interactive = { ...host(), approved: (key: string, origin: string) => store.approved(CWD, key, origin as never) };
  const reask = await applyGitIdentityGuard("git config user.name Fixture", { ...ASK(), origin: "agent" } as never, interactive);
  assert.equal(reask.block, false, "a human is present, so answering the dialog is the operator request");
  assert.equal(interactive.asks.length, 1, "an agent-origin write asks again although the grant exists");
});

test("ORIGIN-3 — the store records the requested-by surface, and a legacy grant answers nothing", (t) => {
  const { path: file } = tempStore(t);
  const store = createGitIdentityConsentStore({ path: file });
  assert.equal(store.remember(CWD, "local:user.name", "operator"), true);

  const recorded = JSON.parse(fs.readFileSync(file, "utf8"));
  assert.equal(recorded.gitIdentityConsent[CWD].requestedBy["local:user.name"], "operator", "the file records who requested the grant");

  // A store written before this unit carries a bare array and no origin: it can
  // no longer prove an operator asked, so it answers nothing.
  fs.writeFileSync(file, `${JSON.stringify({ gitIdentityConsent: { [CWD]: ["local:user.name"] } }, null, 2)}\n`);
  const legacy = createGitIdentityConsentStore({ path: file });
  assert.equal(legacy.approved(CWD, "local:user.name", "operator"), false, "a grant with no recorded origin is not an operator grant");
  assert.equal(legacy.approved(CWD, "local:user.name", "agent"), false, "and it never answers an agent either");
});
