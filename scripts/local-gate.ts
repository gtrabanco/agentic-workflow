#!/usr/bin/env node
/**
 * The gate, run locally — the same checks the remote workflow runs, in the same
 * order, with independent steps running concurrently in a bounded worker pool.
 *
 * Owner decision (AGENTS.md → Verification → "Where the gate runs"): the gate
 * is local-first. `.github/workflows/root-suite.yml` is manual only and runs
 * this script, so a push spends no runner minutes and the command a contributor
 * runs before pushing is byte-for-byte the command CI runs.
 *
 * Concurrency: `jobs` workers (one per CPU capped at 6 by default per `DEFAULT_JOBS_CAP`, the owner of the number — docs/workflow/TEST_ECONOMY.md records the measurement; `--jobs`
 * overrides and `--jobs auto` sizes from the load average) pull the next step
 * whose prerequisites — the `DEPS` graph — have all passed. The graph exists because table order no longer serializes the
 * steps: `schema-build`'s tsc writes dist/, and both the schema node-compat
 * step (its own tsc writes the same tree) and every suite that resolves dist
 * at import time depend on it. With bail — the default — the first red stops
 * the dispatch: in-flight steps finish and nothing new starts, so a red never
 * sends dependents against a broken prerequisite. `--no-bail` runs every
 * runnable step and reports the failed ones plus their skipped dependents.
 *
 * Fail-fast is the default because that is what a local run is for: the first
 * red is the one to fix, and every later step would test a tree already known
 * to be broken. `--no-bail` runs the whole list and reports every red instead.
 *
 * A step marked `network: true` reads the registry (pin drift, advisories) or
 * installs a third-party tarball (`pi-compat-guard`). The `pre-push` hook runs
 * with `--skip-network`: a registry that happens to be unreachable must not
 * block a push over a fact no commit changed. A full run before a merge keeps
 * them.
 *
 * A step marked `treeState: true` reads the checkout's current state — the
 * bytes the push publishes — so the empty-impact skip (unit 100) never stands
 * it down (issue #940). A step marked `tests: true` runs a test suite (or the build the suites
 * resolve). The pre-push hook passes `--push-base <rev>`: the gate then asks the
 * runner for `test-impact` against the push range and, when the verdict is
 * `empty` (no executable path changed — prose and assets only), skips exactly
 * those steps. A `targeted` verdict, a refusal, or an unresolvable runner all
 * run the full gate — a skip is never inferred from a failed look (unit 100).
 *
 * **Product steps cite the runner, never a path** (issue #858). A step that runs
 * a command the crate ships declares `runner: { command, args }` instead of a
 * literal argv; the table is composed through the crate's own resolver
 * (`src/runner/resolve.ts`), so `AGENTIC_WORKFLOW_RUNNER` wins, then the
 * checkout's own bin, then the closed launcher set at the crate's pin — never a
 * hard-coded launcher, and never one of the retired `scripts/<name>.mjs`
 * forwarders. `--dry-run` prints the candidate each shaped step resolved to; a
 * real run refuses before the first step when one cannot be composed, because a
 * step the gate cannot run is a check that silently did not happen.
 *
 * Usage
 *   bun scripts/local-gate.ts                   # every step, fail-fast
 *   bun scripts/local-gate.ts --list            # step ids, one per line
 *   bun scripts/local-gate.ts --only a,b        # a subset, in table order
 *   bun scripts/local-gate.ts --skip-network    # the offline subset
 *   bun scripts/local-gate.ts --push-base <rev> # skip test steps on an empty impact verdict
 *   bun scripts/local-gate.ts --remote <name>    # the remote that is being pushed to
 *   bun scripts/local-gate.ts --jobs 2          # cap the worker count
 *   bun scripts/local-gate.ts --jobs auto       # size the pool from the load average (what the push hook passes)
 *   bun scripts/local-gate.ts --no-bail         # run everything, report all
 *   bun scripts/local-gate.ts --dry-run         # print the plan, run nothing
 *   bun scripts/local-gate.ts --json <path>     # also write the machine result document
 *   bun scripts/local-gate.ts --install-hook    # write .git/hooks/pre-push
 *   bun scripts/local-gate.ts --install-hook --force   # replace a foreign hook
 *   bun scripts/local-gate.ts --repo <dir>      # gate another checkout
 *
 * Exit: 0 all selected steps passed; 1 the first failed step; 2 usage error.
 *
 * Its sibling suite is `tests/local-gate.test.ts`.
 */

import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { scrubGitEnv } from "./git-env.ts";
import { resolveRunner } from "../packages/agentic-workflow/src/runner/resolve.ts";
import type { RunnerEnv, InstalledRunner, RunnerProbe } from "../packages/agentic-workflow/src/runner/resolve.ts";
import { loadMap as loadRouteMap, planFor as planRouteFor } from "../packages/agentic-workflow/src/test-route/index.ts";
import type { RouteMap } from "../packages/agentic-workflow/src/test-route/index.ts";
import { classifyPath, isTestFile } from "../packages/agentic-workflow/src/test-impact/index.ts";
import { resolveCoverageScope } from "../packages/agentic-workflow/src/test-budget/index.ts";

const SCRIPT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BUN = process.env.AGENTIC_WORKFLOW_BUN ?? "bun";
const NODE = process.env.AGENTIC_WORKFLOW_NODE ?? "node";
/** The crate's entry, root-relative: the one program a product step spawns. */
export const CRATE_ENTRY = path.join("packages", "agentic-workflow", "bin", "agentic-workflow.ts");
/** The header sentence that marks a hook as this gate's own. It is
 *  interpolated into the body, so a marker that no longer matches the body it
 *  generates cannot happen (issue #580). */
const HOOK_MARKER = "installed by `bun scripts/local-gate.ts --install-hook`";

/**
 * The declared pre-push budget (issue #598 S4). The offline subset a push runs
 * must return inside this on the host the receipt names: the budget is declared
 * here, once, and `scripts/pre-push-budget.json` records the per-class
 * measurements it is declared against — the sibling suite refuses a receipt
 * that sits outside it or measures another command. It is a declaration, never
 * a kill switch: no step is cut short to fit it, because a push that skips a
 * guard to be fast is the failure the budget exists to prevent.
 */
export const PRE_PUSH_BUDGET_SECONDS = 480;
export const PRE_PUSH_BUDGET_RECEIPT = "scripts/pre-push-budget.json";

/** The declared worker cap (issue #1008 R5/D3): one per CPU up to six — raised
 * from the four-worker cap under the existing timeout/memory watchdogs. */
export const DEFAULT_JOBS_CAP = 6;

export interface GateStep {
  id: string;
  title: string;
  cwd?: string;
  argv?: string[];
  network?: boolean;
  tests?: boolean;
  mirrors?: string;
  treeState?: boolean;
  pushBase?: boolean;
  worktreeScope?: boolean;
  bailFlag?: boolean;
  prelude?: boolean;
  /** A step the pre-push offline subset (`--skip-network`) skips while the full
   *  gate runs it: the full-tree coverage measurement (~287s) cannot ride the
   *  480s pre-push budget (owner decision, 2026-12-27; unit 1040 A5). */
  fullGateOnly?: boolean;
  pre?: { cwd?: string; argv: string[] }[];
  post?: { cwd?: string; argv: string[] }[];
  runner?: { command: string; args: string[] };
  run?: (options: { root: string; pushBase?: string | null }) => number | Promise<number>;
  selectedSuites?: boolean;
  resolved?: { source: string; attempts: { id: string; ok: boolean; reason: string }[] };
}

export interface GateOptions {
  root: string;
  only: string[] | null;
  skipNetwork: boolean;
  pushBase: string | null;
  pushRefs: string[];
  bail: boolean;
  jobs: number | null;
  dryRun: boolean;
  json: string | null;
  list: boolean;
  installHook: boolean;
  force: boolean;
  remote: string | null;
}

export interface StepOutput {
  stdout: Buffer;
  stderr: Buffer;
}

export type OnSpawnOutput = (step: GateStep, stdout: Buffer, stderr: Buffer) => void;

export interface StepBounds {
  suiteTimeoutMs?: number;
  suiteMemCapMb?: number;
  concurrent?: boolean;
}

export interface SelectionResult {
  mode: string;
  suites: string[];
  detail: string;
}

export interface ImpactAnswer {
  verdict: string | null;
  suites?: string[];
  detail: string;
}

export interface WallReport {
  lines: string[];
  rows: { suite: string; cost: number }[];
  over: boolean;
}

export interface GateResultDocument {
  schema: string;
  status: number;
  bail: boolean;
  jobs: number;
  duration_ms: number;
  steps: {
    id: string;
    title: string;
    status: string;
    exit_code: number | null;
    duration_ms: number;
    stdout_tail: string;
    stderr_tail: string;
  }[];
}

export interface ScheduleResult {
  failures: GateStep[];
  skipped: GateStep[];
  statuses: Map<string, string>;
  status: number;
}

export interface PreparedRunnerSteps {
  steps: GateStep[];
  unresolved: { id: string; program: string; reason: string }[];
}

export interface StepSelectionOptions {
  root?: string;
  pushBase?: string | null;
  remote?: string | null;
  bail?: boolean;
  pushRefs?: string[];
}

const TYPECHECK_PACKAGES = ["packages/agentic-workflow", "packages/agentic-workflow-schema", "packages/pi-core", "packages/pi-agentic-workflow", "packages/pi-nan-agentic-workflow", "packages/pi-qdiv0-agentic-workflow"];

/** R8: type-check the TS packages with `bun check --incremental` (faster than tsc; a
 * cold run costs the full check once, then only what a change affects). The cache
 * (`<pkg>/tsconfig.bun-check.tsbuildinfo`) is machine state, not a committed artifact,
 * so the cache never decides a verdict the source cannot reproduce: the units that
 * judge the tree rebuild it from clean where staleness matters (the schema package's
 * generators run `tsc` unconditionally, not this step).
 *
 * The dist producers run first: the crate's published `types` are the declarations
 * its build emits (issue #1045 D4), and the crate's own typecheck resolves the
 * schema package through the schema `types` condition — both are gitignored, so a
 * cold checkout needs them built before `bun check` reads them. */
function typecheckPackages({ root }: { root: string }): number {
  for (const rel of ["packages/agentic-workflow-schema", "packages/agentic-workflow"]) {
    process.stdout.write(`typecheck: build ${rel} (its dist/ is what the type resolver reads)\n`);
    const build = spawnSync(BUN, ["run", "build"], { cwd: path.join(root, rel), encoding: "utf8", env: stepEnv() });
    if (build.stdout) process.stdout.write(build.stdout);
    if (build.stderr) process.stderr.write(build.stderr);
    if (build.error || build.status !== 0) {
      process.stderr.write(`local-gate: typecheck build failed in ${rel} (bun run build exit ${build.status ?? "?"})\n`);
      return build.status ?? 1;
    }
  }
  for (const rel of TYPECHECK_PACKAGES) {
    process.stdout.write(`typecheck: bun check --incremental ${rel}\n`);
    const result = spawnSync(BUN, ["check", "--incremental"], { cwd: path.join(root, rel), encoding: "utf8", env: stepEnv() });
    if (result.stdout) process.stdout.write(result.stdout);
    if (result.stderr) process.stderr.write(result.stderr);
    if (result.error || result.status !== 0) {
      process.stderr.write(`local-gate: typecheck failed in ${rel} (bun check exit ${result.status ?? "?"})\n`);
      return result.status ?? 1;
    }
  }
  return 0;
}

/** Every host surface the coverage clamp judges: a workspace package with both `src/` and an `test/`
 *  directory, derived from the root manifest's workspaces — the tree is the
 *  only place that answers it, never a hand-kept list. */
export function coverageSurfaceDirs(root: string): string[] {
  const dirs: string[] = [];
  for (const dir of workspacePackageDirs(root).values()) {
    if (!fs.existsSync(path.join(dir, "src")) || !fs.existsSync(path.join(dir, "test"))) continue;
    dirs.push(path.relative(root, dir).split(path.sep).join("/"));
  }
  return dirs.sort();
}

/** Parse one lcov stream into records the gate can merge: each record's `SF:` path
 *  is resolved against the measurement's cwd to a repo-relative path, and the
 *  per-line hit counts are summed. A malformed stream yields what it could read. */
