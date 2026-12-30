#!/usr/bin/env node
// test-obligation: protects=packages/pi-agentic-workflow/src/extension/relay-dispatch-tool.ts obligations=contract,failure-path,boundary,determinism

/**
 * relay-dispatch-tool.test.ts — the crate-owned leg-dispatch surface (issue
 * #963, S1/S2/S3/S3a/S4/S5/S10/S11; AC1/AC2/AC3/AC7).
 *
 * The contract under test:
 *   - the tool registers as `agentic_workflow_dispatch_relay` in the
 *     `agentic-workflow` namespace beside its `agentic_workflow_*` siblings
 *     (D1/S1), and pi-relay's `dispatch_relay` stays the foreign-packet tool;
 *   - the session name comes from the crate's one identity owner
 *     (`legIdentityOf`): `Leg <n> (<kind> · <tier>) – Relay <name>` clipped to
 *     the 60-char budget (S2/D8/AC1);
 *   - the metadata carries our `@jmfederico/pi-relay:workflow@1` sub-namespace
 *     only — never pi-relay's v1 schema (S3a/D2/O2);
 *   - one handover prompt is composed once and carried verbatim by both
 *     transports, pointer-shaped (S10/D9/O8);
 *   - the subagent transport runs through the shared manager handle the
 *     subagents layer publishes in the process (D3 — never a second manager);
 *   - the pi-web transport emits `pi-web:session-dispatch:v1` with our name,
 *     metadata, model and thinkingLevel (S4/PE-006);
 *   - `relay.transport` decides which transport runs, `auto` resolves in the
 *     owner's order and records the transport and its source on the receipt
 *     (S4/AC5), `pi-web` with no bridge refuses named (never a silent fallback);
 *   - an operator `model`/`thinkingLevel` wins per field on both transports
 *     (S11/D4/AC3), and the per-command routes decide otherwise;
 *   - a workflow packet whose pending leg holds no resolvable tier route
 *     refuses the dispatch, naming the repair (S11/PE-011/AC7);
 *   - a foreign packet (outside the relay root) is not ours (D1).
 *
 * Written red-first (IR4): the module does not exist when this suite lands.
 */

import assert from "node:assert/strict";
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { RELAY_IDENTITY_NAMESPACE } from "@gtrabanco/agentic-workflow/relay/dispatch";

const SLUG = "963-toy-relay";
const PACKET = `.agentic-workflow/relays/${SLUG}`;
const CHEAP = { model: "nan/deepseek-v4-flash", thinking: "off" };
const STRONG = { model: "anthropic/claude-opus-4-5", thinking: "high" };
const ROUTES = { commands: { "execute-phase": CHEAP, "review-change": STRONG } };

const scratchDirs: string[] = [];

/** A scratch project: a cwd, an isolated agent dir, a packet with its three documents. */
function project({ baton = "State: Active\nLegs: 1 → 2\nPhase: P2\n", config = {}, global, env = {} }: { baton?: string | null; config?: Record<string, any>; global?: Record<string, any>; env?: Record<string, string> } = {}) {
  const root = mkdtempSync(join(tmpdir(), "paw-relay-tool-"));
  const cwd = join(root, "repo");
  const agentDir = join(root, "agent");
  for (const dir of [cwd, agentDir, join(cwd, ".pi"), join(cwd, PACKET), join(cwd, "docs", "features", SLUG)]) {
    mkdirSync(dir, { recursive: true });
  }
  writeFileSync(join(cwd, "docs", "features", SLUG, "SPEC.md"), `# 963 — ${SLUG}\n`);
  // The cross-tool sections (`relay`) live in the base file; the per-command
  // routes in the pi file — the same split the shipped scaffold uses.
  const feature: Record<string, any> = {};
  const pi: Record<string, any> = {};
  for (const [key, value] of Object.entries(config)) (key === "relay" ? feature : pi)[key] = value;
  if (Object.keys(pi).length > 0) writeFileSync(join(cwd, ".pi", "pi-agentic-workflow.json"), JSON.stringify(pi));
  if (Object.keys(feature).length > 0) writeFileSync(join(cwd, ".pi", "agentic-workflow.json"), JSON.stringify(feature));
  if (global !== undefined) writeFileSync(join(agentDir, "pi-agentic-workflow.json"), JSON.stringify(global));
  if (baton !== null) {
    writeFileSync(join(cwd, PACKET, "charter.md"), "# Charter — 963\n\nGoal: docs/features/963-toy-relay/SPEC.md\n");
    writeFileSync(join(cwd, PACKET, "status.md"), `# Baton — ${SLUG}\n\n${baton}`);
    writeFileSync(join(cwd, PACKET, "log.md"), "# Relay log\n\n## Leg 0 — bootstrap\n\n- seeded\n");
  }
  scratchDirs.push(root);
  return { root, cwd, agentDir, env };
}

