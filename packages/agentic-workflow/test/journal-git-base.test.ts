#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/journal/block.ts,packages/agentic-workflow/src/journal/fragment.ts,packages/agentic-workflow/src/journal/write.ts,packages/agentic-workflow/src/session-close/index.ts obligations=contract,failure-path,compat

/**
 * journal-git-base.test.ts — the journal/session writer's git-base chain, the
 * invalid-header refusal, and commitlint-safe subjects (issue #1161, S2).
 *
 * The defect this suite pins (audit 2026-12-29 Fst-S2 + Fmw-33, reproduced in
 * sos and webs): the writer hard-pinned `origin/main` as its git-facts base,
 * so an orphan-`main`, dev-rooted, or upstream-less clone crashed the whole
 * write (`git diff origin/main...HEAD: no merge base`) and the bare-retry
 * fallback shipped placeholder fragments (`Summary: x`). Separately,
 * `session-close close`'s auto-generated commit subject was refused by the
 * same scaffold's commitlint (`subject-case`, webs ×2) — two subsystems of one
 * workflow contradicting each other.
 *
 * Contract under test:
 *   - the base resolution chain reads upstream → the repository's default
 *     branch → an explicit `--base`, never `origin/main` first: an orphan
 *     `main` clone with no `--base` degrades to default-branch facts, no
 *     crash; an explicit `--base` that does not resolve is still refused;
 *   - a fragment whose mechanical header is invalid is refused-or-replaced:
 *     a placeholder `Summary: x` fragment never ships — the write is refused
 *     with a named repair, and a valid header passes;
 *   - `session-close close` writes a commit subject that passes the crate's
 *     own conventional-commit contract (`CONVENTIONAL_RE`): the summary's
 *     leading prose can never make the subject start lowercase-after-colon or
 *     break the `docs(log): <subject>` grammar;
 *   - the writer never crashes on a repo whose `origin/main` does not exist
 *     but whose upstream (or default branch) does — the range is computed
 *     from the resolved base.
 *
 * Written red-first (IR4): the reordered chain, the header-validity pass and
 * the subject normalization do not exist yet when this suite lands.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

import { resolveBase } from "../src/journal/block.ts";
import { CONVENTIONAL_RE } from "../src/runner/lib.ts";
import { commitSubject, commitlintSubject } from "../src/session-close/index.ts";

const BIN = fileURLToPath(new URL("../bin/agentic-workflow.ts", import.meta.url));
const JOURNAL_DIR = ".agentic-workflow/journal";

let scratch: string;
let copies = 0;

before(() => {
  scratch = fs.mkdtempSync(path.join(os.tmpdir(), "journal-git-base-"));
});

after(() => {
  fs.rmSync(scratch, { recursive: true, force: true });
});

const GIT_ENV_SCRUB = [
  "GIT_DIR",
  "GIT_WORK_TREE",
  "GIT_INDEX_FILE",
  "GIT_OBJECT_DIRECTORY",
  "GIT_ALTERNATE_OBJECT_DIRECTORIES",
  "GIT_COMMON_DIR",
  "GIT_NAMESPACE",
  "GIT_CEILING_DIRECTORIES",
];

function scrubEnv(): Record<string, string | undefined> {
  const clean: Record<string, string | undefined> = { ...process.env };
  for (const name of GIT_ENV_SCRUB) delete clean[name];
  return clean;
}

function git(dir: string, ...args: string[]): string {
  const result = spawnSync(
    "git",
    ["-c", "user.name=test", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", "-C", dir, ...args],
    { encoding: "utf8", env: scrubEnv() },
  );
  if (result.status !== 0) throw new Error(`git ${args.join(" ")} in ${dir} failed: ${result.stderr}`);
  return result.stdout.trimEnd();
}

/** A repo on the given branch, seeded, with an opt-in fragment carrier. */
function repo(branch: string, { carrier = true, orphan = false }: { carrier?: boolean; orphan?: boolean } = {}): string {
  const dir = path.join(scratch, `repo-${++copies}`);
  fs.mkdirSync(dir, { recursive: true });
  if (orphan) {
    // An orphan `main`: no parent commit, `main` exists but carries no shared
    // history with any branch — the sos clone shape the audit mined.
    git(dir, "init", "-q", "-b", branch);
    fs.writeFileSync(path.join(dir, "seed.txt"), "orphan\n");
    git(dir, "add", "seed.txt");
    git(dir, "commit", "-qm", "seed: orphan root");
  } else {
    git(dir, "init", "-q", "-b", branch);
    fs.mkdirSync(path.join(dir, "docs"), { recursive: true });
    fs.writeFileSync(path.join(dir, "docs/LOGS.md"), "# Session log\n\nheader\n");
    git(dir, "add", "-A");
    git(dir, "commit", "-qm", "base");
  }
  if (carrier) fs.mkdirSync(path.join(dir, JOURNAL_DIR), { recursive: true });
  return dir;
}