export function parseCoverageLcov(text: string, { root, cwd }: { root: string; cwd: string }): Map<string, Map<number, number>> {
  const files = new Map<string, Map<number, number>>();
  let current: Map<number, number> | null = null;
  for (const raw of String(text).split("\n")) {
    const line = raw.trim();
    if (line.startsWith("SF:")) {
      const file = path.posix.relative(root, path.posix.resolve(cwd, line.slice(3).trim()));
      current = files.get(file) ?? new Map<number, number>();
      files.set(file, current);
      continue;
    }
    if (line === "end_of_record") {
      current = null;
      continue;
    }
    if (current === null || !line.startsWith("DA:")) continue;
    const parts = line.slice(3).split(",");
    const lineNo = Number(parts[0]);
    const hits = Number(parts[1]);
    if (!Number.isFinite(lineNo) || lineNo < 1) continue;
    current.set(lineNo, (current.get(lineNo) ?? 0) + (Number.isFinite(hits) ? hits : 0));
  }
  return files;
}

/** One merged lcov document over every host surface's records: the line hits are
 *  summed per repo-relative file, so one surface's full run is not diluted by
 *  another's cross-package reads. */
export function mergeCoverageRuns(runs: readonly { text: string; cwd: string }[], { root }: { root: string }): string {
  const files = new Map<string, Map<number, number>>();
  for (const run of runs) {
    for (const [file, lines] of parseCoverageLcov(run.text, { root, cwd: run.cwd })) {
      const target = files.get(file) ?? new Map<number, number>();
      for (const [lineNo, hits] of lines) target.set(lineNo, (target.get(lineNo) ?? 0) + hits);
      files.set(file, target);
    }
  }
  const out: string[] = [];
  for (const file of [...files.keys()].sort()) {
    const lines = files.get(file)!;
    out.push("TN:", `SF:${file}`);
    for (const lineNo of [...lines.keys()].sort((a, b) => a - b)) out.push(`DA:${lineNo},${lines.get(lineNo)}`);
    out.push("end_of_record");
  }
  return `${out.join("\n")}\n`;
}

/**
 * The coverage clamp's gate step (issue #1040 AC5, D8): measure each host
 * surface's line coverage with `bun test --coverage --coverage-reporter=lcov`
 * (the pinned command, `--parallel` sized like the gate's own pool), merge the
 * runs into one repo-relative lcov and hand it to `runner test-budget --check`,
 * which fails closed on an under-floor surface without a grounded exemption.
 *
 * It is a `fullGateOnly` step: the pre-push offline subset (`--skip-network`)
 * skips it — the full-tree measurement is ~287s on the reference host and the
 * pre-push budget is 480s total (owner decision, 2026-12-27). A missing
 * measurement is never a silent pass: an unreadable run refuses by name.
 */
/** Does the surface's own manifest declare a `build` script? A surface that
 *  does ships suites importing `dist/`, so the measurement must run it first. */
function surfaceDeclaresBuild(dir: string): boolean {
  const manifest = path.join(dir, "package.json");
  if (!fs.existsSync(manifest)) return false;
  try {
    const parsed = JSON.parse(fs.readFileSync(manifest, "utf8")) as { scripts?: Record<string, unknown> };
    return typeof parsed.scripts?.build === "string" && parsed.scripts.build.trim() !== "";
  } catch {
    return false;
  }
}

/** The baseline record the diet's single-surface citation reads (S1, S2). */
export const COVERAGE_BASELINE_RECORD = path.join("scripts", "coverage-baseline.json");

/** The diet's measurement scope for a push range (S1–S3): the changed paths the
 *  base resolves to, reduced to a coverage scope. No base (a bare full gate),
 *  a git refusal, or a diff that does not reduce to exactly one package surface
 *  answers the full-tree measurement, fail-closed. */
export function dietScopeForPush(root: string, pushBase: string | null | undefined): { mode: string; measured: string[]; surfaces: string[] } {
  if (!pushBase) return { mode: "full-tree", measured: [], surfaces: [] };
  const changed = readChangedPaths(root, pushBase);
  if (changed.paths === null) return { mode: "full-tree", measured: [], surfaces: [] };
  const scope = resolveCoverageScope(changed.paths);
  return { mode: scope.mode, measured: scope.measured, surfaces: scope.surfaces };
}

export function runEconomyDiet({ root, pushBase = null }: { root: string; pushBase?: string | null }): number {
  const runs: { text: string; cwd: string }[] = [];
  const scratchDir = fs.mkdtempSync(path.join(os.tmpdir(), "aw-coverage-diet-"));
  try {
    const scope = dietScopeForPush(root, pushBase);
    const measuredSurfaces = scope.mode === "one-surface" ? new Set(scope.measured) : null;
    process.stderr.write(`test-economy-diet: coverage scope ${scope.mode}${measuredSurfaces ? ` (${[...measuredSurfaces].join(", ")})` : ""}\n`);
    for (const rel of coverageSurfaceDirs(root)) {
      if (measuredSurfaces !== null && !measuredSurfaces.has(rel)) continue;
      const dir = path.join(root, rel);
      if (!fs.existsSync(path.join(dir, "src")) || !fs.existsSync(path.join(dir, "test"))) continue;
      // The measurement writes into a scratch directory, never into the
      // checkout: a gate step that leaves an untracked `coverage/` behind has
      // dirtied the tree it judged.
      const coverageDir = path.join(scratchDir, rel.replaceAll("/", "-"));
      // The shipped packages' suites import `dist/` and their own `test` script
      // builds it first; the diet runs `bun test` directly, so it builds the
      // surface itself or measures yesterday's bytes.
      if (surfaceDeclaresBuild(dir)) {
        process.stdout.write(`test-economy-diet: building ${rel} (bun run build)\n`);
        const built = spawnSync(BUN, ["run", "build"], { cwd: dir, encoding: "utf8", env: stepEnv() });
        if (built.error || built.status !== 0) {
          process.stderr.write(`local-gate: test-economy-diet could not build ${rel} (bun run build exit ${built.status ?? "?"}) — the measurement cannot judge an unbuilt surface\n`);
          const detail = `${built.stdout ?? ""}${built.stderr ?? ""}`.trim();
          if (detail !== "") {
            for (const line of detail.split("\n").slice(-30)) process.stderr.write(`test-economy-diet: ${line}\n`);
          }
          return built.status ?? 1;
        }
      }
      process.stdout.write(`test-economy-diet: measuring ${rel} (bun test --coverage --coverage-reporter=lcov --parallel=${defaultJobs()} test/)\n`);
      const measured = spawnSync(BUN, ["test", "--coverage", "--coverage-reporter=lcov", "--coverage-dir", coverageDir, "--parallel", String(defaultJobs()), "--timeout=30000", "test/"], {
        cwd: dir,
        encoding: "utf8",
        env: stepEnv(),
      });
      if (measured.error || measured.status === null || measured.status !== 0) {
        // A red suite fails the step: the full gate relies on this pass for the
        // crate suites (crate-suite-bun stands down), so the numbers alone are
        // never the verdict.
        process.stderr.write(`local-gate: test-economy-diet measured ${rel} red (bun test exit ${measured.status ?? "?"}) — a failing suite fails the step\n`);
        // A red measurement must name the suite it failed on: the captured
        // runner output is the only record of which case killed the step.
        const detail = `${measured.stdout ?? ""}${measured.stderr ?? ""}`.trim();
        if (detail !== "") {
          for (const line of detail.split("\n").slice(-30)) process.stderr.write(`test-economy-diet: ${line}\n`);
        }
        return measured.status ?? 1;
      }
      const lcov = path.join(coverageDir, "lcov.info");
      if (!fs.existsSync(lcov)) {
        process.stderr.write(`local-gate: test-economy-diet measured no lcov for ${rel} — the clamp cannot judge an unmeasured surface\n`);
        return 1;
      }
      runs.push({ text: fs.readFileSync(lcov, "utf8"), cwd: dir });
    }
    if (runs.length === 0) {
      process.stderr.write("local-gate: test-economy-diet found no host surface to measure\n");
      return 1;
    }
    const merged = path.join(scratchDir, "merged.lcov");
    fs.writeFileSync(merged, mergeCoverageRuns(runs, { root }));
    const checkArgs = ["test-budget", "--check", "--coverage", merged, "--cwd", root];
    if (scope.mode === "one-surface" && pushBase) {
      checkArgs.push("--base", pushBase, "--paths", scope.measured[0], "--baseline", path.join(root, COVERAGE_BASELINE_RECORD));
    }
    const answer = resolveRunner({
      args: checkArgs,
      env: process.env,
      installed: { program: NODE, script: path.join(root, CRATE_ENTRY) },
    });
    const [program, ...argv] = answer.argv;
    process.stdout.write(`test-economy-diet: runner test-budget ${checkArgs.join(" ")}\n`);
    const result = spawnSync(program, argv, { cwd: root, encoding: "utf8", env: stepEnv() });
    if (result.stdout) process.stdout.write(result.stdout);
    if (result.stderr) process.stderr.write(result.stderr);
    if (result.error || result.status !== 0) {
      process.stderr.write(`local-gate: test-economy-diet failed — the coverage clamp refused (runner test-budget --check exit ${result.status ?? "?"})\n`);
      return result.status ?? 1;
    }
    return 0;
  } finally {
    fs.rmSync(scratchDir, { recursive: true, force: true });
  }
}

/**
 * The lowest version a consumer may install, read from a peer range.
 *
 * The two legs of the compatibility guard answer two different defects, and
 * neither replaces the other:
 *
 *   the floor   catches `src/` using an API that only exists above the declared
 *               floor — invisible to a `latest` run, and fatal for a consumer
 *               who installs the floor the manifest promises;
 *   `latest`    catches an upstream breaking change, which the floor run cannot
 *               see and which a range with no ceiling (`>=x.y.z`) accepts by
 *               construction.
 *
 * The floor is READ, never typed: a literal drifts from the manifest, and the
 * stale one this gate carried (`0.99.1`, below a `>=1.1.0` floor) was proving
 * compatibility with a version the package no longer claims. A spec with no
 * lower bound (a tag, `*`, a floating range) returns null and the step refuses
 * to run — a guard silently pinned to the wrong version proves nothing.
 */
export function peerFloor(spec: unknown): string | null {
  const match = /^(?:>=|\^|~|=)?\s*(\d+\.\d+(?:\.\d+)?)/.exec(String(spec ?? "").trim());
  return match ? match[1] : null;
}

/** The pi peer the guard pins both legs against: the package under test requires
 * both, and they are published in lockstep, so one version string installs both. */
const PI_PEER = "@earendil-works/pi-coding-agent";
const PI_TUI = "@earendil-works/pi-tui";

/**
 * Every workspace package under the root manifest's `workspaces` patterns, by
 * published name. The compat guard needs the directory a dependency lives in,
 * and the workspace is the only place that answers it without a registry.
 */
export function workspacePackageDirs(root: string): Map<string, string> {
  const dirs = new Map<string, string>();
  let manifest: { workspaces?: unknown[] };
  try {
    manifest = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
  } catch {
    return dirs;
  }
  for (const pattern of manifest.workspaces ?? []) {
    if (!String(pattern).endsWith("/*")) continue;
    const base = path.join(root, String(pattern).slice(0, -2));
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(base, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const dir = path.join(base, entry.name);
      try {
        const workspace: { name?: unknown } = JSON.parse(fs.readFileSync(path.join(dir, "package.json"), "utf8"));
        if (typeof workspace.name === "string") dirs.set(workspace.name, dir);
      } catch {
        // A directory without a manifest is not a workspace package.
      }
    }
  }
  return dirs;
}

/**
 * The npm install specs for one compat leg: the pi peers at the leg's version,
 * plus the package's own runtime dependencies and devDependencies, linked from
 * their workspace directories.
 *
 * Both halves are load-bearing. Without the peers there is no floor to test;
 * without the dependencies every mapped `@gtrabanco/agentic-workflow/…`
 * import in `src/` resolves to nothing and `tsc` reports the guard's own blind
 * spot as five TS2307 — the failure this function exists to remove (issue #429). They
 * are linked from the folder rather than installed from the registry because
 * the source under test is this checkout, whose sibling packages may not be
 * published yet: a published pin would fail for a version skew the guard is not
 * asking about. The devDependencies carry the same rule — the embedded
 * `@gtrabanco/pi-core` is a workspace sibling `src/` imports directly, and
 * its registry version is not published while the copied package.json still
 * pins it (issue #1040 F6). A dependency with no workspace sibling comes back
 * in `missing` for the caller to report — a dropped dependency turns back into
 * the silent TS2307 above.
 */
