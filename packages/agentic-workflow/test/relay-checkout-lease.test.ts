#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/relay/Packet.ts,packages/agentic-workflow/src/relay/dispatch.ts,packages/agentic-workflow-schema/src/config.ts obligations=contract,failure-path,boundary,determinism

/**
 * relay-checkout-lease.test.ts — the checkout lease (issue #1161, S5).
 *
 * The defect this suite pins (audit 2026-12-29 Fst-R1/Fst-R2, Fst-S11): relay
 * legs and conductors share one checked-out tree with no coordination, so a
 * second session reverted a live leg's uncommitted edits (rqe: seven sessions
 * collided on one checkout, the owner ordered a full stop). The packet gains
 * the **checkout lease**: one `Claims:` row in the baton naming the holder
 * session, the leg and the UTC time the claim was taken, plus a **stale-lease
 * TTL** (`relay.leaseTtl`, default 900 seconds) after which a claim reads as
 * abandoned and may be reclaimed — naming the previous holder in the reclaim's
 * decision row, never silently.
 *
 * Contract under test:
 *   - the baton reader reads the claim row back — holder session, leg, claimed
 *     time — and the dual-shape reading: a packet with no claim reads
 *     `claim: none`, never a fault;
 *   - the claim row's shape is closed: `Claims: <session> holds leg <leg> ·
 *     claimed <YYYY-MM-DDTHH:MM:SSZ>`; the checker refuses a malformed claim
 *     (a missing holder, a leg outside the identity grammar, an unbracketed or
 *     impossible timestamp), naming the published shape;
 *   - the lease is written at dispatch: `claimLease` writes the claim row and
 *     the dispatched cursor together for a holder session, idempotent for the
 *     same claim, refusing a live claim held by another session with a typed
 *     `CheckoutLeaseRefusal` — a claim older than the TTL reads as stale and is
 *     reclaimed with the previous holder named on the receipt;
 *   - the configured TTL is the schema's own key `relay.leaseTtl` (default 900
 *     seconds, closed to a positive integer); reading it in the checker turns a
 *     claim whose age exceeds the TTL into the named `lease: stale (…)` line
 *     beside the pass, never a fault — a stale lease is reclaimable, not broken;
 *   - the stale-lease TTL and the claim row are documented where the relay
 *     contract publishes the baton shape (`skills/unit-lane/references/RELAY.md`
 *     `relay-status@1` block and the `relay.leaseTtl` config docs).
 *
 * Written red-first (IR4): the `Claims:` grammar, `claimLease`,
 * `CheckoutLeaseRefusal`, the `relay.leaseTtl` config key and the `lease:`
 * block line do not exist yet when this suite lands.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

import { batonOf } from "../src/relay/Packet.ts";
import { CheckoutLeaseRefusal, claimLease } from "../src/relay/dispatch.ts";
import { DEFAULT_RELAY_LEASE_TTL_SECONDS, normalizeRelayLeaseTtl, RELAY_LEASE_TTL_DEFAULT } from "@gtrabanco/agentic-workflow-schema";

const BIN = fileURLToPath(new URL("../bin/agentic-workflow.ts", import.meta.url));
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const CATALOG = path.join(ROOT, "packages", "agentic-workflow", "src", "runner", "catalog.json");
const BUDGETS = path.join(ROOT, "docs", "workflow", "SKILL_CONTEXT_BUDGETS.json");
const RELAY_DOC = path.join(ROOT, "skills", "unit-lane", "references", "RELAY.md");

const SLUG = "1161-relay-lease-unit";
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
  scratch = fs.mkdtempSync(path.join(os.tmpdir(), "relay-lease-"));
});

after(() => {
  fs.rmSync(scratch, { recursive: true, force: true });
});

/** A throwaway workspace carrying one valid packet with the given baton body. */
function workspace({ extraBaton = "", legLine = "Legs: 1 → 2", phase = "P2", config = null }: { extraBaton?: string; legLine?: string; phase?: string; config?: Record<string, unknown> | null } = {}): string {
  const root = path.join(scratch, `ws-${++copies}`);
  const packet = path.join(root, ...PACKET.split("/"));
  fs.mkdirSync(packet, { recursive: true });
  fs.mkdirSync(path.join(root, "docs", "features", SLUG), { recursive: true });
  fs.writeFileSync(path.join(root, "docs", "features", SLUG, "SPEC.md"), `# ${SLUG}\n\n## Specs\n\n**S1 — a requirement.**\n`);
  fs.writeFileSync(path.join(packet, "charter.md"), `# Charter — ${SLUG}\n\nGoal: docs/features/${SLUG}/SPEC.md\n`);
  fs.writeFileSync(
    path.join(packet, "status.md"),
    `# Baton — ${SLUG}\n\nState: Active\n${legLine}\nPhase: ${phase}\nLocation: branch \`fix/${SLUG}\`\n${extraBaton}Review: pending\n`,
  );
  fs.writeFileSync(path.join(packet, "log.md"), "# Relay log\n\n## Leg 1 — bootstrap\n\n- seeded\n");
  fs.writeFileSync(path.join(root, "routes.json"), ROUTES);
  if (config !== null) {
    fs.mkdirSync(path.join(root, ".pi"), { recursive: true });
    fs.writeFileSync(path.join(root, ".pi", "agentic-workflow.json"), JSON.stringify(config, null, 2));
  }
  return root;
}

