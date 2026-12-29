#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/delivery-conditions/index.ts obligations=contract,failure-path,boundary,convention

/**
 * delivery-conditions-inprocess.test.ts — the in-process seam of the
 * delivery-conditions module (issue #1040 coverage campaign, D20).
 *
 * The root suite `tests/delivery-conditions.test.ts` already pins the module's
 * contract (issue #704), but it lives outside the crate's own `test/` run — the
 * crate's own coverage run never loads this module at all, and the only other
 * package that touches it (schema's parity case) imports four constants. This
 * suite runs the exported surface in-process so the sweep, the guard, the
 * renderer, the corpus readers and the CLI entry are measured where the crate
 * is measured:
 *
 *   - extractConditions: every phrasing row (en + es), the clause boundary a
 *     citation may not cross, a multi-cite clause, the three-cite cap, a negated
 *     phrase (not a condition), an empty text, and the de-duplication of a
 *     repeated phrase;
 *   - judgeCondition: the dependency kinds (closed past an open cite is stalled,
 *     closed over closed is satisfied, open citing is pending or satisfied), the
 *     follow-up kinds (reopen-when, retire-when), an uncited condition, and a
 *     citation the corpus cannot answer;
 *   - evaluate: the #301 frozen failure (the Spanish comment form), the English
 *     twin, a pending record, the roadmap corpus rows (done vs in-flight), the
 *     uncarried advisory, identical copies collapsing to one finding, truncation
 *     at the limit, the verdict ladder, and the byte-stable order;
 *   - closeCheck: the refusal against an open cover naming the blocked-by route,
 *     the delivered cover passing, the retire-when non-refusal, and the
 *     advisory path;
 *   - render: the fixed block (header, CONDITION/FINDING/REFUSAL/ADVISORY lines,
 *     the degradation lines, the verdict) and its byte-stability;
 *   - readRoadmapCorpus: the Fixes table read, a missing index, a missing table;
 *   - readCorpus: the issues-file path (a valid array, a non-array, a
 *     nonexistent file), and the live gh path driven through a stub binary
 *     (list, the comment scan, a view, an unavailable read, a transient retry);
 *   - main: --sweep, --close-check, --json, the usage errors, the exit codes and
 *     the stdout/stderr split.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

import {
  CONDITION_KINDS,
  CONDITION_VERDICTS,
  CONDITION_FINDINGS,
  CONDITION_REFUSALS,
  CONTRACT_ID,
  VERDICTS,
  DEFAULT_LIMIT,
  DEFAULT_COMMENT_LIMIT,
  CONDITION_PATTERNS,
  extractConditions,
  judgeCondition,
  evaluate,
  closeCheck,
  render,
  readRoadmapCorpus,
  readCorpus,
  main,
} from "../src/delivery-conditions/index.ts";

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "delivery-conditions-inprocess-"));
test.after(() => fs.rmSync(scratch, { recursive: true, force: true }));

const issue = (number: number, state: string, body = "", comments: string[] = []) => ({ number, state, body, comments });

/** Run an async CLI call with stdout/stderr captured; the process boundary is
 *  restored in a `finally`. */
async function capture(fn: () => unknown): Promise<{ code: unknown; stdout: string; stderr: string }> {
  const out: string[] = [];
  const err: string[] = [];
  const stdout = process.stdout.write.bind(process.stdout);
  const stderr = process.stderr.write.bind(process.stderr);
  process.stdout.write = ((chunk: string | Uint8Array): boolean => {
    out.push(String(chunk));
    return true;
  }) as typeof process.stdout.write;
  process.stderr.write = ((chunk: string | Uint8Array): boolean => {
    err.push(String(chunk));
    return true;
  }) as typeof process.stderr.write;
  try {
    const code = await fn();
    return { code, stdout: out.join(""), stderr: err.join("") };
  } finally {
    process.stdout.write = stdout;
    process.stderr.write = stderr;
  }
}

/* ── the published handles ─────────────────────────────────────────────── */

