// test-obligation: protects=packages/agentic-workflow/src/runner/registry.ts obligations=contract,failure-path
/**
 * runner.registry.test.ts — issue #859 P1: the universal dispatch seam.
 *
 * One seam composes the shipped `RUNNER_COMMANDS` table with the command
 * registrations an extension session records. This suite pins that seam's own
 * contract: the shipped set resolves untouched and in table order, a registered
 * command composes after the shipped names and dispatches through the same
 * door (`runRunnerCommand`), a name collision is a typed refusal naming both
 * owners (shipped first), and a malformed registration is refused before any
 * state moves. The shipped-only answer is pinned hard in `runner.dispatch.test.mjs`
 * and `cli.surface.test.mjs`; here the seam composes.
 *
 * Written red-first (IR4): the module under test did not exist when these
 * cases were committed.
 */

import { test } from "node:test";
import assert from "node:assert/strict";

const src = (rel: string): string => new URL(`../src/runner/${rel}`, import.meta.url).href;

test("the seam resolves the shipped table untouched, in table order", async () => {
  const registry = await import(src("registry.ts"));
  const { RUNNER_COMMANDS } = await import(src("cli.ts"));
  const resolved = registry.resolveRunnerRegistry();
  assert.deepEqual(resolved.names, Object.keys(RUNNER_COMMANDS), "the shipped order is the resolution order");
  for (const [name, handler] of Object.entries(RUNNER_COMMANDS)) {
    assert.equal(resolved.commands[name], handler, `${name} keeps its shipped handler`);
  }
  assert.equal(Object.keys(resolved.commands).length, Object.keys(RUNNER_COMMANDS).length, "no composition added names");
});

test("a registered extension command composes after the shipped names and dispatches through the same door", async () => {
  const registry = await import(src("registry.ts"));
  const { runRunnerCommand, RUNNER_COMMANDS } = await import(src("cli.ts"));
  const before = registry.resolveRunnerRegistry().names;
  registry.registerRunnerCommand({
    source: "echo-test-extension",
    name: "registry-echo",
    command: () => 7,
    help: { summary: "answers the seam's dispatch door with its exit code", family: "tooling" },
  });
  const resolved = registry.resolveRunnerRegistry();
  assert.deepEqual(resolved.names.slice(0, before.length), before, "the shipped names keep their order ahead of extensions");
  assert.deepEqual(resolved.names.slice(before.length), ["registry-echo"], "the extension appends exactly one name");
  assert.equal(typeof RUNNER_COMMANDS["registry-echo"], "undefined", "the shipped table itself never moves");
  assert.equal(await runRunnerCommand("registry-echo", []), 7, "the seam's dispatch answers the registered command");
});

test("a registration colliding with a shipped command is a typed refusal naming both owners", async () => {
  const registry = await import(src("registry.ts"));
  assert.throws(
    () =>
      registry.registerRunnerCommand({
        source: "shimmy-extension",
        name: "ceremony",
        command: () => 0,
        help: { summary: "shadows a shipped subcommand", family: "tooling" },
      }),
    (error) => {
      assert.match(String(error), /REGISTRY REFUSAL — command-name collision/u, "the typed refusal prefix");
      assert.match(String(error), /"ceremony" is owned by the shipped dispatch table/u, "the shipped owner is named first");
      assert.match(String(error), /shimmy-extension/u, "the registering source is named");
      return true;
    },
    "shipped commands cannot be shadowed",
  );
});

test("a registration colliding with a registered command names both owners", async () => {
  const registry = await import(src("registry.ts"));
  registry.registerRunnerCommand({
    source: "first-extension",
    name: "registry-first",
    command: () => 0,
    help: { summary: "owns its name first", family: "tooling" },
  });
  assert.throws(
    () =>
      registry.registerRunnerCommand({
        source: "second-extension",
        name: "registry-first",
        command: () => 0,
        help: { summary: "shadows the first extension", family: "tooling" },
      }),
    (error) => {
      assert.match(String(error), /REGISTRY REFUSAL — command-name collision/u, "the typed refusal prefix");
      assert.match(String(error), /first-extension/u, "the owning extension is named");
      assert.match(String(error), /second-extension/u, "the refused source is named");
      return true;
    },
    "two extensions cannot share a name",
  );
});

test("a malformed registration is refused before any state moves", async () => {
  const registry = await import(src("registry.ts"));
  const names = registry.resolveRunnerRegistry().names.length;
  for (const spec of [
    { source: "broken-extension", name: "registry-broken", command: undefined, help: { summary: "no handler", family: "tooling" } },
    { source: "broken-extension", name: "REGISTRY broken", command: () => 0, help: { summary: "not kebab", family: "tooling" } },
    { source: "broken-extension", name: "registry-broken-2", command: () => 0, help: { summary: "", family: "tooling" } },
    { source: "broken-extension", name: "registry-broken-3", command: () => 0, help: { summary: "unknown family", family: "not-a-family" } },
    { source: "", name: "registry-broken-4", command: () => 0, help: { summary: "no source", family: "tooling" } },
  ]) {
    assert.throws(
      () => registry.registerRunnerCommand(spec),
      /REGISTRY REFUSAL — invalid registration/u,
      `the registration ${JSON.stringify(spec.name ?? spec)} is refused`,
    );
  }
  assert.equal(registry.resolveRunnerRegistry().names.length, names, "a refused registration composes nothing");
});

test("the dispatch door hands a registered command its own owner, so an extension never guesses", async () => {
  const registry = await import(src("registry.ts"));
  let seen = null;
  registry.registerRunnerCommand({
    source: "owner-context-extension",
    name: "registry-owner",
    command: (_args: unknown, context: { extension?: string } | undefined) => {
      seen = context?.extension ?? null;
      return 0;
    },
    help: { summary: "reads back the extension that owns the command", family: "tooling" },
  });
  assert.equal(await runOwner(), 0, "the registered command answers");
  async function runOwner() {
    return registry.runRunnerCommand("registry-owner", [], { feedback: null });
  }
  assert.deepEqual(seen, { name: "owner-context-extension", kind: "project" }, "the context names the registration's owner");
});
