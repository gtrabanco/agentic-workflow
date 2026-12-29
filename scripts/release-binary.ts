#!/usr/bin/env node
/**
 * release-binary.ts — the release contract of the AOT runner binary (unit 1011, S4).
 *
 * One owner for what the release workflow publishes and how: the eight-target
 * matrix (six hosts plus the two linux libcs — `bun-linux-x64` and
 * `bun-linux-x64-musl` are distinct assets, so a row is a target, not a host),
 * the asset name each row uploads, the SHA-256 sidecar's name and shape, the
 * matching npm optional platform package (D12 supersedes D1's npm route) and
 * the CLI the workflow calls to expand the matrix, stage a binary into its
 * platform package and hash an asset.
 *
 * D12: every target publishes BOTH a GitHub Release asset with its sidecar AND
 * an npm optional platform package (`@gtrabanco/agentic-workflow-<os>-<arch>`)
 * whose `os`/`cpu`/`libc` selectors make npm/bun install only the host package.
 * The crate's `optionalDependencies` pin those packages exactly; its launcher
 * executes the host package's payload and falls back to the shipped JS CLI when
 * the optional package is absent. D5: the release toolchain is the committed
 * bun pin (`.bun-version`); the workflow reads it like every other workflow
 * here.
 *
 * fix 1149 — the per-row payload mode (`aot | jit | js`, D1–D3): a native row
 * compiles an AOT binary; a non-native row publishes the crate's emitted
 * `dist/bin/agentic-workflow-cli.js` as `bin/cli.mjs` (no second build) unless a
 * recorded beats-JS receipt — measured by `scripts/bench-aot.ts`'s `js` arm —
 * licenses `jit`. `resolveRowMode` consults the measured AOT-cross probe
 * (`supportsAotCrossCompile`), so a row flips to `aot` the day bun compiles AOT
 * across targets, with no data edit. The eight platform packages keep
 * publishing; only their payload content is mode-decided.
 *
 * Everything here is a pure decision over strings and files so the suite can
 * prove it without a compiler or a network.
 */

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { CRATE_PACKAGE_DIR, compileBinaryPath, ensureCompileBuild, supportsAotCrossCompile } from "./compile-surface.ts";
import type { Spawn } from "./compile-surface.ts";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/**
 * The eight bun compile targets the workflow builds, in the order the release
 * documents them. `libc` distinguishes the two linux rows — a darwin or
 * windows row carries no libc axis — and `os` is the GitHub runner label the
 * matrix row selects (`macos` is the only darwin label GitHub offers).
 *
 * #1046: `--aot` cannot cross-compile (bun refuses: "It only builds for the
 * platform it runs on"), so every row declares whether its target compiles
 * AOT and where. The two glibc linux rows compile on native linux runners
 * and the darwin rows on native macos runners (`aot: true`); the windows
 * rows and the two musl rows keep the JIT cross-compile — no native musl
 * runner exists on GitHub and AOT refuses a foreign `--target` — with the
 * `reason` naming why and `runner` carrying the runs-on label.
 */
/** The closed payload-mode vocabulary a matrix row publishes (fix 1149, D1). */
export type PayloadMode = "aot" | "jit" | "js";

/** One recorded beats-JS receipt row (the bench-aot js arm): `beatsJs` answers
 *  whether the cross binary measured faster than the JS build on that target. */
export interface BeatsJsReceipt {
  target: string;
  beatsJs: boolean;
}

/** One row of the eight-target release matrix. */
export interface ReleaseMatrixRow {
  target: string;
  asset: string;
  os: string;
  libc?: string;
  aot: boolean;
  /** The payload mode the row publishes (fix 1149, D1): `aot` on a native row,
   *  `js` on a non-native row without a recorded beats-JS receipt, `jit` only
   *  when the receipt says the cross binary beat the JS build. */
  mode: PayloadMode;
  runner: string;
  reason?: string;
  platformPackage: string;
  platformDir: string;
  npmOs: string;
  npmCpu: string;
  npmLibc?: string;
}

/** One npm optional platform package derived from a matrix row. */
export interface PlatformPackage {
  target: string;
  name: string;
  dirName: string;
  os: string;
  cpu: string;
  libc: string | null;
  binary: string;
  asset: string;
}

/** The digest + sidecar path `writeSidecar` returns. */
export interface SidecarResult {
  digest: string;
  sidecarPath: string;
}

/** A CLI result: exit status plus the stdout and stderr strings. */
export interface CliResult {
  status: number;
  stdout: string;
  stderr: string;
}

