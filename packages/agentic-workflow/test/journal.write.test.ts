/**
 * journal.write.test.mjs — the programmatic fragment writer and the
 * validate-only carrier check (issue #452, unit
 * docs/fix/452-journal-fragment-validation/).
 *
 * This suite is the unit's frozen-failure corpus (owner S10/S14), and it was
 * observed RED before the operations existed: the write CLI answered
 * `JOURNAL REFUSAL — journal requires the aggregate or name operation` and the
 * carrier check was unreachable, while the repository's own committed
 * `…-manual-narrative-local.md` fragment (PR #457's class, committed again by
 * `3c2b64a9` without its trailing newline) kept the S15 probe red.
 *
 * What it pins:
 *
 *  - **The model supplies fields, never a filename.** `journal write` computes
 *    the UTC second, the branch (git), the session slug and the name, renders
 *    the block through the one narrative owner, self-validates the name and
 *    lands the file; an unknown flag is a refusal, never a name.
 *  - **The today-shapes are refused.** The `manual` label in the kind slot and
 *    a non-`## `-headed body are refusals, not writes — the library checks they
 *    pin already exist and are not re-implemented here.
 *  - **The carrier check is validate-only.** `journal aggregate --check` lists
 *    *every* fault in the carrier, exits 2, and moves no byte; a conforming
 *    carrier (with its `.gitkeep` placeholder) passes.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import { renderEntry } from "../src/log/render.ts";
import { JOURNAL_DIR, fragmentName, parseFragmentName } from "../src/journal/fragment.ts";
import { git, sandboxGitEnv } from "./fixtures.ts";
import { tempRoot } from "../../../scripts/temp-root.ts";

const binPath = new URL("../bin/agentic-workflow.ts", import.meta.url).pathname;
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const sessionClose = path.join(repoRoot, "packages", "agentic-workflow", "bin", "agentic-workflow.ts");

/** A pinned write-time second: the CLI's `--timestamp` keeps names stable. */
const PINNED = "2026-11-08T12:30:00Z";

function tmp(label: string): string {
  return tempRoot(`journal-write-${label}-`);
}

