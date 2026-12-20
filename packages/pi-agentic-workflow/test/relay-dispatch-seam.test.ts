// test-obligation: protects=packages/pi-agentic-workflow/src/extension/relay-dispatch-wiring.ts,packages/pi-agentic-workflow/src/routing/relay-dispatch.ts obligations=contract,failure-path,boundary
// relay-dispatch-seam.test.ts — the lane's dispatch seam (issue #863).
//
// The defect this suite freezes: the 859 relay resolved the leg tiers correctly
// and still dispatched legs 1 and 3 on the conductor's own model, because the
// reference reached the call only when the conductor copied it. Two sessions
// (`01a250aa` at bootstrap, `01a2511c` after a restart) started on the
// conductor's model instead of the execute tier.
//
// Two layers of certainty, in the order they can rot:
//
//   * the wiring module (`dist/extension/relay-dispatch-wiring.js`), driven with
//     an injected reader and catalog — every invariant, no session, no disk;
//   * the shipped entry (`dist/extension/index.js`), driven through the real
//     `tool_call` handler, because a seam nothing calls is a decoy.
//
// Cases are named `O<n>` so the unit doc's obligation rows cite them.

import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { createRelayDispatchWiring } from "../dist/extension/relay-dispatch-wiring.js";
import { RELAY_DISPATCH_TOOL } from "../dist/routing/relay-dispatch.js";

const SLUG = "863-toy-relay";
const PACKET = `.agentic-workflow/relays/${SLUG}`;
const EXECUTE_ROUTE = "execute-phase";
const REVIEW_ROUTE = "review-change";
const CHEAP = { model: "nan/deepseek-v4-flash", thinking: "off" };
const STRONG = { model: "anthropic/claude-opus-4-5", thinking: "high" };

const scratchDirs: string[] = [];

/** A scratch project: a cwd, an isolated agent dir, a packet and its baton. */
function project({ baton = "State: Active\nLegs: none → 1\nPhase: P1\n", config = {}, global }: { baton?: string | null; config?: Record<string, unknown>; global?: unknown } = {}) {
  const root = mkdtempSync(join(tmpdir(), "paw-relay-dispatch-"));
  const cwd = join(root, "repo");
  const agentDir = join(root, "agent");
  for (const dir of [cwd, agentDir, join(cwd, ".pi"), join(cwd, PACKET), join(cwd, "docs", "features", SLUG)]) {
    mkdirSync(dir, { recursive: true });
  }
  writeFileSync(join(cwd, "docs", "features", SLUG, "SPEC.md"), `# 863 — ${SLUG}\n\n## Tasks\n\n- P1 — toy\n`);
  writeFileSync(join(cwd, ".pi", "pi-agentic-workflow.json"), JSON.stringify(config));
  if (global !== undefined) writeFileSync(join(agentDir, "pi-agentic-workflow.json"), JSON.stringify(global));
  if (baton !== null) {
    mkdirSync(join(cwd, PACKET), { recursive: true });
    writeFileSync(join(cwd, PACKET, "status.md"), `# Baton — ${SLUG}\n\n${baton}`);
  }
  scratchDirs.push(root);
  return { root, cwd, agentDir };
}

/** Both routes configured, the shipped shape a conductor's project carries. */
const ROUTES = { commands: { [EXECUTE_ROUTE]: CHEAP, [REVIEW_ROUTE]: STRONG } };

type Fixture = { root: string; cwd: string; agentDir: string };

const wiringFor = (fixture: Fixture, overrides: Record<string, unknown> = {}) =>
  createRelayDispatchWiring({ agentDir: fixture.agentDir, ...overrides } as never);

const dispatch = (fixture: Fixture, input: Record<string, unknown> = {}) => ({
  toolName: RELAY_DISPATCH_TOOL,
  input: { packet: PACKET, leg: "1", ...input },
  cwd: fixture.cwd,
  projectTrusted: true,
});

/* ── the two frozen failures ─────────────────────────────────────────── */

