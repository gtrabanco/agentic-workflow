#!/usr/bin/env node
// test-obligation: protects=packages/pi-agentic-workflow/src/extension/index.ts,packages/pi-agentic-workflow/src/extension/factory.ts obligations=contract,failure-path,boundary,determinism

/**
 * relay-bash-guard-wiring.test.ts — the shipped extension's half of issue #1037
 * (S1/S2/S5, obligations O3, O6, O7, plus the cheap-path and order duties).
 *
 * The guards are unit-tested beside their modules; a guard nothing calls is a
 * decoy. This suite drives the shipped `tool_call` handler and the shipped
 * `agent_before_settle` handler: the L1 write/edit guard still runs first, the
 * L2 bash branch refuses a direct write to a packet document naming the repair,
 * a non-packet command pays no filter, and a settle audits the packet's
 * documents once and records a finding without stopping the lane.
 *
 * Written red-first (IR4): the wiring does not exist when this suite lands.
 */

import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const SLUG = "1037-toy-packet";
const PACKET = `.agentic-workflow/relays/${SLUG}`;
const STATUS = `${PACKET}/status.md`;
const CHARTER = `${PACKET}/charter.md`;
const LOG = `${PACKET}/log.md`;

const scratchDirs: string[] = [];

function project() {
  const root = mkdtempSync(join(tmpdir(), "paw-relay-bash-guard-"));
  const cwd = join(root, "repo");
  const agentDir = join(root, "agent");
  for (const dir of [cwd, agentDir, join(cwd, ".pi"), join(cwd, PACKET), join(cwd, "docs", "fix", SLUG)]) {
    mkdirSync(dir, { recursive: true });
  }
  writeFileSync(join(cwd, "docs", "fix", SLUG, "SPEC.md"), `# 1037 — ${SLUG}\n`);
  writeFileSync(join(cwd, PACKET, "charter.md"), `# Charter — 1037\n\nGoal: docs/fix/${SLUG}/SPEC.md\n`);
  writeFileSync(
    join(cwd, PACKET, "status.md"),
    `# Baton — ${SLUG}\n\nState: Active\nLegs: 1 → 2\nPhase: P1\nReview: pending\nBlockers: none\n`,
  );
  writeFileSync(join(cwd, PACKET, "log.md"), "# Relay log\n\n## Leg 1\n\n- seeded\n");
  scratchDirs.push(root);
  return { root, cwd, agentDir };
}

function piDouble() {
  const handlers = new Map<string, (payload: any, ctx: any) => any>();
  return {
    handlers,
    api: {
      registerCommand: () => {},
      sendUserMessage: () => {},
      setModel: async () => true,
      getThinkingLevel: () => "medium",
      setThinkingLevel: () => {},
      on: (type: string, handler: (payload: any, ctx: any) => any) => {
        const existing = handlers.get(type);
        handlers.set(type, existing ? (e: any, c: any) => existing(e, c) ?? handler(e, c) : handler);
      },
    },
  };
}

function context(cwd: string) {
  return {
    cwd,
    model: { provider: "nan", id: "deepseek-v4-flash" },
    isIdle: () => true,
    isProjectTrusted: () => true,
    hasUI: false,
    ui: { notify: () => {}, select: () => undefined, input: () => undefined, confirm: () => false },
    modelRegistry: { find: () => undefined, hasConfiguredAuth: () => false, getAll: () => [] },
  };
}

async function shippedEntry(fixture: { agentDir: string }) {
  const previousAgentDir = process.env.PI_CODING_AGENT_DIR;
  process.env.PI_CODING_AGENT_DIR = fixture.agentDir;
  try {
    const { default: extension } = await import("../dist/extension/index.js");
    const double = piDouble();
    extension(double.api as never);
    return double;
  } finally {
    if (previousAgentDir === undefined) delete process.env.PI_CODING_AGENT_DIR;
    else process.env.PI_CODING_AGENT_DIR = previousAgentDir;
  }
}

/* ------------------------------------------------- S1/S2 — the bash branch */

