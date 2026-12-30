#!/usr/bin/env node
// test-obligation: protects=scripts/local-gate.ts obligations=contract,failure-path

/**
 * local-gate.test.ts — the sibling suite of `scripts/local-gate.ts`.
 *
 * The gate's own contract is what keeps the local-first decision from rotting:
 * the step table must still carry one row per check the manual workflow used to
 * run (so nothing silently disappears), fail-fast must actually stop, and the
 * `pre-push` hook must be installable, idempotent and refusable.
 *
 * The heavy steps are never run here: every case drives `--list`, an argument
 * error, or `--install-hook` against a throwaway checkout.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { DEPS, DEFAULT_JOBS_CAP, GATE_RESULT_SCHEMA, OUTPUT_TAIL_BYTES, PRE_PUSH_BUDGET_SECONDS, STEPS, WALL_BUDGET_SECONDS, WALL_REPORT_TOP, composeRunnerSteps, computeSelection, coverageSurfaceDirs, gateResultDocument, hookBody, parseImpactSuites, parseImpactVerdict, parseSuiteCosts, peerFloor, piCompatInstalls, prepareRunnerSteps, dietScopeForPush, runEconomyDiet, scheduleSteps, stepEnv, wallReport, workspacePackageDirs } from "../scripts/local-gate.ts";
import type { GateStep, StepOutput } from "../scripts/local-gate.ts";
import { RUNNER_COMMANDS } from "../packages/agentic-workflow/src/runner/cli.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GATE = path.join(ROOT, "scripts", "local-gate.ts");

/** The result of a spawned gate invocation — stdout is typed `string | NonSharedBuffer`
 *  by the core `spawnSync` overload when an encoding is passed, so one boundary
 *  cast keeps every `assert.equal(result.status, 0, result.stderr)` honest. */
interface CliResult {
  status: number | null;
  stdout: string;
  stderr: string;
}

const gate = (args: string[], options: { cwd?: string } = {}): CliResult =>
  spawnSync(process.execPath, [GATE, ...args], { cwd: options.cwd ?? ROOT, encoding: "utf8" }) as unknown as CliResult;

/** A commit identity for every fixture invocation — no fixture writes the
 *  caller's git configuration (`tests/git-config-writes.test.ts`). */
const FIXTURE_IDENTITY = ["-c", "user.name=Fixture Human", "-c", "user.email=fixture@example.com", "-c", "commit.gpgsign=false"];

/** A throwaway checkout. The hook installer asks git where the hooks live, so a
 *  fixture is a real repository — a directory that merely holds a `.git`
 *  directory is not a checkout, and the installer says so (issue #580). */
function sandbox(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "local-gate-"));
  const init = spawnSync("git", ["init", "-q", "-b", "main", dir], { encoding: "utf8" });
  assert.equal(init.status, 0, init.stderr);
  return dir;
}

/** A throwaway repository with one commit and a stub gate, so a hook run proves
 *  which argv the gate receives and whether the gate ran at all. */
interface HookSandbox {
  parent: string;
  dir: string;
  git: (args: string[]) => string;
  recorded: string;
  hook: string;
}

function hookSandbox(): HookSandbox {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), "local-gate-hook-"));
  const dir = path.join(parent, "repo");
  fs.mkdirSync(dir);
  const git = (args: string[]): string => {
    const result = spawnSync("git", [...FIXTURE_IDENTITY, ...args], { cwd: dir, encoding: "utf8" });
    assert.equal(result.status, 0, `git ${args.join(" ")} failed: ${result.stderr}`);
    return result.stdout.trim();
  };
  git(["init", "-q", "-b", "main"]);
  fs.writeFileSync(path.join(dir, "file.txt"), "one\n");
  git(["add", "."]);
  git(["commit", "-q", "-m", "one"]);
  const recorded = path.join(parent, "argv.txt");
  fs.mkdirSync(path.join(dir, "scripts"), { recursive: true });
  fs.writeFileSync(
    path.join(dir, "scripts", "local-gate.ts"),
    `import fs from "node:fs";\nfs.writeFileSync(${JSON.stringify(recorded)}, process.argv.slice(2).join(" "));\n`,
  );
  // Issue #763 S2: the hook runs the push-range identity check *before* the hatch
  // and before the gate, so a fixture that asserts the gate's argv must also carry
  // a stub for it — a clone has the real script in the same place. The stub passes,
  // because these cases are about what the gate receives, not about attribution;
  // `tests/push-identity-check.test.ts` owns the verdict.
  fs.writeFileSync(path.join(dir, "scripts", "push-identity-check.ts"), "process.exit(0);\n");
  return { parent, dir, git, recorded, hook: path.join(dir, ".git", "hooks", "pre-push") };
}

const ZERO_SHA = "0".repeat(40);
const SOME_SHA = "1".repeat(40);

/** The ref line `pre-push` delivers for one pushed ref. */
function refLine(localRef: string, localSha: string, remoteRef: string, remoteSha: string): string {
  return `${localRef} ${localSha} ${remoteRef} ${remoteSha}\n`;
}

/** Run the installed hook the way git does: the remote as `$1`, the refs on stdin. */
function runHook(fixture: HookSandbox, stdin: string): CliResult {
  return spawnSync("bash", [fixture.hook, "origin", "git@example.test:fixture/repo.git"], {
    cwd: fixture.dir,
    encoding: "utf8",
    input: stdin,
  }) as unknown as CliResult;
}

/** A throwaway checkout that is a real git repository carrying the shipped
 *  secret-scan step, so a gate-level run proves the step refuses a tree it
 *  judges. Identity travels per invocation with `git -c` — no fixture writes
 *  git configuration (`tests/git-config-writes.test.ts`). */
function secretSandbox(): { dir: string; git: (args: string[]) => string } {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "local-gate-secret-"));
  fs.mkdirSync(path.join(dir, "scripts"), { recursive: true });
  // The shipped step runs the template's one implementation (issue #552), so the
  // fixture stages the module where the step's argv names it. The shipped
  // allowlist narrows the suite's own known-secret fixture, so the fixture
  // checkout carries the suite too — otherwise the entry would read as stale in
  // the very tree the gate is judging.
  const hooksRel = path.join("template", ".agentic-workflow", "hooks");
  fs.mkdirSync(path.join(dir, hooksRel), { recursive: true });
  fs.mkdirSync(path.join(dir, "tests"), { recursive: true });
  fs.copyFileSync(path.join(ROOT, hooksRel, "secret-scan.ts"), path.join(dir, hooksRel, "secret-scan.ts"));
  for (const name of ["secret-scan.test.ts", "secret-scan-allowlist.json"]) {
    const from = name === "secret-scan.test.ts" ? path.join(ROOT, "tests", name) : path.join(ROOT, "scripts", name);
    fs.copyFileSync(from, path.join(dir, name === "secret-scan.test.ts" ? path.join("tests", name) : path.join("scripts", name)));
  }
  const git = (args: string[]): string => {
    const result = spawnSync(
      "git",
      ["-c", "user.name=Fixture Human", "-c", "user.email=fixture@example.com", "-c", "commit.gpgsign=false", ...args],
      { cwd: dir, encoding: "utf8" },
    );
    assert.equal(result.status, 0, `git ${args.join(" ")} failed: ${result.stderr}`);
    return result.stdout;
  };
  git(["init", "-q", "-b", "main"]);
  return { dir, git };
}

test("a step never inherits the caller's repository locator", () => {
  // `git push` exports GIT_DIR to its pre-push hook; a fixture that `git init`s
  // a throwaway directory then re-initializes the caller's repository. The gate
  // strips the locator variables once, for every step.
  const saved = { ...process.env };
  try {
    process.env.GIT_DIR = "/real/.git";
    process.env.GIT_WORK_TREE = "/real";
    process.env.GIT_INDEX_FILE = "/real/.git/index";
    const env = stepEnv();
    assert.equal(env.GIT_DIR, undefined, "GIT_DIR must not reach a step");
    assert.equal(env.GIT_WORK_TREE, undefined, "GIT_WORK_TREE must not reach a step");
    assert.equal(env.GIT_INDEX_FILE, undefined, "GIT_INDEX_FILE must not reach a step");
    assert.equal(env.PATH, process.env.PATH, "the rest of the environment is inherited");
  } finally {
    for (const name of ["GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE"]) delete process.env[name];
    Object.assign(process.env, saved);
  }
});

test("a step never inherits the caller's ambient git tracing", () => {
  // The same seam, the reported incident's path: `GIT_TRACE=1 git push` reaches
  // the hook's environment, the gate spawns every suite from it, and a suite
  // that pins an empty stderr fails on git's own trace lines (2026-11-16).
  const saved = { ...process.env };
  try {
    process.env.GIT_TRACE = "1";
    process.env.GIT_TRACE2 = "/tmp/trace2";
    const env = stepEnv();
    assert.equal(env.GIT_TRACE, undefined, "GIT_TRACE must not reach a step");
    assert.equal(env.GIT_TRACE2, undefined, "GIT_TRACE2 must not reach a step");
    assert.equal(env.PATH, process.env.PATH, "the rest of the environment is inherited");
  } finally {
    for (const name of ["GIT_TRACE", "GIT_TRACE2"]) delete process.env[name];
    Object.assign(process.env, saved);
  }
});

/* ------------------------------------------------------------------ table */

test("every former remote check survives as a step, and the ids are unique", () => {
  const ids = STEPS.map((step) => step.id);
  assert.equal(new Set(ids).size, ids.length, "a duplicated id would run one check twice");
  assert.deepEqual(ids, [
    "workspace-install",
    "schema-build",
    "crate-build",
    "typecheck",
    "crate-suite-bun",
    "root-suite",
    "version-parity-content",
    "docs-generated-projection",
    "corpus-delta-check",
    "unit-lineage",
    "test-economy-diet",
    "skill-context-budgets",
    "journal-carrier-check",
    "log-immutability",
    "push-identity",
    "identity-resolved",
    "secret-scan",
    "temp-hygiene",
    "tmp-gc",
    "worktree-guard",
    "rigidity-review",
    "dimension-regression",
    "pi-compat-guard",
    "dependency-pin-gate",
    "machine-ledger-commit",
    "dependency-advisories",
    "site-doctor",
  ]);
});

test("the coverage clamp's measured surfaces derive from the workspace — every package with src and test, pi-nan included", () => {
  // The obligation this case covers: the gate's coverage step measures every
  // host surface (issue #1040 AC6) from the tree, never a hand-kept list.
  const surfaces = coverageSurfaceDirs(ROOT);
  const expected = [...workspacePackageDirs(ROOT).values()]
    .filter((dir) => fs.existsSync(path.join(dir, "src")) && fs.existsSync(path.join(dir, "test")))
    .map((dir) => path.relative(ROOT, dir).split(path.sep).join("/"))
    .sort();
  assert.deepEqual(surfaces, expected, "every workspace package with src and test is a measured surface");
  assert.ok(surfaces.includes("packages/pi-nan-agentic-workflow"), "pi-nan is a host surface the clamp judges");
});

test("the test-economy-diet step judges the coverage clamp in the full gate and is skipped by the offline push subset", () => {
  // The obligation this case covers: the coverage clamp runs on the tree the
  // full gate judges (issue #1040 AC5, D8) and the pre-push offline subset
  // (`--skip-network`) does not pay a full-tree coverage measurement; the step
  // is tree-state (its input is the checkout) and never a test-gated step.
  const step = STEPS.find((candidate) => candidate.id === "test-economy-diet");
  assert.ok(step, "the test-economy-diet step exists in the table");
  assert.equal(step.treeState, true, "its input is the checkout, so an empty impact verdict cannot stand it down");
  assert.equal(step.tests, false, "it is not a test-bearing step — a suite skip must not stand the clamp down");
  assert.equal(step.fullGateOnly, true, "the pre-push offline subset skips it — the coverage measurement rides the full gate");
  assert.equal(typeof step.run, "function", "it composes its measurement and the `--check` call itself");
  const offline = gate(["--dry-run", "--skip-network"]);
  assert.equal(offline.status, 0, offline.stderr);
  assert.ok(!plannedSteps(offline.stdout).includes("test-economy-diet"), "--skip-network drops the coverage step");
  const full = gate(["--dry-run"]);
  assert.equal(full.status, 0, full.stderr);
  assert.ok(plannedSteps(full.stdout).includes("test-economy-diet"), "a full run plans it — the full gate is where it judges");
});

