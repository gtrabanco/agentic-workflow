#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/path-policy.ts obligations=contract,failure-path

/**
 * Feature 60 — repo-root discipline suite for the Tier 1 path-protection gate
 * (AC-02, AC-05, and the P1 dev-scenario pins).
 *
 * Every case drives `packages/agentic-workflow/bin/path-guard.ts` end to end
 * over a throwaway git fixture repo: the CLI exit codes and fixed block, the
 * closed-reason closure, the no-auto-approval negative case, the
 * policy-config-always-protected case, and the `path-guard:two-runs` /
 * `path-guard:committed-range` / `path-guard:freeze-boundary` /
 * `path-guard:missing-approval` / `path-guard:unmatched-record` scenarios.
 */

import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

import { PATH_GUARD_REASONS, PATH_GLOB_MAX_LENGTH, parsePathPolicy, pathMatchesGlob } from "../src/path-policy.ts";
import { FOLD_DEGRADED_REASONS, foldPhaseFor } from "../src/path-guard.ts";
import { REPAIR_ROUTES } from "../src/repair-receipt/index.ts";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const CLI = path.join(repoRoot, "packages/agentic-workflow/bin/path-guard.ts");
const UNIT = "docs/features/60-path-protection-guards";
const GIT_CONFIG = ["-c", "user.email=t@example.com", "-c", "user.name=test", "-c", "commit.gpgsign=false"];

const DIRS = new Set<string>();
after(() => {
  for (const dir of DIRS) fs.rmSync(dir, { recursive: true, force: true });
});

function git(dir: string, ...args: string[]): string {
  return execFileSync("git", [...GIT_CONFIG, "-C", dir, ...args], { encoding: "utf8" }).trimEnd();
}

function commit(dir: string, rel: string, content: string): void {
  const target = path.join(dir, rel);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content);
  git(dir, "add", rel);
  git(dir, "commit", "-q", "-m", `add ${rel}`);
}

interface DeclarationOptions {
  freezeAfter?: string;
  rows?: string[];
}

function declaration({ freezeAfter = "P4", rows = [] }: DeclarationOptions = {}): string {
  const body = rows.length > 0 ? rows.join("\n") : "created | tests/** | the declared test set";
  return `\`\`\`text\npath-protection-plan@1\nfreeze-after: ${freezeAfter}\nkind | path | justification\n${body}\n\`\`\`\n`;
}

function recordsBlock(rows: string[]): string {
  return `\`\`\`text\npath-protection-records@1\nkind | paths | phase | date | authority | justification\n${rows.join("\n")}\n\`\`\`\n`;
}

/** A throwaway repo with a committed unit declaration and optional policy config. */
interface FixtureOptions extends DeclarationOptions {
  config?: string;
}

function fixture(name: string, { freezeAfter = "P4", rows = [], config = undefined }: FixtureOptions = {}): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `path-guard-disc-${name}-`));
  DIRS.add(dir);
  git(dir, "init", "-q", "-b", "feat/unit");
  commit(dir, "README.md", "base\n");
  commit(dir, `${UNIT}/PLAN.md`, declaration({ freezeAfter, rows }));
  if (config !== undefined) commit(dir, ".agentic-workflow/path-policy.json", config);
  return dir;
}

function run(dir: string, args: string[], { unit = UNIT }: { unit?: string } = {}): { code: number | null; stdout: string; stderr: string } {
  const result = spawnSync(process.execPath, [CLI, "--unit", unit, ...args], { cwd: dir, encoding: "utf8" });
  return { code: result.status, stdout: result.stdout, stderr: result.stderr };
}

function reasonOf(stdout: string): string | undefined {
  return /^PATH-GUARD \w+ — (\S+)$/m.exec(stdout)?.[1];
}

/* ------------------------------------------------------------- exit codes */

test("a clean tree exits 0 with the fixed pass block", () => {
  const dir = fixture("clean");
  const result = run(dir, ["--phase", "P1"]);
  assert.equal(result.code, 0, result.stderr);
  assert.equal(reasonOf(result.stdout), "clean");
  assert.match(result.stdout, /^offenders: none$/m);
  assert.match(result.stdout, /^phase: P1 · freeze-after: P4 · checked: 0$/m);
  assert.match(result.stdout, /DEGRADED — missing-config: shipped defaults in force/);
});

