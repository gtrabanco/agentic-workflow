#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/session-close/index.ts obligations=contract,failure-path

/**
 * session-close-idempotency.test.ts — the S3 contract (issue #1161): a close
 * that runs twice on the same session must be a no-op, never a refusal and
 * never a second commit or a filler stub; staging stays scoped to the entry's
 * own paths; and a foreign `index.lock` holder is a typed stall, never a lock
 * race.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { tempRoot } from "../../../scripts/temp-root.ts";

import {
  appendedOnly,
  closeRefusal,
  entryHash,
  fillerBookkeeping,
  gitIndexLock,
  sessionDedupe,
} from "../src/session-close/index.ts";

const CRATE_CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "packages", "agentic-workflow", "bin", "agentic-workflow.ts");
const CRATE_COMMAND = "session-close";

const HEADER = "# Session log\n\n<!-- entries below -->\n";

const makeRepo = (): { dir: string; git: (...args: string[]) => { stdout: string; status: number | null }; log: string } => {
  const dir = tempRoot("session-close-idem-");
  const git = (...args: string[]): { stdout: string; status: number | null } =>
    spawnSync("git", ["-c", "user.name=Tester", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", ...args], { cwd: dir, encoding: "utf8" }) as { stdout: string; status: number | null };
  git("init", "-q", "-b", "main");
  fs.mkdirSync(path.join(dir, "docs"), { recursive: true });
  fs.writeFileSync(path.join(dir, "docs/LOGS.md"), HEADER);
  git("add", "-A");
  git("commit", "-q", "-m", "chore: seed");
  return { dir, git, log: path.join(dir, "docs/LOGS.md") };
};

const run = (dir: string, args: string[]) => spawnSync(process.execPath, [CRATE_CLI, CRATE_COMMAND, ...args], { cwd: dir, encoding: "utf8" });

const ENTRY = "## 2026-09-17T22:00Z — main — manual\n- **Commits:** 0\n- **Files:** —\n- **Summary:** Closed the loop.\n";

// ---------------------------------------------------------------------------
// Pure
// ---------------------------------------------------------------------------

test("entryHash: stable for the same entry, and the first lines are what it names", () => {
  const one = entryHash(ENTRY);
  assert.equal(one, entryHash(ENTRY), "the same entry hashes the same");
  assert.notEqual(one, entryHash(ENTRY.replace("Closed the loop.", "Closed the loop again.")));
  assert.match(one, /^[a-f0-9]{16,}$/u, "the dedupe hash is a hex digest");
});

test("sessionDedupe: an entry already committed is recognised by its first lines, not its bytes", () => {
  const committed = `${HEADER}\n${ENTRY}\n## 2026-09-18T09:00Z — main — manual\n- **Summary:** Later.\n`;
  const same = sessionDedupe(committed, ENTRY);
  assert.equal(same.found, true);
  assert.equal(same.mode, "log");
  assert.equal(same.hash, entryHash(ENTRY));
  const other = sessionDedupe(committed, ENTRY.replace("Closed the loop.", "A different entry."));
  assert.equal(other.found, false);
});

test("sessionDedupe: the fragment carrier answers per fragment name", () => {
  const fragments = ["20261105T100000Z-main-narrative-s1.md", "20261106T100000Z-main-narrative-s2.md"];
  assert.equal(sessionDedupe({ fragments }, fragments[1]).found, true);
  assert.equal(sessionDedupe({ fragments }, "20261107T100000Z-main-narrative-s3.md").found, false);
});

test("fillerBookkeeping: a filler line never satisfies append-detection", () => {
  const filler = "\n- **Summary:** x\n";
  assert.equal(fillerBookkeeping(filler), true, "a placeholder Summary stub is filler");
  assert.equal(fillerBookkeeping("\n\n"), true, "whitespace is filler");
  assert.equal(fillerBookkeeping("\n- **Commits:** 0\n- **Files:** —\n"), true, "a facts-only mechanical line is filler");
  assert.equal(fillerBookkeeping(`\n${ENTRY}`), false, "a real entry is not filler");
  assert.equal(fillerBookkeeping("\n- **Summary:** ______\n"), true, "a filler bookkeeping line is filler");
  assert.equal(
    appendedOnly(HEADER, `${HEADER}${filler}`).ok,
    false,
    "the append-only verdict refuses filler alone as nothing appended",
  );
});

test("closeRefusal: a plain refusal is typed with name, shape and repair", () => {
  const refusal = closeRefusal("not-appended", "docs/LOGS.md was not appended to");
  assert.equal(refusal.type, "session-close-refused");
  assert.equal(refusal.name, "not-appended");
  assert.match(refusal.repair, /session-close render/u);
});

test("gitIndexLock: a held index.lock is a typed stall naming the lock path and repair", () => {
  const stall = gitIndexLock({ present: true, path: ".git/index.lock", ageMs: 500 });
  assert.notEqual(stall, null);
  assert.equal(stall?.type, "index-lock-stall");
  assert.equal(stall?.path, ".git/index.lock");
  assert.match(stall?.repair ?? "", /stale|remove|retry/iu);
  assert.equal(gitIndexLock({ present: false, path: ".git/index.lock", ageMs: 0 }), null, "no lock, no stall");
});

// ---------------------------------------------------------------------------
// End to end in a throwaway repository
// ---------------------------------------------------------------------------

test("end to end: a second close on a session already closed exits 0 with a dedupe field and makes no new commit", () => {
  const { dir, git, log } = makeRepo();
  fs.writeFileSync(log, `${HEADER}\n${ENTRY}`);
  const first = run(dir, ["close"]);
  assert.equal(first.status, 0, first.stderr);
  const firstReport = JSON.parse(first.stdout);
  assert.equal(firstReport.committed, true);
  const head = git("rev-parse", "HEAD").stdout.trim();

  const second = run(dir, ["close"]);
  assert.equal(second.status, 0, `a repeat close on the same entry is exit 0, not a refusal: ${second.stderr}`);
  const secondReport = JSON.parse(second.stdout);
  assert.equal(secondReport.committed, false, "no second commit");
  assert.equal(secondReport.dedupe?.mode, "log");
  assert.equal(secondReport.dedupe?.hash, entryHash(ENTRY));
  assert.equal(git("rev-parse", "HEAD").stdout.trim(), head, "HEAD did not move");
  assert.equal(git("status", "--porcelain").stdout.trim(), "", "no stub written");
});

test("end to end: a repeat close on an entry another session committed is a no-op, never a second commit", () => {
  const { dir, git, log } = makeRepo();
  fs.writeFileSync(log, `${HEADER}\n${ENTRY}`);
  git("add", "--", "docs/LOGS.md");
  git("commit", "-q", "-m", "docs(log): closed the loop");
  const head = git("rev-parse", "HEAD").stdout.trim();
  const result = run(dir, ["close"]);
  assert.equal(result.status, 0, `an already-committed entry exits 0: ${result.stderr}`);
  const report = JSON.parse(result.stdout);
  assert.equal(report.committed, false);
  assert.equal(report.dedupe?.mode, "log");
  assert.equal(report.dedupe?.hash, entryHash(ENTRY));
  assert.equal(git("rev-parse", "HEAD").stdout.trim(), head, "HEAD did not move");
});

test("end to end: a filler bookkeeping append is refused, never committed as an entry", () => {
  const { dir, git, log } = makeRepo();
  fs.writeFileSync(log, `${HEADER}\n- **Summary:** x\n`);
  const before = git("rev-parse", "HEAD").stdout.trim();
  const result = run(dir, ["close"]);
  assert.equal(result.status, 1, "filler alone is not an appended entry");
  assert.match(result.stderr, /filler|placeholder|nothing was appended/iu);
  assert.equal(git("rev-parse", "HEAD").stdout.trim(), before, "no commit for filler");
});

test("end to end: staging is pathspec-scoped — a sibling's staged file stays out of the close commit", () => {
  const { dir, git, log } = makeRepo();
  fs.writeFileSync(path.join(dir, "sibling.txt"), "someone else's work\n");
  git("add", "--", "sibling.txt");
  fs.writeFileSync(log, `${HEADER}\n${ENTRY}`);
  const result = run(dir, ["close"]);
  assert.equal(result.status, 2, `the sibling stays a named leftover: ${result.stderr}`);
  assert.equal(JSON.parse(result.stdout).clean, false);
  const touched = git("show", "--name-only", "--format=", "HEAD").stdout.split("\n").filter(Boolean);
  assert.deepEqual(touched, ["docs/LOGS.md"], "the close commit contains only the log");
  assert.match(git("status", "--porcelain").stdout, /^A  sibling\.txt$/mu, "the sibling's staging is untouched");
});

test("end to end: a foreign index.lock holder is a typed stall, never a lock race", () => {
  const { dir, git, log } = makeRepo();
  const lock = path.join(dir, ".git", "index.lock");
  fs.writeFileSync(lock, "held by someone else\n");
  fs.writeFileSync(log, `${HEADER}\n${ENTRY}`);
  const before = git("rev-parse", "HEAD").stdout.trim();
  const result = run(dir, ["close"]);
  assert.equal(result.status, 1, "a held lock stalls the close");
  assert.equal(result.stdout.trim(), "", "no report is printed for a stalled close");
  assert.match(result.stderr, /index\.lock/u, "the stall names the lock");
  assert.match(result.stderr, /stale|remove|retry/iu, "the stall names the repair");
  assert.equal(git("rev-parse", "HEAD").stdout.trim(), before, "nothing committed");
  assert.ok(fs.existsSync(lock), "the foreign lock is never removed");
});

test("end to end (carrier): a repeat close on an already-committed fragment exits 0 with a dedupe field", () => {
  const { dir, git } = makeRepo();
  fs.mkdirSync(path.join(dir, ".agentic-workflow", "journal"), { recursive: true });
  git("add", "-A");
  git("commit", "-q", "-m", "chore: carrier");
  fs.writeFileSync(
    path.join(dir, ".agentic-workflow", "journal", "20261105T100000Z-main-narrative-s1.md"),
    "## 2026-11-05T10:00Z — main — manual\n- **Commits:** 0\n- **Files:** —\n- **Summary:** Closed the loop.\n",
  );
  const first = run(dir, ["close"]);
  assert.equal(first.status, 0, first.stderr);
  const head = git("rev-parse", "HEAD").stdout.trim();
  const second = run(dir, ["close"]);
  assert.equal(second.status, 0, `a repeat close on the same fragment exits 0: ${second.stderr}`);
  const report = JSON.parse(second.stdout);
  assert.equal(report.committed, false);
  assert.equal(report.dedupe?.mode, "fragment");
  assert.equal(report.dedupe?.fragment, "20261105T100000Z-main-narrative-s1.md");
  assert.equal(git("rev-parse", "HEAD").stdout.trim(), head, "HEAD did not move");
});

console.log("PASS session-close-idempotency: repeat closes are no-ops, staging stays scoped, locks stall typed");