export const RELEASE_MATRIX: readonly ReleaseMatrixRow[] = Object.freeze([
  Object.freeze({ target: "bun-linux-x64", asset: "agentic-workflow-linux-x64", os: "linux", libc: "glibc", aot: true, mode: "aot", runner: "ubuntu-latest", platformPackage: "@gtrabanco/agentic-workflow-linux-x64", platformDir: "agentic-workflow-linux-x64", npmOs: "linux", npmCpu: "x64", npmLibc: "glibc" }),
  Object.freeze({ target: "bun-linux-arm64", asset: "agentic-workflow-linux-arm64", os: "linux", libc: "glibc", aot: true, mode: "aot", runner: "ubuntu-24.04-arm", platformPackage: "@gtrabanco/agentic-workflow-linux-arm64", platformDir: "agentic-workflow-linux-arm64", npmOs: "linux", npmCpu: "arm64", npmLibc: "glibc" }),
  Object.freeze({ target: "bun-linux-x64-musl", asset: "agentic-workflow-linux-x64-musl", os: "linux", libc: "musl", aot: false, mode: "js", runner: "ubuntu-latest", reason: "no native musl runner exists — the js payload ships until a recorded beats-JS receipt licenses a cross binary", platformPackage: "@gtrabanco/agentic-workflow-linux-x64-musl", platformDir: "agentic-workflow-linux-x64-musl", npmOs: "linux", npmCpu: "x64", npmLibc: "musl" }),
  Object.freeze({ target: "bun-linux-arm64-musl", asset: "agentic-workflow-linux-arm64-musl", os: "linux", libc: "musl", aot: false, mode: "js", runner: "ubuntu-24.04-arm", reason: "no native musl runner exists — the js payload ships until a recorded beats-JS receipt licenses a cross binary", platformPackage: "@gtrabanco/agentic-workflow-linux-arm64-musl", platformDir: "agentic-workflow-linux-arm64-musl", npmOs: "linux", npmCpu: "arm64", npmLibc: "musl" }),
  Object.freeze({ target: "bun-windows-x64", asset: "agentic-workflow-windows-x64.exe", os: "windows", aot: false, mode: "js", runner: "windows-latest", reason: "--aot refuses a cross-compile and the windows AOT toolchain is unverified in CI — the js payload ships until a beats-JS receipt or the AOT-cross probe flips the row", platformPackage: "@gtrabanco/agentic-workflow-win32-x64", platformDir: "agentic-workflow-win32-x64", npmOs: "win32", npmCpu: "x64" }),
  Object.freeze({ target: "bun-windows-arm64", asset: "agentic-workflow-windows-arm64.exe", os: "windows", aot: false, mode: "js", runner: "windows-11-arm", reason: "--aot refuses a cross-compile and the windows AOT toolchain is unverified in CI — the js payload ships until a beats-JS receipt or the AOT-cross probe flips the row", platformPackage: "@gtrabanco/agentic-workflow-win32-arm64", platformDir: "agentic-workflow-win32-arm64", npmOs: "win32", npmCpu: "arm64" }),
  Object.freeze({ target: "bun-darwin-x64", asset: "agentic-workflow-darwin-x64", os: "macos", aot: true, mode: "aot", runner: "macos-15-intel", platformPackage: "@gtrabanco/agentic-workflow-darwin-x64", platformDir: "agentic-workflow-darwin-x64", npmOs: "darwin", npmCpu: "x64" }),
  Object.freeze({ target: "bun-darwin-arm64", asset: "agentic-workflow-darwin-arm64", os: "macos", aot: true, mode: "aot", runner: "macos-latest", platformPackage: "@gtrabanco/agentic-workflow-darwin-arm64", platformDir: "agentic-workflow-darwin-arm64", npmOs: "darwin", npmCpu: "arm64" }),
]);

/**
 * The payload mode one target publishes (fix 1149, D1–D2). Native rows compile
 * AOT. A non-native row publishes `js` unless:
 *   - the AOT-cross probe says the toolchain can compile AOT for a foreign
 *     target (`probeCross`), in which case the row flips to `aot` (the owner's
 *     S2a flip — the day bun ships AOT cross-compilation no data edit is
 *     needed), or
 *   - a recorded beats-JS receipt says the cross binary beat the JS build, in
 *     which case `jit` is legal (S2: "solo con un recibo que lo demuestre más
 *     rápido"). No receipt, no JIT.
 */
