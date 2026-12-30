#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/session-close/index.ts obligations=contract,failure-path

/**
 * session-close.test.mjs — the mechanical session close, tested against the
 * runtime `/log-session` calls.
 *
 * The end-to-end cases run in a throwaway git repository, because the two claims
 * that matter can only be shown there: the entry is **committed by construction**
 * (never left riding along), and whatever is still uncommitted is **named and not
 * swept up**.
 *
 * The log itself is appended by the sanctioned writer in these tests (`/log-session`
 * or the session hook); this script owns the append-only proof and the commit —
 * see the module header for why it must not write a `ledger-ownership@1` ledger.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  appendedOnly,
  commitSubject,
  parsePorcelain,
  renderEntry,
  summaries,
  unsupportedFileClaims,
} from "../src/session-close/index.ts";

/** The crate's entry and the subcommand this suite judges (issue #858): the
 *  `scripts/` forwarder the suite used to spawn is retired. */
const CRATE_CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "packages", "agentic-workflow", "bin", "agentic-workflow.ts");
const CRATE_COMMAND = "session-close";

const script = CRATE_CLI;

// ---------------------------------------------------------------------------
// Pure
// ---------------------------------------------------------------------------

test("renderEntry: the documented entry shape, manual kind", () => {
  const entry = renderEntry({
    timestamp: "2026-09-17T22:00Z",
    branch: "fix/182-x",
    commits: { count: 2, range: "abc12345…def67890" },
    files: "scripts/a.mjs, scripts/b.mjs",
    summary: "Made the receipt mechanical.",
    decisions: "Chose exit codes 0/2/3.",
    next: "Run /audit-pr.",
  });
  const lines = entry.trimEnd().split("\n");
  assert.equal(lines[0], "## 2026-09-17T22:00Z — fix/182-x — manual");
  assert.equal(lines[1], "- **Commits:** 2 (`abc12345…def67890`)");
  assert.equal(lines[2], "- **Files:** scripts/a.mjs, scripts/b.mjs");
  assert.equal(lines[3], "- **Summary:** Made the receipt mechanical.");
  assert.equal(lines[4], "- **Decisions:** Chose exit codes 0/2/3.");
  assert.equal(lines[5], "- **Next:** Run /audit-pr.");
});

test("renderEntry: auto kind carries only the mechanical facts", () => {
  const entry = renderEntry({ timestamp: "2026-09-17T22:00Z", branch: "main", kind: "auto", commits: { count: 0 }, files: "—" });
  assert.equal(entry, "## 2026-09-17T22:00Z — main — auto\n- **Commits:** 0\n- **Files:** —\n");
  assert.doesNotMatch(entry, /Summary|Decisions|Next/);
});

test("renderEntry: empty optional sections are omitted, never rendered blank", () => {
  const entry = renderEntry({ timestamp: "t", branch: "b", commits: { count: 0 }, files: "—", summary: "s", decisions: "  ", next: "" });
  assert.doesNotMatch(entry, /Decisions/);
  assert.doesNotMatch(entry, /Next/);
  assert.match(entry, /Summary:\*\* s/);
});

test("appendedOnly: a pure append passes and yields exactly the new bytes", () => {
  // S3 (issue #1161): filler bookkeeping (a placeholder `Summary: x`) never
  // satisfies append-detection — the appended entry carries a real Summary.
  const result = appendedOnly("# Log\n## old\n", "# Log\n## old\n## new\n- **Summary:** the new entry.\n");
  assert.equal(result.ok, true);
  assert.equal(result.added, "## new\n- **Summary:** the new entry.\n");
});

test("appendedOnly: rewriting, truncating or touching nothing is refused", () => {
  assert.equal(appendedOnly("# Log\n## old\n", "# Log\n## old edited\n").ok, false, "an edited past entry");
  assert.equal(appendedOnly("# Log\n## old\n", "# Log\n").ok, false, "a truncated log");
  assert.equal(appendedOnly("# Log\n", "# Log\n").ok, false, "no append at all");
  assert.equal(appendedOnly("# Log\n", "# Log\n\n   \n").ok, false, "whitespace is not an entry");
  assert.equal(appendedOnly("", "").ok, false);
});