/**
 * A pi-web-shaped environment: the session marker plus a daemon socket file on
 * the endpoint `sessiondEndpoint` resolves — the presence `bridgeAvailable`
 * probes (issue #963 S4), so an explicit `pi-web` transport resolves.
 */
function bridgeEnv() {
  const dir = mkdtempSync(join(tmpdir(), "paw-relay-bridge-"));
  scratchDirs.push(dir);
  writeFileSync(join(dir, "sessiond.sock"), "");
  return { PI_WEB_SESSION: "1", PI_WEB_DATA_DIR: dir };
}

/** A bridge-shaped pi host: events emit synchronously, the accept receipt is captured. */
function bridgeHost({ answers = true }: { answers?: boolean } = {}) {
  const emitted: Array<{ channel: string; payload: any }> = [];
  const events = {
    emit: (channel: string, payload: any) => {
      emitted.push({ channel, payload });
      if (answers) payload.accept?.(Promise.resolve({ sessionId: "sess-1", cwd: "/somewhere", model: "nan/deepseek-v4-flash" }));
    },
  };
  return { events, emitted };
}

/** A subagent manager double: records what it was asked to run. */
function managerDouble({ fail }: { fail?: unknown } = {}) {
  const runs: Array<any> = [];
  return {
    runs,
    manager: {
      run: async (request: Record<string, unknown>) => {
        if (fail !== undefined) throw fail;
        runs.push(request);
        return { id: "run-1", state: "running" };
      },
    },
  };
}

/**
 * Install a manager double as the process's ONE shared manager handle — the
 * slot the subagents layer publishes (D3), so the tool reads it exactly as it
 * does in a live session. Returns a restore callback.
 */
function installSharedManager(manager: unknown): () => void {
  const key = Symbol.for("pi-extensible-workflows.subagent-manager");
  const slot = globalThis as unknown as Record<symbol, unknown>;
  const previous = slot[key];
  slot[key] = manager;
  return () => {
    if (previous === undefined) delete slot[key];
    else slot[key] = previous;
  };
}

const freshImport = async () => import("../dist/extension/relay-dispatch-tool.js");

const send = (
  fixture: ReturnType<typeof project>,
  params: { packet: string; leg: string; cwd?: string; model?: string; thinkingLevel?: string },
  source: Record<string, any> = {},
) => {
  const { host = { events: bridgeHost() }, manager, env = fixture.env, extensions } = source;
  return invoke(fixture, params, { host, manager, env, extensions });
};

async function invoke(fixture: ReturnType<typeof project>, params: { packet: string; leg: string; cwd?: string; model?: string; thinkingLevel?: string }, source: Record<string, any>) {
  const module = await freshImport();
  return module.runRelayDispatch({
    packet: params.packet,
    leg: params.leg,
    ...(params.cwd === undefined ? {} : { cwd: params.cwd }),
    ...(params.model === undefined ? {} : { model: params.model }),
    ...(params.thinkingLevel === undefined ? {} : { thinkingLevel: params.thinkingLevel }),
    sessionCwd: fixture.cwd,
    agentDir: fixture.agentDir,
    projectTrusted: true,
    host: source.host,
    manager: source.manager,
    env: source.env,
    ...(source.extensions === undefined ? {} : { extensions: source.extensions }),
  });
}

/* ── registration (S1/D1) ───────────────────────────────────────────── */

