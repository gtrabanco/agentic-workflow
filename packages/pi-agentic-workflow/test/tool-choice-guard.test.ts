// tool-choice-guard.test.ts — the command-time carrier (issue #610).
//
// Two layers of certainty, in the order they can rot:
//
//   * the decision module (`dist/guards/tool-choice.js`), driven with injected
//     availability and config — every posture, both directions, no session;
//   * the shipped entry (`dist/extension/index.js`), driven through the real
//     `tool_call` handler, because a carrier nothing calls is a decoy. The
//     availability answer is controlled by pointing `PATH` at a scratch bin
//     directory holding stubs, so the same case proves "preferred tool present →
//     enforced" and "preferred tool absent → stood down" on any machine.
//
// Cases are named `F<n>` so the unit doc's obligation rows cite them.

import assert from "node:assert/strict";
import { chmodSync, mkdirSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { enforceToolChoice } from "@gtrabanco/pi-core/guards/tool-choice";
import { DEFAULT_TOOL_CHOICE } from "@gtrabanco/pi-core/config/types";

const BOTH = { rg: true, bun: true };
const NONE = { rg: false, bun: false };
const BLOCK = { ...DEFAULT_TOOL_CHOICE };

/* ── the decision module ─────────────────────────────────────────────── */

test("F20 — a grep-as-search command is blocked and the reason names the rg equivalent", () => {
  const decision = enforceToolChoice("grep -n 'x' file", { config: BLOCK, availability: BOTH });
  assert.equal(decision.block, true);
  assert.match(decision.reason as string, /rg -n 'x' file/);
  assert.match(decision.reason as string, /AGENTS\.md/);
  assert.equal(decision.command, undefined, "a block never carries a rewritten command");
});

test("F21 — a node-as-default command is blocked with the bun equivalent, and several violations are summarised", () => {
  const single = enforceToolChoice("node -e 'console.log(1)'", { config: BLOCK, availability: BOTH });
  assert.equal(single.block, true);
  assert.match(single.reason as string, /bun -e 'console\.log\(1\)'/);
  const several = enforceToolChoice("node -p '1' && grep -n x file", { config: BLOCK, availability: BOTH });
  assert.equal(several.block, true);
  assert.match(several.reason as string, /1 more in this command/);
});

test("F22 — sanctioned forms and filters pass untouched in block mode", () => {
  const commands = [
    "node --test tests/x.test.mjs",
    "node scripts/run-root-suite.ts --jobs 1",
    "rg -l foo . | grep -v bar",
    "ls -la && git status --porcelain",
  ];
  for (const command of commands) {
    assert.deepEqual(enforceToolChoice(command, { config: BLOCK, availability: BOTH }), { block: false }, command);
  }
});

test("F23 — rewrite mode forwards when the translation is exact and blocks when it is not", () => {
  const rewritten = enforceToolChoice("cd /repo && grep -rn 'x' scripts/ | head -5", {
    config: { enabled: true, mode: "rewrite" },
    availability: BOTH,
  });
  assert.equal(rewritten.block, false);
  assert.equal(rewritten.command, "cd /repo && rg -n 'x' scripts/ | head -5");
  const nodeRewrite = enforceToolChoice("node -p '1'", { config: { enabled: true, mode: "rewrite" }, availability: BOTH });
  assert.equal(nodeRewrite.command, "bun -p '1'");
  const refused = enforceToolChoice("grep --exclude-from=list -n x .", {
    config: { enabled: true, mode: "rewrite" },
    availability: BOTH,
  });
  assert.equal(refused.block, true, "an inexact translation is never run as a different command");
  assert.match(refused.reason as string, /adjust/i);
});

test("F24 — a missing preferred tool stands the carrier down for that class only", () => {
  assert.deepEqual(enforceToolChoice("grep -n 'x' file", { config: BLOCK, availability: { rg: false, bun: true } }), {
    block: false,
  });
  assert.equal(enforceToolChoice("node -e '1'", { config: BLOCK, availability: { rg: false, bun: true } }).block, true);
  assert.equal(enforceToolChoice("node -e '1'", { config: BLOCK, availability: { rg: true, bun: false } }).block, false);
  assert.equal(enforceToolChoice("grep -n 'x' file", { config: BLOCK, availability: { rg: true, bun: false } }).block, true);
  assert.deepEqual(enforceToolChoice("grep -n 'x' file && node -e '1'", { config: BLOCK, availability: NONE }), {
    block: false,
  });
});

test("F25 — a disabled carrier, and a command that is not a command, pass untouched", () => {
  const disabled = { enabled: false, mode: "block" } as never;
  assert.deepEqual(enforceToolChoice("grep -n 'x' file", { config: disabled, availability: BOTH }), { block: false });
  assert.deepEqual(enforceToolChoice("", { config: BLOCK, availability: BOTH }), { block: false });
  assert.deepEqual(enforceToolChoice("grep -n 'unterminated", { config: BLOCK, availability: BOTH }), { block: false });
  assert.deepEqual(enforceToolChoice("grep -n 'x' file", { availability: BOTH }), enforceToolChoice("grep -n 'x' file", { config: DEFAULT_TOOL_CHOICE, availability: BOTH }), "an absent config means the shipped default");
});

test("D1 — the allow disposition stands the carrier down for every violation", () => {
  for (const command of ["grep -n 'x' file", "node -e 'console.log(1)'", "grep -rn 'x' . && node -p 1"]) {
    assert.deepEqual(enforceToolChoice(command, { config: BLOCK, availability: BOTH, disposition: "allow" }), { block: false }, command);
  }
});

test("D2 — deny keeps the teaching block and ask answers as deny where no question path exists", () => {
  const denied = enforceToolChoice("grep -n 'x' file", { config: BLOCK, availability: BOTH, disposition: "deny" });
  const asked = enforceToolChoice("grep -n 'x' file", { config: BLOCK, availability: BOTH, disposition: "ask" });
  assert.equal(denied.block, true);
  assert.deepEqual(asked, denied, "this guard cannot ask, so `ask` is `deny` (documented in CONFIG.md)");
  assert.equal(enforceToolChoice("grep -n 'x' file", { config: BLOCK, availability: BOTH }).block, true, "an absent disposition is the shipped decision");
});

/* ── the shipped entry ───────────────────────────────────────────────── */

function piDouble() {
  const handlers = new Map();
  return {
    handlers,
    api: {
      registerCommand: () => {},
      sendUserMessage: () => {},
      setModel: async () => true,
      getThinkingLevel: () => "medium",
      setThinkingLevel: () => {},
      on: (type: string, handler: any) => handlers.set(type, handler),
    },
  };
}

function context(cwd: string) {
  return {
    cwd,
    model: { provider: "anthropic", id: "claude-sonnet-4-5" },
    isIdle: () => true,
    isProjectTrusted: () => true,
    hasUI: false,
    ui: { notify: () => {}, select: () => undefined, input: () => undefined, confirm: () => false },
    modelRegistry: { find: () => undefined, hasConfiguredAuth: () => false, getAll: () => [] },
  };
}

/** A scratch project: a cwd, an isolated agent dir and a `PATH` we control. */
function scratch(name: string, { tools = ["rg", "bun"], config, baseConfig }: Record<string, any> = {}) {
  const root = mkdtempSync(join(tmpdir(), `paw-tool-choice-${name}-`));
  const cwd = join(root, "repo");
  const agentDir = join(root, "agent");
  const bin = join(root, "bin");
  for (const dir of [cwd, agentDir, bin, join(cwd, ".pi")]) mkdirSync(dir, { recursive: true });
  for (const tool of tools) {
    const stub = join(bin, tool);
    writeFileSync(stub, "#!/bin/sh\nexit 0\n");
    chmodSync(stub, 0o755);
  }
  if (config !== undefined) writeFileSync(join(cwd, ".pi", "pi-agentic-workflow.json"), JSON.stringify(config));
  // Issue #626: the disposition lives in the base file's `guard` section.
  if (baseConfig !== undefined) writeFileSync(join(cwd, ".pi", "agentic-workflow.json"), JSON.stringify(baseConfig));
  return { root, cwd, agentDir, bin };
}

async function shippedEntry(project: any) {
  const previousAgentDir = process.env.PI_CODING_AGENT_DIR;
  const previousPath = process.env.PATH;
  process.env.PI_CODING_AGENT_DIR = project.agentDir;
  process.env.PATH = project.bin;
  try {
    const { default: extension } = await import("../dist/extension/index.js");
    const double = piDouble();
    extension(double.api as never);
    return double;
  } finally {
    if (previousAgentDir === undefined) delete process.env.PI_CODING_AGENT_DIR;
    else process.env.PI_CODING_AGENT_DIR = previousAgentDir;
    process.env.PATH = previousPath;
  }
}

/**
 * Call the shipped handler with the project's own `PATH` in place, since the
 * availability answer is resolved on first use (the doctor's resolver, never a
 * second probe).
 */
async function callInProcess(project: any, entry: any, event: any) {
  const previousPath = process.env.PATH;
  process.env.PATH = project.bin;
  try {
    return await entry.handlers.get("tool_call")(event, context(project.cwd));
  } finally {
    process.env.PATH = previousPath;
  }
}

test("F26 — the shipped handler refuses a default-tool command and leaves sanctioned forms alone", async () => {
  const project = scratch("block");
  try {
    const entry = await shippedEntry(project);
    const grepCall = { toolName: "bash", input: { command: "grep -n 'x' README.md" } };
    const blocked = await callInProcess(project, entry, grepCall);
    assert.equal(blocked.block, true);
    assert.match(blocked.reason, /rg -n 'x' README.md/);
    assert.equal(grepCall.input.command, "grep -n 'x' README.md", "a block never mutates the call it refused");

    const node = await callInProcess(project, entry, { toolName: "bash", input: { command: "node -e '1'" } });
    assert.equal(node.block, true);
    assert.match(node.reason, /bun -e '1'/);

    const sanctioned = await callInProcess(project, entry, { toolName: "bash", input: { command: "node --test tests/x.test.mjs" } });
    assert.equal(sanctioned?.block ?? false, false);
    const read = await callInProcess(project, entry, { toolName: "read", input: { path: "README.md" } });
    assert.equal(read?.block ?? false, false, "a non-bash tool is never judged by the carrier");
  } finally {
    rmSync(project.root, { recursive: true, force: true });
  }
});

test("F27 — the shipped handler rewrites in place when the posture says rewrite", async () => {
  const project = scratch("rewrite", { config: { toolChoice: { mode: "rewrite" } } });
  try {
    const entry = await shippedEntry(project);
    const call = { toolName: "bash", input: { command: "grep -rn 'x' scripts/ | head -3" } };
    const decision = await callInProcess(project, entry, call);
    assert.equal(decision?.block ?? false, false);
    assert.equal(call.input.command, "rg -n 'x' scripts/ | head -3");
  } finally {
    rmSync(project.root, { recursive: true, force: true });
  }
});

test("F28 — the shipped handler stands down when the preferred tool is absent or the key is off", async () => {
  const absent = scratch("absent", { tools: [] });
  const off = scratch("off", { config: { toolChoice: { enabled: false } } });
  try {
    for (const project of [absent, off]) {
      const entry = await shippedEntry(project);
      const call = { toolName: "bash", input: { command: "grep -n 'x' README.md" } };
      const decision = await callInProcess(project, entry, call);
      assert.equal(decision?.block ?? false, false, project.cwd);
      assert.equal(call.input.command, "grep -n 'x' README.md");
    }
  } finally {
    rmSync(absent.root, { recursive: true, force: true });
    rmSync(off.root, { recursive: true, force: true });
  }
});

test("F29 — the shipped handler reads the disposition from the base file's guard section", async () => {
  const allowed = scratch("guard-allow", { baseConfig: { guard: { toolChoice: { mode: "allow" } } } });
  const denied = scratch("guard-deny", { baseConfig: { guard: { toolChoice: { mode: "deny" } } } });
  try {
    for (const [project, expected] of [[allowed, false], [denied, true]] as Array<[any, boolean]>) {
      const entry = await shippedEntry(project);
      const call = { toolName: "bash", input: { command: "grep -n 'x' README.md" } };
      const decision = await callInProcess(project, entry, call);
      assert.equal(decision?.block ?? false, expected, project.cwd);
    }
  } finally {
    rmSync(allowed.root, { recursive: true, force: true });
    rmSync(denied.root, { recursive: true, force: true });
  }
});

test("F30 — the shipped handler names no scripts path from a cwd without it", async () => {
  // Issue #696's third trap: from a consumer project the repair pointed into a
  // `scripts/` tree that only exists in this repository's authoring checkout.
  const project = scratch("no-scripts");
  try {
    const entry = await shippedEntry(project);
    const decision = await callInProcess(project, entry, { toolName: "bash", input: { command: "node scripts/batch-scheduler.mjs" } });
    assert.equal(decision.block, true, "the runtime choice is still refused");
    assert.doesNotMatch(decision.reason, /scripts\/batch-scheduler\.mjs/u, "the reason names no path the project lacks");
    assert.match(decision.reason, /agentic_workflow_run/u, "it points at the pi tool surface instead");
  } finally {
    rmSync(project.root, { recursive: true, force: true });
  }
});

test("F31 — the shipped handler keeps the path when the project has it", async () => {
  const project = scratch("has-scripts");
  try {
    mkdirSync(join(project.cwd, "scripts"), { recursive: true });
    writeFileSync(join(project.cwd, "scripts", "batch-scheduler.mjs"), "// project-local\n");
    const entry = await shippedEntry(project);
    const decision = await callInProcess(project, entry, { toolName: "bash", input: { command: "node scripts/batch-scheduler.mjs" } });
    assert.equal(decision.block, true);
    assert.match(decision.reason, /bun scripts\/batch-scheduler\.mjs/u, "the authoring checkout keeps today's repair");
  } finally {
    rmSync(project.root, { recursive: true, force: true });
  }
});