export function piCompatInstalls(manifest: Record<string, any>, leg: string, workspaceDirByName: Map<string, string>): { specs: string[]; missing: string[] } {
  const specs = [`${PI_PEER}@${leg}`, `${PI_TUI}@${leg}`];
  const missing: string[] = [];
  const declared = { ...(manifest.dependencies ?? {}), ...(manifest.devDependencies ?? {}) };
  for (const [name, spec] of Object.entries(declared)) {
    const dir = workspaceDirByName.get(name);
    if (!dir) {
      // A workspace package (the `@gtrabanco/*` family) must link from its
      // folder — its src/ is what our src/ imports, and a published version
      // may lag. A third-party dependency has no folder to link from and its
      // published version is exactly what consumers install (issue #260: the
      // pinned piew substrate is the first one), so it installs at its
      // declared spec instead of refusing the guard.
      if (name.startsWith("@gtrabanco/")) missing.push(name);
      else specs.push(`${name}@${spec}`);
      continue;
    }
    specs.push(`${name}@file:${dir}`);
  }
  return { specs, missing };
}

/**
 * One row per check the remote gate carried before it became manual-only. The
 * `mirrors` field names the former job so a reader can trace a step back to the
 * workflow it replaced; `release-workflows.test.ts` pins the id set.
 */
export const STEPS: GateStep[] = [
  {
    id: "workspace-install",
    title: "Workspace install (frozen lockfile)",
    cwd: ".",
    argv: [BUN, "install", "--frozen-lockfile"],
    network: true,
    mirrors: "root-suite job — the per-package setup steps",
  },
  {
    id: "schema-build",
    title: "Build the schema package (the suites resolve its dist/)",
    cwd: "packages/agentic-workflow-schema",
    argv: [BUN, "run", "build"],
    tests: true,
    mirrors: "root-suite job — Build the schema package",
  },
  {
    id: "crate-build",
    title: "Build the crate package (its dist/ declarations are the published types)",
    cwd: "packages/agentic-workflow",
    argv: [BUN, "run", "build"],
    tests: true,
    mirrors: "root-suite job — Build the crate package",
  },
  {
    id: "typecheck",
    title: "Type-check the TS packages (bun check)",
    run: typecheckPackages,
    tests: true,
    mirrors: "replaces the per-package tsc leg (issue #1008 R8)",
  },
  {
    id: "crate-suite-bun",
    title: "Crate suite (bun runtime)",
    cwd: "packages/agentic-workflow",
    argv: [BUN, "run", "test"],
    tests: true,
    mirrors: "root-suite job — Crate suite (bun runtime)",
  },
  {
    id: "root-suite",
    title: "Root suites (tests/*.test.mjs)",
    cwd: ".",
    argv: [process.execPath, "scripts/run-root-suite.ts"],
    // The pool's own fail-fast flag is the gate's run-time decision, never a
    // table constant: a `--no-bail` run must report every red instead of the
    // first one and the suites it killed beside it.
    bailFlag: true,
    tests: true,
    mirrors: "root-suite job — Root suites",
  },
  {
    id: "version-parity-content",
    title: "Pi package version-parity gate (content — offline)",
    cwd: ".",
    argv: [BUN, "scripts/version-parity-gate.ts", "--content"],
    tests: false,
    mirrors: "root-suite job — Pi package version-parity gate",
  },
  {
    id: "docs-generated-projection",
    title: "Generated docs projection is current (offline)",
    cwd: ".",
    runner: { command: "docs-generate", args: ["--check"] },
    // treeState (issue #940): the projection it checks is the checkout's, not the range's — an empty impact verdict cannot stand it down.
    treeState: true,
    tests: false,
    mirrors: "no former remote job — the projection staleness has no remote twin",
  },
  {
    id: "corpus-delta-check",
    title: "Declared corpus deltas reproduce and the sum matches the tree (offline)",
    cwd: ".",
    argv: [BUN, "scripts/corpus-delta-check.ts", "--check"],
    // Not a `tests:` step on purpose: the corpus pin moves with a finding row or
    // a review mark, and a prose-only push is exactly the push that moves one —
    // the push hook skips test-bearing steps on an empty impact verdict, so a
    // declared-delta mismatch would otherwise reach `main` unverified (issue
    // #799). Its own sibling suite covers the grammar, both refusal paths and
    // the per-commit sweep. `pushBase` is what feeds that sweep (issue #818):
    // every commit of the range it hands over must carry the state the carrier
    // accounts for, so a dip an opposing rise cancels is refused where it
    // happened instead of vanishing between two endpoints.
    // treeState (issue #940): the sweep reads every commit's tree, but the check runs against the checkout — an empty impact verdict cannot stand it down.
    treeState: true,
    tests: false,
    // Range-bound like push-identity: the undeclared-change rule covers the
    // interval the push publishes, so the hook hands it the same base the
    // impact gate read.
    pushBase: true,
    mirrors: "no former remote job — the corpus pin is verified by the pre-push offline subset and CI (issue #799)",
  },
  {
    id: "unit-lineage",
    title: "The branch's unit lineage is current when the ceremony piece is due (offline)",
    cwd: ".",
    runner: { command: "unit-lineage", args: ["--branch", "--stage", "plan"] },
    // Not a `tests:` step on purpose: a prose-only push is exactly the push that
    // moves a ledger row or a triage block, and the hook skips test-bearing steps
    // on an empty impact verdict — so the defect would reach the merge gate as an
    // audit blocker (issue #842 AC4). The step judges the branch's unit at the
    // `plan` stage: the due piece at push is "the ledger exists and the triage
    // block re-derives", not "the unit is done" — the close stage belongs to the
    // merge gate, and refusing every WIP push is not a gate, it is a wall.
    // treeState (issue #940): the ledger it re-derives is the checkout's, not the range's — an empty impact verdict cannot stand it down.
    treeState: true,
    tests: false,
    mirrors: "no former remote job — the plan-close obligations verdict had no push-time caller (issue #842)",
  },
  {
    id: "test-economy-diet",
    title: "The coverage diet: every host surface at or above the 80% line floor (full gate)",
    // Issue #1040 A5/D8: the coverage clamp runs on the tree the full gate
    // judges — measure every host surface with `bun test --coverage
    // --coverage-reporter=lcov`, merge the runs and hand them to `runner
    // test-budget --check`, which fails closed on an under-floor surface with
    // no grounded exemption. fullGateOnly: the full-tree measurement (~287s
    // here) cannot ride the 480s pre-push budget, so the offline push subset
    // (`--skip-network`) skips it (owner decision, 2026-12-27). treeState:
    // its input is the checkout, never the range, so an empty impact verdict
    // cannot stand it down.
    treeState: true,
    fullGateOnly: true,
    tests: false,
    run: runEconomyDiet,
    mirrors: "no former remote job — the coverage floor is a product law the full gate enforces (issue #1040)",
  },
  {
    id: "skill-context-budgets",
    title: "Skill context budgets (offline)",
    cwd: ".",
    runner: { command: "skill-context", args: [] },
    // Not a `tests:` step on purpose: the budget sweep is prose-shaped, and a
    // prose-only push is exactly the push that outgrows a skill's ceiling. It
    // had no caller at all before unit 553 — a red budget could merge green.
    tests: false,
    mirrors: "no former remote job — the budget sweep had no caller (issue #553)",
  },
  {
    id: "journal-carrier-check",
    title: "Journal fragment carrier is conforming (offline)",
    cwd: ".",
    argv: [NODE, "packages/agentic-workflow/bin/agentic-workflow.ts", "journal", "aggregate", "--check"],
    // Not a `tests:` step on purpose: the pre-push hook skips test-bearing steps
    // on an empty test-impact verdict, and a prose-only push is exactly the push
    // that can carry a malformed fragment into `main` (issue #452 S3).
    // treeState (issue #940): the carrier it lints is the checkout's, not the range's — an empty impact verdict cannot stand it down.
    treeState: true,
    tests: false,
    mirrors: "no former remote job — the carrier lint rides the pre-push offline subset and CI",
  },
  {
    id: "log-immutability",
    title: "Log immutability: the journal is aggregator-only over the push range (offline)",
    cwd: ".",
    argv: [BUN, "scripts/log-immutability.ts"],
    // Not a `tests:` step on purpose, same reason as journal-carrier-check: a
    // prose-only push is exactly the push that can hand-append to docs/LOGS.md
    // or delete a pending fragment (issue #468). The script resolves its own
    // base (upstream, then origin/main, then HEAD) and writes nothing.
    tests: false,
    mirrors: "no former remote job — the journal write-path gate rides the pre-push offline subset and CI (issue #468)",
  },
  {
    id: "push-identity",
    title: "Push-range authorship: every author and committer is the approved identity (offline)",
    cwd: ".",
    argv: [BUN, "scripts/push-identity-check.ts"],
    // Only meaningful with a range: the hook passes `--push-base`, and a full
    // local run (no range) drops the step instead of failing on an absent base.
    pushBase: true,
    // Not `tests:` on purpose: a docs-only push is exactly the push that can
    // carry a fixture identity into published history (issue #514 S4).
    tests: false,
    mirrors: "no former remote job — the push-range identity check is local-first by definition (issue #514)",
  },
  {
    id: "identity-resolved",
    title: "Resolved commit identity matches the approved profile (offline)",
    cwd: ".",
    argv: [BUN, "scripts/identity-resolved.ts"],
    // Not `tests:` on purpose: a prose-only push is exactly the push whose commits
    // can carry a misconfigured identity, and the suite is where that is cheapest
    // to catch. A project with no approved profile reports `skipped` and passes.
    tests: false,
    mirrors: "no former remote job — the suite-borne identity gate is local-first by definition (issue #763 S4)",
  },
  {
    id: "secret-scan",
    title: "Push-range secret scan: no credential-shaped value in the added lines (offline)",
    cwd: ".",
    // Issue #552: the scan ships to target projects, so this repository's step
    // calls the template's one implementation instead of keeping a copy. The
    // range semantics, the id, the markers and the CI wiring are #487's and stay
    // as shipped; the allowlist is handed over as configuration because this
    // repository's file keeps the path it shipped with, while a project's
    // default lives under `.agentic-workflow/hooks/`.
    argv: [BUN, "template/.agentic-workflow/hooks/secret-scan.ts", "--allowlist", "scripts/secret-scan-allowlist.json"],
    // Not a `tests:` step on purpose: a prose-only push is exactly the leak path
    // — a token pasted into a fixture, a documentation example or a journal
    // fragment — so an empty impact verdict must never skip the scan, and the
    // script resolves its own range instead of declaring `pushBase` (a range-bound
    // step is dropped when the hook can prove no base; issue #487 S2/S8).
    tests: false,
    mirrors: "no former remote job — the credential class never had a remote check (issue #487)",
  },
  {
    id: "temp-hygiene",
    title: "Temp-dir hygiene floor (offline)",
    cwd: ".",
    argv: [BUN, "scripts/temp-hygiene.ts"],
    tests: false,
    mirrors: "no former remote job — the leak class never had a remote check (issue #476)",
  },
  {
    id: "tmp-gc",
    title: "Temp GC sweep (TMPDIR, /tmp, /var/tmp — offline)",
    cwd: ".",
    argv: [BUN, "scripts/tmp-gc.ts"],
    tests: false,
    mirrors: "no former remote job — the sweep is local-only by definition (issue #476)",
  },
  {
    id: "worktree-guard",
    title: "Worktree audit for the pushed scope (offline)",
    cwd: ".",
    argv: [BUN, "scripts/worktree-guard.ts"],
    // Issue #913: the audit used to judge the whole box, so another session's
    // merged-and-clean worktree failed an innocent unit's push. The step is
    // scoped to what this push owns — the pushed refs and the checkout it runs
    // in — and a foreign signature is a report line, never a bounce. The
    // whole-repository sweep stays the manual `--prune` run.
    worktreeScope: true,
    tests: false,
    mirrors: "no former remote job — CI never carries worktrees (issue #476)",
  },
  {
    id: "rigidity-review",
    title: "Guard rigidity audit: no hardcoded forge, temp root or mainline ref (offline)",
    cwd: ".",
    argv: [BUN, "scripts/rigidity-review.ts"],
    tests: false,
    mirrors: "no former remote job — the audit reads the guards this repository ships (issue #546)",
  },
  {
    id: "dimension-regression",
    title: "Review-dimension evolution regression over the push range (offline)",
    cwd: ".",
    runner: { command: "dimension-regression", args: [] },
    // A range-bound step: the hook passes `--push-base`, and a full local run
    // without a range is `not-applicable` rather than a failure. Not `tests:` —
    // a prose-only push is exactly the push that can drop a review dimension.
    pushBase: true,
    tests: false,
    mirrors: "no former remote job — the evolution-regression gate is local-first by definition (issue #590)",
  },
  {
    id: "pi-compat-guard",
    title: "Type-check src against the declared peer floor and latest",
    run: piCompatGuard,
    network: true,
    mirrors: "pi-compat-guard job",
  },
  {
    id: "dependency-pin-gate",
    title: "Dependency-pin gate (registry — degraded when unreachable)",
    cwd: ".",
    argv: [BUN, "scripts/version-parity-gate.ts", "--pins"],
    network: true,
    mirrors: "dependency-pin-gate job",
  },
  {
    id: "machine-ledger-commit",
    title: "Commit the pending machine-owned ledger rows before any step (offline)",
    // Issue #727 S1c: a push already runs this gate, so the gate is where the
    // class's pending rows get their commit — before any step is dispatched,
    // never inside the pool, which would race every suite reading the same
    // bytes (a `--only` selection runs it alone, and `--dry-run` plans it like
    // any other step). Not `tests:` on purpose: a prose-only push is exactly
    // the push that leaves the ledger dirty.
    run: machineLedgerPrelude,
    prelude: true,
    tests: false,
    mirrors: "no former remote job — the teardown and the push are the class's only points (issue #727)",
  },
  {
    id: "dependency-advisories",
    title: "Dependency advisories (OSV — report-only, never fails the gate)",
    cwd: ".",
    runner: { command: "dependency-advisory-pass", args: [] },
    network: true,
    mirrors: "dependency-pin-gate job",
  },
  {
    id: "site-doctor",
    title: "Site doctor: links resolve, doc map complete, derived inputs fresh, prose contained (offline)",
    cwd: ".",
    argv: [BUN, "scripts/site-doctor.mjs"],
    // Not a `tests:` step on purpose: the site checks read the built dist/
    // and the doc map, and a prose-only push is exactly the push that stales a
    // guide page, breaks a link or lands a narrative install outside the site
    // (unit 802, S7/S14). The step's own sibling suite pins the refusals.
    tests: false,
    mirrors: "no former remote job — the site gate is local-first by definition (unit 802)",
  },
];