test("O11 — the tool spec registers as agentic_workflow_dispatch_relay in the agentic-workflow namespace", async () => {
  const module = await freshImport();
  const spec = module.relayDispatchToolSpec({ host: { events: bridgeHost().events as never }, manager: managerDouble().manager });
  assert.equal(spec.name, "agentic_workflow_dispatch_relay");
  assert.equal(spec.namespace.name, "agentic-workflow");
  assert.equal(spec.exposure, "deferred");
  assert.equal(spec.annotations?.readOnlyHint, undefined, "the dispatch emits, runs and logs — never annotated read-only (fold F2)");
  assert.equal(typeof spec.execute, "function");
});

/* ── the pi-web transport (S2/S3a/S10) ─────────────────────────────── */

test("O2 — a pi-web dispatch emits the bridge channel with the crate-owner name and our metadata only", async () => {
  const fixture = project({ config: { ...ROUTES, relay: { transport: "pi-web" } } });
  try {
    const host = bridgeHost();
    const result = await send(fixture, { packet: PACKET, leg: "2" }, { host, env: bridgeEnv() });
    assert.equal(host.emitted.length, 1, "one bridge emit");
    const { channel, payload } = host.emitted[0];
    assert.equal(channel, "pi-web:session-dispatch:v1");
    const input = payload.input;
    assert.equal(input.name, `Leg 2 (execute · cheap) – Relay ${SLUG}`);
    assert.match(input.name, /^Leg 2 \(execute · cheap\) – Relay /u);
    assert.ok([...input.name].length <= 60, "the composed name fits the 60-char budget");
    const namespaces = Object.keys(input.metadata);
    assert.deepEqual(namespaces, [RELAY_IDENTITY_NAMESPACE], "our sub-namespace only — never pi-relay's root key");
    assert.equal(RELAY_IDENTITY_NAMESPACE, "@jmfederico/pi-relay:workflow@1");
    const record = input.metadata[RELAY_IDENTITY_NAMESPACE];
    assert.equal(record.namespace, RELAY_IDENTITY_NAMESPACE);
    assert.equal(record.packetPath, PACKET);
    assert.equal(record.relayName, SLUG);
    assert.equal(record.leg, "2");
    assert.equal(record.kind, "execute");
    assert.equal(record.tier, "cheap");
    assert.equal(record.model, CHEAP.model);
    assert.equal(record.thinking, CHEAP.thinking);
    assert.equal(record.transport, "pi-web");
    assert.equal(JSON.stringify(input.metadata).includes("pi-relay\":"), false, "never pi-relay's v1 schema");
    assert.equal(input.model, CHEAP.model);
    assert.equal(input.thinkingLevel, CHEAP.thinking);
    assert.equal(input.cwd, fixture.cwd);
    assert.equal(result.transport, "pi-web");
    assert.equal(result.transportSource, "relay.transport: pi-web");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("O8 — the handover prompt is pointer-shaped and identical on both transports", async () => {
  const fixture = project({ config: ROUTES });
  try {
    const bridge = bridgeHost();
    await send(fixture, { packet: PACKET, leg: "2" }, { host: bridge, env: bridgeEnv() });
    // The first dispatch wrote the dispatched span into the baton (issue #1161
    // S1): a second conductor would be refused over the live cursor. Reset the
    // baton to its pre-dispatch bytes so the subagent dispatch composes the
    // same prompt the bridge received, which is what this case compares.
    writeFileSync(join(fixture.cwd, ...PACKET.split("/"), "status.md"), "# Baton — 963-toy-relay\n\nState: Active\nLegs: 1 → 2\nPhase: P2\n");
    const double = managerDouble();
    const restore = installSharedManager(double.manager);
    let direct;
    try {
      direct = await send(fixture, { packet: PACKET, leg: "2" }, { host: { events: bridgeHost() } });
    } finally {
      restore();
    }
    assert.equal(direct.transport, "subagent", "without a bridge env, auto resolves subagent");
    assert.equal(double.runs.length, 1, "the subagent transport ran one leg");
    const bridgePrompt = bridge.emitted[0].payload.input.prompt;
    const subagentPrompt = double.runs[0].prompt;
    assert.equal(bridgePrompt, subagentPrompt, "one composed prompt, both transports carry it verbatim");
    assert.ok(bridgePrompt.includes(`.agentic-workflow/relays/${SLUG}/charter.md`), "names the charter path");
    assert.ok(bridgePrompt.includes(`.agentic-workflow/relays/${SLUG}/status.md`), "names the baton path");
    assert.ok(bridgePrompt.includes(fixture.cwd), "names the target workspace");
    assert.ok(bridgePrompt.includes('"leg 2"') || bridgePrompt.includes("leg 2"), "names the leg");
    assert.ok([...bridgePrompt.split("\n")].length <= 12, `pointer-shaped, not a summary:\n${bridgePrompt}`);
    assert.equal(/summary|history/i.test(bridgePrompt.replace(/saved history/g, "")), false, "no running summary");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("O8c — the handover prompt carries the close-out final duty before State: Complete (issue #1016)", async () => {
  const fixture = project({ config: ROUTES });
  try {
    const double = managerDouble();
    const restore = installSharedManager(double.manager);
    let prompt;
    try {
      await send(fixture, { packet: PACKET, leg: "2" });
      prompt = double.runs[0].prompt;
    } finally {
      restore();
    }
    assert.match(prompt, /close-out/i, "the prompt names the close-out final duty");
    assert.match(prompt, /Closes #/, "the PR closes the issue");
    assert.match(prompt, /\/review-change/, "the receipt is posted through /review-change");
    assert.match(prompt, /Review: receipt current at <40-hex>/, "the baton records the current receipt");
    assert.match(prompt, new RegExp(`runner relay check ${SLUG}`), "the leg runs the packet check");
    assert.match(prompt, /State: Complete/, "the duty is owed before State: Complete");
    assert.ok([...prompt.split("\n")].length <= 12, `pointer-shaped, not a summary:\n${prompt}`);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("O8b — a coherence-review leg name distinguishes kind and tier at the session level", async () => {
  const fixture = project({ baton: "State: Active\nLegs: 7 → 8\nPhase: done\n", config: { ...ROUTES, relay: { transport: "pi-web" } } });
  try {
    const host = bridgeHost();
    await send(fixture, { packet: PACKET, leg: "8" }, { host, env: bridgeEnv() });
    const input = host.emitted[0].payload.input;
    assert.equal(input.name, `Leg 8 (coherence-review · strong) – Relay ${SLUG}`.slice(0, 60).trimEnd());
    assert.ok(input.name.startsWith("Leg 8 (coherence-review · strong) – Relay "));
    assert.equal(input.metadata[RELAY_IDENTITY_NAMESPACE].kind, "coherence-review");
    assert.equal(input.metadata[RELAY_IDENTITY_NAMESPACE].tier, "strong");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

/* ── the subagent transport (D3, PE-005) ───────────────────────────── */

test("O2b — the subagent transport runs through the shared manager handle and carries the identity", async () => {
  const fixture = project({ config: ROUTES });
  try {
    const double = managerDouble();
    const restore = installSharedManager(double.manager);
    let result;
    try {
      result = await send(fixture, { packet: PACKET, leg: "2" });
    } finally {
      restore();
    }
    assert.equal(result.transport, "subagent");
    assert.equal(result.transportSource, "auto: no bridge, no extension transport");
    assert.equal(double.runs.length, 1);
    const request = double.runs[0];
    assert.ok(request.prompt.length > 0, "the composed prompt is the request's prompt");
    assert.equal(request.label, `Leg 2 (execute · cheap) – Relay ${SLUG}`);
    assert.equal(request.model, CHEAP.model);
    assert.equal(request.thinkingLevel, CHEAP.thinking);
    assert.equal(request.metadata[RELAY_IDENTITY_NAMESPACE].leg, "2");
    assert.equal(request.metadata[RELAY_IDENTITY_NAMESPACE].kind, "execute");
    assert.equal(result.leg, "2");
    assert.equal(result.name, `Leg 2 (execute · cheap) – Relay ${SLUG}`);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("O2c — the shared manager handle is read from the subagents layer, never a second manager", async () => {
  const fixture = project({ config: ROUTES });
  try {
    const double = managerDouble();
    const key = Symbol.for("pi-extensible-workflows.subagent-manager");
    const slot = globalThis as unknown as Record<symbol, unknown>;
    const previous = slot[key];
    slot[key] = double.manager;
    try {
      const module = await freshImport();
      const found = module.sharedSubagentManager();
      assert.equal(found, double.manager, "the one shared handle the subagents layer publishes");
    } finally {
      if (previous === undefined) delete slot[key];
      else slot[key] = previous;
    }
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

/* ── the transport decision (S4/AC5) ─────────────────────────────── */

test("O3 — auto inside pi-web with a bridge and no manager resolves the bridge", async () => {
  const fixture = project({ config: ROUTES });
  try {
    const host = bridgeHost();
    const result = await send(fixture, { packet: PACKET, leg: "2" }, { host, env: bridgeEnv() });
    assert.equal(result.transport, "pi-web");
    assert.equal(result.transportSource, "auto: bridge present");
    assert.equal(host.emitted.length, 1);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("O3b — an explicit pi-web with no bridge refuses named, never a silent fallback", async () => {
  const fixture = project({ config: { ...ROUTES, relay: { transport: "pi-web" } } });
  try {
    await assert.rejects(
      () => send(fixture, { packet: PACKET, leg: "2" }, { host: { events: bridgeHost({ answers: false }) }, env: {} }),
      (error: unknown) => /pi-web/u.test((error as Error).message) && /bridge/u.test((error as Error).message),
      "the refusal names the bridge's loss",
    );
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("O3c — a consented extension transport resolves but this tool has no executor for it, so it refuses named", async () => {
  const fixture = project({ config: { ...ROUTES, relay: { transport: "auto" } } });
  try {
    const double = managerDouble();
    const host = bridgeHost();
    const restore = installSharedManager(double.manager);
    try {
      await assert.rejects(
        () =>
          send(fixture, { packet: PACKET, leg: "2" }, {
            host,
            env: bridgeEnv(),
            extensions: [{ name: "orca-bridge", canDispatch: () => true }] as never,
          }),
        (error: unknown) => /orca-bridge/u.test((error as Error).message) && /no executor|runner subcommand/u.test((error as Error).message),
        "the resolved extension transport is named, never silently swapped for another",
      );
    } finally {
      restore();
    }
    assert.equal(double.runs.length, 0, "the manager is never asked for an extension transport");
    assert.equal(host.emitted.length, 0, "and no bridge emit happens either");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

/* ── operator overrides win, per field (S11/D4/AC3) ─────────────────── */

test("O4 — an operator model wins on the bridge while thinking comes from the tier", async () => {
  const fixture = project({ config: { ...ROUTES, relay: { transport: "pi-web" } } });
  try {
    const host = bridgeHost();
    await send(fixture, { packet: PACKET, leg: "2", model: "nan/qwen3.6" }, { host, env: bridgeEnv() });
    const input = host.emitted[0].payload.input;
    assert.equal(input.model, "nan/qwen3.6");
    assert.equal(input.thinkingLevel, CHEAP.thinking);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("O4b — an operator thinkingLevel wins on the subagent transport while the tier fills the model", async () => {
  const fixture = project({ config: ROUTES });
  try {
    const double = managerDouble();
    const restore = installSharedManager(double.manager);
    try {
      await send(fixture, { packet: PACKET, leg: "2", thinkingLevel: "high" });
    } finally {
      restore();
    }
    const request = double.runs[0];
    assert.equal(request.model, CHEAP.model);
    assert.equal(request.thinkingLevel, "high");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("O4c — an operator pair wins on both fields", async () => {
  const fixture = project({ config: { ...ROUTES, relay: { transport: "pi-web" } } });
  try {
    const host = bridgeHost();
    await send(fixture, { packet: PACKET, leg: "2", model: "nan/qwen3.6", thinkingLevel: "medium" }, { host, env: bridgeEnv() });
    const input = host.emitted[0].payload.input;
    assert.equal(input.model, "nan/qwen3.6");
    assert.equal(input.thinkingLevel, "medium");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

/* ── the required failure states (S11/PE-011/AC7) ──────────────────── */

test("O6 — a workflow packet with no resolvable tier route refuses the dispatch naming the repair", async () => {
  const fixture = project({ config: {} });
  try {
    await assert.rejects(
      () => send(fixture, { packet: PACKET, leg: "2" }),
      (error: unknown) => /\$\.commands\.execute-phase/u.test((error as Error).message) && /relay tiers/u.test((error as Error).message),
      "the refusal names the JSON path and the repair",
    );
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("O6b — a packet missing a document refuses before any dispatch", async () => {
  const fixture = project({ config: ROUTES });
  try {
    rmSync(join(fixture.cwd, PACKET, "log.md"));
    await assert.rejects(
      () => send(fixture, { packet: PACKET, leg: "2" }),
      (error: unknown) => /log\.md/u.test((error as Error).message),
      "the packet validation names the missing document",
    );
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("O6c — a legacy leg identity that is not 1–32 simple characters refuses", async () => {
  const fixture = project({ config: ROUTES });
  try {
    await assert.rejects(
      () => send(fixture, { packet: PACKET, leg: "not a leg!" }),
      (error: unknown) => /leg/u.test((error as Error).message),
      "the leg identity is validated before any dispatch",
    );
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("O5 — a foreign packet outside the relay root is refused as not ours", async () => {
  const fixture = project({ config: ROUTES });
  try {
    await assert.rejects(
      () => send(fixture, { packet: "some/other/packet", leg: "2" }),
      (error: unknown) => /refused/u.test((error as Error).message) && /packet/u.test((error as Error).message),
      "a foreign packet keeps pi-relay's dispatch_relay",
    );
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

/* ── the packet log transport line (AC2/D10) ───────────────────────── */

test("O9 — the dispatch records the transport used in the packet log", async () => {
  const fixture = project({ config: ROUTES });
  try {
    const double = managerDouble();
    const restore = installSharedManager(double.manager);
    try {
      await send(fixture, { packet: PACKET, leg: "2" });
    } finally {
      restore();
    }
    const log = readFileSync(join(fixture.cwd, PACKET, "log.md"), "utf8");
    assert.match(log, /transport: subagent \(auto: no bridge, no extension transport\)/u);
    assert.match(log, /Leg 2/u);
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("O9b — a transport-line write failure is reported on the receipt, never swallowed (fold F4)", async () => {
  const fixture = project({ config: ROUTES });
  try {
    const double = managerDouble();
    const restore = installSharedManager(double.manager);
    try {
      chmodSync(join(fixture.cwd, PACKET, "log.md"), 0o444);
      const result = await send(fixture, { packet: PACKET, leg: "2" });
      assert.equal(result.logWritten, false, "the lost record is reported on the receipt");
      assert.match(String(result.logError), /log\.md/u, "the error names the path it could not write");
    } finally {
      chmodSync(join(fixture.cwd, PACKET, "log.md"), 0o644);
      restore();
    }
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("O10 — an untrusted project contributes no project transport config (fold F3)", async () => {
  const fixture = project({ config: { ...ROUTES }, global: ROUTES });
  try {
    writeFileSync(join(fixture.cwd, ".pi", "pi-agentic-workflow.json"), JSON.stringify({ relay: { transport: "pi-web" } }));
    const module = await freshImport();
    const double = managerDouble();
    const result = await module.runRelayDispatch({
      packet: PACKET,
      leg: "2",
      sessionCwd: fixture.cwd,
      agentDir: fixture.agentDir,
      projectTrusted: false,
      manager: double.manager,
      env: {},
    });
    assert.equal(result.transport, "subagent", "the untrusted project's pi-web pin is ignored, auto reads subagent");
  } finally {
    rmSync(fixture.root, { recursive: true, force: true });
  }
});

test("O12 — the package README documents the delivered dispatch tool (fold F5)", () => {
  const readme = readFileSync(fileURLToPath(new URL("../README.md", import.meta.url)), "utf8");
  assert.match(readme, /^\| `agentic_workflow_dispatch_relay` \|/m, "the deferred-tools table carries the tool row");
  assert.match(readme, /agentic_workflow_dispatch_relay/u, "the README names the delivered tool");
});

test.after(() => {
  for (const dir of scratchDirs) rmSync(dir, { recursive: true, force: true });
});