test("appendedOnly: an untracked log is a valid baseline (empty prefix)", () => {
  const result = appendedOnly("", "## first entry\n- **Summary:** first real entry.\n");
  assert.equal(result.ok, true);
});

test("summaries / commitSubject: newest summary drives the subject, bounded and one line", () => {
  const log = "## a\n- **Summary:** first\n## b\n- **Summary:** second\n";
  assert.deepEqual(summaries(log), ["first", "second"]);
  assert.equal(commitSubject("second"), "second");
  assert.equal(commitSubject("Fixed the receipt. Also more."), "Fixed the receipt.");
  assert.equal(commitSubject("a\nb   c"), "a b c");
  assert.equal(commitSubject(""), "log session");
  assert.ok(commitSubject("x".repeat(200)).length <= 72);
});

test("parsePorcelain: staged, modified and untracked entries", () => {
  assert.deepEqual(parsePorcelain("M  docs/LOGS.md\n?? tmp/x\n M src/a.mjs\n"), [
    { status: "M", path: "docs/LOGS.md" },
    { status: "??", path: "tmp/x" },
    { status: "M", path: "src/a.mjs" },
  ]);
  assert.deepEqual(parsePorcelain(""), []);
  assert.deepEqual(parsePorcelain(null), []);
});

// ---------------------------------------------------------------------------
// End to end in a throwaway repository
// ---------------------------------------------------------------------------

const HEADER = "# Session log\n\n<!-- entries below -->\n";

const makeRepo = (): { dir: string; git: (...args: string[]) => { stdout: string }; log: string } => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "session-close-"));
  const git = (...args: string[]): { stdout: string } => spawnSync("git", ["-c", "user.name=Tester", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", ...args], { cwd: dir, encoding: "utf8" });
  git("init", "-q", "-b", "main");
  fs.mkdirSync(path.join(dir, "docs"), { recursive: true });
  fs.writeFileSync(path.join(dir, "docs/LOGS.md"), HEADER);
  git("add", "-A");
  git("commit", "-q", "-m", "chore: seed");
  return { dir, git, log: path.join(dir, "docs/LOGS.md") };
};

const run = (dir: string, args: string[]) => spawnSync(process.execPath, [script, CRATE_COMMAND, ...args], { cwd: dir, encoding: "utf8" });

test("end to end: an appended entry is committed alone and the tree ends clean", () => {
  const { dir, git, log } = makeRepo();
  fs.writeFileSync(log, `${HEADER}\n## 2026-09-17T22:00Z — main — manual\n- **Commits:** 0 (\`abc…def\`)\n- **Files:** —\n- **Summary:** Closed the loop.\n`);
  const result = run(dir, ["close"]);
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.clean, true);
  assert.deepEqual(report.leftovers, []);
  assert.equal(report.log, "docs/LOGS.md");

  // S2 (issue #1161): the auto-generated subject is normalized to pass the
  // scaffold's commitlint subject-case / subject-full-stop rules — first letter
  // lowered, trailing full stop dropped.
  assert.match(git("log", "-1", "--format=%s").stdout.trim(), /^docs\(log\): closed the loop$/);
  const touched = git("show", "--name-only", "--format=", "HEAD").stdout.split("\n").filter(Boolean);
  assert.deepEqual(touched, ["docs/LOGS.md"], "the commit contains the log and nothing else");
  assert.equal(git("status", "--porcelain").stdout.trim(), "", "nothing is left uncommitted");
});