/**
 * Compose one `runner:` step through the crate's own resolver: the
 * `AGENTIC_WORKFLOW_RUNNER` override first, then the checkout's own bin (which
 * makes the step offline and judges the working copy), then the closed launcher
 * set at the crate's pin. The script token is rendered root-relative when it
 * lives inside the checkout, so `--dry-run`, the hook body and the receipt name
 * the same stable path a reader can follow.
 *
 * @param {object} step a `runner: { command, args }` step
 * @param {{root?: string, env?: object, installed?: {program: string, script: string}|null, probe?: object|null}} [options]
 * @returns {object} the step with `argv` and `resolved: { source, attempts }`
 * @throws {Error} the resolver's refusal (`no runner resolved: …`)
 */
export function composeRunnerStep(step: GateStep, { root = SCRIPT_ROOT, env = process.env, installed, probe = null }: { root?: string; env?: RunnerEnv; installed?: InstalledRunner | null; probe?: RunnerProbe | null } = {}): GateStep & { resolved: { source: string; attempts: { id: string; ok: boolean; reason: string }[] } } {
  const entry = path.join(root, CRATE_ENTRY);
  const answer = resolveRunner({
    args: [step.runner!.command, ...(step.runner!.args ?? [])],
    env,
    installed: installed === undefined ? { program: NODE, script: entry } : installed,
    ...(probe === null ? {} : { probe }),
  });
  const argv = [...answer.argv];
  if (argv.length > 1 && path.isAbsolute(argv[1]) && (argv[1] === entry || argv[1].startsWith(root + path.sep))) {
    argv[1] = path.relative(root, argv[1]).split(path.sep).join("/");
  }
  return { ...step, argv, resolved: { source: answer.source, attempts: answer.attempts } };
}

/**
 * Compose every `runner:` step of a selection, leaving the others untouched.
 * Throws on the first step the resolver cannot compose — the caller decides
 * whether that is a refusal or a report.
 */
export function composeRunnerSteps(steps: GateStep[], options: Parameters<typeof composeRunnerStep>[1] = {}): GateStep[] {
  return steps.map((step) => (step.runner === undefined ? step : composeRunnerStep(step, options)));
}

/**
 * The report-shaped half: never throws, names every step it could not compose
 * with the resolver's own reason, so `--dry-run` can plan the gate on a checkout
 * that cannot run it yet and a real run can refuse before the first step.
 */
export function prepareRunnerSteps(steps: GateStep[], options: Parameters<typeof composeRunnerStep>[1] = {}): PreparedRunnerSteps {
  const composed: GateStep[] = [];
  const unresolved: { id: string; program: string; reason: string }[] = [];
  for (const step of steps) {
    if (step.runner === undefined) {
      composed.push(step);
      continue;
    }
    try {
      composed.push(composeRunnerStep(step, options));
    } catch (error) {
      composed.push(step);
      unresolved.push({ id: step.id, program: step.runner!.command, reason: error instanceof Error ? error.message : String(error) });
    }
  }
  return { steps: composed, unresolved };
}

/**
 * The prerequisite ids per step id. The gate runs its steps in a bounded worker
 * pool, so steps that would race on the same bytes are held apart by the graph
 * instead of by table order. Three steps emit `packages/agentic-workflow-schema/dist`
 * — `schema-build`, `typecheck` and `crate-suite-bun` (its package script re-runs
 * that tsc) — and several resolve it at import time: `root-suite` through the
 * spawned crate CLI, the crate suite's own tests and `pi-compat-guard`'s linked
 * types (issue #429). The chain is therefore writer → reader → writer:
 * `root-suite` first, so the common red keeps its slot, then `crate-suite-bun`,
 * and the pi reader last (owner amendment S9 — before the node leg was retired,
 * only the schema node leg waited for `root-suite`, so the crate `tsc` runs
 * overlapped the reader and each other, and a reader between two emissions
 * imports a half-written module: observed, intermittent). Every id must name a
 * declared step, the map is closed over STEPS, and the graph is acyclic — all
 * pinned by `tests/local-gate.test.ts`.
 */
export const DEPS: Record<string, string[]> = {
  "workspace-install": [],
  "schema-build": ["workspace-install"],
  // The crate's emitted declarations are the published `types` (issue #1045 D4):
  // the pi packages' typecheck reads them through the mapped subpaths, so the
  // build runs before the typecheck and before the crate suite that pins them.
  "crate-build": ["workspace-install", "schema-build"],
  "typecheck": ["workspace-install", "schema-build", "crate-build"],
  "crate-suite-bun": ["workspace-install", "schema-build", "crate-build", "root-suite"],
  "root-suite": ["workspace-install", "schema-build"],
  "version-parity-content": [],
  // The projection check imports the crate's docs-generate module, whose
  // workspace import resolves the schema package and its dist — same edges as
  // journal-carrier-check. Observed red in CI (run 44892151680):
  // ERR_MODULE_NOT_FOUND for the schema package, because the step started
  // before workspace-install linked the workspace on a clean checkout.
  "docs-generated-projection": ["workspace-install", "schema-build"],
  // The corpus-delta check imports the findings-corpus module from the crate
  // and measures historical trees through it — same edges as the readers above
  // (issue #799).
  "corpus-delta-check": ["workspace-install", "schema-build"],
  // unit-lineage spawns the crate's router, whose workspace import resolves the
  // schema's dist — the same edge as journal-carrier-check, for the same reason
  // (issue #842).
  "unit-lineage": ["workspace-install", "schema-build"],  // The budget sweep reads the crate's own module, whose workspace import
  // resolves the schema dist — same edge as journal-carrier-check.
  "skill-context-budgets": ["workspace-install", "schema-build"],
  // test-economy-diet spawns the crate runner and the host packages' suites,
  // whose workspace imports resolve the schema dist — same edge as
  // journal-carrier-check (issue #1040).
  "test-economy-diet": ["workspace-install", "schema-build"],
  // journal-carrier-check spawns the crate CLI, whose workspace import resolves
  // the schema's dist — without the edge it raced schema-build's tsc and read
  // a stale or half-written dist ('does not provide an export named ...').
  "journal-carrier-check": ["workspace-install", "schema-build"],
  // log-immutability reads the carrier's one block predicate; that module now
  // imports the schema package's published marker vocabulary, so the step holds
  // the same edges as journal-carrier-check (issue #676).
  "log-immutability": ["workspace-install", "schema-build"],
  "push-identity": [],
  // identity-resolved imports the crate's git-identity module, whose workspace
  // import resolves the schema package's dist — same edges as journal-carrier-check
  // (issue #763 S4).
  "identity-resolved": ["workspace-install", "schema-build"],
  "secret-scan": [],
  "temp-hygiene": [],
  "tmp-gc": [],
  "worktree-guard": [],
  "rigidity-review": [],
  "dimension-regression": [],
  "pi-compat-guard": ["schema-build", "crate-suite-bun"],
  "dependency-pin-gate": [],
  // The advisory pass spawns the crate bin, whose import chain reaches the
  // schema package and its dist — same edges as journal-carrier-check.
  // Observed red in CI (run 44894795525): ERR_MODULE_NOT_FOUND for the schema
  // dist because the step started before the install linked the workspace and
  // schema-build emitted dist/.
  "dependency-advisories": ["workspace-install", "schema-build"],
  // The prelude reads the ledger's own module (node builtins only) and the
  // checkout, so it waits for nothing — it runs before the pool by its own
  // declaration, never by a graph edge.
  "machine-ledger-commit": [],
  // The site doctor reads the site's built dist/ and its content config; it
  // spawns git for the tracked-file check, which the workspace install does
  // not provide, so it waits for nothing (unit 802).
  "site-doctor": [],
};

/** The default worker count: one per CPU, capped at DEFAULT_JOBS_CAP (6) under
 * the existing timeout/memory watchdogs (issue #1008 R5/D3). */
export function defaultJobs(): number {
  return Math.min(DEFAULT_JOBS_CAP, Math.max(1, os.availableParallelism?.() ?? os.cpus().length));
}

/** The load-aware worker count behind `--jobs auto` (owner amendment S9): an
 * idle machine keeps the default, half the cores busy halves the pool, a
 * saturated box runs one worker — never below one, never above the cap.
 * Pure in its inputs so the policy is tested against a fixture load instead
 * of the machine's own. */
export function autoJobs(
  load: number = os.loadavg()[0],
  cpus: number = Math.max(1, os.availableParallelism?.() ?? os.cpus().length),
  cap: number = defaultJobs(),
): number {
  if (load >= cpus) return 1;
  if (load >= cpus / 2) return Math.min(2, cap);
  return Math.max(1, Math.min(cap, cpus));
}

/** The per-step output tail the machine result keeps: enough for a bounded
 *  failing fragment, never the whole log (`runner gate-receipt` owns the
 *  full log and the receipt). */
export const OUTPUT_TAIL_BYTES = 16 * 1024;

/** The machine result document's schema token (consumed by `runner gate-receipt`). */
export const GATE_RESULT_SCHEMA = "local-gate-result@1";

/**
 * The push-gate wall (issue #840 S7): the offline pre-push subset must finish
 * inside this many seconds on the reference box. A declaration, like the
 * pre-push budget above, never a kill switch — a step is still never cut short
 * to fit it; the completion path prints the wall line and the slowest suites so
 * a run that approaches or crosses the wall is visible instead of inferred.
 */
export const WALL_BUDGET_SECONDS = 180;

/** The gate's step heartbeat period (issue #1125, D-OQ1 option B): while a step
 *  is running, one stderr line every this many seconds proves the gate is alive
 *  even when the step itself prints nothing. */
export const GATE_HEARTBEAT_SECONDS = 30;

/** How many slowest suites the wall report names (`SQ`: the bounded tail). */
export const WALL_REPORT_TOP = 10;

