#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/relay/Packet.ts,packages/agentic-workflow/src/relay/dispatch.ts obligations=contract,failure-path,determinism

/**
 * relay-cursor-dispatch.test.ts — the dispatched leg cursor (issue #1161, S1).
 *
 * The defect this suite pins (audit 2026-12-29 Fst-R1/Fst-R2, two consumer
 * projects): the baton's `Legs: N → M` cursor has no way to say a leg is
 * already dispatched and running, so a conductor that polls the packet
 * re-dispatches over the live leg and two sessions collide on one checkout.
 * The cursor gains a transport-typed span the dispatch seam writes at
 * dispatch time, and the seam refuses a re-dispatch over it unless the owner
 * overrides — the cursor that read "dispatchable" forever is the defect.
 *
 * Contract under test:
 *   - the baton reader accepts the cursor with the dispatch span behind the
 *     arrow: `Legs: 1 → 2 · dispatched (session <id> · transport <t>)` — the
 *     legs, session and transport are read back, never lost;
 *   - the dual-shape reading: the bare `Legs: 1 → 2` packet stays valid
 *     (never a fault, never an empty session);
 *   - a compose marks the pending leg dispatched with the session that owns it
 *     and the transport it runs on: the seam's `markDispatched` writes the
 *     cursor, and the write is idempotent for the same dispatch;
 *   - a re-dispatch over an active cursor is a typed refusal naming the
 *     holder — the fresh dispatch is refused, never silently overwritten —
 *     and the owner's `force` override passes with the recorded decision;
 *   - the reality probe (HEAD / origin probe) runs before slice selection:
 *     a proving probe passes, and the branch / base divergence the packet
 *     reports reaches the block as a named `reality:` line, never a crash;
 *   - the single-writer-per-checkout rule and its stale-lease TTL are named
 *     in the relay contract (`RELAY.md`), the documented home the audit asks
 *     for (the lease itself is P5's carrier).
 *
 * Written red-first (IR4): the cursor grammar, `markDispatched` and the
 * reality probe do not exist yet when this suite lands.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

import { batonOf } from "../src/relay/Packet.ts";
import { markDispatched } from "../src/relay/dispatch.ts";

const BIN = fileURLToPath(new URL("../bin/agentic-workflow.ts", import.meta.url));
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const CATALOG = path.join(ROOT, "packages", "agentic-workflow", "src", "runner", "catalog.json");
const BUDGETS = path.join(ROOT, "docs", "workflow", "SKILL_CONTEXT_BUDGETS.json");

const SLUG = "1161-relay-unit";
const PACKET = `.agentic-workflow/relays/${SLUG}`;

const ROUTES = JSON.stringify({
  commands: {
    "execute-phase": { model: "nan/deepseek-v4-flash", thinking: "off" },
    "review-change": { model: "anthropic/claude-opus-4-5", thinking: "high" },
  },
});

let scratch: string;
let copies = 0;

before(() => {
  scratch = fs.mkdtempSync(path.join(os.tmpdir(), "relay-cursor-"));
});

after(() => {
  fs.rmSync(scratch, { recursive: true, force: true });
});

/** A throwaway workspace carrying one valid packet with the given baton body. */
function workspace({ legLine = "Legs: 1 → 2", phase = "P2" }: { legLine?: string; phase?: string } = {}): string {
  const root = path.join(scratch, `ws-${++copies}`);
  const packet = path.join(root, ...PACKET.split("/"));
  fs.mkdirSync(path.join(packet), { recursive: true });
  fs.mkdirSync(path.join(root, "docs", "features", SLUG), { recursive: true });
  fs.writeFileSync(path.join(root, "docs", "features", SLUG, "SPEC.md"), `# ${SLUG}\n\n## Tasks\n`);
  fs.writeFileSync(path.join(packet, "charter.md"), `# Charter — ${SLUG}\n\nGoal: docs/features/${SLUG}/SPEC.md\n`);
  fs.writeFileSync(
    path.join(packet, "status.md"),
    `# Baton — ${SLUG}\n\nState: Active\n${legLine}\nPhase: ${phase}\nLocation: branch \`fix/${SLUG}\`\n\n## Gaps\n\n- none\n`,
  );
  fs.writeFileSync(path.join(packet, "log.md"), "# Relay log\n\n## Leg 1 — bootstrap\n\n- seeded\n");
  fs.writeFileSync(path.join(root, "routes.json"), ROUTES);
  return root;
}

const runRelay = (root: string, args: string[]) =>
  spawnSync(process.execPath, [BIN, "relay", ...args], {
    encoding: "utf8",
    cwd: root,
    env: { ...process.env, RELAY_PACKET_REPO: root, RELAY_PACKET_CATALOG: CATALOG, RELAY_PACKET_BUDGETS: BUDGETS, PI_WEB_SESSION: "" },
  });

const line = (stdout: string, name: string): string | null => new RegExp(`^${name}: (.+)$`, "m").exec(stdout)?.[1] ?? null;

/* ------------------------------------------------------ baton cursor grammar */