test("end to end: render prints the entry with the real git facts and writes nothing", () => {
  const { dir, git } = makeRepo();
  const before = git("rev-parse", "HEAD").stdout.trim();
  const result = run(dir, ["render", "--summary", "Rendered only.", "--decisions", "d", "--next", "n"]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /^## \d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?Z — main — manual$/m);
  assert.match(result.stdout, /- \*\*Commits:\*\* 0/);
  assert.match(result.stdout, /- \*\*Summary:\*\* Rendered only\./);
  assert.equal(git("rev-parse", "HEAD").stdout.trim(), before);
  assert.equal(git("status", "--porcelain").stdout.trim(), "", "render is read-only");
});

test("end to end: closing with no appended entry is refused, not committed", () => {
  const { dir, git } = makeRepo();
  const before = git("rev-parse", "HEAD").stdout.trim();
  const result = run(dir, ["close"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /was not appended to/i);
  assert.equal(git("rev-parse", "HEAD").stdout.trim(), before, "no empty log commit");
});

test("end to end: a rewritten past entry is refused (the log only ever grows)", () => {
  const { dir, log } = makeRepo();
  fs.writeFileSync(log, HEADER.replace("# Session log", "# Renamed log"));
  const result = run(dir, ["close"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /not a prefix/i);
});

test("end to end: a leftover file is named, and is NOT swept into the commit", () => {
  const { dir, git, log } = makeRepo();
  fs.writeFileSync(path.join(dir, "stranded.txt"), "work in progress\n");
  fs.writeFileSync(log, `${HEADER}\n## e\n- **Summary:** Half done.\n`);
  const result = run(dir, ["close"]);
  assert.equal(result.status, 2, "a dirty tree after close is exit 2, never a silent success");
  const report = JSON.parse(result.stdout);
  assert.equal(report.clean, false);
  assert.ok(report.leftovers.some((l: string) => l.includes("stranded.txt")), "the blocker names the path");
  const touched = git("show", "--name-only", "--format=", "HEAD").stdout.split("\n").filter(Boolean);
  assert.deepEqual(touched, ["docs/LOGS.md"], "only the log was committed");
  assert.ok(fs.existsSync(path.join(dir, "stranded.txt")), "the stranded file is untouched");
});

test("end to end: a missing log file is refused rather than invented", () => {
  const { dir, log } = makeRepo();
  fs.rmSync(log);
  const result = run(dir, ["close"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /no session log/i);
});

test("end to end: render refuses a manual entry with no summary — the facts are free, the narrative is not", () => {
  const { dir } = makeRepo();
  const result = run(dir, ["render", "--decisions", "something"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /--summary is required/i);
});

test("end to end: an unknown command is a usage error", () => {
  const { dir } = makeRepo();
  const result = run(dir, ["frobnicate"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /usage/i);
});

test("end to end: an unknown or misspelled flag is refused, never silently defaulted (F5)", () => {
  const { dir } = makeRepo();
  const result = run(dir, ["render", "--summry", "hi"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /unknown flag: --summry/);
});

test("end to end: --flag=value is accepted (F5)", () => {
  const { dir } = makeRepo();
  const result = run(dir, ["render", "--summary=did a thing"]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /did a thing/);
});

test("end to end: an explicit --base that does not resolve is refused, never silently replaced (F7)", () => {
  const { dir } = makeRepo();
  const result = run(dir, ["render", "--base", "refs/does/not/exist", "--summary", "hi"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /--base refs\/does\/not\/exist does not resolve/);
  assert.equal(result.stdout.trim(), "", "no entry is printed for an unresolvable base");
});

test("end to end: an unresolvable HEAD fails the baseline closed, never an empty baseline (F8)", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "session-close-nohead-"));
  const git = (...args: string[]): { stdout: string } => spawnSync("git", ["-c", "user.name=Tester", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", ...args], { cwd: dir, encoding: "utf8" }) as { stdout: string };
  git("init", "-q", "-b", "main");
  fs.mkdirSync(path.join(dir, "docs"), { recursive: true });
  fs.writeFileSync(path.join(dir, "docs/LOGS.md"), "## an entry\n- **Summary:** hi\n");
  const result = run(dir, ["close"]);
  assert.equal(result.status, 1, "an unreadable HEAD must not be treated as an empty baseline");
  assert.match(result.stderr, /HEAD does not resolve/);
});

// ---------------------------------------------------------------------------
// #318 S9 4b — the narrative may not lie about the tree
//
// `render` computes the facts (commits, files, branch). Summary/Decisions/Next
// are prose a model supplies, and prose is where a stale view of the branch
// becomes a claim nobody re-derives: this feature's first session logged
// "Skipped: S3 (no `.github/PULL_REQUEST_TEMPLATE.md` exists)" while both
// templates sat on disk carrying that exact section, and "40 rows, all planned"
// against a ledger at 38 verified. A log that lies is worse than no log.
// ---------------------------------------------------------------------------

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");

test("#318: a path called absent while it exists is a contradiction", () => {
  const claims = unsupportedFileClaims("Skipped: S3 (no `.github/PULL_REQUEST_TEMPLATE.md` exists)", repoRoot);
  assert.equal(claims.length, 1);
  assert.equal(claims[0].path, ".github/PULL_REQUEST_TEMPLATE.md");
  assert.match(claims[0].reason, /claimed absent but it exists/);
});

test("#318: a path called present while it is missing is a contradiction", () => {
  const claims = unsupportedFileClaims("the fix landed in `scripts/this-was-never-written.mjs`", repoRoot);
  assert.equal(claims.length, 1);
  assert.match(claims[0].reason, /claimed present but it does not exist/);
});

test("#318: prose the tree supports passes untouched", () => {
  assert.deepEqual(unsupportedFileClaims("landed in `packages/agentic-workflow/src/session-close/index.ts`", repoRoot), []);
  assert.deepEqual(unsupportedFileClaims("no design opinion was recorded", repoRoot), [],
    "a sentence with no path is an opinion, not a claim");
});

test("#318: the render refuses a contradicted narrative, and prints why", () => {
  const result = spawnSync(
    process.execPath,
    [script, CRATE_COMMAND, "render", "--summary", "Skipped S3: no `.github/PULL_REQUEST_TEMPLATE.md` exists"],
    { cwd: repoRoot, encoding: "utf8" },
  );
  assert.notEqual(result.status, 0, "a false claim must not reach the log");
  assert.match(result.stderr, /contradicts the tree/);
  assert.match(result.stderr, /PULL_REQUEST_TEMPLATE\.md/);
});

// ---
// Fragment-carrier mode (issue #405, unit docs/fix/405-journal-fragments/)
// ---

test("end to end (carrier): new fragments are committed alone and the tree ends clean", () => {
  const { dir, git } = makeRepo();
  fs.mkdirSync(path.join(dir, ".agentic-workflow", "journal"), { recursive: true });
  git("add", "-A");
  git("commit", "-q", "-m", "chore: carrier");
  fs.writeFileSync(
    path.join(dir, ".agentic-workflow", "journal", "20261105T100000Z-main-narrative-s1.md"),
    "## 2026-11-05T10:00Z — main — manual\n- **Commits:** 0\n- **Files:** —\n- **Summary:** Closed the loop.\n",
  );
  const result = run(dir, ["close"]);
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.fragments, 1);
  assert.equal(report.clean, true);
  assert.match(report.subject, /Closed the loop/);
  assert.match(git("log", "--format=%s", "-1").stdout, /^docs\(log\): /);
});

test("end to end (carrier): a touched docs/LOGS.md is refused — the aggregator owns the journal (AC1)", () => {
  const { dir, log } = makeRepo();
  fs.mkdirSync(path.join(dir, ".agentic-workflow", "journal"), { recursive: true });
  fs.writeFileSync(
    path.join(dir, ".agentic-workflow", "journal", "20261105T100000Z-main-narrative-s1.md"),
    "## 2026-11-05T10:00Z — main — manual\n- **Summary:** x\n",
  );
  fs.writeFileSync(log, `${HEADER}\n## direct append\n`);
  const result = run(dir, ["close"]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /aggregator owns the journal/);
});

test("end to end (carrier): --log names the journal the guard protects, never a silent no-op", () => {
  const { dir, log } = makeRepo();
  fs.mkdirSync(path.join(dir, ".agentic-workflow", "journal"), { recursive: true });
  fs.writeFileSync(
    path.join(dir, ".agentic-workflow", "journal", "20261105T100000Z-main-narrative-s1.md"),
    "## 2026-11-05T10:00Z — main — manual\n- **Summary:** x\n",
  );
  const other = path.join(dir, "docs", "OTHER.md");
  fs.writeFileSync(other, "## other\n");
  fs.appendFileSync(other, "## touched\n");
  const refused = run(dir, ["close", "--log", "docs/OTHER.md"]);
  assert.equal(refused.status, 1, refused.stdout);
  assert.match(refused.stderr, /docs\/OTHER\.md was modified while the fragment carrier/);

  fs.writeFileSync(other, "## other\n");
  fs.appendFileSync(log, "## untouched journal\n");
  const clean = run(dir, ["close"]);
  assert.equal(clean.status, 1, "the default guard still refuses a touched docs/LOGS.md");
  assert.match(clean.stderr, /docs\/LOGS\.md was modified while the fragment carrier/);
});

test("end to end (carrier): no new fragment, an edited fragment and a deleted fragment are each refused", () => {
  const { dir, git } = makeRepo();
  fs.mkdirSync(path.join(dir, ".agentic-workflow", "journal"), { recursive: true });
  fs.writeFileSync(
    path.join(dir, ".agentic-workflow", "journal", "20261105T100000Z-main-narrative-s1.md"),
    "## 2026-11-05T10:00Z — main — manual\n- **Summary:** old\n",
  );
  git("add", "-A");
  git("commit", "-q", "-m", "chore: carrier");

  // S3 (issue #1161): an already-committed session re-closes as a dedupe no-op
  // (exit 0, no new fragment, no stub) — the fragment refusal moved to the
  // `none` case below, which is the carrier's guard on a journal that is clean.
  const none = run(dir, ["close"]);
  assert.equal(none.status, 0, none.stderr);
  assert.equal(JSON.parse(none.stdout).dedupe?.mode, "fragment");

  fs.writeFileSync(
    path.join(dir, ".agentic-workflow", "journal", "20261105T100000Z-main-narrative-s1.md"),
    "## 2026-11-05T10:00Z — main — manual\n- **Summary:** rewritten\n",
  );
  const edited = run(dir, ["close"]);
  assert.equal(edited.status, 1);
  assert.match(edited.stderr, /append-only holds at fragment level/);

  fs.writeFileSync(
    path.join(dir, ".agentic-workflow", "journal", "20261105T100000Z-main-narrative-s1.md"),
    "## 2026-11-05T10:00Z — main — manual\n- **Summary:** old\n",
  );
  fs.rmSync(path.join(dir, ".agentic-workflow", "journal", "20261105T100000Z-main-narrative-s1.md"));
  const deleted = run(dir, ["close"]);
  assert.equal(deleted.status, 1);
  assert.match(deleted.stderr, /deletion is a lost entry/);
});

test("end to end (carrier): a malformed name is refused before anything is staged (issue #452)", () => {
  const { dir, git } = makeRepo();
  fs.mkdirSync(path.join(dir, ".agentic-workflow", "journal"), { recursive: true });
  git("add", "-A");
  git("commit", "-q", "-m", "chore: carrier");
  const before = git("rev-parse", "HEAD").stdout.trim();
  fs.writeFileSync(
    path.join(dir, ".agentic-workflow", "journal", "20261108T121830Z-main-manual-narrative-local.md"),
    "## 2026-11-08T12:18:30Z — main — manual\n- **Summary:** the incident's name\n",
  );
  const result = run(dir, ["close"]);
  assert.equal(result.status, 1, result.stdout);
  // The today-shape parses back with the writer label folded into the branch
  // slug (`main-manual`), so the refusal is the name/heading contradiction —
  // the same predicate, one step earlier than the aggregator.
  assert.match(result.stderr, /main-manual-narrative-local\.md/u);
  assert.match(result.stderr, /name and bytes must agree/u);
  assert.equal(git("rev-parse", "HEAD").stdout.trim(), before, "nothing was committed");
  assert.match(git("status", "--porcelain").stdout, /^\?\? \.agentic-workflow\//mu, "the fragment is still untracked, not staged");
});

test("end to end (carrier): a non-newline-terminated body is refused before anything is staged (issue #452)", () => {
  const { dir, git } = makeRepo();
  fs.mkdirSync(path.join(dir, ".agentic-workflow", "journal"), { recursive: true });
  git("add", "-A");
  git("commit", "-q", "-m", "chore: carrier");
  const before = git("rev-parse", "HEAD").stdout.trim();
  fs.writeFileSync(
    path.join(dir, ".agentic-workflow", "journal", "20261108T121830Z-main-narrative-local.md"),
    "## 2026-11-08T12:18:30Z — main — manual\n- **Summary:** no terminator",
  );
  const result = run(dir, ["close"]);
  assert.equal(result.status, 1, result.stdout);
  assert.match(result.stderr, /not a newline-terminated entry block/u);
  assert.equal(git("rev-parse", "HEAD").stdout.trim(), before, "nothing was committed");
});

console.log("PASS session-close: facts computed, entry committed alone, leftovers named not swept");


/* --------------------------------- #1129: close opts its own commit out of the hook */

test("#1129 close: the fragment commit sets the telemetry hook skip hatch for itself", () => {
  const { dir, git } = makeRepo();
  // A pre-commit hook that records the env it saw and fails the commit when the
  // hatch is absent — the hook is installed on the fixture, so a close that
  // did not opt out would lose its own commit.
  const hookPath = path.join(dir, ".git", "hooks", "pre-commit");
  fs.mkdirSync(path.dirname(hookPath), { recursive: true });
  // The marker is written OUTSIDE the fixture tree: a marker inside would be an
  // unrelated leftover that makes the close's own `clean` verdict false.
  const saw = path.join(path.dirname(dir), "hook-saw.txt");
  fs.writeFileSync(
    hookPath,
    `#!/usr/bin/env bash
if [ "\${AGENTIC_WORKFLOW_SKIP_TELEMETRY_HOOK:-}" = "1" ]; then
  printf 'skip=1\\n' > ${JSON.stringify(saw)}
  exit 0
fi
printf 'skip=0\\n' > ${JSON.stringify(saw)}
printf 'telemetry pre-commit: reconstructor ran inside the close commit\\n' >&2
exit 1
`,
    { mode: 0o755 },
  );
  fs.mkdirSync(path.join(dir, ".agentic-workflow", "journal"), { recursive: true });
  git("add", "-A");
  git("commit", "-q", "-m", "chore: carrier");
  fs.writeFileSync(
    path.join(dir, ".agentic-workflow", "journal", "20261105T100000Z-main-narrative-s1.md"),
    "## 2026-11-05T10:00Z — main — manual\n- **Commits:** 0\n- **Files:** —\n- **Summary:** Closed the loop.\n",
  );
  const result = run(dir, ["close"]);
  assert.equal(result.status, 0, `the fragment commit must survive the hook: ${result.stderr}`);
  assert.equal(fs.readFileSync(saw, "utf8").trim(), "skip=1", "the close's own commit carried the skip hatch");
  assert.match(git("log", "--format=%s", "-1").stdout, /^docs\(log\): /);
});

test("#1129 close: the append-only close commit likewise carries the skip hatch", () => {
  const { dir, git, log } = makeRepo();
  const hookPath = path.join(dir, ".git", "hooks", "pre-commit");
  fs.mkdirSync(path.dirname(hookPath), { recursive: true });
  // The marker is written OUTSIDE the fixture tree: a marker inside would be an
  // unrelated leftover that makes the close's own `clean` verdict false.
  const saw = path.join(path.dirname(dir), "hook-saw.txt");
  fs.writeFileSync(
    hookPath,
    `#!/usr/bin/env bash
if [ "\${AGENTIC_WORKFLOW_SKIP_TELEMETRY_HOOK:-}" = "1" ]; then
  printf 'skip=1\\n' > ${JSON.stringify(saw)}
  exit 0
fi
printf 'skip=0\\n' > ${JSON.stringify(saw)}
printf 'telemetry pre-commit: reconstructor ran inside the close commit\\n' >&2
exit 1
`,
    { mode: 0o755 },
  );
  fs.writeFileSync(log, `${HEADER}\n## 2026-09-17T22:00Z — main — manual\n- **Commits:** 0\n- **Files:** —\n- **Summary:** Closed the loop.\n`);
  const result = run(dir, ["close"]);
  assert.equal(result.status, 0, `the append-only commit must survive the hook: ${result.stderr}`);
  assert.equal(fs.readFileSync(saw, "utf8").trim(), "skip=1", "the close's own commit carried the skip hatch");
  assert.match(git("log", "--format=%s", "-1").stdout, /^docs\(log\): /);
});