test("a dirty protected modification exits 1 with a closed reason", () => {
  const dir = fixture("dirty");
  commit(dir, "tests/a.mjs", "v1\n");
  fs.writeFileSync(path.join(dir, "tests/a.mjs"), "v2\n");
  const result = run(dir, ["--phase", "P1"]);
  assert.equal(result.code, 1);
  assert.equal(reasonOf(result.stdout), "protected-modification");
  assert.equal(PATH_GUARD_REASONS.includes(reasonOf(result.stdout)!), true);
  assert.match(result.stdout, /^offenders: tests\/a\.mjs:modify:protected-modification$/m);
});

test("the same change passes once a justification record exists", () => {
  const dir = fixture("justified");
  commit(dir, "tests/a.mjs", "v1\n");
  fs.writeFileSync(path.join(dir, "tests/a.mjs"), "v2\n");
  commit(dir, `${UNIT}/decisions.md`, recordsBlock([
    "justification | tests/a.mjs | P1 | 2026-09-18 | execute-phase | the expectation changed",
  ]));
  const result = run(dir, ["--phase", "P1"]);
  assert.equal(result.code, 0, result.stderr);
  assert.equal(reasonOf(result.stdout), "justified");
});

/* --------------------------------------------------------------- scenarios */

test("path-guard:committed-range — a committed protected modification fails at the checkpoint", () => {
  const dir = fixture("range");
  commit(dir, "tests/a.mjs", "v1\n");
  const base = git(dir, "rev-parse", "HEAD");
  commit(dir, "tests/a.mjs", "v2\n");
  const failed = run(dir, ["--phase", "P1", "--base", base]);
  assert.equal(failed.code, 1);
  assert.equal(reasonOf(failed.stdout), "protected-modification");
  assert.match(failed.stdout, /checked: 1$/m);

  fs.writeFileSync(path.join(dir, `${UNIT}/decisions.md`), recordsBlock([
    "justification | tests/a.mjs | P1 | 2026-09-18 | execute-phase | committed under justification",
  ]));
  const passed = run(dir, ["--phase", "P1", "--base", base]);
  assert.equal(passed.code, 0, passed.stderr);
  assert.equal(reasonOf(passed.stdout), "justified");
});

test("path-guard:two-runs — two runs are byte-identical and mutate nothing", () => {
  const dir = fixture("two-runs");
  commit(dir, "tests/a.mjs", "v1\n");
  fs.writeFileSync(path.join(dir, "tests/a.mjs"), "v2\n");
  const before = git(dir, "status", "--porcelain", "--untracked-files=all");
  const first = run(dir, ["--phase", "P1"]);
  const second = run(dir, ["--phase", "P1"]);
  const after = git(dir, "status", "--porcelain", "--untracked-files=all");
  assert.equal(first.stdout, second.stdout);
  assert.equal(first.code, second.code);
  assert.equal(after, before);
});

test("path-guard:unknown-base — an unresolvable --base fails closed, never reads as an empty diff (F5)", () => {
  const dir = fixture("unknown-base");
  commit(dir, "tests/a.mjs", "v1\n");
  fs.writeFileSync(path.join(dir, "tests/a.mjs"), "v2\n");
  const result = run(dir, ["--phase", "P1", "--base", "no-such-ref-xyz"]);
  assert.equal(result.code, 2, "an unknown base is a usage error, not a silent pass");
  assert.match(result.stderr, /unknown base ref: no-such-ref-xyz/);
  assert.doesNotMatch(result.stdout, /PATH-GUARD pass/);
});

test("path-guard:ref-injection — a `--base` beginning with `-` never reaches git's option parser (F6)", () => {
  const dir = fixture("ref-injection");
  commit(dir, "tests/a.mjs", "v1\n");
  fs.writeFileSync(path.join(dir, "tests/a.mjs"), "v2\n");
  const target = path.join(dir, "injected-output");
  const result = run(dir, ["--phase", "P1", "--base", `--output=${target}`]);
  assert.equal(result.code, 2);
  assert.equal(fs.existsSync(target), false, "git must not have written the injected output file");
});

test("path-guard:malformed-config — shipped defaults stay in force and the fallback is reported", () => {
  const dir = fixture("malformed", { config: "{ not json" });
  const result = run(dir, ["--phase", "P1"]);
  assert.equal(result.code, 0, result.stderr);
  assert.equal(reasonOf(result.stdout), "clean");
  assert.match(result.stdout, /DEGRADED — malformed-config: shipped defaults in force/);
});

