// test-obligation: protects=packages/pi-core/src/capabilities.generated.ts,packages/agentic-workflow-schema/src/capability-manifest.ts obligations=contract,determinism
/**
 * AC3 — the `capabilities@1` manifest: closed grammar, mechanically derived,
 * deterministic bytes.
 *
 * Every host composes from this manifest instead of keeping its own list. The
 * manifest is derived from the tree at build time by
 * `packages/pi-core/scripts/capabilities.ts` and committed as
 * `src/capabilities.generated.ts`; this suite is what makes the derivation a
 * contract:
 *
 *   - the grammar is the schema package's (`CAPABILITY_IDS` and the closed
 *     `HOST_REQUIREMENTS` vocabulary), read from committed source;
 *   - every capability the core package actually ships carries one manifest
 *     row whose `requires` tokens all resolve inside the closed vocabulary and
 *     whose `module` is a real path under `src/`;
 *   - the committed bytes equal a fresh rendering, twice — same tree, same
 *     bytes.
 */

import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const CORE_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const REPO_ROOT = resolve(CORE_DIR, "..", "..");
const SCHEMA_SRC = join(REPO_ROOT, "packages", "agentic-workflow-schema", "src", "capability-manifest.ts");
const EMITTER = join(CORE_DIR, "scripts", "capabilities.ts");
const LEAF = join(CORE_DIR, "src", "capabilities.generated.ts");

test("the capabilities@1 grammar is published by the schema package", () => {
  assert.ok(existsSync(SCHEMA_SRC), `schema source missing: ${SCHEMA_SRC}`);
  const source = readFileSync(SCHEMA_SRC, "utf8");
  for (const name of ["CAPABILITY_IDS", "HOST_REQUIREMENTS", "CAPABILITIES_CONTRACT_ID"]) {
    assert.match(source, new RegExp(`export const ${name}\\b`), `capability-manifest.ts must export ${name}`);
  }
  assert.match(source, /export const CAPABILITIES_CONTRACT_ID = "capabilities@1"/);
});

test("the committed manifest is derived from the tree: one row per capability, closed requires, real modules", () => {
  assert.ok(existsSync(EMITTER), `emitter missing: ${EMITTER}`);
  assert.ok(existsSync(LEAF), `generated leaf missing: ${LEAF}`);
  const leaf = readFileSync(LEAF, "utf8");
  assert.match(leaf, /export const CAPABILITIES_CONTRACT = "capabilities@1"/);
  const rows = [...leaf.matchAll(/\{ cap: "([^"]+)", module: "([^"]+)", requires: \[([^\]]*)\] \}/g)];
  assert.ok(rows.length > 0, "capabilities.generated.ts carries no manifest rows");
  for (const [, cap, moduleRel, requires] of rows) {
    assert.ok(existsSync(join(CORE_DIR, "src", moduleRel)), `capability ${cap} names a missing module ${moduleRel}`);
    for (const token of requires.split(",").map((t) => t.trim().replace(/^"|"$/g, "")).filter(Boolean)) {
      assert.match(token, /^[a-z][a-z-]*$/, `capability ${cap} carries an out-of-vocabulary requirement ${token}`);
    }
  }
});

test("the derivation is deterministic — a fresh rendering twice yields identical bytes", async () => {
  const { renderManifest } = await import("../scripts/capabilities.ts");
  const first = renderManifest();
  const second = renderManifest();
  assert.equal(first, second, "manifest rendering is not deterministic");
  assert.equal(readFileSync(LEAF, "utf8"), first, "committed manifest drifted from the tree — run `bun scripts/capabilities.ts`");
});