/**
 * The measured per-suite cost lines a suite runner prints: one `PASS <file>
 * (N.Ns)` line per suite. The wall report reads exactly the gate's own cost
 * lines — never a side timing channel.
 */
export function parseSuiteCosts(text: unknown): Map<string, number> {
  const costs = new Map<string, number>();
  for (const line of String(text).split("\n")) {
    const match = /^(?:PASS|FAIL)\s+(\S+\.test\.(?:mjs|ts))\s+\((\d+(?:\.\d+)?)s\)/.exec(line.trim());
    if (!match) continue;
    const previous = costs.get(match[1]) ?? 0;
    costs.set(match[1], Math.max(previous, Number(match[2])));
  }
  return costs;
}

/**
 * The wall report the gate's completion path writes to stderr: the declared
 * wall as its budget line and the slowest suites with their measured costs.
 * Pure in its inputs — the suite tests it against a fixture cost map.
 */
export function wallReport({ costs, seconds, wallSeconds = WALL_BUDGET_SECONDS, top = WALL_REPORT_TOP }: { costs?: Map<string, number> | null; seconds: number; wallSeconds?: number; top?: number } = { seconds: 0 }): WallReport {
  const rows = [...(costs ?? new Map<string, number>()).entries()]
    .map(([suite, cost]) => ({ suite, cost }))
    .sort((left, right) => right.cost - left.cost || left.suite.localeCompare(right.suite))
    .slice(0, top);
  const lines = [`wall: budget ${wallSeconds}s — this run took ${seconds}s`];
  if (rows.length === 0) {
    lines.push("wall: no per-suite cost lines were measured in this run");
  } else {
    lines.push(`wall: slowest suites (top ${rows.length} of ${(costs ?? new Map<string, number>()).size} measured)`);
    for (const row of rows) lines.push(`  ${row.cost.toFixed(1)}s  ${row.suite}`);
  }
  return { lines, rows, over: typeof seconds === "number" && seconds > wallSeconds };
}

/**
 * The machine result of one gate run — the handshake `runner gate-receipt`
 * turns into a `gate-receipt@1` envelope. It carries facts only: the step table's
 * ids, each step's terminal status, its exit code and duration, and a bounded
 * output tail per stream. Steps whose prerequisites failed under `--no-bail`, or
 * that were never dispatched under fail-fast, are `not-run` — never `passed`.
 */
export function gateResultDocument({ steps, statuses, exits = new Map(), durations = new Map(), outputs = new Map(), bail = true, jobs = 1, durationMs = 0, status = 0 }: { steps: GateStep[]; statuses: Map<string, string>; exits?: Map<string, number>; durations?: Map<string, number>; outputs?: Map<string, StepOutput>; bail?: boolean; jobs?: number; durationMs?: number; status?: number }): GateResultDocument {
  return {
    schema: GATE_RESULT_SCHEMA,
    status,
    bail,
    jobs,
    duration_ms: Math.max(0, Math.round(durationMs)),
    steps: steps.map((step) => {
      const output = outputs.get(step.id);
      return {
        id: step.id,
        title: step.title,
        status: statuses.get(step.id) ?? "not-run",
        exit_code: exits.has(step.id) ? (exits.get(step.id) as number) : null,
        duration_ms: Math.max(0, Math.round(durations.get(step.id) ?? 0)),
        stdout_tail: output ? String(output.stdout ?? "").slice(-OUTPUT_TAIL_BYTES) : "",
        stderr_tail: output ? String(output.stderr ?? "").slice(-OUTPUT_TAIL_BYTES) : "",
      };
    }),
  };
}

/**
 * The dependency-aware worker pool: `jobs` workers pull the next step whose
 * prerequisites have all passed, so independent steps overlap while a step's
 * dependents wait. A prerequisite that is not in the selection (filtered out by
 * `--only` or `--skip-network`) counts as satisfied — a filtered step can never
 * be a deadlock.
 *
 * `bail` (the default) stops dispatching after the first red — in-flight steps
 * finish, nothing new starts, dependents of the red are never run. Without it,
 * every runnable step is attempted and a failed step's transitive dependents
 * are skipped and reported, never run against a broken prerequisite.
 *
 * `runStep` is `async (step) => exit`. Note for in-tree callers: the one `run:`
 * step (`pi-compat-guard`) shells out synchronously and blocks the event loop
 * for its duration — workers stall behind it, which is why it stays a network
 * step the push hook skips.
 */
export async function scheduleSteps(
  runnable: GateStep[],
  runStep: (step: GateStep) => Promise<number>,
  { jobs = defaultJobs(), bail = true, deps = DEPS }: { jobs?: number; bail?: boolean; deps?: Record<string, string[]> } = {},
): Promise<ScheduleResult> {
  const byId = new Map(runnable.map((step) => [step.id, step]));
  const statuses = new Map<string, string>(); // id -> "passed" | "failed" | "skipped"
  const running = new Set<string>();
  const failures: GateStep[] = [];
  const skipped: GateStep[] = [];
  let stop = false;
  let firstExit: number | null = null;
  let waiters: (() => void)[] = [];
  const notify = (): void => {
    const pending = waiters;
    waiters = [];
    for (const resolve of pending) resolve();
  };
  const wait = (): Promise<void> => new Promise((resolve) => {
    waiters.push(resolve);
  });

  const prerequisites = (step: GateStep): string[] => (deps[step.id] ?? []).filter((id) => byId.has(id));
  const pickReady = (): GateStep | undefined =>
    runnable.find(
      (step) =>
        !statuses.has(step.id) &&
        !running.has(step.id) &&
        prerequisites(step).every((id) => statuses.get(id) === "passed"),
    );

  const skipDependents = (failedId: string): void => {
    let changed = true;
    while (changed) {
      changed = false;
      for (const step of runnable) {
        if (statuses.has(step.id)) continue;
        const blocked = prerequisites(step).some((id) => {
          const status = statuses.get(id);
          return status === "failed" || status === "skipped";
        });
        if (blocked) {
          statuses.set(step.id, "skipped");
          skipped.push(step);
          changed = true;
        }
      }
    }
  };

  const worker = async (): Promise<void> => {
    for (;;) {
      if (stop) return;
      const step = pickReady();
      if (!step) {
        if (running.size === 0) return;
        await wait();
        continue;
      }
      // The worker owns its step: it awaits the run, so the number of
      // in-flight steps never exceeds the worker count and the pool cannot
      // resolve while a dispatched step is still in flight.
      running.add(step.id);
      let exit: number;
      try {
        exit = await runStep(step);
      } catch {
        exit = 1;
      }
      running.delete(step.id);
      if (exit === 0) {
        statuses.set(step.id, "passed");
      } else {
        statuses.set(step.id, "failed");
        failures.push(step);
        if (firstExit === null) firstExit = 1;
        if (bail) stop = true;
        else skipDependents(step.id);
      }
      notify();
    }
  };

  await Promise.all(Array.from({ length: Math.max(1, jobs) }, worker));
  return { failures, skipped, statuses, status: failures.length > 0 ? 1 : 0 };
}

/**
 * One step as a promise: command steps spawn asynchronously and capture their
 * output, so parallel steps never interleave bytes mid-line — each step's
 * output prints atomically after its completion line. `run:` steps execute in
 * process and stream directly (they manage their own output).
 */
/**
 * The machine-owned ledger's commit, as the gate's prelude (issue #727 S1c).
 *
 * A push already runs this gate, so the ledger's pending rows are committed here
 * — by the class's own module, path-scoped and lock-serialised — before any step
 * is dispatched. A held lock is a no-op receipt rather than a blocked push (the
 * class is append-only; the next cycle carries the row), while a failed commit
 * fails the gate: a commit git refused is a real defect, not a timing artifact.
 */
async function machineLedgerPrelude({ root }: { root: string }): Promise<number> {
  const module = await import(new URL("../packages/agentic-workflow/src/machine-ledger/index.ts", import.meta.url).href);
  const outcome = module.commitMachineLedgers({ root, zone: "auto" });
  const where = outcome.paths.length === 0 ? "nothing pending" : outcome.paths.join(", ");
  process.stdout.write(`machine-ledger-commit: ${outcome.status}${outcome.sha === null ? "" : ` ${outcome.sha}`} (${where})\n`);
  return outcome.status === "failed" ? 1 : 0;
}

/**
 * The argv a step is spawned with: the table's own tokens, then the flags the
 * gate decides at run time.
 *
 * A range-bound step reads the same base the impact gate read, so the push hook
 * verifies exactly the commits it is about to publish — and the same remote,
 * because the scope a project declares is a fact about *which* remote receives
 * the push (issue #546). A step carrying `bailFlag` inherits the gate's
 * fail-fast decision (see the root-suite row).
 */
export function stepArgv(step: GateStep, { root, pushBase = null, remote = null, bail = true, pushRefs = [] }: StepSelectionOptions & { root: string } = { root: "" }): string[] {
  const argv = (step.argv ?? []).slice(1);
  if (step.pushBase === true && pushBase) argv.push("--root", root, "--base", pushBase);
  if (step.pushBase === true && remote) argv.push("--remote", remote);
  // Issue #913: a step that owns an audited scope receives the refs this push
  // publishes, plus the checkout the gate runs in — a full local run has no
  // refs, and still judges the tree it measures instead of another session's
  // housekeeping.
  if (step.worktreeScope === true) {
    for (const ref of pushRefs) argv.push("--scope", ref);
    argv.push("--scope", root);
  }
  if (step.bailFlag === true && bail) argv.push("--bail");
  return argv;
}

async function runCommandAsync(step: GateStep, program: string, argv: string[], cwd: string, onSpawnOutput: OnSpawnOutput): Promise<number> {
  return await new Promise((resolve) => {
    const child = spawn(program, argv, {
      cwd,
      stdio: ["ignore", "pipe", "pipe"],
      env: stepEnv(),
    });
    const out: Buffer[] = [];
    const err: Buffer[] = [];
    child.stdout?.on("data", (chunk: Buffer) => out.push(chunk));
    child.stderr?.on("data", (chunk: Buffer) => err.push(chunk));
    child.on("error", (error) => {
      onSpawnOutput(step, Buffer.from(`local-gate: could not run ${program}: ${error.message}\n`), Buffer.alloc(0));
      resolve(1);
    });
    child.on("close", (code) => {
      onSpawnOutput(step, Buffer.concat(out), Buffer.concat(err));
      resolve(code ?? 1);
    });
  });
}

/** Resolve one auxiliary (pre/post) command against the gated root. */
function auxArgv(entry: { cwd?: string; argv: string[] }, root: string): { program: string; argv: string[]; cwd: string } {
  const [first, ...rest] = entry.argv;
  const rootRelative = /^(?:packages|scripts)\//.test(first) && !path.isAbsolute(first);
  return { program: rootRelative ? path.resolve(root, first) : first, argv: rest, cwd: path.join(root, entry.cwd ?? ".") };
}

async function runStepAsync(step: GateStep, root: string, onSpawnOutput: OnSpawnOutput, options: StepSelectionOptions = {}): Promise<number> {
  if (step.run) return step.run({ root, pushBase: options.pushBase ?? null });
  for (const entry of step.pre ?? []) {
    const { program, argv, cwd } = auxArgv(entry, root);
    const exit = await runCommandAsync(step, program, argv, cwd, onSpawnOutput);
    if (exit !== 0) return exit;
  }
  const argv = stepArgv(step, { ...options, root });
  const exit = await runCommandAsync(step, (step.argv as string[])[0], argv, path.join(root, step.cwd ?? "."), onSpawnOutput);
  if (exit !== 0) return exit;
  for (const entry of step.post ?? []) {
    const { program, argv: postArgv, cwd } = auxArgv(entry, root);
    const postExit = await runCommandAsync(step, program, postArgv, cwd, onSpawnOutput);
    if (postExit !== 0) return postExit;
  }
  return 0;
}

const suiteStepArgv = (runtime: string, pkg: string, timeout: number, suites: string[]): string[] => [
  runtime === "bun" ? BUN : NODE,
  "scripts/run-root-suite.ts",
  "--dir", `${pkg}/test`,
  "--cwd", pkg,
  "--test-timeout", String(timeout),
  ...suites.filter((suite) => isTestFile(suite)),
];

