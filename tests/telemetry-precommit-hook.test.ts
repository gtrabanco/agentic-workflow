#!/usr/bin/env bun
// test-obligation: protects=scripts/telemetry-precommit-hook.ts obligations=contract,failure-path

/**
 * telemetry-precommit-hook.test.ts — the sibling suite of
 * `scripts/telemetry-precommit-hook.ts` and
 * `packages/agentic-workflow/src/telemetry/hook-install.ts` (issue #1030 S2).
 *
 * The capture net: a per-clone, opt-in `pre-commit` hook that reconstructs the
 * telemetry carriers from Pi's transcripts, stages exactly the two carriers into
 * the in-flight commit, silently no-ops when the stores are current, and never
 * blocks a commit on a reconstructor failure (stderr report, exit 0).
 *
 * Every case drives the hook's own pure helpers against a throwaway checkout —
 * no real transcript store is read and no real commit is created outside the
 * fixture.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

import {
  HOOK_MARKER,
  TELEMETRY_CARRIERS,
  installPreCommitHook,
  preCommitHookBody,
  stageCarriers,
} from "../scripts/telemetry-precommit-hook.ts";

/** The per-invocation identity the git-config-writes gate (#514) requires (`-c`, never `git config`). */
const FIXTURE_IDENTITY = ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.test"];

/* --------------------------------------------------------------- fixtures */

function sandbox(): { parent: string; dir: string; cleanup: () => void } {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), "telemetry-precommit-"));
  const dir = path.join(parent, "repo");
  fs.mkdirSync(dir, { recursive: true });
  return { parent, dir, cleanup: () => fs.rmSync(parent, { recursive: true, force: true }) };
}

/* ------------------------------------------------------------------ cases */

test("the hook body is a bash script that carries the install marker and never blocks a commit", () => {
  const body = preCommitHookBody();
  assert.ok(body.startsWith("#!"), "the hook body starts with a shebang");
  assert.ok(body.includes(HOOK_MARKER), "the body names the install marker the installer writes");
  assert.ok(/reconstruct\s+write/.test(body), "the body runs the reconstructor's write operation");
  assert.ok(body.includes("exit 0"), "the hook always exits 0 — telemetry is best-effort, never a gate");
});

test("the hook stages exactly the two telemetry carriers (the auto zone)", () => {
  // Both carriers are the `auto` zone: the session-store re-classification
  // (owner decision 2026-12-25) put the session JSONL inside the change's own
  // scope — the telemetry a change produces is part of that change.
  assert.deepEqual([...TELEMETRY_CARRIERS].sort(), [
    ".pi/.telemetry/sessions.jsonl",
    "docs/workflow/TIER_COST.md",
  ]);
});

test("stageCarriers stages only the carriers that changed, leaving an unrelated staged file in the index", () => {
  const fixture = sandbox();
  try {
    const git = (args: string[]): { status: number | null; stdout: string; stderr: string } => {
      const r = Bun.spawnSync(["git", "-C", fixture.dir, ...FIXTURE_IDENTITY, ...args], { stderr: "pipe", stdout: "pipe" });
      return { status: r.exitCode, stdout: r.stdout.toString(), stderr: r.stderr.toString() };
    };
    git(["init", "-q", "-b", "main"]);
    fs.writeFileSync(path.join(fixture.dir, "unrelated.txt"), "x\n");
    git(["add", "unrelated.txt"]);
    fs.mkdirSync(path.join(fixture.dir, "docs", "workflow"), { recursive: true });
    fs.mkdirSync(path.join(fixture.dir, ".pi", ".telemetry"), { recursive: true });
    // Only the ledger changed; the JSONL is absent. The ledger is on disk but
    // not yet added — stageCarriers is the one that stages it.
    fs.writeFileSync(path.join(fixture.dir, "docs", "workflow", "TIER_COST.md"), "| row |\n");
    const staged = stageCarriers(fixture.dir);
    assert.deepEqual(staged.staged, ["docs/workflow/TIER_COST.md"], "only the changed carrier is staged");
    assert.equal(fs.existsSync(path.join(fixture.dir, ".pi", ".telemetry", "sessions.jsonl")), false);
    // The unrelated file stayed where the caller put it — the hook never unstages.
    const status = git(["status", "--porcelain"]).stdout;
    assert.match(status, /A\s+unrelated\.txt/, "the hook never touches another staged file");
    assert.match(status, /A\s+docs\/workflow\/TIER_COST\.md/, "the changed carrier is now staged");
  } finally {
    fixture.cleanup();
  }
});