test("path-guard:missing-approval — post-freeze needs the recorded owner approval", () => {
  const dir = fixture("approval", { freezeAfter: "P1" });
  commit(dir, "tests/a.mjs", "v1\n");
  fs.writeFileSync(path.join(dir, "tests/a.mjs"), "v2\n");
  fs.writeFileSync(path.join(dir, `${UNIT}/decisions.md`), recordsBlock([
    "justification | tests/a.mjs | P2 | 2026-09-18 | execute-phase | justified post-freeze",
  ]));
  const failed = run(dir, ["--phase", "P2"]);
  assert.equal(failed.code, 1);
  assert.equal(reasonOf(failed.stdout), "approval-required");

  fs.writeFileSync(path.join(dir, `${UNIT}/decisions.md`), recordsBlock([
    "justification | tests/a.mjs | P2 | 2026-09-18 | execute-phase | justified post-freeze",
    "approval | tests/a.mjs | P2 | 2026-09-18 | human-owner | owner approved the change",
  ]));
  const passed = run(dir, ["--phase", "P2"]);
  assert.equal(passed.code, 0, passed.stderr);
  assert.equal(reasonOf(passed.stdout), "approved");
});

test("path-guard:freeze-boundary — the requirement flips at the declared phase", () => {
  const dir = fixture("boundary", { freezeAfter: "P1" });
  commit(dir, "tests/a.mjs", "v1\n");
  fs.writeFileSync(path.join(dir, "tests/a.mjs"), "v2\n");
  fs.writeFileSync(path.join(dir, `${UNIT}/decisions.md`), recordsBlock([
    "justification | tests/a.mjs | P1 | 2026-09-18 | execute-phase | at the boundary",
  ]));
  const atBoundary = run(dir, ["--phase", "P1"]);
  assert.equal(atBoundary.code, 0, atBoundary.stderr);
  assert.equal(reasonOf(atBoundary.stdout), "justified");

  fs.writeFileSync(path.join(dir, `${UNIT}/decisions.md`), recordsBlock([
    "justification | tests/a.mjs | P2 | 2026-09-18 | execute-phase | past the boundary",
  ]));
  const pastBoundary = run(dir, ["--phase", "P2"]);
  assert.equal(pastBoundary.code, 1);
  assert.equal(reasonOf(pastBoundary.stdout), "approval-required");
});

test("path-guard:unmatched-record — a record matching no changed path fails the gate", () => {
  const dir = fixture("unmatched");
  fs.writeFileSync(path.join(dir, `${UNIT}/decisions.md`), recordsBlock([
    "justification | tests/ghost.mjs | P1 | 2026-09-18 | execute-phase | orphan",
  ]));
  const result = run(dir, ["--phase", "P1"]);
  assert.equal(result.code, 1);
  assert.equal(reasonOf(result.stdout), "unmatched-record");
});

test("path-guard:quoted-paths — a committed protected path git would quote is still caught (F17)", () => {
  const dir = fixture("quoted");
  commit(dir, "tests/café-helper.mjs", "v1\n");
  const base = git(dir, "rev-parse", "HEAD");
  commit(dir, "tests/café-helper.mjs", "v2\n");
  const result = run(dir, ["--phase", "P1", "--base", base]);
  assert.equal(result.code, 1, result.stdout);
  assert.equal(reasonOf(result.stdout), "protected-modification");
  assert.match(result.stdout, /^offenders: tests\/café-helper\.mjs:modify:protected-modification$/m);
});

test("path-guard:worktree-delete — an unstaged deletion is classified delete, not modify (F18)", () => {
  const policy = policyDoc();
  policy.matrix["pre-freeze"].delete = "approval";
  const dir = fixture("worktree-delete", { config: JSON.stringify(policy) });
  commit(dir, "tests/a.mjs", "v1\n");
  fs.rmSync(path.join(dir, "tests/a.mjs"));
  fs.writeFileSync(path.join(dir, `${UNIT}/decisions.md`), recordsBlock([
    "justification | tests/a.mjs | P1 | 2026-09-18 | execute-phase | deleting a protected test",
  ]));
  const result = run(dir, ["--phase", "P1"]);
  assert.equal(result.code, 1, result.stdout);
  assert.equal(reasonOf(result.stdout), "approval-required");
  assert.match(result.stdout, /^offenders: tests\/a\.mjs:delete:approval-required$/m);
});