const runCli = (args: string[], cwd: string, options: Record<string, unknown> = {}) =>
  spawnSync(process.execPath, [BIN, ...args], { encoding: "utf8", cwd, env: scrubEnv(), ...options });

/* ------------------------------------------------------- base-resolution chain */

test("base: a clone with upstream resolves the upstream first — never origin/main by default", () => {
  const dir = repo("feat/x");
  // A bare remote and a tracking upstream on the feature branch.
  const remote = path.join(scratch, `remote-${++copies}.git`);
  git(scratch, "init", "-q", "--bare", remote);
  git(dir, "remote", "add", "origin", remote);
  git(dir, "push", "-q", "origin", "feat/x");
  git(dir, "fetch", "-q", "origin");
  git(dir, "branch", "--set-upstream-to=origin/feat/x");
  const base = resolveBase(dir);
  assert.equal(base, "@{upstream}", "the chain resolves the upstream ref first");
});

test("base: an orphan-`main` clone with no --base degrades to default-branch facts, no crash", () => {
  // The sos field shape (audit Fst-S2): the clone's `main` is an orphan, the
  // feature branch has its own root, and there is NO merge base between them
  // — `git diff main...HEAD` answers `fatal: main...HEAD: no merge base`
  // (exit 128). The writer must degrade, not crash the whole write.
  const dir = repo("dev", { orphan: true });
  git(dir, "branch", "main"); // an orphan `main` with no shared history
  git(dir, "checkout", "-q", "--orphan", "feature/orphan");
  git(dir, "commit", "-q", "--allow-empty", "-m", "orphan feature root");
  const base = resolveBase(dir, undefined);
  assert.notEqual(base, "origin/main", "origin/main is never the first candidate");
  const run = runCli(
    ["journal", "write", "--kind", "narrative", "--summary", "Survived an orphan clone.", "--session", "s-orphan"],
    dir,
  );
  assert.equal(run.status, 0, `journal write crashed on the orphan clone: ${run.stderr}`);
  const receipt = JSON.parse(run.stdout);
  assert.equal(receipt.ok, true);
  const body = fs.readFileSync(receipt.path, "utf8");
  assert.match(body, /- \*\*Commits:\*\* \d+/u, "the facts block is emitted even when the range is empty");
});

test("base: an explicit --base that does not resolve is refused, never silently replaced", () => {
  const dir = repo("main");
  assert.throws(() => resolveBase(dir, "refs/does/not/exist"), /--base refs\/does\/not\/exist does not resolve/);
  const run = runCli(
    ["session-close", "render", "--base", "refs/does/not/exist", "--summary", "hi"],
    dir,
  );
  assert.equal(run.status, 1, run.stdout);
  assert.match(run.stderr, /--base refs\/does\/not\/exist does not resolve/);
});

/* --------------------------------------------------------- invalid-header refusal */

test("header: a placeholder `Summary: x` narrative is refused with a named repair — never shipped", () => {
  const dir = repo("main");
  const run = runCli(
    ["journal", "write", "--kind", "narrative", "--summary", "x", "--session", "s-placeholder"],
    dir,
  );
  assert.equal(run.status, 2, `a placeholder must refuse, got status ${run.status}: ${run.stdout}`);
  assert.match(run.stderr, /SUMMARY|placeholder|filler|real/i, "the refusal names the repair");
  const names = fs.existsSync(path.join(dir, JOURNAL_DIR)) ? fs.readdirSync(path.join(dir, JOURNAL_DIR)) : [];
  assert.deepEqual(names, [], "no placeholder fragment was written");
});

