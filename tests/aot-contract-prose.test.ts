// test-obligation: protects=AGENTS.md,docs/workflow/SETUP.md,docs/workflow/FEEDBACK.md,skills/runner-contract/references/RUNNER.md,packages/agentic-workflow-schema/src/vocabularies.ts obligations=contract,convention,boundary

/**
 * aot-contract-prose.test.ts — unit 1011 P6 (S6): the contract prose re-pinned
 * in one pass, after the compiled surface landed (P2) and the node leg died (P3).
 *
 * The re-pin has three facts to keep true, each pinned where its owner lives:
 *
 *   K1 — the runner's invocation route names the compiled binary first and the
 *        package-installer fallback (D2): `runner-set@1`'s row order still
 *        matches `RUNNER_CANDIDATES`, and the contract prose says the caller's
 *        installed binary is tried before the closed set;
 *   K2 — the runtime convention in `AGENTS.md` no longer describes a dual-runtime
 *        runner: the deleted `detectRuntime`/`runtimeBin`/`runtimeEnv` surface is
 *        not taught, and the bun-only runner scope is stated;
 *   K3 — `NODE_SANCTIONED_SCRIPTS` carries no runner form: the sanctioned list is
 *        the node-run bootstrap only (no `agentic-workflow` entry can come back).
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string): string => readFileSync(path.join(ROOT, rel), "utf8");

const AGENTS = "AGENTS.md";
const SETUP = "docs/workflow/SETUP.md";
const RUNNER = "skills/runner-contract/references/RUNNER.md";

const flat = (text: string): string => text.replace(/\s+/gu, " ");

/* ------------------------------------------- K1: binary first, installer fallback */

test("K1: runner-set@1 still declares the set the resolver implements, in the same order", () => {
  const text = read(RUNNER);
  const start = text.indexOf("runner-set@1");
  assert.notEqual(start, -1, "RUNNER.md declares runner-set@1");
  const block = text.slice(start, text.indexOf("```", start + "runner-set@1".length));
  const ids = block
    .split("\n")
    .slice(2)
    .filter((line) => line.includes(" | "))
    .map((line) => line.split(" | ")[0].trim());
  assert.deepEqual(ids, ["bunx", "npx", "pnpm dlx"], "the closed set is unchanged by the re-pin (D2 keeps the fallback)");
});

test("K1: the contract prose names the installed binary before the closed set", () => {
  const text = flat(read(RUNNER));
  assert.match(
    text,
    /installed\s+(?:crate\s+)?bin[^.]*before the (?:closed )?set|before the closed set[^.]*installed/u,
    "the two-step resolution names the caller's installed binary as the first candidate after the override",
  );
  assert.match(text, /compiled binary/u, "the contract names the compiled binary as the binary the installed route answers");
});

/* ------------------------------------------- K2: the runtime convention is bun-only */

test("K2: AGENTS.md's runtime convention no longer teaches the deleted runtime-resolution surface", () => {
  const text = flat(read(AGENTS));
  assert.doesNotMatch(
    text,
    /detectRuntime|runtimeBin|runtimeEnv/u,
    "the dual-runtime spawn resolution is deleted (P3, IR6) — the convention cannot teach it",
  );
  assert.doesNotMatch(
    text,
    /run under the runtime that launched pi|user's install choice decides/u,
    "package-spawned children no longer follow the launching runtime",
  );
});

test("K2: the runtime convention states the bun-only runner scope", () => {
  const text = flat(read(AGENTS));
  assert.match(
    text,
    /runner[^.]{0,120}compiled binary|compiled binary[^.]{0,120}runner/u,
    "the convention names the compiled binary as the runner's execution surface",
  );
  assert.match(text, /bun[^.]{0,80}only|only[^.]{0,40}bun/u, "the runner scope is bun-only (IR6)");
});

/* ------------------------------------------- K3: sanctioned node forms carry no runner form */

test("K3: NODE_SANCTIONED_SCRIPTS carries no runner form", async () => {
  const { NODE_SANCTIONED_SCRIPTS } = await import("../packages/agentic-workflow/src/tool-choice/policy.ts");
  assert.deepEqual([...NODE_SANCTIONED_SCRIPTS].sort(), ["scripts/run-root-suite.ts", "scripts/update-tools.ts"]);
  for (const row of NODE_SANCTIONED_SCRIPTS) {
    assert.doesNotMatch(row, /agentic-workflow|runner/u, `${row} is a bootstrap script, not a runner form`);
  }
});

test("K3: the tooling docs do not teach a node-launched setup-env or runner entry", () => {
  const setup = flat(read(SETUP));
  assert.doesNotMatch(
    setup,
    /All three run with `node`|\(`node packages\/agentic-workflow\/bin/u,
    "SETUP.md no longer teaches node as the setup-env invocation",
  );
  assert.match(setup, /compiled binary|runner setup-env/u, "SETUP.md points at the runner contract's invocation");
});