test("path-guard:unit-containment — a --unit outside the repository is refused (F22)", () => {
  const dir = fixture("unit-containment");
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), "path-guard-evil-"));
  DIRS.add(outside);
  fs.writeFileSync(path.join(outside, "PLAN.md"), declaration());
  const result = run(dir, ["--phase", "P1"], { unit: path.relative(dir, outside) });
  assert.equal(result.code, 2);
  assert.match(result.stderr, /--unit must be a directory inside the repository/);
  assert.doesNotMatch(result.stdout, /PATH-GUARD pass/);
});

test("path-guard:malformed-config-detail — the parse message is carried into the degradation (F24)", () => {
  const dir = fixture("malformed-detail", { config: "{ not json" });
  const result = run(dir, ["--phase", "P1"]);
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout, /^DEGRADED — malformed-config: shipped defaults in force — .+$/m);
});

test("path-guard:glob-linear — a star-chain glob matches in bounded time (F20)", () => {
  const starred = "a*a*a*a*a*a*a*a*a*a*a*a*a*b";
  const started = Date.now();
  assert.equal(pathMatchesGlob(`${'a'.repeat(40)}c`, starred), false);
  assert.equal(pathMatchesGlob(`a${'a'.repeat(40)}b`, starred), true);
  assert.ok(Date.now() - started < 500, "the matcher must not backtrack exponentially");
});

test("path-guard:typechange — a committed typechange of a protected path is caught (F25)", () => {
  const dir = fixture("typechange");
  commit(dir, "tests/a.mjs", "v1\n");
  const base = git(dir, "rev-parse", "HEAD");
  fs.rmSync(path.join(dir, "tests/a.mjs"));
  fs.symlinkSync("../README.md", path.join(dir, "tests/a.mjs"));
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", "typechange the protected file");
  const result = run(dir, ["--phase", "P1", "--base", base]);
  assert.equal(result.code, 1, result.stdout + result.stderr);
  assert.equal(reasonOf(result.stdout), "protected-modification");
  assert.match(result.stdout, /^offenders: tests\/a\.mjs:modify:protected-modification$/m);
});

test("path-guard:unit-symlink — an in-repo symlink to an out-of-root unit is refused (F26)", () => {
  const dir = fixture("unit-symlink");
  commit(dir, "tests/a.mjs", "v1\n");
  fs.writeFileSync(path.join(dir, "tests/a.mjs"), "v2\n");
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), "path-guard-evil-link-"));
  DIRS.add(outside);
  fs.writeFileSync(path.join(outside, "PLAN.md"), declaration());
  fs.writeFileSync(path.join(outside, "decisions.md"), recordsBlock([
    "justification | tests/a.mjs | P1 | 2026-09-18 | execute-phase | fabricated",
  ]));
  fs.symlinkSync(outside, path.join(dir, "docs", "features", "evillink"));
  const result = run(dir, ["--phase", "P1"], { unit: "docs/features/evillink" });
  assert.equal(result.code, 2, result.stdout + result.stderr);
  assert.match(result.stderr, /--unit must be a directory inside the repository/);
  assert.doesNotMatch(result.stdout, /PATH-GUARD pass/);
});

test("path-guard:glob-bound — an oversized policy glob is rejected as malformed-config, never matched (F29)", () => {
  const doc = policyDoc();
  doc.classes.tests.globs.push("a".repeat(PATH_GLOB_MAX_LENGTH + 1));
  const parsed = parsePathPolicy(JSON.stringify(doc));
  assert.equal(parsed.ok, false, "the reader must refuse a glob over the bound");
  assert.match(parsed.message, /bound/);

  const dir = fixture("glob-bound", { config: JSON.stringify(doc) });
  const result = run(dir, ["--phase", "P1"]);
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout, /DEGRADED — malformed-config: shipped defaults in force/);
  assert.equal(reasonOf(result.stdout), "clean");
});

/* ---------------------------------------------------------- safety invariants */

test("no auto-approval: a non-owner approval row is malformed, never honored", () => {
  const dir = fixture("no-auto-approval", { freezeAfter: "P1" });
  commit(dir, "tests/a.mjs", "v1\n");
  fs.writeFileSync(path.join(dir, "tests/a.mjs"), "v2\n");
  fs.writeFileSync(path.join(dir, `${UNIT}/decisions.md`), recordsBlock([
    "justification | tests/a.mjs | P2 | 2026-09-18 | execute-phase | justified",
    "approval | tests/a.mjs | P2 | 2026-09-18 | execute-phase | agent self-approves",
  ]));
  const result = run(dir, ["--phase", "P2"]);
  assert.equal(result.code, 1);
  assert.equal(reasonOf(result.stdout), "malformed-declaration");
});