test("header: a real single-sentence summary passes the validity check", () => {
  const dir = repo("main");
  const run = runCli(
    ["journal", "write", "--kind", "narrative", "--summary", "Landed the readers fix.", "--session", "s-real"],
    dir,
  );
  assert.equal(run.status, 0, run.stderr);
  const receipt = JSON.parse(run.stdout);
  assert.match(fs.readFileSync(receipt.path, "utf8"), /- \*\*Summary:\*\* Landed the readers fix\./u);
});

/* ----------------------------------------------------- commitlint-safe subjects */

/**
 * commitlint's `@commitlint/config-conventional` `subject-case` rule: a subject
 * must NOT match sentence-case / start-case / pascal-case / upper-case. Case
 * semantics per the rule reference: sentence-case = its first ASCII letter is
 * uppercase; start-case = every word starts uppercase.
 */
function subjectCaseViolations(subject: string): string[] {
  const firstLetter = /[A-Za-z]/u.exec(subject)?.[0];
  const violations: string[] = [];
  if (firstLetter !== undefined && firstLetter === firstLetter.toUpperCase()) violations.push("sentence-case");
  const words = subject.split(/[ \t_-]+/u).filter(Boolean);
  if (words.length > 0 && words.every((word) => {
    const letter = /[A-Za-z]/u.exec(word)?.[0];
    return letter === undefined || letter === letter.toUpperCase();
  })) violations.push("start-case");
  if (subject.length > 0 && subject === subject.toUpperCase() && /[A-Z]/u.test(subject)) violations.push("upper-case");
  return violations;
}

test("subject: the close's auto-generated subject passes the crate's conventional-commit contract", () => {
  const dir = repo("main");
  // The webs reproduction (audit Fmw-33): a summary whose first ASCII letter is
  // uppercase (`Close note: …`) became sentence-case after `docs(log): ` and
  // commitlint's `subject-case` refused it.
  const written = runCli(
    ["journal", "write", "--kind", "narrative", "--summary", "Close note: landed the readers fix", "--session", "s-subject"],
    dir,
  );
  assert.equal(written.status, 0, written.stderr);
  const close = runCli(["session-close", "close"], dir);
  assert.equal(close.status, 0, close.stderr);
  const subject = git(dir, "log", "-1", "--format=%s");
  assert.match(subject, CONVENTIONAL_RE, `the subject "${subject}" must pass the conventional-commit contract`);
  assert.match(subject, /^docs\(log\): /u, "the docs(log) scope is kept");
  const body = subject.replace(/^docs\(log\): /u, "");
  assert.deepEqual(subjectCaseViolations(body), [], `the subject body "${body}" must not trip commitlint subject-case`);
});

test("subject: a lowercase-summary body passes the subject-case rule unchanged", () => {
  const normalized = commitSubject("closed the loop on the readers fix.", "session entry");
  assert.equal(/^[a-z]/u.test(normalized), true, "a lowercase subject body is already commitlint-safe");
  assert.deepEqual(subjectCaseViolations(normalized), []);
});

test("subject: an uppercase-leading summary is normalized to a commitlint-safe body", () => {
  const normalized = commitlintSubject("Close note: landed the readers fix.", "session entry");
  assert.deepEqual(
    subjectCaseViolations(normalized),
    [],
    `the normalized body "${normalized}" must not trip commitlint's subject-case`,
  );
  assert.equal(normalized, "close note: landed the readers fix", "first letter lowered, trailing full stop dropped");
});

test("subject: an empty or whitespace summary still yields a conventional subject", () => {
  const normalized = commitSubject("   ", "session entry");
  const subject = `docs(log): ${normalized}`;
  assert.match(subject, CONVENTIONAL_RE);
  assert.equal(normalized, "session entry", "the fallback is the conventional default");
});
