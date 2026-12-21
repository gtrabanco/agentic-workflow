#!/usr/bin/env node
// test-obligation: protects=packages/pi-agentic-workflow/src/guards/relay-complete.ts,packages/pi-agentic-workflow/src/extension/index.ts obligations=contract,failure-path,boundary

/**
 * relay-complete-guard.test.mjs — the Complete-transition packet gate (issue
 * #1016).
 *
 * The defect this closes: a relay leg could write `State: Complete` into
 * `.agentic-workflow/relays/<slug>/status.md` with no PR and no current review
 * receipt, and nothing in the leg's execution path ran `relay check` — the
 * detection existed and was invoked only by a later manual audit. The guard
 * runs the existing packet fault set at the write/edit that would leave
 * `State: Complete` and refuses it with the existing fault wording.
 *
 * Two layers of certainty: the guard module itself (write + edit derivation)
 * and the shipped extension's `tool_call` handler, because a guard nothing
 * calls is a decoy.
 */

import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { relayCompleteGuard } from "../dist/guards/relay-complete.js";

const SLUG = "1016-toy-relay";
const PACKET = `.agentic-workflow/relays/${SLUG}`;
const STATUS = `${PACKET}/status.md`;
const SHA = "0123456789abcdef0123456789abcdef01234567";

const scratchDirs: string[] = [];

function project({ baton }: { baton?: string } = {}) {
  const root = mkdtempSync(join(tmpdir(), "paw-relay-complete-"));
  const cwd = join(root, "repo");
  const agentDir = join(root, "agent");
  for (const dir of [cwd, agentDir, join(cwd, ".pi"), join(cwd, PACKET), join(cwd, "docs", "fix", SLUG)]) {
    mkdirSync(dir, { recursive: true });
  }
  writeFileSync(join(cwd, "docs", "fix", SLUG, "SPEC.md"), `# 1016 — ${SLUG}\n`);
  writeFileSync(join(cwd, PACKET, "charter.md"), `# Charter — 1016\n\nGoal: docs/fix/${SLUG}/SPEC.md\n`);
  writeFileSync(
    join(cwd, PACKET, "status.md"),
    baton ??
      `# Baton — ${SLUG}\n\nState: Active\nLegs: 3 → 4\nPhase: done\nReview: pending\nBlockers: none\n`,
  );
  writeFileSync(join(cwd, PACKET, "log.md"), "# Relay log\n\n## Leg 3\n\n- phase done\n");
  scratchDirs.push(root);
  return { root, cwd, agentDir };
}

const activeBaton = () =>
  `# Baton — ${SLUG}\n\nState: Active\nLegs: 3 → 4\nPhase: done\nReview: pending\nBlockers: none\n`;
const completeBaton = (review: string): string =>
  `# Baton — ${SLUG}\n\nState: Complete\nLegs: 3 → 4\nPhase: done\nReview: ${review}\nBlockers: none\n`;

const writeCall = (fixture: any, content: string, path: string = STATUS) => ({
  toolName: "write",
  path,
  workspace: fixture.cwd,
  content,
  current: null,
});

/* ---------------------------------------------------- the guard's decision */

test("G1 — a write leaving State: Complete with a coherence verdict is refused with the existing receipt fault", () => {
  const fixture = project();
  try {
    const decision = relayCompleteGuard(
      writeCall(fixture, completeBaton("attempted 2 of at most 3 — **APPROVED** at " + SHA)),
    ) as Record<string, any>;
    assert.equal(decision.block, true, JSON.stringify(decision));
    assert.match(decision.reason, /a Complete verdict carries no current review receipt/);
    assert.match(decision.reason, /coherence verdict is evidence, not a receipt/);
    assert.match(decision.reason, new RegExp(`runner relay check ${SLUG}`), "the refusal names the repair command");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("G2 — a write leaving State: Complete with a current receipt passes", () => {
  const fixture = project();
  try {
    const decision = relayCompleteGuard(
      writeCall(fixture, completeBaton(`receipt current at ${SHA} · pr https://github.com/o/r/pull/1016`)),
    );
    assert.deepEqual(decision, { block: false });
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("G3 — an Active baton write is never asked", () => {
  const fixture = project();
  try {
    assert.deepEqual(relayCompleteGuard(writeCall(fixture, activeBaton())), { block: false });
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("G4 — an edit whose result leaves State: Complete with a fault is refused; an unapplicable edit passes to the edit tool", () => {
  const fixture = project();
  try {
    const blocked = relayCompleteGuard({
      toolName: "edit",
      path: STATUS,
      workspace: fixture.cwd,
      current: activeBaton(),
      edits: [
        { oldText: "State: Active", newText: "State: Complete" },
        { oldText: "Review: pending", newText: `Review: attempted 1 — **APPROVED** at ${SHA}` },
      ],
    } as never) as Record<string, any>;
    assert.equal(blocked.block, true, JSON.stringify(blocked));
    assert.match(blocked.reason, /a Complete verdict carries no current review receipt/);

    const unapplicable = relayCompleteGuard({
      toolName: "edit",
      path: STATUS,
      workspace: fixture.cwd,
      current: activeBaton(),
      edits: [{ oldText: "text that is not there", newText: "State: Complete" }],
    } as never);
    assert.deepEqual(unapplicable, { block: false }, "a failed match is the edit tool's refusal, not this guard's");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("G5 — a write outside the packet's status.md is never inspected", () => {
  const fixture = project();
  try {
    assert.deepEqual(
      relayCompleteGuard(writeCall(fixture, completeBaton("attempted 1"), "docs/fix/1016-toy-relay/SPEC.md")),
      { block: false },
    );
    assert.deepEqual(
      relayCompleteGuard(writeCall(fixture, completeBaton("attempted 1"), `${PACKET}/log.md`)),
      { block: false },
    );
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

/* -------------------------------------------------------- shipped handler */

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
      on: (type: string, handler: (payload: any, ctx: any) => any) => handlers.set(type, handler),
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

test("G6 — the shipped tool_call handler blocks the transition write and leaves an ordinary read untouched", async () => {
  const fixture = project();
  try {
    const entry = await shippedEntry(fixture);
    const call = {
      toolName: "write",
      input: {
        path: STATUS,
        content: completeBaton("attempted 2 of at most 3 — **APPROVED** at " + SHA),
      },
    };
    const result: any = await entry.handlers.get("tool_call")!(call, context(fixture.cwd));
    assert.equal(result?.block, true, JSON.stringify(result));
    assert.match(result.reason, /a Complete verdict carries no current review receipt/);
    assert.match(result.reason, new RegExp(`runner relay check ${SLUG}`));

    const read: any = await entry.handlers.get("tool_call")!(
      { toolName: "read", input: { path: STATUS } },
      context(fixture.cwd),
    );
    assert.equal(read?.block ?? false, false, "a read is not a transition");
    assert.equal(readFileSync(join(fixture.cwd, STATUS), "utf8").startsWith("# Baton"), true, "the guard writes nothing");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test.after(() => {
  for (const dir of scratchDirs) rmSync(dir, { recursive: true, force: true });
});
