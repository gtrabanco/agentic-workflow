// test-obligation: protects=packages/agentic-workflow/src/path-guard.ts obligations=contract,failure-path,boundary
//
// Suite for the Tier 1 guard's runner (issue #880): the changed-path reader the
// CLI and the fold's repair receipt share, the fold's phase rule, and the
// pre-commit / post-commit parity the fold's checkpoint is defined over.
//
// The frozen failure is unit 859's leg 9 (`2a2a452e8`, its `F6`): a fold repaired
// a `**/*.test.*` file after the plan's `freeze-after` and no checkpoint ran, so
// the batch left no record and the guard, run by hand, answered
// `protected-modification`. Cases 4–6 are that reproducer.

import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

import {
  FOLD_DEGRADED_REASONS,
  PathGuardRefusal,
  collectChanges,
  foldFreezes,
  foldPhaseFor,
  renderPathGuardBlock,
  runPathGuard,
} from "../src/path-guard.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const CLI = path.join(here, "..", "bin", "path-guard.ts");
const GIT_CONFIG = ["-c", "user.email=t@example.com", "-c", "user.name=test", "-c", "commit.gpgsign=false"];
const TMP: string[] = [];

test.after(() => {
  for (const dir of TMP) rmSync(dir, { recursive: true, force: true });
});

function git(dir: string, ...args: string[]): string {
  return execFileSync("git", [...GIT_CONFIG, "-C", dir, ...args], { encoding: "utf8" }).trimEnd();
}

function repo(name: string): string {
  const dir = mkdtempSync(path.join(os.tmpdir(), `path-guard-run-${name}-`));
  TMP.push(dir);
  execFileSync("git", ["init", "-q", "-b", "feat/unit", dir]);
  execFileSync("git", [...GIT_CONFIG, "-C", dir, "commit", "-q", "--allow-empty", "-m", "base"]);
  return dir;
}

function write(dir: string, rel: string, content: string): void {
  const target = path.join(dir, rel);
  mkdirSync(path.dirname(target), { recursive: true });
  writeFileSync(target, content);
}

function commitAll(dir: string, message: string): string {
  git(dir, "add", "-A");
  git(dir, "commit", "-qm", message);
  return git(dir, "rev-parse", "HEAD");
}

const UNIT = "docs/fix/880-toy-unit";

/** A unit doc: a plan declaration frozen after P4 and phases declared out of order. */
function unitDoc({ freezeAfter = "P4", tasks = ["P1", "P2", "P7", "P4"], body = "" }: { freezeAfter?: string; tasks?: string[]; body?: string } = {}): string {
  const bullets = tasks.map((phase) => `- ${phase} — a phase of the plan (validator: \`true\` exits 0)\n  (Implements: S1)`).join("\n");
  return [
    "# fix/880-toy-unit",
    "",
    "## Tasks",
    "",
    bullets,
    "",
    "## Path protection",
    "",
    "```text",
    "path-protection-plan@1",
    `freeze-after: ${freezeAfter}`,
    "kind | path | justification",
    "created | packages/toy/test/*.test.mjs | the unit's own suite",
    "```",
    body,
    "",
  ].join("\n");
}

function records(rowLines: string[]): string {
  return [
    "```text",
    "path-protection-records@1",
    "kind | paths | phase | date | authority | justification",
    ...rowLines,
    "```",
    "",
  ].join("\n");
}

/** A fixture whose reviewed head carries the unit doc; returns { dir, base, unitDir }. */
function fixture(name: string, { freezeAfter = "P4", tasks, recordsText = null }: { freezeAfter?: string; tasks?: string[]; recordsText?: string | null } = {}): { dir: string; base: string; unitDir: string } {
  const dir = repo(name);
  const unitDir = path.join(dir, UNIT);
  write(dir, `${UNIT}/SPEC.md`, unitDoc({ freezeAfter, tasks }));
  if (recordsText !== null) write(dir, `${UNIT}/decisions.md`, recordsText);
  write(dir, "packages/toy/test/case.test.mjs", "test('a', () => {});\n");
  const base = commitAll(dir, "cut the unit");
  return { dir, base, unitDir };
}

test("the changed-path set unions the dirty tree with the base range and maps each operation", () => {
  const dir = repo("changes");
  write(dir, "packages/toy/test/case.test.mjs", "test('a', () => {});\n");
  write(dir, "packages/toy/test/gone.test.mjs", "test('gone', () => {});\n");
  const base = commitAll(dir, "base files");

  // Dirty tree: one modification and one deletion; then a committed creation.
  write(dir, "packages/toy/test/case.test.mjs", "test('a', () => { assert; });\n");
  rmSyncWorktree(dir, "packages/toy/test/gone.test.mjs");

  const dirty = collectChanges({ root: dir, base });
  const operations = Object.fromEntries(dirty.map((change) => [change.path, change.operation]));
  assert.equal(operations["packages/toy/test/case.test.mjs"], "modify");
  assert.equal(operations["packages/toy/test/gone.test.mjs"], "delete");

  write(dir, "packages/toy/test/new.test.mjs", "test('new', () => {});\n");
  commitAll(dir, "add a case");
  const committed = collectChanges({ root: dir, base });
  assert.equal(
    committed.find((change) => change.path === "packages/toy/test/new.test.mjs")?.operation,
    "create",
    "a committed creation enters the range as a create",
  );
  // Deduplicated: a path appears once per operation, never twice for the same pair.
  const keys = committed.map((change) => `${change.path}\0${change.operation}`);
  assert.deepEqual(keys, [...new Set(keys)]);
});