test("stageCarriers reports an honest no-op when neither carrier changed", () => {
  const fixture = sandbox();
  try {
    const git = (args: string[]): void => {
      Bun.spawnSync(["git", "-C", fixture.dir, ...FIXTURE_IDENTITY, ...args], { stderr: "pipe", stdout: "pipe" });
    };
    git(["init", "-q", "-b", "main"]);
    fs.writeFileSync(path.join(fixture.dir, "keep.txt"), "k\n");
    git(["add", "keep.txt"]);
    git(["commit", "-q", "-m", "seed"]);
    const staged = stageCarriers(fixture.dir);
    assert.deepEqual(staged.staged, [], "a clean store stages nothing");
  } finally {
    fixture.cleanup();
  }
});

test("installPreCommitHook writes an executable hook carrying the marker and is idempotent", () => {
  const fixture = sandbox();
  try {
    const setup = Bun.spawnSync(["git", "-C", fixture.dir, "init", "-q", "-b", "main"], { stderr: "pipe", stdout: "pipe" });
    assert.equal(setup.exitCode, 0, setup.stderr.toString());
    const first = installPreCommitHook(fixture.dir);
    assert.equal(first.status, "installed");
    const hookPath = path.join(fixture.dir, ".git", "hooks", "pre-commit");
    const body = fs.readFileSync(hookPath, "utf8");
    assert.ok(body.includes(HOOK_MARKER));
    assert.equal(fs.statSync(hookPath).mode & 0o111, 0o111, "the hook is executable");
    const second = installPreCommitHook(fixture.dir);
    assert.equal(second.status, "unchanged", "a second install is a no-op");
  } finally {
    fixture.cleanup();
  }
});

test("installPreCommitHook refuses to overwrite a foreign hook without --force, and replaces it with it", () => {
  const fixture = sandbox();
  try {
    Bun.spawnSync(["git", "-C", fixture.dir, "init", "-q", "-b", "main"], { stderr: "pipe", stdout: "pipe" });
    const hookPath = path.join(fixture.dir, ".git", "hooks", "pre-commit");
    fs.mkdirSync(path.dirname(hookPath), { recursive: true });
    fs.writeFileSync(hookPath, "#!/usr/bin/env bash\necho foreign\n");
    assert.throws(() => installPreCommitHook(fixture.dir), /not this hook/);
    assert.ok(!fs.readFileSync(hookPath, "utf8").includes(HOOK_MARKER), "the foreign hook is untouched");
    const forced = installPreCommitHook(fixture.dir, { force: true });
    assert.equal(forced.status, "replaced");
    assert.ok(fs.readFileSync(hookPath, "utf8").includes(HOOK_MARKER));
  } finally {
    fixture.cleanup();
  }
});

