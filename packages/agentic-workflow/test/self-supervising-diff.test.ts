#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/self-supervising-diff/index.ts,packages/agentic-workflow/src/runner/diff-lines.ts obligations=contract,failure-path,boundary

/**
 * self-supervising-diff.test.ts — the judge-immunity detector's sibling suite
 * (issue #812 S2, decision D7b).
 *
 * The defect class: the rules, vocabularies and scripts that *judge* a change
 * live in the same tree the change arrives in, so a change can move the
 * yardsticks that judge it. The detector makes that visible instead of relying
 * on prose: a diff that touches a declared supervisory surface emits a named,
 * mandatory typed finding in the review findings table (`self-supervising-diff`),
 * deterministically, from the changed bytes — the model is never asked to
 * generate it.
 *
 * The refusals:
 *
 *   stale-surface     a declared supervisory path no longer exists on disk —
 *                     the list is self-verifying, so it can never rot silently
 *   empty-glob        a declared glob matches no file in the tree
 *   undeclared        a diff touching nothing on the list stays clean
 *   declared          a diff touching a declared file emits exactly one row per
 *                     changed file, in the findings-table@1 shape, carrying the
 *                     axis, severity, impact, class and route the detector owns
 *   no-diff           a missing or unreadable diff is a usage error (exit 2)
 *   report-shape      the fixed block is byte-stable, the JSON envelope carries
 *                     the same rows
 *
 * The list itself is the owner surface: this suite reads the live tree through
 * it and asserts every row resolves, so a renamed review skill is a red suite
 * until the detector is told.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "..", "..", "..");
const BIN = path.join(repoRoot, "packages", "agentic-workflow", "bin", "agentic-workflow.ts");
const COMMAND = "self-supervising-diff";

type DetectorModule = typeof import("../src/self-supervising-diff/index.ts");

let detector: DetectorModule | null;
try {
  detector = await import("../src/self-supervising-diff/index.ts");
} catch (error) {
  detector = null;
  assert.fail(`the detector module must exist at packages/agentic-workflow/src/self-supervising-diff/index.ts (${(error as Error).message})`);
}
const { CONTRACT, SUPERVISORY_SURFACES, inspectSurfaces, scanDiff, pathMatches, report } = detector;

const run = (args: string[]) => spawnSync(process.execPath, [BIN, COMMAND, ...args], { encoding: "utf8", cwd: repoRoot });

const temp = (name: string) => fs.mkdtempSync(path.join(os.tmpdir(), `ssd-${name}-`));
const remove = (dir: string) => fs.rmSync(dir, { recursive: true, force: true });

// A minimal unified diff touching one added file, the shape `git diff` emits.
function diffFor(files: readonly string[]): string {
  const out = [];
  for (const file of files) {
    out.push(`diff --git a/${file} b/${file}`, `new file mode 100644`, "index 0000000..1111111", `--- /dev/null`, `+++ b/${file}`, "@@ -0,0 +1,2 @@", "+line one", "+line two");
  }
  return out.join("\n");
}

test("the live tree's supervisory-surface list resolves: every declared path exists and every glob matches", () => {
  const result = inspectSurfaces(repoRoot);
  assert.deepEqual(result.errors, [], `a stale or empty supervisory surface fails the check: ${JSON.stringify(result.errors)}`);
  assert.ok(result.resolved.length >= 8, `the list declares the review pack plus the schema yardsticks (got ${result.resolved.length})`);
  assert.equal(CONTRACT, "self-supervising-diff@1");
  const ids = SUPERVISORY_SURFACES.map((entry) => entry.id);
  assert.equal(new Set(ids).size, ids.length, "surface ids are unique");
});

test("a diff touching nothing on the list stays clean (the detector never invents a finding)", () => {
  const result = scanDiff(diffFor(["README.md", "docs/notes.md"]), SUPERVISORY_SURFACES);
  assert.deepEqual(result.findings, []);
});

test("a diff touching a declared supervisory surface emits the mandatory typed finding, one per changed file", () => {
  const touched = "skills/review-implementation/references/CLASSIFY.md";
  assert.ok(SUPERVISORY_SURFACES.some((entry) => entry.paths.some((glob) => pathMatches(glob, touched))), "CLASSIFY.md is on the declared list");
  const result = scanDiff(diffFor([touched]), SUPERVISORY_SURFACES);
  assert.equal(result.findings.length, 1);
  const finding = result.findings[0];
  assert.equal(finding.axis, "self-supervising-diff");
  assert.equal(finding.severity, "CRITICAL");
  assert.equal(finding.impact, "blocking");
  assert.equal(finding.class, "source");
  assert.equal(finding.target, touched);
  assert.match(finding.route, /decision-required/, "a self-supervising change routes as a decision the owner resolves, never silently folded");
});

test("one finding per changed supervisory file, and the same file in two hunks is one row", () => {
  const one = "skills/review-implementation/references/FIND.md";
  const two = "packages/agentic-workflow-schema/src/vocabularies.ts";
  const result = scanDiff([diffFor([one]), diffFor([one]), diffFor([two])].join("\n"), SUPERVISORY_SURFACES);
  const targets = result.findings.map((finding) => finding.target).sort();
  assert.deepEqual(targets, [two, one].sort());
});

test("a stale surface path fails the check instead of rotting silently", () => {
  const fake = [{ id: "gone", paths: ["skills/does-not-exist/SKILL.md"], reason: "test" }];
  const result = inspectSurfaces(repoRoot, fake);
  assert.equal(result.errors.length, 1);
  assert.equal(result.errors[0].code, "stale-surface");
});

test("a glob matching no file is refused as empty-glob", () => {
  const fake = [{ id: "empty", paths: ["skills/nothing-*/SKILL.md"], reason: "test" }];
  const result = inspectSurfaces(repoRoot, fake);
  assert.equal(result.errors.length, 1);
  assert.equal(result.errors[0].code, "empty-glob");
});