test("the policy config is protected at all times, in every phase", () => {
  const dir = fixture("policy-config", { config: JSON.stringify(policyDoc()) });
  for (const phase of ["P1", "P9"]) {
    fs.writeFileSync(path.join(dir, ".agentic-workflow/path-policy.json"), JSON.stringify(policyDoc({ extraGlob: true })));
    const failed = run(dir, ["--phase", phase]);
    assert.equal(failed.code, 1, `phase ${phase} must protect the policy`);
    assert.equal(reasonOf(failed.stdout), "protected-modification");

    fs.writeFileSync(path.join(dir, `${UNIT}/decisions.md`), recordsBlock([
      `justification | .agentic-workflow/path-policy.json | ${phase} | 2026-09-18 | execute-phase | policy edit`,
      `approval | .agentic-workflow/path-policy.json | ${phase} | 2026-09-18 | human-owner | owner approved`,
    ]));
    const passed = run(dir, ["--phase", phase]);
    assert.equal(passed.code, 0, passed.stderr);
    assert.equal(reasonOf(passed.stdout), "approved");
  }
});

/* --------------------------------------------- fold-findings checkpoint (880) */

/** The fold's contract, read as text: the block below is what the gate parses. */
function foldProcessText(): string {
  return fs.readFileSync(path.join(repoRoot, "skills", "fold-findings", "references", "FOLD_PROCESS.md"), "utf8");
}

/** The `fold-path-checkpoint@1` block's body lines, or null when it is absent. */
function foldCheckpointBlock(text: string): string[] | null {
  const marker = "fold-path-checkpoint@1";
  const at = text.indexOf(marker);
  if (at === -1) return null;
  const close = text.indexOf("```", at);
  if (close === -1) return null;
  return text.slice(at + marker.length, close).split("\n").map((line: string) => line.trim()).filter((line: string) => line !== "");
}

test("fold-path-checkpoint — the fold's contract declares the checkpoint, its phase meaning and the total reason map", () => {
  const body = foldCheckpointBlock(foldProcessText());
  assert.ok(body, "FOLD_PROCESS.md declares a fold-path-checkpoint@1 block");

  // The invocation: the unit dir, the fold's phase label and the batch's own base.
  const checkpoint = body.find((line: string) => line.startsWith("# checkpoint:"));
  assert.ok(checkpoint, "the block names the checkpoint invocation");
  for (const token of ["path-guard", "--unit <unit-dir>", "--phase <P<n>>", "--base <batch base>"]) {
    assert.ok(checkpoint.includes(token), `the checkpoint invocation carries ${token}`);
  }

  // One declared meaning for the label, so two runs over one batch agree.
  const phaseRule = body.find((line: string) => line.startsWith("# phase:"));
  assert.ok(phaseRule, "the block declares what the fold's phase label means");
  assert.match(phaseRule, /last declared phase/, "the label is the unit doc's last declared phase");

  // The reason map is total: every published reason is ordered, and each row's
  // batch cell answers a value the receipt can carry.
  assert.equal(body.filter((line: string) => line.startsWith("reason | batch")).length, 1, "the map opens with its header row");
  const rows = body.filter((line: string) => /^[a-z-]+ \| /.test(line) && !line.startsWith("reason |")).map((line: string) => line.split("|")[0]!.trim());
  assert.deepEqual(rows.sort(), [...PATH_GUARD_REASONS].sort(), "the map orders every published reason exactly once");
  for (const reason of FOLD_DEGRADED_REASONS) {
    const row = body.find((line: string) => line.startsWith(`${reason} |`));
    assert.match(row!, /degraded/, `${reason} degrades the checkpoint, never freezes it`);
  }
  for (const reason of ["protected-modification", "approval-required", "undeclared-test", "unmatched-record"]) {
    const row = body.find((line: string) => line.startsWith(`${reason} |`));
    assert.match(row!, /frozen \(path guard fail\)/, `${reason} freezes the batch`);
    assert.match(row!, /PATH-PROTECTION-ROUTE/, `${reason} names its route`);
  }
  assert.ok(REPAIR_ROUTES.includes("PATH-PROTECTION-ROUTE"), "the route the block names is in the receipt's closed set");
});

