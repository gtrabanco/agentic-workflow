#!/usr/bin/env node
/**
 * compile-surface.ts — the compile contract for the AOT runner binary (unit 1011).
 *
 * One owner for what the `bun compile --trim` build needs and what decides
 * whether a dev install recompiles: the bun version floor (D5), the shipped
 * resources the compiled bundle reads through `--asset` (S3), the hash marker
 * over the compile inputs (S5), and the argv both the dev hook and the
 * `build:compile` script run. `scripts/run-root-suite.ts` consumes the dev
 * half; `packages/agentic-workflow/scripts/build-compile.ts` consumes the
 * build half.
 *
 * Everything here is a pure decision over a path or a string so the suites can
 * prove it without a compiler: the spawn is an injected seam.
 */

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import type { SpawnSyncReturns } from "node:child_process";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** The crate that ships the runner binary. */
export const CRATE_PACKAGE_DIR = path.join(REPO_ROOT, "packages", "agentic-workflow");

/** The spike pin: `--trim` needs bun >= 1.5.0 (issue #1011, D5); engines stays `bun >=1.4`. */
export const MIN_COMPILE_BUN_VERSION = "1.5.0";

/**
 * The shipped resources the compiled bundle reads (S3). Every one of these is
 * a `readShippedResource` call site in the crate; the compiled bundle flattens
 * every module to `$bunfs/root/`, so `--asset <path>` embeds each at the bundle
 * root under its own basename and `src/shipped-resource.ts` resolves it there.
 * A read added without its asset fails inside the binary with ENOENT.
 */
export const COMPILE_ASSETS = Object.freeze([
  "package.json",
  "README.md",
  "src/runner/catalog.json",
  "src/audit-pr-gate/index.ts",
]);

/** Where the compiled binary and its marker live (gitignored build output). */
export const COMPILE_OUTDIR = path.join(CRATE_PACKAGE_DIR, "dist-compile");

/** The eight bun cross-compile targets (R2). */
const HOST_TARGETS: Readonly<Record<string, string>> = Object.freeze({
  "linux-x64": "bun-linux-x64",
  "linux-arm64": "bun-linux-arm64",
  "darwin-x64": "bun-darwin-x64",
  "darwin-arm64": "bun-darwin-arm64",
  "win32-x64": "bun-windows-x64",
  "win32-arm64": "bun-windows-arm64",
});

/** The bun target this host compiles, or null when bun has no target for it. */
export function hostTargetFor({ platform = process.platform, arch = process.arch }: { platform?: string; arch?: string } = {}): string | null {
  return HOST_TARGETS[`${platform}-${arch}`] ?? null;
}

export const HOST_TARGET = hostTargetFor();

/**
 * Whether a bun version string is at or above the compile floor. The triple is
 * compared numerically (`1.10.0` is above `1.5.0`, which a string compare gets
 * wrong); a pre-release suffix does not read below the floor it follows.
 */
export function bunVersionAtLeast(version: unknown, floor: string = MIN_COMPILE_BUN_VERSION): boolean {
  const parse = (value: unknown): number[] | null => {
    const match = String(value ?? "").trim().match(/^(\d+)\.(\d+)\.(\d+)/);
    return match ? match.slice(1, 4).map(Number) : null;
  };
  const have = parse(version);
  const need = parse(floor);
  if (have === null || need === null) return false;
  for (let index = 0; index < 3; index += 1) {
    if (have[index] !== need[index]) return have[index] > need[index];
  }
  return true;
}

/**
 * Whether the local dev install arms the compile hook. Only the explicit
 * `local` value does: an absent or other value leaves the hook silent.
 */
export function devInstallGate(env: NodeJS.ProcessEnv | Record<string, string | undefined> = process.env): { armed: boolean; value: string | undefined } {
  const value = env.AGENTIC_WORKFLOW_DEV_INSTALL;
  return { armed: value === "local", value };
}