// The obligation this case covers: the full gate must not run the same 229
// crate suites twice — `test-economy-diet` measures every host surface with
// `bun test --coverage` (the same package suites `crate-suite-bun` runs) and
// fails on a red suite, so `crate-suite-bun` stands down in the full gate while
// the pre-push offline subset keeps it (issue #1040).
test("a full gate stands crate-suite-bun down: test-economy-diet runs the same package suites with coverage", () => {
  const full = gate(["--dry-run"]);
  assert.equal(full.status, 0, full.stderr);
  const planned = plannedSteps(full.stdout);
  assert.ok(planned.includes("test-economy-diet"), "the coverage step runs in the full gate");
  assert.ok(!planned.includes("crate-suite-bun"), "the duplicate crate suite pass is not planned beside it");
  const offline = gate(["--dry-run", "--skip-network"]);
  assert.equal(offline.status, 0, offline.stderr);
  assert.ok(plannedSteps(offline.stdout).includes("crate-suite-bun"), "the pre-push offline subset keeps crate-suite-bun — test-economy-diet is fullGateOnly");
  assert.ok(!plannedSteps(offline.stdout).includes("test-economy-diet"), "and stays off the coverage pass");
  const only = gate(["--only", "crate-suite-bun", "--dry-run"]);
  assert.equal(only.status, 0, only.stderr);
  assert.ok(plannedSteps(only.stdout).includes("crate-suite-bun"), "an explicit --only crate-suite-bun still runs it");
});

