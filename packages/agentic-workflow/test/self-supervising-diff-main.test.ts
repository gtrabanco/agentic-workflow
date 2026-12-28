#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/self-supervising-diff/index.ts obligations=contract,failure-path,boundary

/**
 * self-supervising-diff-main.test.ts — the judge-immunity detector's in-process
 * surface (issue #812, 1040 coverage campaign).
 *
 * `self-supervising-diff.test.ts` pins the detector at the CLI boundary by
 * spawning the bin. The module's exported `main()` is also the runner's own
 * entry (`RUNNER_COMMANDS["self-supervising-diff"]` calls it with the job's
 * `cwd`), and a caller that embeds the detector reads the module, not the
 * process. This suite drives `main()` in-process on its non-exiting arms and
 * asserts the pure helpers against synthetic surface tables — the branches the
 * spawned boundary never instruments:
 *
 *   - `main(["--list"])` and `--json` describe the declared surfaces without
 *     touching a tree;
 *   - `main(["--diff", …, "--json"])` composes the report envelope;
 *   - `evaluate` with a synthetic table answers errors for a stale literal and
 *     an empty glob, and passes a clean diff against a matching surface.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";

import {
  CONTRACT,
  FINDING_ROW,
  evaluate,
  expandGlob,
  inspectSurfaces,
  main,
  pathMatches,
  report,
  scanDiff,
} from "../src/self-supervising-diff/index.ts";
import { tempRoot } from "../../../scripts/temp-root.ts";

/** Capture `process.stdout.write` for one synchronous in-process `main` call. */
function captureStdout<T>(fn: () => T): { result: T; out: string } {
  const original = process.stdout.write;
  const chunks: string[] = [];
  process.stdout.write = ((chunk: unknown) => {
    chunks.push(String(chunk));
    return true;
  }) as typeof process.stdout.write;
  try {
    const result = fn();
    return { result, out: chunks.join("") };
  } finally {
    process.stdout.write = original;
  }
}

const SURFACES = [
  { id: "yardstick", paths: ["rules/*.md", "rules/one.txt"], reason: "the yardstick the change may not move" },
] as const;

function tree(files: Record<string, string>): string {
  const dir = tempRoot("ssd-main-");
  for (const [rel, body] of Object.entries(files)) {
    const full = path.join(dir, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, body);
  }
  return dir;
}

/** A minimal unified diff adding the named files. */
function diffFor(files: readonly string[]): string {
  return files
    .map((file) =>
      [`diff --git a/${file} b/${file}`, "new file mode 100644", "--- /dev/null", `+++ b/${file}`, "@@ -0,0 +1 @@", "+body"].join("\n"),
    )
    .join("\n");
}

