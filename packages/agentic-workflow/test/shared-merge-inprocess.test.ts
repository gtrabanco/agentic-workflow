#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/writer/shared-merge.ts obligations=contract,failure-path,boundary

/**
 * shared-merge-inprocess.test.ts — the in-process seam of the shared-merge
 * writer (issue #1040 coverage campaign, D20).
 *
 * `shared-doc-merge.test.ts` spawns the module through the bin as a child
 * process (a child is not instrumented), so the driver's own `main()` argv
 * grammar, the class inference, the arming and every refusal body stay
 * unmeasured. This suite calls the exported surface directly in-process,
 * swapping `process.stdout.write` / `process.stderr.write` / `process.exit`
 * for the call and restoring in a `finally`:
 *
 *   - driverName / attributeLines / classForPath / roadmapRowKey / driverCommand /
 *     isGitCheckout;
 *   - armDriver: written, unchanged, and the refusal on a non-checkout;
 *   - main: the --install grammar and its refusals, the plain-form argv
 *     inference (class from the named path), the class-mismatch / unknown-path /
 *     generated-projection refusals, the usage exits;
 *   - resolveMerge per class over throwaway files: roadmap (union + conflict),
 *     budgets (structural JSON union), logs (entry union), repo-state
 *     (resolver-only refusal), telemetry (append-only jsonl + conflict);
 *   - readSide's unreadable-side refusal.
 */

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

import {
  driverName,
  TELEMETRY_LEDGER_PATH,
  TELEMETRY_JSONL_PATH,
  TELEMETRY_PATHS,
  SHARED_MERGE_PATHS,
  attributeLines,
  classForPath,
  roadmapRowKey,
  driverCommand,
  isGitCheckout,
  armDriver,
  main,
} from "../src/writer/shared-merge.ts";

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "shared-merge-inprocess-"));
test.after(() => fs.rmSync(scratch, { recursive: true, force: true }));

interface Seam {
  stdout: string;
  stderr: string;
  exit: number | null;
}

function seam(argv: string[], cwd?: string): Seam {
  const out: string[] = [];
  const err: string[] = [];
  const origOut = process.stdout.write;
  const origErr = process.stderr.write;
  const origExit = process.exit;
  let exit: number | null = null;
  (process.stdout as unknown as { write: (c: unknown) => boolean }).write = (c: unknown) => { out.push(String(c)); return true; };
  (process.stderr as unknown as { write: (c: unknown) => boolean }).write = (c: unknown) => { err.push(String(c)); return true; };
  (process as unknown as { exit: (code?: number) => never }).exit = ((code?: number): never => {
    exit = code ?? 0;
    throw new Error("__EXIT__");
  }) as never;
  const prevCwd = process.cwd();
  if (cwd) process.chdir(cwd);
  try {
    main(argv);
  } catch (error) {
    if ((error as Error).message !== "__EXIT__") throw error;
  } finally {
    process.chdir(prevCwd);
    (process.stdout as unknown as { write: (c: unknown) => boolean }).write = origOut;
    (process.stderr as unknown as { write: (c: unknown) => boolean }).write = origErr;
    (process as unknown as { exit: (code?: number) => never }).exit = origExit;
  }
  return { stdout: out.join(""), stderr: err.join(""), exit };
}

// ---------------------------------------------------------------------------
// the pure readers
// ---------------------------------------------------------------------------

test("driverName: every class names its agentic-shared driver", () => {
  assert.equal(driverName("roadmap"), "agentic-shared-roadmap");
  assert.ok(SHARED_MERGE_PATHS.roadmap.includes("docs/ROADMAP.md"));
  assert.deepEqual([...TELEMETRY_PATHS], [TELEMETRY_LEDGER_PATH, TELEMETRY_JSONL_PATH]);
});

test("attributeLines: each owned path maps to its class driver line", () => {
  const lines = attributeLines(["roadmap", "telemetry"]);
  assert.ok(lines.includes("docs/ROADMAP.md merge=agentic-shared-roadmap"));
  assert.ok(lines.includes(`${TELEMETRY_JSONL_PATH} merge=agentic-shared-telemetry`));
});

test("classForPath: known paths answer their class, docs/generated is the named refusal, anything else null", () => {
  assert.equal(classForPath("docs/ROADMAP.md"), "roadmap");
  assert.equal(classForPath("./docs/LOGS.md"), "logs");
  assert.equal(classForPath("docs/generated/something.md"), "generated");
  assert.equal(classForPath("docs/generated"), "generated");
  assert.equal(classForPath("src/unrelated.ts"), null);
});

