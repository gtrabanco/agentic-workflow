#!/usr/bin/env bun
/**
 * package-build.ts — the single emit owner for the four workspace packages
 * (unit 1042 D1: `bun build --library` replaces the `tsc` build leg).
 *
 * Every non-ambient `src/**\/*.ts` module is an entry, so the emitted tree
 * keeps exactly one `.js` + one `.d.ts` per source module — the shape tsc's
 * `--declaration` emit produced. Bun's `--library` form additionally lands a
 * `dist/package.json`, a per-entry `.aot.ts` companion, and copies the
 * package's README/LICENSE wrappers; those extras are pruned here so the
 * published tarball carries the same file surface as before.
 *
 * Ambient `*.d.ts` sources are not entries and are not copied: tsc's
 * `--declaration` emit never landed them in `dist/` either.
 *
 * Usage: bun scripts/package-build.ts <package-dir>
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.argv[2];
if (!root) {
  process.stderr.write("package-build: usage: bun scripts/package-build.ts <package-dir>\n");
  process.exit(2);
}
const PACKAGE_ROOT = path.resolve(root);
const SRC = path.join(PACKAGE_ROOT, "src");
const DIST = path.join(PACKAGE_ROOT, "dist");

/** Every `.ts` module under `src/`, ambient `*.d.ts` excluded. */
function entries(dir: string, prefix = "src"): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = path.join(prefix, entry.name);
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...entries(full, rel));
    else if (entry.name.endsWith(".ts") && !entry.name.endsWith(".d.ts")) out.push(rel);
  }
  return out;
}

const ENTRIES = entries(SRC).sort();
if (ENTRIES.length === 0) {
  process.stderr.write(`package-build: no entries under ${SRC}\n`);
  process.exit(1);
}

fs.rmSync(DIST, { recursive: true, force: true });

const result = spawnSync(
  "bun",
  ["build", ...ENTRIES, "--outdir", "dist", "--library", "--entry-naming", "[name].[ext]"],
  { cwd: PACKAGE_ROOT, encoding: "utf8", env: process.env },
);
// `--library` warns for every `exports` entry its own generated dist manifest
// does not see built (the JSON Schema projections are static files, not
// entries) — those warnings are noise; a real failure still exits non-zero.
const warnings = (result.stderr ?? "")
  .split("\n")
  .filter((line) => line.length > 0 && !line.startsWith("warn: dist/package.json has no "));
if (result.error || result.status !== 0) {
  process.stderr.write(warnings.join("\n") + "\n");
  process.stderr.write(`package-build: bun build --library failed (exit ${result.status ?? "spawn-error"})\n`);
  process.exit(result.status ?? 1);
}

// Prune the `--library` wrappers: the package manifest already describes the
// exports and files, and the `.aot.ts` companions are bun-compile artifacts no
// consumer imports from the published tree.
for (const name of fs.readdirSync(DIST)) {
  if (
    name === "package.json" ||
    name === "LICENSE" ||
    name === "README.md" ||
    name.endsWith(".aot.ts")
  ) {
    fs.rmSync(path.join(DIST, name), { recursive: true, force: true });
  }
}