function rmSyncWorktree(dir: string, rel: string): void {
  execFileSync("git", ["-C", dir, "rm", "-q", "--", rel], { encoding: "utf8" });
}

test("foldPhaseFor answers the unit doc's last declared phase, never the last bullet", () => {
  assert.equal(foldPhaseFor(unitDoc({ tasks: ["P1", "P2", "P7", "P4"] })), "P7");
  assert.equal(foldPhaseFor(unitDoc({ tasks: ["P3"] })), "P3");
});

test("foldPhaseFor answers null when the doc declares no phase", () => {
  assert.equal(foldPhaseFor("# a legacy unit\n\n## Progress log\n\n- something\n"), null);
  assert.equal(foldPhaseFor(""), null);
});

test("a pre-commit run and a post-commit run over one batch answer the same block", () => {
  const { dir, base, unitDir } = fixture("parity", { tasks: ["P1", "P2", "P7"] });
  // The fold's repair: a protected modification, uncommitted.
  write(dir, "packages/toy/test/case.test.mjs", "test('a', () => { changed; });\n");
  const phase = foldPhaseFor(readFileSync(path.join(unitDir, "SPEC.md"), "utf8"));
  assert.equal(phase, "P7");
  const before = runPathGuard({ root: dir, unit: unitDir, phase, base });
  const beforeBlock = renderPathGuardBlock(before);
  assert.equal(before.verdict, "fail");
  assert.equal(before.reason, "protected-modification");

  // The same bytes, committed: the batch's own range now carries them.
  commitAll(dir, "fix: fold the batch");
  const after = runPathGuard({ root: dir, unit: unitDir, phase, base });
  assert.equal(
    renderPathGuardBlock(after),
    beforeBlock,
    "two runs over one batch answer the same verdict — the checkpoint is not a pre-commit-only reading",
  );
});

test("the 859 F6 reproducer: a post-freeze test modification needs the recorded rows", () => {
  const { dir, base, unitDir } = fixture("f6", { tasks: ["P1", "P2", "P7", "P4"] });
  const testFile = "packages/toy/test/case.test.mjs";
  write(dir, testFile, "test('a', () => { strengthened; });\n");
  const phase = "P7";

  const bare = runPathGuard({ root: dir, unit: unitDir, phase, base });
  assert.equal(bare.verdict, "fail");
  assert.equal(bare.reason, "protected-modification");
  assert.deepEqual(bare.offenders, [{ path: testFile, operation: "modify", reason: "protected-modification" }]);
  assert.equal(bare.freezeAfter, "P4");
  assert.equal(foldFreezes(bare), true, "a post-freeze protected modification freezes the fold's batch");

  // The fold writes the justification row itself: authority is the grammar's own
  // value for a justification, never the caller's identity.
  write(dir, `${UNIT}/decisions.md`, records([
    `justification | ${testFile} | P7 | 2026-12-08 | execute-phase | the review's assertion is repaired in place`,
  ]));
  const justified = runPathGuard({ root: dir, unit: unitDir, phase, base });
  assert.equal(justified.verdict, "fail");
  assert.equal(justified.reason, "approval-required", "post-freeze needs the owner's row on top of the fold's");
  assert.equal(foldFreezes(justified), true);

  // Only the human-owner's row answers it — the fold never authors this one.
  write(dir, `${UNIT}/decisions.md`, records([
    `justification | ${testFile} | P7 | 2026-12-08 | execute-phase | the review's assertion is repaired in place`,
    `approval | ${testFile} | P7 | 2026-12-08 | human-owner | owner's answer to ask deadbeef: approve the fold`,
  ]));
  const approved = runPathGuard({ root: dir, unit: unitDir, phase, base });
  assert.equal(approved.verdict, "pass");
  assert.equal(approved.reason, "approved");
  assert.equal(foldFreezes(approved), false);
});