test("cursor: the dispatched span is read back from the baton — legs, session and transport", () => {
  const baton = batonOf(
    "# Baton\n\nState: Active\nLegs: 1 → 2 · dispatched (session 7f3a9c1e · transport pi-web)\nPhase: P2\n",
  );
  assert.equal(baton.lastLeg, "1");
  assert.equal(baton.nextLeg, "2");
  assert.equal(baton.session, "7f3a9c1e", "the dispatch span names the session that holds the leg");
  assert.equal(baton.transport, "pi-web", "the dispatch span names the transport the leg runs on");
});

test("cursor: the bare cursor stays readable — the dual-shape reading names no dispatch", () => {
  const baton = batonOf("# Baton\n\nState: Active\nLegs: 1 → 2\nPhase: P2\n");
  assert.equal(baton.lastLeg, "1");
  assert.equal(baton.nextLeg, "2");
  assert.equal(baton.session, null);
  assert.equal(baton.transport, null);
});

test("cursor: a malformed dispatch span is refused by the packet check, never read as a cursor", () => {
  const root = workspace({ legLine: "Legs: 1 → 2 · dispatched (session)" });
  const result = runRelay(root, ["check", SLUG, "--global", path.join(root, "routes.json")]);
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stdout, /dispatch span|dispatched \(session/);
});

/* ----------------------------------------------------------- the compose seam */

test("dispatch: composing a leg writes the dispatched span into the baton cursor", () => {
  const status = "# Baton\n\nState: Active\nLegs: 1 → 2\nPhase: P2\nReview: pending\n";
  const { statusText } = markDispatched({ statusText: status, leg: "2", session: "7f3a9c1e", transport: "pi-web" });
  assert.match(statusText, /^Legs: 1 → 2 · dispatched \(session 7f3a9c1e · transport pi-web\)$/m);
  const baton = batonOf(statusText);
  assert.equal(baton.session, "7f3a9c1e");
  assert.equal(baton.transport, "pi-web");
});

test("dispatch: a second compose over a live cursor is a typed refusal naming the holder", () => {
  const status = "# Baton\n\nState: Active\nLegs: 1 → 2 · dispatched (session 7f3a9c1e · transport pi-web)\nPhase: P2\n";
  assert.throws(
    () => markDispatched({ statusText: status, leg: "2", session: "c0ffee01", transport: "subagent" }),
    /dispatched/i,
    "the refusal names the cursor state",
  );
});

test("dispatch: the owner's force override passes and records the decision", () => {
  const status = "# Baton\n\nState: Active\nLegs: 1 → 2 · dispatched (session 7f3a9c1e · transport pi-web)\nPhase: P2\n";
  const result = markDispatched({ statusText: status, leg: "2", session: "c0ffee01", transport: "subagent", force: true });
  const baton = batonOf(result.statusText);
  assert.equal(baton.session, "c0ffee01", "the override names the new holder");
  assert.equal(baton.transport, "subagent");
  assert.equal(result.override, true, "the override is recorded, never silent");
});

test("dispatch: re-composing the same dispatch is idempotent — no duplicate span, no refusal", () => {
  const status = "# Baton\n\nState: Active\nLegs: 1 → 2\nPhase: P2\n";
  const first = markDispatched({ statusText: status, leg: "2", session: "7f3a9c1e", transport: "pi-web" });
  const second = markDispatched({ statusText: first.statusText, leg: "2", session: "7f3a9c1e", transport: "pi-web" });
  assert.equal(second.statusText, first.statusText);
  assert.equal(second.statusText.match(/dispatched \(session/g)?.length, 1);
});

/* ------------------------------------------------------- reality probe (HEAD) */

test("reality: the probe names the checkout's branch and the base relation as a block line", () => {
  const root = workspace();
  const git = (args: string[]) => spawnSync("git", args, { cwd: root, encoding: "utf8" });
  git(["init", "-q"]);
  git(["checkout", "-q", "-b", `fix/${SLUG}`]);
  git(["commit", "-q", "--allow-empty", "-m", "seed"]);
  const result = runRelay(root, ["check", SLUG, "--global", path.join(root, "routes.json")]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const reality = line(result.stdout, "reality");
  assert.ok(reality, `the block carries the reality probe line:\n${result.stdout}`);
  assert.match(reality, /HEAD [0-9a-f]{7,40}/, "the probe reports the HEAD it read");
  assert.match(reality, new RegExp(`branch fix/${SLUG}`));
});

test("reality: a workspace that is not a git checkout answers a named probe line, never a crash", () => {
  const root = workspace();
  const result = runRelay(root, ["check", SLUG, "--global", path.join(root, "routes.json")]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const reality = line(result.stdout, "reality");
  assert.ok(reality, `the check block still answers:\n${result.stdout}`);
  assert.match(reality, /not a git checkout|no git/);
});

/* -------------------------------------------------- single-writer rule in the contract */

test("contract: RELAY.md documents the single-writer-per-checkout rule and the stale-lease TTL", () => {
  const relayDoc = fs.readFileSync(path.join(ROOT, "skills", "unit-lane", "references", "RELAY.md"), "utf8");
  assert.match(relayDoc, /single-writer/i, "the contract names the single-writer-per-checkout rule");
  assert.match(relayDoc, /stale[- ]lease/i, "the contract names the stale-lease TTL");
  assert.match(relayDoc, /dispatched \(session <id> · transport <t>\)/, "the contract publishes the cursor span shape");
});
