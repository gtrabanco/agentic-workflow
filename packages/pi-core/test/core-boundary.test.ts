// test-obligation: protects=packages/pi-core/src,packages/pi-core/package.json obligations=boundary,distribution-contract
/**
 * AC1 — the core package never imports a host.
 *
 * `@gtrabanco/pi-core` is the host-neutral half every future adapter composes
 * (Pi classic, Pi Roam, CLI, web). A host import — `@earendil-works/*`,
 * `pi-tui`, a host SDK path, or a relative reach into a host package — would
 * compile in this repo and break every consumer whose module graph does not
 * carry that host, so the boundary is machine-checked here: static imports,
 * dynamic `import()`/`require()` specifiers, and the package manifest's own
 * dependency sets.
 */

import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const CORE_DIR = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SRC_DIR = join(CORE_DIR, "src");

/** Every host-side package family an adapter owns; none may be named by core. */
const HOST_SPECIFIER = /^(?:@earendil-works\/|pi-tui(?:\/|$)|pi-coding-agent(?:\/|$)|pi-extensible|@gtrabanco\/pi-agentic-workflow(?:\/|$)|@gtrabanco\/pi-nan-agentic-workflow(?:\/|$))/;

/** A relative reach that escapes the package and lands in a sibling package. */
const SIBLING_REACH = /(?:^|["'`(])(?:\.\.\/)+(?:\.\.\/)?packages\/(?:pi-agentic-workflow|pi-nan-agentic-workflow)\//;

function sourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...sourceFiles(full));
    else if (/\.(?:ts|mts|js|mjs)$/.test(entry)) out.push(full);
  }
  return out.sort();
}

/** Every module specifier a file names: static imports/exports, dynamic import, require. */
function specifiers(source: string): string[] {
  const found: string[] = [];
  const patterns = [
    /\b(?:import|export)\s+(?:type\s+)?(?:[^'"]*?\s+from\s+)?["']([^"']+)["']/g,
    /\bimport\s*\(\s*["']([^"']+)["']\s*\)/g,
    /\brequire\s*\(\s*["']([^"']+)["']\s*\)/g,
  ];
  for (const re of patterns) {
    for (const match of source.matchAll(re)) found.push(match[1]);
  }
  return found;
}

test("pi-core src imports no host module (no @earendil-works, pi-tui, or host SDK specifier)", () => {
  const offenders: string[] = [];
  for (const file of sourceFiles(SRC_DIR)) {
    const source = readFileSync(file, "utf8");
    for (const spec of specifiers(source)) {
      if (HOST_SPECIFIER.test(spec)) offenders.push(`${file.slice(CORE_DIR.length + 1)}: ${spec}`);
      else if (SIBLING_REACH.test(`"${spec}"`)) offenders.push(`${file.slice(CORE_DIR.length + 1)}: ${spec}`);
    }
  }
  assert.deepEqual(offenders, [], `pi-core must stay host-neutral; offending imports:\n${offenders.join("\n")}`);
});

test("pi-core package.json declares no host dependency and no host in its dependency sets", () => {
  const manifest = JSON.parse(readFileSync(join(CORE_DIR, "package.json"), "utf8"));
  const sets = ["dependencies", "peerDependencies", "optionalDependencies", "devDependencies"];
  const offenders: string[] = [];
  for (const set of sets) {
    for (const name of Object.keys(manifest[set] ?? {})) {
      if (HOST_SPECIFIER.test(name)) offenders.push(`${set}: ${name}`);
    }
  }
  assert.deepEqual(offenders, [], `pi-core package.json carries host package(s): ${offenders.join(", ")}`);
});
