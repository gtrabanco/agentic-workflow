/**
 * runner.ceremony-p1p2.test.ts — issue #352 P4, the first six of the ten later
 * ceremony modules: `progress`, `evidence`, `acceptance`, `delta`, `refutation`
 * and `fusion`.
 *
 * Every case runs the shipped bin against a throwaway repository, because that is
 * how a target project runs it. One case per operation, plus the two properties
 * the map makes of all of them: the closed world names what is still missing, and
 * a read operation is byte-stable across runs.
 */

import { test } from "node:test";
import type { TestContext } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { checkUnitDoc } from "../src/edit/Roadmap.ts";

const BIN = fileURLToPath(new URL("../bin/agentic-workflow.ts", import.meta.url));
const REPO = fileURLToPath(new URL("../../..", import.meta.url));

// The ceremony spawns its own `git commit` / `git revert`, which inherits the
// ambient environment — and CI carries no git identity, so `commit create`
// fails with "Author identity unknown" instead of the behavior under test. The
// fixture injects one through the config-count channel (which reaches every
// git the ceremony spawns, unlike the helper's per-call `-c` flags) and turns
// gpgsign off — the same neutralization the root suite applies
// (scripts/run-root-suite.mjs): a suite commits nothing real.
const GIT_CONFIG_INDEX = Number(process.env.GIT_CONFIG_COUNT ?? 0);
const GIT_ENV = {
  GIT_CONFIG_COUNT: String(GIT_CONFIG_INDEX + 3),
  [`GIT_CONFIG_KEY_${GIT_CONFIG_INDEX}`]: "user.name",
  [`GIT_CONFIG_VALUE_${GIT_CONFIG_INDEX}`]: "Fixture",
  [`GIT_CONFIG_KEY_${GIT_CONFIG_INDEX + 1}`]: "user.email",
  [`GIT_CONFIG_VALUE_${GIT_CONFIG_INDEX + 1}`]: "fixture@example.invalid",
  [`GIT_CONFIG_KEY_${GIT_CONFIG_INDEX + 2}`]: "commit.gpgsign",
  [`GIT_CONFIG_VALUE_${GIT_CONFIG_INDEX + 2}`]: "false",
};

