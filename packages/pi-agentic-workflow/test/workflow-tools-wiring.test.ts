// workflow-tools-wiring.test.ts — issue #678: the host's call convention.
//
// `workflow-tools.test.mjs` drives the Pi-free seam (`spec.execute(params, cwd)`),
// which is not the seam that broke: the extension registered that spec object
// with `pi.registerTool` directly, while pi calls a tool as
// `execute(toolCallId, params, signal, onUpdate, ctx)`. The first argument — a
// string — arrived as `params`, so five of six tools threw their own
// `requireString` before spawning anything, and the sixth forwarded a non-path
// second argument as its cwd.
//
// This suite therefore calls every tool the way the host does, off the object
// the extension registers, so a future signature regression turns red here
// instead of shipping.
//
// Issue #696 added the other half of the same convention: the *result*. The
// Pi-free spec answers `{ text, structuredContent, isError }`, while pi's
// `AgentToolResult` carries the model-facing text as `content` and reserves
// `structuredContent` for programmatic callers — so a result passed through
// unchanged reached the model as empty. Every case here reads the model-facing
// channel the host reads.

import { after, test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { join } from "node:path";

const PKG_ROOT = path.resolve(import.meta.dirname, "..");

/** Every scratch dir this file creates, removed when the file finishes. */
const SCRATCH: string[] = [];
function scratchDir(prefix: string) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  SCRATCH.push(dir);
  return dir;
}
after(() => {
  for (const dir of SCRATCH) fs.rmSync(dir, { recursive: true, force: true });
});

/**
 * The tools exactly as the extension registers them. `hostTool` is the shipped
 * adapter's own translation (`src/extension/index.ts`), and the factory's
 * `toolRegistrar` seam is what that adapter passes to `pi.registerTool` — so a
 * recorder here observes the same objects a host receives.
 */
async function registeredTools(workflowTools: Record<string, unknown> = {}) {
  const [{ createExtension }, { hostTool }] = await Promise.all([
    import("../dist/extension/factory.js"),
    import("../dist/extension/index.js"),
  ]);
  const registered: any[] = [];
  createExtension({
    registrar: { registerCommand: () => {} },
    toolRegistrar: { registerTool: (tool: any) => registered.push(tool) },
    surface: () => ({}),
    skillsDir: join(PKG_ROOT, "skills"),
    agentDir: path.join(os.tmpdir(), "paw-wiring-agentdir"),
    hint: { shouldShow: () => false, markShown: () => {} },
    settings: () => {},
    workflowTools,
    toolShipping: hostTool,
  } as never);
  return registered;
}

/** A valid Envelope v2 fixture (the shape the sensor suite's makeValidEnv builds). */
function makeValidEnv() {
  return {
    skill: "workflow-status",
    state: "OK",
    summary: "ready",
    unit: { type: "feature", id: "62", issue: 233, branch: "feat/62" },
    phase: { current: "P1", total: 4, completed: 0 },
    pr: { number: null, url: null, state: "none", head_sha: "abc123def456", merge_ready: null, ci: "green" },
    gates: { verification: "green", review_pending: false, audit_pending: false },
    findings: { fix_now: [], issues_filed: [], untriaged: 0, decisions_recorded: 0 },
    blockers: [],
    dependencies: { unmet: [], build_order: [] },
    recommendations: { product_audit: false, reason: null },
    needs_input: null,
    next: { recommended: "/discover-repository-state", alternatives: [], tier: "strong" },
    detail: { repository_state: { status: "frozen", source_revision: "abc123" } },
  };
}

/** The arguments pi hands a tool, in pi's order. */
/**
 * The model-facing text of a host result: pi 1.6's `content` blocks, joined.
 * The spec-side `text` field is deliberately not read here — the adapter's job
 * is to stop that shape at the seam (issue #696).
 */