const runRelay = (root: string, args: string[]) =>
  spawnSync(process.execPath, [BIN, "relay", ...args], {
    encoding: "utf8",
    cwd: root,
    env: { ...process.env, RELAY_PACKET_REPO: root, RELAY_PACKET_CATALOG: CATALOG, RELAY_PACKET_BUDGETS: BUDGETS, PI_WEB_SESSION: "" },
  });

const line = (stdout: string, name: string): string | null => new RegExp(`^${name}: (.+)$`, "m").exec(stdout)?.[1] ?? null;

const CLAIM_AT = "2026-12-30T08:00:00Z";
const claimRow = (session = "7f3a9c1e", leg = "2", at = CLAIM_AT) => `Claims: ${session} holds leg ${leg} · claimed ${at}\n`;

/* ------------------------------------------------------- the claim row grammar */

test("claim: the baton reader reads the Claims row back — holder session, leg and claimed time", () => {
  const baton = batonOf(`# Baton\n\nState: Active\nLegs: 1 → 2\nPhase: P2\n${claimRow("7f3a9c1e", "2", "2026-12-30T08:00:00Z")}`);
  assert.ok(baton.claim !== null, "the baton reads a claim row back");
  assert.equal(baton.claim.session, "7f3a9c1e", "the holder session is the claim's subject");
  assert.equal(baton.claim.leg, "2", "the claim names the leg the holder is running");
  assert.equal(baton.claim.claimedAt, "2026-12-30T08:00:00Z", "the claim carries the UTC instant it was taken");
});

test("claim: a baton with no Claims row is valid — the dual-shape reading names no claim", () => {
  const baton = batonOf("# Baton\n\nState: Active\nLegs: 1 → 2\nPhase: P2\n");
  assert.equal(baton.claim, null);
});

test("claim: a malformed Claims row is refused by the packet check, naming the published shape", () => {
  for (const bad of [
    "Claims: holds leg 2 · claimed 2026-12-30T08:00:00Z\n",
    "Claims: 7f3a9c1e holds leg 2\n",
    "Claims: 7f3a9c1e holds leg 2 · claimed 2026-13-30T08:00:00Z\n",
    "Claims: 7f3a9c1e holds leg two! · claimed 2026-12-30T08:00:00Z\n",
  ]) {
    const root = workspace({ extraBaton: bad });
    const result = runRelay(root, ["check", SLUG, "--global", path.join(root, "routes.json")]);
    assert.equal(result.status, 1, `a malformed claim refuses:\n${result.stdout}`);
    assert.match(result.stdout, /claim|Claims/i, "the fault names the claim grammar");
  }
});