test("installPreCommitHook writes the narrow JSONL gitignore exception once", () => {
  const fixture = sandbox();
  try {
    Bun.spawnSync(["git", "-C", fixture.dir, "init", "-q", "-b", "main"], { stderr: "pipe", stdout: "pipe" });
    fs.writeFileSync(path.join(fixture.dir, ".gitignore"), ".pi/.telemetry/\n");
    const receipt = installPreCommitHook(fixture.dir);
    assert.equal(receipt.gitignore.status, "added");
    const text = fs.readFileSync(path.join(fixture.dir, ".gitignore"), "utf8");
    assert.match(text, /^!\.pi\/\.telemetry\/sessions\.jsonl$/m, "the exception line lands");
    assert.match(text, /^# 1030:/m, "the explanation names the unit");
    const again = installPreCommitHook(fixture.dir);
    assert.equal(again.gitignore.status, "present", "a second run adds nothing");
    assert.equal(fs.readFileSync(path.join(fixture.dir, ".gitignore"), "utf8"), text);
  } finally {
    fixture.cleanup();
  }
});

test("AC9: a reconstructor failure inside the hook reports to stderr and the commit proceeds", () => {
  const fixture = sandbox();
  try {
    const git = (args: string[]): void => {
      Bun.spawnSync(["git", "-C", fixture.dir, ...FIXTURE_IDENTITY, ...args], { stderr: "pipe", stdout: "pipe" });
    };
    git(["init", "-q", "-b", "main"]);
    fs.writeFileSync(path.join(fixture.dir, "keep.txt"), "k\n");
    git(["add", "keep.txt"]);
    git(["commit", "-q", "-m", "seed"]);
    const hookPath = path.join(fixture.dir, ".git", "hooks", "pre-commit");
    fs.mkdirSync(path.dirname(hookPath), { recursive: true });
    fs.writeFileSync(hookPath, preCommitHookBody(), { mode: 0o755 });
    // Point the hook at a stub crate entry that exits nonzero: the reconstructor failed.
    fs.mkdirSync(path.join(fixture.dir, "packages", "agentic-workflow", "bin"), { recursive: true });
    fs.writeFileSync(
      path.join(fixture.dir, "packages", "agentic-workflow", "bin", "agentic-workflow.ts"),
      "process.stderr.write('reconstruct boom\\n'); process.exit(2);\n",
    );
    fs.writeFileSync(path.join(fixture.dir, "next.txt"), "n\n");
    git(["add", "next.txt"]);
    const committed = Bun.spawnSync(["git", "-C", fixture.dir, "commit", "-q", "-m", "next"], { stderr: "pipe", stdout: "pipe" });
    assert.equal(committed.exitCode, 0, "the commit proceeds despite the reconstructor failure");
    assert.match(committed.stderr.toString(), /reconstructor|telemetry pre-commit/, "the failure is reported to stderr");
  } finally {
    fixture.cleanup();
  }
});

test("AC2/AC3: the installed hook stages its own carriers into the commit, and a second commit stages nothing new", () => {
  const fixture = sandbox();
  try {
    const git = (args: string[]): { exitCode: number | null; stdout: string; stderr: string } => {
      const r = Bun.spawnSync(["git", "-C", fixture.dir, "-c", "user.email=fixture@example.test", "-c", "user.name=Fixture", ...args], { stderr: "pipe", stdout: "pipe" });
      return { exitCode: r.exitCode, stdout: r.stdout.toString(), stderr: r.stderr.toString() };
    };
    git(["init", "-q", "-b", "main"]);
    fs.writeFileSync(path.join(fixture.dir, "keep.txt"), "k\n");
    git(["add", "keep.txt"]);
    git(["commit", "-q", "-m", "seed"]);
    fs.mkdirSync(path.join(fixture.dir, "packages", "agentic-workflow", "bin"), { recursive: true });
    // A stub reconstructor: writes both carriers once, reports added:1, then on a
    // later run reports added:0 and rewrites nothing (its own dedup guard).
    const marker = path.join(fixture.dir, ".reconstructed");
    fs.writeFileSync(
      path.join(fixture.dir, "packages", "agentic-workflow", "bin", "agentic-workflow.ts"),
      `import fs from "node:fs";
const marker = ${JSON.stringify(marker)};
if (fs.existsSync(marker)) { process.stdout.write(JSON.stringify({ jsonl: { added: 0 }, ledger: { added: 0 } })); process.exit(0); }
fs.writeFileSync(".pi/.telemetry/sessions.jsonl", '{"s":1}\\n');
fs.writeFileSync("docs/workflow/TIER_COST.md", "| row |\\n");
fs.writeFileSync(marker, "1");
process.stdout.write(JSON.stringify({ jsonl: { added: 1 }, ledger: { added: 1 } }));
`,
    );
    fs.mkdirSync(path.join(fixture.dir, "docs", "workflow"), { recursive: true });
    fs.mkdirSync(path.join(fixture.dir, ".pi", ".telemetry"), { recursive: true });
    const hookPath = path.join(fixture.dir, ".git", "hooks", "pre-commit");
    fs.mkdirSync(path.dirname(hookPath), { recursive: true });
    fs.writeFileSync(hookPath, preCommitHookBody(), { mode: 0o755 });
    // A clean index with no staged carriers: the hook stages them itself.
    fs.writeFileSync(path.join(fixture.dir, "next.txt"), "n\n");
    git(["add", "next.txt"]);
    const first = git(["commit", "-q", "-m", "next"]);
    assert.equal(first.exitCode, 0, first.stderr);
    const stat = git(["show", "--stat", "--oneline", "HEAD"]).stdout;
    assert.match(stat, /docs\/workflow\/TIER_COST\.md/, "the commit carries the ledger carrier");
    assert.match(stat, /\.pi\/\.telemetry\/sessions\.jsonl/, "the commit carries the JSONL carrier (session-store, zone auto)");
    const sizeAfterFirst = fs.readFileSync(path.join(fixture.dir, ".pi", ".telemetry", "sessions.jsonl"), "utf8").split("\n").length;
    // A second commit with no new work: the hook runs, the reconstructor says
    // added:0, and nothing new is staged — the JSONL gains no duplicate row.
    fs.writeFileSync(path.join(fixture.dir, "later.txt"), "l\n");
    git(["add", "later.txt"]);
    const second = git(["commit", "-q", "-m", "later"]);
    assert.equal(second.exitCode, 0, second.stderr);
    const sizeAfterSecond = fs.readFileSync(path.join(fixture.dir, ".pi", ".telemetry", "sessions.jsonl"), "utf8").split("\n").length;
    assert.equal(sizeAfterSecond, sizeAfterFirst, "no duplicate row is appended on a second commit");
    const secondStat = git(["show", "--stat", "--oneline", "HEAD"]).stdout;
    assert.doesNotMatch(secondStat, /sessions\.jsonl/, "the second commit carries no fresh JSONL delta");
  } finally {
    fixture.cleanup();
  }
});

/* --------------------------------------------- #1129: nested re-entry refusal */

/** A checkout with the hook installed, two carriers initialized, and a stub
 *  reconstructor whose every invocation appends one line to `runs.log`. The
 *  `--mark` argument lets a case count the hook's own invocations. */
function reentryFixture(): { parent: string; dir: string; hookPath: string; runsLog: string; cleanup: () => void } {
  const fixture = sandbox();
  const git = (args: string[]): void => {
    Bun.spawnSync(["git", "-C", fixture.dir, ...FIXTURE_IDENTITY, ...args], { stderr: "pipe", stdout: "pipe" });
  };
  git(["init", "-q", "-b", "main"]);
  fs.writeFileSync(path.join(fixture.dir, "keep.txt"), "k\n");
  git(["add", "keep.txt"]);
  git(["commit", "-q", "-m", "seed"]);
  fs.mkdirSync(path.join(fixture.dir, "packages", "agentic-workflow", "bin"), { recursive: true });
  const runsLog = path.join(fixture.dir, ".runs.log");
  fs.writeFileSync(
    path.join(fixture.dir, "packages", "agentic-workflow", "bin", "agentic-workflow.ts"),
    `import fs from "node:fs";
fs.appendFileSync(".runs.log", "run\\n");
process.stdout.write(JSON.stringify({ jsonl: { added: 0 }, ledger: { added: 0 } }));
`,
  );
  fs.mkdirSync(path.join(fixture.dir, "docs", "workflow"), { recursive: true });
  fs.mkdirSync(path.join(fixture.dir, ".pi", ".telemetry"), { recursive: true });
  const hookPath = path.join(fixture.dir, ".git", "hooks", "pre-commit");
  fs.mkdirSync(path.dirname(hookPath), { recursive: true });
  fs.writeFileSync(hookPath, preCommitHookBody(), { mode: 0o755 });
  return { parent: fixture.parent, dir: fixture.dir, hookPath, runsLog, cleanup: fixture.cleanup };
}

test("#1129 hook: a nested re-entry refuses to run the reconstructor a second time", () => {
  const fixture = reentryFixture();
  try {
    const git = (args: string[]): { exitCode: number | null; stdout: string; stderr: string } => {
      const r = Bun.spawnSync(["git", "-C", fixture.dir, ...FIXTURE_IDENTITY, ...args], { stderr: "pipe", stdout: "pipe" });
      return { exitCode: r.exitCode, stdout: r.stdout.toString(), stderr: r.stderr.toString() };
    };
    // First commit: hook runs, marker is written beside the hook, cleaned after.
    fs.writeFileSync(path.join(fixture.dir, "outer.txt"), "o\n");
    git(["add", "outer.txt"]);
    const outer = git(["commit", "-q", "-m", "outer"]);
    assert.equal(outer.exitCode, 0, outer.stderr);
    const afterFirst = fs.readFileSync(fixture.runsLog, "utf8").split("\n").filter(Boolean).length;
    assert.equal(afterFirst, 1, "the first invocation ran the reconstructor exactly once");
    // The hook exits 0 and leaves no marker behind: a normal commit is never
    // silenced for the next one.
    assert.equal(fs.existsSync(`${fixture.hookPath}.in-flight`), false, "the in-flight marker is cleared after the run");

    // Simulate a nested re-entry: the marker exists when a second commit runs
    // (the shape a commit nested inside the hook's own reconstructor takes).
    fs.writeFileSync(`${fixture.hookPath}.in-flight`, "1\n");
    fs.writeFileSync(path.join(fixture.dir, "inner.txt"), "i\n");
    git(["add", "inner.txt"]);
    const nested = git(["commit", "-q", "-m", "inner"]);
    assert.equal(nested.exitCode, 0, "a nested hook never blocks the commit either");
    const afterSecond = fs.readFileSync(fixture.runsLog, "utf8").split("\n").filter(Boolean).length;
    assert.equal(afterSecond, 1, "the nested re-entry refused to run the reconstructor again");
    assert.match(nested.stderr, /in-flight|already running|re-entry|nested/i, "the refusal is reported on stderr");
  } finally {
    fixture.cleanup();
  }
});

test("#1129 hook: the re-entry guard lives beside the hook and carries a best-effort timestamp", () => {
  const fixture = reentryFixture();
  try {
    const body = fs.readFileSync(fixture.hookPath, "utf8");
    assert.match(body, /in-flight/, "the hook body names the lock-adjacent guard file");
    // A stale marker (older than the hook's own patience window) is cleared
    // rather than silencing the capture net forever.
    const marker = `${fixture.hookPath}.in-flight`;
    fs.writeFileSync(marker, "1\n");
    const old = new Date(Date.now() - 10 * 60 * 1000);
    fs.utimesSync(marker, old, old);
    const git = (args: string[]): { exitCode: number | null; stderr: string } => {
      const r = Bun.spawnSync(["git", "-C", fixture.dir, ...FIXTURE_IDENTITY, ...args], { stderr: "pipe", stdout: "pipe" });
      return { exitCode: r.exitCode, stderr: r.stderr.toString() };
    };
    fs.writeFileSync(path.join(fixture.dir, "after-stale.txt"), "s\n");
    git(["add", "after-stale.txt"]);
    const resumed = git(["commit", "-q", "-m", "after-stale"]);
    assert.equal(resumed.exitCode, 0, resumed.stderr);
    const runs = fs.readFileSync(fixture.runsLog, "utf8").split("\n").filter(Boolean).length;
    assert.equal(runs, 1, "a stale in-flight marker is treated as dead, not as a live refusal");
  } finally {
    fixture.cleanup();
  }
});