const SYNTHETIC_SUITE_STEPS: { id: string; pkg: string; pre?: { cwd?: string; argv: string[] }[]; post?: { cwd?: string; argv: string[] }[]; deps: string[]; timeout: number }[] = [
  { id: "schema-suite-bun", pkg: "packages/agentic-workflow-schema", pre: [{ cwd: "packages/agentic-workflow-schema", argv: [BUN, "check", "-p", "tsconfig.test.json"] }], deps: ["workspace-install", "schema-build"], timeout: 10 },
  { id: "pi-core-suite-bun", pkg: "packages/pi-core", pre: [{ cwd: "packages/pi-core", argv: [BUN, "run", "build"] }], deps: ["workspace-install", "schema-build", "crate-build"], timeout: 10 },
  { id: "pi-suite-bun", pkg: "packages/pi-agentic-workflow", pre: [{ cwd: "packages/pi-agentic-workflow", argv: [BUN, "run", "bundle:skills"] }, { cwd: "packages/pi-agentic-workflow", argv: [BUN, "run", "build"] }], deps: ["workspace-install", "schema-build", "crate-build"], timeout: 10 },
  { id: "pi-nan-suite-bun", pkg: "packages/pi-nan-agentic-workflow", pre: [{ cwd: "packages/pi-nan-agentic-workflow", argv: [BUN, "run", "build"] }], post: [{ cwd: "packages/pi-nan-agentic-workflow", argv: [BUN, "scripts/derive-model-facts.ts", "--check"] }], deps: ["workspace-install", "schema-build", "crate-build"], timeout: 60 },
  { id: "pi-qdiv0-suite-bun", pkg: "packages/pi-qdiv0-agentic-workflow", pre: [{ cwd: "packages/pi-qdiv0-agentic-workflow", argv: [BUN, "run", "build"] }], post: [{ cwd: "packages/pi-qdiv0-agentic-workflow", argv: [BUN, "scripts/derive-model-facts.ts", "--check"] }], deps: ["workspace-install", "schema-build", "crate-build"], timeout: 60 },
];

/**
 * Narrow the gate's test steps to the suites a targeted verdict selected
 * (issue #1008 R4). Steps with no selected suite are skipped and named.
 */
function applySuiteSelection(steps: GateStep[], suites: string[], { root }: { root: string }): { steps: GateStep[]; skipped: GateStep[]; extraDeps: Record<string, string[]> } {
  const out: GateStep[] = [];
  const skipped: GateStep[] = [];
  const extraDeps: Record<string, string[]> = {};
  // A targeted verdict may name a non-suite path (a fixture that mentioned the
  // changed file); no runner can execute it as a test, so it never reaches argv.
  const selected = suites.filter((suite) => isTestFile(suite));
  const suitesUnder = (prefix: string): string[] => selected.filter((suite) => suite.startsWith(prefix));
  const crateSuites = suitesUnder("packages/agentic-workflow/test/");
  const schemaSuites = suitesUnder("packages/agentic-workflow-schema/test/");
  const piSuites = suitesUnder("packages/pi-agentic-workflow/test/");
  const nanSuites = suitesUnder("packages/pi-nan-agentic-workflow/test/");
  const qdiv0Suites = suitesUnder("packages/pi-qdiv0-agentic-workflow/test/");
  // Suites live in tests/ now (residency); keep the scripts/ form for a checkout mid-migration.
  const rootSuites = selected.filter((suite) => /^(?:tests|scripts)\/[^/]+\.test\.(?:mjs|ts)$/.test(suite));

  for (const step of steps) {
    if (!step.tests) { out.push(step); continue; }
    if (step.id === "schema-build" || step.id === "crate-build" || step.id === "typecheck") { out.push(step); continue; }
    if (step.id === "crate-suite-bun") {
      if (crateSuites.length === 0) { skipped.push(step); continue; }
      out.push({ ...step, argv: suiteStepArgv("bun", "packages/agentic-workflow", 30, crateSuites), cwd: ".", selectedSuites: true });
      continue;
    }
    if (step.id === "root-suite") {
      if (rootSuites.length === 0) { skipped.push(step); continue; }
      out.push({ ...step, argv: [(step.argv as string[])[0], "scripts/run-root-suite.ts", ...rootSuites], selectedSuites: true });
      continue;
    }
    out.push(step);
  }

  const selectedByPkg = new Map<string, string[]>([
    ["packages/agentic-workflow-schema", schemaSuites],
    ["packages/pi-agentic-workflow", piSuites],
    ["packages/pi-nan-agentic-workflow", nanSuites],
    ["packages/pi-qdiv0-agentic-workflow", qdiv0Suites],
  ]);
  for (const template of SYNTHETIC_SUITE_STEPS) {
    const mine = selectedByPkg.get(template.pkg) ?? [];
    if (mine.length === 0) continue;
    const { id, pkg, pre, post, deps, timeout } = template;
    out.push({
      id,
      title: `${pkg} suites (bun runtime — targeted selection)`,
      cwd: ".",
      pre,
      post,
      argv: suiteStepArgv("bun", pkg, timeout, mine),
      tests: true,
      selectedSuites: true,
      mirrors: `targeted selection — ${pkg} (issue #1008 R4)`,
    });
    extraDeps[id] = deps;
  }
  return { steps: out, skipped, extraDeps };
}

const USAGE = [
  "usage: bun scripts/local-gate.ts [--list] [--only <id,id>] [--skip-network]",
  "                                    [--push-base <rev>] [--push-ref <ref>]... [--no-bail]",
  "                                    [--jobs <n|auto>] [--dry-run] [--json <path>]",
  "                                    [--install-hook [--force]] [--repo <dir>]",
  "       (node fallback, same argv)",
].join("\n");

function usage(message: string): never {
  process.stderr.write(`local-gate: ${message}\n${USAGE}\n`);
  process.exit(2);
}

function parseArgs(argv: string[]): GateOptions {
  const options: GateOptions = {
    root: SCRIPT_ROOT,
    only: null,
    skipNetwork: false,
    pushBase: null,
    pushRefs: [],
    bail: true,
    jobs: null,
    dryRun: false,
    json: null,
    list: false,
    installHook: false,
    force: false,
    remote: null,
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--repo") {
      const value = argv[index + 1];
      if (!value) usage("--repo needs a directory");
      options.root = path.resolve(value);
      index += 1;
    } else if (arg === "--only") {
      const value = argv[index + 1];
      if (!value) usage("--only needs a comma-separated step list");
      options.only = value.split(",").map((id: string) => id.trim()).filter(Boolean);
      index += 1;
    } else if (arg === "--push-base") {
      const value = argv[index + 1];
      if (!value) usage("--push-base needs a revision");
      options.pushBase = value;
      index += 1;
    } else if (arg === "--push-ref") {
      const value = argv[index + 1];
      if (!value) usage("--push-ref needs a ref");
      options.pushRefs.push(value);
      index += 1;
    } else if (arg === "--remote") {
      const value = argv[index + 1];
      if (!value) usage("--remote needs a remote name");
      options.remote = value;
      index += 1;
    } else if (arg === "--skip-network") {
      options.skipNetwork = true;
    } else if (arg === "--no-bail") {
      options.bail = false;
    } else if (arg === "--jobs") {
      const value = argv[index + 1];
      if (value === "auto") {
        // The push hook's sizing policy (owner amendment S9): load-aware, so
        // a shared machine never gets claimed whole by one gate.
        options.jobs = autoJobs();
      } else if (value === undefined || !/^\d+$/.test(value) || Number(value) < 1) {
        usage(`--jobs needs a positive integer or \"auto\"${value === undefined ? "" : `, got ${JSON.stringify(value)}`}`);
      } else {
        options.jobs = Number(value);
      }
      index += 1;
    } else if (arg === "--json") {
      const value = argv[index + 1];
      if (!value) usage("--json needs a path");
      options.json = path.resolve(value);
      index += 1;
    } else if (arg === "--dry-run") {
      options.dryRun = true;
    } else if (arg === "--list") {
      options.list = true;
    } else if (arg === "--install-hook") {
      options.installHook = true;
    } else if (arg === "--force") {
      options.force = true;
    } else {
      usage(`unknown argument ${arg}`);
    }
  }
  return options;
}

/** The one check that is not a single command: the two pi legs of `bun check` on the staged copy. */
function piCompatGuard({ root }: { root: string }): number {
  const pkg = path.join(root, "packages/pi-agentic-workflow");
  const manifest: Record<string, any> = JSON.parse(fs.readFileSync(path.join(pkg, "package.json"), "utf8"));
  const spec = manifest.peerDependencies?.[PI_PEER];
  const floor = peerFloor(spec);
  if (!floor) {
    process.stderr.write(
      `local-gate: ${PI_PEER} peer spec ${JSON.stringify(spec)} carries no lower bound — the floor leg has nothing to test\n`,
    );
    return 1;
  }
  const dirs = workspacePackageDirs(root);
  for (const leg of [floor, "latest"]) {
    const { specs, missing } = piCompatInstalls(manifest, leg, dirs);
    if (missing.length > 0) {
      process.stderr.write(
        `local-gate: ${missing.join(", ")} declared as a dependency with no workspace sibling — \`src/\` would type-check against a project where it resolves to nothing\n`,
      );
      return 1;
    }
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "pi-compat-"));
    try {
      fs.cpSync(path.join(pkg, "src"), path.join(tmp, "src"), { recursive: true });
      for (const file of ["tsconfig.json", "package.json"]) {
        fs.copyFileSync(path.join(pkg, file), path.join(tmp, file));
      }
      process.stdout.write(`    pi leg ${leg}: installing…\n`);
      const install = spawnSync(
        "npm",
        ["install", "--ignore-scripts", "--no-save", "--no-package-lock", ...specs],
        { cwd: tmp, stdio: "inherit", env: stepEnv() },
      );
      if (install.status !== 0) return install.status ?? 1;
      const check = spawnSync(BUN, ["check"], { cwd: tmp, stdio: "inherit", env: stepEnv() });
      if (check.status !== 0) return check.status ?? 1;
      process.stdout.write(`    pi leg ${leg}: bun check clean\n`);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  }
  return 0;
}

/**
 * The `verdict:` line of the fixed `TEST IMPACT —` block the runner's
 * `test-impact` command prints. Anything else — no block, an empty value — is
 * not a verdict, and no verdict never means skip.
 */
export function parseImpactVerdict(stdout: unknown): string | null {
  const match = /^verdict:\s*(\S.*?)\s*$/m.exec(String(stdout ?? ""));
  return match ? match[1] : null;
}

/** The suite list of the fixed TEST IMPACT block (`suites (N):` then indented paths). */
export function parseImpactSuites(stdout: unknown): string[] {
  const lines = String(stdout ?? "").split("\n");
  const start = lines.findIndex((line) => /^suites \(\d+\):$/.test(line.trim()));
  if (start === -1) return [];
  const suites: string[] = [];
  for (let index = start + 1; index < lines.length; index += 1) {
    const line = lines[index];
    if (line.trim() === "") continue;
    if (!line.startsWith("  ")) break;
    suites.push(line.trim());
  }
  return suites;
}

/** The changed paths of one push range, or `{ paths: null, error }` when git refuses. */
function readChangedPaths(root: string, base: string): { paths: string[] | null; error: string | null } {
  const result = spawnSync("git", ["-C", root, "diff", "--name-only", "--no-color", base], { encoding: "utf8" });
  if (result.error || result.status !== 0) {
    const first = String(result.stderr ?? "").split("\n").find((line) => line.trim()) ?? `git diff ${base} failed`;
    return { paths: null, error: first };
  }
  return {
    paths: String(result.stdout ?? "").split("\n").map((line) => line.trim().replace(/\\/g, "/")).filter(Boolean),
    error: null,
  };
}

/**
 * The selective-gate plan (issue #1008 R4): reuse the #940 semantics and the two
 * declared maps — `test-impact` names the affected suites, `test-route-map.json`
 * names the minimal route for the changed executable paths. `empty` skips the
 * test steps; `targeted` runs the union of both sets; any refusal, unreadable
 * map, missing route or unknown suite answers `full` (fail closed).
 */
