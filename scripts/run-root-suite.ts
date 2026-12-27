#!/usr/bin/env node
/**
 * run-root-suite.ts — the root gate, every `*.test.mjs`/`*.test.ts` suite tree,
 * one command.
 *
 * Two environment facts a test suite must not inherit from the machine it runs
 * on, both of which turn a green gate red for reasons that have nothing to do
 * with the code under test:
 *
 *  - `commit.gpgsign=true` in the operator's global git config. Dozens of
 *    fixtures `git init` a throwaway repository and commit into it; with signing
 *    on, every one of those goes to a pinentry that has no tty, so the failure
 *    is `gpg failed to sign the data: Inappropriate ioctl for device` — under
 *    load it surfaces as `Cannot allocate memory`. CI never sees it (runners
 *    sign nothing), so this is a local-only flake that reads like a real defect
 *    and appears in whichever suite happens to be running.
 *  - A caller-provided `GIT_CONFIG_*` / `GIT_AUTHOR_*` set that would pin the
 *    fixtures to the caller's identity or signing key.
 *  - A runner with no ambient git identity at all. The end-to-end fixtures of
 *    suites like session-close commit through the script under test, which
 *    inherits the environment; a CI runner carries no identity, so every one
 *    of those commits died with `Author identity unknown` (observed in
 *    root-suite run 44895748471) — the CI-side twin of the gpgsign fact.
 *
 * A fixture repository is disposable: it has no business signing, and it has no
 * business wearing the operator's name either. The gate therefore runs the
 * suites with signing disabled AND a stable, non-routable fixture identity
 * (command-scope config, overridable by a suite's own `-c user.name`), and
 * leaves `GIT_DEFAULT_BRANCH` and the rest of the environment alone — a suite
 * that wants to prove signing or identity behaviour can set them itself.
 *
 * Usage
 *   bun scripts/run-root-suite.ts            # every suite, one worker per CPU
 *   bun scripts/run-root-suite.ts --bail     # stop at the first failing suite
 *   bun scripts/run-root-suite.ts --jobs 2   # cap the worker count
 *   bun scripts/run-root-suite.ts <suite…>   # a subset, in the order given
 *
 * `packages/agentic-workflow-schema/dist/` is a gitignored build output and
 * `main` in that package points at it, so the contract suites read whatever
 * build happens to sit on disk. A stale one turns them red with assertions that
 * read like a broken contract (`TRIAGE_VERDICTS is not iterable`), which is
 * issue #571: this runner therefore brings that build up to date **before** it
 * dispatches, and says so in one line on stderr. It runs the package's own
 * `build` script through the package manager of the runtime that launched it
 * (bun under bun, npm under node) instead of carrying a second copy of what
 * "the build" means. Three outcomes, each named: a rebuild proceeds silently
 * into the pool; a package manager that does not exist here prints why and the
 * suites still run (an unprovisioned tree keeps its previous behaviour); a
 * build that runs and fails stops the run with the compiler's own output,
 * because a tree that does not compile must not report contract results from
 * the build before it. A diagnostic only.
 *
 * The suites run in a bounded worker pool (unit 100): one worker per CPU by
 * default, each worker pulling the next suite as soon as it frees — the same
 * per-file invocation the per-suite rule prescribes, so a suite is isolated in
 * its own process exactly as `bun test scripts/<file>.test.mjs` runs it and as
 * node's runner already does. `--bail` stops the dispatch at the first red and
 * kills the suites still in flight; without it every suite runs and the first
 * failing status is forwarded verbatim. `--jobs 1` runs one suite at a time.
 *
 * A suite that crosses a declared wall-clock or per-test bound is re-run alone
 * once with the same bounds after the pool drains (issue #1036): a green solo
 * retry counts as PASS, while a deterministic timeout, an assertion failure or
 * a memory-cap kill still fails as before. The retry never widens a bound and
 * never applies to a red that is not a timeout.
 *
 * Exit: 0 every selected suite passed; otherwise the first failing suite's own
 * status.
 */