function hostText(result: any): string {
  const blocks = Array.isArray(result?.content) ? result.content : [];
  return blocks
    .filter((block: any) => block?.type === "text")
    .map((block: any) => block.text)
    .join("\n");
}

function hostCall(args: unknown, cwd: string) {
  const signal = new AbortController().signal;
  const ctx = { cwd, sessionManager: {}, ui: { notify: () => {} } };
  return ["call-01HX", args, signal, () => {}, ctx];
}

const ARGS_BY_TOOL: Record<string, any> = {
  agentic_workflow_status: {},
  agentic_workflow_diff_guard: { base: "HEAD" },
  agentic_workflow_phase_lint: { path: "docs/fix/678-deferred-tools-signature-bug/SPEC.md" },
  agentic_workflow_audit_pr_gate: {},
  agentic_workflow_snapshot_verify: { stage: "spec", unit: "678-deferred-tools-signature-bug" },
  doc_search: { query: "embedding precedence" },
  agentic_workflow_run: { subcommand: "setup-env", args: ["--check"] },
};

/** The message a tool throws when `params` is not the object it expects. */
const ARGUMENT_CHECK = "is required and must be a non-empty string";

// ---------------------------------------------------------------------------
// O4 — every registered tool answers the host's 5-arg call
// ---------------------------------------------------------------------------

test("every tool runs through the host's 5-arg convention", async () => {
  const registered = await registeredTools();
  assert.equal(registered.length, 7, "the seven deferred tools register");
  for (const tool of registered) {
    assert.equal(
      tool.execute.length,
      5,
      `${tool.name} must declare (toolCallId, params, signal, onUpdate, ctx), not (params, cwd)`,
    );
  }
});

test("every params-reading tool answers when the host calls it with the 5-arg convention", async () => {
  // The pre-fix failure was the argument check throwing before any spawn: a
  // correctly shaped call reached `requireString` with the toolCallId as
  // `params`. Each of the five is called here exactly as the host calls it.
  const project = scratchDir("paw-wiring-project-");
  const registered = await registeredTools({
    bin: () => "bun",
    spawnScript: () => Promise.resolve({ code: 0, stdout: "{}", stderr: "" }),
    runSensor: () => Promise.resolve({ ok: true, envelope: makeValidEnv() }),
  });
  const paramsReading = registered.filter((tool) => tool.name !== "agentic_workflow_status");
  assert.equal(paramsReading.length, 6, "six of the seven tools read params");
  for (const tool of paramsReading) {
    const result = await tool.execute(...hostCall(ARGS_BY_TOOL[tool.name], project));
    assert.equal(typeof result, "object", `${tool.name} resolved instead of throwing`);
    assert.ok(
      !hostText(result).includes(ARGUMENT_CHECK),
      `${tool.name} never answers "${ARGUMENT_CHECK}" for correctly shaped params`,
    );
  }
});

// ---------------------------------------------------------------------------
// O2 / O5 — the cwd is the one the host handed over
// ---------------------------------------------------------------------------

test("status: the host's ctx.cwd is the project the sensor samples", async () => {
  const calls: any[] = [];
  const project = scratchDir("paw-wiring-status-");
  const registered = await registeredTools({
    bin: () => "bun",
    runSensor: (cwd: string) => {
      calls.push(cwd);
      return Promise.resolve({ ok: true, envelope: makeValidEnv() });
    },
  });
  const status = registered.find((tool) => tool.name === "agentic_workflow_status");
  const result = await status.execute(...hostCall({}, project));
  assert.deepEqual(calls, [project], "the sensor samples the cwd the host handed over");
  assert.notEqual(calls[0], process.cwd(), "and never the process cwd as a stand-in");
  assert.equal(result.isError, undefined);
});