test("W1 — the shipped tool_call handler refuses a bash direct-write to a packet document, naming the repair", async () => {
  const fixture = project();
  try {
    const entry = await shippedEntry(fixture);
    const result: any = await entry.handlers.get("tool_call")!(
      { toolName: "bash", input: { command: `sed -i 's/State: Active/State: Complete/' ${STATUS}` } },
      context(fixture.cwd),
    );
    assert.equal(result?.block, true, JSON.stringify(result));
    assert.match(result.reason, new RegExp(`runner relay check ${SLUG}`), "the refusal names the repair command");
    assert.equal(readFileSync(join(fixture.cwd, STATUS), "utf8").includes("State: Active"), true, "the guard writes nothing");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("W2 — a non-packet bash command pays no filter: `echo hi` runs untouched", async () => {
  const fixture = project();
  try {
    const entry = await shippedEntry(fixture);
    const result: any = await entry.handlers.get("tool_call")!(
      { toolName: "bash", input: { command: "echo hi" } },
      context(fixture.cwd),
    );
    assert.equal(result?.block ?? false, false, JSON.stringify(result ?? {}));
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("W3 — a bash read of a packet document never triggers the L2 filter", async () => {
  const fixture = project();
  try {
    const entry = await shippedEntry(fixture);
    for (const command of [`cat ${STATUS}`, `rg Complete ${LOG}`, `ls ${PACKET}`]) {
      const result: any = await entry.handlers.get("tool_call")!(
        { toolName: "bash", input: { command } },
        context(fixture.cwd),
      );
      assert.equal(result?.block ?? false, false, `${command}: ${JSON.stringify(result ?? {})}`);
    }
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("W4 — the L1 write/edit guard still runs before L2 on every call", async () => {
  const fixture = project();
  try {
    const entry = await shippedEntry(fixture);
    // An ordinary write to a non-packet path is untouched by both guards.
    const ok: any = await entry.handlers.get("tool_call")!(
      { toolName: "write", input: { path: `docs/fix/${SLUG}/notes.md`, content: "x\n" } },
      context(fixture.cwd),
    );
    assert.equal(ok?.block ?? false, false, "a non-packet write passes both guards");
    // A `Status: Complete` write with no receipt is still refused by L1.
    const refused: any = await entry.handlers.get("tool_call")!(
      {
        toolName: "write",
        input: {
          path: STATUS,
          content: `# Baton — ${SLUG}\n\nState: Complete\nLegs: 1 → 2\nReview: pending\nBlockers: none\n`,
        },
      },
      context(fixture.cwd),
    );
    assert.equal(refused?.block, true, JSON.stringify(refused));
    assert.match(refused.reason, /a Complete verdict carries no current review receipt/, "L1's fault wording is intact");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

/* --------------------------------------- S3/S4 — the settle boundary audit */

test("W5 — a settle with no packet change says nothing about the audit", async () => {
  const fixture = project();
  try {
    const entry = await shippedEntry(fixture);
    const settle = entry.handlers.get("agent_before_settle");
    assert.ok(settle !== undefined, "the shipped extension listens on agent_before_settle");
    const result: any = await settle!({}, context(fixture.cwd));
    assert.equal(result?.block ?? false, false, "a clean settle never blocks");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("W6 — a bash call that faults a packet document leaves the finding and the lane continues", async () => {
  const fixture = project();
  try {
    const entry = await shippedEntry(fixture);
    // The harness already observed the settle boundary snapshot at session start
    // (`session_start` and `session_shutdown` are the only listener hooks).
    await entry.handlers.get("session_start")?.({}, context(fixture.cwd));
    // A bash call the L2 filter does not recognize mutates the packet document.
    const call: any = await entry.handlers.get("tool_call")!(
      { toolName: "bash", input: { command: `printf 'State: Complete\\n' | tee ${STATUS} >/dev/null` } },
      context(fixture.cwd),
    );
    // The command was allowed by L2 (tee spelled with a redirect), so the
    // tool's own execution record lands on the accumulator.
    void call;
    await entry.handlers.get("tool_execution_end")?.({
      toolName: "bash",
      toolCallId: "tc-1",
      isError: false,
      durationMs: 4,
    }, context(fixture.cwd));
    const settle: any = await entry.handlers.get("agent_before_settle")?.({}, context(fixture.cwd));
    assert.notEqual(settle?.block, true, "the audit never blocks");
    assert.match(JSON.stringify(settle ?? {}), /undo/i, "the settle carries the derived undo/retry evidence");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

/* ------------------------------------------------- S5 — consent in writing */

test("W7 — the L2 refusal carries the question, its options and where the answer lands", async () => {
  const fixture = project();
  try {
    const entry = await shippedEntry(fixture);
    const result: any = await entry.handlers.get("tool_call")!(
      { toolName: "bash", input: { command: `echo x >> ${LOG}` } },
      context(fixture.cwd),
    );
    assert.equal(result?.block, true, JSON.stringify(result));
    assert.match(result.reason, /allow/i, "names the option that proceeds");
    assert.match(result.reason, /decline/i, "names the option that stops");
    assert.match(result.reason, /decisions\.md/, "names where the answer lands");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test.after(() => {
  for (const dir of scratchDirs) rmSync(dir, { recursive: true, force: true });
});