import { spawn, spawnSync, execFileSync } from "node:child_process";
import type { ChildProcess, SpawnSyncReturns } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { scrubGitEnv, scrubServiceEnv } from "./git-env.ts";
import {
  COMPILE_OUTDIR,
  HOST_TARGET,
  compileBinaryPath,
  compileHashMarker,
  compileMarkerPath,
  compileState as defaultCompileState,
  crateVersion,
  devInstallGate,
  ensureCompileBuild,
} from "./compile-surface.ts";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** The execution bounds (issue #493) and where the annotated allowlist lives. */
export const DEFAULT_SUITE_TIMEOUT_MS = 120_000;
export const DEFAULT_SUITE_MEM_CAP_MB = 1536;
export const DEFAULT_TEST_TIMEOUT_MS = 10_000;
export const ALLOWLIST_PATH = path.join(REPO_ROOT, "scripts", "test-timeout-allowlist.json");
export const CONCURRENCY_ALLOWLIST_PATH = path.join(REPO_ROOT, "scripts", "test-concurrency-allowlist.json");

/** The root gate's own suite tree and spawn directory (issue #598 S4: the same
 *  pool runs a package's tree through `--dir`/`--cwd`). */
export const SUITE_DIR = "tests";
export const REPO_ROOT_DIR = ".";

/** The schema package whose gitignored build the contract suites read (issue #571). */
export const SCHEMA_PACKAGE_DIR = path.join(REPO_ROOT, "packages", "agentic-workflow-schema");

/** A compiler run that outlives this is a wedged toolchain, not a slow build. */
const SCHEMA_BUILD_TIMEOUT_MS = 300_000;

/** Every file under `dir` whose name matches `pattern`, relative and sorted.
 *  An absent directory is an empty list: the predicate reports what it sees. */
function relativeTree(dir: string, pattern: RegExp, readdir: (dir: string, options?: { withFileTypes?: boolean }) => { name: string; isDirectory?: () => boolean; isFile?: () => boolean }[]): string[] {
  const found: string[] = [];
  const walk = (current: string, prefix: string): void => {
    let entries;
    try {
      entries = readdir(current, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const rel = prefix === "" ? entry.name : `${prefix}/${entry.name}`;
      if (typeof entry.isDirectory === "function" && entry.isDirectory()) walk(path.join(current, entry.name), rel);
      else if (pattern.test(entry.name)) found.push(rel);
    }
  };
  walk(dir, "");
  return found.sort();
}

/**
 * What the build in `dist/` is relative to the sources it came from — the one
 * predicate both the dispatch decision and its suites rest on:
 *
 *   missing  `dist/index.js` is absent (a fresh clone, before any build)
 *   stale    a source has no emitted `.js`, or the newest source/config is
 *            newer than the oldest output (a build that predates the sources)
 *   fresh    the build is newer than every source
 *
 * The mtime comparison is the conservative direction: any edit writes its file
 * with a newer mtime, and `tsc` rewrites every output on every run, so a tree a
 * build just left can never read as stale. An incomplete build is caught the
 * other way, by the output set, which mtimes cannot see.
 */
type ReaddirEntry = { name: string; isDirectory?: () => boolean; isFile?: () => boolean };
type ReaddirFn = (dir: string, options?: { withFileTypes?: boolean }) => ReaddirEntry[];

export function readSchemaDistState({
  packageDir = SCHEMA_PACKAGE_DIR,
  stat = fs.statSync as unknown as (file: string) => { mtimeMs: number },
  readdir = fs.readdirSync as unknown as ReaddirFn,
}: {
  packageDir?: string;
  stat?: (file: string) => { mtimeMs: number };
  readdir?: ReaddirFn;
} = {}): SchemaDistState {
  const distDir = path.join(packageDir, "dist");
  const mtime = (file: string): number | null => {
    try {
      return stat(file).mtimeMs;
    } catch {
      return null;
    }
  };
  if (mtime(path.join(distDir, "index.js")) === null) {
    return { status: "missing", detail: "dist/index.js is absent" };
  }
  const sources = relativeTree(path.join(packageDir, "src"), /\.ts$/, readdir);
  if (sources.length === 0) {
    return { status: "fresh", detail: "no sources to compare the build against" };
  }
  const unbuilt = sources.map((rel) => rel.replace(/\.ts$/, ".js")).find((rel) => mtime(path.join(distDir, rel)) === null);
  if (unbuilt !== undefined) {
    return { status: "stale", detail: `dist/${unbuilt} is absent — the build is incomplete` };
  }
  const outputs = relativeTree(distDir, /\.js$/, readdir)
    .map((rel) => mtime(path.join(distDir, rel)))
    .filter((value): value is number => value !== null);
  const oldestOutput = outputs.reduce((oldest, value) => Math.min(oldest, value), Number.POSITIVE_INFINITY);
  const candidates = [
    ...sources.map((rel) => ({ label: `src/${rel}`, mtime: mtime(path.join(packageDir, "src", rel)) ?? 0 })),
    { label: "tsconfig.json", mtime: mtime(path.join(packageDir, "tsconfig.json")) ?? 0 },
  ];
  const newest = candidates.reduce((latest, row) => (row.mtime > latest.mtime ? row : latest), candidates[0]);
  if (newest.mtime > oldestOutput) {
    return { status: "stale", detail: `${newest.label} is newer than the build in dist/` };
  }
  return { status: "fresh", detail: "the build is newer than every source" };
}

/**
 * The package manager that runs the schema package's declared `build` script:
 * the runtime that launched this process decides, the same way the crate's own
 * test scripts resolve theirs. Bun is never forced on a node install, and node
 * ships its own manager, so neither runtime needs a probe.
 */
export function schemaBuildManager(execPath: string = process.execPath): string {
  return execPath.includes("bun") ? "bun" : "npm";
}

/**
 * Run that build. `spawn` is injected so the decision is testable without a
 * compiler; it resolves three outcomes and never throws:
 *
 *   built        the declared script exited 0
 *   unavailable  the package manager does not exist here (ENOENT) — this tree
 *                was never provisioned, which is not the gate's verdict to make
 *   failed       the script ran and did not exit 0, or was killed (timeout)
 */
export function ensureSchemaBuild({
  manager = schemaBuildManager(),
  packageDir = SCHEMA_PACKAGE_DIR,
  spawn = spawnSync as unknown as (command: string, args: string[], options: Record<string, unknown>) => SpawnSyncReturns<string>,
}: {
  manager?: string;
  packageDir?: string;
  spawn?: (command: string, args: string[], options: Record<string, unknown>) => SpawnSyncReturns<string>;
} = {}): SchemaBuildResult {
  const started = Date.now();
  const result = spawn(manager, ["run", "build"], {
    cwd: packageDir,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    timeout: SCHEMA_BUILD_TIMEOUT_MS,
  });
  const ms = Date.now() - started;
  if ((result.error as NodeJS.ErrnoException | undefined)?.code === "ENOENT") {
    return { outcome: "unavailable", manager, ms, detail: `${manager} is not available on PATH (ENOENT)` };
  }
  const output = `${String(result.stdout ?? "")}${String(result.stderr ?? "")}`.trim();
  if (result.error || result.signal || result.status !== 0) {
    return {
      outcome: "failed",
      manager,
      ms,
      status: result.status ?? null,
      output,
      detail: result.error?.message ?? `exit ${result.status}${result.signal ? ` (${result.signal})` : ""}`,
    };
  }
  return { outcome: "built", manager, ms, output };
}

/** The dispatch decision: a current build is left alone, anything else is
 *  rebuilt before a worker pulls a suite — the whole of issue #571's mechanism. */
export function prepareSchemaRuntime({
  state = readSchemaDistState(),
  build = ensureSchemaBuild,
}: { state?: SchemaDistState; build?: typeof ensureSchemaBuild } = {}): SchemaRuntimeDecision {
  if (state.status === "fresh") return { action: "current", state };
  const result = build();
  if (result.outcome === "built") return { action: "rebuilt", state, manager: result.manager, ms: result.ms };
  if (result.outcome === "unavailable") return { action: "unavailable", state, manager: result.manager, detail: result.detail };
  return { action: "failed", state, manager: result.manager, status: result.status, output: result.output, detail: result.detail };
}

/** What the decision is read back as: stderr lines, and whether the run stops. */
export function dispatchReport(decision: SchemaRuntimeDecision): { lines: string[]; stop: boolean } {
  if (decision.action === "current") return { lines: [], stop: false };
  if (decision.action === "rebuilt") {
    return {
      lines: [`root gate: schema dist rebuilt in ${((decision.ms ?? 0) / 1000).toFixed(1)}s (dist/ is a build output; the contract suites read it)`],
      stop: false,
    };
  }
  if (decision.action === "unavailable") {
    return {
      lines: [
        `root gate: schema dist is ${decision.state.status} and is not rebuilt here — ${decision.detail}; `
          + "build it with (cd packages/agentic-workflow-schema && bun run build) if a suite reads it",
      ],
      stop: false,
    };
  }
  const lines = decision.output === "" || decision.output === undefined ? [] : [decision.output];
  lines.push(
    `root gate: the schema package does not build (${decision.manager} run build, exit ${decision.status ?? "?"}) — `
      + "the contract suites would read a dist/ that is not built from these sources",
  );
  return { lines, stop: true };
}

/**
 * The dev-install compile hook (unit 1011 S5, D5): when
 * `AGENTIC_WORKFLOW_DEV_INSTALL=local`, a hash marker decides whether the
 * host-target binary recompiles before the pool starts. The hook is silent
 * when disarmed and never stops the gate — a below-floor toolchain prints the
 * install hint and the suites still run (the dev install is a convenience, not
 * a gate verdict). The schema dist/ rebuild is the pattern; this is its
 * compile-surface twin.
 */
export function runDevCompileHook({
  env = process.env,
  target = HOST_TARGET,
  outdir = COMPILE_OUTDIR,
  version = crateVersion(),
  compileState = null,
  build = null,
}: DevCompileHookInput = {}): CompileHookResult {
  if (!devInstallGate(env).armed) return { action: "skipped", stop: false, lines: [] };
  const outfile = compileBinaryPath({ outdir, target });
  const markerPath = compileMarkerPath({ outdir, target, version });
  const hash = compileHashMarker({ target });
  const state = compileState === null
    ? defaultCompileState({ outfile, markerPath, hash })
    : compileState({ outfile, markerPath, hash });
  if (state.status === "fresh") return { action: "current", stop: false, lines: [] };
  const result = build === null
    ? ensureCompileBuild({ target, outdir, version, spawn: spawnSync as unknown as Parameters<typeof ensureCompileBuild>[0]["spawn"] })
    : build({ outfile, markerPath, hash });
  if (result.outcome === "built") {
    return {
      action: "rebuilt",
      stop: false,
      lines: [`root gate: compiled runner rebuilt in ${((result.ms ?? 0) / 1000).toFixed(1)}s (${result.target ?? target})`],
    };
  }
  if (result.outcome === "below-floor") {
    return { action: "below-floor", stop: false, lines: [`root gate: ${result.detail}`] };
  }
  if (result.outcome === "unavailable") {
    return { action: "unavailable", stop: false, lines: [`root gate: ${result.detail}; the compiled runner is a dev convenience`] };
  }
  const lines = result.output === "" || result.output === undefined ? [] : [result.output];
  lines.push(`root gate: the compiled runner does not build (${result.detail ?? result.status ?? "failed"})`);
  return { action: "failed", stop: false, lines };
}

/** The suite file suffixes the gate discovers: the converted `.test.ts` and the
 *  `.test.mjs` form it replaces (the transition keeps both). */
export const SUITE_SUFFIXES = Object.freeze([".test.mjs", ".test.ts"]);

/** A suite file is `<name>.test.mjs` or the converted `<name>.test.ts`; a helper
 *  or a fixture under the same tree never matches. */
export function isSuiteFile(name: string): boolean {
  return SUITE_SUFFIXES.some((suffix: string) => name.endsWith(suffix));
}

/** Every suite of one tree, discovered the same way the shell glob does. The
 *  root tree (`scripts/`) is the default; a package's tree is the same run over
 *  its own directory (issue #598 S4), never a second runner. An absolute `--dir`
 *  resolves against the repository root, and a tree that does not exist is
 *  `main`'s usage error (external-verify B2) — never an empty green run. */
export function suites(dir: string = SUITE_DIR): string[] {
  const base = path.resolve(REPO_ROOT, dir);
  return fs
    .readdirSync(base)
    .filter(isSuiteFile)
    .sort()
    .map((name) => path.posix.join(dir, name));
}

/** Where a suite is spawned from and what it is called there: a package's suite
 *  runs with the package as its cwd, exactly as `bun test test/` did, so the
 *  pooled dispatch changes the process count and nothing a suite observes. Both
 *  ends resolve against the repository root, so an absolute `--dir` stays
 *  correct whatever directory the runner itself was invoked from. */
export function relativeToCwd(file: string, cwd: string = REPO_ROOT_DIR): string {
  const spawnDir = path.resolve(REPO_ROOT, cwd);
  const target = path.resolve(REPO_ROOT, file);
  return path.relative(spawnDir, target).split(path.sep).join("/");
}

/** The default worker count: one worker per CPU, never fewer than one. */
export function defaultJobs(): number {
  return Math.max(1, os.availableParallelism?.() ?? os.cpus().length);
}

/** `--bail`, `--jobs <n>`, the execution bounds (`--suite-timeout`,
 *  `--suite-mem-cap`) and the selected suites; everything else is a suite path. */
export function parseArgs(argv: string[]): ParsedArgs {
  const parsed: ParsedArgs = {
    bail: false,
    jobs: null,
    selected: [],
    dir: SUITE_DIR,
    cwd: REPO_ROOT_DIR,
    suiteTimeoutMs: DEFAULT_SUITE_TIMEOUT_MS,
    suiteMemCapMb: DEFAULT_SUITE_MEM_CAP_MB,
    testTimeoutMs: DEFAULT_TEST_TIMEOUT_MS,
  };
  const positiveInteger = (flag: string, value: string | undefined): number => {
    if (value === undefined || !/^\d+$/.test(value) || Number(value) < 1) {
      throw new Error(`${flag} needs a positive integer${value === undefined ? "" : `, got ${JSON.stringify(value)}`}`);
    }
    return Number(value);
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg: string = argv[index];
    if (arg === "--bail") {
      parsed.bail = true;
    } else if (arg === "--jobs") {
      parsed.jobs = positiveInteger("--jobs", argv[index + 1]);
      index += 1;
    } else if (arg === "--suite-timeout") {
      parsed.suiteTimeoutMs = positiveInteger("--suite-timeout", argv[index + 1]) * 1000;
      index += 1;
    } else if (arg === "--dir") {
      const value = argv[index + 1];
      // `!value`, not `value === undefined`: `--dir ""` would silently mean
      // the repository root — an empty value is a missing value.
      if (!value || value.startsWith("--")) throw new Error("--dir needs a directory");
      parsed.dir = value.replace(/\/+$/, "");
      index += 1;
    } else if (arg === "--cwd") {
      const value = argv[index + 1];
      // `!value`, not `value === undefined`: `--cwd ""` would silently spawn
      // from the repository root — an empty value is a missing value.
      if (!value || value.startsWith("--")) throw new Error("--cwd needs a directory");
      parsed.cwd = value;
      index += 1;
    } else if (arg === "--test-timeout") {
      parsed.testTimeoutMs = positiveInteger("--test-timeout", argv[index + 1]) * 1000;
      index += 1;
    } else if (arg === "--suite-mem-cap") {
      parsed.suiteMemCapMb = positiveInteger("--suite-mem-cap", argv[index + 1]);
      index += 1;
    } else if (arg === "--") {
      continue;
    } else {
      parsed.selected.push(arg);
    }
  }
  return parsed;
}

/**
 * The bounded worker pool. `jobs` workers pull from a shared queue, so a slow
 * suite never leaves a finished worker idle; each suite gets its own process.
 * `bail` aborts the signal on the first red — stopping the dispatch and
 * killing the in-flight suites — and the returned exit status is the first
 * failing suite's own.
 */
/**
 * The timeout class the solo retry may absorb (issue #1036): the runner's own
 * external wall-clock kill names SUITE TIMEOUT, and bun/node print
 * `test timed out after Nms` for their per-test timer. Assertion failures,
 * bail kills and the memory cap answer null and remain terminal on the first
 * attempt.
 */
export function timeoutKind(result: SuiteSpawnResult | null | undefined): string | null {
  if (!result || (result.status ?? 1) === 0) return null;
  if (result.verdict === "SUITE TIMEOUT") return "SUITE TIMEOUT";
  const output = Buffer.isBuffer(result.output) ? result.output.toString("utf8") : String(result.output ?? "");
  if (/\btest timed out after \d+(?:\.\d+)?\s?ms\b/u.test(output)) return "TEST TIMEOUT";
  return null;
}

export async function runSuites({
  suites: files,
  jobs,
  bail = false,
  spawnSuite,
  onResult,
  onDeferred,
  onRetry,
  onStart,
}: RunSuitesOptions): Promise<number> {
  const controller = new AbortController();
  const queue = [...files];
  let next = 0;
  let firstFailure: SuiteSpawnResult | null = null;
  const deferred: { file: string; result: SuiteSpawnResult; timeout: string }[] = [];

  const recordFailure = (result: SuiteSpawnResult): void => {
    if ((result.status ?? 1) === 0) return;
    if (firstFailure === null) {
      firstFailure = result;
      if (bail) controller.abort();
    }
  };

  const worker = async (): Promise<void> => {
    while (next < queue.length && !(bail && firstFailure)) {
      const file = queue[next];
      next += 1;
      onStart?.(file);
      const result = await spawnSuite(file, controller.signal);
      const timeout = timeoutKind(result);
      if (timeout !== null) {
        // A timeout under pool load is deferred, never a bail red yet: the
        // suite gets one solo retry after every in-flight worker has drained.
        deferred.push({ file, result, timeout });
        onDeferred?.(file, result, timeout);
        continue;
      }
      onResult?.(file, result);
      recordFailure(result);
    }
  };

  await Promise.all(Array.from({ length: Math.max(1, jobs ?? 1) }, worker));

  // Solo retry lane: one suite at a time, after the pool drained, exactly one
  // retry per timeout and the same spawn closure (so the same declared bounds).
  // The retry note fires here, at spawn time — never at defer time, where a
  // bail red the pool records later can still cancel this retry (A1).
  for (let index = 0; index < deferred.length; index += 1) {
    const { file, result: original, timeout } = deferred[index];
    if (bail && firstFailure) {
      onResult?.(file, { ...original, retrySkipped: "bail" });
      continue;
    }
    onRetry?.(file, timeout);
    const retried = await spawnSuite(file, controller.signal);
    const terminal: SuiteSpawnResult = {
      ...retried,
      retried: true,
      retriedFrom: timeout,
      firstAttemptMs: original.ms ?? null,
    };
    onResult?.(file, terminal);
    recordFailure(terminal);
  }

  return firstFailure === null ? 0 : (firstFailure as SuiteSpawnResult).status ?? 1;
}

/**
 * The annotated per-test budget allowlist (issue #493 S4): one entry per suite
 * that legitimately needs more per test than the 10 s default, each naming its
 * own budget, the reason and the measured cost. A missing file is an empty
 * allowlist; anything malformed, incomplete or pointing outside `scripts/`
 * `*.test.mjs` is refused — a silent no-op would re-arm exactly the trap the
 * allowlist exists to disarm.
 */
export function readAllowlist(file: string = ALLOWLIST_PATH): Map<string, AllowlistEntry> {
  let raw: string;
  try {
    raw = fs.readFileSync(file, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return new Map();
    throw error;
  }
  let entries: unknown;
  try {
    entries = JSON.parse(raw);
  } catch (error) {
    throw new Error(`${path.basename(file)} is malformed: ${(error as Error).message}`);
  }
  if (!Array.isArray(entries)) {
    throw new Error(`${path.basename(file)} must hold a JSON array of entries`);
  }
  const allowlist = new Map<string, AllowlistEntry>();
  for (const entry of entries as Record<string, unknown>[]) {
    const where = `${path.basename(file)}: entry ${JSON.stringify(entry.path ?? entry)}`;
    if (typeof entry.path !== "string" || !/^(?:tests|scripts|packages\/[\w.-]+\/test)\/[\w./-]+\.test\.(?:mjs|ts)$/u.test(entry.path)) {
      throw new Error(`${where} — path must be a tests/*.test.mjs|ts, scripts/*.test.mjs|ts or packages/*/test/*.test.mjs|ts relative path`);
    }
    if (allowlist.has(entry.path)) {
      throw new Error(`${where} — duplicate entry for ${entry.path}: one row per suite, the bound rests on its declared measured reading`);
    }
    const timeoutMs = entry.timeoutMs;
    if (typeof timeoutMs !== "number" || !Number.isInteger(timeoutMs) || timeoutMs < 1) {
      throw new Error(`${where} — timeoutMs must be a positive integer`);
    }
    if (entry.suiteTimeoutMs !== undefined && (typeof entry.suiteTimeoutMs !== "number" || !Number.isInteger(entry.suiteTimeoutMs) || entry.suiteTimeoutMs < 1)) {
      throw new Error(`${where} — suiteTimeoutMs, when declared, must be a positive integer`);
    }
    if (entry.suiteMemCapMb !== undefined && (typeof entry.suiteMemCapMb !== "number" || !Number.isInteger(entry.suiteMemCapMb) || entry.suiteMemCapMb < 512)) {
      throw new Error(`${where} — suiteMemCapMb, when declared, must be an integer of at least 512 (the shared cap is ${DEFAULT_SUITE_MEM_CAP_MB}; a lower declared bound than the default is a misread, not a tightening)`);
    }
    if (typeof entry.reason !== "string" || entry.reason.trim() === "") {
      throw new Error(`${where} — reason is required; a slow test is justified in writing`);
    }
    if (typeof entry.measured !== "string" || entry.measured.trim() === "") {
      throw new Error(`${where} — measured is required; the cost is recorded, never assumed`);
    }
    allowlist.set(
      entry.path,
      entry.suiteTimeoutMs === undefined && entry.suiteMemCapMb === undefined
        ? { timeoutMs: entry.timeoutMs as number, reason: entry.reason as string, measured: entry.measured as string }
        : {
            timeoutMs: entry.timeoutMs as number,
            ...(entry.suiteTimeoutMs !== undefined && { suiteTimeoutMs: entry.suiteTimeoutMs as number }),
            ...(entry.suiteMemCapMb !== undefined && { suiteMemCapMb: entry.suiteMemCapMb as number }),
            reason: entry.reason as string,
            measured: entry.measured as string,
          },
    );
  }
  return allowlist;
}

/**
 * The audited concurrency allowlist (issue #1008 R5): only suites listed here
 * may receive bun's `--concurrent` flag. A missing file is an empty allowlist;
 * a malformed entry is refused — an unaudited suite never silently shares state.
 */
export function readConcurrencyAllowlist(file: string = CONCURRENCY_ALLOWLIST_PATH): Map<string, ConcurrencyEntry> {
  let raw: string;
  try {
    raw = fs.readFileSync(file, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return new Map();
    throw error;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (error) {
    throw new Error(`${path.basename(file)} is malformed: ${(error as Error).message}`);
  }
  const entries = Array.isArray(parsed) ? parsed : (parsed as { suites?: unknown } | null)?.suites;
  if (!Array.isArray(entries)) throw new Error(`${path.basename(file)} must hold a suites array`);
  const allowlist = new Map<string, ConcurrencyEntry>();
  for (const entry of entries as Record<string, unknown>[]) {
    const where = `${path.basename(file)}: entry ${JSON.stringify(entry?.path ?? entry)}`;
    if (typeof entry?.path !== "string" || !/^(?:tests|scripts|packages\/[\w.-]+\/test)\/[\w./-]+\.test\.(?:mjs|ts)$/u.test(entry.path as string)) {
      throw new Error(`${where} — path must be a tests/*.test.mjs|ts, scripts/*.test.mjs|ts or packages/*/test/*.test.mjs|ts relative path`);
    }
    if (typeof entry.audit !== "string" || entry.audit.trim() === "") {
      throw new Error(`${where} — audit is required; concurrency is enabled only on audited suites`);
    }
    allowlist.set(entry.path as string, { audit: entry.audit as string });
  }
  return allowlist;
}

export function concurrentFor(file: string, allowlist: Map<string, unknown>): boolean {
  return allowlist instanceof Map && allowlist.has(file);
}

/** The suite wall-clock bound a suite is killed by: its allowlist entry's own
 * `suiteTimeoutMs`, or the shared default. A spawn-heavy suite that only fails
 * the shared bound under concurrent load declares its own cost here instead of
 * weakening the bound for every suite. */
/** The memory cap a suite is watchdogged by: its allowlist entry's own
 *  `suiteMemCapMb`, or the shared default. A fixture-heavy suite whose resident
 *  cost the shared 1536 MB cap misjudges declares its own measured bound — the
 *  same annotated re-measure-not-widen discipline the wall-clock bound carries
 *  (issue #493). */
export function suiteMemCapFor(file: string, allowlist: Map<string, AllowlistEntry>, defaultMb: number = DEFAULT_SUITE_MEM_CAP_MB): number {
  const entry = allowlist instanceof Map ? allowlist.get(file) : undefined;
  return entry?.suiteMemCapMb ?? defaultMb;
}

export function suiteBudgetFor(file: string, allowlist: Map<string, AllowlistEntry>, defaultMs: number = DEFAULT_SUITE_TIMEOUT_MS): number {
  return allowlist.get(file)?.suiteTimeoutMs ?? defaultMs;
}

/** The per-test budget a suite's runner receives: its allowlist entry's own
 *  budget, or the 10 s default. */
export function testBudgetFor(file: string, allowlist: Map<string, AllowlistEntry>, defaultMs: number = DEFAULT_TEST_TIMEOUT_MS): number {
  return allowlist.get(file)?.timeoutMs ?? defaultMs;
}

// `-c commit.gpgsign=false` applies to commands this process spawns only; the
// suites also `git init` fresh repositories, whose own config starts empty and
// inherits this as the system/global layer.
// Bun uses `bun test <files>` (subcommand), Node uses `node --test <files>` (flag).
// The per-test budget defaults to 10s (issue #493 S4); scripts/test-timeout-allowlist.json
// carries the suites that measured above it, with the reason and the cost.
const isBun = process.execPath.includes("bun");

/** The fixture identity every suite child inherits: deterministic, clearly not
 * a person, non-routable — a fixture commit is a fixture commit everywhere. */
export const FIXTURE_IDENTITY_NAME = "agentic-workflow-gate-fixture";
export const FIXTURE_IDENTITY_EMAIL = "gate-fixture@example.invalid";

/**
 * The environment a suite is spawned with: the caller's repository locators and
 * ambient git tracing stripped (`scripts/git-env.ts` owns both vocabularies),
 * the gate's own `commit.gpgsign=false` layer plus the stable fixture identity
 * added, and the parent's test-runner context dropped (issue #493: with
 * `NODE_TEST_CONTEXT` set, `node --test <file>` skips the file entirely and
 * exits 0). Published so its contract is pinnable, mirroring the gate's
 * `stepEnv`.
 * @returns {Record<string, string | undefined>}
 */
export function suiteChildEnv() {
  const base = Number(process.env.GIT_CONFIG_COUNT ?? 0);
  return scrubServiceEnv(scrubGitEnv({
    ...process.env,
    GIT_CONFIG_COUNT: String(base + 3),
    [`GIT_CONFIG_KEY_${base}`]: "commit.gpgsign",
    [`GIT_CONFIG_VALUE_${base}`]: "false",
    [`GIT_CONFIG_KEY_${base + 1}`]: "user.name",
    [`GIT_CONFIG_VALUE_${base + 1}`]: FIXTURE_IDENTITY_NAME,
    [`GIT_CONFIG_KEY_${base + 2}`]: "user.email",
    [`GIT_CONFIG_VALUE_${base + 2}`]: FIXTURE_IDENTITY_EMAIL,
    NODE_TEST_CONTEXT: undefined,
  }));
}

export interface AllowlistEntry {
  timeoutMs: number;
  suiteTimeoutMs?: number;
  suiteMemCapMb?: number;
  reason: string;
  measured: string;
}

export interface ConcurrencyEntry {
  audit: string;
}

export interface SuiteSpawnResult {
  status: number | null;
  output: Buffer;
  ms: number;
  verdict: string | null;
  retried?: boolean;
  retriedFrom?: string;
  firstAttemptMs?: number | null;
  retrySkipped?: string;
}

export interface SuiteBounds {
  suiteTimeoutMs?: number;
  suiteMemCapMb?: number;
  concurrent?: boolean;
}

export interface ParsedArgs {
  bail: boolean;
  jobs: number | null;
  selected: string[];
  dir: string;
  cwd: string;
  suiteTimeoutMs: number;
  suiteMemCapMb: number;
  testTimeoutMs: number;
}

export interface RunSuitesOptions {
  suites: string[];
  jobs?: number;
  bail?: boolean;
  spawnSuite: (file: string, signal: AbortSignal) => Promise<SuiteSpawnResult>;
  onResult?: (file: string, result: SuiteSpawnResult) => void;
  onDeferred?: (file: string, result: SuiteSpawnResult, timeout: string) => void;
  onRetry?: (file: string, timeout: string) => void;
  /** Issue #1125 S1: one tick per suite the moment a worker pulls it — the
   *  pool's liveness is visible before the first receipt lands. */
  onStart?: (file: string) => void;
}

export interface SchemaDistState {
  status: string;
  detail: string;
}

export interface SchemaBuildResult {
  outcome: "built" | "unavailable" | "failed";
  manager: string;
  ms: number;
  output?: string;
  status?: number | null;
  detail?: string;
}

export interface SchemaRuntimeDecision {
  action: "current" | "rebuilt" | "unavailable" | "failed";
  state: SchemaDistState;
  manager?: string;
  ms?: number;
  status?: number | null;
  output?: string;
  detail?: string;
}

export interface CompileHookResult {
  action: string;
  stop: boolean;
  lines: string[];
}

export interface DevCompileHookInput {
  env?: NodeJS.ProcessEnv;
  target?: string | null;
  outdir?: string;
  version?: string;
  compileState?: ((input: { outfile: string; markerPath: string; hash: string }) => { status: string; detail: string }) | null;
  build?: ((input: { outfile: string; markerPath: string; hash: string }) => {
    outcome?: string;
    ms?: number;
    target?: string | null;
    detail?: string;
    status?: number | null;
    output?: string;
  }) | null;
}

const childEnv = suiteChildEnv();

export function argvFor(file: string, bail: boolean, testTimeoutMs: number, runtime: string = isBun ? "bun" : "node", concurrent: boolean = false): string[] {
  const budget = `--${runtime === "bun" ? "" : "test-"}timeout=${testTimeoutMs}`;
  return runtime === "bun"
    ? ["test", budget, ...(bail ? ["--bail=1"] : []), ...(concurrent ? ["--concurrent"] : []), file]
    : ["--test", budget, file];
}

/** The RSS of a process tree, in bytes — sampled portably (`ps` walks pid and
 *  ppid on Linux and macOS alike). A host where `ps` cannot answer gets an
 *  inert watchdog tick, never a broken gate. */
export function rssOfTree(pid: number): number | null {
  let lines: string;
  try {
    lines = execFileSync("ps", ["-axo", "pid=,ppid=,rss="], { encoding: "utf8" });
  } catch {
    return null;
  }
  const rows = new Map<number, { ppid: number; rssKb: number }>();
  for (const line of lines.split("\n")) {
    const match = line.trim().match(/^(\d+)\s+(\d+)\s+(\d+)$/);
    if (match) rows.set(Number(match[1]), { ppid: Number(match[2]), rssKb: Number(match[3]) });
  }
  if (!rows.has(pid)) return null;
  let totalKb = rows.get(pid)!.rssKb;
  const walk = (root: number): void => {
    for (const [rowPid, row] of rows) {
      if (row.ppid === root) {
        totalKb += row.rssKb;
        walk(rowPid);
      }
    }
  };
  walk(pid);
  return totalKb * 1024;
}

const WATCHDOG_INTERVAL_MS = 250;

function spawnReal(file: string, bail: boolean, signal: AbortSignal | undefined, bounds: SuiteBounds | undefined, testTimeoutMs: number, cwd: string = REPO_ROOT_DIR): Promise<SuiteSpawnResult> {
  const suiteTimeoutMs = bounds?.suiteTimeoutMs ?? DEFAULT_SUITE_TIMEOUT_MS;
  const suiteMemCapMb = bounds?.suiteMemCapMb ?? DEFAULT_SUITE_MEM_CAP_MB;
  // `detached` gives the suite its own process group, so a bound-kill takes the
  // whole tree down — node's runner spawns a child per file, and killing only
  // the runner would orphan the hung one (issue #493).
  const child = spawn(process.execPath, argvFor(relativeToCwd(file, cwd), bail, testTimeoutMs, isBun ? "bun" : "node", bounds?.concurrent === true), {
    cwd: path.resolve(REPO_ROOT, cwd),
    env: childEnv,
    signal,
    detached: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
  const killTree = (): void => {
    try {
      process.kill(-(child.pid as number), "SIGKILL");
    } catch {
      try {
        child.kill("SIGKILL");
      } catch {
        /* already gone */
      }
    }
  };
  const chunks: Buffer[] = [];
  const started = Date.now();
  child.stdout?.on("data", (chunk: Buffer) => chunks.push(chunk));
  child.stderr?.on("data", (chunk: Buffer) => chunks.push(chunk));

  // The bounds are external on purpose (issue #493, PE-002): a runner's own
  // timer-based timeout is dead in a microtask-starved loop, so the gate kills
  // by signal and names the verdict.
  let verdict: string | null = null;
  const wallClock = setTimeout(() => {
    verdict = "SUITE TIMEOUT";
    killTree();
  }, suiteTimeoutMs);
  const watchdog = setInterval(() => {
    if (verdict) return;
    const rss = rssOfTree(child.pid as number);
    if (rss !== null && rss > suiteMemCapMb * 1024 * 1024) {
      verdict = "SUITE MEMORY CAP";
      killTree();
    }
  }, WATCHDOG_INTERVAL_MS);
  signal?.addEventListener("abort", killTree, { once: true });

  return new Promise((resolve) => {
    child.on("close", (status: number | null) => {
      clearTimeout(wallClock);
      clearInterval(watchdog);
      // A SIGKILL from the bail abort leaves status null: that suite is
      // collateral of the first red, not a second failure (owner amendment
      // S9). Name it KILLED so the tally never shows an all-green suite as
      // FAIL — the exit status stays the first red's own either way.
      const bailKilled = status === null && verdict === null && signal?.aborted === true;
      resolve({ status: verdict ? 1 : status ?? 1, output: Buffer.concat(chunks), ms: Date.now() - started, verdict: verdict ?? (bailKilled ? "BAIL KILL" : null) });
    });
    child.on("error", () => {
      clearTimeout(wallClock);
      clearInterval(watchdog);
      const bailKilled = verdict === null && signal?.aborted === true;
      resolve({ status: 1, output: Buffer.concat(chunks), ms: Date.now() - started, verdict: verdict ?? (bailKilled ? "BAIL KILL" : null) });
    });
  });
}

/** The one usage line every CLI refusal prints. */
const USAGE =
  "usage: bun scripts/run-root-suite.ts [--bail] [--jobs <n>] [--dir <dir>] [--cwd <dir>] [--test-timeout <s>] [--suite-timeout <s>] [--suite-mem-cap <mb>] [<suite…>]\n";

async function main(argv: string[]): Promise<number> {
  let parsed: ParsedArgs;
  try {
    parsed = parseArgs(argv);
  } catch (error) {
    process.stderr.write(`root gate: ${(error as Error).message}\n`);
    process.stderr.write(USAGE);
    return 2;
  }
  // An explicit `--dir` must name a real tree: a typo or a renamed directory
  // can never reach dispatch as `0 suite(s)` and a green gate (issue #598;
  // external-verify B2). The default `scripts/` passes the same line; an
  // existing-but-empty tree stays legal — it is an empty tree, not a missing one.
  const dirRoot = path.resolve(REPO_ROOT, parsed.dir);
  let isTree = false;
  try {
    isTree = fs.statSync(dirRoot).isDirectory();
  } catch {
    isTree = false;
  }
  if (!isTree) {
    process.stderr.write(`root gate: --dir ${parsed.dir} does not name a directory (resolved ${dirRoot})\n`);
    process.stderr.write(USAGE);
    return 2;
  }
  let allowlist: Map<string, AllowlistEntry>;
  let concurrencyAllowlist: Map<string, ConcurrencyEntry>;
  try {
    allowlist = readAllowlist();
    concurrencyAllowlist = readConcurrencyAllowlist();
  } catch (error) {
    process.stderr.write(`root gate: ${(error as Error).message}\n`);
    return 2;
  }
  // Before a worker pulls anything (issue #571): the contract suites import a
  // gitignored build, and a stale one fails them with assertions that read like
  // a broken contract. The report is stderr — stdout stays the receipt.
  const decision = prepareSchemaRuntime();
  const report = dispatchReport(decision);
  for (const line of report.lines) process.stderr.write(`${line}\n`);
  if (report.stop) return 1;
  const compileHook = runDevCompileHook();
  for (const line of compileHook.lines) process.stderr.write(`${line}\n`);
  const selected = parsed.selected.length > 0 ? parsed.selected : suites(parsed.dir);
  const jobs = parsed.jobs ?? Math.max(1, Math.min(defaultJobs(), selected.length));
  const seconds = (ms: number): string => `${(ms / 1000).toFixed(1)}s`;

  // The tree segment names non-default trees only: the default invocation's
  // header stays byte-identical to the base gate's machine receipt
  // (issue #598; external-verify B3).
  const treeSegment = parsed.dir === SUITE_DIR ? "" : ` from ${parsed.dir}`;
  process.stdout.write(
    `root gate: ${selected.length} suite(s)${treeSegment} · ${jobs} worker(s) · fail-fast ${parsed.bail ? "on" : "off"} · ` +
      `suite bound ${seconds(parsed.suiteTimeoutMs)} · mem cap ${parsed.suiteMemCapMb} MB\n`,
  );
  return runSuites({
    suites: selected,
    jobs,
    bail: parsed.bail,
    spawnSuite: (file: string, signal: AbortSignal) =>
      spawnReal(
        file,
        parsed.bail,
        signal,
        {
          ...parsed,
          suiteTimeoutMs: suiteBudgetFor(file, allowlist, parsed.suiteTimeoutMs),
          suiteMemCapMb: suiteMemCapFor(file, allowlist, parsed.suiteMemCapMb),
          concurrent: concurrentFor(file, concurrencyAllowlist),
        },
        testBudgetFor(file, allowlist, parsed.testTimeoutMs),
        parsed.cwd,
      ),
    // Per-suite progress (issue #1125 S1): one stderr line when the suite is
    // pulled and one when it lands, the elapsed seconds on the done tick. The
    // receipts on stdout are never touched (S2, IR12).
    onStart: (file: string) => {
      process.stderr.write(`root gate: start ${file}\n`);
    },
    onRetry: (file: string, timeout: string) => {
      process.stderr.write(`root gate: ${file} hit ${timeout} under pool load — retrying alone once after the pool drains\n`);
    },
    onResult: (file: string, result: SuiteSpawnResult) => {
      const doneTick = (why: string): void => {
        process.stderr.write(`root gate: done ${file} · ${why} · ${seconds(result.ms)}\n`);
      };
      if ((result.status ?? 1) === 0) {
        const retryNote = result.retried ? ` — solo retry passed after ${result.retriedFrom}` : "";
        doneTick("ok");
        process.stdout.write(`PASS ${file} (${seconds(result.ms)})${retryNote}\n`);
        return;
      }
      if (result.verdict === "BAIL KILL" || result.retrySkipped === "bail") {
        // The partial output of a killed suite is noise beside the first red
        // that killed it: the line is the receipt, the dump is not (S9).
        const why = result.retrySkipped === "bail"
          ? "timeout pending solo retry when the first red stopped the dispatch (bail)"
          : "in flight when the first red stopped the dispatch (bail)";
        doneTick("killed");
        process.stdout.write(`KILLED ${file} (${seconds(result.ms)}) — ${why}\n`);
        return;
      }
      const retryNote = result.retried ? ` (solo retry after ${result.retriedFrom})` : "";
      doneTick("failed");
      process.stdout.write(`FAIL ${file} (${seconds(result.ms)})${result.verdict ? ` — ${result.verdict}` : ""}${retryNote}\n`);
      const output = result.output.toString().trim();
      if (output) process.stdout.write(`${output}\n`);
    },
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(await main(process.argv.slice(2)));
}