export function computeSelection({ root, base, impact, changedPaths, changedError = null, map, allSuites = [] }: { root: string; base: string; impact: ImpactAnswer | null; changedPaths: string[] | null; changedError?: string | null; map?: RouteMap | null; allSuites?: string[] }): SelectionResult {
  if (!impact || impact.verdict === "empty") {
    return { mode: "empty", suites: [], detail: impact?.detail ?? "test-impact: empty" };
  }
  if (impact.verdict !== "targeted") {
    return { mode: "full", suites: [], detail: impact?.detail ?? "test-impact did not answer targeted" };
  }
  if (!Array.isArray(changedPaths)) {
    return { mode: "full", suites: [], detail: `changed paths could not be read: ${changedError ?? "unknown error"}` };
  }
  const normalized = changedPaths.map((entry: string) => String(entry).replace(/\\/g, "/").replace(/^\.\//, ""));
  const executable = normalized.filter((entry: string) => classifyPath(entry) === "executable");
  const routeMap = map ?? loadRouteMap(path.join(root, "scripts", "test-route-map.json"));
  let routeSuites: string[] = [];
  if (executable.length > 0) {
    const plan = planRouteFor(executable, routeMap, { root, allSuites });
    if (plan.route === "full-suite") {
      return { mode: "full", suites: [], detail: `route map fell back to full-suite: ${plan.reason}` };
    }
    routeSuites = plan.suites ?? [];
  }
  const suites = [...new Set([...(impact.suites ?? []), ...routeSuites])].sort();
  if (suites.length === 0) {
    return { mode: "full", suites: [], detail: "test-impact targeted named no suite and the route map selected none" };
  }
  return {
    mode: "targeted",
    suites,
    detail: `test-impact targeted + test-route (${executable.length} executable path(s), ${suites.length} suite(s))`,
  };
}

/**
 * The impact half of `--push-base`: ask the gated checkout's runner for
 * `test-impact` against the base and read its verdict. An unresolvable runner, a
 * non-zero exit or an unreadable block all answer `null` — the caller then runs
 * the full gate, because a skip is only ever earned by a proven `empty`.
 */
function checkImpact(root: string, base: string): ImpactAnswer {
  let answer;
  try {
    answer = resolveRunner({ args: ["test-impact", "--base", base], installed: { program: NODE, script: path.join(root, CRATE_ENTRY) } });
  } catch (error) {
    return { verdict: null, detail: `no runner resolved: ${error instanceof Error ? error.message : String(error)}` };
  }
  const result = spawnSync(answer.program, answer.argv.slice(1), {
    cwd: root,
    encoding: "utf8",
    env: stepEnv(),
  });
  const verdict = result.status === 0 ? parseImpactVerdict(result.stdout) : null;
  const suites = result.status === 0 ? parseImpactSuites(result.stdout) : [];
  const firstLine = (result.stdout || result.stderr || "").split("\n").find((line) => line.trim()) ?? "";
  return {
    verdict,
    suites,
    detail: result.status === 0 ? firstLine : `runner test-impact (${answer.source}) exited ${result.status ?? "?"}: ${firstLine}`,
  };
}

/** The hook body: banner, escape hatch, then the offline subset of this gate. */
export function hookBody() {
  return `#!/usr/bin/env bash
# Local gate on push — ${HOOK_MARKER}.
# Owner: AGENTS.md → Verification → "Where the gate runs".
#
# Runs the offline subset: a registry that happens to be unreachable must not
# block a push over a fact no commit changed. Run the full gate before merging.
#
# The push range is also checked with the runner's test-impact command: when no
# executable path changed (prose and assets only), the test suites are skipped —
# anything unprovable runs the full gate. Unit 100. The skip never stands down
# a tree-state check (corpus deltas, unit lineage, the journal carrier, the
# generated projection): those read the checkout's current state — the bytes
# this push publishes — so a docs-only range that breaks one of them is refused
# here, not published (issue #940).
#
# Escape hatch (record why in the PR): AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1
#
# The hatch stands down the *environment-bound* checks (a registry that is
# unreachable, a tool the host cannot install). Attribution is not one of them:
# whose name a commit carries is decided by the commits themselves, so the
# push-range identity check runs before the hatch and its verdict decides the
# push (issue #763 S2).

set -u

root="\$(git rev-parse --show-toplevel)" || exit 1

# The remote being pushed to, so a project whose identity scope is
# \`push-upstream\` judges only the upstream push (issue #546). Pre-push passes it
# as the first argument; a name git does not know (a URL, an ad-hoc path) stays
# unnamed, and an unnamed remote keeps the check.
remote="\${1:-}"
remote_flag=""
if [ -n "\$remote" ] && git -C "\$root" remote get-url "\$remote" >/dev/null 2>&1; then
  remote_flag="--remote \$remote"
fi

# Concurrency for the push: the offline subset still spawns suites, and a push
# usually runs while other sessions work on the same machine — the per-test
# budget is wall-clock. The gate sizes the pool from the load average (auto);
# AGENTIC_WORKFLOW_GATE_JOBS overrides it per machine (owner amendment S9).
jobs_flag="--jobs \${AGENTIC_WORKFLOW_GATE_JOBS:-auto}"

# One base per push: the remote tip of the single ref being pushed. A push that
# publishes nothing — no ref line at all (an up-to-date branch, a dry run) or
# only deletions — has no range: git still runs this hook, and a fabricated
# merge-base put published history in the range and refused a push that sent
# nothing (issue #580). A new branch (zero remote sha) falls back to the
# merge-base with the remote default branch; several publishable refs, or
# anything unresolvable, leaves base empty and the range-bound steps stay
# dropped.
base=""
publishable=0
pushed_refs=""
while read -r local_ref local_sha _remote_ref remote_sha; do
  # A deletion (local sha all zeros) publishes no commit.
  case "\$local_sha" in *[!0]*) ;; *) continue ;; esac
  publishable=\$((publishable + 1))
  # Every publishable ref is kept for the worktree step's audited scope
  # (issue #913): it judges the worktrees this push owns, and a second ref makes
  # the base unproven without making the refs unknowable.
  pushed_refs="\$pushed_refs \$local_ref"
  if [ "\$publishable" -eq 1 ]; then
    case "\$remote_sha" in *[!0]*) base="\$remote_sha" ;; *) base="" ;; esac
  else
    base=""
  fi
done

refs_flag=""
for pushed_ref in \$pushed_refs; do
  refs_flag="\$refs_flag --push-ref \$pushed_ref"
done

if [ "\$publishable" = 0 ]; then
  printf 'local gate: nothing to publish — this push sends no ref update, so it has no range to judge\n' >&2
  exit 0
fi
if [ -z "\$base" ] && [ "\$publishable" = 1 ]; then
  mainline_remote="\${remote:-origin}"
  default_branch="\$(git symbolic-ref --short "refs/remotes/\$mainline_remote/HEAD" 2>/dev/null || echo "\$mainline_remote/main")"
  base="\$(git merge-base HEAD "\$default_branch" 2>/dev/null || true)"
fi

# Attribution runs before the hatch (issue #763 S2): whose name these commits
# carry is a property of the commits, not of this host's environment, so it is
# judged on every push that publishes something — even one that stands the rest
# of the gate down. With a proven base the range is judged; without one there is
# no range to judge and the step is skipped exactly as the gate would skip it.
identity_check() {
  if [ -z "\$base" ]; then
    printf 'push identity: no range to judge (no proven base for this push) — skipped\n' >&2
    return 0
  fi
  if command -v bun >/dev/null 2>&1; then
    bun "\$root/scripts/push-identity-check.ts" --root "\$root" --base "\$base" \$remote_flag
    return \$?
  fi
  if command -v node >/dev/null 2>&1; then
    node "\$root/scripts/push-identity-check.ts" --root "\$root" --base "\$base" \$remote_flag
    return \$?
  fi
  printf 'push identity: neither bun nor node is installed, so the identity cannot be verified and the push is refused\n' >&2
  return 1
}

if ! identity_check; then
  printf 'local gate: the push-range identity check refused this push — every author and committer of the unpublished commits must be the approved identity (issue #763).\n' >&2
  exit 1
fi

if [ "\${AGENTIC_WORKFLOW_SKIP_LOCAL_GATE:-}" = "1" ]; then
  echo "local gate: SKIPPED by AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1 (the push-range identity check already ran)" >&2
  exit 0
fi

if command -v bun >/dev/null 2>&1; then
  if [ -n "\$base" ]; then
    exec bun "\$root/scripts/local-gate.ts" --skip-network \$remote_flag \$jobs_flag \$refs_flag --push-base "\$base"
  fi
  exec bun "\$root/scripts/local-gate.ts" --skip-network \$remote_flag \$jobs_flag \$refs_flag
fi
if command -v node >/dev/null 2>&1; then
  if [ -n "\$base" ]; then
    exec node "\$root/scripts/local-gate.ts" --skip-network \$remote_flag \$jobs_flag \$refs_flag --push-base "\$base"
  fi
  exec node "\$root/scripts/local-gate.ts" --skip-network \$remote_flag \$jobs_flag \$refs_flag
fi

# Neither runtime is installed: the gate cannot run, so the push is refused with
# a message naming what is missing. Falling off the end here *passed* the push
# unverified (issue #546 S6) — the one outcome a fail-closed hook must not have.
printf 'local gate: neither bun nor node is installed, so the offline gate cannot run.\n' >&2
printf 'Install one of them, or push with AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1 and record why in the PR.\n' >&2
exit 1
`;
}

/**
 * Where git keeps this checkout's hooks, asked of git: in a worktree `.git` is a
 * file, and the hooks directory is the one the main checkout owns — guessing it
 * from the shape of `.git` crashed the installer exactly where this repository
 * builds its units (issue #580). `null` is "not a checkout", never "install
 * nowhere".
 */
function hooksDir(root: string): string | null {
  const result = spawnSync("git", ["-C", root, "rev-parse", "--git-path", "hooks"], { encoding: "utf8" });
  if (result.status !== 0) return null;
  const printed = result.stdout.trim();
  if (printed === "") return null;
  return path.isAbsolute(printed) ? printed : path.resolve(root, printed);
}

function installHook({ root, force }: { root: string; force: boolean }): number {
  const hooks = hooksDir(root);
  if (hooks === null) usage(`${root} is not a git checkout`);
  fs.mkdirSync(hooks, { recursive: true });
  const target = path.join(hooks, "pre-push");
  const body = hookBody();

  if (fs.existsSync(target)) {
    const current = fs.readFileSync(target, "utf8");
    if (current === body) {
      process.stdout.write(`local-gate: ${target} already installed\n`);
      return 0;
    }
    if (!current.includes(HOOK_MARKER) && !force) {
      usage(`${target} exists and is not this gate's hook — re-run with --force to replace it`);
    }
  }

  fs.writeFileSync(target, body, { mode: 0o755 });
  fs.chmodSync(target, 0o755);
  process.stdout.write(`local-gate: installed ${target}\n`);
  process.stdout.write(`local-gate: full gate before a merge: bun scripts/local-gate.ts\n`);
  return 0;
}

/** The steps this run selects, in table order. */
function selectSteps(options: GateOptions): GateStep[] {
  if (options.only) {
    const known = new Set(STEPS.map((step) => step.id));
    for (const id of options.only) {
      if (!known.has(id)) usage(`unknown step ${id} (--list prints the ids)`);
    }
    const wanted = new Set(options.only);
    return STEPS.filter((step) => wanted.has(step.id));
  }
  return STEPS;
}

/**
 * The environment a step inherits. The `pre-push` hook runs this gate with
 * `GIT_DIR` exported, and a suite that `git init`s a fixture directory under it
 * re-initializes the caller's repository instead (see `scripts/git-env.ts`);
 * the locator variables are stripped once, here, so no fixture has to know.
 * The same call strips the caller's ambient `GIT_TRACE`/`GIT_TRACE2` too: a
 * traced push must not hand its suites a flag whose output lands in the stderr
 * a test pins (owner-routed S15).
 */
export function stepEnv() {
  return scrubGitEnv();
}

async function main(argv: string[]): Promise<number> {
  const startedAt = Date.now();
  const options = parseArgs(argv);

  if (options.list) {
    for (const step of STEPS) process.stdout.write(`${step.id}\n`);
    return 0;
  }
  if (options.installHook) return installHook(options);

  let selected = selectSteps(options).filter((step) => !(step.pushBase === true && !options.pushBase));

  // A full gate runs `test-economy-diet`, which measures every host surface with
  // `bun test --coverage` — the same package suites `crate-suite-bun` runs, and
  // fails on a red suite too (issue #1040). The duplicate non-coverage pass
  // stands down in the full gate; the pre-push offline subset (`--skip-network`)
  // keeps `crate-suite-bun` because `test-economy-diet` is fullGateOnly there,
  // and an explicit `--only crate-suite-bun` still runs it.
  if (!options.skipNetwork && options.only === null) {
    selected = selected.filter((step) => step.id !== "crate-suite-bun");
  }

  // The impact gate (unit 100): a proven-empty push range skips the test
  // steps; every other answer — targeted, a refusal, an unresolvable runner —
  // runs the full selection.
  //
  // The skip's scope is the test suites and only them (issue #940): the
  // tree-state steps (`corpus-delta-check`, `unit-lineage`,
  // `journal-carrier-check`, the projection check) read the checkout's current
  // state — the very bytes the push publishes — so the same range that
  // classifies `empty` cannot stand them down. A docs-only commit that breaks
  // a live-tree invariant published through exactly this gap (observed live
  // 2026-12-12 on `feat/905-pi-host-delta-skill`: the PR handoff commit left
  // `roadmap-settle` red while the push answered `empty`). A genuinely inert
  // range keeps its skip: the `tests: true` steps are the only ones whose
  // input the range provably does not move.
  const skippedByImpact: GateStep[] = [];
  let extraDeps: Record<string, string[]> = {};
  if (options.pushBase) {
    const impact = checkImpact(options.root, options.pushBase);
    const changed = readChangedPaths(options.root, options.pushBase);
    const selection = computeSelection({
      root: options.root,
      base: options.pushBase,
      impact,
      changedPaths: changed.paths,
      changedError: changed.error,
    });
    if (selection.mode === "empty") {
      const tests = selected.filter((step) => step.tests);
      const treeState = selected.filter((step) => step.treeState);
      if (treeState.some((step) => tests.includes(step))) {
        // A tree-state step that also runs a suite is a table contradiction:
        // its input is the checkout, so an empty verdict can never prove it
        // inert. Fail closed here rather than silently choosing a scope.
        process.stderr.write(
          `local-gate: refusal — a tree-state step cannot also be a test step: ` +
            `${treeState.filter((step) => tests.includes(step)).map((step) => step.id).join(", ")} (issue #940)\n`,
        );
        process.exit(1);
      }
      skippedByImpact.push(...tests);
      process.stdout.write(
        `local-gate: skipping ${skippedByImpact.length} test step(s) — test-impact: empty since ${options.pushBase}` +
          `: ${skippedByImpact.map((step) => step.id).join(", ")}\n`,
      );
    } else if (selection.mode === "targeted") {
      const applied = applySuiteSelection(selected, selection.suites, { root: options.root });
      selected = applied.steps;
      extraDeps = applied.extraDeps;
      process.stdout.write(`local-gate: targeted test selection — ${selection.suites.length} suite(s) (${selection.detail})\n`);
      for (const step of applied.skipped) {
        process.stdout.write(`local-gate: skipping ${step.id} — no selected suite belongs to it\n`);
      }
    } else {
      process.stdout.write(
        `local-gate: the push range could not be proven empty (${selection.detail}) — the test step(s) run\n`,
      );
    }
  }

  // The pre-push offline subset (`--skip-network`) stands down the registry
  // steps and the full-gate-only steps (the coverage clamp's measurement):
  // both are steps a full run keeps and a push does not pay for.
  const offlineSkipped = (step: GateStep): boolean => options.skipNetwork === true && (step.network === true || step.fullGateOnly === true);
  const skipped = selected.filter(offlineSkipped);
  const runnable = selected.filter((step) => !offlineSkipped(step) && !skippedByImpact.includes(step));

  if (runnable.length === 0) {
    process.stdout.write("local-gate: nothing to run — every selected step is skipped\n");
    return 0;
  }

  // Product steps cite the runner, so they are composed before anything runs
  // (issue #858): the preview never throws (a `--dry-run` must plan a checkout
  // that cannot run yet), and a real run refuses the whole selection when one
  // step cannot be composed — a skipped step is a green gate that checked
  // nothing.
  const prepared = prepareRunnerSteps(runnable, { root: options.root });

  process.stdout.write(
    `local-gate: ${runnable.length} step(s) · jobs ${options.jobs ?? defaultJobs()} · fail-fast ${options.bail ? "on" : "off"}\n`,
  );
  if (skipped.length > 0) {
    process.stdout.write(`local-gate: skipping ${skipped.length} offline step(s): ${skipped.map((step) => step.id).join(", ")}\n`);
  }

  if (options.dryRun) {
    const unresolved = new Map(prepared.unresolved.map((row) => [row.id, row.reason]));
    for (const step of prepared.steps) {
      process.stdout.write(`plan: ${step.id} — ${step.title}\n`);
      if (step.selectedSuites) process.stdout.write(`  selected: ${(step.argv as string[]).join(" ")}\n`);
      if (step.runner === undefined) continue;
      process.stdout.write(
        step.argv === undefined
          ? `  runner: unresolved — ${unresolved.get(step.id)}\n`
          : `  runner: ${(step.resolved as { source: string }).source} · ${(step.argv as string[]).join(" ")}\n`,
      );
    }
    return 0;
  }

  if (prepared.unresolved.length > 0) {
    for (const row of prepared.unresolved) {
      process.stderr.write(`local-gate: REFUSAL — ${row.id} cannot compose \`runner ${row.program}\`: ${row.reason}\n`);
    }
    process.stderr.write("local-gate: no step ran; install bun or node, set AGENTIC_WORKFLOW_RUNNER, or check out the crate's bin\n");
    return 1;
  }
  const composed = prepared.steps;

  // The gate's preludes run sequentially, before the pool is dispatched: a step
  // that commits must not overlap the suites reading the same bytes (issue #727
  // S1c). They are still selected, skipped by the impact gate and planned by
  // `--dry-run` like every other step.
  const preludes = composed.filter((step) => step.prelude === true);
  const pooled = composed.filter((step) => step.prelude !== true);
  for (const step of preludes) {
    process.stdout.write(`\n[prelude] ${step.id} — ${step.title}\n`);
    const exit = await runStepAsync(step, options.root, (target, stdout, stderr) => {
      if (stdout.length > 0) process.stdout.write(stdout);
      if (stderr.length > 0) process.stderr.write(stderr);
    }, { pushBase: options.pushBase ?? null, remote: options.remote ?? null, bail: options.bail, pushRefs: options.pushRefs });
    process.stdout.write(`${step.id}: ${exit === 0 ? "exit 0" : `exit ${exit}`}\n`);
    if (exit !== 0 && options.bail) {
      process.stderr.write(`\nlocal-gate: FAILED at ${step.id} (${step.mirrors})\n`);
      return 1;
    }
  }
  if (pooled.length === 0) {
    // The wall report is also a completion path (issue #840 AC6): a prelude-only
    // run measures no suite, so the budget line states the wall and says so.
    process.stderr.write(`${wallReport({ costs: new Map(), seconds: Math.round((Date.now() - startedAt) / 1000) }).lines.join("\n")}\n`);
    process.stdout.write("\nlocal-gate: PASS — prelude only\n");
    return 0;
  }

  const started = Date.now();
  const total = pooled.length;
  let dispatched = 0;
  const exits = new Map<string, number>();
  const durations = new Map<string, number>();
  const outputs = new Map<string, StepOutput>();
  // Every measured suite cost the step runners printed (`PASS <file> (N.Ns)`),
  // read from the full stream as it flows — the wall report's only source.
  const suiteCosts = new Map<string, number>();
  const onSpawnOutput: OnSpawnOutput = (step, stdout, stderr) => {
    if (stdout.length > 0) process.stdout.write(stdout);
    if (stderr.length > 0) process.stderr.write(stderr);
    for (const [suite, cost] of parseSuiteCosts(stdout.toString("utf8"))) {
      suiteCosts.set(suite, Math.max(suiteCosts.get(suite) ?? 0, cost));
    }
    const previous = outputs.get(step.id) ?? { stdout: Buffer.alloc(0), stderr: Buffer.alloc(0) };
    outputs.set(step.id, {
      stdout: Buffer.concat([previous.stdout, stdout]).subarray(-OUTPUT_TAIL_BYTES),
      stderr: Buffer.concat([previous.stderr, stderr]).subarray(-OUTPUT_TAIL_BYTES),
    });
  };
  const result = await scheduleSteps(
    pooled,
    async (step) => {
      dispatched += 1;
      const stepStarted = Date.now();
      // The counter numbers the pool's own dispatch: preludes are reported
      // before it, so they never shift the numerator (issue #727 F8).
      process.stdout.write(`\n[${dispatched}/${total}] ${step.id} — ${step.title}${step.resolved ? ` · runner ${(step.resolved as { source: string }).source}` : ""}\n`);
      // Gate-level liveness (issue #1125, owner decision D-OQ1 option B): the
      // step's start is one stderr line, a silent step is never mistaken for a
      // frozen machine, and the done line names its verdict and duration. The
      // heartbeat walks in while the step itself is quiet — `crate-suite-bun`
      // prints nothing until its first suite lands. stderr only (S2, IR12):
      // stdout keeps the dispatch banner and the verdict receipt it prints.
      process.stderr.write(`local-gate: start ${step.id} (${dispatched}/${total})\n`);
      let heartbeatCount = 0;
      const heartbeat = setInterval(() => {
        heartbeatCount += 1;
        process.stderr.write(`local-gate: heartbeat ${step.id} · ${heartbeatCount * GATE_HEARTBEAT_SECONDS}s elapsed\n`);
      }, GATE_HEARTBEAT_SECONDS * 1000);
      const exit = await runStepAsync(step, options.root, onSpawnOutput, { pushBase: options.pushBase ?? null, remote: options.remote ?? null, bail: options.bail, pushRefs: options.pushRefs });
      clearInterval(heartbeat);
      exits.set(step.id, exit);
      durations.set(step.id, Date.now() - stepStarted);
      const verdict = exit === 0 ? "exit 0" : `exit ${exit}`;
      process.stderr.write(`local-gate: done ${step.id} · ${verdict} · ${Math.round((Date.now() - stepStarted) / 1000)}s\n`);
      process.stdout.write(`${step.id}: ${verdict} in ${Math.round((Date.now() - stepStarted) / 1000)}s\n`);
      return exit;
    },
    { jobs: options.jobs ?? defaultJobs(), bail: options.bail, deps: { ...DEPS, ...extraDeps } },
  );
  if (options.json) {
    fs.writeFileSync(
      options.json,
      JSON.stringify(
        gateResultDocument({
          steps: pooled,
          statuses: result.statuses,
          exits,
          durations,
          outputs,
          bail: options.bail,
          jobs: options.jobs ?? defaultJobs(),
          durationMs: Date.now() - started,
          status: result.status,
        }),
        null,
        2,
      ) + "\n",
    );
  }

  const seconds = Math.round((Date.now() - started) / 1000);
  if (result.failures.length > 0) {
    const failed = result.failures.map((step) => step.id).join(", ");
    if (options.bail) {
      const first = result.failures[0];
      process.stderr.write(`\nlocal-gate: FAILED at ${first.id} (${first.mirrors})\n`);
      process.stderr.write(`local-gate: fix it, then re-run \`bun scripts/local-gate.ts\`\n`);
    } else {
      for (const step of result.failures) {
        process.stderr.write(`local-gate: FAILED ${step.id} (${step.mirrors})\n`);
      }
      if (result.skipped.length > 0) {
        process.stderr.write(
          `local-gate: skipped ${result.skipped.length} dependent step(s): ${result.skipped.map((step) => step.id).join(", ")}\n`,
        );
      }
    }
    return 1;
  }
  if (dispatched < total) {
    process.stderr.write(`local-gate: not run: ${composed.filter((step) => !result.statuses.has(step.id)).map((step) => step.id).join(", ")}\n`);
    return 1;
  }
  // The wall report (issue #840 AC6): the declared wall and the slowest suites,
  // on stderr — the feedback contract; stdout stays the machine receipt.
  const report = wallReport({ costs: suiteCosts, seconds });
  process.stderr.write(`${report.lines.join("\n")}\n`);
  if (report.over) {
    process.stderr.write(`local-gate: over the ${WALL_BUDGET_SECONDS}s wall this run (${seconds}s) — name the slowest suites above\n`);
  }
  process.stdout.write(`\nlocal-gate: PASS — ${total} step(s) in ${seconds}s\n`);
  return 0;
}

// Run only as a program: the sibling suite imports the step table.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main(process.argv.slice(2)).then((code) => process.exit(code));
}