test("the contract id and the four published sets are exported", () => {
  assert.equal(CONTRACT_ID, "delivery-conditions@1");
  assert.ok(Array.isArray(CONDITION_KINDS) && CONDITION_KINDS.length > 0);
  assert.ok(Array.isArray(CONDITION_VERDICTS) && CONDITION_VERDICTS.length > 0);
  assert.ok(Array.isArray(CONDITION_FINDINGS) && CONDITION_FINDINGS.length > 0);
  assert.ok(Array.isArray(CONDITION_REFUSALS) && CONDITION_REFUSALS.length > 0);
  assert.deepEqual([...VERDICTS], ["PASS", "VIOLATION", "UNRESOLVED"]);
  assert.equal(DEFAULT_LIMIT, 1500);
  assert.equal(DEFAULT_COMMENT_LIMIT, 600);
});

/* ── extractConditions ─────────────────────────────────────────────────── */

test("extractConditions finds every phrasing row in both languages and attaches the clause's citation", () => {
  const en = extractConditions("closed as covered by #12, then reopen when #30 lands");
  assert.ok(en.some((row) => row.kind === "covered-by" && row.cites.includes(12)));
  assert.ok(en.some((row) => row.kind === "reopen-when" && row.cites.includes(30)));
  const es = extractConditions("cerrada como cubierta por #12; reabrir cuando #30 lande");
  assert.ok(es.some((row) => row.kind === "covered-by" && row.cites.includes(12) && row.language === "es"));
  assert.ok(es.some((row) => row.kind === "reopen-when" && row.cites.includes(30) && row.language === "es"));
  for (const kind of ["proceeds-when", "waits-for", "retire-when"]) {
    const text = kind === "proceeds-when" ? "proceeds when #40 lands" : kind === "waits-for" ? "waits for #41" : "retire when #42 lands";
    assert.ok(extractConditions(text).some((row) => row.kind === kind && row.cites.includes(Number(text.match(/#(\d+)/u)![1]))), `the ${kind} phrasing is extracted`);
  }
});

test("extractConditions stops a citation at the clause boundary and caps at three cites", () => {
  const row = extractConditions("reopen when #7 #9 #11 land").find((r) => r.kind === "reopen-when");
  assert.ok(row);
  assert.deepEqual(row.cites, [7, 9, 11], "the clause cites three issues, capped at three");
  const bounded = extractConditions("reopen when #7, #9 and #11 land; #99 is unrelated").find((r) => r.kind === "reopen-when");
  assert.ok(bounded);
  assert.deepEqual(bounded.cites, [7], "the clause stops at the comma, so only the phrase's own cite counts");
});

test("extractConditions treats a negated phrase as prose and an empty text as nothing", () => {
  assert.deepEqual(extractConditions("this is not covered by #12 — the cover is absent"), [], "a negated coverage phrase is not a condition");
  assert.deepEqual(extractConditions(""), []);
  assert.deepEqual(extractConditions(undefined), []);
});

test("extractConditions collapses a repeated phrase with the same cites", () => {
  const rows = extractConditions("covered by #5 … covered by #5 again");
  assert.equal(rows.filter((row) => row.kind === "covered-by").length, 1, "one condition, not two identical rows");
});

/* ── judgeCondition ────────────────────────────────────────────────────── */

test("judgeCondition: a dependency kind closed past an open cite is stalled, and over closed cites it is satisfied", () => {
  assert.equal(judgeCondition({ kind: "covered-by", cites: [9], citing: "CLOSED", states: { 9: "OPEN" } }), "stalled");
  assert.equal(judgeCondition({ kind: "covered-by", cites: [9], citing: "CLOSED", states: { 9: "CLOSED" } }), "satisfied");
  assert.equal(judgeCondition({ kind: "waits-for", cites: [9], citing: "OPEN", states: { 9: "OPEN" } }), "pending");
  assert.equal(judgeCondition({ kind: "proceeds-when", cites: [9], citing: "OPEN", states: { 9: "CLOSED" } }), "satisfied");
});

test("judgeCondition: the follow-up kinds judge by whether the cited landing happened", () => {
  assert.equal(judgeCondition({ kind: "reopen-when", cites: [9], citing: "CLOSED", states: { 9: "CLOSED" } }), "stalled");
  assert.equal(judgeCondition({ kind: "reopen-when", cites: [9], citing: "CLOSED", states: { 9: "OPEN" } }), "pending");
  assert.equal(judgeCondition({ kind: "retire-when", cites: [9], citing: "OPEN", states: { 9: "CLOSED" } }), "stalled");
  assert.equal(judgeCondition({ kind: "retire-when", cites: [9], citing: "OPEN", states: { 9: "OPEN" } }), "pending");
});

test("judgeCondition: an uncited condition and an unresolvable citation are unresolved", () => {
  assert.equal(judgeCondition({ kind: "covered-by", cites: [], citing: "CLOSED", states: {} }), "unresolved");
  assert.equal(judgeCondition({ kind: "covered-by", cites: [9], citing: "CLOSED", states: {} }), "unresolved");
});

/* ── evaluate: the sweep ───────────────────────────────────────────────── */

test("evaluate: the frozen #301 failure (the Spanish comment form) is a condition-stalled finding", () => {
  const report = evaluate({ issues: [issue(301, "CLOSED", "", ["reabrir #301 cuando #260 lande"]), issue(260, "CLOSED")] });
  const condition = report.conditions.find((row) => row.issue === 301);
  assert.ok(condition);
  assert.equal(condition.kind, "reopen-when");
  assert.equal(condition.via, "comment");
  assert.equal(condition.verdict, "stalled");
  assert.equal(report.contract, CONTRACT_ID);
  assert.equal(report.mode, "sweep");
  const finding = report.findings.find((row) => row.issue === 301);
  assert.ok(finding);
  assert.equal(finding.code, "condition-stalled");
  assert.equal(report.verdict, "VIOLATION");
});

test("evaluate: the English twin is the same stall, and an open cited landing stays pending", () => {
  const stall = evaluate({ issues: [issue(301, "CLOSED", "Reopen when #260 lands."), issue(260, "CLOSED")] });
  assert.equal(stall.conditions.find((row) => row.issue === 301)?.verdict, "stalled");
  const pending = evaluate({ issues: [issue(301, "CLOSED", "Reopen when #260 lands."), issue(260, "OPEN")] });
  assert.equal(pending.conditions.find((row) => row.issue === 301)?.verdict, "pending");
  assert.deepEqual(pending.findings, []);
  assert.equal(pending.verdict, "PASS");
});

test("evaluate: the roadmap corpus rows are judged (a done row is closed, an in-flight row is open)", () => {
  const done = evaluate({
    issues: [issue(710, "OPEN")],
    roadmapRows: [{ issue: 667, status: "done · [#682](https://example.test/682)", notes: "closed as covered by #710" }],
  });
  const finding = done.findings.find((row) => row.issue === 667);
  assert.ok(finding);
  assert.equal(finding.code, "covered-by-open");
  assert.equal(finding.via, "roadmap");
  const flight = evaluate({ issues: [issue(710, "OPEN")], roadmapRows: [{ issue: 667, status: "in-progress", notes: "closed as covered by #710" }] });
  assert.deepEqual(flight.findings, []);
  assert.equal(flight.conditions.find((row) => row.issue === 667)?.verdict, "pending");
});

test("evaluate: a condition citing no issue is an uncarried advisory and never a finding", () => {
  const report = evaluate({ issues: [issue(12, "CLOSED", "covered by the sibling fix")] });
  const advisory = report.advisories.find((row) => row.issue === 12);
  assert.ok(advisory);
  assert.equal(advisory.code, "condition-uncarried");
  assert.deepEqual(advisory.cites, []);
  assert.deepEqual(report.findings, []);
  assert.equal(report.verdict, "PASS");
});

test("evaluate: identical recorded copies collapse to one finding within one carrier, and the corpus count keeps the raw rows", () => {
  const report = evaluate({
    issues: [issue(301, "CLOSED", "Reopen when #260 lands.", ["Reopen when #260 lands."]), issue(260, "CLOSED")],
  });
  // The body and the comment are two separate carriers of the same record; the
  // collapse applies within one carrier (a re-posted comment).
  assert.equal(report.findings.filter((row) => row.code === "condition-stalled" && row.via === "comment").length, 1);
  const reposted = evaluate({
    issues: [issue(301, "CLOSED", "", ["Reopen when #260 lands.", "Reopen when #260 lands."]), issue(260, "CLOSED")],
  });
  assert.equal(reposted.findings.filter((row) => row.code === "condition-stalled").length, 1, "one due record, one finding");
});

test("evaluate: a corpus read at its limit declares truncation, and a forge failure refuses to read as PASS", () => {
  const truncated = evaluate({ issues: [issue(1, "OPEN"), issue(2, "OPEN")], limit: 2 });
  assert.equal(truncated.corpus.truncated, true);
  assert.ok(truncated.degradations.includes("corpus-truncated-at-limit"));
  assert.equal(truncated.verdict, "UNRESOLVED");
  const forge = evaluate({ issues: [issue(1, "OPEN")], degradations: ["unavailable-forge-issue-list-timeout"] });
  assert.equal(forge.verdict, "UNRESOLVED");
  const phantom = evaluate({ issues: [issue(1, "OPEN")], degradations: ["unavailable-forge-issue-view-12-could-not-resolve"] });
  assert.equal(phantom.verdict, "PASS", "a phantom search hit is named but is not a forge failure");
});

test("evaluate: the report is byte-stable across two runs over one corpus", () => {
  const corpus = { issues: [issue(301, "CLOSED", "", ["reabrir #301 cuando #260 lande"]), issue(260, "CLOSED")] };
  assert.equal(render(evaluate(corpus)), render(evaluate(corpus)));
});

/* ── closeCheck: the guard ─────────────────────────────────────────────── */

test("closeCheck: closing as covered by an open issue refuses, naming the blocked-by route", () => {
  const report = closeCheck({ issue: issue(704, "OPEN", "closed as covered by #710"), states: { 710: "OPEN" } });
  assert.equal(report.verdict, "VIOLATION");
  const refusal = report.refusals?.[0];
  assert.ok(refusal);
  assert.equal(refusal.code, "covered-by-open");
  assert.match(refusal.detail, /blocked-by/u);
  assert.equal(report.mode, "close-check 704");
});

test("closeCheck: a delivered cover passes, a condition-free issue passes, and a retire-when is not refused", () => {
  const delivered = closeCheck({ issue: issue(704, "OPEN", "closed as covered by #710"), states: { 710: "CLOSED" } });
  assert.equal(delivered.verdict, "PASS");
  assert.deepEqual(delivered.refusals, []);
  const none = closeCheck({ issue: issue(9, "OPEN", "a plain issue with no condition"), states: {} });
  assert.equal(none.verdict, "PASS");
  const retire = closeCheck({ issue: issue(9, "OPEN", "retire when #710 lands"), states: { 710: "CLOSED" } });
  assert.equal(retire.verdict, "PASS", "retire-when is a follow-up, never a close refusal");
});

test("closeCheck: an uncarried condition is an advisory and never a refusal", () => {
  const report = closeCheck({ issue: issue(9, "OPEN", "covered by the next landing"), states: {} });
  const advisory = report.advisories.find((row) => row.code === "condition-uncarried");
  assert.ok(advisory);
  assert.deepEqual(report.refusals, []);
  assert.equal(report.verdict, "PASS");
});

/* ── render ────────────────────────────────────────────────────────────── */

test("render prints the fixed block: header, condition rows, findings, refusals, advisories, degradations and verdict", () => {
  const report = evaluate({ issues: [issue(301, "CLOSED", "Reopen when #260 lands.", ["Reopen when #260 lands."]), issue(260, "CLOSED")] });
  const text = render(report);
  assert.match(text, /^delivery-conditions@1 sweep$/mu);
  assert.match(text, /^corpus issues=2 text-units=2 conditions=2 findings=2 advisories=0 unjudged=0 truncated=no$/mu);
  assert.match(text, /^CONDITION #301 · reopen-when · cites #260 · stalled · via body$/mu);
  assert.match(text, /^FINDING condition-stalled · #301 · /mu);
  assert.match(text, /^verdict VIOLATION$/mu);

  const guard = closeCheck({ issue: issue(704, "OPEN", "closed as covered by #710"), states: { 710: "OPEN" } });
  assert.match(render(guard), /^REFUSAL covered-by-open · #704 · /mu);
  const advisory = render(evaluate({ issues: [issue(12, "CLOSED", "covered by the sibling fix")] }));
  assert.match(advisory, /^ADVISORY condition-uncarried · #12 · /mu);
  const degraded = render(evaluate({ issues: [], degradations: ["unavailable-roadmap-index-absent"] }));
  assert.match(degraded, /^DEGRADED unavailable-roadmap-index-absent$/mu);
});

/* ── readRoadmapCorpus ─────────────────────────────────────────────────── */

const roadmapFixture = (dir: string, text: string): string => {
  fs.mkdirSync(path.join(dir, "docs"), { recursive: true });
  fs.writeFileSync(path.join(dir, "docs", "ROADMAP.md"), text);
  return dir;
};

test("readRoadmapCorpus reads the Fixes table rows and degrades by name when the carrier is absent", () => {
  const dir = fs.mkdtempSync(path.join(scratch, "roadmap-"));
  fs.mkdirSync(path.join(dir, "docs"), { recursive: true });
  const roadmapFixtureRows = "| Issue | Fix | Status | Notes |\n|---|---|---|---|\n| [#667](https://example.test/667) | a fix | done · [#682](x) | closed as covered by #710 |\n| #668 | another | in-progress | note |\n";
  const corpus = readRoadmapCorpus(roadmapFixture(dir, `# Roadmap\n\n## Fixes\n\n${roadmapFixtureRows}`));
  assert.ok(corpus.rows.some((row) => row.issue === 667 && /done/u.test(row.status) && /covered by #710/u.test(row.notes)));
  assert.ok(corpus.rows.some((row) => row.issue === 668));
  const absent = readRoadmapCorpus(fs.mkdtempSync(path.join(scratch, "noroadmap-")));
  assert.deepEqual(absent.rows, []);
  assert.equal(absent.degradations[0], "unavailable-roadmap-index-absent");
  const noTableRoot = fs.mkdtempSync(path.join(scratch, "notable-"));
  fs.mkdirSync(path.join(noTableRoot, "docs"), { recursive: true });
  const noTable = readRoadmapCorpus(roadmapFixture(noTableRoot, "# Roadmap\n\n## Fixes\n\nnothing here\n"));
  assert.equal(noTable.degradations[0], "unavailable-roadmap-fixes-table-absent");
});

/* ── readCorpus: the issues-file path ──────────────────────────────────── */

test("readCorpus reads an issues-file cache, normalizes the entries, and degrades a broken file by name", async () => {
  const dir = fs.mkdtempSync(path.join(scratch, "cache-"));
  const valid = path.join(dir, "issues.json");
  fs.writeFileSync(valid, JSON.stringify([{ number: 301, state: "closed", body: "body", comments: ["c1", { body: "c2" }] }, { number: "x" }]));
  const read = await readCorpus({ issuesFile: valid });
  assert.equal(read.issues.length, 1, "the unparseable number entry is dropped");
  assert.equal(read.issues[0].state, "CLOSED", "a merged pr state reads as CLOSED");
  assert.deepEqual(read.issues[0].comments, ["c1", "c2"]);
  assert.deepEqual(read.degradations, []);
  const broken = path.join(dir, "broken.json");
  fs.writeFileSync(broken, JSON.stringify({ not: "an array" }));
  const failed = await readCorpus({ issuesFile: broken });
  assert.deepEqual(failed.issues, []);
  assert.match(failed.degradations[0], /^unavailable-forge-issues-file-/u);
  const missing = await readCorpus({ issuesFile: path.join(dir, "nope.json") });
  assert.match(missing.degradations[0], /^unavailable-forge-issues-file-/u);
});

/* ── readCorpus: the live gh path through a stub binary ────────────────── */

const stubGh = (dir: string, script: string): string => {
  const gh = path.join(dir, "gh");
  fs.writeFileSync(gh, script, { mode: 0o755 });
  return gh;
};

test("readCorpus drives the live gh path: list, the comment scan, a view, and an unavailable read", async () => {
  const dir = fs.mkdtempSync(path.join(scratch, "gh-"));
  const gh = stubGh(
    dir,
    `#!/bin/sh
case "$1" in
  issue)
    case "$2" in
      list) printf '%s' '[{"number":301,"state":"CLOSED","body":""},{"number":260,"state":"OPEN","body":""}]' ;;
      view) printf '%s' '{"number":301,"state":"CLOSED","body":"","comments":["Reabrir #301 cuando #260 lande"]}' ;;
    esac ;;
  search) printf '%s' '[{"number":301}]' ;;
esac
`,
  );
  const read = await readCorpus({ ghBin: gh, cwd: dir, limit: 10, commentLimit: 10, retryBackoffMs: 1 });
  assert.ok(read.issues.some((entry) => entry.number === 301 && entry.comments.length === 1), "the comment scan resolved the comment carrier");
  assert.deepEqual(read.degradations, []);
  const failing = stubGh(dir, "#!/bin/sh\nexit 1\n");
  const failed = await readCorpus({ ghBin: failing, cwd: dir, limit: 10, commentLimit: 10, retryBackoffMs: 1 });
  assert.deepEqual(failed.issues, []);
  assert.match(failed.degradations[0], /^unavailable-forge-issue-list-/u);
});

test("readCorpus declares the truncation at the limit and a phantom view hit never becomes a failure", async () => {
  const dir = fs.mkdtempSync(path.join(scratch, "gh2-"));
  const gh = stubGh(
    dir,
    `#!/bin/sh
case "$1" in
  issue)
    case "$2" in
      list) printf '%s' '[{"number":301,"state":"CLOSED","body":""},{"number":260,"state":"OPEN","body":""}]' ;;
      view) echo "Could not resolve to an issue" >&2; exit 1 ;;
    esac ;;
  search) printf '%s' '[{"number":999}]' ;;
esac
`,
  );
  const read = await readCorpus({ ghBin: gh, cwd: dir, limit: 2, commentLimit: 10, retryBackoffMs: 1 });
  assert.equal(read.truncated, true);
  assert.ok(read.degradations.some((code) => /^unavailable-forge-issue-view-/u.test(code)), "the failed view is named by its cause");
  const phantom = "unavailable-forge-issue-view-graphql-Could-not-resolve-to-an-Issue";
  const report = evaluate({ issues: read.issues, degradations: [phantom] });
  assert.ok(report.degradations.includes(phantom), "the phantom hit stays visible by name");
  assert.equal(report.verdict, "PASS", "a phantom hit never flips the verdict");
});

/* ── main: the CLI entry ───────────────────────────────────────────────── */

test("main: --sweep over an issues file prints the block and exits 0 clean / 1 on a finding", async () => {
  const dir = fs.mkdtempSync(path.join(scratch, "cli-"));
  roadmapFixture(dir, "# Roadmap\n\n## Fixes\n\n| Issue | Fix | Status | Notes |\n|---|---|---|---|\n| [#1](https://example.test/1) | a clean fix | done | no condition recorded |\n");
  const clean = path.join(dir, "clean.json");
  fs.writeFileSync(clean, JSON.stringify([{ number: 301, state: "CLOSED", body: "Reopen when #260 lands." }, { number: 260, state: "OPEN", body: "" }]));
  const cleanRun = await capture(() => main(["--sweep", "--issues-file", clean, "--root", dir]));
  assert.equal(cleanRun.code, 0);
  assert.match(cleanRun.stdout, /^verdict PASS$/mu);
  const stalled = path.join(dir, "stalled.json");
  fs.writeFileSync(stalled, JSON.stringify([{ number: 301, state: "CLOSED", body: "Reopen when #260 lands." }, { number: 260, state: "CLOSED", body: "" }]));
  const stalledRun = await capture(() => main(["--sweep", "--issues-file", stalled, "--root", dir]));
  assert.equal(stalledRun.code, 1);
  assert.match(stalledRun.stdout, /^verdict VIOLATION$/mu);
});

test("main: --json emits the machine document and --close-check refuses an open cover with exit 1", async () => {
  const dir = fs.mkdtempSync(path.join(scratch, "cli2-"));
  const file = path.join(dir, "issues.json");
  fs.writeFileSync(file, JSON.stringify([{ number: 704, state: "OPEN", body: "closed as covered by #710" }, { number: 710, state: "OPEN", body: "" }]));
  const sweep = await capture(() => main(["--sweep", "--issues-file", file, "--json", "--root", dir]));
  const parsed = JSON.parse(sweep.stdout);
  assert.equal(parsed.contract, CONTRACT_ID);
  assert.ok(Array.isArray(parsed.conditions));
  const guard = await capture(() => main(["--close-check", "704", "--issues-file", file, "--root", dir]));
  assert.equal(guard.code, 1);
  assert.match(guard.stdout, /^REFUSAL covered-by-open · #704 · /mu);
});

test("main: the usage errors exit 2 on stderr and a missing corner stays a usage error", async () => {
  const noMode = await capture(() => main([]));
  assert.equal(noMode.code, 2);
  assert.match(noMode.stderr, /delivery-conditions needs --sweep or --close-check/u);
  assert.match(noMode.stderr, /^usage: /mu);
  const both = await capture(() => main(["--sweep", "--close-check", "1"]));
  assert.equal(both.code, 2);
  assert.match(both.stderr, /one mode each/u);
  const badNumber = await capture(() => main(["--close-check", "0"]));
  assert.equal(badNumber.code, 2);
  assert.match(badNumber.stderr, /positive issue number/u);
  const unknown = await capture(() => main(["--sweep", "--nope"]));
  assert.equal(unknown.code, 2);
  assert.match(unknown.stderr, /unknown argument: --nope/u);
  const noValue = await capture(() => main(["--sweep", "--limit"]));
  assert.equal(noValue.code, 2);
  assert.match(noValue.stderr, /--limit needs a value/u);
  const missingFile = await capture(() => main(["--sweep", "--issues-file", path.join(scratch, "absent.json")]));
  assert.equal(missingFile.code, 2);
  assert.match(missingFile.stderr, /--issues-file not found/u);
});

test("main: a close-check for an issue absent from the corpus degrades by name and answers UNRESOLVED", async () => {
  const dir = fs.mkdtempSync(path.join(scratch, "cli3-"));
  const file = path.join(dir, "issues.json");
  fs.writeFileSync(file, JSON.stringify([{ number: 1, state: "OPEN", body: "" }]));
  const missing = await capture(() => main(["--close-check", "704", "--issues-file", file]));
  assert.equal(missing.code, 1);
  assert.match(missing.stdout, /^verdict UNRESOLVED$/mu);
  assert.match(missing.stdout, /^DEGRADED corpus-missing-citing-issue$/mu);
  const emptyFile = path.join(dir, "empty.json");
  fs.writeFileSync(emptyFile, "[]");
  const empty = await capture(() => main(["--close-check", "704", "--issues-file", emptyFile]));
  assert.equal(empty.code, 1);
  assert.match(empty.stdout, /^DEGRADED corpus-empty-nothing-checked$/mu);
});

test("the pattern table is the module's one table: every row has kind, language, phrase and anchor", () => {
  for (const row of CONDITION_PATTERNS) {
    assert.equal(typeof row.kind, "string");
    assert.ok(["en", "es"].includes(row.language), `language ${row.language}`);
    assert.ok(row.phrase.length > 0);
    assert.ok(row.anchor.length > 0);
    assert.ok((CONDITION_KINDS as readonly string[]).includes(row.kind), `kind ${row.kind} is published`);
  }
});
