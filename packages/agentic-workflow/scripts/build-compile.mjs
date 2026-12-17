#!/usr/bin/env bun
// build-compile.mjs — the AOT compile of the runner binary (unit 1011, S1).
//
// `bun run build:compile` in the crate compiles the host target with
// `bun compile --trim` through the one owner of the compile contract
// (`scripts/compile-surface.mjs` at the repository root): the asset list, the
// version floor, the output path and the hash marker. The binary and its
// marker are gitignored build output under `dist-compile/`.
//
// Usage
//   bun run build:compile              (host target)
//   bun run build:compile -- <target>  (an explicit target from the eight)

import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const packageDir = path.dirname(here);
const root = path.resolve(packageDir, "..", "..");

const { COMPILE_OUTDIR, HOST_TARGET, compileBinaryPath, ensureCompileBuild } = await import(
  path.join(root, "scripts", "compile-surface.mjs")
);

const requestedTarget = process.argv.slice(2).find((arg) => !arg.startsWith("--")) ?? HOST_TARGET;
if (requestedTarget === null) {
  process.stderr.write(`build:compile: no bun target for ${process.platform}-${process.arch}\n`);
  process.exit(2);
}

const manifest = JSON.parse(await import("node:fs").then((fs) => fs.readFileSync(path.join(packageDir, "package.json"), "utf8")));
const bunVersion = (() => {
  try {
    const probe = spawnSync("bun", ["--version"], { encoding: "utf8" });
    return probe.status === 0 ? probe.stdout.trim() : null;
  } catch {
    return null;
  }
})();

const result = ensureCompileBuild({
  packageDir,
  bunVersion,
  target: requestedTarget,
  outdir: COMPILE_OUTDIR,
  version: manifest.version,
  spawn: spawnSync,
});

if (result.outcome === "built") {
  const outfile = result.outfile ?? compileBinaryPath({ outdir: COMPILE_OUTDIR, target: requestedTarget });
  process.stderr.write(
    `build:compile: ${requestedTarget} → ${path.relative(root, outfile)} (${(result.ms / 1000).toFixed(1)}s, ${existsSync(outfile) ? "present" : "MISSING"})\n`,
  );
  process.exit(0);
}
process.stderr.write(`build:compile: ${result.detail ?? result.outcome}\n`);
if (result.output) process.stderr.write(`${result.output}\n`);
process.exit(result.outcome === "below-floor" || result.outcome === "unavailable" ? 1 : 1);