/** A throwaway project carrying one fix unit. */
function makeRepo(t: TestContext): { root: string; write: (rel: string, text: string) => void; git: (...args: string[]) => string } {
  const root = mkdtempSync(join(tmpdir(), "ceremony-p1p2-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const write = (rel: string, text: string): void => {
    const abs = join(root, rel);
    mkdirSync(join(abs, ".."), { recursive: true });
    writeFileSync(abs, text);
  };
  write("docs/ROADMAP.md", [
    "# Roadmap",
    "",
    "## Features",
    "",
    // Both tables carry the header the writer keys on, not a lookalike: the
    // features writer refuses a table with no `| NN |` cell and the fixes
    // writer refuses one with no `| Issue |` cell, so a fixture that drifts
    // from these shapes can never reach the behaviour under test (issue #684).
    "| NN | Slug | Status | Depends on | Summary |",
    "| --- | --- | --- | --- | --- |",
    "| 91 | `toy` | in-progress | — | a toy feature |",
    "",
    "## Fixes",
    "",
    "| Issue | Topic | Status | Notes |",
    "| --- | --- | --- | --- |",
    "| [#77](https://github.com/gtrabanco/agentic-workflow/issues/77) | toy | in-progress | a toy fix |",
    "",
  ].join("\n"));
  write("docs/fix/77-toy/SPEC.md", [
    "# fix/77-toy",
    "",
    "## Acceptance criteria",
    "",
    "- AC1 — the toy answers.",
    "- AC2 — the toy refuses.",
    "",
    "## Evidence",
    "",
    "| AC | command | exit | output | verified-by |",
    "| --- | --- | --- | --- | --- |",
    "",
    "## Log",
    "",
    "- **P1** — 2026-11-12 02:00, the unit opened · abc1234.",
    "- **P2** — 2026-11-13 03:00, a second phase · def5678.",
    "",
  ].join("\n"));
  const GIT_ID = ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false"];
  const git = (...args: string[]): string => execFileSync("git", [...GIT_ID, ...args], { cwd: root, encoding: "utf8" }).trim();
  git("init", "-q", "-b", "main");
    git("add", "-A");
  git("commit", "-qm", "fix(77): open the toy unit");
  return { root, write, git };
}

interface CeremonyRun {
  code: number;
  stdout: string;
  json: any;
  stderr: string;
}

/** Run one ceremony operation in `root`; returns { code, json, stdout, stderr }. */
function ceremony(root: string, ...args: string[]): CeremonyRun {
  try {
    const stdout = execFileSync(process.execPath, [BIN, "ceremony", ...args], { cwd: root, encoding: "utf8", env: { ...process.env, ...GIT_ENV } });
    return { code: 0, stdout, json: safe(stdout), stderr: "" };
  } catch (error) {
    const e = error as { status?: number; stdout?: string; stderr?: string };
    return { code: e.status ?? 1, stdout: e.stdout ?? "", json: safe(e.stdout ?? ""), stderr: e.stderr ?? "" };
  }
}

const safe = (text: string): any => { try { return JSON.parse(text); } catch { return null; } };

/** Run one ceremony operation with a patched environment (the degradation cases). */
function ceremonyWith(root: string, env: Record<string, string>, ...args: string[]): CeremonyRun {
  try {
    const stdout = execFileSync(process.execPath, [BIN, "ceremony", ...args], { cwd: root, encoding: "utf8", env: { ...process.env, ...GIT_ENV, ...env } });
    return { code: 0, stdout, json: safe(stdout), stderr: "" };
  } catch (error) {
    const e = error as { status?: number; stdout?: string; stderr?: string };
    return { code: e.status ?? 1, stdout: e.stdout ?? "", json: safe(e.stdout ?? ""), stderr: e.stderr ?? "" };
  }
}

test("progress: append writes the log-kind token, read lists it, delete and clear remove it", (t) => {
  const { root } = makeRepo(t);
  const appended = ceremony(root, "progress", "append", "--slug", "77-toy", "--entry", "2026-11-14 04:00, a third phase · aaa1111");
  assert.equal(appended.code, 0, appended.stderr);
  assert.equal(appended.json.n, 3, "the entry continues the P<n> sequence");
  assert.match(readFileSync(join(root, "docs/fix/77-toy/SPEC.md"), "utf8"), /^- \*\*P3\*\* — 2026-11-14 04:00, a third phase · aaa1111$/mu);

  const listed = ceremony(root, "progress", "list", "--slug", "77-toy", "--from", "2026-11-13");
  assert.equal(listed.json.count, 2, "the date filter reads the ISO date each entry opens with");

  const deleted = ceremony(root, "progress", "delete", "--slug", "77-toy", "--range", "2-3");
  assert.deepEqual(deleted.json.deleted, [2, 3]);
  assert.equal(ceremony(root, "progress", "read", "--slug", "77-toy").json.count, 1);

  const cleared = ceremony(root, "progress", "clear", "--slug", "77-toy");
  assert.equal(cleared.json.cleared, 1);
  assert.equal(ceremony(root, "progress", "read", "--slug", "77-toy").json.count, 0);
});

test("evidence: append lands a row, read counts it, verify re-runs the command, delete removes it", (t) => {
  const { root } = makeRepo(t);
  const appended = ceremony(root, "evidence", "append", "--slug", "77-toy", "--ac", "1", "--command", "true", "--exit", "0", "--output", "ok");
  assert.equal(appended.code, 0, appended.stderr);
  assert.equal(appended.json.shape, "table", "the document already carries the table shape");

  const read = ceremony(root, "evidence", "read", "--slug", "77-toy");
  assert.equal(read.json.count, 1);
  assert.equal(read.json.evidences[0].ac, "AC1");

  const verified = ceremony(root, "evidence", "verify", "--slug", "77-toy", "--ac", "1", "--command", "true");
  assert.equal(verified.json.match, true);
  const failed = ceremony(root, "evidence", "verify", "--slug", "77-toy", "--ac", "1", "--command", "false");
  assert.equal(failed.json.match, false, "a non-zero exit is not a match");

  const removed = ceremony(root, "evidence", "delete", "--slug", "77-toy", "--row", "1");
  assert.equal(removed.json.deleted, true);
  assert.equal(ceremony(root, "evidence", "read", "--slug", "77-toy").json.count, 0);
});

test("acceptance: read derives met/unmet/untouched, the manifest binds it, hash is stable", (t) => {
  const { root } = makeRepo(t);
  ceremony(root, "evidence", "append", "--slug", "77-toy", "--ac", "1", "--command", "true", "--exit", "0");

  const read = ceremony(root, "acceptance", "read", "--slug", "77-toy");
  const [first, second] = read.json.criteria;
  assert.equal(first.criterion, "AC1");
  assert.equal(first.met, true, "an evidence row with exit 0 proves the criterion");
  assert.equal(second.untouched, true, "no row at all is untouched");

  const manifest = ceremony(root, "acceptance", "build-manifest", "--slug", "77-toy");
  assert.match(manifest.json["blob-sha"], /^[0-9a-f]{64}$/u);
  const again = ceremony(root, "acceptance", "hash", "--slug", "77-toy");
  assert.match(again.json["blob-sha"], /^[0-9a-f]{64}$/u);

  const drift = ceremony(root, "acceptance", "check-drift", "--slug", "77-toy", "--diff", "HEAD~0..HEAD");
  assert.deepEqual(drift.json.drift, ["AC2"], "the untouched criterion is the drift");

  const updated = ceremony(root, "acceptance", "update-criteria", "--slug", "77-toy", "--criteria", JSON.stringify([{ id: "AC1", text: "only one now" }]));
  assert.equal(updated.json.criteria, 1);
  assert.match(readFileSync(join(root, "docs/fix/77-toy/SPEC.md"), "utf8"), /- AC1 — only one now/u);
});

test("delta: a change inside the bounds keeps the pass, an unrequested width or size opens the full pass", (t) => {
  const { root, write, git } = makeRepo(t);
  const base = git("rev-parse", "HEAD");

  const inside = ceremony(root, "delta", "check", "--from", base, "--to", "HEAD", "--cited", "docs/fix/77-toy/SPEC.md");
  assert.equal(inside.json["needs-full-pass"], false, "nothing changed since the base");
  assert.equal(inside.json.trigger, null);

  write("src/one.mjs", "export const a = 1;\n");
  git("add", "-A");
  git("commit", "-qm", "feat(77): one file");
  const wide = ceremony(root, "delta", "check", "--from", base, "--to", "HEAD", "--cited", "docs/");
  assert.equal(wide.json.trigger, "width");
  assert.deepEqual(wide.json["width-files"], ["src/one.mjs"]);

  const hash = ceremony(root, "delta", "manifest-hash", "--slug", "77-toy");
  assert.match(hash.json["blob-sha"], /^[0-9a-f]{64}$/u);
});

test("refutation: a quoted line present at the sha is confirmed, a missing file is refuted, verify-file reads the bytes", (t) => {
  const { root, git } = makeRepo(t);
  const sha = git("rev-parse", "HEAD");
  const payload = JSON.stringify([
    { file: "docs/fix/77-toy/SPEC.md", line: 1, finding: "# fix/77-toy" },
    { file: "docs/fix/77-toy/SPEC.md", line: 1, finding: "a claim the file does not carry" },
    { file: "src/absent.mjs", line: 1, finding: "anything" },
  ]);
  const verified = ceremony(root, "refutation", "verify", "--sha", sha, "--findings", payload);
  assert.deepEqual(verified.json!.results.map((row: { verified: string }) => row.verified), ["confirmed", "refuted", "refuted"]);
  assert.equal(verified.json.results[0].method, "line-contains-quote");

  const file = ceremony(root, "refutation", "verify-file", sha, "docs/fix/77-toy/SPEC.md", "1");
  assert.equal(file.json["actual-content"], "# fix/77-toy");
});

test("fusion: identical targets and claims fuse into one row carrying both axes", (t) => {
  const { root } = makeRepo(t);
  const axis = JSON.stringify({
    code: [{ target: "src/a.mjs:1", finding: "unchecked return", severity: "WARNING", reviewers: 1 }],
    security: [{ target: "src/a.mjs:1", finding: "unchecked return", severity: "WARNING", reviewers: 2 }],
    perf: [{ target: "src/b.mjs:9", finding: "quadratic scan", severity: "SUGGESTION" }],
  });
  const built = ceremony(root, "fusion", "build", "--slug", "77-toy", "--axis", axis);
  assert.equal(built.json.table.length, 2, "the duplicate collapses");
  assert.equal(built.json["deduped-count"], 1);
  assert.equal(built.json.table[0].axis, "code+security");
  assert.equal(built.json.table[0].reviewers, 3);

  const delta = ceremony(root, "fusion", "delta", "--slug", "77-toy", "--base", "77-toy", "--axis", JSON.stringify({
    base: [{ target: "src/a.mjs:1", finding: "unchecked return" }],
    target: [{ target: "src/a.mjs:1", finding: "unchecked return" }, { target: "src/c.mjs:3", finding: "new defect" }],
  }));
  assert.equal(delta.json.added.length, 1);
  assert.equal(delta.json.removed.length, 0);
  assert.equal(delta.json.unchanged, 1);
});

test("the registry answers the whole map, and a name outside it is still refused", (t) => {
  const { root } = makeRepo(t);
  const usage = ceremony(root);
  const objects = usage.json.objects;
  assert.deepEqual(
    objects,
    ["workspace", "docs", "findings", "ledger", "unit", "plan", "tier", "passive", "progress", "evidence", "acceptance", "delta", "refutation", "fusion", "review", "commit", "roadmap", "pr"],
    "every object fix/338 declared answers from the crate",
  );
  const unknown = ceremony(root, "teleport", "now");
  assert.equal(unknown.code, 1);
  assert.equal(unknown.json.error, "unknown-object");
});

test("a read operation is byte-stable across runs", (t) => {
  const { root } = makeRepo(t);
  ceremony(root, "evidence", "append", "--slug", "77-toy", "--ac", "1", "--command", "true", "--exit", "0");
  const first = ceremony(root, "acceptance", "build-manifest", "--slug", "77-toy").stdout;
  const second = ceremony(root, "acceptance", "build-manifest", "--slug", "77-toy").stdout;
  assert.equal(first, second, "same input, same stdout");
  assert.doesNotMatch(first, /"timestamp"|"generated/u, "no clock in a receipt");
});

// ── the four modules that close the map (issue #352 P4) ────────────────────

test("review: create records the cycle and head, append-axis adds rows, set-verdict decides, read reports", (t) => {
  const { root, write } = makeRepo(t);
  write("docs/fix/77-toy/SPEC.md", [
    "# fix/77-toy",
    "",
    "## Findings",
    "",
    "| id | S# / file:line | axis | severity | impact | class | route |",
    "| --- | --- | --- | --- | --- | --- | --- |",
    "",
    "## Log",
    "",
  ].join("\n"));

  const created = ceremony(root, "review", "create", "--slug", "77-toy", "--head", "abc1234def");
  assert.equal(created.code, 0, created.stdout + created.stderr);
  assert.equal(created.json.cycle, 1);

  const axis = ceremony(root, "review", "append-axis", "--slug", "77-toy", "--axis", "code", "--findings", JSON.stringify([
    { target: "src/a.mjs:3", finding: "unchecked return", severity: "WARNING", evidence: "the call ignores the value" },
  ]));
  assert.equal(axis.code, 0, axis.stdout + axis.stderr);
  assert.equal(axis.json["first-id"], "F1");

  const read = ceremony(root, "review", "read", "--slug", "77-toy");
  assert.equal(read.json.state, "open", "a review with no verdict is open");
  assert.equal(read.json["head-sha"], "abc1234def");
  assert.equal(read.json.findings.length, 1);

  const decided = ceremony(root, "review", "set-verdict", "--slug", "77-toy", "--verdict", "PASS");
  assert.equal(decided.code, 0, decided.stdout + decided.stderr);
  assert.equal(ceremony(root, "review", "read", "--slug", "77-toy").json.verdict, "PASS");

  const summary = ceremony(root, "review", "read-summary", "--slug", "77-toy");
  assert.equal(summary.json.verdict, "PASS");
  assert.equal(summary.json["finding-count"], 1);
});

test("commit: verify-format judges the subject, create refuses a bad one, list answers the unit's history", (t) => {
  const { root, write, git } = makeRepo(t);
  write("src/one.mjs", "export const a = 1;\n");

  const good = ceremony(root, "commit", "verify-format", "feat(77): add one");
  assert.equal(good.json.valid, true);
  assert.equal(good.json.type, "feat");
  assert.equal(good.json.scope, "77");

  const bad = ceremony(root, "commit", "verify-format", "added a thing");
  assert.equal(bad.code, 1, "a non-conventional subject is the usage class");
  assert.equal(bad.json.valid, false);

  const refused = ceremony(root, "commit", "create", "--slug", "77-toy", "--message", "oops", "--files", "src/one.mjs");
  assert.equal(refused.code, 2, "create blocks on a subject the rule would reject");

  const created = ceremony(root, "commit", "create", "--slug", "77-toy", "--message", "feat(77): add one", "--files", "src/one.mjs");
  assert.equal(created.code, 0, created.stdout + created.stderr);
  assert.equal(created.json["message-verified"], true);

  const listed = ceremony(root, "commit", "list", "--slug", "77-toy");
  assert.ok(listed.json.commits.length >= 1);
  assert.equal(git("log", "-1", "--format=%s"), "feat(77): add one");
});

test("roadmap: row-upsert settles a fix row and a feature row, and touches no other byte", (t) => {
  const { root, write } = makeRepo(t);
  write("docs/features/91-toy/SPEC.md", "# feature/91-toy\n\n## Log\n\n");
  const read = ceremony(root, "roadmap", "read");
  assert.equal(read.code, 0, read.stdout + read.stderr);
  assert.ok(Array.isArray(read.json.features) && Array.isArray(read.json.fixes));

  const list = ceremony(root, "roadmap", "list");
  assert.ok(list.json["by-status"], "the answer groups the work list by status");

  const roadmap = () => readFileSync(join(root, "docs/ROADMAP.md"), "utf8");
  /** The cells of one table row, header-agnostic. */
  const cells = (line: string): string[] => line.split("|").slice(1, -1).map((cell: string) => cell.trim());
  /** The line indexes that differ between two revisions of one document. */
  const moved = (before: string, after: string): number[] => {
    const a = before.split("\n");
    const b = after.split("\n");
    assert.equal(a.length, b.length, "a row upsert splices one line, it never adds or drops one");
    return a.map((line: string, i: number) => (line === b[i] ? -1 : i)).filter((i: number) => i !== -1);
  };

  // The fix arm — the use case of issue #684: on a fix unit the writer received
  // the roadmap *document* where it takes a *path*, so the command died before
  // writing a byte (`WriterError`, exit 1, empty tree).
  const fixBefore = roadmap();
  const fix = ceremony(root, "roadmap", "row-upsert", "--slug", "77-toy", "--status", "done");
  assert.equal(fix.code, 0, `the fix arm settles its row: ${fix.stderr}`);
  assert.equal(fix.json.upserted, true, "the receipt reports the write it made");
  assert.equal(fix.json.slug, "77-toy");
  const fixAfter = roadmap();
  const fixMoved = moved(fixBefore, fixAfter);
  assert.equal(fixMoved.length, 1, "only the target row's line moves");
  assert.deepEqual(cells(fixAfter.split("\n")[fixMoved[0]]), [
    "[#77](https://github.com/gtrabanco/agentic-workflow/issues/77)",
    "toy",
    "done",
    // Re-pinned by issue #921 (decision D2): a status-only write moves the
    // status and nothing else. The previous expectation was the erased Notes
    // cell, which is the data loss the owner's writer contract forbids.
    "a toy fix",
  ]);

  // The feature arm — the same contract, the other table (S2's "both arms").
  const featureBefore = roadmap();
  const feature = ceremony(root, "roadmap", "row-upsert", "--slug", "91-toy", "--status", "planned", "--summary", "the toy row");
  assert.equal(feature.code, 0, `the feature arm settles its row: ${feature.stderr}`);
  assert.equal(feature.json.upserted, true);
  const featureAfter = roadmap();
  const featureMoved = moved(featureBefore, featureAfter);
  assert.equal(featureMoved.length, 1, "only the target row's line moves");
  assert.deepEqual(cells(featureAfter.split("\n")[featureMoved[0]]), ["91", "toy", "planned", "—", "the toy row"]);

  // The failure state the repair must not erase: a map with no Fixes table is
  // still refused, and the refusal still writes nothing.
  write("docs/ROADMAP.md", "# Roadmap\n\n## Features\n\n| NN | Slug | Status | Depends on | Summary |\n| --- | --- | --- | --- | --- |\n| 91 | `toy` | planned | — | a toy feature |\n");
  const refusedBefore = roadmap();
  const refused = ceremony(root, "roadmap", "row-upsert", "--slug", "77-toy", "--status", "done");
  assert.notEqual(refused.code, 0, "a map with no Fixes table is refused");
  assert.equal(roadmap(), refusedBefore, "a refusal writes no byte");
});

test("roadmap: a consumer-shaped Fixes table settles by its own issue column", (t) => {
  const { root, write } = makeRepo(t);
  // The shape a consumer project reported (issue #684 extension): the issue key
  // is the *last* cell, and the columns the writer does not know (`Folder`,
  // `Depends on`) must survive the splice.
  const consumer = [
    "# Roadmap",
    "",
    "## Features",
    "",
    "| NN | Slug | Status | Depends on | Summary |",
    "| --- | --- | --- | --- | --- |",
    "| 91 | `toy` | in-progress | — | a toy feature |",
    "",
    "## Fixes",
    "",
    "| Folder | Topic | Status | Depends on | Issue |",
    "| --- | --- | --- | --- | --- |",
    "| 77-toy | toy | in-progress | — | [#77](https://example.invalid/issues/77) |",
    "",
  ].join("\n");
  write("docs/ROADMAP.md", consumer);

  const settled = ceremony(root, "roadmap", "row-upsert", "--slug", "77-toy", "--status", "done");
  assert.equal(settled.code, 0, settled.stdout + settled.stderr);
  assert.equal(settled.json.upserted, true, "the receipt reports the write it made");

  const after = readFileSync(join(root, "docs/ROADMAP.md"), "utf8");
  // Re-pinned by issue #925 (decision D1): a status-only write moves the status
  // and nothing else. The previous expectation was the rewritten key cell — the
  // ceremony's url, derived from the issue number, repointing a consumer's own
  // link to this project's forge. The row's key cell is its identity; a create
  // is where a composed link belongs.
  const expected = consumer.replace(
    "| 77-toy | toy | in-progress | — | [#77](https://example.invalid/issues/77) |",
    "| 77-toy | toy | done | — | [#77](https://example.invalid/issues/77) |",
  );
  assert.equal(after, expected, "the keyed row's status cell moves, every other byte is carried through");
  const row = after.split("\n").find((line) => line.includes("[#77]"))!;
  assert.equal(row.split("|").slice(1, -1).length, 5, "the spliced row carries the table's column count");
});

test("roadmap: a status-only row-upsert keeps a bare key cell bare — no link is invented (issue #925)", (t) => {
  const { root, write } = makeRepo(t);
  const bare = [
    "# Roadmap",
    "",
    "## Features",
    "",
    "| NN | Slug | Status | Depends on | Summary |",
    "| --- | --- | --- | --- | --- |",
    "| 91 | `toy` | in-progress | — | a toy feature |",
    "",
    "## Fixes",
    "",
    "| Issue | Topic | Status | Notes |",
    "| --- | --- | --- | --- |",
    "| 77 | toy | in-progress | a toy fix |",
    "",
  ].join("\n");
  write("docs/ROADMAP.md", bare);

  const settled = ceremony(root, "roadmap", "row-upsert", "--slug", "77-toy", "--status", "done");
  assert.equal(settled.code, 0, settled.stdout + settled.stderr);
  assert.equal(readFileSync(join(root, "docs/ROADMAP.md"), "utf8").includes("| 77 | toy | done | a toy fix |"), true, "the bare key stays bare and the notes survive");
});

test("roadmap: row-upsert composes the key link only when it creates the row (issue #925)", (t) => {
  const { root, write } = makeRepo(t);
  write("docs/fix/78-toy/SPEC.md", "# fix/78-toy\n\n## Log\n\n");

  const created = ceremony(root, "roadmap", "row-upsert", "--slug", "78-toy", "--status", "in-progress", "--summary", "a new toy fix");
  assert.equal(created.code, 0, created.stdout + created.stderr);
  assert.equal(created.json.upserted, true, "the receipt reports the write it made");
  const row = readFileSync(join(root, "docs/ROADMAP.md"), "utf8")
    .split("\n")
    .find((line) => line.includes("[#78]"));
  assert.equal(row, "| [#78](https://github.com/gtrabanco/agentic-workflow/issues/78) | toy | in-progress | a new toy fix |");
});

test("roadmap: a status-only row-upsert keeps an empty Notes cell empty (issue #925 boundary)", (t) => {
  const { root, write } = makeRepo(t);
  const emptyNotes = [
    "# Roadmap",
    "",
    "## Features",
    "",
    "| NN | Slug | Status | Depends on | Summary |",
    "| --- | --- | --- | --- | --- |",
    "| 91 | `toy` | in-progress | — | a toy feature |",
    "",
    "## Fixes",
    "",
    "| Issue | Topic | Status | Notes |",
    "| --- | --- | --- | --- |",
    "| [#77](https://github.com/gtrabanco/agentic-workflow/issues/77) | toy | in-progress |  |",
    "",
  ].join("\n");
  write("docs/ROADMAP.md", emptyNotes);

  const settled = ceremony(root, "roadmap", "row-upsert", "--slug", "77-toy", "--status", "done");
  assert.equal(settled.code, 0, settled.stdout + settled.stderr);
  assert.equal(readFileSync(join(root, "docs/ROADMAP.md"), "utf8").includes("| [#77](https://github.com/gtrabanco/agentic-workflow/issues/77) | toy | done |  |"), true, "an empty cell is preserved empty, never filled");
});

// The flag contract (external-verify run 2, 2026-11-22, blocker B2, O20): the
// operation's flag list is the union of both arms, so a flag the chosen arm
// cannot honour was accepted, swallowed and answered `upserted: true` — against
// `onlyFlags`' own rule ("an option is either honoured or an error, never
// silently swallowed"). Added red, observed failing before the fix.
test("roadmap: row-upsert refuses the flag its arm cannot honour and keeps its own (O20)", (t) => {
  const { root, write } = makeRepo(t);
  write("docs/features/91-toy/SPEC.md", "# feature/91-toy\n\n## Log\n\n");
  const roadmap = () => readFileSync(join(root, "docs/ROADMAP.md"), "utf8");
  const before = roadmap();

  // The fix arm has no depends-on semantics: the option is an error, not a
  // silent success, and the refusal moves no byte.
  const fixDepends = ceremony(root, "roadmap", "row-upsert", "--slug", "77-toy", "--status", "done", "--depends-on", "#99");
  assert.notEqual(fixDepends.code, 0, `the fix arm refuses --depends-on: ${fixDepends.stdout}`);
  assert.equal(fixDepends.json.error, "unknown-flag");
  assert.equal(fixDepends.json.flag, "--depends-on");
  assert.equal(roadmap(), before, "a refused flag writes no byte");

  // The feature arm has no issue key: same contract, other direction.
  const featIssue = ceremony(root, "roadmap", "row-upsert", "--slug", "91-toy", "--status", "planned", "--issue", "55");
  assert.notEqual(featIssue.code, 0, `the feature arm refuses --issue: ${featIssue.stdout}`);
  assert.equal(featIssue.json.error, "unknown-flag");
  assert.equal(featIssue.json.flag, "--issue");
  assert.equal(roadmap(), before, "a refused flag writes no byte");

  // Each arm's own flags stay honoured — the differential pin for this contract.
  const featDepends = ceremony(root, "roadmap", "row-upsert", "--slug", "91-toy", "--status", "planned", "--summary", "probe", "--depends-on", "#99");
  assert.equal(featDepends.code, 0, featDepends.stderr);
  assert.equal(featDepends.json.upserted, true);
  assert.match(roadmap(), /^\| 91 \| toy \| planned \| #99 \| probe \|$/m);

  const fixIssue = ceremony(root, "roadmap", "row-upsert", "--slug", "77-toy", "--status", "done", "--issue", "88");
  assert.equal(fixIssue.code, 0, fixIssue.stderr);
  assert.equal(fixIssue.json.upserted, true);
  assert.ok(
    roadmap().includes("[#88](https://github.com/gtrabanco/agentic-workflow/issues/88)"),
    "the given issue keys the written row",
  );
});

test("pr: the degradation contract — a missing gh and an unauthenticated gh are blocks, never stack traces", (t) => {
  const { root } = makeRepo(t);
  const bin = process.execPath;
  // A PATH with no gh at all: the binary is missing, not failing. The runner is
  // spawned by absolute path, so only `gh` needs to be out of reach.
  const withoutGh = (process.env.PATH ?? "")
    .split(":")
    .filter((dir) => dir !== "" && !existsSync(join(dir, "gh")))
    .join(":");
  const bare = ceremonyWith(root, { PATH: withoutGh }, "pr", "read-diff", "1");
  assert.equal(bare.code, 2, "a missing gh is the ceremonial block");
  assert.equal(bare.json.degraded, "gh-missing");

  // A gh that answers "not logged in": the degradation names authentication.
  const shims = mkdtempSync(join(tmpdir(), "gh-shim-"));
  t.after(() => rmSync(shims, { recursive: true, force: true }));
  writeFileSync(join(shims, "gh"), "#!/bin/sh\necho 'gh: not logged in to any GitHub hosts' >&2\nexit 1\n");
  chmodSync(join(shims, "gh"), 0o755);
  const unauthenticated = ceremonyWith(root, { PATH: `${shims}:${withoutGh}` }, "pr", "read-diff", "1");
  assert.equal(unauthenticated.code, 2);
  assert.equal(unauthenticated.json.degraded, "gh-unauthenticated");

  // A gh that fails for any other reason is the usage class, naming the subcommand.
  writeFileSync(join(shims, "gh"), "#!/bin/sh\necho 'boom' >&2\nexit 4\n");
  const broken = ceremonyWith(root, { PATH: `${shims}:${withoutGh}` }, "pr", "read-diff", "1");
  assert.equal(broken.code, 1);
  assert.equal(broken.json.error, "gh-error");
});

/**
 * The `## Fixes` table keys its row by the issue link, never by a bare number
 * (`| [#77](url) |`), so a key comparison that reads the cell verbatim can only
 * ever match a feature row: `check --slug` answered `row-missing` for every fix
 * on the live roadmap (#895, #863, #819 measured), while `check <doc>` on the
 * same row answered PASS. The key is the fixes writer's own locator, so a read
 * and a write can never disagree about which row an issue names (#740 B2).
 */
test("roadmap: check --slug finds a fix row keyed by its issue link, and still blocks an absent row", (t) => {
  const { root, write } = makeRepo(t);
  const found = ceremony(root, "roadmap", "check", "--slug", "77-toy");
  assert.equal(found.code, 0, found.stdout + found.stderr);
  assert.equal(found.json.nn, "77");
  assert.equal(found.json.slug, "77-toy");

  // A unit doc with no row stays a block: the fix narrows the key, not the check.
  write("docs/fix/78-ghost/SPEC.md", "# fix/78-ghost\n\n## Acceptance criteria\n\n- AC1 — x.\n");
  const absent = ceremony(root, "roadmap", "check", "--slug", "78-ghost");
  assert.notEqual(absent.code, 0, "an absent row must block");
  assert.equal(absent.json.check, "row-missing");
  assert.equal(absent.json.blocked, true);
});

// ── issue #921 — the fixes-table status vocabulary ──────────────────────────

test("roadmap: the closed status vocabulary carries the fixes legend's pending", async () => {
  const { ROADMAP_STATUSES } = await import("../src/runner/ceremony/roadmap.ts");
  assert.ok(ROADMAP_STATUSES.includes("pending"), `pending must be expressible: ${ROADMAP_STATUSES.join(", ")}`);
});

test("roadmap list: every row is bucketed by its own status cell, fixes under pending", (t) => {
  const { root, write } = makeRepo(t);
  write("docs/ROADMAP.md", [
    "# Roadmap", "",
    "## Features", "",
    "| NN | Slug | Status | Depends on | Summary |",
    "| --- | --- | --- | --- | --- |",
    "| 91 | `toy` | in-progress | — | a toy feature |",
    "| 92 | `other` | planned | — | a planned feature |",
    "| 93 | `third` | idea | — | an idea |",
    "",
    "## Fixes", "",
    "| Issue | Topic | Status | Notes |",
    "| --- | --- | --- | --- |",
    "| [#77](https://github.com/x/y/issues/77) | toy | pending | waiting |",
    "| [#78](https://github.com/x/y/issues/78) | planned-fix | planned | triaged |",
    "| [#79](https://github.com/x/y/issues/79) | done-fix | done · [#5](https://github.com/x/y/pull/5) | shipped |",
    "",
  ].join("\n"));
  const list = ceremony(root, "roadmap", "list");
  assert.equal(list.code, 0, list.stdout + list.stderr);
  const byStatus = list.json["by-status"];
  assert.deepEqual(byStatus.pending, ["toy"], "the fix row lands in pending, not in idea");
  assert.deepEqual(byStatus.planned, ["other", "planned-fix"], "feature and fix rows share the bucket by their own cell");
  assert.deepEqual(byStatus["in-progress"], ["toy"]);
  assert.ok(byStatus.done.includes("done-fix"), "a PR-decorated status still buckets by its leading token");
  assert.deepEqual(byStatus.idea, ["third"], "the idea bucket holds only a genuine idea — no pending row, no header");
});

test("roadmap row-upsert: a status-only fix update preserves topic, notes and key cells", (t) => {
  const { root } = makeRepo(t);
  const before = readFileSync(join(root, "docs/ROADMAP.md"), "utf8");
  const row = before.split("\n").find((line) => line.includes("[#77]"))!;
  const cells = row.split("|").slice(1, -1).map((cell: string) => cell.trim());
  const updated = ceremony(root, "roadmap", "row-upsert", "--slug", "77-toy", "--status", "pending");
  assert.equal(updated.code, 0, updated.stdout + updated.stderr);
  const after = readFileSync(join(root, "docs/ROADMAP.md"), "utf8");
  const next = after.split("\n").find((line) => line.includes("[#77]"))!;
  const nextCells = next.split("|").slice(1, -1).map((cell: string) => cell.trim());
  assert.equal(nextCells[2], "pending");
  assert.deepEqual(
    nextCells.map((cell: string, i: number) => (i === 2 ? null : cell)),
    cells.map((cell: string, i: number) => (i === 2 ? null : cell)),
    `only the status cell may move:\n${row}\n${next}`,
  );
  assert.equal(next.includes("[#77]("), true, "the key cell keeps its link");
});

test("roadmap row-upsert: a status-only feature update preserves depends-on and description", (t) => {
  const { root, write } = makeRepo(t);
  write("docs/features/91-toy/SPEC.md", "# feature/91-toy\n\n## Log\n\n");
  const updated = ceremony(root, "roadmap", "row-upsert", "--slug", "91-toy", "--status", "planned");
  assert.equal(updated.code, 0, updated.stdout + updated.stderr);
  const after = readFileSync(join(root, "docs/ROADMAP.md"), "utf8");
  assert.ok(after.includes("| 91 | toy | planned | — | a toy feature |"), after);
});

test("roadmap row-upsert: a bad status still refuses and writes nothing", (t) => {
  const { root } = makeRepo(t);
  const before = readFileSync(join(root, "docs/ROADMAP.md"), "utf8");
  const refused = ceremony(root, "roadmap", "row-upsert", "--slug", "77-toy", "--status", "bogus");
  assert.notEqual(refused.code, 0);
  assert.equal(refused.json.error, "bad-status");
  assert.deepEqual(refused.json.allowed.includes("pending"), true);
  assert.equal(readFileSync(join(root, "docs/ROADMAP.md"), "utf8"), before);
});

// ── issue #926 — roadmap row removal and the composed done cell ─────────────

const revisionOf = (path: string): string => createHash("sha256").update(readFileSync(path, "utf8"), "utf8").digest("hex");

test("roadmap row-remove deletes a fix row by its issue key and a feature row by NN, keeping every other byte", (t) => {
  const { root, write } = makeRepo(t);
  const roadmapPath = join(root, "docs/ROADMAP.md");
  const before = readFileSync(roadmapPath, "utf8");
  const fixLine = "| [#77](https://github.com/gtrabanco/agentic-workflow/issues/77) | toy | in-progress | a toy fix |\n";

  const fixRemoved = ceremony(root, "roadmap", "row-remove", "--slug", "77-toy");
  assert.equal(fixRemoved.code, 0, fixRemoved.stdout + fixRemoved.stderr);
  assert.equal(fixRemoved.json.removed, true);
  assert.equal(readFileSync(roadmapPath, "utf8"), before.replace(fixLine, ""), "only the fix row line leaves the document");

  write("docs/features/91-toy/SPEC.md", "# feature/91-toy\n\n## Log\n\n");
  const featureRemoved = ceremony(root, "roadmap", "row-remove", "--slug", "91-toy");
  assert.equal(featureRemoved.code, 0, featureRemoved.stdout + featureRemoved.stderr);
  assert.equal(featureRemoved.json.removed, true);
  const after = readFileSync(roadmapPath, "utf8");
  assert.ok(after.includes("| 91 |") === false, after);
  assert.ok(after.includes("## Fixes"), "the other table stays");
  assert.ok(after.includes("| Issue | Topic | Status | Notes |"), "the header stays");
});

test("roadmap row-remove removes duplicate rows keyed by the unit and refuses a missing row without writing", (t) => {
  const { root, write } = makeRepo(t);
  const doc = [
    "# Roadmap",
    "",
    "## Features",
    "",
    "| NN | Slug | Status | Depends on | Summary |",
    "| --- | --- | --- | --- | --- |",
    "| 91 | `toy` | in-progress | — | a toy feature |",
    "",
    "## Fixes",
    "",
    "| Issue | Topic | Status | Notes |",
    "| --- | --- | --- | --- |",
    "| [#77](https://github.com/gtrabanco/agentic-workflow/issues/77) | toy | done | first copy |",
    "| [#78](https://github.com/gtrabanco/agentic-workflow/issues/78) | other | in-progress | keep me |",
    "| [#77](https://github.com/gtrabanco/agentic-workflow/issues/77) | toy | done | duplicate copy |",
    "",
  ].join("\n");
  write("docs/ROADMAP.md", doc);

  const removed = ceremony(root, "roadmap", "row-remove", "--slug", "77-toy");
  assert.equal(removed.code, 0, removed.stdout + removed.stderr);
  const after = readFileSync(join(root, "docs/ROADMAP.md"), "utf8");
  assert.equal(after.includes("[#77]"), false, "every row keyed by the unit leaves");
  assert.ok(after.includes("[#78](https://github.com/gtrabanco/agentic-workflow/issues/78)"));
  assert.ok(after.includes("| 91 | `toy` | in-progress | — | a toy feature |"));

  const absent = ceremony(root, "roadmap", "row-remove", "--slug", "77-toy");
  assert.notEqual(absent.code, 0, "removing an absent row is refused");
  assert.equal(absent.json.reason, "invalid-document");
  assert.equal(readFileSync(join(root, "docs/ROADMAP.md"), "utf8"), after, "a refused removal writes no byte");
});

test("roadmap row-remove is CAS-guarded: a stale --expect refuses before mutation, the fresh revision succeeds", (t) => {
  const { root } = makeRepo(t);
  const roadmapPath = join(root, "docs/ROADMAP.md");
  const before = readFileSync(roadmapPath, "utf8");
  const fresh = revisionOf(roadmapPath);

  const stale = ceremony(root, "roadmap", "row-remove", "--slug", "77-toy", "--expect", "0".repeat(64));
  assert.equal(stale.code, 2, stale.stdout + stale.stderr);
  assert.equal(stale.json.reason, "stale-read");
  assert.equal(readFileSync(roadmapPath, "utf8"), before, "the stale removal wrote a byte");

  const removed = ceremony(root, "roadmap", "row-remove", "--slug", "77-toy", "--expect", fresh);
  assert.equal(removed.code, 0, removed.stdout + removed.stderr);
  assert.equal(removed.json.removed, true);
  assert.equal(readFileSync(roadmapPath, "utf8").includes("[#77]"), false);
});

test("roadmap row-upsert accepts the composed done settle cell the checker demands (issue #926)", (t) => {
  const { root, write } = makeRepo(t);
  const roadmapPath = join(root, "docs/ROADMAP.md");
  const prFix = "https://github.com/gtrabanco/agentic-workflow/pull/777";
  const prFeature = "https://github.com/gtrabanco/agentic-workflow/pull/888";
  write("docs/fix/77-toy/SPEC.md", "# fix/77-toy\n\n## Next\n\nPR #777 (" + prFix + ").\n\n## Log\n\n");
  write("docs/features/91-toy/SPEC.md", "# feature/91-toy\n\n## Next\n\nPR #888 (" + prFeature + ").\n\n## Log\n\n");

  const fixStatus = "done · [#777](" + prFix + ")";
  const fixSettled = ceremony(root, "roadmap", "row-upsert", "--slug", "77-toy", "--status", fixStatus);
  assert.equal(fixSettled.code, 0, fixSettled.stdout + fixSettled.stderr);
  assert.equal(fixSettled.json.upserted, true);
  assert.ok(readFileSync(roadmapPath, "utf8").includes("| " + fixStatus + " |"), readFileSync(roadmapPath, "utf8"));

  const featureStatus = "done · [#888](" + prFeature + ")";
  const featureSettled = ceremony(root, "roadmap", "row-upsert", "--slug", "91-toy", "--status", featureStatus);
  assert.equal(featureSettled.code, 0, featureSettled.stdout + featureSettled.stderr);
  assert.equal(featureSettled.json.upserted, true);

  const roadmapText = readFileSync(roadmapPath, "utf8");
  const fixCheck = checkUnitDoc({
    nn: 77,
    slug: "toy",
    kind: "fix",
    docText: readFileSync(join(root, "docs/fix/77-toy/SPEC.md"), "utf8"),
    indexText: roadmapText,
  });
  assert.deepEqual(fixCheck.violations, [], "the writer expresses the state the checker demands");
  const featureCheck = checkUnitDoc({
    nn: 91,
    slug: "toy",
    kind: "feature",
    docText: readFileSync(join(root, "docs/features/91-toy/SPEC.md"), "utf8"),
    indexText: roadmapText,
  });
  assert.deepEqual(featureCheck.violations, []);

  const beforeBad = readFileSync(roadmapPath, "utf8");
  const malformed = ceremony(root, "roadmap", "row-upsert", "--slug", "77-toy", "--status", "done · [#777](not-a-url)");
  assert.notEqual(malformed.code, 0);
  assert.equal(malformed.json.error, "bad-status");
  assert.equal(readFileSync(roadmapPath, "utf8"), beforeBad, "a malformed composed cell writes no byte");
});

test("roadmap row-upsert is CAS-guarded too: a stale --expect refuses and the fresh revision writes", (t) => {
  const { root } = makeRepo(t);
  const roadmapPath = join(root, "docs/ROADMAP.md");
  const before = readFileSync(roadmapPath, "utf8");
  const fresh = revisionOf(roadmapPath);

  const stale = ceremony(root, "roadmap", "row-upsert", "--slug", "77-toy", "--status", "pending", "--expect", "0".repeat(64));
  assert.equal(stale.code, 2, stale.stdout + stale.stderr);
  assert.equal(stale.json.reason, "stale-read");
  assert.equal(readFileSync(roadmapPath, "utf8"), before);

  const updated = ceremony(root, "roadmap", "row-upsert", "--slug", "77-toy", "--status", "pending", "--expect", fresh);
  assert.equal(updated.code, 0, updated.stdout + updated.stderr);
  assert.equal(updated.json.upserted, true);
  assert.ok(readFileSync(roadmapPath, "utf8").includes("| pending | a toy fix |"));
});

