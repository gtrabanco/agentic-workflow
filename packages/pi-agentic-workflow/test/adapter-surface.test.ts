// test-obligation: protects=packages/pi-agentic-workflow/src,packages/pi-agentic-workflow/package.json obligations=boundary,distribution-contract
/**
 * AC2 — the pi package is a thin adapter over `@gtrabanco/pi-core`, and its
 * public surface is unchanged.
 *
 * Two observables:
 *   - every core-module import in the pi package goes through the
 *     `@gtrabanco/pi-core` package specifier — no deep reach into the core's
 *     `src/`, and no surviving copy of the moved core modules under this
 *     package's `src/`;
 *   - the public surface (the `pi` manifest key, `files`, and the
 *     config-extension contract) is frozen: its shape is asserted here, and a
 *     change is a contract change, not an edit this suite may absorb.
 */

import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const PKG_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SRC_DIR = join(PKG_DIR, "src");

/** Families that moved to pi-core: a module of these names in this package's src is a copy (IR6). */
const MOVED_FAMILIES = ["conductor", "routing", "guards", "config", "stateflow"];

function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...sourceFiles(full));
    else if (/\.(?:ts|mts|js|mjs)$/.test(entry)) out.push(full);
  }
  return out.sort();
}

test("pi package imports core only through the @gtrabanco/pi-core package specifier", () => {
  const offenders: string[] = [];
  const deepCore = /^(?:@gtrabanco\/pi-core\/src\/|\.\.\/+(?:(?:\.\.\/)*)packages\/pi-core\/)/;
  for (const file of sourceFiles(SRC_DIR)) {
    const source = readFileSync(file, "utf8");
    for (const match of source.matchAll(/(?:^|\n)\s*(?:import|export)\s+[^'"]*?from\s+["']([^"']+)["']/g)) {
      const spec = match[1];
      if (deepCore.test(spec)) offenders.push(`${file.slice(PKG_DIR.length + 1)}: ${spec}`);
    }
  }
  assert.deepEqual(offenders, [], `pi package reaches into core internals:\n${offenders.join("\n")}`);
});

test("the pi package keeps no copy of a moved core family under src/", () => {
  const entries = readdirSync(SRC_DIR);
  const copies = MOVED_FAMILIES.filter((family) => entries.includes(family) || entries.includes(`${family}.ts`));
  assert.deepEqual(copies, [], `moved core families still present in pi package src/: ${copies.join(", ")}`);
  assert.ok(existsSync(join(SRC_DIR, "extension", "index.ts")), "host-side extension entry missing");
});

test("the pi package public surface is unchanged — pi manifest, files, config-extension contract", () => {
  const manifest = JSON.parse(readFileSync(join(PKG_DIR, "package.json"), "utf8"));
  assert.ok(manifest.pi, "package.json lost its `pi` manifest key");
  for (const key of ["extensions", "skills", "prompts"]) {
    assert.ok(Array.isArray(manifest.pi[key]) && manifest.pi[key].length > 0, `pi manifest lost ${key}`);
  }
  for (const path of ["dist", "skills", "prompts"]) {
    assert.ok(Array.isArray(manifest.files) && manifest.files.includes(path), `files lost ${path}`);
  }
  const configPath = join(PKG_DIR, "agentic-workflow.config.json");
  assert.ok(existsSync(configPath), "agentic-workflow.config.json missing (config-extension@1 contract)");
  const contract = JSON.parse(readFileSync(configPath, "utf8")).contract;
  assert.equal(contract, "config-extension@1");
});