function newRepo(label: string, { carrier = true }: { carrier?: boolean } = {}): string {
  const dir = tmp(label);
  const r = spawnSync("git", ["-c", "user.name=test", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", "init", "-q", "-b", "main", dir], { encoding: "utf8", env: sandboxGitEnv() });
  assert.equal(r.status, 0, r.stderr);
  fs.mkdirSync(path.join(dir, "docs"), { recursive: true });
  fs.writeFileSync(path.join(dir, "docs/LOGS.md"), "# Session log\n\nheader\n");
  git(dir, "add", "-A");
  git(dir, "commit", "-qm", "base");
  if (carrier) fs.mkdirSync(path.join(dir, JOURNAL_DIR), { recursive: true });
  return dir;
}

function runCli(args: string[], cwd: string, options: Record<string, unknown> = {}): { status: number | null; stdout: string; stderr: string } {
  return spawnSync(process.execPath, [binPath, ...args], {
    encoding: "utf8",
    cwd,
    env: sandboxGitEnv(),
    ...options,
  });
}

const names = (dir: string): string[] => fs.readdirSync(path.join(dir, JOURNAL_DIR)).sort();

// ── write — fields in, one conforming fragment out (S1) ───────────────────

test("journal write: field arguments land one conforming fragment", () => {
  const repo = newRepo("fields");
  const run = runCli(
    [
      "journal",
      "write",
      "--kind",
      "narrative",
      "--summary",
      "Did the thing.",
      "--decisions",
      "Chose the cheap route.",
      "--next",
      "Run the gate.",
      "--session",
      "s1",
      "--timestamp",
      PINNED,
    ],
    repo,
  );
  assert.equal(run.status, 0, run.stderr);
  const receipt = JSON.parse(run.stdout);
  assert.equal(receipt.ok, true);
  assert.equal(receipt.name, "20261108T123000Z-main-narrative-s1.md");
  const files = names(repo);
  assert.deepEqual(files, ["20261108T123000Z-main-narrative-s1.md"]);
  const body = fs.readFileSync(path.join(repo, JOURNAL_DIR, files[0]), "utf8");
  assert.ok(body.startsWith("## "), "one entry block");
  assert.ok(body.endsWith("\n"), "newline-terminated");
  assert.ok(!body.includes("\r"), "CR-free");
  assert.match(body, /- \*\*Summary:\*\* Did the thing\./u);
  assert.match(body, /- \*\*Decisions:\*\* Chose the cheap route\./u);
  assert.match(body, /- \*\*Next:\*\* Run the gate\./u);
  const parsed = parseFragmentName(receipt.name)!;
  assert.deepEqual(
    { branch: parsed.branch, kind: parsed.kind, sessionId: parsed.sessionId },
    { branch: "main", kind: "narrative", sessionId: "s1" },
  );
});

test("journal write: the block equals the session-close renderer for the same facts", () => {
  const repo = newRepo("parity");
  git(repo, "commit", "-q", "--allow-empty", "-m", "second");
  const cells = ["--summary", "Same prose.", "--decisions", "Same choice.", "--next", "Same next."];
  const writer = spawnSync(process.execPath, [sessionClose, "session-close", "render", ...cells], {
    encoding: "utf8",
    cwd: repo,
    env: sandboxGitEnv(),
  });
  assert.equal(writer.status, 0, writer.stderr);
  const run = runCli(["journal", "write", "--kind", "narrative", "--session", "s1", ...cells], repo);
  assert.equal(run.status, 0, run.stderr);
  const receipt = JSON.parse(run.stdout);
  const block = fs.readFileSync(receipt.path, "utf8").split("\n");
  const rendered = writer.stdout.split("\n");
  // The heading label is the entry's own (`narrative` for a fragment, `manual`
  // for the journal writer); every fact and prose cell below it must agree.
  assert.match(block[0], /^## \d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z — main — narrative$/u);
  assert.match(rendered[0], /^## \d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z — main — manual$/u);
  assert.deepEqual(block.slice(1), rendered.slice(1), "facts and prose cells are one renderer's bytes");
});

test("journal write: --content - writes the stdin bytes unchanged", () => {
  const repo = newRepo("stdin");
  const input = "## 2026-11-08T12:30:00Z — main — narrative\n- **Summary:** from stdin\n";
  const run = runCli(["journal", "write", "--kind", "narrative", "--session", "s1", "--content", "-"], repo, {
    input,
  });
  assert.equal(run.status, 0, run.stderr);
  const receipt = JSON.parse(run.stdout);
  assert.equal(fs.readFileSync(receipt.path, "utf8"), input);
});

test("journal write: the manual label in the kind slot is refused", () => {
  const repo = newRepo("manual-kind");
  const run = runCli(["journal", "write", "--kind", "manual", "--summary", "x"], repo);
  assert.equal(run.status, 2);
  assert.match(run.stderr, /^JOURNAL REFUSAL — /u);
  assert.match(run.stderr, /mechanical, narrative/u);
  assert.deepEqual(names(repo), [], "nothing was written");
});

test("journal write: a body without an entry heading is refused", () => {
  const repo = newRepo("bad-body");
  const run = runCli(
    ["journal", "write", "--kind", "narrative", "--content", "Summary: no heading\n", "--session", "s1"],
    repo,
  );
  assert.equal(run.status, 2);
  assert.match(run.stderr, /^JOURNAL REFUSAL — /u);
  assert.match(run.stderr, /starting with '## '/u);
  assert.deepEqual(names(repo), []);
});

test("journal write: a body with no trailing newline is refused, never repaired", () => {
  const repo = newRepo("no-newline");
  const run = runCli(
    ["journal", "write", "--kind", "narrative", "--content", "## 2026-11-08T12:30:00Z — main — narrative", "--session", "s1"],
    repo,
  );
  assert.equal(run.status, 2);
  assert.match(run.stderr, /newline-terminated/u);
  assert.deepEqual(names(repo), []);
});

test("journal write: an unknown flag is refused, never a filename", () => {
  const repo = newRepo("unknown-flag");
  const run = runCli(
    [
      "journal",
      "write",
      "--kind",
      "narrative",
      "--summary",
      "x",
      "--name",
      "20261108T121830Z-main-manual-narrative-local.md",
    ],
    repo,
  );
  assert.equal(run.status, 2);
  assert.match(run.stderr, /^JOURNAL REFUSAL — /u);
  assert.match(run.stderr, /--name/u);
  assert.deepEqual(names(repo), [], "a caller cannot hand a filename");
});

test("journal write: a colliding target is refused and its bytes survive", () => {
  const repo = newRepo("collision");
  const existing = path.join(repo, JOURNAL_DIR, "20261108T123000Z-main-narrative-s1.md");
  fs.writeFileSync(existing, "## 2026-11-08T12:30:00Z — main — narrative\n- **Summary:** first\n");
  const before = fs.readFileSync(existing, "utf8");
  const run = runCli(
    ["journal", "write", "--kind", "narrative", "--summary", "second", "--session", "s1", "--timestamp", PINNED],
    repo,
  );
  assert.equal(run.status, 2);
  assert.match(run.stderr, /already exists — a collision is refused, never overwritten/u);
  assert.equal(fs.readFileSync(existing, "utf8"), before, "the first write's bytes are untouched");
});

test("journal write: the name is the grammar owner's answer, never a second naming path", () => {
  const repo = newRepo("naming");
  // The prose is incidental to the naming assertion; S2 refuses a placeholder
  // `x` summary (issue #1161), so the fixture carries a real sentence.
  const run = runCli(
    ["journal", "write", "--kind", "narrative", "--summary", "Named the entry from the grammar.", "--session", "s1", "--timestamp", PINNED],
    repo,
  );
  assert.equal(run.status, 0, run.stderr);
  const receipt = JSON.parse(run.stdout);
  assert.equal(
    receipt.name,
    fragmentName({ timestamp: PINNED, branch: "main", kind: "narrative", sessionId: "s1" }),
    "the write and `journal name` share one owner",
  );
});

test("journal write: an absent carrier is refused, never created (opt-in stays deliberate)", () => {
  const repo = newRepo("no-carrier", { carrier: false });
  const run = runCli(
    ["journal", "write", "--kind", "narrative", "--summary", "Would opt the project in.", "--session", "s1", "--timestamp", PINNED],
    repo,
  );
  assert.equal(run.status, 2, run.stderr);
  assert.match(run.stderr, /JOURNAL REFUSAL/u);
  assert.match(run.stderr, /carrier/u, "the refusal names the carrier it will not create");
  assert.match(run.stderr, /opt-in/u, "the refusal names the opt-in rule");
  assert.equal(run.stdout, "", "a refusal prints no receipt");
  assert.equal(fs.existsSync(path.join(repo, JOURNAL_DIR)), false, "the writer never creates the carrier");
  assert.equal(fs.existsSync(path.join(repo, ".agentic-workflow")), false, "not even the parent directory");
});

test("journal write: a mechanical fragment is exactly log render's bytes", () => {
  const repo = newRepo("mechanical");
  const facts = {
    timestamp: "2026-11-08T12:30Z",
    branch: "main",
    reason: "quit",
    commits: { count: 1, range: "1a2b3c4d…9e8f7a6b" },
    files: ["docs/LOGS.md"],
  };
  const factsPath = path.join(repo, "facts.json");
  fs.writeFileSync(factsPath, `${JSON.stringify(facts)}\n`);
  const run = runCli(
    ["journal", "write", "--kind", "mechanical", "--facts", factsPath, "--session", "s1", "--timestamp", PINNED],
    repo,
  );
  assert.equal(run.status, 0, run.stderr);
  const receipt = JSON.parse(run.stdout);
  assert.equal(fs.readFileSync(receipt.path, "utf8"), renderEntry(facts));
});

// ── already registered — one entry per conversation per kind (issue #468 S3) ─

test("journal write: an explicit session already registered is refused, never duplicated", () => {
  const repo = newRepo("registered");
  const first = runCli(
    ["journal", "write", "--kind", "narrative", "--summary", "First entry.", "--session", "s1", "--timestamp", PINNED],
    repo,
  );
  assert.equal(first.status, 0, first.stderr);
  const second = runCli(
    ["journal", "write", "--kind", "narrative", "--summary", "Second entry.", "--session", "s1", "--timestamp", "2026-11-08T13:30:00Z"],
    repo,
  );
  assert.equal(second.status, 2, second.stdout);
  assert.match(second.stderr, /JOURNAL REFUSAL — already registered/u);
  assert.match(second.stderr, /20261108T123000Z-main-narrative-s1\.md/u, "the refusal names the fragment that landed");
  assert.deepEqual(names(repo), ["20261108T123000Z-main-narrative-s1.md"], "no byte written");
});

// ── one entry per conversation per kind (issue #468 S3, correction batch 1) ─
//
// The auto-log names the session explicitly at shutdown (the Pi extension,
// kind `mechanical`) and `/log-session` names the same session for its
// narrative door, so a kind-wide refusal would block the shipped flow. The
// writer's own grammar already says one entry per conversation PER KIND; these
// cases pin the two orders a session really writes in, plus the boundary the
// template SessionEnd hook needs (a second mechanical fragment it created
// itself is never rewritten).

const FACTS = {
  timestamp: "2026-11-08T12:30Z",
  branch: "main",
  reason: "quit",
  commits: { count: 1, range: "1a2b3c4d…9e8f7a6b" },
  files: ["docs/LOGS.md"],
};

function factsFile(repo: string, label: string): string {
  const factsPath = path.join(repo, `facts-${label}.json`);
  fs.writeFileSync(factsPath, `${JSON.stringify(FACTS)}\n`);
  return factsPath;
}

test("journal write: the auto-log's mechanical entry then the narrative door — both land, one entry per kind", () => {
  const repo = newRepo("order-mechanical-first");
  const mechanical = runCli(
    ["journal", "write", "--kind", "mechanical", "--facts", factsFile(repo, "m"), "--session", "s1", "--timestamp", PINNED],
    repo,
  );
  assert.equal(mechanical.status, 0, mechanical.stderr);
  const narrative = runCli(
    ["journal", "write", "--kind", "narrative", "--summary", "The rich entry.", "--session", "s1", "--timestamp", "2026-11-08T13:30:00Z"],
    repo,
  );
  assert.equal(narrative.status, 0, narrative.stderr);
  assert.deepEqual(names(repo), ["20261108T123000Z-main-mechanical-s1.md", "20261108T133000Z-main-narrative-s1.md"]);
});

test("journal write: the narrative door then the shutdown's mechanical entry — both land", () => {
  const repo = newRepo("order-narrative-first");
  const narrative = runCli(
    ["journal", "write", "--kind", "narrative", "--summary", "The rich entry.", "--session", "s1", "--timestamp", PINNED],
    repo,
  );
  assert.equal(narrative.status, 0, narrative.stderr);
  const mechanical = runCli(
    ["journal", "write", "--kind", "mechanical", "--facts", factsFile(repo, "m"), "--session", "s1", "--timestamp", "2026-11-08T13:30:00Z"],
    repo,
  );
  assert.equal(mechanical.status, 0, mechanical.stderr);
  assert.equal(names(repo).length, 2, "a conversation holds one entry per kind, in either order");
});

test("journal write: a second fragment of the same kind is refused, the first one's bytes untouched", () => {
  const repo = newRepo("same-kind");
  const first = runCli(
    ["journal", "write", "--kind", "narrative", "--summary", "First entry.", "--session", "s1", "--timestamp", PINNED],
    repo,
  );
  assert.equal(first.status, 0, first.stderr);
  const landed = fs.readFileSync(path.join(repo, JOURNAL_DIR, "20261108T123000Z-main-narrative-s1.md"), "utf8");
  const second = runCli(
    ["journal", "write", "--kind", "narrative", "--summary", "Second entry.", "--session", "s1", "--timestamp", "2026-11-08T13:30:00Z"],
    repo,
  );
  assert.equal(second.status, 2, second.stdout);
  assert.match(second.stderr, /already registered/u);
  assert.match(second.stderr, /one entry per conversation per kind/u, "the refusal states its own unit — the kind, not the kind-wide session");
  assert.deepEqual(names(repo), ["20261108T123000Z-main-narrative-s1.md"], "no byte written for the second entry");
  assert.equal(
    fs.readFileSync(path.join(repo, JOURNAL_DIR, "20261108T123000Z-main-narrative-s1.md"), "utf8"),
    landed,
    "the first entry's bytes survive the refusal",
  );
});

test("journal write: a second mechanical fragment the SessionEnd hook created is not a duplicate — its own re-run is not refused", () => {
  const repo = newRepo("born-before");
  // The template hook names the fragment itself (log-session-end.sh): two
  // mechanical fragments of one session can already be in the carrier when the
  // writer runs. The guard judges a NEW entry, never the ones already there.
  const hookName = "20261108T120000Z-main-mechanical-s1.md";
  fs.writeFileSync(path.join(repo, JOURNAL_DIR, hookName), "## 2026-11-08T12:00:00Z — main — mechanical\n- **Session:** quit\n");
  const author = runCli(
    ["journal", "write", "--kind", "narrative", "--summary", "The session's narrative.", "--session", "s1", "--timestamp", "2026-11-08T13:30:00Z"],
    repo,
  );
  assert.equal(author.status, 0, author.stderr);
  assert.deepEqual(names(repo), [hookName, "20261108T133000Z-main-narrative-s1.md"], "the hook's fragment is never rewritten and never blocks the writer");
});

test("journal write: the fallback session is not a conversation identity — unflagged writes keep landing", () => {
  const repo = newRepo("fallback");
  for (const [timestamp, summary] of [
    [PINNED, "One conversation's entry."],
    ["2026-11-08T13:30:00Z", "Another conversation's entry."],
  ]) {
    const run = runCli(["journal", "write", "--kind", "narrative", "--summary", summary, "--timestamp", timestamp], repo);
    assert.equal(run.status, 0, run.stderr);
  }
  assert.equal(names(repo).length, 2, "both unflagged writes land — the check never fires on the fallback slug");
});

// ── the sanctioned errata path — a stale entry is corrected, never rewritten
// (issue #676) ────────────────────────────────────────────────────────────
//
// The live incident (2026-11-21, `feat/600-config-default-materialization`):
// the session's narrative fragment went stale, the writer refused the rewrite,
// `log-immutability` refused the hand edit, and the refusal routed nowhere —
// so the entry was hand-edited and then hand-added as a second fragment. The
// door is the writer's own flag: `--supersedes <fragment>` lands the correction
// as a NEW fragment whose block declares the one it corrects. Nothing is
// rewritten, the slot stays one entry plus its corrections, and the lint reads
// the declared link instead of guessing from bytes.

/** First write of one conversation's narrative entry, at the pinned second. */
function staleEntry(repo: string, session = "s1"): string {
  const run = runCli(
    ["journal", "write", "--kind", "narrative", "--summary", "The stale entry.", "--session", session, "--timestamp", PINNED],
    repo,
  );
  assert.equal(run.status, 0, run.stderr);
  return JSON.parse(run.stdout).name;
}

test("journal write --supersedes lands the correction as a new fragment declaring the stale one", () => {
  const repo = newRepo("errata");
  const stale = staleEntry(repo);
  const staleBytes = fs.readFileSync(path.join(repo, JOURNAL_DIR, stale), "utf8");

  const run = runCli(
    [
      "journal", "write", "--kind", "narrative", "--summary", "The corrected entry.", "--session", "s1",
      "--supersedes", stale, "--timestamp", "2026-11-08T13:30:00Z",
    ],
    repo,
  );
  assert.equal(run.status, 0, run.stderr);
  const receipt = JSON.parse(run.stdout);
  assert.equal(receipt.supersedes, stale, "the receipt names the fragment the correction supersedes");
  assert.deepEqual(names(repo), [stale, receipt.name].sort(), "the correction is its own fragment");
  assert.equal(
    fs.readFileSync(path.join(repo, JOURNAL_DIR, stale), "utf8"),
    staleBytes,
    "the stale fragment's bytes are never rewritten — the correction is a new entry",
  );
  const body = fs.readFileSync(path.join(repo, JOURNAL_DIR, receipt.name), "utf8");
  assert.match(body, new RegExp(`^- \\*\\*Supersedes:\\*\\* ${stale}$`, "mu"), "the block declares the fragment it corrects");
  assert.match(body, /Summary:\*\* The corrected entry\./u);
});

test("journal write: the already-registered refusal routes to --supersedes, naming the entry's newest fragment", () => {
  const repo = newRepo("errata-route");
  const stale = staleEntry(repo);
  const second = runCli(
    ["journal", "write", "--kind", "narrative", "--summary", "An unlinked second entry.", "--session", "s1", "--timestamp", "2026-11-08T13:30:00Z"],
    repo,
  );
  assert.equal(second.status, 2, second.stdout);
  assert.match(second.stderr, /already registered/u);
  assert.match(second.stderr, /one entry per conversation per kind/u);
  assert.match(second.stderr, new RegExp(`--supersedes ${stale.replace(/[.]/gu, "\\.")}`, "u"), "the refusal routes to the sanctioned path by name");
  assert.deepEqual(names(repo), [stale], "no byte written for the unlinked duplicate");
});

test("journal write --supersedes refuses a target outside its own conversation and kind", () => {
  const repo = newRepo("errata-foreign");
  const foreign = staleEntry(repo, "s2");
  const run = runCli(
    [
      "journal", "write", "--kind", "narrative", "--summary", "A correction of another conversation.", "--session", "s1",
      "--supersedes", foreign, "--timestamp", "2026-11-08T13:30:00Z",
    ],
    repo,
  );
  assert.equal(run.status, 2, run.stdout);
  assert.match(run.stderr, /--supersedes/u);
  assert.match(run.stderr, /narrative entry/u, "the refusal names the slot it can correct");
  assert.deepEqual(names(repo), [foreign], "no byte written");
});

test("journal write --supersedes needs an explicit conversation session", () => {
  const repo = newRepo("errata-session");
  const stale = staleEntry(repo);
  const run = runCli(
    ["journal", "write", "--kind", "narrative", "--summary", "A correction with no conversation.", "--supersedes", stale, "--timestamp", "2026-11-08T13:30:00Z"],
    repo,
  );
  assert.equal(run.status, 2, run.stdout);
  assert.match(run.stderr, /--supersedes needs an explicit --session/u);
  assert.deepEqual(names(repo), [stale], "no byte written");
});

// A fragment written with no `--session` lands under the shared `local` slug,
// and its entry has no conversation to belong to. The errata path refused it
// twice over (measured 2026-12-09 on this repository: a stale shared entry
// could not be marked), so every such entry appended to `docs/LOGS.md` as
// current text beside the entry that corrected it. A correction is still a
// conversation's act — the shared slug never corrects anything — but it may
// name a shared entry.
test("journal write --supersedes corrects a fragment written under the shared local slug", () => {
  const repo = newRepo("errata-shared");
  const shared = runCli(
    ["journal", "write", "--kind", "narrative", "--summary", "The stale shared entry.", "--timestamp", PINNED],
    repo,
  );
  assert.equal(shared.status, 0, shared.stderr);
  const target = JSON.parse(shared.stdout).name;
  assert.match(target, /-local[.]md$/u, "an unflagged write lands under the shared slug");
  const staleBytes = fs.readFileSync(path.join(repo, JOURNAL_DIR, target), "utf8");

  const run = runCli(
    [
      "journal", "write", "--kind", "narrative", "--summary", "The corrected shared entry.", "--session", "s1",
      "--supersedes", target, "--timestamp", "2026-11-08T13:30:00Z",
    ],
    repo,
  );
  assert.equal(run.status, 0, run.stderr);
  const receipt = JSON.parse(run.stdout);
  assert.equal(receipt.supersedes, target, "the receipt names the shared fragment it corrects");
  assert.equal(
    fs.readFileSync(path.join(repo, JOURNAL_DIR, target), "utf8"),
    staleBytes,
    "the shared fragment's bytes are never rewritten — the correction is a new entry",
  );
  const body = fs.readFileSync(path.join(repo, JOURNAL_DIR, receipt.name), "utf8");
  assert.match(body, new RegExp(`^- \\*\\*Supersedes:\\*\\* ${target}$`, "mu"), "the block declares the shared fragment it corrects");
});

test("journal write --supersedes names the newest shared fragment, never an already-corrected one", () => {
  const repo = newRepo("errata-shared-chain");
  const older = JSON.parse(
    runCli(["journal", "write", "--kind", "narrative", "--summary", "The older shared entry.", "--timestamp", PINNED], repo).stdout,
  ).name;
  const newer = JSON.parse(
    runCli(["journal", "write", "--kind", "narrative", "--summary", "The newer shared entry.", "--timestamp", "2026-11-08T13:00:00Z"], repo).stdout,
  ).name;
  assert.notEqual(older, newer);
  const run = runCli(
    [
      "journal", "write", "--kind", "narrative", "--summary", "A correction of the older shared entry.", "--session", "s1",
      "--supersedes", older, "--timestamp", "2026-11-08T13:30:00Z",
    ],
    repo,
  );
  assert.equal(run.status, 2, run.stdout);
  assert.match(run.stderr, new RegExp(`must name the entry slot's newest fragment — ${newer.replace(/[.]/gu, "\\.")}`, "u"));
});

// The shared slug spans every branch, so its chain is per branch *and* keyed by
// the same slug the filename carries: measured in this repository, a slash
// branch (`fix/895-…`) never matched its own `fix-895-…` fragment, so the
// target read as absent — and, un-bounded, unit 894's entry blocked unit 895's.
test("journal write --supersedes scopes the shared chain to the fragment's own branch", () => {
  const repo = newRepo("errata-shared-branch");
  git(repo, "checkout", "-qb", "feat/toy");
  fs.mkdirSync(path.join(repo, JOURNAL_DIR), { recursive: true });
  const mine = "20261105T100000Z-feat-toy-narrative-local.md";
  const other = "20261105T110000Z-other-branch-narrative-local.md";
  for (const [name, summary] of [[mine, "the stale shared entry of this branch"], [other, "another branch's shared entry"]]) {
    fs.writeFileSync(
      path.join(repo, JOURNAL_DIR, name),
      `## 2026-11-05T10:00:00Z — x — narrative\n- **Summary:** ${summary}\n- **Next:** x\n`,
    );
  }
  const run = runCli(
    [
      "journal", "write", "--kind", "narrative", "--summary", "The corrected shared entry of this branch.", "--session", "s1",
      "--supersedes", mine, "--timestamp", "2026-11-08T13:30:00Z",
    ],
    repo,
  );
  assert.equal(run.status, 0, run.stderr);
  assert.equal(JSON.parse(run.stdout).supersedes, mine, "the slash branch matches its own slug, and another branch never blocks it");
});

test("journal write --supersedes refuses a shared-slug target while the conversation's own slot holds a fragment", () => {
  const repo = newRepo("errata-shared-own-slot");
  const shared = JSON.parse(
    runCli(["journal", "write", "--kind", "narrative", "--summary", "The stale shared entry.", "--timestamp", PINNED], repo).stdout,
  ).name;
  const own = JSON.parse(
    runCli(
      ["journal", "write", "--kind", "narrative", "--summary", "This conversation's entry.", "--session", "s1", "--timestamp", "2026-11-08T13:00:00Z"],
      repo,
    ).stdout,
  ).name;
  // The carrier lint reads a slot as a correction chain: every fragment but the
  // oldest names the one immediately older than it, and a shared-slug target is
  // legal only for the slot's OLDEST fragment. A conversation that already holds
  // an entry can therefore not correct a shared one — the writer accepted it
  // once and the carrier refused every push for a slot that was not a chain
  // (measured 2026-12-09: three refusals on this repository's `origin/main`).
  const run = runCli(
    [
      "journal", "write", "--kind", "narrative", "--summary", "A correction of the shared entry.", "--session", "s1",
      "--supersedes", shared, "--timestamp", "2026-11-08T13:30:00Z",
    ],
    repo,
  );
  assert.equal(run.status, 2, run.stdout);
  assert.match(run.stderr, /already holds/u, "the refusal names the conversation's own entry");
  assert.match(run.stderr, new RegExp(own.replace(/[.]/gu, "\\."), "u"), "and names the fragment it may correct instead");
  assert.deepEqual(names(repo), [own, shared].sort(), "no byte written");
});

test("journal write --supersedes refuses a correction older than the fragment it corrects", () => {
  const repo = newRepo("errata-older");
  const stale = staleEntry(repo);
  const run = runCli(
    ["journal", "write", "--kind", "narrative", "--summary", "A correction from before the entry.", "--session", "s1", "--supersedes", stale, "--timestamp", "2026-11-08T12:29:00Z"],
    repo,
  );
  assert.equal(run.status, 2, run.stdout);
  assert.match(run.stderr, /not newer than/u, "the refusal states the ordering rule, not a bare duplicate");
  assert.deepEqual(names(repo), [stale], "no byte written");
});

test("journal write --supersedes must name the entry slot's newest fragment", () => {
  const repo = newRepo("errata-head");
  const stale = staleEntry(repo);
  const first = runCli(
    ["journal", "write", "--kind", "narrative", "--summary", "First correction.", "--session", "s1", "--supersedes", stale, "--timestamp", "2026-11-08T13:30:00Z"],
    repo,
  );
  assert.equal(first.status, 0, first.stderr);
  const correction = JSON.parse(first.stdout).name;
  // The chain's head is now the correction: correcting the stale fragment again
  // would fork the chain instead of extending it.
  const fork = runCli(
    ["journal", "write", "--kind", "narrative", "--summary", "A second link to the same entry.", "--session", "s1", "--supersedes", stale, "--timestamp", "2026-11-08T14:30:00Z"],
    repo,
  );
  assert.equal(fork.status, 2, fork.stdout);
  assert.match(fork.stderr, new RegExp(`must name the entry slot's newest fragment — ${correction.replace(/[.]/gu, "\\.")}`, "u"));
  assert.deepEqual(names(repo), [stale, correction].sort(), "no byte written");
});

test("journal write --supersedes applies to a narrative entry — a mechanical fragment's bytes are the renderer's", () => {
  const repo = newRepo("errata-mechanical");
  const mechanical = runCli(
    ["journal", "write", "--kind", "mechanical", "--facts", factsFile(repo, "errata"), "--session", "s1"],
    repo,
  );
  assert.equal(mechanical.status, 0, mechanical.stderr);
  const run = runCli(
    [
      "journal", "write", "--kind", "mechanical", "--facts", factsFile(repo, "errata"), "--session", "s1",
      "--supersedes", JSON.parse(mechanical.stdout).name, "--timestamp", "2026-11-08T13:30:00Z",
    ],
    repo,
  );
  assert.equal(run.status, 2, run.stdout);
  assert.match(run.stderr, /applies to a narrative entry/u);
});

test("the declared prose states the errata path — the writer's flag, the block cell and the skill's checklist", () => {
  const readme = fs.readFileSync(path.join(repoRoot, "packages", "agentic-workflow", "README.md"), "utf8");
  const writeRow = /^supersedes \| ([^\n]+)$/mu.exec(readme);
  assert.ok(writeRow, "journal-write-grammar@1 carries the errata flag's own row");
  assert.match(writeRow[1], /--supersedes <fragment-name>/u, "the row names the flag and its argument");
  assert.match(writeRow[1], /narrative/iu, "the row states the kind the flag applies to");
  const registered = /^already-registered \| ([^\n]+)$/mu.exec(readme);
  assert.match(registered![1], /--supersedes/u, "the writer's refusal routes to the sanctioned path");
  const errataRow = /^errata \| ([^\n]+)$/mu.exec(readme);
  assert.ok(errataRow, "journal-fragment-grammar@1 states the slot's chain rule");
  assert.match(errataRow[1], /immediately older/u, "the row states which fragment a correction names");

  const doc = fs.readFileSync(path.join(repoRoot, "template", ".agentic-workflow", "journal.md"), "utf8");
  assert.match(doc, /--supersedes/u, "a target project's carrier doc names the errata path, not only the refusal");

  const skill = fs.readFileSync(path.join(repoRoot, "skills", "log-session", "SKILL.md"), "utf8");
  assert.match(skill, /--supersedes/u, "the skill documents the stale-entry recipe");
  assert.match(skill, /stale entry/iu, "the checklist names the stale entry it corrects");
});

// ── the 2026-11-22 correction batch's corpus (EXTERNAL VERIFY B4a/A1) ───

test("journal write refuses a correction link the flag did not declare", () => {
  const repo = newRepo("errata-flagless");
  const block =
    "## 2026-11-08T13:00:00Z — main — crafted correction\n" +
    "- **Summary:** a link no flag declared\n" +
    "- **Supersedes:** 20200101T000000Z-main-narrative-s9.md\n";
  const run = runCli(
    ["journal", "write", "--kind", "narrative", "--content", block, "--session", "s9", "--timestamp", "2026-11-08T13:00:00Z"],
    repo,
  );
  assert.equal(run.status, 2, run.stdout);
  assert.match(run.stderr, /a correction link is produced by --supersedes only/u, "the refusal names the flag that produces a link");
  assert.deepEqual(names(repo), [], "no byte written");
});

test("journal write: the published duplicate refusal keeps its sentence and appends the routing", () => {
  const repo = newRepo("errata-published-refusal");
  const stale = staleEntry(repo);
  const second = runCli(
    ["journal", "write", "--kind", "narrative", "--summary", "An unlinked second entry.", "--session", "s1", "--timestamp", "2026-11-08T13:30:00Z"],
    repo,
  );
  assert.equal(second.status, 2, second.stdout);
  assert.match(
    second.stderr,
    /is a duplicate, and another --session id is a different conversation/u,
    "#468's published sentence stays byte-identical — the batch appends, never rewrites",
  );
  assert.match(
    second.stderr,
    new RegExp(`To correct a stale entry, re-run with --supersedes ${stale.replace(/[.]/gu, "\\.")}`, "u"),
    "the routing clause follows the published sentence",
  );
  assert.deepEqual(names(repo), [stale], "no byte written");
});

test("the correction batch's prose pins — the skill's condition and the Impact's entries", () => {
  const skill = fs.readFileSync(path.join(repoRoot, "skills", "log-session", "SKILL.md"), "utf8");
  assert.match(skill, /A stale entry, when one existed, was CORRECTED/u, "the checklist states the condition a correction answers");
  const spec = fs.readFileSync(path.join(repoRoot, "docs", "fix", "676-journal-errata-path", "SPEC.md"), "utf8");
  assert.match(spec, /its session entries as narrative fragments\s+under/u, "the Impact names every session entry the diff carries");
});

// ── aggregate --check — the carrier lint (S3) ────────────────────────────

test("journal aggregate --check: every fault is listed and no byte moves", () => {
  const repo = newRepo("check-faults");
  const dir = path.join(repo, JOURNAL_DIR);
  fs.writeFileSync(
    path.join(dir, "20261108T121830Z-main-manual-narrative-local.md"),
    "## 2026-11-08T12:18:30Z — main — manual\n- **Summary:** bad name\n",
  );
  fs.writeFileSync(path.join(dir, "20261108T122239Z-main-narrative-local.md"), "## 2026-11-08T12:22:39Z — main — narrative");
  const before = names(repo).map((name) => [name, fs.readFileSync(path.join(dir, name), "utf8")]);
  const run = runCli(["journal", "aggregate", "--check", "--dir", repo], repo);
  assert.equal(run.status, 2);
  assert.match(run.stderr, /^JOURNAL REFUSAL — /u);
  assert.match(run.stderr, /20261108T121830Z-main-manual-narrative-local\.md/u, "the bad name is listed");
  assert.match(run.stderr, /20261108T122239Z-main-narrative-local\.md/u, "the bad body is listed");
  const after = names(repo).map((name) => [name, fs.readFileSync(path.join(dir, name), "utf8")]);
  assert.deepEqual(after, before, "validate-only: no fragment was consumed, appended or rewritten");
});

test("journal aggregate --check: a conforming carrier passes and counts what it checked", () => {
  const repo = newRepo("check-clean");
  const dir = path.join(repo, JOURNAL_DIR);
  fs.writeFileSync(path.join(dir, ".gitkeep"), "");
  fs.writeFileSync(
    path.join(dir, "20261108T122239Z-main-narrative-local.md"),
    "## 2026-11-08T12:22:39Z — main — narrative\n- **Summary:** ok\n",
  );
  const run = runCli(["journal", "aggregate", "--check", "--dir", repo], repo);
  assert.equal(run.status, 0, run.stderr);
  const receipt = JSON.parse(run.stdout);
  assert.equal(receipt.ok, true);
  assert.equal(receipt.checked, 1);
  assert.deepEqual(receipt.refusals, []);
  assert.equal(fs.existsSync(path.join(dir, "20261108T122239Z-main-narrative-local.md")), true);
});

// ── the two model-facing routes converge on one writer (S1/S7) ────────────

test("the skill's fragment step names journal write, not a hand-composed name", () => {
  const skill = fs.readFileSync(path.join(repoRoot, "skills", "log-session", "SKILL.md"), "utf8");
  assert.match(skill, /journal write/u, "the prose door names the one writer");
  assert.doesNotMatch(skill, /save the entry bytes unchanged as that\s+file/u, "the hand-save instruction is gone");
  assert.match(skill, /journal-fragment-grammar@1/u, "the grammar's owner stays named");
});

test("the template's fragment rules name the writer and its grammar owner", () => {
  const doc = fs.readFileSync(path.join(repoRoot, "template", ".agentic-workflow", "journal.md"), "utf8");
  assert.match(doc, /journal write/u, "a target project's carrier doc names the writer, not only the naming service");
  assert.match(doc, /journal-write-grammar@1/u, "and names the grammar owner instead of restating it");
});

// ── the prose states the writer's real unit (issue #468, correction batch 1) ─
//
// The grammar row and the template carrier doc are what a caller reads before
// writing; the guard's unit is the conversation PER KIND, so both say so and
// both keep the shared `local` identity out — a row that says more than the
// code is the same defect as code that does more than the row.

test("the declared prose states one entry per conversation per kind and the shared local identity", () => {
  const readme = fs.readFileSync(path.join(repoRoot, "packages", "agentic-workflow", "README.md"), "utf8");
  const row = /^already-registered \| ([^\n]+)$/mu.exec(readme);
  assert.ok(row, "the grammar row exists in the one owner file");
  assert.match(row[1], /per kind/u, "the row's unit is the kind, as the writer enforces it");
  assert.match(row[1], /explicit `--session local`/u, "the row names the explicit-`local` exemption, not only the absent flag");
  const doc = fs.readFileSync(path.join(repoRoot, "template", ".agentic-workflow", "journal.md"), "utf8");
  assert.match(doc, /per conversation per kind/u, "the carrier doc carries the writer's refusal, not its own older summary");
  assert.doesNotMatch(doc, /One fragment per session per kind/u, "the superseded summary is gone");
});

test("the extension's invocation record names the same writer", () => {
  const source = fs.readFileSync(
    path.join(repoRoot, "packages", "pi-agentic-workflow", "src", "log-session-invocation.ts"),
    "utf8",
  );
  // The writer is named in the tool call's own two-field shape (issue #734): the
  // service stands alone in `subcommand` and the operation opens `args`, so the
  // pin binds both halves instead of one spaced phrase — the phrase the runner
  // door can never execute.
  assert.match(source, /"subcommand": "journal"/u, "the code door names the crate's journal service");
  assert.match(source, /"args": \["write"/u, "and its write operation, in the door's own argv shape");
  assert.doesNotMatch(source, /so write this one file/u, "the path-only instruction is gone");
});
