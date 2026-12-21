// test-obligation: protects=packages/agentic-workflow/bin/agentic-workflow.ts,packages/agentic-workflow/src/runner/runner-commands.ts obligations=contract,failure-path,boundary

/**
 * cli.seam.test.mjs — the in-process CLI dispatch seam and lazy bin loading
 * (issue #1008 B1/B2).
 *
 * The obligation this suite covers: a caller (a suite or a programmatic
 * embedder) can invoke the exact CLI boundary in-process — same argv grammar,
 * same exit code, same stdout/stderr bytes — without spawning a child or
 * terminating the host process. A runner command's module loads only when that
 * command is actually dispatched, while the closed command table, order and
 * help/enumeration contracts stay unchanged.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const BIN = fileURLToPath(new URL("../bin/agentic-workflow.ts", import.meta.url));

function capture() {
  const out: string[] = [];
  const err: string[] = [];
  return {
    io: {
      stdout: { write: (chunk: unknown) => { out.push(String(chunk)); return true; } },
      stderr: { write: (chunk: unknown) => { err.push(String(chunk)); return true; } },
    },
    out: () => out.join(""),
    err: () => err.join(""),
  };
}

test("run(argv, io) returns the exit code and routes the refusal through the captured io", async () => {
  const { run } = await import(BIN);
  const sink = capture();
  const code = await run(["invented-command"], sink.io);
  assert.equal(code, 2, "the closed-world refusal keeps its exit contract");
  assert.match(sink.err(), /^EDIT REFUSAL — Unknown service: invented-command/u);
  assert.equal(sink.out(), "", "a refusal writes no machine receipt to stdout");
});

test("run(argv, io) captures a successful command's stdout without touching the process stdout", async () => {
  const { run } = await import(BIN);
  const sink = capture();
  const code = await run(["help"], sink.io);
  assert.equal(code, 0, "help is a question, never a failure");
  assert.match(sink.out(), /agentic-workflow — the universal CLI's own grammar/u);
  assert.equal(sink.err(), "");
});

test("a lazy runner command resolves through the in-process seam and answers its own block", async () => {
  const { run } = await import(BIN);
  const sink = capture();
  const code = await run(["phase-lint", "--help"], sink.io);
  assert.equal(code, 0);
  assert.match(sink.out(), /agentic-workflow phase-lint/u);
  assert.equal(sink.err(), "");
});

test("the runner command table is lazy: no subcommand module is imported statically", () => {
  const source = readFileSync(new URL("../src/runner/runner-commands.ts", import.meta.url), "utf8");
  const statics = [...source.matchAll(/^import .* from "([^"]+)";$/gmu)].map((match) => match[1]);
  assert.deepEqual(statics, ["node:perf_hooks"], "only the timing helper is imported eagerly");
  assert.match(source, /lazy\(\(\) => import\(/u, "every table entry loads its module on dispatch");
});

test("every shipped runner handler keeps the Function shape the registry seam contracts", async () => {
  const { RUNNER_COMMANDS } = await import("../src/runner/cli.ts");
  for (const [name, handler] of Object.entries(RUNNER_COMMANDS)) {
    assert.equal(typeof handler, "function", `${name} resolves to a handler function`);
  }
  const source = readFileSync(new URL("../src/runner/runner-commands.ts", import.meta.url), "utf8");
  assert.match(source, /export const RUNNER_COMMANDS[^\n]* = Object\.freeze\(\{/u, "the table stays frozen");
});