export function payloadModeOf(
  target: string,
  { receipts = [], probeCross = false }: { receipts?: readonly BeatsJsReceipt[]; probeCross?: boolean } = {},
): PayloadMode {
  const row = RELEASE_MATRIX.find((entry) => entry.target === target);
  if (row === undefined) throw new Error(`unknown target: ${target}`);
  if (row.aot) return "aot";
  if (probeCross) return "aot";
  const receipt = receipts.find((entry) => entry.target === target);
  return receipt?.beatsJs === true ? "jit" : "js";
}

/**
 * The effective payload mode of one row at staging time (fix 1149, AC4): a
 * native row is `aot` without probing; a non-native row takes the AOT-cross
 * probe's answer — a passing probe flips the row to `aot` (the S2a flip with no
 * data edit), a failing one keeps `js` (barring a beats-JS receipt). The probe
 * is injected and defaults to the measured `supportsAotCrossCompile`.
 */
export function resolveRowMode(
  target: string,
  { probe = null, receipts = [] }: { probe?: ((target: string) => boolean) | null; receipts?: readonly BeatsJsReceipt[] } = {},
): { target: string; mode: PayloadMode } {
  const row = RELEASE_MATRIX.find((entry) => entry.target === target);
  if (row === undefined) throw new Error(`unknown target: ${target}`);
  if (row.mode === "aot" || row.aot) return { target, mode: "aot" };
  const probeCross = probe !== null ? probe(target) : false;
  return { target, mode: payloadModeOf(target, { receipts, probeCross }) };
}

/** The eight npm optional platform packages derived from the matrix. */
export const PLATFORM_PACKAGES: readonly PlatformPackage[] = Object.freeze(
  RELEASE_MATRIX.map((row) =>
    Object.freeze({
      target: row.target,
      name: row.platformPackage,
      dirName: row.platformDir,
      os: row.npmOs,
      cpu: row.npmCpu,
      libc: row.npmLibc ?? null,
      binary: `bin/${row.npmOs === "win32" ? "agentic-workflow.exe" : "agentic-workflow"}`,
      asset: row.asset,
    }),
  ),
);

/** The platform package for one bun compile target, or null for an unknown target. */
export function platformPackageFor(target: string): PlatformPackage | null {
  return PLATFORM_PACKAGES.find((pkg) => pkg.target === target) ?? null;
}

/** Copy one compiled binary into its workspace platform package's `bin/` directory. */
export function stagePlatformBinary({
  target,
  binary,
  root = REPO_ROOT,
}: {
  target: string;
  binary: string;
  root?: string;
}): { target: string; packageName: string; dir: string; binary: string } {
  const pkg = platformPackageFor(target);
  if (pkg === null) throw new Error(`unknown target: ${target}`);
  const packageDir = path.join(path.resolve(root), "packages", pkg.dirName);
  const manifestPath = path.join(packageDir, "package.json");
  if (!existsSync(manifestPath)) throw new Error(`platform package manifest absent: ${manifestPath}`);
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as { name?: string };
  if (manifest.name !== pkg.name) throw new Error(`platform package manifest names ${String(manifest.name)}, expected ${pkg.name}`);
  if (!existsSync(binary)) throw new Error(`compiled binary absent: ${binary}`);
  const dest = path.join(packageDir, pkg.binary);
  mkdirSync(path.dirname(dest), { recursive: true });
  copyFileSync(binary, dest);
  chmodSync(dest, 0o755);
  return { target, packageName: pkg.name, dir: packageDir, binary: dest };
}

/**
 * Bundle one JS CLI entry into a self-contained payload file (fix 1149, D3).
 * The crate's emitted `dist/bin/agentic-workflow-cli.js` is a no-bundle
 * transpile that imports sibling `dist/` modules; a js-mode platform package
 * ships only `bin/`, so the payload must resolve its dependencies inside one
 * file. `bun build --target=node` (the same bundler the crate emit uses,
 * without `--no-bundle`) produces that file: whatever entry is handed in —
 * the emitted CLI or an already-bundled payload — the output is a lone file
 * that runs under plain node from any directory.
 */