test("a red suite fails the test-economy-diet step even when the coverage numbers are fine", () => {
  // The obligation this case covers: because the full gate relies on the
  // coverage pass for the crate suites, a failing test inside that run must
  // fail the step — the numbers alone are never the verdict (issue #1040).
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "diet-red-"));
  try {
    fs.mkdirSync(path.join(root, "packages", "demo", "src"), { recursive: true });
    fs.mkdirSync(path.join(root, "packages", "demo", "test"), { recursive: true });
    fs.writeFileSync(path.join(root, "package.json"), JSON.stringify({ name: "diet-root", workspaces: ["packages/*"] }));
    fs.writeFileSync(path.join(root, "packages", "demo", "package.json"), JSON.stringify({ name: "@x/demo", version: "0.0.1" }));
    fs.writeFileSync(path.join(root, "packages", "demo", "src", "index.ts"), "export const add = (a: number, b: number) => a + b;\n");
    fs.writeFileSync(
      path.join(root, "packages", "demo", "test", "demo.test.ts"),
      'import assert from "node:assert/strict";\nimport { test } from "node:test";\nimport { add } from "../src/index.ts";\ntest("red", () => { assert.equal(add(1, 1), 3); });\n',
    );
    const exit = runEconomyDiet({ root });
    assert.notEqual(exit, 0, "a failing measured suite fails the step, never passes on the numbers alone");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("the coverage diet builds each surface before measuring: a stale dist fails no suite", () => {
  // The obligation this case covers: the shipped package test scripts build
  // `dist/` before their suites, and the diet runs the suites itself — without
  // the build a surface whose tests import `dist/` measures yesterday's bytes
  // and goes red for a stale artifact (pi-nan's `PROFILES` at 2026-12-29).
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "diet-build-"));
  try {
    const pkg = path.join(root, "packages", "demo");
    fs.mkdirSync(path.join(pkg, "src"), { recursive: true });
    fs.mkdirSync(path.join(pkg, "test"), { recursive: true });
    fs.mkdirSync(path.join(pkg, "dist"), { recursive: true });
    fs.writeFileSync(path.join(root, "package.json"), JSON.stringify({ name: "diet-root", workspaces: ["packages/*"] }));
    fs.writeFileSync(path.join(pkg, "package.json"), JSON.stringify({ name: "@x/demo", version: "0.0.1", scripts: { build: "bun build.ts" } }));
    fs.writeFileSync(path.join(pkg, "src", "index.ts"), "export const add = (a: number, b: number) => a + b;\n");
    fs.writeFileSync(path.join(pkg, "build.ts"), 'import fs from "node:fs";\nfs.mkdirSync("dist", { recursive: true });\nfs.writeFileSync("dist/value.js", "export const value = 42;\\n");\n');
    fs.writeFileSync(path.join(pkg, "dist", "value.js"), "export const value = 0;\n");
    fs.writeFileSync(
      path.join(pkg, "test", "demo.test.ts"),
      'import assert from "node:assert/strict";\nimport { test } from "node:test";\nimport { add } from "../src/index.ts";\nimport { value } from "../dist/value.js";\ntest("built", () => { assert.equal(add(1, 2), 3); assert.equal(value, 42); });\n',
    );
    const previous = process.env.AGENTIC_WORKFLOW_RUNNER;
    process.env.AGENTIC_WORKFLOW_RUNNER = `${process.execPath} ${path.join(ROOT, "packages", "agentic-workflow", "bin", "agentic-workflow.ts")}`;
    try {
      const exit = runEconomyDiet({ root });
      assert.equal(exit, 0, "the diet builds the surface before running its suites, so a stale dist is never the failure");
    } finally {
      if (previous === undefined) delete process.env.AGENTIC_WORKFLOW_RUNNER;
      else process.env.AGENTIC_WORKFLOW_RUNNER = previous;
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("the unit-lineage step judges the branch's unit at the plan stage, offline and outside the test gate", () => {
  const [step] = composeRunnerSteps(STEPS.filter((candidate) => candidate.id === "unit-lineage"));
  assert.ok(step, "the push-time lineage step exists (issue #842 AC4)");
  assert.ok(step.argv, "a composed step carries an argv");
  assert.ok(step.resolved, "a composed step names the resolver's verdict");
  assert.deepEqual(step.argv.slice(1), ["packages/agentic-workflow/bin/agentic-workflow.ts", "unit-lineage", "--branch", "--stage", "plan"],
    "the step resolves the branch's unit and judges the plan stage through the runner, never the close stage");
  assert.equal(step.resolved.source, "installed", "the checkout's own crate answers: the step is offline and judges the working copy");
  assert.equal(step.tests, false, "a prose-only push is exactly the push that moves a ledger, so the step is not test-gated");
  assert.ok(!step.network, "it reads the checkout and spawns the crate's own router, nothing else");
  assert.deepEqual(DEPS["unit-lineage"], ["workspace-install", "schema-build"],
    "it waits for the schema dist the crate's router imports");
});

test("every product step composes through the crate's runner, and its command is a table entry", () => {
  // Issue #858: the gate cites the runner, never a shim. The composition is the
  // resolver's (AGENTIC_WORKFLOW_RUNNER first, then the checkout's own bin), so a
  // hard-coded launcher cannot come back one step at a time.
  const composed = STEPS.filter((step) => step.runner !== undefined);
  assert.ok(composed.length >= 3, `the product steps are declared as runner steps (found ${composed.length})`);
  const resolved = composeRunnerSteps(composed);
  for (const step of resolved) {
    assert.ok(step.runner, `${step.id} declares its runner command`);
    assert.ok(step.argv, `${step.id} composed an argv`);
    assert.ok(step.resolved, `${step.id} composed a resolver verdict`);
    assert.ok(step.runner.command in RUNNER_COMMANDS, `${step.id} calls \`${step.runner.command}\`, which the runner table carries`);
    assert.deepEqual(step.argv.slice(1).slice(0, 2), ["packages/agentic-workflow/bin/agentic-workflow.ts", step.runner.command]);
    assert.equal(step.resolved.source, "installed", `${step.id} resolves the checkout's own crate`);
    assert.ok(!step.argv.some((token) => /^scripts\/[a-z0-9-]+\.mjs$/u.test(token)), `${step.id} cites no shim path`);
  }
});

test("a runner step that cannot compose refuses the run, naming the resolver's attempts", () => {
  // Fail loudly at the pin boundary (issue #858 S7): a step that cannot be
  // composed must never be skipped silently — a skipped step is a green gate
  // that checked nothing.
  const [step] = STEPS.filter((candidate) => candidate.id === "unit-lineage");
  assert.throws(
    () => composeRunnerSteps([step], { env: { PATH: path.join(os.tmpdir(), "no-such-path-anywhere") }, installed: null, probe: { has: () => false, version: () => null } }),
    /no runner resolved/u,
    "an environment with no candidate and no installed bin refuses",
  );
  const preview = prepareRunnerSteps([step], { env: {}, installed: null, probe: { has: () => false, version: () => null } });
  assert.equal(preview.steps[0].argv, undefined, "a preview never invents an argv");
  assert.match(preview.unresolved[0].reason, /no runner resolved/u, "the preview names why");
  assert.equal(preview.unresolved[0].id, "unit-lineage", "the preview names the step");
});

test("the AGENTIC_WORKFLOW_RUNNER override wins over the checkout's bin", () => {
  const [step] = STEPS.filter((candidate) => candidate.id === "unit-lineage");
  assert.ok(step, "the unit-lineage step exists");
  const [composed] = composeRunnerSteps([step], { env: { AGENTIC_WORKFLOW_RUNNER: "bun /tmp/canary/bin/agentic-workflow.ts" } });
  assert.ok(composed, "the step composed under the override");
  assert.ok(composed.resolved, "the composition names its resolver source");
  assert.ok(composed.argv, "the composition carries an argv");
  assert.equal(composed.resolved.source, "AGENTIC_WORKFLOW_RUNNER");
  assert.deepEqual(composed.argv.slice(0, 2), ["bun", "/tmp/canary/bin/agentic-workflow.ts"], "the documented override is honoured, tokenised");
});

test("every step names its former job, so a reader can trace it back", () => {
  for (const step of STEPS) {
    assert.ok(step.title && step.title.length > 0, `${step.id} carries a title`);
    assert.ok(step.mirrors && step.mirrors.length > 0, `${step.id} names the workflow job it replaced`);
    assert.ok(step.run || Array.isArray(step.argv) || step.runner !== undefined, `${step.id} is runnable`);
  }
});

test("every command step points at a file or script this repository carries", () => {
  for (const step of composeRunnerSteps(STEPS)) {
    if (!step.argv) continue;
    const cwd = path.join(ROOT, step.cwd ?? ".");
    assert.ok(fs.existsSync(cwd), `${step.id}'s working directory exists`);
    const target = step.argv[1];
    if (target && target.endsWith(".mjs")) {
      assert.ok(fs.existsSync(path.join(cwd, target)), `${step.id} runs ${target}, which exists`);
    }
  }
});

test("journal-carrier-check fails on a malformed fixture carrier and moves no byte", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "journal-carrier-"));
  try {
    const carrier = path.join(dir, ".agentic-workflow", "journal");
    fs.mkdirSync(carrier, { recursive: true });
    fs.writeFileSync(
      path.join(carrier, "20261108T121830Z-main-manual-narrative-local.md"),
      "## 2026-11-08T12:18:30Z — main — manual\n- **Summary:** the incident's shape\n",
    );
    const step = STEPS.find((candidate) => candidate.id === "journal-carrier-check");
    assert.ok(step, "the carrier check is a declared gate step");
    assert.ok(step.argv, "the carrier check declares an argv");
    const result = spawnSync(step.argv[0], [...step.argv.slice(1), "--dir", dir], {
      cwd: ROOT,
      encoding: "utf8",
      env: stepEnv(),
    });
    assert.equal(result.status, 2, result.stderr);
    assert.match(result.stderr, /^JOURNAL REFUSAL — 1 non-conforming fragment/u);
    assert.match(result.stderr, /main-manual-narrative-local\.md/u);
    assert.deepEqual(fs.readdirSync(carrier), ["20261108T121830Z-main-manual-narrative-local.md"], "validate-only: nothing consumed");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("journal-carrier-check fails a colliding entry slot, naming every file, and moves no byte", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "journal-carrier-slot-"));
  try {
    const carrier = path.join(dir, ".agentic-workflow", "journal");
    fs.mkdirSync(carrier, { recursive: true });
    const first = "20261108T121830Z-main-narrative-sess-collision.md";
    const second = "20261108T121845Z-main-narrative-sess-collision.md";
    fs.writeFileSync(path.join(carrier, first), "## 2026-11-08T12:18:30Z — main — first\n- **Summary:** first entry\n");
    fs.writeFileSync(path.join(carrier, second), "## 2026-11-08T12:18:45Z — main — second\n- **Summary:** second entry\n");
    const step = STEPS.find((candidate) => candidate.id === "journal-carrier-check");
    assert.ok(step, "the carrier check is a declared gate step");
    assert.ok(step.argv, "the carrier check declares an argv");
    const result = spawnSync(step.argv[0], [...step.argv.slice(1), "--dir", dir], {
      cwd: ROOT,
      encoding: "utf8",
      env: stepEnv(),
    });
    assert.equal(result.status, 2, result.stderr);
    // The refusal line counts the refused files — a colliding slot refuses two —
    // and the reason names every one of them (issue #675's read-side invariant).
    assert.match(result.stderr, /^JOURNAL REFUSAL — 2 non-conforming fragment/u);
    for (const name of [first, second]) assert.ok(result.stderr.includes(name), `stderr names ${name}`);
    assert.match(result.stderr, /one entry per conversation per kind/u);
    assert.deepEqual(
      fs.readdirSync(carrier).sort(),
      [first, second].sort(),
      "validate-only: nothing consumed",
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

/* ------------------------------------------------------- the secret scan step */

test("the secret-scan step is offline, non-test-bearing and never dropped for want of a range", () => {
  // S8's marker pair and S2's offline placement: the prose-only push is the leak
  // path, so an empty impact verdict must not skip the scan, and a hook that can
  // prove no base must not lose the step — the script resolves its own range.
  const step = STEPS.find((candidate) => candidate.id === "secret-scan");
  assert.ok(step, "the scan is a declared step");
  assert.equal(step.tests, false, "a secret is exactly what a prose-only push can carry");
  assert.ok(!step.network, "a secret must never wait on a registry to be caught");
  assert.notEqual(step.pushBase, true, "a range-bound step is dropped when no base is proven");
  assert.deepEqual(DEPS["secret-scan"], [], "the scan reads the range, never another step's output");
});

test("a tree carrying a secret fails the gate through the shipped step", () => {
  const { dir, git } = secretSandbox();
  try {
    fs.writeFileSync(path.join(dir, "seed.txt"), "nothing to see here\n");
    git(["add", "-A"]);
    git(["commit", "-q", "-m", "seed: a clean tree"]);
    const clean = gate(["--only", "secret-scan", "--repo", dir, "--skip-network"]);
    assert.equal(clean.status, 0, `a clean tree passes the step: ${clean.stdout}${clean.stderr}`);

    // The payload is composed here so this suite carries no literal secret; the
    // step judges the fixture tree, not this file.
    const payload = ["d4f1a2b3", "c4d5e6f7", "a8b9c0d1", "e2f3a4b5"].join("");
    fs.writeFileSync(path.join(dir, "app.env"), `API_TOKEN="${payload}"\n`);
    git(["add", "-A"]);
    git(["commit", "-q", "-m", "feat: a leak"]);
    const leaked = gate(["--only", "secret-scan", "--repo", dir, "--skip-network"]);
    assert.equal(leaked.status, 1, `the gate must refuse the tree: ${leaked.stdout}${leaked.stderr}`);
    assert.match(leaked.stdout, /FINDING app\.env:1 — credential-assignment/);
    assert.match(leaked.stderr, /FAILED at secret-scan/);
    assert.match(leaked.stdout, /secret-scan: exit 1/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("the network steps are exactly the ones that read the registry or install a tarball", () => {
  const network = STEPS.filter((step) => step.network).map((step) => step.id);
  assert.deepEqual(network, [
    "workspace-install",
    "pi-compat-guard",
    "dependency-pin-gate",
    "dependency-advisories",
  ]);
});

/* -------------------------------------------------------------- selection */

test("--list prints every step id in table order", () => {
  const result = gate(["--list"]);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(result.stdout.trim().split("\n"), STEPS.map((step) => step.id));
});

test("--dry-run prints the selection in table order and runs nothing", () => {
  const result = gate(["--only", "root-suite,workspace-install", "--skip-network", "--dry-run"]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /1 step\(s\)/, "only the offline step of the two remains");
  assert.match(result.stdout, /plan: root-suite — /);
  assert.doesNotMatch(result.stdout, /plan: workspace-install/, "the skipped network step is not planned");
});

test("--dry-run plans every step when no filter is given", () => {
  const result = gate(["--dry-run"]);
  assert.equal(result.status, 0, result.stderr);
  const planned = [...result.stdout.matchAll(/^plan: (\S+)/gm)].map((match) => match[1]);
  // A range-bound step has nothing to verify without a push range: the full run
  // drops it rather than failing on an absent base (issue #514 S4). A full gate
  // also stands `crate-suite-bun` down: `test-economy-diet` runs the same
  // package suites with coverage and fails on a red suite too (issue #1040), so
  // the duplicate non-coverage pass is not planned beside it.
  assert.deepEqual(planned, STEPS.filter((step) => !step.pushBase && step.id !== "crate-suite-bun").map((step) => step.id));
});

test("an unknown step id is a usage error that names the flag", () => {
  const result = gate(["--only", "does-not-exist"]);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /unknown step does-not-exist/);
  assert.match(result.stderr, /--list/);
});

test("an unknown flag is a usage error", () => {
  const result = gate(["--nope"]);
  assert.equal(result.status, 2);
  assert.match(result.stderr, /unknown argument --nope/);
});

test("a network-only selection under --skip-network runs nothing and says so", () => {
  const result = gate(["--only", "dependency-pin-gate", "--skip-network"]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /nothing to run/);
});

/* ------------------------------------------------------------- fail-fast */

test("fail-fast stops dispatching at the first red", () => {
  const dir = sandbox();
  try {
    // Both scripts are absent from the sandbox, so the first step fails on a
    // missing module. Steps without a shared dependency dispatch concurrently,
    // so the observable is the verdict, not the banner order.
    const result = gate(["--only", "root-suite,version-parity-content", "--repo", dir]);
    assert.equal(result.status, 1);
    assert.match(result.stdout, /\[1\/2\] (root-suite|version-parity-content)/);
    // The two steps share no dependency, so both dispatch concurrently and
    // whichever red lands first owns the "FAILED at" line — that identity is
    // a race, the verdict is not.
    assert.match(result.stderr, /FAILED at (root-suite|version-parity-content)/);
    assert.match(result.stderr, /fix it, then re-run/, "the failure names the workflow job it mirrors");
    assert.doesNotMatch(result.stdout, /PASS/, "a red run never prints the PASS verdict");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("--no-bail runs the whole selection and reports every red", () => {
  const dir = sandbox();
  try {
    const result = gate(["--only", "root-suite,version-parity-content", "--repo", dir, "--no-bail"]);
    assert.equal(result.status, 1);
    assert.match(result.stdout, /\[1\/2\] root-suite/);
    assert.match(result.stdout, /\[2\/2\] version-parity-content/);
    assert.match(result.stderr, /FAILED root-suite/);
    assert.match(result.stderr, /FAILED version-parity-content/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

/* ------------------------------------------------------------- parallel steps */

/* The gate runs its steps in a bounded worker pool (one worker per CPU by
 * default, `--jobs` caps it), with a dependency graph that keeps the steps
 * whose outputs race apart from ever running at the same time. The heavy steps
 * are still never run here: these cases drive the exported scheduler with a
 * mock runner, so no suite, install or registry read happens. */

test("--no-bail reaches the root suite's own pool, so one red cannot hide the rest", async () => {
  // The table used to bake `--bail` into the root-suite step, so the gate's
  // `--no-bail` stopped at the outer pool and the inner runner still bailed: the
  // one place a `--no-bail` run exists to say "these four are red" reported the
  // first red and killed the three suites in flight beside it. The flag is the
  // gate's decision, taken at run time, never a table constant.
  const { stepArgv } = await import("../scripts/local-gate.ts");
  const rootSuite = STEPS.find((step) => step.id === "root-suite");
  assert.ok(rootSuite, "the root-suite step still exists");
  assert.ok(rootSuite.argv, "the root-suite step declares an argv");
  assert.equal(rootSuite.argv.includes("--bail"), false, "the table never decides the pool's bail");
  assert.deepEqual(stepArgv(rootSuite, { root: "/tmp/x", bail: true }).slice(-1), ["--bail"], "fail-fast carries into the pool");
  assert.equal(stepArgv(rootSuite, { root: "/tmp/x", bail: false }).includes("--bail"), false, "--no-bail is the pool's too");
  // A step that does not declare the flag never grows one: only the runner that
  // owns a bail flag receives it.
  const parity = STEPS.find((step) => step.id === "version-parity-content");
  assert.ok(parity, "the version-parity-content step still exists");
  assert.equal(stepArgv(parity, { root: "/tmp/x", bail: true }).includes("--bail"), false);
});

test("the dependency map is closed over the step table, acyclic and self-free", () => {
  const ids = new Set(STEPS.map((step) => step.id));
  for (const [id, deps] of Object.entries(DEPS)) {
    assert.ok(ids.has(id), `DEPS names ${id}, which is not a declared step`);
    for (const dep of deps) {
      assert.ok(ids.has(dep), `${id} depends on ${dep}, which is not a declared step`);
      assert.notEqual(dep, id, `${id} cannot depend on itself`);
    }
  }
  for (const step of STEPS) {
    assert.ok(Array.isArray(DEPS[step.id]), `${step.id} is missing from DEPS — the map is closed`);
  }
  // DFS from every id: no cycle may come back.
  const visiting = new Set<string>();
  const done = new Set<string>();
  const visit = (id: string): void => {
    if (done.has(id)) return;
    assert.ok(!visiting.has(id), `the dependency graph has a cycle through ${id}`);
    visiting.add(id);
    for (const dep of DEPS[id] ?? []) visit(dep);
    visiting.delete(id);
    done.add(id);
  };
  for (const id of ids) visit(id);
});

test("the dist producer and every step that reads or rebuilds dist depend on schema-build", () => {
  // schema-build's tsc writes dist/; crate-suite-bun's package script re-emits the
  // same tree, the suites resolve dist at import time, and pi-compat-guard
  // links the schema package from the folder and reads the very same types
  // (issue #429). Concurrent runs would race on the same bytes — the graph is
  // what keeps them apart. journal-carrier-check spawns the crate CLI, whose
  // workspace import resolves the same dist — observed red: 'does not provide
  // an export named QUALITY_METRICS_CONTRACT_ID' when it ran beside schema-build.
  // docs-generated-projection imports the crate's docs-generate module, whose
  // workspace import resolves the schema package itself — observed red in CI
  // (run 44892151680): ERR_MODULE_NOT_FOUND for the schema package, because the
  // step started before workspace-install linked the workspace on a clean
  // checkout, and its dist before schema-build's tsc emitted it.
  // dependency-advisories spawns the same crate bin — observed red in CI (run
  // 44894795525): its import chain reaches src/edit/schema.ts and died on the
  // missing dist (ERR_MODULE_NOT_FOUND, dist/index.js) while schema-build was
  // still compiling.
  for (const consumer of ["typecheck", "crate-suite-bun", "root-suite", "pi-compat-guard", "journal-carrier-check", "docs-generated-projection", "corpus-delta-check", "dependency-advisories"]) {
    assert.ok(DEPS[consumer].includes("schema-build"), `${consumer} must wait for schema-build`);
  }
  assert.deepEqual(DEPS["schema-build"], ["workspace-install"], "the build itself waits only for the install");
  for (const consumer of ["schema-build", "typecheck", "crate-suite-bun", "docs-generated-projection", "corpus-delta-check", "dependency-advisories"]) {
    assert.ok(DEPS[consumer].includes("workspace-install"), `${consumer} must wait for the frozen-lockfile install`);
  }
});

test("the schema dist writer waits for the root-suite reader that spawns the crate CLI", () => {
  // crate-suite-bun's package script re-emits packages/agentic-workflow-schema/dist;
  // the root suites spawn the crate CLI, whose workspace import resolves that
  // same dist. Under the worker pool the two steps would overlap, and a reader
  // between two tsc emissions sees a half-written dist
  // ('does not provide an export named ...') — observed, intermittent. The
  // writer therefore waits for the reader.
  assert.ok(
    DEPS["crate-suite-bun"].includes("root-suite"),
    "crate-suite-bun must run after root-suite, or a root suite can import a half-written dist",
  );
});

test("S9: every dist writer is chained and no reader overlaps a writer", () => {
  // The DEPS comment above promises exactly this ("a reader between two
  // emissions imports a half-written module"): the crate suite's package script
  // re-runs that tsc while root-suite spawns the CLI that imports it
  // (owner amendment S9, 2026-11-15).
  assert.ok(DEPS["crate-suite-bun"].includes("root-suite"), "crate-suite-bun re-emits dist while root-suite reads it — it must wait for the reader");
  assert.ok(DEPS["pi-compat-guard"].includes("crate-suite-bun"), "pi-compat-guard reads the schema's types after the last writer");
  assert.deepEqual(DEPS["root-suite"], ["workspace-install", "schema-build"], "root-suite keeps its slot: the common red must not wait behind the crate suites");
});

test("S9: --jobs auto sizes the pool from the load, capped at the default", async () => {
  const { autoJobs } = await import("../scripts/local-gate.ts");
  assert.equal(typeof autoJobs, "function", "autoJobs is exported for the hook's sizing policy");
  assert.equal(autoJobs(0.2, 6, 4), 4, "an idle machine keeps the default");
  assert.equal(autoJobs(3, 6, 4), 2, "half the cores busy halves the pool");
  assert.equal(autoJobs(6, 6, 4), 1, "a saturated machine runs one worker");
  assert.equal(autoJobs(12.5, 6, 4), 1, "load above the core count still one worker");
  assert.equal(autoJobs(0.1, 1, 1), 1, "never below one worker");
});

test("S9: the gate accepts --jobs auto as a bounded worker count", () => {
  const result = gate(["--only", "version-parity-content", "--jobs", "auto", "--skip-network"]);
  assert.equal(result.status, 0, `--jobs auto is a legal value (status ${result.status}: ${result.stderr})`);
});

test("940/S1: the hook body's skip contract names the tree-state invariant it must keep", () => {
  // The obligation this case covers: the hook's comment block is the prose the
  // next editor reads before touching the skip's scope, so it must say what
  // the empty-verdict skip is for and what it must never stand down (issue
  // #940 — the incident the suite pins).
  const body = hookBody();
  assert.match(body, /prose and assets only/, "the hook states what an empty impact verdict means");
  assert.match(body, /never stands down\n# a tree-state check/, "the hook names the invariant the skip must keep");
});

test("S9: the push hook passes an explicit, overridable jobs budget on every exec line", () => {
  const body = hookBody();
  assert.match(body, /jobs_flag="--jobs \$\{AGENTIC_WORKFLOW_GATE_JOBS:-auto\}"/, "the hook sizes itself from the load, overridable per machine");
  assert.equal((body.match(/\$jobs_flag/g) ?? []).length, 4, "all four exec lines carry the jobs budget");
});

/** One scripted step's behaviour in the mock runner. */
interface MockRow {
  ms?: number;
  exit?: number;
}

interface MockEvent {
  id: string;
  event: "start" | "end";
  running?: number;
  exit?: number;
}

/** A mock runner: each step's duration and exit status come from its row. */
function mockRunner(timeline: Record<string, MockRow>) {
  const events: MockEvent[] = [];
  let running = 0;
  let maxObserved = 0;
  const runStep = async (step: GateStep): Promise<number> => {
    const row: MockRow = { ms: 5, exit: 0, ...timeline[step.id] };
    events.push({ id: step.id, event: "start", running: running + 1 });
    running += 1;
    maxObserved = Math.max(maxObserved, running);
    await new Promise((resolve) => setTimeout(resolve, row.ms ?? 5));
    running -= 1;
    events.push({ id: step.id, event: "end", exit: row.exit ?? 0 });
    return row.exit ?? 0;
  };
  return { runStep, events, peak: () => maxObserved };
}

const stepsOf = (...ids: string[]): GateStep[] => ids.map((id) => ({ id, title: id, argv: ["mock"] }));

test("scheduleSteps never starts a step before its dependencies passed", async () => {
  const graph = { a: [], b: ["a"], c: [] };
  const mock = mockRunner({ a: { ms: 30 }, b: { ms: 5 }, c: { ms: 5 } });
  const result = await scheduleSteps(stepsOf("c", "b", "a"), mock.runStep, { jobs: 3, deps: graph });
  assert.equal(result.failures.length, 0);
  const bStart = mock.events.findIndex((e) => e.id === "b" && e.event === "start");
  const aEnd = mock.events.findIndex((e) => e.id === "a" && e.event === "end");
  assert.ok(bStart > aEnd, "b started before its dependency a finished");
});

test("scheduleSteps caps concurrency at the worker count", async () => {
  const graph = { a: [], b: [], c: [], d: [] };
  const mock = mockRunner({});
  await scheduleSteps(stepsOf("a", "b", "c", "d"), mock.runStep, { jobs: 2, deps: graph });
  assert.ok(mock.peak() <= 2, `observed ${mock.peak()} concurrent steps with jobs=2`);
});

test("scheduleSteps with bail stops dispatching after the first red", async () => {
  const graph = { a: [], b: [], c: ["b"] };
  const mock = mockRunner({ a: { ms: 5 }, b: { ms: 10, exit: 1 }, c: { ms: 5 } });
  const result = await scheduleSteps(stepsOf("a", "b", "c"), mock.runStep, { jobs: 3, deps: graph, bail: true });
  assert.equal(result.status, 1);
  assert.ok(result.failures.some((step) => step.id === "b"));
  assert.equal(mock.events.some((e) => e.id === "c"), false, "the dependent of a failed step started under bail");
});

test("without bail a failed step's dependents are skipped, transitively, and the rest still run", async () => {
  const graph = { a: [], b: ["a"], c: ["b"], d: [] };
  const mock = mockRunner({ a: { ms: 5, exit: 1 }, b: { ms: 5 }, c: { ms: 5 }, d: { ms: 5 } });
  const result = await scheduleSteps(stepsOf("a", "b", "c", "d"), mock.runStep, { jobs: 2, deps: graph, bail: false });
  assert.equal(result.status, 1);
  assert.deepEqual(result.skipped.map((step) => step.id), ["b", "c"], "skipped = the failed step's transitive dependents");
  assert.ok(result.failures.some((step) => step.id === "a"));
  assert.ok(mock.events.some((e) => e.id === "d"), "an unrelated step was skipped too");
});

test("a dependency outside the selection is satisfied, never a deadlock", async () => {
  // --only and --skip-network remove steps from the selection; a step whose
  // prerequisite was filtered out cannot wait for it forever.
  const graph = { a: ["missing"], b: [] };
  const mock = mockRunner({});
  const result = await scheduleSteps(stepsOf("a", "b"), mock.runStep, { jobs: 2, deps: graph });
  assert.equal(result.failures.length, 0);
  assert.ok(mock.events.some((e) => e.id === "a"));
});

test("--jobs accepts a positive integer and refuses everything else", () => {
  assert.equal(gate(["--only", "version-parity-content", "--jobs", "2", "--skip-network"]).status, 0);
  const zero = gate(["--jobs", "0"]);
  assert.equal(zero.status, 2);
  assert.match(zero.stderr, /--jobs needs a positive integer/);
  const junk = gate(["--jobs", "four"]);
  assert.equal(junk.status, 2);
  assert.match(junk.stderr, /--jobs needs a positive integer/);
});

/* ------------------------------------------------------------ pi floor */

test("peerFloor reads the lower bound of every shape a peer spec legitimately uses", () => {
  assert.equal(peerFloor(">=1.1.0"), "1.1.0");
  assert.equal(peerFloor("^2.3.4"), "2.3.4");
  assert.equal(peerFloor("~2.3.4"), "2.3.4");
  assert.equal(peerFloor("=2.3.4"), "2.3.4");
  assert.equal(peerFloor("2.3.4"), "2.3.4");
  assert.equal(peerFloor(">=1.1.0 <3"), "1.1.0", "a two-sided range floors at its lower bound");
  assert.equal(peerFloor("  >= 1.2 "), "1.2", "a partial release is still a floor");
});

test("peerFloor refuses a spec with no lower bound instead of testing the wrong version", () => {
  for (const spec of ["*", "latest", "next", "", null, undefined]) {
    assert.equal(peerFloor(spec), null, `${JSON.stringify(spec)} has no floor to test`);
  }
});

// The guard copies `src/` into a scratch project and installs what `src/
// imports`. Forgetting the package's own dependencies type-checks against a
// project where their specifiers resolve to nothing (issue #429 advisory):
// every mapped `@gtrabanco/agentic-workflow/…` import became TS2307.
test("the guard installs the package's own workspace dependencies, linked from the folder", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "packages/pi-agentic-workflow/package.json"), "utf8"));
  const dirs = workspacePackageDirs(ROOT);
  const { specs, missing } = piCompatInstalls(manifest, "1.1.0", dirs);
  assert.deepEqual(missing, [], "a @gtrabanco dependency with no workspace sibling is reported, never skipped");
  assert.ok(specs.includes("@earendil-works/pi-coding-agent@1.1.0"), "the pi peer is installed at the leg under test");
  assert.ok(specs.includes("@earendil-works/pi-tui@1.1.0"), "the tui peer travels with the pi peer");
  for (const [name, spec] of Object.entries(manifest.dependencies ?? {})) {
    if (dirs.has(name)) {
      const entry = specs.find((e) => e.startsWith(`${name}@file:`));
      assert.ok(entry, `${name} is installed from the folder, not from a published version that may lag src/`);
      assert.equal(entry, `${name}@file:${dirs.get(name)}`, "the spec names the workspace directory itself");
    } else {
      assert.ok(specs.includes(`${name}@${spec}`), `${name} (third-party) installs at its declared spec`);
    }
  }
});

test("a workspace dependency with no sibling is reported, never silently dropped", () => {
  const { specs, missing } = piCompatInstalls({ dependencies: { "@gtrabanco/not-a-sibling": "1.0.0" } }, "2.0.0", new Map());
  assert.deepEqual(missing, ["@gtrabanco/not-a-sibling"]);
  assert.equal(specs.filter((entry) => entry.startsWith("@gtrabanco/not-a-sibling")).length, 0);
});

// Unit 1109's pi-core extraction moved the host-neutral core into a workspace
// sibling listed in `devDependencies` (and `embed`): `src/` imports it directly
// while the copied package.json pins its version, so the guard's install asks
// the registry for an unpublished version and the whole full gate fails on
// E404 (issue #1040 F6). A workspace-sibling devDependency links from its
// folder like any runtime dependency.
test("the guard links a workspace-sibling devDependency from the folder", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "packages/pi-agentic-workflow/package.json"), "utf8"));
  const dirs = workspacePackageDirs(ROOT);
  const { specs, missing } = piCompatInstalls(manifest, "1.1.0", dirs);
  assert.deepEqual(missing, [], "a @gtrabanco devDependency with no workspace sibling is reported, never skipped");
  assert.ok(dirs.has("@gtrabanco/pi-core"), "the manifest's own devDependency is a workspace sibling \u2014 the loop is not vacuous");
  for (const name of Object.keys(manifest.devDependencies ?? {})) {
    const dir = dirs.get(name);
    if (dir) {
      const entry = specs.find((e) => e.startsWith(`${name}@file:`));
      assert.ok(entry, `${name} is installed from the folder, not from an unpublished registry version`);
      assert.equal(entry, `${name}@file:${dir}`, "the spec names the workspace directory itself");
    }
  }
});

// Issue #260 added the first third-party runtime dependency (the pinned
// pi-extensible-workflows substrate): it has no workspace sibling and its
// published version is exactly what consumers install, so the guard installs
// it at the declared spec instead of refusing the whole guard. Only workspace
// packages need the folder link — their src/ is what our src/ imports.
test("a third-party dependency installs at its declared spec, not a refusal", () => {
  const dirs = new Map([["@gtrabanco/agentic-workflow", "/ws/packages/agentic-workflow"]]);
  const { specs, missing } = piCompatInstalls(
    { dependencies: { "@gtrabanco/agentic-workflow": "4.10.0", "pi-extensible-workflows": "6.3.0" } },
    "1.1.0",
    dirs,
  );
  assert.deepEqual(missing, [], "a published dependency is not a missing workspace sibling");
  assert.ok(specs.includes("pi-extensible-workflows@6.3.0"), "installed at the pinned spec the consumers get");
  assert.ok(specs.includes("@gtrabanco/agentic-workflow@file:/ws/packages/agentic-workflow"), "workspace siblings still link from the folder");
});

test("the guard's floor leg is the floor the pi manifest declares, not a typed literal", () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "packages/pi-agentic-workflow/package.json"), "utf8"));
  const floor = peerFloor(manifest.peerDependencies?.["@earendil-works/pi-coding-agent"]);
  assert.equal(floor, "1.1.0", "a manifest floor the guard cannot read is a guard testing nothing");
  assert.match(
    fs.readFileSync(path.join(ROOT, "packages/pi-agentic-workflow/README.md"), "utf8"),
    new RegExp(`peer floor Pi ${floor.replaceAll(".", "\\.")}`),
    "the README floor sentence and the guard's floor leg are one fact",
  );
});

/* ------------------------------------------------------------------ hook */

test("--install-hook writes an executable pre-push that runs the offline subset", () => {
  const dir = sandbox();
  try {
    const result = gate(["--install-hook", "--repo", dir]);
    assert.equal(result.status, 0, result.stderr);
    const hook = path.join(dir, ".git", "hooks", "pre-push");
    const body = fs.readFileSync(hook, "utf8");
    assert.equal(body, hookBody());
    assert.ok((fs.statSync(hook).mode & 0o111) !== 0, "the hook is executable, or git ignores it");
    assert.match(body, /scripts\/local-gate\.ts" --skip-network/);
    assert.match(body, /AGENTIC_WORKFLOW_SKIP_LOCAL_GATE/);
    assert.match(body, /git rev-parse --show-toplevel/, "the hook works from any subdirectory");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("an older gate-owned hook is replaced without --force (issue #580)", () => {
  const dir = sandbox();
  try {
    assert.equal(gate(["--install-hook", "--repo", dir]).status, 0);
    const hook = path.join(dir, ".git", "hooks", "pre-push");
    // The body an earlier release installed: still this gate's hook, one line behind.
    const stale = fs.readFileSync(hook, "utf8").replace("${AGENTIC_WORKFLOW_GATE_JOBS:-auto}", "auto");
    assert.notEqual(stale, hookBody(), "the fixture must differ from the current body");
    fs.writeFileSync(hook, stale);
    const replaced = gate(["--install-hook", "--repo", dir]);
    assert.equal(replaced.status, 0, `an older body is still this gate's hook: ${replaced.stdout}${replaced.stderr}`);
    assert.equal(fs.readFileSync(hook, "utf8"), hookBody());
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("--install-hook is idempotent", () => {
  const dir = sandbox();
  try {
    assert.equal(gate(["--install-hook", "--repo", dir]).status, 0);
    const again = gate(["--install-hook", "--repo", dir]);
    assert.equal(again.status, 0, again.stderr);
    assert.match(again.stdout, /already installed/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("a foreign pre-push hook is refused without --force and replaced with it", () => {
  const dir = sandbox();
  try {
    const hook = path.join(dir, ".git", "hooks", "pre-push");
    fs.writeFileSync(hook, "#!/bin/sh\necho mine\n");
    const refused = gate(["--install-hook", "--repo", dir]);
    assert.equal(refused.status, 2);
    assert.match(refused.stderr, /--force/);
    assert.equal(fs.readFileSync(hook, "utf8"), "#!/bin/sh\necho mine\n", "the refusal leaves the foreign hook alone");

    const forced = gate(["--install-hook", "--repo", dir, "--force"]);
    assert.equal(forced.status, 0, forced.stderr);
    assert.equal(fs.readFileSync(hook, "utf8"), hookBody());
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("--install-hook outside a git checkout is a usage error", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "local-gate-nogit-"));
  try {
    const result = gate(["--install-hook", "--repo", dir]);
    assert.equal(result.status, 2);
    assert.match(result.stderr, /not a git checkout/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("the hook body never carries a hard-coded checkout path", () => {
  const body = hookBody();
  assert.doesNotMatch(body, new RegExp(ROOT.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")), "the hook resolves its root at run time");
});

/* ------------------------------------------------- impact-gated test steps */

/** The step ids a prose-only push must skip — the suites and the build their suites resolve. */
const TEST_STEP_IDS = [
  "schema-build",
  "crate-build",
  "typecheck",
  "crate-suite-bun",
  "root-suite",
];

test("the test-bearing steps are exactly the suites and the build their suites resolve", () => {
  const marked = STEPS.filter((step) => step.tests).map((step) => step.id);
  assert.deepEqual(marked, TEST_STEP_IDS);
  for (const step of STEPS.filter((step) => !step.network)) {
    assert.equal(typeof step.tests, "boolean", `${step.id} declares its tests marker`);
  }
});

test("parseImpactVerdict reads the fixed TEST IMPACT block and nothing else", () => {
  assert.equal(
    parseImpactVerdict([
      "TEST IMPACT — empty",
      "verdict: empty",
      "tier: rg",
      "changed: 1",
      "executable: 0",
      "suites (0):",
      "symbols:",
      "reason: no executable path changed — record this verdict, run no TDD ceremony, invent no test",
    ].join("\n")),
    "empty",
  );
  assert.equal(parseImpactVerdict("TEST IMPACT — targeted\nverdict: targeted\ntier: rg\n"), "targeted");
  assert.equal(parseImpactVerdict("some other tool's stdout\nverdict: maybe"), "maybe");
  assert.equal(parseImpactVerdict(""), null, "no block, no verdict");
  assert.equal(parseImpactVerdict("TEST IMPACT —\nverdict:\n"), null, "an empty value is not a verdict");
});

/** A fixture checkout whose optional stub entry answers with a scripted verdict.
 *  The stub stands where the crate's entry lives, because that is what the gate
 *  composes now (issue #858): a shim path would prove nothing. */
function impactSandbox(stubBody: string | null): string {
  const dir = sandbox();
  if (stubBody !== null) {
    fs.mkdirSync(path.join(dir, "packages", "agentic-workflow", "bin"), { recursive: true });
    fs.writeFileSync(path.join(dir, "packages", "agentic-workflow", "bin", "agentic-workflow.ts"), stubBody);
  }
  return dir;
}

const plannedSteps = (stdout: string): string[] =>
  stdout
    .split("\n")
    .filter((line) => line.startsWith("plan: "))
    .map((line) => line.replace(/^plan: ([\w-]+).*/, "$1"));

test("--push-base with an empty verdict plans the gate without the test steps", () => {
  const dir = impactSandbox("process.stdout.write('TEST IMPACT — empty\\nverdict: empty\\n');\n");
  try {
    const result = gate([
      "--repo", dir, "--push-base", "HEAD", "--dry-run", "--skip-network",
    ]);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(plannedSteps(result.stdout), [
      "version-parity-content",
      "docs-generated-projection",
      "corpus-delta-check",
      "unit-lineage",
      "skill-context-budgets",
      "journal-carrier-check",
      "log-immutability",
      "push-identity",
      "identity-resolved",
      "secret-scan",
      "temp-hygiene",
      "tmp-gc",
      "worktree-guard",
      "rigidity-review",
      "dimension-regression",
      "machine-ledger-commit",
      "site-doctor",
    ], "only the offline non-test steps survive an empty impact set");
    assert.match(result.stdout, /skipping .*test step/, "the skip names what it skipped and why");
    assert.match(result.stdout, /test-impact/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("940/S1: an empty impact verdict never skips the tree-state steps — they read the checkout, not the range", () => {
  // The obligation this case covers: a docs-only push range answers
  // `test-impact: empty`, but the tree-state steps (corpus-delta-check,
  // unit-lineage, journal-carrier-check) read the checkout's current state —
  // the very bytes the push publishes — so the same range that classifies
  // empty cannot stand them down (issue #940: a docs-only commit broke
  // roadmap-settle's live-tree case and the hook published it). The skip keeps
  // its old scope: only `tests: true` steps are stood down.
  const dir = impactSandbox("process.stdout.write('TEST IMPACT — empty\\nverdict: empty\\n');\n");
  try {
    const result = gate([
      "--repo", dir, "--push-base", "HEAD", "--dry-run", "--skip-network",
    ]);
    assert.equal(result.status, 0, result.stderr);
    const planned = plannedSteps(result.stdout);
    for (const treeStep of ["corpus-delta-check", "unit-lineage", "journal-carrier-check"]) {
      assert.ok(planned.includes(treeStep), `${treeStep} is planned on an empty-verdict docs-only push (it reads the tree, not the range)`);
    }
    for (const testStep of ["root-suite", "crate-suite-bun"]) {
      assert.ok(!planned.includes(testStep), `${testStep} stays skipped — an inert range is still inert for test suites`);
    }
    assert.match(result.stdout, /skipping .*test step/, "the skip still names what it skipped and why");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

/** The steps the pre-push offline subset (`--skip-network`) actually runs: the
 *  registry-touching steps (`network`) and the full-gate-only steps
 *  (`fullGateOnly`, the coverage clamp's measurement) both stand down. */
const offlineIds = (): string[] => STEPS.filter((step) => !step.network && !step.fullGateOnly).map((step) => step.id);

test("--push-base with a targeted verdict (or any non-empty answer) runs every step", () => {
  const offlineIdList = offlineIds();
  for (const verdict of ["targeted", "something-else"]) {
    const dir = impactSandbox(`process.stdout.write('verdict: ${verdict}\\n');\n`);
    try {
      const result = gate(["--repo", dir, "--push-base", "HEAD", "--dry-run", "--skip-network"]);
      assert.equal(result.status, 0, result.stderr);
      assert.deepEqual(plannedSteps(result.stdout), offlineIdList);
      assert.match(result.stdout, /test step/);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

test("parseImpactSuites reads the fixed suites block and stops at the next key", () => {
  const suites = parseImpactSuites([
    "TEST IMPACT — targeted",
    "verdict: targeted",
    "suites (2):",
    "  tests/a.test.mjs",
    "  packages/agentic-workflow/test/b.test.mjs",
    "symbols: add, remove",
    "reason: fixture",
  ].join("\n"));
  assert.deepEqual(suites, ["tests/a.test.mjs", "packages/agentic-workflow/test/b.test.mjs"]);
  assert.deepEqual(parseImpactSuites("TEST IMPACT — empty\nverdict: empty\nsuites (0):\n"), []);
});

test("computeSelection: empty skips, targeted unions the route map and impact suites, an unmatched path fails closed", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "local-gate-select-"));
  try {
    fs.mkdirSync(path.join(root, "scripts"), { recursive: true });
    fs.mkdirSync(path.join(root, "tests"), { recursive: true });
    for (const file of ["tests/a.test.mjs", "tests/b.test.mjs"]) fs.writeFileSync(path.join(root, file), "");
    fs.writeFileSync(path.join(root, "scripts", "test-route-map.json"), JSON.stringify({
      version: 1,
      routes: [
        { name: "a", globs: ["packages/a/src/**"], suites: ["tests/a.test.mjs"] },
        { name: "b", globs: ["packages/b/src/**"], suites: ["tests/b.test.mjs"] },
      ],
    }));
    const empty = computeSelection({ root, base: "base", impact: { verdict: "empty", suites: [], detail: "" }, changedPaths: [] });
    assert.equal(empty.mode, "empty");

    const matched = computeSelection({
      root,
      base: "base",
      impact: { verdict: "targeted", suites: ["tests/b.test.mjs"], detail: "fixture" },
      changedPaths: ["packages/a/src/main.mjs"],
      map: undefined,
      allSuites: [],
    });
    assert.equal(matched.mode, "targeted");
    assert.deepEqual(matched.suites, ["tests/a.test.mjs", "tests/b.test.mjs"], "route suites and test-impact suites are unioned");

    const unmatched = computeSelection({
      root,
      base: "base",
      impact: { verdict: "targeted", suites: ["tests/a.test.mjs"], detail: "fixture" },
      changedPaths: ["packages/unmapped/src/main.mjs"],
      allSuites: [],
    });
    assert.equal(unmatched.mode, "full", "an unmatched path fails closed to the full gate");
    assert.match(unmatched.detail, /unmatched|no glob/);

    const refused = computeSelection({ root, base: "base", impact: { verdict: null, suites: [], detail: "stub refused" }, changedPaths: [] });
    assert.equal(refused.mode, "full");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("with --push-base and a targeted verdict the gate plans the minimal selected suites, not the full corpus", () => {
  const dir = impactSandbox("process.stdout.write('TEST IMPACT — targeted\\nverdict: targeted\\nsuites (0):\\n');\n");
  try {
    fs.mkdirSync(path.join(dir, "scripts"), { recursive: true });
    fs.mkdirSync(path.join(dir, "tests"), { recursive: true });
    fs.mkdirSync(path.join(dir, "packages", "agentic-workflow", "src"), { recursive: true });
    fs.writeFileSync(path.join(dir, "tests", "a.test.mjs"), "");
    fs.writeFileSync(path.join(dir, "scripts", "test-route-map.json"), JSON.stringify({
      version: 1,
      routes: [{ name: "a", globs: ["packages/agentic-workflow/src/a.mjs"], suites: ["tests/a.test.mjs"] }],
    }));
    fs.writeFileSync(path.join(dir, "packages", "agentic-workflow", "src", "a.mjs"), "// base\n");
    const git = (args: string[]) => spawnSync("git", [...FIXTURE_IDENTITY, ...args], { cwd: dir, encoding: "utf8" });
    assert.equal(git(["init", "-q", "-b", "main"]).status, 0);
    assert.equal(git(["add", "."]).status, 0);
    assert.equal(git(["commit", "-q", "-m", "base"]).status, 0);
    fs.writeFileSync(path.join(dir, "packages", "agentic-workflow", "src", "a.mjs"), "// changed\n");
    const result = gate(["--repo", dir, "--push-base", "HEAD", "--dry-run", "--skip-network"]);
    assert.equal(result.status, 0, result.stderr);
    const planned = plannedSteps(result.stdout);
    assert.ok(planned.includes("root-suite"), "the selected root suite step runs");
    assert.ok(planned.includes("schema-build"), "the build prerequisite still runs");
    for (const skipped of ["crate-suite-bun"]) {
      assert.ok(!planned.includes(skipped), `${skipped} must be skipped — no selected suite belongs to it`);
    }
    assert.match(result.stdout, /tests\/a\.test\.mjs/, "the plan names the selected suite");
    assert.match(result.stdout, /targeted test selection/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("targeted selection drops a non-suite path a verdict named — no fixture reaches bun test (S1)", () => {
  const suitesBlock = [
    "TEST IMPACT — targeted",
    "verdict: targeted",
    "suites (2):",
    "  packages/agentic-workflow/test/fixtures/tool-choice-corpus.mjs",
    "  packages/agentic-workflow/test/test-impact.test.mjs",
  ].join("\n");
  const dir = impactSandbox(`process.stdout.write(${JSON.stringify(suitesBlock)});\n`);
  try {
    fs.mkdirSync(path.join(dir, "scripts"), { recursive: true });
    fs.mkdirSync(path.join(dir, "packages", "agentic-workflow", "src"), { recursive: true });
    fs.mkdirSync(path.join(dir, "packages", "agentic-workflow", "test", "fixtures"), { recursive: true });
    fs.writeFileSync(path.join(dir, "packages", "agentic-workflow", "test", "test-impact.test.mjs"), "");
    fs.writeFileSync(path.join(dir, "packages", "agentic-workflow", "test", "fixtures", "tool-choice-corpus.mjs"), "");
    fs.writeFileSync(path.join(dir, "scripts", "test-route-map.json"), JSON.stringify({
      version: 1,
      routes: [{ name: "a", globs: ["packages/agentic-workflow/src/a.mjs"], suites: ["packages/agentic-workflow/test/test-impact.test.mjs"] }],
    }));
    fs.writeFileSync(path.join(dir, "packages", "agentic-workflow", "src", "a.mjs"), "// base\n");
    const git = (args) => spawnSync("git", [...FIXTURE_IDENTITY, ...args], { cwd: dir, encoding: "utf8" });
    assert.equal(git(["init", "-q", "-b", "main"]).status, 0);
    assert.equal(git(["add", "."]).status, 0);
    assert.equal(git(["commit", "-q", "-m", "base"]).status, 0);
    fs.writeFileSync(path.join(dir, "packages", "agentic-workflow", "src", "a.mjs"), "// changed\n");
    const result = gate(["--repo", dir, "--push-base", "HEAD", "--dry-run", "--skip-network"]);
    assert.equal(result.status, 0, result.stderr);
    const selected = result.stdout.split("\n").filter((line) => line.startsWith("  selected:")).join("\n");
    assert.match(selected, /packages\/agentic-workflow\/test\/test-impact\.test\.mjs/, "the real selected suite stays in the plan");
    assert.doesNotMatch(selected, /tool-choice-corpus\.mjs/, "a non-suite path named by the verdict never reaches the suite argv");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("with --push-base and an unmatched executable path the targeted plan fails closed to the full gate", () => {
  const dir = impactSandbox("process.stdout.write('TEST IMPACT — targeted\\nverdict: targeted\\nsuites (0):\\n');\n");
  try {
    fs.mkdirSync(path.join(dir, "scripts"), { recursive: true });
    fs.mkdirSync(path.join(dir, "packages", "agentic-workflow", "src"), { recursive: true });
    fs.writeFileSync(path.join(dir, "scripts", "test-route-map.json"), JSON.stringify({ version: 1, routes: [] }));
    fs.writeFileSync(path.join(dir, "packages", "agentic-workflow", "src", "unmapped.mjs"), "// base\n");
    const git = (args: string[]) => spawnSync("git", [...FIXTURE_IDENTITY, ...args], { cwd: dir, encoding: "utf8" });
    assert.equal(git(["init", "-q", "-b", "main"]).status, 0);
    assert.equal(git(["add", "."]).status, 0);
    assert.equal(git(["commit", "-q", "-m", "base"]).status, 0);
    fs.writeFileSync(path.join(dir, "packages", "agentic-workflow", "src", "unmapped.mjs"), "// changed\n");
    const result = gate(["--repo", dir, "--push-base", "HEAD", "--dry-run", "--skip-network"]);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(plannedSteps(result.stdout), offlineIds());
    assert.match(result.stdout, /could not be proven empty/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("R6 retired: the node compat legs and the portability subset are gone (AC4, IR6)", () => {
  const stepIds = STEPS.map((step) => step.id);
  for (const retired of ["crate-suite-node", "schema-node-compat", "pi-node-compat"]) {
    assert.ok(!stepIds.includes(retired), `${retired} is retired — the runner corpus runs once under bun`);
  }
  assert.equal(fs.existsSync(path.join(ROOT, "scripts", "portability-subset.json")), false, "the declared portability subset is retired with the node leg");
  const bunStep = STEPS.find((step) => step.id === "crate-suite-bun");
  assert.ok(bunStep, "the crate-suite-bun step still exists");
  assert.ok(bunStep.argv, "the crate-suite-bun step declares an argv");
  assert.deepEqual(bunStep.argv.slice(0, 3), ["bun", "run", "test"], "the full corpus runs under the preferred runtime");
});

test("R5/R8: the worker cap rises to six and the TS typecheck step is wired", () => {
  assert.equal(DEFAULT_JOBS_CAP, 6);
  const typecheck = STEPS.find((step) => step.id === "typecheck");
  assert.ok(typecheck, "the TS typecheck step exists");
  assert.equal(typecheck.tests, true);
  assert.equal(typeof typecheck.run, "function");
});

test("a refusing test-impact (non-zero exit) degrades to the full gate — never to a silent skip", () => {
  const dir = impactSandbox("process.exit(1);\n");
  try {
    const result = gate(["--repo", dir, "--push-base", "HEAD", "--dry-run", "--skip-network"]);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(
      plannedSteps(result.stdout),
      STEPS.filter((step) => !step.network && !step.fullGateOnly).map((step) => step.id),
    );
    assert.match(result.stdout, /could not be proven empty/, "the degrade says why the full gate ran");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("a checkout with no crate entry at all degrades to the full gate", () => {
  const dir = impactSandbox(null);
  try {
    const result = gate(["--repo", dir, "--push-base", "HEAD", "--dry-run", "--skip-network"]);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(
      plannedSteps(result.stdout),
      STEPS.filter((step) => !step.network && !step.fullGateOnly).map((step) => step.id),
    );
    assert.match(result.stdout, /could not be proven empty/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("without --push-base no impact check runs and every offline step is planned", () => {
  const dir = impactSandbox("process.stdout.write('verdict: empty\\n');\n");
  try {
    const result = gate(["--repo", dir, "--dry-run", "--skip-network"]);
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(
      plannedSteps(result.stdout),
      STEPS.filter((step) => !step.network && !step.fullGateOnly && !step.pushBase).map((step) => step.id),
      "the optimization only exists when a base proves it; a range-bound step has no range here",
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("the hook reads the push refs from stdin and passes a proven base to the gate", () => {
  const body = hookBody();
  assert.match(body, /while read/, "pre-push delivers the refs on stdin");
  assert.match(body, /if \[ -n "\$base" \]/, "the gate gets --push-base only when a base was proven");
  assert.match(body, /--push-base "\$base"/);
  assert.match(body, /merge-base/, "a new branch falls back to the remote default branch");
});

/* ------------------------------------------------------- the machine result */

test("gateResultDocument keeps the step table's facts and marks an unattempted step not-run", () => {
  const document = gateResultDocument({
    steps: [
      { id: "root-suite", title: "Root suites" },
      { id: "schema-build", title: "Build" },
      { id: "docs", title: "Docs" },
    ],
    statuses: new Map([["root-suite", "passed"], ["schema-build", "failed"]]),
    exits: new Map([["root-suite", 0], ["schema-build", 1]]),
    durations: new Map([["root-suite", 12]]),
    outputs: new Map<string, StepOutput>([["schema-build", {
      stdout: Buffer.from("x".repeat(OUTPUT_TAIL_BYTES + 10)),
      stderr: Buffer.from("not ok 1 - the failing case\n"),
    }]]),
    bail: true,
    jobs: 2,
    durationMs: 40,
    status: 1,
  });
  assert.equal(document.schema, GATE_RESULT_SCHEMA);
  assert.equal(document.status, 1);
  assert.equal(document.bail, true);
  assert.equal(document.jobs, 2);
  assert.deepEqual(document.steps.map((step) => step.status), ["passed", "failed", "not-run"]);
  assert.equal(document.steps[2].exit_code, null, "a step that never ran has no exit code");
  assert.equal(document.steps[1].stdout_tail.length, OUTPUT_TAIL_BYTES, "the kept tail is bounded");
  assert.match(document.steps[1].stderr_tail, /not ok 1/u);
});

test("--json writes the machine result beside the human log", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "local-gate-json-"));
  const target = path.join(dir, "result.json");
  try {
    const result = gate(["--only", "version-parity-content", "--json", target]);
    assert.equal(result.status, 0, result.stderr);
    const document = JSON.parse(fs.readFileSync(target, "utf8"));
    assert.equal(document.schema, GATE_RESULT_SCHEMA);
    assert.equal(document.steps.length, 1);
    assert.equal(document.steps[0].id, "version-parity-content");
    assert.equal(document.steps[0].status, "passed");
    assert.equal(document.steps[0].exit_code, 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

/* ------------------------------------------------- issue #546 — the remote */

test("the hook passes the pushed remote to the gate (S3)", () => {
  const body = hookBody();
  assert.match(body, /remote="\$\{1:-\}"/, "pre-push delivers the remote name as its first argument");
  assert.match(body, /remote_flag="--remote \$remote"/, "the remote is resolved once, before the stdin loop runs");
  assert.match(body, /remote get-url "\$remote"/, "a name git does not know stays unnamed");
  assert.match(body, /--skip-network \$remote_flag/, "both runtimes pass it to the gate");
});

test("--remote reaches the range-bound step (S3)", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "local-gate-remote-"));
  try {
    fs.mkdirSync(path.join(dir, ".git"), { recursive: true });
    fs.mkdirSync(path.join(dir, "scripts"), { recursive: true });
    const captured = path.join(dir, "argv.txt");
    fs.writeFileSync(
      path.join(dir, "scripts", "push-identity-check.ts"),
      `import fs from "node:fs";\nfs.writeFileSync(${JSON.stringify(captured)}, process.argv.slice(2).join(" "));\n`,
    );
    const result = gate(["--only", "push-identity", "--repo", dir, "--push-base", "HEAD", "--remote", "upstream"]);
    assert.equal(result.status, 0, result.stdout + result.stderr);
    const argv = fs.readFileSync(captured, "utf8");
    assert.match(argv, /--base HEAD/, "the proven range still reaches the step");
    assert.match(argv, /--remote upstream/, "the pushed remote reaches the step");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("the installed hook fails the push, naming both runtimes, when neither is installed (S6)", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "local-gate-runtime-"));
  try {
    const init = spawnSync("git", ["init", "-q", dir], { encoding: "utf8" });
    assert.equal(init.status, 0, init.stderr);
    assert.equal(gate(["--install-hook", "--repo", dir]).status, 0);
    const hook = path.join(dir, ".git", "hooks", "pre-push");
    // A `PATH` carrying git and nothing else: the shape of a machine where the
    // gate's runtimes are not installed.
    const bin = path.join(dir, "bin");
    fs.mkdirSync(bin, { recursive: true });
    for (const name of ["git", "sh", "dirname", "uname"]) {
      const found = spawnSync("sh", ["-c", `command -v ${name}`], { encoding: "utf8" }).stdout.trim();
      if (found) fs.symlinkSync(found, path.join(bin, name));
    }
    const bash = spawnSync("sh", ["-c", "command -v bash"], { encoding: "utf8" }).stdout.trim() || "/bin/bash";
    const run = spawnSync(bash, [hook], {
      cwd: dir,
      encoding: "utf8",
      input: refLine("refs/heads/main", SOME_SHA, "refs/heads/main", ZERO_SHA),
      env: { PATH: bin, HOME: dir },
    });
    assert.equal(run.status, 1, `the push must not be let through: ${run.stdout}${run.stderr}`);
    assert.match(run.stderr, /bun/, "the message names bun");
    assert.match(run.stderr, /node/, "the message names node");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

/* ------------------------------- issue #580 — no ref to publish, worktrees */

test("a push that publishes nothing runs no range step (issue #580)", () => {
  const fixture = hookSandbox();
  try {
    assert.equal(gate(["--install-hook", "--repo", fixture.dir]).status, 0);
    const run = runHook(fixture, "");
    assert.equal(run.status, 0, `a push with nothing to send must be let through: ${run.stdout}${run.stderr}`);
    assert.match(run.stderr, /nothing to publish/, "the hook says why it has no range");
    assert.equal(fs.existsSync(fixture.recorded), false, "the gate never ran: a push that sends no ref update has no range");
  } finally {
    fs.rmSync(fixture.parent, { recursive: true, force: true });
  }
});

test("a deletion-only push publishes nothing (issue #580)", () => {
  const fixture = hookSandbox();
  try {
    assert.equal(gate(["--install-hook", "--repo", fixture.dir]).status, 0);
    const run = runHook(fixture, refLine("refs/heads/gone", ZERO_SHA, "refs/heads/gone", SOME_SHA));
    assert.equal(run.status, 0, `a deletion publishes no commit: ${run.stdout}${run.stderr}`);
    assert.match(run.stderr, /nothing to publish/);
    assert.equal(fs.existsSync(fixture.recorded), false, "the gate never ran");
  } finally {
    fs.rmSync(fixture.parent, { recursive: true, force: true });
  }
});

test("a single new branch keeps the merge-base fallback (issue #580)", () => {
  const fixture = hookSandbox();
  try {
    const base = fixture.git(["rev-parse", "HEAD"]);
    fs.writeFileSync(path.join(fixture.dir, "file.txt"), "two\n");
    fixture.git(["add", "."]);
    fixture.git(["commit", "-q", "-m", "two"]);
    fixture.git(["update-ref", "refs/remotes/origin/main", base]);
    assert.equal(gate(["--install-hook", "--repo", fixture.dir]).status, 0);
    const head = fixture.git(["rev-parse", "HEAD"]);
    const run = runHook(fixture, refLine("refs/heads/topic", head, "refs/heads/topic", ZERO_SHA));
    assert.equal(run.status, 0, run.stdout + run.stderr);
    const argv = fs.readFileSync(fixture.recorded, "utf8");
    assert.match(argv, new RegExp(`--push-base ${base}`), "a branch with no remote ref is judged against the mainline merge-base");
  } finally {
    fs.rmSync(fixture.parent, { recursive: true, force: true });
  }
});

test("several publishable refs leave the base unproven (issue #580)", () => {
  const fixture = hookSandbox();
  try {
    const mainline = fixture.git(["rev-parse", "HEAD"]);
    fs.writeFileSync(path.join(fixture.dir, "file.txt"), "two\n");
    fixture.git(["add", "."]);
    fixture.git(["commit", "-q", "-m", "two"]);
    // A resolvable mainline, so the fallback the case forbids is available to take.
    fixture.git(["update-ref", "refs/remotes/origin/main", mainline]);
    const head = fixture.git(["rev-parse", "HEAD"]);
    assert.equal(gate(["--install-hook", "--repo", fixture.dir]).status, 0);
    const stdin = refLine("refs/heads/a", SOME_SHA, "refs/heads/a", head) + refLine("refs/heads/b", SOME_SHA, "refs/heads/b", head);
    const run = runHook(fixture, stdin);
    assert.equal(run.status, 0, run.stdout + run.stderr);
    const argv = fs.readFileSync(fixture.recorded, "utf8");
    assert.equal(argv.includes("--push-base"), false, "no single proven base: the range-bound steps stay dropped");
    assert.match(argv, /--skip-network/, "the offline subset still runs");
  } finally {
    fs.rmSync(fixture.parent, { recursive: true, force: true });
  }
});

test("--install-hook installs the shared hook from a worktree (issue #580)", () => {
  const fixture = hookSandbox();
  const tree = path.join(fixture.parent, "tree");
  try {
    fixture.git(["worktree", "add", "-q", tree, "-b", "topic"]);
    const result = gate(["--install-hook", "--repo", tree]);
    assert.equal(result.status, 0, result.stdout + result.stderr);
    const shared = path.join(fixture.dir, ".git", "hooks", "pre-push");
    assert.equal(fs.readFileSync(shared, "utf8"), hookBody(), "a worktree's hooks live in the shared git dir");
  } finally {
    fs.rmSync(fixture.parent, { recursive: true, force: true });
  }
});

/* ---------------------------------------------------- the declared push budget */

// Issue #598 S4: "the hook must return in a bounded time on a typical push".
// A budget that lives only in prose is a claim, so it is declared once in code,
// recorded against its measurements in one manifest, and the hook's own command
// is what the manifest measures — a flag change that invalidates the receipt is
// refused here instead of being noticed in a review.

const BUDGET_RECEIPT = "scripts/pre-push-budget.json";

/** The shape of `scripts/pre-push-budget.json` the suite reads. */
interface BudgetReceipt {
  contract: string;
  budgetSeconds: number;
  host: string;
  command: string[];
  classes: { class: string; before: number; after: number }[];
}

const budgetReceipt = (): BudgetReceipt => JSON.parse(fs.readFileSync(path.join(ROOT, BUDGET_RECEIPT), "utf8")) as BudgetReceipt;

test("the pre-push budget is declared once in code and its receipt records every change class inside it", () => {
  const receipt = budgetReceipt();
  assert.equal(receipt.contract, "pre-push-budget@1");
  assert.equal(receipt.budgetSeconds, PRE_PUSH_BUDGET_SECONDS, "one owner: the code constant is the declaration, the receipt is the measurement");
  assert.equal(typeof receipt.host, "string");
  assert.ok(receipt.host.length > 0, "a budget without the host it was measured on is not a budget");
  for (const name of ["docs-only", "script change", "package change"]) {
    const row = receipt.classes.find((entry) => entry.class === name);
    assert.ok(row !== undefined, `the ${name} class is measured`);
    assert.ok(Number.isFinite(row.before) && Number.isFinite(row.after), `${name} records both sides`);
    assert.ok(row.after <= receipt.budgetSeconds, `${name} at ${row.after}s is inside the declared ${receipt.budgetSeconds}s budget`);
  }
});

/* ------------------------------------------- issue #913 — the audited scope */

test("the worktree-guard step inherits the pushed refs and the checkout, and no other step grows a scope (issue #913)", async () => {
  // The incident: the gate's worktree audit judged the whole box, so another
  // session's merged-and-clean worktree failed this push. The step now declares
  // `worktreeScope`, and `stepArgv` is the one place the run-time scope reaches
  // it: the pushed refs first, then the checkout the gate runs in (so a local run
  // with no range still judges the tree it measures).
  const { stepArgv } = await import("../scripts/local-gate.ts");
  const worktree = STEPS.find((step) => step.id === "worktree-guard");
  assert.ok(worktree, "the worktree-guard step still exists");
  assert.equal(worktree.worktreeScope, true, "the step declares that it owns an audited scope");
  assert.deepEqual(
    stepArgv(worktree, { root: "/tmp/x", bail: true, pushRefs: ["refs/heads/fix/913-a"] }).slice(-4),
    ["--scope", "refs/heads/fix/913-a", "--scope", "/tmp/x"],
    "the pushed ref and the checkout are both named",
  );
  assert.deepEqual(
    stepArgv(worktree, { root: "/tmp/x", bail: true }).slice(-2),
    ["--scope", "/tmp/x"],
    "a run with no range still scopes to its own checkout",
  );
  const parity = STEPS.find((step) => step.id === "version-parity-content");
  assert.ok(parity, "the version-parity-content step still exists");
  assert.equal(stepArgv(parity, { root: "/tmp/x", bail: true, pushRefs: ["refs/heads/fix/913-a"] }).includes("--scope"), false);
});

test("the hook hands every publishable ref to the gate (issue #913)", () => {
  const fixture = hookSandbox();
  try {
    const head = fixture.git(["rev-parse", "HEAD"]);
    assert.equal(gate(["--install-hook", "--repo", fixture.dir]).status, 0);
    const run = runHook(fixture, refLine("refs/heads/topic", head, "refs/heads/topic", SOME_SHA));
    assert.equal(run.status, 0, run.stdout + run.stderr);
    const argv = fs.readFileSync(fixture.recorded, "utf8");
    assert.match(argv, /--push-ref refs\/heads\/topic/, "the pushed ref reaches the gate");
  } finally {
    fs.rmSync(fixture.parent, { recursive: true, force: true });
  }
});

test("a push that publishes several refs keeps every ref even with its base unproven (issue #913)", () => {
  const fixture = hookSandbox();
  try {
    const head = fixture.git(["rev-parse", "HEAD"]);
    const mainline = fixture.git(["rev-parse", "HEAD"]);
    fixture.git(["update-ref", "refs/remotes/origin/main", mainline]);
    assert.equal(gate(["--install-hook", "--repo", fixture.dir]).status, 0);
    const stdin = refLine("refs/heads/a", head, "refs/heads/a", SOME_SHA) + refLine("refs/heads/b", head, "refs/heads/b", SOME_SHA);
    const run = runHook(fixture, stdin);
    assert.equal(run.status, 0, run.stdout + run.stderr);
    const argv = fs.readFileSync(fixture.recorded, "utf8");
    assert.match(argv, /--push-ref refs\/heads\/a/, "the first ref is named");
    assert.match(argv, /--push-ref refs\/heads\/b/, "and so is the second — one unproven base never truncates the list");
    assert.equal(argv.includes("--push-base"), false, "the range stays dropped, as before");
  } finally {
    fs.rmSync(fixture.parent, { recursive: true, force: true });
  }
});

test("the receipt measures the command the hook runs, so a hook flag change cannot leave it describing another run", () => {
  const receipt = budgetReceipt();
  for (const flag of ["--skip-network", "--jobs", "--push-base"]) {
    assert.ok(receipt.command.includes(flag), `the measured command carries ${flag}`);
    assert.ok(hookBody().includes(flag), `the hook still passes ${flag}`);
  }
  assert.equal(PRE_PUSH_BUDGET_SECONDS > 0, true);
});

// ---------------------------------------------------------------------------
// The machine-owned ledger prelude (issue #727 S1c). A push already runs this
// gate, so the gate is where the pending rows of the `.gitattributes` class get
// their commit — before any step is dispatched, never inside the pool.
// ---------------------------------------------------------------------------

/** A throwaway checkout carrying the ledger class's path and one base commit. */
function ledgerSandbox(): { dir: string; gitIn: (args: string[]) => string } {
  const dir = sandbox();
  const gitIn = (args: string[]): string => {
    const result = spawnSync("git", [...FIXTURE_IDENTITY, ...args], { cwd: dir, encoding: "utf8" });
    assert.equal(result.status, 0, `git ${args.join(" ")} failed: ${result.stderr}`);
    return result.stdout.trim();
  };
  fs.mkdirSync(path.join(dir, "docs", "workflow"), { recursive: true });
  fs.writeFileSync(path.join(dir, "docs", "workflow", "TIER_COST.md"), "| unit | tokens |\n| --- | --- |\n| 1 | 10 |\n");
  fs.writeFileSync(path.join(dir, "app.ts"), "export const one = 1;\n");
  gitIn(["add", "."]);
  gitIn(["commit", "-q", "-m", "chore: base"]);
  return { dir, gitIn };
}

test("the machine-ledger prelude commits before any step runs", () => {
  const { dir, gitIn } = ledgerSandbox();
  fs.appendFileSync(path.join(dir, "docs", "workflow", "TIER_COST.md"), "| 2 | 20 |\n");
  fs.writeFileSync(path.join(dir, "app.ts"), "export const one = 1;\nexport const two = 2;\n");
  gitIn(["add", "app.ts"]);

  const run = gate(["--only", "machine-ledger-commit", "--jobs", "1", "--skip-network", "--repo", dir]);

  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /machine-ledger-commit: committed/u, "the receipt names the commit it made");
  assert.match(gitIn(["log", "-1", "--format=%s"]), /^chore\(telemetry\)/u);
  assert.equal(gitIn(["show", "--name-only", "--format=", "HEAD"]), "docs/workflow/TIER_COST.md", "the ledger alone is committed");
  assert.match(gitIn(["status", "--porcelain"]), /^M  app\.ts$/mu, "a foreign staged file is never swept in");
});

test("the prelude is planned by --dry-run and commits nothing there", () => {
  const { dir, gitIn } = ledgerSandbox();
  fs.appendFileSync(path.join(dir, "docs", "workflow", "TIER_COST.md"), "| 2 | 20 |\n");
  const before = gitIn(["rev-list", "--count", "HEAD"]);

  const run = gate(["--only", "machine-ledger-commit", "--dry-run", "--repo", dir]);

  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /plan: machine-ledger-commit —/u);
  assert.equal(gitIn(["rev-list", "--count", "HEAD"]), before, "a dry run writes nothing");
});

test("the pool's progress counter numbers its own dispatch, so the prelude never shifts it", () => {
  const { dir, gitIn } = ledgerSandbox();
  fs.appendFileSync(path.join(dir, "docs", "workflow", "TIER_COST.md"), "| 2 | 20 |\n");

  const run = gate(["--only", "machine-ledger-commit,log-immutability", "--jobs", "1", "--skip-network", "--repo", dir]);

  assert.match(run.stdout, /\[prelude\] machine-ledger-commit/u);
  assert.match(run.stdout, /\[1\/1\] log-immutability/u, "one pooled step is 1/1, not 0/1");
  assert.doesNotMatch(run.stdout, /\[0\//u, "no pooled step is ever numbered zero");
  assert.equal(gitIn(["log", "-1", "--format=%s"]), "chore(telemetry): machine ledger rows");
});

// ---------------------------------------------------------------------------
// The wall report (issue #840 AC6): the completion path names the slowest
// suites and their costs on stderr, with the <=180s wall as the budget line.
// ---------------------------------------------------------------------------

test("the wall is declared at 180s and the report is its budget line plus the slowest suites", () => {
  assert.equal(WALL_BUDGET_SECONDS, 180, "the 3-minute push-gate wall is the declared budget");
  const costs = new Map([
    ["tests/slow.test.mjs", 42.5],
    ["packages/agentic-workflow/test/mid.test.mjs", 18.25],
    ["tests/fast.test.mjs", 1.5],
  ]);
  const report = wallReport({ costs, seconds: 120 });
  assert.equal(report.over, false, "a run inside the wall is not named over it");
  assert.match(report.lines[0], /^wall: budget 180s — this run took 120s$/u, "the budget line names the wall");
  assert.match(report.lines.join("\n"), /42\.5s\s+tests\/slow\.test\.mjs/u, "the slowest suite is named with its measured cost");
  assert.ok(
    report.lines.indexOf("  42.5s  tests/slow.test.mjs") < report.lines.indexOf("  18.3s  packages/agentic-workflow/test/mid.test.mjs"),
    "slowest first",
  );
  assert.equal(report.rows[0].suite, "tests/slow.test.mjs");
});

test("a run past the wall is flagged over, and the report names at most the declared tail", () => {
  const costs = new Map(Array.from({ length: WALL_REPORT_TOP + 5 }, (_, index) => [`scripts/s${index}.test.mjs`, index + 1]));
  const report = wallReport({ costs, seconds: 240 });
  assert.equal(report.over, true, "a run over the 180s wall says so");
  assert.equal(report.rows.length, WALL_REPORT_TOP, "the report is bounded to the declared top tail");
  assert.equal(report.rows[0].cost, WALL_REPORT_TOP + 5, "the slowest suite leads");
});

test("a run with no measured suite cost says so, never inventing a slowest suite", () => {
  const report = wallReport({ costs: new Map(), seconds: 12 });
  assert.equal(report.rows.length, 0);
  assert.match(report.lines.join("\n"), /no per-suite cost lines were measured/u);
});

test("parseSuiteCosts reads the suite runner's own PASS/FAIL cost lines and the last measurement wins", () => {
  const costs = parseSuiteCosts(
    ["PASS tests/a.test.mjs (0.4s)", "PASS packages/agentic-workflow/test/b.test.mjs (12.5s)", "FAIL tests/c.test.mjs (3.0s) — timeout", "not a cost line"].join("\n"),
  );
  assert.equal(costs.get("tests/a.test.mjs"), 0.4);
  assert.equal(costs.get("packages/agentic-workflow/test/b.test.mjs"), 12.5);
  assert.equal(costs.get("tests/c.test.mjs"), 3.0, "a FAIL line still carries the suite's measured cost");
  assert.equal(costs.size, 3);
  const twice = parseSuiteCosts(["PASS tests/a.test.mjs (0.4s)", "PASS tests/a.test.mjs (9.1s)"].join("\n"));
  assert.equal(twice.get("tests/a.test.mjs"), 9.1, "the larger measurement wins");
});

test("the gate's completion path writes the wall report to stderr, never to the receipt stdout", () => {
  const { dir } = ledgerSandbox();
  fs.appendFileSync(path.join(dir, "docs", "workflow", "TIER_COST.md"), "| 2 | 20 |\n");
  const run = gate(["--only", "machine-ledger-commit", "--jobs", "1", "--skip-network", "--repo", dir]);
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stderr, /^wall: budget 180s — this run took \d+s$/mu, "the wall budget line is on stderr");
  assert.doesNotMatch(run.stdout, /^wall: budget/mu, "the machine receipt stdout carries no wall report");
});

/* ------------------------------------------------- gate-level step progress */

test("a gate run announces each dispatched step on stderr with its duration, and stdout keeps only receipts", () => {
  const run = gate(["--only", "version-parity-content", "--jobs", "1", "--skip-network"]);
  assert.equal(run.status, 0, run.stderr);
  // Issue #1125 B: the step's start is one stderr line naming the step...
  assert.match(run.stderr, /^local-gate:.*start version-parity-content \(1\/1\)/mu, "the start line names the step and its position");
  // ...and its completion names the elapsed seconds.
  assert.match(run.stderr, /^local-gate: done version-parity-content · exit 0 · \d+(\.\d+)?s$/mu, "the done line carries the verdict and the duration");
  // S2/IR12: stderr carries the progress; stdout keeps only the receipts it
  // already printed (the dispatch banner and the step verdict).
  assert.doesNotMatch(run.stdout, /local-gate: start/mu, "the start line never lands on stdout");
  assert.doesNotMatch(run.stdout, /local-gate: done/mu, "the done line never lands on stdout");
  assert.match(run.stdout, /\[1\/1\] version-parity-content/, "the dispatch banner stays on stdout");
});

/* ---------------------------------------- the coverage diet follows the diff */

test("the diet's scope reader answers one-surface for a one-package push range and full-tree otherwise (S1, S2)", () => {
  // The obligation this case covers: the gate step's measurement scope follows
  // the push range's diff — one package surface measures that surface with the
  // baseline citation, anything else answers the full-tree measurement.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "diet-scope-"));
  try {
    fs.mkdirSync(path.join(dir, "packages", "alpha", "src"), { recursive: true });
    fs.mkdirSync(path.join(dir, "packages", "beta", "src"), { recursive: true });
    fs.writeFileSync(path.join(dir, "packages", "alpha", "src", "a.ts"), "// base\n");
    fs.writeFileSync(path.join(dir, "packages", "beta", "src", "b.ts"), "// base\n");
    const git = (args: string[]) => spawnSync("git", [...FIXTURE_IDENTITY, ...args], { cwd: dir, encoding: "utf8" });
    assert.equal(git(["init", "-q", "-b", "main"]).status, 0);
    assert.equal(git(["add", "."]).status, 0);
    assert.equal(git(["commit", "-q", "-m", "base"]).status, 0);
    fs.writeFileSync(path.join(dir, "packages", "alpha", "src", "a.ts"), "// changed\n");
    assert.equal(dietScopeForPush(dir, "HEAD").mode, "one-surface", "one package's diff measures that surface");
    assert.deepEqual(dietScopeForPush(dir, "HEAD").measured, ["packages/alpha"]);
    fs.writeFileSync(path.join(dir, "packages", "beta", "src", "b.ts"), "// changed too\n");
    assert.equal(dietScopeForPush(dir, "HEAD").mode, "full-tree", "a two-surface diff falls back to the whole-tree measurement");
    assert.equal(dietScopeForPush(dir, null).mode, "full-tree", "no push base answers the full-tree measurement");
    assert.equal(dietScopeForPush(dir, "not-a-revision").mode, "full-tree", "a git refusal answers full-tree, fail-closed");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