test("roadmapRowKey: a numeric cell and an issue link both key a row; a header line is null", () => {
  assert.equal(roadmapRowKey("| 1040 | a row |"), "1040");
  assert.equal(roadmapRowKey("| [#1040](u) | a row |"), "1040");
  assert.equal(roadmapRowKey("| id | name |"), null);
});

test("driverCommand: the class token follows the entry and the git placeholders", () => {
  const command = driverCommand(scratch, "roadmap", "/path/to/entry.ts");
  assert.match(command, / roadmap %O %A %B %L "%P"$/u);
  assert.ok(command.includes("/path/to/entry.ts"));
});

test("isGitCheckout: a real checkout answers true, a bare directory false", () => {
  const repo = fs.mkdtempSync(path.join(scratch, "repo-"));
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@e", "-c", "commit.gpgsign=false", "init", "-q", repo], { encoding: "utf8" });
  assert.equal(isGitCheckout(repo), true);
  const bare = fs.mkdtempSync(path.join(scratch, "bare-"));
  assert.equal(isGitCheckout(bare), false);
});

test("armDriver: writes the driver key once, then reports unchanged on the second call", () => {
  const repo = fs.mkdtempSync(path.join(scratch, "arm-"));
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@e", "-c", "commit.gpgsign=false", "init", "-q", repo], { encoding: "utf8" });
  const first = armDriver(repo, "roadmap", { entry: "/entry.ts" });
  assert.equal(first.status, "written");
  assert.equal(first.driver, "agentic-shared-roadmap");
  const second = armDriver(repo, "roadmap", { entry: "/entry.ts" });
  assert.equal(second.status, "unchanged");
});

// ---------------------------------------------------------------------------
// main() — the argv grammar
// ---------------------------------------------------------------------------

test("main: an empty argv is the usage refusal with exit 2", () => {
  const result = seam([]);
  assert.equal(result.exit, 2);
  assert.match(result.stderr, /SHARED MERGE REFUSAL — usage — git supplies %O %A %B %L %P, or pass --install/u);
});

test("main: an unknown argument and an unknown class are usage refusals", () => {
  const dash = seam(["--bogus"]);
  assert.equal(dash.exit, 2);
  const short = seam(["roadmap", "a", "b"]);
  assert.equal(short.exit, 2);
  assert.match(short.stderr, /a merge driver needs class, base, ours and theirs/u);
  const tooMany = seam(["roadmap", "a", "b", "c", "1", "p", "extra"]);
  assert.equal(tooMany.exit, 2);
  assert.match(tooMany.stderr, /at most class, base, ours, theirs, marker size and path/u);
});

test("main: --install without --repo writes the driver keys in the cwd checkout and exits 0", () => {
  const repo = fs.mkdtempSync(path.join(scratch, "install-"));
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@e", "-c", "commit.gpgsign=false", "init", "-q", repo], { encoding: "utf8" });
  const result = seam(["--install"], repo);
  assert.equal(result.exit, 0);
  assert.match(result.stdout, /^verdict: PASS$/mu);
  assert.match(result.stdout, /agentic-shared-roadmap — written/u);
});

test("main: --install in a non-checkout refuses with exit 2", () => {
  const dir = fs.mkdtempSync(path.join(scratch, "notgit-"));
  const result = seam(["--install", "--repo", dir]);
  assert.equal(result.exit, 2);
  assert.match(result.stderr, /is not a git checkout/u);
});

test("main: --install with a malformed --repo refuses with the usage", () => {
  const unknown = seam(["--install", "--bogus"]);
  assert.equal(unknown.exit, 2);
  assert.match(unknown.stderr, /unknown argument --bogus/u);
  const missing = seam(["--install", "--repo"]);
  assert.equal(missing.exit, 2);
  assert.match(missing.stderr, /--repo needs a directory/u);
});

