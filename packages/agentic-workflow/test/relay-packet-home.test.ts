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
 * (`pi-web.ts`, the session marker and the daemon endpoint) keeps its own name,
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
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { buildManifest } from "../src/gate-receipt/index.ts";
import { RELAY_ROOT } from "../src/runner/unit-route.ts";
import { packetPathOf } from "../src/relay/Packet.ts";

const PKG = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(PKG, "src");

test("contract: the product-owned packet root is named once and resolves under .agentic-workflow", () => {
  assert.equal(RELAY_ROOT, ".agentic-workflow/relays");
});

test("contract: the packet walker's default lands in the product root", () => {
  const resolved = packetPathOf("/tmp/workspace", { dir: "docs/features/801-delta-corpus-pins", slug: "801-delta-corpus-pins" }, undefined);
  assert.equal(resolved.relative, ".agentic-workflow/relays/801-delta-corpus-pins");
  assert.equal(resolved.absolute, path.join("/tmp/workspace", ".agentic-workflow/relays/801-delta-corpus-pins"));
});

test("failure-path: an explicit --packet still wins over the default", () => {
  const resolved = packetPathOf("/tmp/workspace", { dir: "docs/features/801-delta-corpus-pins", slug: "801-delta-corpus-pins" }, ".pi-web/relays/801-delta-corpus-pins");
  assert.equal(resolved.relative, ".pi-web/relays/801-delta-corpus-pins");
});

test("the gate receipt's manifest sweep skips the product carrier like it skips the host's", async () => {
  // Behaviour, never spelling: two trees, one difference. A directory either
  // reaches the signed manifest or it does not, whatever the source calls it.
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "relay-packet-home-"));
  try {
    const carrier = "docs/features/901-fixture/SPEC.md";
    for (const dir of [".pi-web", ".agentic-workflow"]) {
      fs.mkdirSync(path.join(root, dir, "relays", "901-fixture"), { recursive: true });
      fs.writeFileSync(path.join(root, dir, "relays", "901-fixture", "status.md"), "# baton\n");
    }
    fs.mkdirSync(path.join(root, "docs", "features", "901-fixture"), { recursive: true });
    fs.writeFileSync(path.join(root, carrier), "# spec\n");

    const manifest = await buildManifest(root, ["docs/**", ".pi-web/**", ".agentic-workflow/**"]);
    const signed = manifest.map((entry) => entry.path);
    assert.ok(signed.includes(carrier), "a real carrier is signed");
    assert.deepEqual(
      signed.filter((relative) => /^\.(pi-web|agentic-workflow)\//u.test(relative)),
      [],
      "neither the host's data dir nor the product's carrier dir is receipt-signed evidence",
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

/** The sweep's one predicate: which lines of a shipped source file cite the
 *  host packet path. A path use is this unit's packet while naming the host's
 *  root, and the spelling never decides: one line carries both the host root
 *  and the relays segment — as a bare literal, a single-quoted string or a
 *  `path.join` call. The three shapes F10 caught the first pattern missing. */
function hostPathOffenders(text: string): string[] {
  const offenders: string[] = [];
  for (const [index, line] of text.split("\n").entries()) {
    if (!/["'`]\.pi-web["'`]/.test(line) && !/["'`]\.pi-web\//.test(line)) continue;
    if (!/["'`]relays["'`]|\/relays/.test(line)) continue;
    offenders.push(`${index + 1}: the line cites the host's packet path`);
  }
  return offenders;
}

/** Every shipped source file, recursively; the sweep reads text only. */
function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...sourceFiles(full));
    else if (entry.name.endsWith(".mjs") || entry.name.endsWith(".json")) out.push(full);
  }
  return out;
}

test("sweep: the three citation shapes F10 caught are offenders — a bare literal, a single quote and a join call", () => {
  const shapes = [
    `const home = ".pi-web/relays/801-fixture";`,
    `const home = '.pi-web/relays/801-fixture';`,
    `const home = path.join(".pi-web", "relays", unit.slug);`,
  ];
  const found = shapes.map((line) => hostPathOffenders(`${line}\n`).length > 0);
  assert.deepEqual(found, [true, true, true], "a path use never evades the sweep by its spelling");
});

test("sweep: no shipped product surface cites a host-owned packet path", () => {
  // The seam's own module names the host's data dir, deliberately — it reads the
  // session marker and the daemon endpoint. Every other citation is the vendor
  // lock this re-scope removes.
  //
  // A citation is a path USE, and the product says what that is: a host-owned
  // packet path is one that parses back as this unit's packet while naming the
  // host's root. A directory name in the walker's skip set parses as no packet
  // at all, so it can never be a defect — which is the distinction a bare text
  // match could not make.
  const SEAM = path.join(SRC, "runner", "pi-web.ts");
  const offenders: string[] = [];
  for (const file of sourceFiles(SRC)) {
    if (file === SEAM) continue;
    const text = fs.readFileSync(file, "utf8");
    if (hostPathOffenders(text).length > 0) offenders.push(path.relative(PKG, file));
  }
  assert.deepEqual(offenders, [], "the product never points at the host's packet home");
});

test("sweep: the command's usage string names the product default", () => {
  // Issue #858 retired the workspace forwarder this case used to read: the usage
  // text is the crate command's own, and the product path is still the only one
  // it documents.
  const usage = path.join(SRC, "relay", "Packet.ts");
  const text = fs.readFileSync(usage, "utf8") + fs.readFileSync(path.join(SRC, "..", "bin", "agentic-workflow.ts"), "utf8");
  assert.match(text, /\.agentic-workflow\/relays/u, "the CLI documents the product path");
  assert.doesNotMatch(text, /\.pi-web\/relays/u, "the CLI carries no host path");
});