test("claim: the well-formed Claims row passes the packet check and prints the claim line", () => {
  const root = workspace({ extraBaton: claimRow() });
  const result = runRelay(root, ["check", SLUG, "--global", path.join(root, "routes.json")]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  const claim = line(result.stdout, "claim");
  assert.ok(claim !== null, `the block prints the claim line:\n${result.stdout}`);
  assert.match(claim, /7f3a9c1e/, "the claim line names the holder");
});

/* ------------------------------------------------------------ the claim seam */

test("lease: claimLease writes the claim row together with the dispatched cursor", () => {
  const status = "# Baton\n\nState: Active\nLegs: 1 → 2\nPhase: P2\n";
  const result = claimLease({ statusText: status, leg: "2", session: "7f3a9c1e", transport: "pi-web", now: new Date("2026-12-30T08:00:00Z") });
  assert.match(result.statusText, /^Claims: 7f3a9c1e holds leg 2 · claimed 2026-12-30T08:00:00Z$/m, "the claim row lands in the baton");
  assert.match(result.statusText, /^Legs: 1 → 2 · dispatched \(session 7f3a9c1e · transport pi-web\)$/m, "the dispatched cursor lands with the claim");
  const baton = batonOf(result.statusText);
  assert.equal(baton.claim?.session, "7f3a9c1e");
  assert.equal(baton.session, "7f3a9c1e");
});

test("lease: claimLease is idempotent for the same holder and refuses a live claim held by another session", () => {
  const status = `# Baton\n\nState: Active\nLegs: 1 → 2\nPhase: P2\n${claimRow("7f3a9c1e", "2", "2026-12-30T08:00:00Z")}Legs: 1 → 2 · dispatched (session 7f3a9c1e · transport pi-web)\n`;
  const now = new Date("2026-12-30T08:01:00Z");
  const again = claimLease({ statusText: status, leg: "2", session: "7f3a9c1e", transport: "pi-web", now });
  assert.equal(again.statusText, status, "re-composing the same claim changes nothing");
  assert.throws(
    () => claimLease({ statusText: status, leg: "2", session: "c0ffee01", transport: "subagent", now }),
    (error: unknown) => error instanceof CheckoutLeaseRefusal && /7f3a9c1e/u.test(String((error as Error).message)),
    "a live claim held by another session refuses, naming the holder",
  );
});

test("lease: a claim older than the TTL reads as stale and is reclaimed with the previous holder named", () => {
  const status = `# Baton\n\nState: Active\nLegs: 1 → 2\nPhase: P2\n${claimRow("7f3a9c1e", "2", "2026-12-30T08:00:00Z")}Legs: 1 → 2 · dispatched (session 7f3a9c1e · transport pi-web)\n`;
  const now = new Date("2026-12-30T08:20:00Z"); // 20 min — past the 900 s TTL
  const result = claimLease({ statusText: status, leg: "2", session: "c0ffee01", transport: "subagent", now });
  const baton = batonOf(result.statusText);
  assert.equal(baton.claim?.session, "c0ffee01", "the reclaim names the new holder");
  assert.equal(baton.claim?.claimedAt, "2026-12-30T08:20:00Z", "the reclaim re-stamps the claim");
  assert.equal(result.reclaimedFrom, "7f3a9c1e", "the reclaim records the previous holder");
});

/* --------------------------------------------------------- the TTL and block */

test("lease: relay.leaseTtl is a schema key defaulting to 900 seconds, closed to a positive integer", () => {
  assert.equal(RELAY_LEASE_TTL_DEFAULT, 900, "the shipped default TTL is 900 seconds");
  assert.equal(DEFAULT_RELAY_LEASE_TTL_SECONDS, 900);
  assert.equal(normalizeRelayLeaseTtl(undefined), 900, "an absent value reads the shipped default");
  assert.equal(normalizeRelayLeaseTtl(600), 600);
  assert.equal(normalizeRelayLeaseTtl(0), 900, "a non-positive value never shortens the lease to zero");
  assert.equal(normalizeRelayLeaseTtl(-1), 900);
  assert.equal(normalizeRelayLeaseTtl("900"), 900);
});

test("lease: the checker prints a lease line naming the claim age against the configured TTL, stale past it, as advice never a fault", () => {
  const claimed = new Date(Date.now() - 20 * 60 * 1000).toISOString().replace(/\.\d+Z$/u, "Z");
  const staleRoot = workspace({ extraBaton: claimRow("7f3a9c1e", "2", claimed) });
  const stale = runRelay(staleRoot, ["check", SLUG, "--global", path.join(staleRoot, "routes.json")]);
  assert.equal(stale.status, 0, stale.stderr || stale.stdout);
  const lease = line(stale.stdout, "lease");
  assert.ok(lease !== null, `the check block carries the lease line:\n${stale.stdout}`);
  assert.match(lease, /stale/u, "a claim older than the TTL reads as stale");
  assert.match(lease, /7f3a9c1e/u, "the stale line names the previous holder");

  const fresh = new Date(Date.now() - 60 * 1000).toISOString().replace(/\.\d+Z$/u, "Z");
  const freshRoot = workspace({ extraBaton: claimRow("7f3a9c1e", "2", fresh) });
  const live = runRelay(freshRoot, ["check", SLUG, "--global", path.join(freshRoot, "routes.json")]);
  assert.equal(live.status, 0, live.stderr || live.stdout);
  assert.match(String(line(live.stdout, "lease")), /live|active/u, "a fresh claim reads as live");

  const none = workspace();
  const noClaim = runRelay(none, ["check", SLUG, "--global", path.join(none, "routes.json")]);
  assert.equal(noClaim.status, 0, noClaim.stderr || noClaim.stdout);
  assert.match(String(line(noClaim.stdout, "lease")), /none|no claim/u, "a claim-less packet names that no lease is held");
});

test("lease: a configured relay.leaseTtl shortens the TTL the checker grades against", () => {
  const claimed = new Date(Date.now() - 30 * 1000).toISOString().replace(/\.\d+Z$/u, "Z");
  const root = workspace({ extraBaton: claimRow("7f3a9c1e", "2", claimed), config: { relay: { leaseTtl: 10 } } });
  const result = runRelay(root, ["check", SLUG, "--global", path.join(root, "routes.json")]);
  assert.equal(result.status, 0, result.stderr || result.stdout);
  assert.match(String(line(result.stdout, "lease")), /stale/u, "a 30 s claim is stale against a 10 s TTL");
});

/* --------------------------------------------------------------- the contract */

test("contract: RELAY.md publishes the Claims row in relay-status@1 and the relay.leaseTtl key", () => {
  const relayDoc = fs.readFileSync(RELAY_DOC, "utf8");
  const block = /```text\nrelay-status@1\n([\s\S]*?)```/u.exec(relayDoc);
  assert.ok(block, "the contract publishes the relay-status@1 block");
  assert.match(block[1], /\nClaims \| Claims: <session> holds leg <leg> · claimed <YYYY-MM-DDTHH:MM:SSZ>/u, "the block carries the Claims row shape");
  assert.match(relayDoc, /relay\.leaseTtl/u, "the contract names the TTL key");
  const configDoc = fs.readFileSync(path.join(ROOT, "docs", "workflow", "CONFIG.md"), "utf8");
  assert.match(configDoc, /leaseTtl/u, "the config docs name relay.leaseTtl");
});