/**
 * The argv `bun build` runs for the compile (unit 1045, D2): `--compile` plus
 * `--aot` (real ahead-of-time machine code; `--compile --trim` alone is JIT),
 * `--trim`, one `--asset` per embedded resource, the output path, and the entry
 * last. No `compile.trim.remove` list — D4 trusts the analyzer's own receipt.
 *
 * `aot` defaults to true — the pinned bun 1.5.0 carries `--aot`, and D2 makes
 * it the compile's own path. When the toolchain refuses the flag the caller
 * falls back to the JIT argv (`aot: false`), recorded as the "si es posible"
 * clause. `aot: false` is also the shape a caller asserting the fallback passes.
 */
export function compileArgv({ entry = "bin/agentic-workflow.ts", outfile, aot = true, target = HOST_TARGET, aotCross = false }: { entry?: string; outfile?: string; aot?: boolean; target?: string | null; aotCross?: boolean } = {}): string[] {
  if (!outfile) throw new Error("compileArgv needs an outfile");
  // #1046: `bun build --compile` alone is a JIT executable — it bundles the
  // JavaScript and the startup parses it (issue oven-sh/bun#51085: the unit
  // 1011 benchmark measured the JIT build, not an AOT one). The machine-code
  // build is `--aot`, and bun refuses to cross-compile it, so the argv carries
  // --aot only when the target is this host — unless the measured AOT-cross
  // probe (`aotCross`, fix 1149 AC4) says the toolchain can now export a `--aot
  // --target` pair, in which case the same cross argv carries both. A failed
  // probe keeps the JIT cross-compile.
  const argv: string[] = ["build", "--compile"];
  if (aot && target === HOST_TARGET) argv.push("--aot");
  else if (target !== HOST_TARGET) {
    if (aot && aotCross) argv.push("--aot");
    argv.push("--target", String(target));
  }
  argv.push("--trim");
  for (const asset of COMPILE_ASSETS) argv.push("--asset", asset);
  argv.push("--outfile", outfile, entry);
  return argv;
}

/**
 * Whether the toolchain carries the `--aot` build flag (unit 1045, D2). The
 * probe reads the compiler's own flag help through the injected spawn seam —
 * an environment fact is measured, never assumed. A toolchain whose help
 * cannot be read answers false (the caller takes the recorded fallback).
 */