test("fold-path-checkpoint — the checkpoint step precedes the flip, and its label is derived, not chosen", () => {
  const text = foldProcessText();
  const checkpointAt = text.indexOf("**Path-protection checkpoint.**");
  const flipAt = text.indexOf("**Persist atomically.**");
  assert.ok(checkpointAt > 0, "the contract names the checkpoint as its own step");
  assert.ok(flipAt > checkpointAt, "the checkpoint runs before a row is flipped or committed");
  assert.match(
    text.slice(checkpointAt, flipAt),
    /last declared phase/,
    "the step states the phase label's one meaning in the fold's own words",
  );
});

test("fold-path-checkpoint — the 859 reproducer answers the fold's own phase label end to end", () => {
  // Unit 859's shape: the plan froze the protected set after P4 and the batch
  // repaired a `**/*.test.*` file while the unit sat at its last declared phase.
  const dir = fixture("fold-859", { freezeAfter: "P4" });
  commit(dir, `${UNIT}/SPEC.md`, [
    "# fix/60-path-protection-guards",
    "",
    "## Tasks",
    "",
    "- P1 — one step",
    "  (Implements: S1)",
    "- P7 — the last step",
    "  (Implements: S1)",
    "",
  ].join("\n"));
  commit(dir, "packages/toy/test/case.test.mjs", "test('a', () => {});\n");
  const base = git(dir, "rev-parse", "HEAD");

  const phase = foldPhaseFor(fs.readFileSync(path.join(dir, UNIT, "SPEC.md"), "utf8"));
  assert.equal(phase, "P7", "the fold passes the unit doc's last declared phase");

  // The batch's repair: a review-mandated assertion repair, post-freeze.
  fs.writeFileSync(path.join(dir, "packages/toy/test/case.test.mjs"), "test('a', () => { assert; });\n");
  const bare = run(dir, ["--phase", phase, "--base", base]);
  assert.equal(bare.code, 1);
  assert.equal(reasonOf(bare.stdout), "protected-modification");

  // The fold writes the justification row itself, with the grammar's authority.
  fs.writeFileSync(path.join(dir, `${UNIT}/decisions.md`), recordsBlock([
    `justification | packages/toy/test/case.test.mjs | ${phase} | 2026-12-08 | execute-phase | the review's assertion is repaired in place`,
  ]));
  const justified = run(dir, ["--phase", phase, "--base", base]);
  assert.equal(justified.code, 1);
  assert.equal(reasonOf(justified.stdout), "approval-required", "post-freeze stops for the human-owner row");

  // The owner authors the approval row; the fold never can (authority validated).
  fs.writeFileSync(path.join(dir, `${UNIT}/decisions.md`), recordsBlock([
    `justification | packages/toy/test/case.test.mjs | ${phase} | 2026-12-08 | execute-phase | the review's assertion is repaired in place`,
    `approval | packages/toy/test/case.test.mjs | ${phase} | 2026-12-08 | human-owner | owner's answer to ask deadbeef: approve the fold`,
  ]));
  const approved = run(dir, ["--phase", phase, "--base", base]);
  assert.equal(approved.code, 0, approved.stderr);
  assert.equal(reasonOf(approved.stdout), "approved");
  assert.match(approved.stdout, /^phase: P7 · freeze-after: P4 · checked: 2$/m);
});

/** A valid full policy document (the shipped shape) with an optional extra glob. */
function policyDoc({ extraGlob = false } = {}) {
  const classes = {
    tests: { globs: ["tests/**"], freeze: true },
    e2e: { globs: ["e2e/**"], freeze: true },
    "test-file": { globs: ["**/*.test.*"], freeze: true },
    fixtures: { globs: ["fixtures/**", "**/fixtures/**"], freeze: true },
    "policy-config": { globs: [".agentic-workflow/path-policy.json"], freeze: false },
  };
  if (extraGlob) classes.tests.globs.push("spec/**");
  return {
    schema: "path-protection-policy@1",
    classes,
    matrix: {
      "pre-freeze": { create: "none", modify: "justification", delete: "justification", rename: "justification" },
      "post-freeze": { create: "justification", modify: "approval", delete: "approval", rename: "approval" },
      always: { create: "approval", modify: "approval", delete: "approval", rename: "approval" },
    },
  };
}
