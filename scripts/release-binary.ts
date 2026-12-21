#!/usr/bin/env node
/**
 * release-binary.ts — the release contract of the AOT runner binary (unit 1011, S4).
 *
 * One owner for what the release workflow publishes and how: the eight-target
 * matrix (six hosts plus the two linux libcs — `bun-linux-x64` and
 * `bun-linux-x64-musl` are distinct assets, so a row is a target, not a host),
 * the asset name each row uploads, the SHA-256 sidecar's name and shape, and
 * the CLI the workflow calls to expand the matrix and to hash an asset.
 *
 * D1: the assets are GitHub Release assets with sidecars — never
 * optionalDependency platform packages. D5: the release toolchain is the
 * committed bun pin (`.bun-version`); the workflow reads it like every other
 * workflow here.
 *
 * Everything here is a pure decision over strings and files so the suite can
 * prove it without a compiler or a network.
 */

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { CRATE_PACKAGE_DIR, compileBinaryPath, ensureCompileBuild } from "./compile-surface.ts";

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
/** One row of the eight-target release matrix. */
export interface ReleaseMatrixRow {
  target: string;
  asset: string;
  os: string;
  libc?: string;
  aot: boolean;
  runner: string;
  reason?: string;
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
  Object.freeze({ target: "bun-linux-x64", asset: "agentic-workflow-linux-x64", os: "linux", libc: "glibc", aot: true, runner: "ubuntu-latest" }),
  Object.freeze({ target: "bun-linux-arm64", asset: "agentic-workflow-linux-arm64", os: "linux", libc: "glibc", aot: true, runner: "ubuntu-24.04-arm" }),
  Object.freeze({ target: "bun-linux-x64-musl", asset: "agentic-workflow-linux-x64-musl", os: "linux", libc: "musl", aot: false, runner: "ubuntu-latest", reason: "no native musl runner exists — --aot refuses a cross-compile, the JIT bundle cross-compiles" }),
  Object.freeze({ target: "bun-linux-arm64-musl", asset: "agentic-workflow-linux-arm64-musl", os: "linux", libc: "musl", aot: false, runner: "ubuntu-24.04-arm", reason: "no native musl runner exists — --aot refuses a cross-compile, the JIT bundle cross-compiles" }),
  Object.freeze({ target: "bun-windows-x64", asset: "agentic-workflow-windows-x64.exe", os: "windows", aot: false, runner: "windows-latest", reason: "--aot refuses a cross-compile and the windows AOT toolchain is unverified in CI — the JIT bundle cross-compiles" }),
  Object.freeze({ target: "bun-windows-arm64", asset: "agentic-workflow-windows-arm64.exe", os: "windows", aot: false, runner: "windows-11-arm", reason: "--aot refuses a cross-compile and the windows AOT toolchain is unverified in CI — the JIT bundle cross-compiles" }),
  Object.freeze({ target: "bun-darwin-x64", asset: "agentic-workflow-darwin-x64", os: "macos", aot: true, runner: "macos-15-intel" }),
  Object.freeze({ target: "bun-darwin-arm64", asset: "agentic-workflow-darwin-arm64", os: "macos", aot: true, runner: "macos-latest" }),
]);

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
 * prints `{ digest, sidecarPath }`. An unknown command or an absent asset is a
 * refusal on stderr with a non-zero status, never a silent success.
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
  return {
    status: 2,
    stdout: "",
    stderr: `release-binary: unknown command ${JSON.stringify(command ?? "")} — use matrix | sidecar <path> | compile --target <t> --outfile <path>\n`,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url) && path.resolve(process.argv[1]) === path.join(REPO_ROOT, "scripts", "release-binary.ts")) {
  const result = runCli(process.argv.slice(2));
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  process.exit(result.status);
}
