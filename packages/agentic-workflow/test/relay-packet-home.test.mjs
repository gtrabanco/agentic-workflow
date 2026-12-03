#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/relay/Packet.mjs obligations=contract,failure-path

/**
 * relay-packet-home.test.mjs — the Relay packet home is product state (issue
 * #799, owner re-scope S7/D6).
 *
 * The packet (charter, baton, log, decisions) belongs to the project that runs
 * the unit, not to the agent host that displays it: `.agentic-workflow/relays/
 * <unit-slug>/`. The crate names that path in exactly two places — the router's
 * `RELAY_ROOT` and the packet walker's default — while the host integration
 * (`pi-web.mjs`, the session marker and the daemon endpoint) keeps its own name,
 * because it is the seam that dispatches a leg, never the packet's home.
 *
 * What is pinned:
 *
 *   the constant     one product path, named once, used by both readers;
 *   the default      `packetPathOf` resolves `<workspace>/.agentic-workflow/relays/<slug>`;
 *   the walker       the gate receipt's manifest sweep skips the product carrier
 *                    directory like it skips the host's;
 *   the sweep        no shipped source cites a host-owned packet path — vendor
 *                    locking in the product surface is the defect this re-scope
 *                    removes, so the sweep fails closed on a regression.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { RELAY_ROOT } from "../src/runner/unit-route.mjs";
import { packetPathOf } from "../src/relay/Packet.mjs";

const PKG = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(PKG, "src");

test("contract: the product-owned packet root is named once and resolves under .agentic-workflow", () => {
  assert.equal(RELAY_ROOT, ".agentic-workflow/relays");
});

test("contract: the packet walker's default lands in the product root", () => {
  const resolved = packetPathOf("/tmp/workspace", { slug: "801-delta-corpus-pins" }, undefined);
  assert.equal(resolved.relative, ".agentic-workflow/relays/801-delta-corpus-pins");
  assert.equal(resolved.absolute, path.join("/tmp/workspace", ".agentic-workflow/relays/801-delta-corpus-pins"));
});

test("failure-path: an explicit --packet still wins over the default", () => {
  const resolved = packetPathOf("/tmp/workspace", { slug: "801-delta-corpus-pins" }, ".pi-web/relays/801-delta-corpus-pins");
  assert.equal(resolved.relative, ".pi-web/relays/801-delta-corpus-pins");
});

test("the gate receipt's manifest sweep skips the product carrier like it skips the host's", () => {
  const receipt = fs.readFileSync(path.join(SRC, "gate-receipt", "index.mjs"), "utf8");
  const skip = /const SKIP_DIRS = new Set\(\[([^\]]*)\]\)/u.exec(receipt);
  assert.ok(skip !== null, "the skip set is declared");
  assert.match(skip[1], /"\.pi-web"/u, "the host's data dir stays skipped");
  assert.match(skip[1], /"\.agentic-workflow"/u, "the product's carrier dir is skipped — neither is receipt-signed evidence");
});

/** Every shipped source file, recursively; the sweep reads text only. */
function sourceFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...sourceFiles(full));
    else if (entry.name.endsWith(".mjs") || entry.name.endsWith(".json")) out.push(full);
  }
  return out;
}

test("sweep: no shipped product surface cites a host-owned packet path", () => {
  // The seam's own module names the host's data dir, deliberately — it reads the
  // session marker and the daemon endpoint. Every other citation is the vendor
  // lock this re-scope removes.
  const SEAM = path.join(SRC, "runner", "pi-web.mjs");
  const offenders = [];
  for (const file of sourceFiles(SRC)) {
    if (file === SEAM) continue;
    const text = fs.readFileSync(file, "utf8");
    // A citation is a path USE — a default, a template, a printed pointer — not
    // a directory name in a skip set, which is a directory the walker must not
    // sign. Both forms are read; only the path use is a defect.
    if (/\.pi-web\/relays/u.test(text)) offenders.push(path.relative(PKG, file));
  }
  assert.deepEqual(offenders, [], "the product never points at the host's packet home");
});

test("sweep: the workspace shim's usage string names the product default", () => {
  const shim = fs.readFileSync(path.join(PKG, "..", "..", "scripts", "relay-packet.mjs"), "utf8");
  assert.match(shim, /\.agentic-workflow\/relays\/<slug>/u, "the CLI usage documents the product path");
  assert.doesNotMatch(shim, /\.pi-web\/relays/u, "the CLI usage carries no host path");
});
