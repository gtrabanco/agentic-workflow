#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/relay/dispatch.mjs,packages/agentic-workflow/src/relay/Packet.mjs obligations=contract,failure-path,determinism

/**
 * relay-transport.test.ts — `relay.transport` resolution (issue #963, S4/S5/S7).
 *
 * The contract under test:
 *   - `resolveTransport({ transport, env, extensions })` resolves one concrete
 *     transport with the source that decided it: an explicit `subagent` or
 *     `pi-web` skips the probe; `auto` asks in the owner's order (D6) — a
 *     consented extension transport first, then the pi-web bridge, then the
 *     subagent transport, which is always available (S8: a leg with pi-web
 *     absent still runs, no `relay: unavailable` dead end);
 *   - an explicit value whose transport is unavailable fails closed named
 *     (S4): `pi-web` with no bridge present is a `PassesError` refusal naming
 *     the bridge's loss, never a silent fallback;
 *   - a consented extension transport that fails its probe degrades on the
 *     receipt with its reason and the probe falls through to the next source —
 *     the degradation is always recorded, never swallowed (S5/AC5);
 *   - `relay tiers` and `relay check` print the transport with its resolution
 *     source (S7), and the catalog is untouched by the widening (O10);
 *   - the `relay` section of the unified config is the one owner of
 *     `relay.transport`, so `resolveTransport` reads the same normalization
 *     the schema package publishes.
 *
 * Written red-first (IR4): `resolveTransport` is not exported yet when this
 * suite lands.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

const BIN = fileURLToPath(new URL("../bin/agentic-workflow.ts", import.meta.url));
const UNIT = "963-relay-transport";

let scratch: string;
let copies = 0;

before(() => {
  scratch = fs.mkdtempSync(path.join(os.tmpdir(), "relay-transport-"));
});

after(() => {
  fs.rmSync(scratch, { recursive: true, force: true });
});

const { resolveTransport, RELAY_TRANSPORT_SOURCE } = await import(
  "../src/relay/dispatch.ts"
).catch((error: unknown) => {
  throw new Error(`relay/dispatch.mjs did not import: ${(error as Error).message}`);
});
const { PassesError } = await import("../src/passes/resolve.ts");

function bridgeEnv(present = true): { PI_WEB_SESSION: string; PI_WEB_DATA_DIR: string } {
  const dir = path.join(scratch, `piweb-${++copies}`);
  fs.mkdirSync(dir, { recursive: true });
  if (present) fs.writeFileSync(path.join(dir, "sessiond.sock"), "");
  return { PI_WEB_SESSION: "1", PI_WEB_DATA_DIR: dir };
}

/** One project workspace with the two config files `relay tiers/check` read. */
function workspace(config: Record<string, unknown> = {}): string {
  const root = path.join(scratch, `ws-${++copies}`);
  fs.mkdirSync(path.join(root, "docs", "features", UNIT), { recursive: true });
  fs.writeFileSync(path.join(root, "docs", "features", UNIT, "SPEC.md"), `# 963 — ${UNIT}\n`);
  fs.mkdirSync(path.join(root, ".pi"), { recursive: true });
  fs.writeFileSync(path.join(root, ".pi", "agentic-workflow.json"), JSON.stringify(config));
  return root;
}

const tiersRoute = (file: string): void =>
  fs.writeFileSync(
    file,
    JSON.stringify({
      commands: {
        "execute-phase": { model: "nan/deepseek-v4-flash", thinking: "off" },
        "review-change": { model: "anthropic/claude-opus-4-5", thinking: "high" },
      },
    }),
  );

function routesFile(): string {
  const file = path.join(scratch, `routes-${++copies}.json`);
  tiersRoute(file);
  return file;
}

/* ------------------------------------------------------------ resolveTransport */

test("transport: auto with nothing else available resolves subagent with its source", () => {
  const resolved = resolveTransport({ transport: "auto", env: {}, extensions: [] });
  assert.equal(resolved.transport, "subagent");
  assert.equal(resolved.source, "auto: no bridge, no extension transport");
});

test("transport: auto inside a pi-web session with a bridge resolves pi-web", () => {
  const resolved = resolveTransport({ transport: "auto", env: bridgeEnv(true), extensions: [] });
  assert.equal(resolved.transport, "pi-web");
  assert.equal(resolved.source, "auto: bridge present");
});

test("transport: auto with the pi-web marker but no bridge socket is a degradation, never pi-web", () => {
  const resolved = resolveTransport({ transport: "auto", env: bridgeEnv(false), extensions: [] });
  assert.equal(resolved.transport, "subagent");
  assert.ok(Array.isArray(resolved.degradations), "the degradation is recorded on the receipt");
  assert.equal(resolved.degradations.length, 1);
  assert.match(resolved.degradations[0], /pi-web/);
});

test("transport: auto prefers a consented extension transport over the bridge (owner order D6)", () => {
  const extension = { name: "orca-bridge", canDispatch: () => true };
  const resolved = resolveTransport({
    transport: "auto",
    env: bridgeEnv(true),
    extensions: [extension],
  });
  assert.equal(resolved.transport, "orca-bridge");
  assert.equal(resolved.source, "auto: extension orca-bridge");
});

test("transport: an extension that fails its probe degrades with its reason and the probe falls through", () => {
  const extension = { name: "orca-bridge", canDispatch: () => { throw new Error("no socket"); } };
  const resolved = resolveTransport({
    transport: "auto",
    env: bridgeEnv(true),
    extensions: [extension],
  });
  assert.equal(resolved.transport, "pi-web", "the next source in the owner's order wins");
  assert.equal(resolved.degradations.length, 1);
  assert.match(resolved.degradations[0], /orca-bridge/);
  assert.match(resolved.degradations[0], /no socket/);
});