test("O1 — a bootstrap leg dispatch carries the execute tier's reference", () => {
  const fixture = project({ config: ROUTES });
  try {
    const decision = wiringFor(fixture).onToolCall(dispatch(fixture));
    assert.equal(decision.kind, "fill", JSON.stringify(decision));
    assert.deepEqual(decision.patch, { model: CHEAP.model, thinkingLevel: CHEAP.thinking });
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("O2 — a restarted lane's re-dispatch resolves from the baton, not from tiers having been re-run", () => {
  // The 15:26 restart: the lane re-read the baton and dispatched leg 3 without
  // ever re-running `relay tiers`. Nothing but the packet is consulted here.
  const fixture = project({ baton: "State: Active\nLegs: 2 → 3\nPhase: P3\n", config: ROUTES });
  try {
    const decision = wiringFor(fixture).onToolCall(dispatch(fixture, { leg: "3" }));
    assert.equal(decision.kind, "fill");
    assert.equal(decision.patch.model, CHEAP.model);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("O2b — a Phase: done baton resolves the strong tier for the review leg", () => {
  const fixture = project({ baton: "State: Active\nLegs: 6 → 7\nPhase: done\n", config: ROUTES });
  try {
    const decision = wiringFor(fixture).onToolCall(dispatch(fixture, { leg: "7" }));
    assert.equal(decision.kind, "fill");
    assert.deepEqual(decision.patch, { model: STRONG.model, thinkingLevel: STRONG.thinking });
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("O2c — the tier is read from the catalog, never hardcoded", () => {
  const fixture = project({ config: ROUTES });
  try {
    const catalog = JSON.parse(readFileSync(new URL("../../agentic-workflow/src/runner/catalog.json", import.meta.url), "utf8"));
    catalog.catalog.implement.budget_tier = "strong";
    const decision = wiringFor(fixture, { catalog }).onToolCall(dispatch(fixture));
    assert.equal(decision.kind, "fill");
    assert.deepEqual(decision.patch, { model: STRONG.model, thinkingLevel: STRONG.thinking });
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

/* ── operator-provided values win, per field ─────────────────────────── */

test("O4 — an operator model keeps its own value while the tier fills thinking", () => {
  const fixture = project({ config: ROUTES });
  try {
    const decision = wiringFor(fixture).onToolCall(dispatch(fixture, { model: "nan/qwen3.6" }));
    assert.equal(decision.kind, "fill");
    assert.deepEqual(decision.patch, { thinkingLevel: CHEAP.thinking }, "the supplied model is never overwritten");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("O4b — an operator pair is passed untouched", () => {
  const fixture = project({ config: ROUTES });
  try {
    const decision = wiringFor(fixture).onToolCall(
      dispatch(fixture, { model: "nan/qwen3.6", thinkingLevel: "medium" }),
    );
    assert.equal(decision.kind, "pass");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("O4c — a filled thinking: inherit writes no thinkingLevel", () => {
  const fixture = project({ config: { commands: { [EXECUTE_ROUTE]: { model: CHEAP.model } } } });
  try {
    const decision = wiringFor(fixture).onToolCall(dispatch(fixture));
    assert.equal(decision.kind, "fill");
    assert.deepEqual(decision.patch, { model: CHEAP.model }, "an inherit thinking is the field the dispatch omits");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

/* ── foreign packets are not this seam's business ────────────────────── */

test("O5 — a packet outside the relay root is untouched", () => {
  const fixture = project({ config: ROUTES });
  try {
    const foreign = wiringFor(fixture).onToolCall(dispatch(fixture, { packet: "some/other/packet" }));
    assert.equal(foreign.kind, "pass");
    const nested = wiringFor(fixture).onToolCall(dispatch(fixture, { packet: `${PACKET}/nested` }));
    assert.equal(nested.kind, "pass", "only one segment below the relay root is a lane packet");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("O5b — a complete baton has no pending leg", () => {
  const fixture = project({ baton: "State: Complete\nLegs: 7 → 8\nPhase: done\n", config: ROUTES });
  try {
    assert.equal(wiringFor(fixture).onToolCall(dispatch(fixture)).kind, "pass");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("O5c — a packet without status.md is untouched", () => {
  const fixture = project({ baton: null, config: ROUTES });
  try {
    assert.equal(wiringFor(fixture).onToolCall(dispatch(fixture)).kind, "pass");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

/* ── the required failure state ──────────────────────────────────────── */

test("O6 — an unresolvable route blocks the dispatch, naming the JSON path", () => {
  const fixture = project({ config: {} });
  try {
    const decision = wiringFor(fixture).onToolCall(dispatch(fixture));
    assert.equal(decision.kind, "block", JSON.stringify(decision));
    assert.match(decision.reason, /\$\.commands\.execute-phase/);
    assert.match(decision.reason, /relay tiers/u);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("O7 — the seam reads the packet and the two config files, and nothing else", () => {
  const fixture = project({ config: ROUTES, global: { commands: { [REVIEW_ROUTE]: STRONG } } });
  try {
    const reads: string[] = [];
    const readFile = (path: string): string | null => {
      reads.push(path);
      try {
        return readFileSync(path, "utf8");
      } catch {
        return null;
      }
    };
    const decision = wiringFor(fixture, { readFile }).onToolCall(dispatch(fixture));
    assert.equal(decision.kind, "fill");
    assert.deepEqual(
      reads.map((path) => path.slice(fixture.root.length + 1)).sort(),
      [
        join("agent", "pi-agentic-workflow.json"),
        join("repo", ".pi", "pi-agentic-workflow.json"),
        join("repo", PACKET, "status.md"),
      ].sort(),
      "the seam touches no consent file, no unit doc and no tier command's output",
    );
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

/* ── the shipped handler ─────────────────────────────────────────────── */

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
      on: (type: string, handler: unknown) => handlers.set(type, handler),
    },
  };
}

function context(cwd: string, trusted: boolean = true) {
  return {
    cwd,
    model: { provider: "nan", id: "glm5.3-flash" },
    isIdle: () => true,
    isProjectTrusted: () => trusted,
    hasUI: false,
    ui: { notify: () => {}, select: () => undefined, input: () => undefined, confirm: () => false },
    modelRegistry: { find: () => undefined, hasConfiguredAuth: () => false, getAll: () => [] },
  };
}

async function shippedEntry(fixture: Fixture) {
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

test("O1b — the shipped handler mutates the call before dispatch_relay runs", async () => {
  const fixture = project({ config: ROUTES });
  try {
    const entry = await shippedEntry(fixture);
    const call = dispatch(fixture);
    const result = await entry.handlers.get("tool_call")(call, context(fixture.cwd));
    assert.equal(result?.block ?? false, false, "a resolvable packet is filled, never blocked");
    assert.deepEqual(call.input, { packet: PACKET, leg: "1", model: CHEAP.model, thinkingLevel: CHEAP.thinking });
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("O5d — the shipped handler leaves a foreign packet's call byte-identical", async () => {
  const fixture = project({ config: ROUTES });
  try {
    const entry = await shippedEntry(fixture);
    const call = dispatch(fixture, { packet: "some/other/packet" });
    const before = JSON.stringify(call.input);
    const result = await entry.handlers.get("tool_call")(call, context(fixture.cwd));
    assert.equal(result?.block ?? false, false);
    assert.equal(JSON.stringify(call.input), before);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("O6b — the shipped handler refuses an unresolvable workflow packet", async () => {
  const fixture = project({ config: {} });
  try {
    const entry = await shippedEntry(fixture);
    const result = await entry.handlers.get("tool_call")(dispatch(fixture), context(fixture.cwd));
    assert.equal(result?.block, true);
    assert.match(result.reason, /execute-phase/u);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("O5e — an untrusted project contributes no project config, and the refusal names the route", async () => {
  const fixture = project({ config: ROUTES });
  try {
    const entry = await shippedEntry(fixture);
    const result = await entry.handlers.get("tool_call")(dispatch(fixture), context(fixture.cwd, false));
    assert.equal(result?.block, true, "an untrusted project's routes are never read");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("O8 — a call that is not dispatch_relay is never touched", async () => {
  const fixture = project({ config: ROUTES });
  try {
    const entry = await shippedEntry(fixture);
    const call = { toolName: "read", input: { path: `${PACKET}/status.md` } };
    const result = await entry.handlers.get("tool_call")(call, context(fixture.cwd));
    assert.equal(result?.block ?? false, false);
    assert.deepEqual(call.input, { path: `${PACKET}/status.md` });
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test.after(() => {
  for (const dir of scratchDirs) rmSync(dir, { recursive: true, force: true });
});