test("main: the plain-form argv infers the class from the named path", () => {
  const dir = fs.mkdtempSync(path.join(scratch, "plain-"));
  const base = path.join(dir, "base.md");
  const ours = path.join(dir, "ours.md");
  const theirs = path.join(dir, "theirs.md");
  fs.writeFileSync(base, "| id | name |\n|---|---|\n| 1 | one |\n");
  fs.writeFileSync(ours, "| id | name |\n|---|---|\n| 1 | one |\n| 2 | two |\n");
  fs.writeFileSync(theirs, "| id | name |\n|---|---|\n| 1 | one |\n| 3 | three |\n");
  const result = seam([base, ours, theirs, "7", "docs/ROADMAP.md"]);
  assert.equal(result.exit, 0);
  assert.match(result.stderr, /resolved to the union of both sides' edits/u);
  const merged = fs.readFileSync(ours, "utf8");
  assert.match(merged, /\| 2 \| two \|/u);
  assert.match(merged, /\| 3 \| three \|/u);
});

test("main: an unknown named path in the plain form refuses with unknown-path", () => {
  const dir = fs.mkdtempSync(path.join(scratch, "unknown-"));
  const base = path.join(dir, "base");
  const ours = path.join(dir, "ours");
  const theirs = path.join(dir, "theirs");
  fs.writeFileSync(base, "");
  fs.writeFileSync(ours, "");
  fs.writeFileSync(theirs, "");
  const result = seam([base, ours, theirs, "7", "docs/UNKNOWN.md"]);
  assert.equal(result.exit, 1);
  assert.match(result.stderr, /unknown-path — docs\/UNKNOWN\.md belongs to no shared-document class/u);
});

test("main: docs/generated in the plain form refuses with generated-projection", () => {
  const dir = fs.mkdtempSync(path.join(scratch, "gen-"));
  const base = path.join(dir, "base");
  const ours = path.join(dir, "ours");
  const theirs = path.join(dir, "theirs");
  fs.writeFileSync(base, "");
  fs.writeFileSync(ours, "");
  fs.writeFileSync(theirs, "");
  const result = seam([base, ours, theirs, "7", "docs/generated/x.md"]);
  assert.equal(result.exit, 1);
  assert.match(result.stderr, /generated-projection — docs\/generated\/x\.md/u);
});

test("main: a class mismatch between the invoked class and the named path refuses", () => {
  const dir = fs.mkdtempSync(path.join(scratch, "mismatch-"));
  const base = path.join(dir, "base");
  const ours = path.join(dir, "ours");
  const theirs = path.join(dir, "theirs");
  fs.writeFileSync(base, "");
  fs.writeFileSync(ours, "");
  fs.writeFileSync(theirs, "");
  const result = seam(["roadmap", base, ours, theirs, "7", "docs/LOGS.md"]);
  assert.equal(result.exit, 1);
  assert.match(result.stderr, /class-mismatch — docs\/LOGS\.md is the logs class, invoked as roadmap/u);
});

test("main: an unreadable side refuses with unreadable-side", () => {
  const dir = fs.mkdtempSync(path.join(scratch, "unread-"));
  const missing = path.join(dir, "nope.md");
  const ours = path.join(dir, "ours.md");
  const theirs = path.join(dir, "theirs.md");
  fs.writeFileSync(ours, "a\n");
  fs.writeFileSync(theirs, "b\n");
  const result = seam(["logs", missing, ours, theirs, "7", "docs/LOGS.md"]);
  assert.equal(result.exit, 1);
  assert.match(result.stderr, /unreadable-side — cannot read the base side/u);
});

test("main: the repo-state class is resolver-only and exits 1 with a conflict in %A", () => {
  const dir = fs.mkdtempSync(path.join(scratch, "repostate-"));
  const base = path.join(dir, "base.md");
  const ours = path.join(dir, "ours.md");
  const theirs = path.join(dir, "theirs.md");
  fs.writeFileSync(base, "# State\n\nline\n");
  fs.writeFileSync(ours, "# State\n\nours line\n");
  fs.writeFileSync(theirs, "# State\n\ntheirs line\n");
  const result = seam(["repo-state", base, ours, theirs, "7", "docs/workflow/REPOSITORY_STATE.md"]);
  assert.equal(result.exit, 1);
  const merged = fs.readFileSync(ours, "utf8");
  assert.match(merged, /^<<<<<<< ours \(frozen facts/u);
  assert.match(merged, /^>>>>>>> theirs$/mu);
});

test("main: the roadmap class unions two different rows and exits 0", () => {
  const dir = fs.mkdtempSync(path.join(scratch, "roadmap-"));
  const base = path.join(dir, "base.md");
  const ours = path.join(dir, "ours.md");
  const theirs = path.join(dir, "theirs.md");
  fs.writeFileSync(base, "| id | name |\n|---|---|\n| 1 | one |\n");
  fs.writeFileSync(ours, "| id | name |\n|---|---|\n| 1 | one |\n| 2 | two |\n");
  fs.writeFileSync(theirs, "| id | name |\n|---|---|\n| 1 | one |\n| 3 | three |\n");
  const result = seam(["roadmap", base, ours, theirs, "7", "docs/ROADMAP.md"]);
  assert.equal(result.exit, 0, result.stderr);
  const merged = fs.readFileSync(ours, "utf8");
  assert.match(merged, /\| 2 \| two \|/u);
  assert.match(merged, /\| 3 \| three \|/u);
});

test("main: the roadmap class marks a semantic conflict on the same row and exits 1", () => {
  const dir = fs.mkdtempSync(path.join(scratch, "roadmap-conflict-"));
  const base = path.join(dir, "base.md");
  const ours = path.join(dir, "ours.md");
  const theirs = path.join(dir, "theirs.md");
  fs.writeFileSync(base, "| id | name |\n|---|---|\n| 1 | one |\n");
  fs.writeFileSync(ours, "| id | name |\n|---|---|\n| 1 | ours-one |\n");
  fs.writeFileSync(theirs, "| id | name |\n|---|---|\n| 1 | theirs-one |\n");
  const result = seam(["roadmap", base, ours, theirs, "7", "docs/ROADMAP.md"]);
  assert.equal(result.exit, 1);
  assert.match(result.stderr, /semantic conflict on 1/u);
});

test("main: the logs class unions two new entries and exits 0", () => {
  const dir = fs.mkdtempSync(path.join(scratch, "logs-"));
  const base = path.join(dir, "base.md");
  const ours = path.join(dir, "ours.md");
  const theirs = path.join(dir, "theirs.md");
  const baseText = "# Log\n\n## 2026-01-01 — base\n\nentry\n";
  fs.writeFileSync(base, baseText);
  fs.writeFileSync(ours, baseText + "\n## 2026-01-02 — ours\n\nours entry\n");
  fs.writeFileSync(theirs, baseText + "\n## 2026-01-03 — theirs\n\ntheirs entry\n");
  const result = seam(["logs", base, ours, theirs, "7", "docs/LOGS.md"]);
  assert.equal(result.exit, 0, result.stderr);
  const merged = fs.readFileSync(ours, "utf8");
  assert.match(merged, /ours entry/u);
  assert.match(merged, /theirs entry/u);
});

test("main: the budgets class structurally unions two different keys", () => {
  const dir = fs.mkdtempSync(path.join(scratch, "budgets-"));
  const base = path.join(dir, "base.json");
  const ours = path.join(dir, "ours.json");
  const theirs = path.join(dir, "theirs.json");
  fs.writeFileSync(base, JSON.stringify({ a: 1 }, null, 2) + "\n");
  fs.writeFileSync(ours, JSON.stringify({ a: 1, b: 2 }, null, 2) + "\n");
  fs.writeFileSync(theirs, JSON.stringify({ a: 1, c: 3 }, null, 2) + "\n");
  const result = seam(["budgets", base, ours, theirs, "7", "docs/workflow/SKILL_CONTEXT_BUDGETS.json"]);
  assert.equal(result.exit, 0, result.stderr);
  const merged = JSON.parse(fs.readFileSync(ours, "utf8")) as Record<string, unknown>;
  assert.equal(merged.b, 2);
  assert.equal(merged.c, 3);
});

test("main: the telemetry jsonl class appends the incoming lines and exits 0", () => {
  const dir = fs.mkdtempSync(path.join(scratch, "telemetry-"));
  const base = path.join(dir, "base.jsonl");
  const ours = path.join(dir, "ours.jsonl");
  const theirs = path.join(dir, "theirs.jsonl");
  fs.writeFileSync(base, '{"id":"1","v":1}\n');
  fs.writeFileSync(ours, '{"id":"1","v":1}\n{"id":"2","v":2}\n');
  fs.writeFileSync(theirs, '{"id":"1","v":1}\n{"id":"3","v":3}\n');
  const result = seam(["telemetry", base, ours, theirs, "7", TELEMETRY_JSONL_PATH]);
  assert.equal(result.exit, 0, result.stderr);
  const merged = fs.readFileSync(ours, "utf8");
  assert.match(merged, /"id":"2"/u);
  assert.match(merged, /"id":"3"/u);
});

test("main: the telemetry class refuses a non-append-only side and leaves ours untouched", () => {
  const dir = fs.mkdtempSync(path.join(scratch, "telemetry-refuse-"));
  const base = path.join(dir, "base.jsonl");
  const ours = path.join(dir, "ours.jsonl");
  const theirs = path.join(dir, "theirs.jsonl");
  fs.writeFileSync(base, '{"id":"1","v":1}\n{"id":"2","v":2}\n');
  fs.writeFileSync(ours, '{"id":"1","v":1}\n{"id":"2","v":2}\n');
  fs.writeFileSync(theirs, '{"id":"1","v":777}\n{"id":"2","v":2}\n');
  const before = fs.readFileSync(ours, "utf8");
  const result = seam(["telemetry", base, ours, theirs, "7", TELEMETRY_JSONL_PATH]);
  assert.equal(result.exit, 1);
  assert.match(result.stderr, /not-append-only — the theirs side is not an append-only extension/u);
  assert.equal(fs.readFileSync(ours, "utf8"), before, "the telemetry class never rewrites");
});