test("a gate tool spawns in the host's ctx.cwd", async () => {
  const requests: any[] = [];
  const project = scratchDir("paw-wiring-gate-");
  const registered = await registeredTools({
    bin: () => "bun",
    spawnScript: (request: any) => {
      requests.push(request);
      return Promise.resolve({ code: 0, stdout: JSON.stringify({ lines: 0, files: 0, additions: 0, deletions: 0, maxLines: 400, maxFiles: 10, breach: false, base: "HEAD" }), stderr: "" });
    },
  });
  const guard = registered.find((tool) => tool.name === "agentic_workflow_diff_guard");
  await guard.execute(...hostCall({ base: "HEAD" }, project));
  assert.equal(requests.length, 1, "the gate spawned once");
  assert.equal(requests[0].cwd, project, "the spawn cwd is the host's ctx.cwd");
});

test("agentic_workflow_run answers the issue's quoted reproducer", async () => {
  const requests: any[] = [];
  const project = scratchDir("paw-wiring-run-");
  const registered = await registeredTools({
    bin: () => "bun",
    spawnScript: (request: any) => {
      requests.push(request);
      return Promise.resolve({ code: 0, stdout: "setup-env: ok\n", stderr: "" });
    },
  });
  const runner = registered.find((tool) => tool.name === "agentic_workflow_run");
  const result = await runner.execute(...hostCall({ subcommand: "setup-env", args: ["--check"] }, project));
  assert.equal(requests.length, 1, "the subcommand spawned once");
  const { subcommand, stdout, stderr, exitCode } = result.structuredContent;
  assert.deepEqual(
    { subcommand, stdout, stderr, exitCode },
    { subcommand: "setup-env", stdout: "setup-env: ok\n", stderr: "", exitCode: 0 },
    "the call answers `{ subcommand, stdout, stderr, exitCode }`",
  );
  assert.ok(!hostText(result).includes(ARGUMENT_CHECK), "the argument check never fires on shaped params");
  // Issue #696 AC5: the model-facing half of the result is pi's `content`, and it
  // carries the command's own output — the envelope a session asks for.
  assert.deepEqual(result.content, [{ type: "text", text: "setup-env: ok" }], "the host's content carries the command's stdout");
  assert.equal(result.isError, undefined, "a clean exit is not an error result");
});

test("every tool answers the host's result convention, not the spec's", async () => {
  // The failure this pins: the adapter translated the call and passed the result
  // through, so `{ text, structuredContent }` reached a host that reads
  // `content` — the command ran, printed its envelope, and the session saw an
  // empty tool result.
  const project = scratchDir("paw-wiring-result-");
  const registered = await registeredTools({
    bin: () => "bun",
    spawnScript: () => Promise.resolve({ code: 0, stdout: "print me", stderr: "" }),
    runSensor: () => Promise.resolve({ ok: true, envelope: makeValidEnv() }),
  });
  for (const tool of registered) {
    const result = await tool.execute(...hostCall(ARGS_BY_TOOL[tool.name], project));
    assert.ok(Array.isArray(result.content), `${tool.name} answers pi's \`content\` array`);
    assert.equal(result.text, undefined, `${tool.name} does not leak the spec's \`text\` field to the host`);
    assert.ok(hostText(result).length > 0, `${tool.name} says something to the model`);
    assert.notEqual(result.details, undefined, `${tool.name} keeps its structured half as \`details\``);
  }
});

test("a non-zero exit stays an error result with its output", async () => {
  const project = scratchDir("paw-wiring-result-error-");
  const registered = await registeredTools({
    bin: () => "bun",
    spawnScript: () => Promise.resolve({ code: 2, stdout: "", stderr: "runner: refused\n" }),
  });
  const runner = registered.find((tool) => tool.name === "agentic_workflow_run");
  const result = await runner.execute(...hostCall({ subcommand: "needs-input", args: [] }, project));
  assert.equal(result.isError, true);
  assert.deepEqual(result.content, [{ type: "text", text: "runner: refused" }], "the refusal text reaches the model");
  assert.equal(result.structuredContent?.exitCode, 2);
});