test("main --list describes every declared surface without reading a tree", () => {
  const { result, out } = captureStdout(() => main(["--list"]));
  assert.equal(result, 0, "listing is a question, never a failure");
  assert.match(out, /^review-change — /mu, "each surface id leads its line");
  assert.match(out, /— the review conductor's own process/u, "the reason travels with the surface");
});

test("main --list --json prints the contract and the surface table", () => {
  const { result, out } = captureStdout(() => main(["--list", "--json"]));
  assert.equal(result, 0);
  const parsed = JSON.parse(out);
  assert.equal(parsed.contract, CONTRACT, "the JSON envelope carries the detector's contract id");
  assert.ok(Array.isArray(parsed.surfaces) && parsed.surfaces.length > 0, "the surface table is listed");
  assert.ok(parsed.surfaces.every((s: { paths: string[] }) => Array.isArray(s.paths)), "each surface carries its path set");
});

test("main --diff --json on a clean diff answers PASS and the report envelope", () => {
  // The default surface table must resolve against the root, so this run uses
  // the real checkout root and a fixture diff that touches nothing supervisory.
  const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..", "..", "..");
  const dir = tempRoot("ssd-main-clean-");
  const diffFile = path.join(dir, "clean.diff");
  fs.writeFileSync(diffFile, diffFor(["src/plain-not-supervisory.ts"]));
  const { result, out } = captureStdout(() => main(["--diff", diffFile, "--root", repoRoot, "--json"]));
  assert.equal(result, 0, "a diff touching nothing supervisory passes");
  const parsed = JSON.parse(out);
  assert.equal(parsed.contract, CONTRACT);
  assert.equal(parsed.verdict, "PASS");
  assert.deepEqual(parsed.findings, [], "no finding for a non-supervisory diff");
});

test("main --diff on a diff touching a declared surface emits the typed finding and exits 1", () => {
  const repoRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..", "..", "..");
  const dir = tempRoot("ssd-main-dirty-");
  const diffFile = path.join(dir, "dirty.diff");
  fs.writeFileSync(diffFile, diffFor(["skills/review-change/SKILL.md"]));
  const { result, out } = captureStdout(() => main(["--diff", diffFile, "--root", repoRoot]));
  assert.equal(result, 1, "a diff touching the yardstick fails the verdict");
  assert.match(out, /^self-supervising-diff — 1 finding\(s\)/mu);
  assert.match(out, /self-supervising-diff finding — skills\/review-change\/SKILL\.md · review-change · /u);
  assert.match(out, /^verdict: FAIL$/mu);
});

test("expandGlob refuses a ** glob instead of approximating it", () => {
  const expanded = expandGlob("/tmp", "rules/**/*.md");
  assert.equal(expanded.error, "unsupported-glob", "a recursive glob is refused by name");
});

test("expandGlob on a literal missing path answers an empty file list", () => {
  const dir = tree({ "present.txt": "x" });
  const missing = expandGlob(dir, "absent.txt");
  assert.deepEqual(missing.files, [], "a literal that does not exist expands to no files");
  const present = expandGlob(dir, "present.txt");
  assert.deepEqual(present.files, ["present.txt"], "a literal that exists answers itself");
});

test("expandGlob expands a directory glob in sorted order", () => {
  const dir = tree({ "rules/b.md": "b", "rules/a.md": "a", "rules/c.txt": "c" });
  const expanded = expandGlob(dir, "rules/*.md");
  assert.deepEqual(expanded.files, ["rules/a.md", "rules/b.md"], "only the matching files, sorted");
});

test("inspectSurfaces names a stale literal as stale-surface and an empty glob as empty-glob", () => {
  const dir = tree({ "rules/a.md": "a" });
  const stale = inspectSurfaces(dir, [{ id: "s", paths: ["rules/missing.txt"], reason: "r" }]);
  assert.deepEqual(stale.errors.map((e) => e.code), ["stale-surface"], "a missing literal is a stale surface");
  const empty = inspectSurfaces(dir, [{ id: "s", paths: ["rules/*.txt"], reason: "r" }]);
  assert.deepEqual(empty.errors.map((e) => e.code), ["empty-glob"], "a glob matching nothing is an empty glob");
});

test("inspectSurfaces resolves every matching file with its surface id and reason", () => {
  const dir = tree({ "rules/a.md": "a", "rules/one.txt": "one" });
  const checked = inspectSurfaces(dir, SURFACES);
  assert.deepEqual(checked.errors, [], "a matching table reports no error");
  const paths = checked.resolved.map((row) => row.path).sort();
  assert.deepEqual(paths, ["rules/a.md", "rules/one.txt"], "each declared path resolves");
  assert.ok(checked.resolved.every((row) => row.surface === "yardstick" && row.reason === SURFACES[0].reason), "each row carries the surface identity");
});

test("scanDiff emits one finding per changed supervisory file carrying the fixed FINDING_ROW cells", () => {
  const scan = scanDiff(diffFor(["rules/a.md"]), SURFACES);
  assert.equal(scan.findings.length, 1);
  const finding = scan.findings[0];
  assert.equal(finding.target, "rules/a.md");
  assert.equal(finding.surface, "yardstick");
  assert.equal(finding.axis, FINDING_ROW.axis);
  assert.equal(finding.severity, FINDING_ROW.severity);
  assert.equal(finding.class, FINDING_ROW.class);
});

test("scanDiff keeps a file matched by two surfaces to one finding", () => {
  const doubled = [
    { id: "first", paths: ["rules/*.md"], reason: "first" },
    { id: "second", paths: ["rules/a.md"], reason: "second" },
  ];
  const scan = scanDiff(diffFor(["rules/a.md"]), doubled);
  assert.equal(scan.findings.length, 1, "one file is one finding, never a row per matching surface");
  assert.equal(scan.findings[0].surface, "first", "the first matching surface owns the finding");
});

test("pathMatches: a literal matches itself and a glob matches by directory and basename", () => {
  assert.equal(pathMatches("rules/one.txt", "rules/one.txt"), true);
  assert.equal(pathMatches("rules/one.txt", "rules/two.txt"), false);
  assert.equal(pathMatches("rules/*.md", "rules/a.md"), true);
  assert.equal(pathMatches("rules/*.md", "other/a.md"), false, "the directory is part of the match");
});

test("evaluate composes PASS on a clean diff against a thin synthetic table", () => {
  // `evaluate` takes the surface table directly, so a synthetic table resolves
  // the fixture tree without needing the real repository's surfaces on disk.
  const dir = tree({ "rules/a.md": "a", "rules/one.txt": "one" });
  const surfaces = [
    { id: "yardstick", paths: ["rules/*.md", "rules/one.txt"], reason: "the yardstick the change may not move" },
  ];
  const result = evaluate({ root: dir, diffText: diffFor(["src/x.ts"]), surfaces });
  assert.equal(result.verdict, "PASS", "a clean diff against a satisfied table passes");
  assert.deepEqual(result.findings, []);
  assert.deepEqual(result.errors, []);
});

test("evaluate fails when the surface table does not resolve, even on a clean diff", () => {
  const dir = tree({ "src/x.ts": "x" });
  const result = evaluate({ root: dir, diffText: diffFor(["src/x.ts"]), surfaces: [{ id: "s", paths: ["rules/missing.txt"], reason: "r" }] });
  assert.equal(result.verdict, "FAIL", "an unresolved surface is an error, never a pass");
  assert.equal(result.errors[0].code, "stale-surface");
});

test("report defaults the errors and verdict from a bare scan", () => {
  const block = report({ findings: [], errors: [] } as never);
  assert.match(block, /^verdict: PASS$/mu, "an empty scan with no errors is a PASS");
  const failed = report({ findings: [{ target: "x", surface: "s", reason: "r", axis: "a", severity: "CRITICAL", impact: "blocking", class: "source", route: "r" }], errors: [] } as never);
  assert.match(failed, /^verdict: FAIL$/mu, "a finding alone fails the verdict");
});
