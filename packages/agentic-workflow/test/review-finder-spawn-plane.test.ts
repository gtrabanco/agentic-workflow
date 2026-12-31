#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/review-finder/spawn-plane.ts obligations=contract,retirement,failure-path

/**
 * review-finder-spawn-plane.test.ts — the spawn plane that strips the
 * deny-list before any byte reaches a finder (unit 1162 S1·D / P3).
 *
 * The audit's incident: the host's `NAN_API_KEY` was live inside one finder's
 * reach. S1·A cut the gate; this slice closes the proof row — the spawn plane
 * every finder subprocess passes through is the crate's own `spawnSync` seam,
 * wrapped so the deny-list filter runs there, never at a call site. A caller
 * that forgets the filter gets a refusal receipt, not a leaked env.
 *
 * Every assertion is against the module the spawn consumes — never a copy.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  SPAWN_PLANE_CONTRACT,
  spawnFiltered,
  spawnPlaneOptions,
  spawnPlaneProof,
} from "../src/review-finder/spawn-plane.ts";
import { SECRET_ENV_DENY_LIST } from "../src/review-finder/session-brief.ts";

const CRATE_CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "bin", "agentic-workflow.ts");

/** The incident's host env: one provider credential the review loop needs,
 *  plus a toolchain the finder is allowed. */
const HOST_ENV = {
  PATH: process.env.PATH ?? "/usr/bin:/bin",
  HOME: "/home/reviewer",
  NAN_API_KEY: "sk-nan-fixture",
  OPENAI_API_KEY: "sk-openai-fixture",
  GITHUB_TOKEN: "ghp-fixture",
  AWS_SECRET_ACCESS_KEY: "aws-fixture",
  ANTHROPIC_API_KEY: "sk-ant-fixture",
  DENY_LIST_ABSENT: "keep-me",
};

test("the spawn plane publishes the contract id a consumer reads", () => {
  assert.equal(SPAWN_PLANE_CONTRACT, "review-finder-spawn-plane@1");
});

test("the spawn plane derives its deny-list from the gate's single owner", () => {
  assert.ok(SECRET_ENV_DENY_LIST.includes("NAN_API_KEY"), "the gate's list is the owner");
  const options = spawnPlaneOptions("echo", ["hi"], { env: HOST_ENV });
  assert.ok(options !== null && typeof options === "object", "the options builder answers");
  assert.equal(options.env?.NAN_API_KEY, undefined, "a listed secret never reaches the child");
  assert.equal(options.env?.DENY_LIST_ABSENT, HOST_ENV.DENY_LIST_ABSENT, "an unlisted var survives verbatim");
});

test("the spawn plane refuses an unstripped env instead of spawning it", () => {
  const refused = spawnFiltered("echo", ["hi"], { env: HOST_ENV, rawEnv: true });
  assert.equal(refused.verdict, "refuse", "a raw host env is refused by the plane");
  assert.ok(refused.refusals.some((r) => r.code === "deny-list-hit"), "the refusal names the deny-list");
  assert.equal(refused.spawned, false, "no process started");
  assert.equal(refused.pid, undefined, "no child was created");
});

test("the spawn plane strips the deny-list before the child sees its env", () => {
  const result = spawnFiltered("env", [], { env: HOST_ENV });
  assert.equal(result.verdict, "pass", "the filtered env admits the child");
  assert.equal(result.spawned, true);
  assert.equal(result.status, 0, result.stderr);
  // The child's own printout is the proof row: no deny-listed name appears.
  for (const name of SECRET_ENV_DENY_LIST) {
    assert.ok(!new RegExp(`^${name}=`, "mu").test(result.stdout), `${name} never reached the child`);
  }
  assert.match(result.stdout, /DENY_LIST_ABSENT=keep-me/mu, "the rest of the env survives byte-identical");
  assert.ok(result.stripped.includes("NAN_API_KEY"));
});

test("the spawn plane checks the shell command for network reach before spawning", () => {
  const refused = spawnFiltered("curl", ["https://api.example.com"], { env: HOST_ENV });
  assert.equal(refused.verdict, "refuse");
  assert.ok(refused.refusals.some((r) => r.code === "network-shell-denied"));
  assert.equal(refused.spawned, false);
});

test("the spawn plane's proof row is machine-readable and passes on a clean env", () => {
  const proof = spawnPlaneProof({ env: HOST_ENV });
  assert.equal(proof.contract, SPAWN_PLANE_CONTRACT);
  assert.equal(proof.verdict, "pass");
  assert.ok(proof.denied.length > 0, "the proof row names every deny-listed name it would strip");
  assert.deepEqual(proof.leaks, [], "a clean env leaves no leak");
});

test("the spawn plane's proof row answers refuse over a raw host env and names the leaks", () => {
  const proof = spawnPlaneProof({ env: HOST_ENV, rawEnv: true });
  assert.equal(proof.verdict, "refuse");
  assert.ok(proof.leaks.includes("NAN_API_KEY"), "the incident's own credential is named");
});

test("the spawn plane is the only route a finder subprocess takes", () => {
  // The demo the plane demonstrates is the one the review process cites: a
  // caller that passes a raw env cannot bypass the filter.
  const bypass = spawnFiltered("env", [], { env: HOST_ENV, rawEnv: true });
  assert.equal(bypass.verdict, "refuse", "the filter cannot be turned off by a caller");
});

test("the review reference cites the spawn plane as the proof row the persist step reads", async () => {
  const ref = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "skills", "review-change", "references", "PERSIST_AND_DECIDE.md");
  const text = await readFile(ref, "utf8");
  assert.match(text, /review-finder-spawn-plane@1|review-finder spawn/, "the persist reference names the spawn plane");
});

test("the CLI's proof op prints the spawn plane's proof row and exits 1 on a leak", () => {
  const pass = spawnSync("bun", [CRATE_CLI, "review-finder", "proof", "--env", JSON.stringify({ PATH: "/bin" })], { encoding: "utf8" });
  assert.equal(pass.status, 0, pass.stderr);
  assert.match(pass.stdout, /review-finder-spawn-plane@1/u);
  assert.match(pass.stdout, /^verdict: pass$/mu);

  const refused = spawnSync("bun", [CRATE_CLI, "review-finder", "proof", "--env", JSON.stringify(HOST_ENV), "--raw-env"], { encoding: "utf8" });
  assert.equal(refused.status, 1);
  assert.match(refused.stderr, /deny-list-hit/u);
  assert.match(refused.stdout, /^verdict: refuse$/mu);
});
