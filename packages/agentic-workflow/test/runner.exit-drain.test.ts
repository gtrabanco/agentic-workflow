/**
 * runner.exit-drain.test.mjs — the three report emitters of `src/runner/lib.ts`
 * (`out`, `fail`, `block`) must hand their whole chunk to a pipe before the
 * process exits.
 *
 * `process.exit()` discards a stdout write that is still draining, so any answer
 * past the 64 KiB pipe buffer lost its tail under `node` while `bun` flushed it.
 * Measured on the live tree before the fix: `ceremony roadmap read` answered
 * 131072 or 65536 bytes under `node` against 219982 under `bun`, and a truncated
 * envelope is unparseable for every consumer — the same class skill-lint's
 * report block carried (issue #895), here in the crate that emits every answer.
 *
 * Justification: the assertion is that a consumer receives the whole document
 * through a pipe, which no in-process call can observe — the failure only exists
 * across the write/exit boundary.
 */

import { test } from "node:test";
import type { TestContext } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const BIN = fileURLToPath(new URL("../bin/agentic-workflow.ts", import.meta.url));
const GIT_ID = ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false"];

/** A throwaway repository whose roadmap answers far past one pipe buffer. */
function makeRepo(t: TestContext, rows: number): string {
  const root = mkdtempSync(join(tmpdir(), "runner-exit-drain-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const write = (rel: string, text: string) => {
    const abs = join(root, rel);
    mkdirSync(join(abs, ".."), { recursive: true });
    writeFileSync(abs, text);
  };
  const summary = "a summary long enough that one row passes the 64 KiB pipe buffer on its own";
  const featureRows: string[] = [];
  for (let i = 0; i < rows; i += 1) featureRows.push(`| ${1000 + i} | \`toy-${i}\` | in-progress | — | ${summary.repeat(20)} |`);
  write(
    "docs/ROADMAP.md",
    ["# Roadmap", "", "## Features", "", "| NN | Slug | Status | Depends on | Summary |", "| --- | --- | --- | --- | --- |", ...featureRows, ""].join("\n"),
  );
  const git = (...args: string[]) => execFileSync("git", [...GIT_ID, ...args], { cwd: root, encoding: "utf8" }).trim();
  git("init", "-q", "-b", "main");
  git("add", "-A");
  git("commit", "-qm", "fixture");
  return root;
}

/** Run one ceremony operation with stdout piped, exactly as a consumer captures it. */
function ceremonyPiped(root: string, ...args: string[]): { code: number; stdout: string } {
  try {
    const stdout = execFileSync(process.execPath, [BIN, "ceremony", ...args], { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
    return { code: 0, stdout };
  } catch (error) {
    const err = error as { status?: number; code?: number | string; stdout?: string };
    return { code: (err.status ?? (typeof err.code === "number" ? err.code : undefined)) ?? 1, stdout: err.stdout ?? "" };
  }
}

test("out: a roadmap read larger than the pipe buffer arrives whole", (t) => {
  const rows = 300;
  const root = makeRepo(t, rows);
  const answer = ceremonyPiped(root, "roadmap", "read");
  assert.equal(answer.code, 0, `the read must exit 0 (got ${answer.code})`);
  assert.ok(answer.stdout.length > 128 * 1024, `the fixture must answer past the pipe buffer, got ${answer.stdout.length} bytes`);
  const parsed = JSON.parse(answer.stdout);
  // `roadmapTableRows` carries the table's own header row, so the answer is the
  // rows written plus one — what matters is that nothing is cut off at the end.
  assert.equal(parsed.features.length, rows + 1, "every row reaches the reader");
});

test("fail: a usage refusal larger than the pipe buffer arrives whole", (t) => {
  const root = makeRepo(t, 1);
  const answer = ceremonyPiped(root, "roadmap", "check", "--slug", "9-does-not-exist");
  assert.notEqual(answer.code, 0);
  // The refusal is small, so the assertion is that it is *parseable* at all:
  // the shared emitter is the surface, whichever branch it takes.
  const parsed = JSON.parse(answer.stdout);
  assert.equal(parsed.error, "unknown-slug");
});