test("the 896 reproducer: a row in a second records block answers the checkpoint", () => {
  const { dir, base, unitDir } = fixture("896", { tasks: ["P1", "P2", "P7", "P4"] });
  const testFile = "packages/toy/test/case.test.mjs";
  write(dir, testFile, "test('a', () => { strengthened; });\n");
  const row = (kind: string, authority: string, why: string): string => `${kind} | ${testFile} | P7 | 2026-12-09 | ${authority} | ${why}`;
  const justificationRow = row("justification", "execute-phase", "the review's assertion is repaired in place");
  const approvalRow = row("approval", "human-owner", "owner's answer to ask deadbeef: approve the fold");

  // The fold's row lands in the block the unit already carries; the owner's
  // answer arrives later, in a block of its own — the append the fold contract
  // does not forbid and the parser used to ignore.
  write(dir, `${UNIT}/decisions.md`, `${records([justificationRow])}\n${records([approvalRow])}`);
  const split = runPathGuard({ root: dir, unit: unitDir, phase: "P7", base });
  assert.equal(split.verdict, "pass");
  assert.equal(split.reason, "approved", "the second block's approval row answers the checkpoint");
  assert.equal(foldFreezes(split), false, "the batch is not frozen over a row that exists");

  // The same two rows merged into the first block answer the identical block.
  write(dir, `${UNIT}/decisions.md`, records([justificationRow, approvalRow]));
  const merged = runPathGuard({ root: dir, unit: unitDir, phase: "P7", base });
  assert.equal(merged.reason, "approved");
  assert.equal(renderPathGuardBlock(split), renderPathGuardBlock(merged), "one record set, two block layouts, one answer");
});

test("a record answers only the phase label the run passes", () => {
  const { dir, base, unitDir } = fixture("phase-bound", { tasks: ["P1", "P7"] });
  const testFile = "packages/toy/test/case.test.mjs";
  write(dir, testFile, "test('a', () => { strengthened; });\n");
  // Written at the wrong label: the guard reads the record set for its own phase.
  write(dir, `${UNIT}/decisions.md`, records([
    `justification | ${testFile} | P4 | 2026-12-08 | execute-phase | a row at a phase the fold is not at`,
  ]));
  const other = runPathGuard({ root: dir, unit: unitDir, phase: "P7", base });
  assert.equal(other.reason, "protected-modification", "a row at P4 never answers a P7 checkpoint");
});

test("no plan declaration fails closed as malformed-declaration, which a fold discloses instead of freezing", () => {
  const dir = repo("undeclared");
  const unitDir = path.join(dir, "docs/fix/880-undeclared");
  write(dir, "docs/fix/880-undeclared/SPEC.md", "# a legacy unit\n\n## Tasks\n\n- P1 — one step\n  (Implements: S1)\n");
  write(dir, "packages/toy/test/case.test.mjs", "test('a', () => {});\n");
  const base = commitAll(dir, "cut the unit");
  write(dir, "packages/toy/test/case.test.mjs", "test('a', () => { changed; });\n");

  const result = runPathGuard({ root: dir, unit: unitDir, phase: "P1", base });
  assert.equal(result.verdict, "fail");
  assert.equal(result.reason, "malformed-declaration");
  assert.deepEqual([...FOLD_DEGRADED_REASONS], ["malformed-declaration"]);
  assert.equal(foldFreezes(result), false, "a fold cannot author the declaration a freeze would need");
  assert.match(renderPathGuardBlock(result), /^PATH-GUARD fail — malformed-declaration$/m);
});

test("a unit outside the repository root is refused, never evaluated", () => {
  const dir = repo("containment");
  const outside = mkdtempSync(path.join(os.tmpdir(), "path-guard-run-outside-"));
  TMP.push(outside);
  write(outside, "SPEC.md", unitDoc());
  assert.throws(
    () => runPathGuard({ root: dir, unit: outside, phase: "P1", base: "" }),
    (error: unknown) => error instanceof PathGuardRefusal && error.code === "usage" && /inside the repository/.test(error.message),
  );
});

test("an unresolvable base refuses instead of reading as an empty change list", () => {
  const { dir, unitDir } = fixture("bad-base");
  assert.throws(
    () => runPathGuard({ root: dir, unit: unitDir, phase: "P1", base: "0".repeat(40) }),
    (error: unknown) => error instanceof PathGuardRefusal && error.code === "usage" && /unknown base ref/.test(error.message),
  );
});

test("the CLI carries no second porcelain reader — the module is the one implementation", () => {
  const binSource = readFileSync(CLI, "utf8");
  assert.doesNotMatch(binSource, /--porcelain/u, "the changed-path reader lives in src/path-guard.ts, not in the bin");
  assert.doesNotMatch(binSource, /--name-status/u);
  assert.match(binSource, /from "\.\.\/src\/path-guard\.ts"/u);
});

test("the CLI still prints the fixed block and exits 1 on fail", () => {
  const { dir } = fixture("cli", { tasks: ["P1", "P7"] });
  write(dir, "packages/toy/test/case.test.mjs", "test('a', () => { changed; });\n");
  const result = spawnSync(process.execPath, [CLI, "--unit", UNIT, "--phase", "P7", "--base", "HEAD"], { cwd: dir, encoding: "utf8" });
  assert.equal(result.status, 1);
  const lines = result.stdout.trimEnd().split("\n");
  assert.equal(lines[0], "PATH-GUARD fail — protected-modification");
  assert.match(lines[1], /^offenders: packages\/toy\/test\/case\.test\.mjs:modify:protected-modification$/u);
  assert.equal(lines[2], "phase: P7 · freeze-after: P4 · checked: 1", "the dirty tree and the base range deduplicate one change");
  assert.equal(lines[3], "DEGRADED — missing-config: shipped defaults in force");
  assert.equal(result.stderr, "", "progress never reaches stdout, and the block never reaches stderr");
});