test("transport: an extension whose probe answers no degrades with its reason and the probe falls through", () => {
  const extension = { name: "orca-bridge", canDispatch: () => false };
  const resolved = resolveTransport({
    transport: "auto",
    env: { PI_WEB_SESSION: "" },
    extensions: [extension],
  });
  assert.equal(resolved.transport, "subagent");
  assert.equal(resolved.degradations.length, 1);
  assert.match(resolved.degradations[0], /orca-bridge/);
});

test("transport: an explicit subagent skips the probe and always resolves", () => {
  const resolved = resolveTransport({
    transport: "subagent",
    env: bridgeEnv(true),
    extensions: [{ name: "orca-bridge", canDispatch: () => true }],
  });
  assert.equal(resolved.transport, "subagent");
  assert.equal(resolved.source, "relay.transport: subagent");
  assert.deepEqual(resolved.degradations, [], "no probe ran, so nothing degraded");
});

test("transport: an explicit pi-web with the bridge present resolves pi-web", () => {
  const resolved = resolveTransport({ transport: "pi-web", env: bridgeEnv(true), extensions: [] });
  assert.equal(resolved.transport, "pi-web");
  assert.equal(resolved.source, "relay.transport: pi-web");
});

test("transport: an explicit pi-web with no bridge fails closed named, never a silent fallback", () => {
  assert.throws(
    () => resolveTransport({ transport: "pi-web", env: {}, extensions: [] }),
    (error) => error instanceof PassesError && /pi-web/.test(error.message) && /bridge/.test(error.message),
    "the refusal names the bridge's loss",
  );
  assert.throws(
    () => resolveTransport({ transport: "pi-web", env: bridgeEnv(false), extensions: [] }),
    (error) => error instanceof PassesError,
    "a marker with no daemon is not an available bridge",
  );
});

test("transport: the absent value reads auto through the schema's own default", () => {
  const resolved = resolveTransport({ env: {}, extensions: [] });
  assert.equal(resolved.transport, "subagent");
  assert.equal(resolved.source, "auto: no bridge, no extension transport");
});

test("transport: the receipt's source vocabulary is the published closed set", () => {
  assert.equal(typeof RELAY_TRANSPORT_SOURCE.extension("orca-bridge"), "string");
  assert.equal(typeof RELAY_TRANSPORT_SOURCE.bridge, "string");
  assert.equal(typeof RELAY_TRANSPORT_SOURCE.subagent, "string");
  assert.equal(typeof RELAY_TRANSPORT_SOURCE.explicit("subagent"), "string");
});

/* --------------------------------------------------- relay tiers / relay check */

const run = (args: string[], { cwd = workspace(), env = {} }: { cwd?: string; env?: Record<string, string> } = {}) =>
  spawnSync(process.execPath, [BIN, "relay", ...args], {
    encoding: "utf8",
    cwd,
    env: { ...process.env, PI_WEB_SESSION: "", ...env },
  });

const line = (stdout: string, name: string): string | null => new RegExp(`^${name}: (.+)$`, "m").exec(stdout)?.[1] ?? null;

test("relay tiers prints the transport with its resolution source", () => {
  const result = run(["tiers", UNIT, "--global", routesFile()], { env: { PI_WEB_SESSION: "" } });
  assert.equal(result.status, 0, result.stderr);
  const transport = line(result.stdout, "transport");
  assert.ok(transport, `the block carries a transport line:\n${result.stdout}`);
  assert.match(transport, /^subagent \(auto: no bridge, no extension transport\)$/);
});

test("relay tiers honors the configured explicit transport and its source", () => {
  const root = workspace({ relay: { transport: "pi-web" } });
  const result = run(["tiers", UNIT, "--global", routesFile()], { cwd: root });
  assert.equal(result.status, 2, "an explicit unavailable transport refuses");
  assert.match(result.stderr, /RELAY REFUSAL — .*pi-web/);
});

test("relay check prints the transport beside the dispatch reference", () => {
  const root = workspace();
  fs.mkdirSync(path.join(root, ".agentic-workflow", "relays", UNIT), { recursive: true });
  fs.writeFileSync(
    path.join(root, ".agentic-workflow", "relays", UNIT, "status.md"),
    `# Baton — ${UNIT}\n\nState: Active\nLegs: 1 → 2\nPhase: P2\n`,
  );
  fs.writeFileSync(
    path.join(root, ".agentic-workflow", "relays", UNIT, "charter.md"),
    `# Charter\n\nGoal: docs/features/${UNIT}/SPEC.md\n`,
  );
  fs.writeFileSync(
    path.join(root, ".agentic-workflow", "relays", UNIT, "log.md"),
    "# Log\n\n## Leg 1 — bootstrap\n\n- seeded\n",
  );
  const result = run(["check", UNIT, "--global", routesFile()], { cwd: root, env: { PI_WEB_SESSION: "" } });
  const transport = line(result.stdout, "transport");
  assert.ok(transport, `the check block carries a transport line:\n${result.stdout}\n${result.stderr}`);
  assert.match(transport, /^subagent \(auto: no bridge, no extension transport\)$/);
  assert.ok(line(result.stdout, "dispatch"), "the dispatch line is unchanged");
});

test("the catalog is untouched by the transport widening", () => {
  const catalog = JSON.parse(
    fs.readFileSync(new URL("../src/runner/catalog.json", import.meta.url), "utf8"),
  );
  assert.ok(catalog.relay?.legs, "the relay.legs mapping is intact");
  assert.equal(catalog.relay.transport, undefined, "transport is not a catalog key (S7)");
});