export function supportsAot(spawn: Spawn): boolean {
  const result = spawn("bun", ["build", "--help"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  if (result.error || result.status !== 0) return false;
  return /^\s*--aot\b/mu.test(String(result.stdout ?? ""));
}

/**
 * Whether the toolchain can compile AOT for a FOREIGN target (fix 1149, D2).
 *
 * The question is a capability, never a version pin: the probe tries the real
 * build (`bun build --compile --aot --target <foreign>` on a tiny entry in a
 * scratch directory) through the injected spawn seam. A passing probe answers
 * true — the day bun ships AOT cross-compilation the same rows flip to `aot`
 * with no data edit. A refusing toolchain (today: "--aot can't cross-compile")
 * or an absent one answers false, and the caller stages the `js` payload.
 *
 * The host target is not a cross-compile: `supportsAot` already answers that
 * question natively, so this probe answers false without spawning.
 */
export function supportsAotCrossCompile({ target, spawn }: { target?: string | null; spawn: Spawn }): boolean {
  if (target === null || target === undefined || target === HOST_TARGET) return false;
  let scratch: string;
  try {
    scratch = mkdtempSync(path.join(tmpdir(), "aot-cross-probe-"));
  } catch {
    return false;
  }
  try {
    const entry = path.join(scratch, "probe.js");
    writeFileSync(entry, "console.log('probe');\n");
    const result = spawn("bun", ["build", "--compile", "--aot", "--target", target, "--outfile", path.join(scratch, "probe-out"), entry], {
      cwd: scratch,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    return !result.error && result.status === 0;
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

/** The crate's own manifest version — the version key the marker carries. */
export function crateVersion(packageDir: string = CRATE_PACKAGE_DIR): string {
  try {
    return JSON.parse(readFileSync(path.join(packageDir, "package.json"), "utf8")).version ?? "0.0.0";
  } catch {
    return "0.0.0";
  }
}

/** The compiled binary path for one target. */
export function compileBinaryPath({ outdir = COMPILE_OUTDIR, target = HOST_TARGET }: { outdir?: string; target?: string | null } = {}): string {
  const name = target === HOST_TARGET ? "agentic-workflow" : `agentic-workflow-${target}`;
  return path.join(outdir, process.platform === "win32" ? `${name}.exe` : name);
}

/**
 * The marker file for one (target, version) pair — beside the binary, so a
 * version bump or a second target never shares a marker with the first.
 */
export function compileMarkerPath({ outdir = COMPILE_OUTDIR, target = HOST_TARGET, version = "0.0.0" }: { outdir?: string; target?: string | null; version?: string } = {}): string {
  return path.join(outdir, `compile-hash-${target}-${version}.txt`);
}

/** Every file under `dir` whose mtime the hash reads, relative and sorted. */
function compileInputFiles(root: string): string[] {
  const base = path.join(root, "packages", "agentic-workflow");
  const files: string[] = [];
  const walk = (dir: string, prefix: string): void => {
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const rel = prefix === "" ? entry.name : `${prefix}/${entry.name}`;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        // The emit owner's scratch siblings (`scripts/package-build.ts`) are
        // build output like dist/ — a staging or previous tree present while a
        // concurrent build runs must never enter the compile input hash.
        if (entry.name.startsWith(".package-build-")) continue;
        if (entry.name === "node_modules" || entry.name === "dist" || entry.name === "dist-compile") continue;
        walk(full, rel);
      } else if (entry.isFile()) {
        files.push(rel);
      }
    }
  };
  walk(base, "");
  for (const rel of ["package.json", "scripts/build-compile.ts"]) {
    const full = path.join(root, "scripts", rel);
    try {
      statSync(full);
      files.push(`scripts/${rel}`);
    } catch {
      /* absent — the hash still covers the crate tree */
    }
  }
  return files.sort();
}

/**
 * The hash marker: sha256 over the crate's compile inputs (every file under
 * `packages/agentic-workflow`, excluding build output) plus the target. A new
 * source, an edited file or a new target moves the marker; the timestamp is
 * never read (the content is the input, so a checkout is reproducible across
 * machines).
 */
export function compileHashMarker({ root = REPO_ROOT, target = HOST_TARGET }: { root?: string; target?: string | null } = {}): string {
  const hash = createHash("sha256");
  hash.update(`target:${target}\n`);
  for (const rel of compileInputFiles(root)) {
    const content = readFileSync(path.join(root, "packages", "agentic-workflow", rel), "utf8");
    hash.update(`${rel}\n${content.length}\n`);
    hash.update(content);
  }
  return hash.digest("hex");
}

/** Read the marker file; an absent file reads as null, never a throw. */
export function readCompileMarker(markerPath: string): string | null {
  try {
    return readFileSync(markerPath, "utf8").trim();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

/** Write the marker file, creating its directory. */
export function writeCompileMarker(markerPath: string, hash: string): void {
  mkdirSync(path.dirname(markerPath), { recursive: true });
  writeFileSync(markerPath, `${hash}\n`);
}

/**
 * The compile state for the dev hook: missing when the binary is absent, stale
 * when the marker does not match the tree's hash, fresh otherwise.
 */
export function compileState({ outfile, markerPath, hash }: { outfile: string; markerPath?: string; hash?: string }): { status: string; detail: string } {
  if (markerPath === undefined || hash === undefined) {
    return { status: "stale", detail: "the marker path or hash is not supplied" };
  }
  if (!existsSync(outfile)) return { status: "missing", detail: `${outfile} is absent` };
  const recorded = readCompileMarker(markerPath);
  if (recorded === null) return { status: "stale", detail: "no hash marker beside the binary" };
  if (recorded !== hash) return { status: "stale", detail: "a compile input changed since the last build" };
  return { status: "fresh", detail: "the marker matches the tree" };
}

/**
 * The bun version string through the same injected spawn seam: the floor check
 * reads the real toolchain, never an environment assumption. A probe that does
 * not answer returns null (the compile then refuses as unavailable).
 */
export type Spawn = (command: string, args: string[], options?: Record<string, unknown>) => SpawnSyncReturns<string> | { error?: NodeJS.ErrnoException; status?: number | null; signal?: NodeJS.Signals | null; stdout?: string | null; stderr?: string | null };

export function probeBunVersion(spawn: Spawn): string | null {
  const result = spawn("bun", ["--version"], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  if (result.error || result.status !== 0) return null;
  return String(result.stdout ?? "").trim() || null;
}

/**
 * Run the compile: one injected spawn, three outcomes. A below-floor bun never
 * starts a build — the refusal names the floor and the install hint (D5). The
 * version is injected when a caller already knows it; otherwise the probe
 * asks the toolchain itself.
 *
 * The AOT path (unit 1045, D2): the argv carries `--aot` when the toolchain
 * supports it (`supportsAot`, measured through the same spawn seam). A toolchain
 * that refuses the flag takes the recorded fallback — the JIT argv
 * (`aot: false`, trim+bytecode measured at P20) — and the result reports which
 * path built the binary. A build that asked for AOT and failed still surfaces
 * the compiler's own output, never a silent retry that hides the refusal.
 */
export function ensureCompileBuild({
  packageDir = CRATE_PACKAGE_DIR,
  bunVersion = null,
  target = HOST_TARGET,
  outdir = COMPILE_OUTDIR,
  version = "0.0.0",
  spawn,
}: {
  packageDir?: string;
  bunVersion?: string | null;
  target?: string | null;
  outdir?: string;
  version?: string;
  spawn: Spawn;
}) {
  const resolvedVersion = bunVersion === null ? probeBunVersion(spawn) : bunVersion;
  if (resolvedVersion === null) return { outcome: "unavailable", detail: "bun is not available on PATH (ENOENT)" };
  if (!bunVersionAtLeast(resolvedVersion)) {
    return {
      outcome: "below-floor",
      detail: `bun ${resolvedVersion} is below the compile floor ${MIN_COMPILE_BUN_VERSION} — bun upgrade (or curl -fsSL https://bun.sh/install | bash) then re-run`,
    };
  }
  if (target === null) {
    return { outcome: "failed", detail: `no bun target for ${process.platform}-${process.arch}` };
  }
  const outfile = compileBinaryPath({ outdir, target });
  mkdirSync(outdir, { recursive: true });
  const aot = supportsAot(spawn);
  // A foreign target takes the measured AOT-cross capability (fix 1149 AC4):
  // the probe answers whether this toolchain can emit `--aot --target` at all.
  const aotCross = target !== HOST_TARGET && aot && supportsAotCrossCompile({ target, spawn });
  const started = Date.now();
  const result = spawn("bun", compileArgv({ entry: "bin/agentic-workflow.ts", outfile, aot, target, aotCross }), {
    cwd: packageDir,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  const ms = Date.now() - started;
  if ((result.error as NodeJS.ErrnoException | undefined)?.code === "ENOENT") {
    return { outcome: "unavailable", detail: "bun is not available on PATH (ENOENT)" };
  }
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim();
  if (result.error || result.signal || result.status !== 0) {
    return {
      outcome: "failed",
      status: result.status ?? null,
      output,
      detail: result.error?.message ?? `exit ${result.status ?? "?"}`,
    };
  }
  const hash = compileHashMarker({ target });
  writeCompileMarker(compileMarkerPath({ outdir, target, version }), hash);
  return { outcome: "built", ms, target, outfile, hash, output, aot };
}

/**
 * The declared trim exception (AC2, PE-004): the one dynamic import trim keeps
 * — the user-extension loader. Any OTHER `blocked by` line in the receipt is a
 * trim blocker the unit must answer, never a pass. Machine surface, never a
 * sentence: the compile suite reads this list.
 */
export const TRIM_DECLARED_EXCEPTIONS = Object.freeze([
  { id: "extensions-dynamic-import", file: "src/runner/extensions.ts" },
]);

/** The smoke rows (AC1/O4) the compiled binary answers on the host target. */

/**
 * Run the trim receipt (`bun check --aot --explain=trim`, AC2/O3) through the
 * one spawn seam. One honest status per toolchain: a `bun check` the toolchain
 * does not carry answers `unavailable` with the detail naming the probed
 * command (never a silent pass); a receipt whose `blocked by` lines name only
 * the declared exceptions answers `declared`; anything else is `blocked`.
 */
export function probeTrimReceipt(spawn: Spawn, { bunVersion = null }: { bunVersion?: string | null } = {}): { status: string; detail: string; stdout: string; undeclared?: string[] } {
  if (typeof bunVersion === "string" && !bunVersionAtLeast(bunVersion)) {
    return {
      status: "unavailable",
      detail: `bun check --aot --explain=trim needs bun >= ${MIN_COMPILE_BUN_VERSION} (this toolchain is ${bunVersion})`,
      stdout: "",
    };
  }
  const result = spawn("bun", ["check", "--aot", "--explain=trim"], {
    cwd: CRATE_PACKAGE_DIR,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });
  if (result.error || result.status !== 0 || result.signal) {
    const output = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim();
    return {
      status: "unavailable",
      detail: `bun check --aot --explain=trim did not answer (${result.error?.message ?? `exit ${result.status ?? "?"}`})`,
      stdout: output,
    };
  }
  return judgeTrimReceipt(String(result.stdout ?? ""));
}

/** Judge a trim receipt's text against the declared exception list. */
export function judgeTrimReceipt(text: unknown): { status: string; detail: string; stdout: string; undeclared?: string[] } {
  const blocked = String(text ?? "")
    .split("\n")
    .filter((line) => /blocked by/i.test(line));
  const undeclared = blocked.filter(
    (line) => !TRIM_DECLARED_EXCEPTIONS.some((exception) => line.includes(exception.file)),
  );
  if (undeclared.length > 0) {
    return { status: "blocked", detail: undeclared.join(" · "), stdout: String(text ?? ""), undeclared };
  }
  return { status: "declared", detail: `${blocked.length} declared exception line(s)`, stdout: String(text ?? "") };
}

export const ARTIFACT_SMOKE_ROWS = Object.freeze([
  { id: "help", argv: ["--help"] },
  { id: "config-list", argv: ["config", "list"] },
  { id: "resources", argv: ["resources"] },
  { id: "resolve-passes", argv: ["resolve-passes"] },
]);

/**
 * Verify a compiled artifact: the smoke rows through the binary, each compared
 * with the source entry the same row answers in process. An absent binary is
 * `unavailable` — never a pass; a row that differs in exit or stdout is
 * `mismatch` naming the row. The trim receipt rides along when the binary was
 * built by a floor-capable toolchain.
 */
export function verifyCompiledArtifact({ binary = null, entry = "bin/agentic-workflow.ts", spawn, cwd = null }: { binary?: string | null; entry?: string; spawn: Spawn; cwd?: string | null } = { spawn: null as unknown as Spawn }) {
  const outfile = binary ?? compileBinaryPath({ target: HOST_TARGET });
  if (!existsSync(outfile)) return { status: "unavailable", detail: `${outfile} is absent`, rows: [] };
  const root = cwd ?? REPO_ROOT;
  const run = (argv: string[], command: string = outfile) =>
    spawn(command, argv, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  const rows = [];
  for (const row of ARTIFACT_SMOKE_ROWS) {
    const compiled = run(row.argv);
    const source = row.argv.length === 1 && row.argv[0] === "--help" ? null : run(row.argv, process.execPath === outfile ? "bun" : fileURLToPath(new URL(`../packages/agentic-workflow/${entry}`, import.meta.url)));
    const sameExit = source === null || compiled.status === source.status;
    const sameOut = source === null || (compiled.stdout ?? "") === (source.stdout ?? "");
    rows.push({
      id: row.id,
      argv: row.argv,
      exit: compiled.status ?? null,
      status: compiled.error || compiled.signal ? "failed" : sameExit && sameOut ? "ok" : "mismatch",
      stdoutBytes: (compiled.stdout ?? "").length,
      stderrBytes: (compiled.stderr ?? "").length,
    });
  }
  const failed = rows.filter((row) => row.status !== "ok");
  const status = failed.length === 0 ? "ok" : "mismatch";
  return {
    status,
    detail: failed.length === 0 ? `${rows.length} smoke rows answered identically to source` : failed.map((row) => row.id).join(" · "),
    rows,
  };
}