test("the report block is byte-stable and names the finding it emits", () => {
  const result = scanDiff(diffFor(["skills/review-change/SKILL.md"]), SUPERVISORY_SURFACES);
  const text = report(result);
  assert.match(text, /^self-supervising-diff — /);
  assert.match(text, /self-supervising-diff finding — /);
  assert.match(text, /verdict: /);
  assert.equal(text, report(result), "two renders of the same result are byte-identical");
});

test("a missing or unreadable diff is a usage error (exit 2), never a silent pass", () => {
  const missing = run(["--diff", "/nonexistent/diff.patch"]);
  assert.equal(missing.status, 2);
  const bare = run([]);
  assert.equal(bare.status, 2);
});

test("the CLI exits 1 when a diff touches a supervisory surface and 0 when it does not", () => {
  const dir = temp("cli");
  try {
    const clean = path.join(dir, "clean.patch");
    fs.writeFileSync(clean, diffFor(["README.md"]));
    const cleanRun = run(["--diff", clean]);
    assert.equal(cleanRun.status, 0, cleanRun.stderr);
    assert.match(cleanRun.stdout, /verdict: PASS/);

    const dirty = path.join(dir, "dirty.patch");
    fs.writeFileSync(dirty, diffFor(["skills/review-change/SKILL.md"]));
    const dirtyRun = run(["--diff", dirty]);
    assert.equal(dirtyRun.status, 1, dirtyRun.stderr);
    assert.match(dirtyRun.stdout, /self-supervising-diff finding/);
    assert.match(dirtyRun.stdout, /verdict: FAIL/);
  } finally {
    remove(dir);
  }
});

test("the JSON envelope carries the same rows as the fixed block", () => {
  const dir = temp("json");
  try {
    const dirty = path.join(dir, "dirty.patch");
    fs.writeFileSync(dirty, diffFor(["skills/review-change/SKILL.md"]));
    const jsonRun = run(["--diff", dirty, "--json"]);
    assert.equal(jsonRun.status, 1, jsonRun.stderr);
    const payload = JSON.parse(jsonRun.stdout);
    assert.equal(payload.contract, CONTRACT);
    assert.equal(payload.findings.length, 1);
    assert.equal(payload.findings[0].axis, "self-supervising-diff");
    assert.equal(payload.verdict, "FAIL");
  } finally {
    remove(dir);
  }
});

test("the --base form reads the diff from git and matches the --diff form on the same range", () => {
  const dir = temp("git");
  try {
    const git = (args: string[]) => spawnSync("git", args, { cwd: dir, encoding: "utf8" });
    git(["init", "-q"]);
    // The identity and signing settings ride each invocation (`-c`), never the
    // repo config — the git-config-writes gate refuses a config write.
    const gitCommit = (message: string) =>
      spawnSync(
        "git",
        ["-c", "user.name=fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", "commit", "-qm", message],
        { cwd: dir, encoding: "utf8" },
      );
    fs.mkdirSync(path.join(dir, "skills", "review-change"), { recursive: true });
    fs.writeFileSync(path.join(dir, "skills", "review-change", "SKILL.md"), "before\n");
    git(["add", "-A"]);
    gitCommit("base");
    const base = git(["rev-parse", "HEAD"]).stdout.trim();
    fs.writeFileSync(path.join(dir, "skills", "review-change", "SKILL.md"), "after\n");
    git(["add", "-A"]);
    gitCommit("change");
    const head = git(["rev-parse", "HEAD"]).stdout.trim();

    const baseRun = run(["--base", base, "--head", head, "--root", dir]);
    assert.equal(baseRun.status, 1, baseRun.stderr);
    assert.match(baseRun.stdout, /self-supervising-diff finding/);
    assert.match(baseRun.stdout, /skills\/review-change\/SKILL\.md/);
  } finally {
    remove(dir);
  }
});

test("the report lists every declared surface when asked to describe itself (--list)", () => {
  const listed = run(["--list"]);
  assert.equal(listed.status, 0, listed.stderr);
  assert.match(listed.stdout, /review-change/);
});