export function bundleJsPayload({
  cli,
  outfile,
  spawn = spawnSync,
}: {
  cli: string;
  outfile: string;
  spawn?: typeof spawnSync;
}): { outfile: string; bytes: number } {
  if (!existsSync(cli)) throw new Error(`JS CLI build absent: ${cli}`);
  mkdirSync(path.dirname(path.resolve(outfile)), { recursive: true });
  const result = spawn("bun", ["build", cli, "--target=node", "--outfile", outfile], {
    cwd: REPO_ROOT,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (result.error !== undefined || result.status !== 0) {
    const detail = result.error?.message ?? ((result.stderr ?? "").trim() || `exit ${result.status ?? "?"}`);
    throw new Error(`JS payload bundle failed for ${cli}: ${detail}`);
  }
  if (!existsSync(outfile)) throw new Error(`JS payload bundle wrote nothing: ${outfile}`);
  return { outfile, bytes: statSync(outfile).size };
}

/**
 * Stage the crate's JS CLI as a js-mode row's payload (fix 1149, D3).
 * The payload lands at the platform package's `bin/cli.mjs` **bundled** — the
 * crate's emitted `dist/bin/agentic-workflow-cli.js` is a no-bundle transpile
 * whose sibling imports do not resolve inside a platform package's `bin/`, so
 * staging bundles it with `bundleJsPayload` into a lone runnable file. A row
 * whose mode is not `js` is refused here: the wrong staging route must never
 * silently replace a binary payload with JS or the reverse.
 */
export function stagePlatformJs({
  target,
  cli,
  root = REPO_ROOT,
  spawn = spawnSync,
}: {
  target: string;
  cli: string;
  root?: string;
  spawn?: typeof spawnSync;
}): { target: string; packageName: string; dir: string; binary: string; staged: string; mode: PayloadMode } {
  const pkg = platformPackageFor(target);
  if (pkg === null) throw new Error(`unknown target: ${target}`);
  const row = RELEASE_MATRIX.find((entry) => entry.target === target);
  if (row !== undefined && row.mode !== "js") {
    throw new Error(`${target} carries mode ${row.mode}, not js — stagePlatformJs stages js rows only`);
  }
  const packageDir = path.join(path.resolve(root), "packages", pkg.dirName);
  const manifestPath = path.join(packageDir, "package.json");
  if (!existsSync(manifestPath)) throw new Error(`platform package manifest absent: ${manifestPath}`);
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as { name?: string };
  if (manifest.name !== pkg.name) throw new Error(`platform package manifest names ${String(manifest.name)}, expected ${pkg.name}`);
  if (!existsSync(cli)) throw new Error(`JS CLI build absent: ${cli}`);
  const dest = path.join(packageDir, "bin", "cli.mjs");
  bundleJsPayload({ cli, outfile: dest, spawn });
  chmodSync(dest, 0o755);
  return { target, packageName: pkg.name, dir: packageDir, binary: dest, staged: dest, mode: "js" };
}

/**
 * Compile/stage every target into its workspace platform package, respecting
 * the per-row payload mode (fix 1149): `aot`/`jit` rows compile through the one
 * compile surface and stage a binary; `js` rows stage the crate's emitted JS
 * CLI build as `bin/cli.mjs` without compiling. Used by the canary publish path
 * (one runner, all eight packages); the stable matrix stages one target per
 * native runner instead.
 */
export function stageAllPlatformBinaries({
  root = REPO_ROOT,
  outdir = "release-out/platform-build",
  spawn = spawnSync,
  jsCli = path.join(CRATE_PACKAGE_DIR, "dist", "bin", "agentic-workflow-cli.js"),
}: {
  root?: string;
  outdir?: string;
  spawn?: typeof spawnSync;
  jsCli?: string;
} = {}): Array<{ target: string; packageName: string; dir: string; binary: string; mode: PayloadMode }> {
  const resolvedRoot = path.resolve(root);
  const buildRoot = path.resolve(resolvedRoot, outdir);
  const staged: Array<{ target: string; packageName: string; dir: string; binary: string; mode: PayloadMode }> = [];
  const probe = (target: string): boolean => supportsAotCrossCompile({ target, spawn: spawn as unknown as Spawn });
  for (const pkg of PLATFORM_PACKAGES) {
    const { mode } = resolveRowMode(pkg.target, { probe });
    if (mode === "js") {
      const stagedJs = stagePlatformJs({ target: pkg.target, cli: jsCli, root: resolvedRoot });
      staged.push({ target: stagedJs.target, packageName: stagedJs.packageName, dir: stagedJs.dir, binary: stagedJs.staged, mode });
      continue;
    }
    const outfile = path.join(buildRoot, pkg.target, path.basename(pkg.binary));
    const compiled = compileTarget({ target: pkg.target, outfile, spawn });
    if (compiled.outcome !== "built") {
      throw new Error(`compile ${pkg.target} failed: ${compiled.detail ?? "unknown error"}`);
    }
    const stagedBinary = stagePlatformBinary({ target: pkg.target, binary: outfile, root: resolvedRoot });
    staged.push({ target: stagedBinary.target, packageName: stagedBinary.packageName, dir: stagedBinary.dir, binary: stagedBinary.binary, mode });
  }
  return staged;
}

/** The sidecar's name: the asset's own name plus the algorithm extension. */
export function sidecarName(asset: string): string {
  return `${asset}.sha256`;
}

/**
 * The sidecar's single line — the shape `sha256sum -c` reads: the lowercase
 * hex digest, two spaces, the asset basename, a newline. The reader's own
 * filename is what it compares against, so the line names the asset, never a
 * path.
 */
export function sidecarLine(digest: string, asset: string): string {
  return `${digest}  ${asset}\n`;
}

/** The SHA-256 digest of one file, lowercase hex. */
export function fileDigest(filePath: string): string {
  return createHash("sha256").update(readFileSync(filePath)).digest("hex");
}

/** Write `<asset>.sha256` beside an asset and return both the path and the digest. */
export function writeSidecar(assetPath: string): SidecarResult {
  const digest = fileDigest(assetPath);
  const sidecarPath = `${assetPath}.sha256`;
  writeFileSync(sidecarPath, sidecarLine(digest, path.basename(assetPath)));
  return { digest, sidecarPath };
}

/**
 * The module's CLI. `matrix` prints the eight rows as JSON for the workflow's
 * matrix expansion; `sidecar <asset>` writes the sidecar beside an asset and
 * prints `{ digest, sidecarPath }`; `stage` copies one compiled binary into its
 * platform package, `stage-js` stages a js row's JS payload at `bin/cli.mjs`
 * and `stage-all` compiles/stages every target. An unknown command or an absent
 * asset is a refusal on stderr with a non-zero status, never a silent success.
 */
/**
 * Compile one release target through the unit's one compile surface and copy
 * the artifact to `outfile`. The compile surface owns the argv, the asset list
 * and the floor check — this only names the target and the destination.
 */
export function compileTarget({ target, outfile, spawn = spawnSync }: { target?: string; outfile?: string; spawn?: typeof spawnSync } = {}) {
  if (!target || !outfile) throw new Error("compileTarget needs a target and an outfile");
  const outdir = path.dirname(path.resolve(outfile));
  const result = ensureCompileBuild({
    packageDir: CRATE_PACKAGE_DIR,
    bunVersion: null,
    target,
    outdir,
    version: crateVersionOfCrate(),
    spawn,
  } as Parameters<typeof ensureCompileBuild>[0]);
  if (result.outcome !== "built") {
    return { outcome: result.outcome, detail: result.detail ?? `compile ${result.outcome}`, output: result.output };
  }
  const built = result.outfile ?? compileBinaryPath({ outdir, target });
  mkdirSync(path.dirname(outfile), { recursive: true });
  copyFileSync(built, outfile);
  return { outcome: "built", ms: result.ms, target, outfile };
}

function crateVersionOfCrate(): string {
  try {
    return JSON.parse(readFileSync(path.join(CRATE_PACKAGE_DIR, "package.json"), "utf8")).version ?? "0.0.0";
  } catch {
    return "0.0.0";
  }
}

/**
 * The module's CLI. `matrix` prints the eight rows as JSON for the workflow's
 * matrix expansion; `sidecar <asset>` writes the sidecar beside an asset and
 * prints `{ digest, sidecarPath }`; `compile --target <t> --outfile <path>`
 * compiles one row through the compile surface. An unknown command, an absent
 * asset or a below-floor toolchain is a refusal on stderr with a non-zero
 * status, never a silent success.
 */
export function runCli(argv: string[]): CliResult {
  const [command, ...rest] = argv;
  if (command === "matrix") {
    return { status: 0, stdout: `${JSON.stringify(RELEASE_MATRIX)}\n`, stderr: "" };
  }
  if (command === "sidecar") {
    const assetPath = rest[0];
    if (!assetPath) return { status: 2, stdout: "", stderr: "release-binary sidecar needs an asset path\n" };
    try {
      const result = writeSidecar(assetPath);
      return { status: 0, stdout: `${JSON.stringify(result)}\n`, stderr: "" };
    } catch (error) {
      const err = error as { code?: string; message?: string } | null;
      return { status: 1, stdout: "", stderr: `${err?.code ?? "ERR"} ${err?.message ?? ""}\n` };
    }
  }
  if (command === "compile") {
    const flag = (name: string): string | null => {
      const index = rest.indexOf(name);
      return index === -1 ? null : rest[index + 1] ?? null;
    };
    const target = flag("--target");
    const outfile = flag("--outfile");
    if (!target || !outfile) {
      return { status: 2, stdout: "", stderr: "release-binary compile needs --target <t> --outfile <path>\n" };
    }
    const result = compileTarget({ target, outfile });
    if (result.outcome !== "built") {
      return { status: 1, stdout: "", stderr: `compile: ${result.detail}\n${result.output ?? ""}${result.output ? "\n" : ""}` };
    }
    return { status: 0, stdout: `${JSON.stringify({ target: result.target, outfile: result.outfile, ms: result.ms })}\n`, stderr: "" };
  }
  if (command === "stage") {
    const flag = (name: string): string | null => {
      const index = rest.indexOf(name);
      return index === -1 ? null : rest[index + 1] ?? null;
    };
    const target = flag("--target");
    const binary = flag("--binary");
    const root = flag("--root") ?? REPO_ROOT;
    if (!target || !binary) {
      return { status: 2, stdout: "", stderr: "release-binary stage needs --target <t> --binary <path> [--root <dir>]\n" };
    }
    try {
      const staged = stagePlatformBinary({ target, binary, root });
      return { status: 0, stdout: `${JSON.stringify(staged)}\n`, stderr: "" };
    } catch (error) {
      return { status: 1, stdout: "", stderr: `stage: ${error instanceof Error ? error.message : String(error)}\n` };
    }
  }
  if (command === "bundle-js") {
    const flag = (name: string): string | null => {
      const index = rest.indexOf(name);
      return index === -1 ? null : rest[index + 1] ?? null;
    };
    const cli = flag("--cli");
    const outfile = flag("--outfile");
    if (!cli || !outfile) {
      return { status: 2, stdout: "", stderr: "release-binary bundle-js needs --cli <entry> --outfile <path>\n" };
    }
    try {
      const bundled = bundleJsPayload({ cli, outfile });
      return { status: 0, stdout: `${JSON.stringify(bundled)}\n`, stderr: "" };
    } catch (error) {
      return { status: 1, stdout: "", stderr: `bundle-js: ${error instanceof Error ? error.message : String(error)}\n` };
    }
  }
  if (command === "stage-js") {
    const flag = (name: string): string | null => {
      const index = rest.indexOf(name);
      return index === -1 ? null : rest[index + 1] ?? null;
    };
    const target = flag("--target");
    const cli = flag("--cli");
    const root = flag("--root") ?? REPO_ROOT;
    if (!target || !cli) {
      return { status: 2, stdout: "", stderr: "release-binary stage-js needs --target <t> --cli <path> [--root <dir>]\n" };
    }
    try {
      const staged = stagePlatformJs({ target, cli, root });
      return { status: 0, stdout: `${JSON.stringify(staged)}\n`, stderr: "" };
    } catch (error) {
      return { status: 1, stdout: "", stderr: `stage-js: ${error instanceof Error ? error.message : String(error)}\n` };
    }
  }
  if (command === "stage-all") {
    const flag = (name: string): string | null => {
      const index = rest.indexOf(name);
      return index === -1 ? null : rest[index + 1] ?? null;
    };
    try {
      const staged = stageAllPlatformBinaries({ root: flag("--root") ?? REPO_ROOT, outdir: flag("--outdir") ?? undefined });
      return { status: 0, stdout: `${JSON.stringify(staged)}\n`, stderr: "" };
    } catch (error) {
      return { status: 1, stdout: "", stderr: `stage-all: ${error instanceof Error ? error.message : String(error)}\n` };
    }
  }
  return {
    status: 2,
    stdout: "",
    stderr: `release-binary: unknown command ${JSON.stringify(command ?? "")} — use matrix | sidecar <path> | compile --target <t> --outfile <path> | stage --target <t> --binary <path> | stage-js --target <t> --cli <path> | bundle-js --cli <entry> --outfile <path> | stage-all [--outdir <dir>]\n`,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url) && path.resolve(process.argv[1]) === path.join(REPO_ROOT, "scripts", "release-binary.ts")) {
  const result = runCli(process.argv.slice(2));
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  process.exit(result.status);
}
