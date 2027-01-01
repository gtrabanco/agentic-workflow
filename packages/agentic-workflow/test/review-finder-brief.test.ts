#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/review-finder/session-brief.ts obligations=contract,failure-path

/**
 * review-finder-brief.test.ts — the finder session's gate contract (unit 1162
 * S1·A / P1).
 *
 * The audit's measured incident: an isolated finder subagent ran a live paid
 * API probe inside a read-only/no-network brief. The brief was prose, so the
 * session had the host's whole environment and a shell that could open a
 * socket. This contract is the sharp binary gate the spawn reads instead:
 * the declared secret-env deny-list, the shell's network refusal, and the
 * quick-read summary the spawn prints.
 *
 * Every assertion is against the module the spawn consumes — never a copy.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  SESSION_BRIEF_CONTRACT,
  allowFinders,
  childEnv,
  denyListHits,
  finderGate,
  formatSessionBrief,
  partitionEnv,
  requiresNetwork,
  secretEnvNames,
} from "../src/review-finder/session-brief.ts";

const CRATE_CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "bin", "agentic-workflow.ts");

/** A host environment shaped like the one the audit captured: one provider
 *  credential the review loop itself needs, and the same provider's secret. */
const HOST_ENV = {
  PATH: "/usr/bin:/bin",
  HOME: "/home/reviewer",
  NAN_API_KEY: "sk-nan-fixture",
  OPENAI_API_KEY: "sk-openai-fixture",
  ANTHROPIC_API_KEY: "sk-ant-fixture",
  AWS_SECRET_ACCESS_KEY: "aws-fixture",
  GITHUB_TOKEN: "ghp-fixture",
  REVIEW_TOPOLOGY_CATALOG: "/tmp/catalog.json",
};

test("the brief's contract id is the one the spawn reads", () => {
  assert.equal(SESSION_BRIEF_CONTRACT, "review-finder-brief@1", "the contract id is published, not invented per consumer");
});

test("the deny-list names the provider and forge credentials a finder must never inherit", () => {
  const names = secretEnvNames();
  for (const name of ["NAN_API_KEY", "OPENAI_API_KEY", "ANTHROPIC_API_KEY", "AWS_SECRET_ACCESS_KEY", "GITHUB_TOKEN"]) {
    assert.ok(names.includes(name), `${name} is in the deny-list`);
  }
});

test("childEnv strips every deny-listed name and keeps the rest byte-identical", () => {
  const env = childEnv(HOST_ENV);
  assert.equal(env.NAN_API_KEY, undefined, "the paid provider credential never reaches the finder");
  assert.equal(env.OPENAI_API_KEY, undefined);
  assert.equal(env.ANTHROPIC_API_KEY, undefined);
  assert.equal(env.AWS_SECRET_ACCESS_KEY, undefined);
  assert.equal(env.GITHUB_TOKEN, undefined);
  assert.equal(env.PATH, HOST_ENV.PATH, "the spawn's own toolchain stays");
  assert.equal(env.HOME, HOST_ENV.HOME);
});

test("the filter is idempotent and reports what it stripped", () => {
  const once = partitionEnv(HOST_ENV);
  const twice = partitionEnv(once.env);
  assert.deepEqual(twice.env, once.env, "a second pass moves nothing");
  assert.deepEqual(twice.stripped, [], "nothing left to strip");
  assert.ok(once.stripped.includes("NAN_API_KEY"), "the first pass names what it stripped");
  assert.equal(denyListHits(HOST_ENV).length, 5, "one hit per deny-listed name in the host env");
});

test("a shell command that reaches the network is refused", () => {
  for (const command of [
    "curl -s https://api.example.com/v1/models",
    "wget https://example.com/x",
    "ssh user@host",
    "nc -z 10.0.0.1 443",
    "python3 -c 'import urllib.request; urllib.request.urlopen(url)'",
    "npm view left-pad",
  ]) {
    assert.equal(requiresNetwork(command), true, `${command} reaches the network`);
  }
});

test("a shell command that stays on the box is allowed", () => {
  for (const command of ["cat package.json", "rg -n foo src", "bun test", "ls -la", "git diff HEAD"]) {
    assert.equal(requiresNetwork(command), false, `${command} stays local`);
  }
});

test("the gate refuses a network-capable shell and a deny-list hit, and says why", () => {
  const clean = finderGate({ env: HOST_ENV, shell: { command: "rg -n topology src" } });
  assert.equal(clean.verdict, "pass", "a read-only local shell over a stripped env passes");
  assert.deepEqual(clean.refusals, []);

  const networked = finderGate({ env: HOST_ENV, shell: { command: "curl https://api.example.com" } });
  assert.equal(networked.verdict, "refuse");
  assert.ok(networked.refusals.some((r) => r.code === "network-shell-denied"), "the refusal names the code");

  const leaked = finderGate({ env: HOST_ENV, shell: { command: "env" }, rawEnv: true });
  assert.equal(leaked.verdict, "refuse", "a spawn that would inherit the unfiltered env is refused");
  assert.ok(leaked.refusals.some((r) => r.code === "deny-list-hit"));
});

test("the brief the spawn prints carries the grammar a consumer reads", () => {
  const text = formatSessionBrief({ env: HOST_ENV, shell: { command: "rg -n foo src" } });
  assert.match(text, /review-finder-brief@1/u);
  assert.match(text, /^verdict: pass$/mu);
  assert.match(text, /stripped: .*NAN_API_KEY/u);
  assert.match(text, /network: denied/u);
});

test("the CLI answers the brief on stdout and refuses on stderr with exit 1", () => {
  const pass = spawnSync("bun", [CRATE_CLI, "review-finder", "brief", "--env", JSON.stringify({ PATH: "/bin" })], { encoding: "utf8" });
  assert.equal(pass.status, 0, pass.stderr);
  assert.match(pass.stdout, /review-finder-brief@1/u);

  const refused = spawnSync("bun", [CRATE_CLI, "review-finder", "brief", "--env", JSON.stringify({ NAN_API_KEY: "x" }), "--shell", "curl https://x"], { encoding: "utf8" });
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /network-shell-denied/u);
});

test("allowFinders is the closed gate a spawn calls before any session starts", () => {
  assert.equal(allowFinders({ env: { PATH: "/bin" } }), null, "a clean env admits the finder");
  const blocked = allowFinders({ env: HOST_ENV });
  assert.ok(blocked !== null && blocked.code === "deny-list-hit", "an unstripped env blocks the spawn");
});
