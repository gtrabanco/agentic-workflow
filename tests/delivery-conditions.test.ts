#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/delivery-conditions/index.ts obligations=contract,failure-path,boundary

/**
 * delivery-conditions.test.ts — a delivery condition is re-checked by a machine
 * (issue #704).
 *
 * The defect class is not hypothetical: #301 documented the repair-receipt gap
 * and closed with the reopen condition `Reabrir #301 cuando #260 lande`, written
 * in a **comment**. #260 landed CLOSED, nobody reopened, and two consumer units
 * later (fix-101, fix-334) hit the same gap. The condition lived only until the
 * session that wrote it died. This suite is the frozen-failure corpus of that
 * defect plus the two mechanisms the unit ships:
 *
 *   guard   `--close-check <n>` refuses closing an issue as covered by an issue
 *           that is still open — the cover must be delivered, or the issue stays
 *           open with a native `blocked-by` link;
 *   sweep   `--sweep` re-checks every recorded condition against the cited
 *           issues' states and reports the ones whose follow-up came due.
 *
 * Fixtures are in-memory corpora in the shapes the forge read produces
 * (`{number, state, body, comments}`) plus one throwaway directory for the
 * filesystem cases, which is removed before the suite ends. Nothing here reads
 * the live forge, so the cases are deterministic and offline.
 *
 * Usage
 *   bun test tests/delivery-conditions.test.ts
 *   node --test tests/delivery-conditions.test.ts     (fallback)
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const MODULE_REL = "packages/agentic-workflow/src/delivery-conditions/index.ts";
const read = (relative: string): string => fs.readFileSync(path.join(ROOT, relative), "utf8");

// The module is imported at the suite's head so the red commit fails on the
// missing module — the red-first obligation names this exact failure — and every
// later case judges the module a target project installs, never a copy.
const dc = await import("../packages/agentic-workflow/src/delivery-conditions/index.ts");

/** One corpus entry, in the shape the guarded forge read produces. */
interface Issue {
  number: number;
  state: string;
  body: string;
  comments: string[];
}

const issue = (number: number, state: string, body = "", comments: string[] = []): Issue => ({ number, state, body, comments });

/** The #301 bytes, verbatim from the comment that carried them (PE-003). */
const S301 = {
  body: "",
  comments: [
    "Cerrada como cubierta por #260 (subagent-first execution)\n\nEl `REPAIR-RECEIPT` que `fold-findings` imprime para lotes docs-only no tiene receptor en la máquina.\n\nReabrir #301 cuando #260 lande",
  ],
};

/** A throwaway directory, removed before the suite ends. */
function scratch(t: TestContext): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "delivery-conditions-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

/** Run `fn` with stdout/stderr captured, so the exit contract is observable. */
async function capture(fn: () => unknown): Promise<{ code: unknown; stdout: string; stderr: string }> {
  const out: string[] = [];
  const err: string[] = [];
  const stdout = process.stdout.write.bind(process.stdout);
  const stderr = process.stderr.write.bind(process.stderr);
  process.stdout.write = ((chunk: string | Uint8Array): boolean => { out.push(String(chunk)); return true; }) as typeof process.stdout.write;
  process.stderr.write = ((chunk: string | Uint8Array): boolean => { err.push(String(chunk)); return true; }) as typeof process.stderr.write;
  try {
    const code = await fn();
    return { code, stdout: out.join(""), stderr: err.join("") };
  } finally {
    process.stdout.write = stdout;
    process.stderr.write = stderr;
  }
}

/* ------------------------------------------------------------------ the corpus */

test("#301: an issue closed with \"reopen when #260 lands\", whose #260 has since closed, is reported condition-stalled", () => {
  // The frozen failure, in the language it was written in. #301 is CLOSED, #260
  // landed CLOSED, and the recorded follow-up ("reopen #301") is due and unrun.
  const report = dc.evaluate({
    issues: [issue(301, "CLOSED", S301.body, S301.comments), issue(260, "CLOSED")],
  });

  const condition = report.conditions.find((row) => row.issue === 301);
  assert.ok(condition, "the #301 comment's condition is extracted, not skipped");
  assert.equal(condition.kind, "reopen-when");
  assert.deepEqual(condition.cites, [260]);
  assert.equal(condition.verdict, "stalled");
  assert.equal(condition.via, "comment");

  const finding = report.findings.find((row) => row.issue === 301);
  assert.ok(finding, "a due follow-up is a finding");
  assert.equal(finding.code, "condition-stalled");
  assert.equal(report.verdict, "VIOLATION");
});

test("the same shape in English is the same stall", () => {
  // The English spelling of S2's own words, so the pattern table is not one
  // language's table with a second bolted on for one issue.
  const report = dc.evaluate({
    issues: [issue(301, "CLOSED", "Reopen when #260 lands."), issue(260, "CLOSED")],
  });
  assert.equal(report.conditions.find((row) => row.issue === 301)?.verdict, "stalled");
  assert.equal(report.findings.find((row) => row.issue === 301)?.code, "condition-stalled");
});

test("#301 while #260 is still open stays pending: the follow-up is simply not due yet", () => {
  // The recorded follow-up alone: a condition whose cited landing has not happened
  // is a correct record, never a stall. (The full comment also carries a coverage
  // claim, which with #260 OPEN is the `covered-by-open` violation itself.)
  const report = dc.evaluate({
    issues: [issue(301, "CLOSED", "Reopen when #260 lands."), issue(260, "OPEN")],
  });
  assert.equal(report.conditions.find((row) => row.issue === 301)?.verdict, "pending");
  assert.deepEqual(report.findings, []);
  assert.equal(report.verdict, "PASS");
});

test("the sweep extracts covered-by, reopen-when, proceeds-when, waits-for and retire-when from a corpus", () => {
  const corpus = [
    issue(1, "OPEN", "Closed as covered by #11."),
    issue(2, "OPEN", "Reopen when #12 lands."),
    issue(3, "OPEN", "This proceeds when #13 is live."),
    issue(4, "OPEN", "It waits for #14 to land."),
    issue(5, "OPEN", "Retire when #15 closes."),
    issue(11, "OPEN"),
    issue(12, "OPEN"),
    issue(13, "OPEN"),
    issue(14, "OPEN"),
    issue(15, "OPEN"),
  ];
  const report = dc.evaluate({ issues: corpus });
  assert.deepEqual(
    report.conditions.map((row) => row.kind).sort(),
    ["covered-by", "proceeds-when", "reopen-when", "retire-when", "waits-for"],
  );
  assert.deepEqual(report.conditions.map((row) => row.issue).sort((a, b) => a - b), [1, 2, 3, 4, 5]);
});

test("the #301 comment's Spanish form is extracted", () => {
  const extracted = dc.extractConditions(S301.comments[0]);
  const kinds = extracted.map((row) => row.kind);
  assert.ok(kinds.includes("covered-by"), "cerrada como cubierta por #N is a coverage condition");
  assert.ok(kinds.includes("reopen-when"), "reabrir … cuando #N is a reopen condition");
  assert.deepEqual(extracted.find((row) => row.kind === "reopen-when")?.cites, [260]);
});

test("one case per published verdict, and no row left unjudged", () => {
  // `satisfied` — the delivery the condition waits for has landed, and the issue
  // is still open, so the work can proceed.
  assert.equal(
    dc.judgeCondition({ kind: "waits-for", cites: [20], citing: "OPEN", states: { 20: "CLOSED" } }),
    "satisfied",
  );
  // `pending` — the cited subject has not landed yet.
  assert.equal(
    dc.judgeCondition({ kind: "reopen-when", cites: [20], citing: "CLOSED", states: { 20: "OPEN" } }),
    "pending",
  );
  // `stalled` — the follow-up is due (the #301 shape).
  assert.equal(
    dc.judgeCondition({ kind: "reopen-when", cites: [20], citing: "CLOSED", states: { 20: "CLOSED" } }),
    "stalled",
  );
  // `unresolved` — the machine cannot read the cited issue's state.
  assert.equal(
    dc.judgeCondition({ kind: "covered-by", cites: [20], citing: "CLOSED", states: {} }),
    "unresolved",
  );
  assert.deepEqual([...dc.CONDITION_VERDICTS], ["satisfied", "pending", "stalled", "unresolved"]);
});

test("a condition citing no issue number is condition-uncarried, never a silent skip", () => {
  const report = dc.evaluate({ issues: [issue(7, "OPEN", "This waits for the forge team.")] });
  const advisory = report.advisories.find((row) => row.issue === 7);
  assert.ok(advisory, "an uncarried condition is printed, never dropped");
  assert.equal(advisory.code, "condition-uncarried");
  assert.deepEqual(report.findings, [], "an uncarried phrasing is advisory, never a stall");
  assert.equal(report.verdict, "PASS");
});

/* ------------------------------------------------- extraction clause boundary */

test("#752: a citation after the comma belongs to the next clause, never the phrase's", () => {
  // The live false positive of run 49402545124: the phrase closes its clause at
  // the comma, and #444 sits in the clause after it.
  const sentence = "That is the \"compatible endpoint\" #614's retrospective fixture waits for, and #444's SystemOne substrate builds on.";
  const rows = dc.extractConditions(sentence);
  const waits = rows.filter((row) => row.kind === "waits-for");
  assert.ok(waits.length > 0, "the phrasing is still recognised");
  for (const row of waits) assert.deepEqual(row.cites, [], "the comma ends the clause: #444 is not its citation");

  const report = dc.evaluate({
    issues: [issue(752, "CLOSED", sentence), issue(444, "OPEN"), issue(614, "OPEN")],
  });
  assert.deepEqual(report.findings, [], "no coverage stall is invented from the next clause");
  assert.equal(report.verdict, "PASS");
});

test("a multi-cite clause keeps its citations before the comma", () => {
  const rows = dc.extractConditions("Closed as covered by #260 and #704.");
  const covered = rows.find((row) => row.kind === "covered-by");
  assert.ok(covered, "the positive phrasing is extracted");
  assert.deepEqual(covered.cites, [260, 704], "both citations stay inside the clause");
});

test("#710: a negated coverage phrase is no delivery condition", () => {
  // The live sentence that kept the sweep UNRESOLVED: a residue row that says the
  // coverage is ABSENT. The negation inverts the claim, so no condition is recorded.
  assert.deepEqual(dc.extractConditions("| #679 residue not covered by PR #689 | PR #689 closed bin/pin |"), []);
  assert.deepEqual(dc.extractConditions("- Other bare invocations not covered by the S3 sweep criteria"), []);
  assert.deepEqual(dc.extractConditions("Not covered by automated tests"), []);

  const report = dc.evaluate({
    issues: [issue(710, "CLOSED", "| #679 residue not covered by PR #689 | PR #689 closed bin/pin |")],
  });
  assert.deepEqual(report.findings, []);
  assert.equal(report.corpus.unjudged, 0, "no unresolved citation is invented from a negation");
  assert.equal(report.verdict, "PASS");
});

test("a MERGED pull-request state reads as CLOSED, so a delivered cover judges satisfied", async (t) => {
  const dir = scratch(t);
  const cache = path.join(dir, "issues.json");
  fs.writeFileSync(
    cache,
    JSON.stringify([
      { number: 710, state: "CLOSED", body: "Closed as covered by #689, which delivered the bin halves." },
      { number: 689, state: "MERGED", body: "" },
    ]),
    "utf8",
  );
  const read = await dc.readCorpus({ issuesFile: cache });
  assert.equal(read.issues.find((row) => row.number === 689)?.state, "CLOSED", "MERGED is delivered");
  const report = dc.evaluate({ issues: read.issues });
  assert.deepEqual(report.findings, []);
  assert.equal(report.conditions.find((row) => row.issue === 710)?.verdict, "satisfied");
});

/* ------------------------------------------------------------- close-time guard */

test("close-check refuses covered-by against an OPEN cited issue, naming the blocked-by route", async () => {
  const report = dc.closeCheck({
    issue: issue(704, "OPEN", "Closed as covered by #710, which carries the repair."),
    states: { 704: "OPEN", 710: "OPEN" },
  });
  assert.equal(report.refusals.length, 1);
  assert.equal(report.refusals[0].code, "covered-by-open");
  assert.equal(report.refusals[0].issue, 704);
  assert.deepEqual(report.refusals[0].cites, [710]);
  assert.match(report.refusals[0].detail, /blocked-by/u);
  assert.equal(dc.render({ ...report, mode: "close-check 704" }).includes("verdict VIOLATION"), true);
});

test("close-check passes when the cover is already delivered", () => {
  const report = dc.closeCheck({
    issue: issue(704, "OPEN", "Closed as covered by #710."),
    states: { 704: "OPEN", 710: "CLOSED" },
  });
  assert.deepEqual(report.refusals, []);
});

test("close-check passes an issue carrying no delivery condition", () => {
  const report = dc.closeCheck({ issue: issue(704, "OPEN", "A plain issue body."), states: { 704: "OPEN" } });
  assert.deepEqual(report.refusals, []);
  assert.deepEqual(report.conditions, []);
});

/* ------------------------------------------------------------------- the corpus */

test("the roadmap corpus is evaluated: a done fix row citing an open issue is a finding", () => {
  const report = dc.evaluate({
    issues: [issue(710, "OPEN")],
    roadmapRows: [{ issue: 667, status: "done · [#682](https://example.test/682)", notes: "closed as covered by #710" }],
  });
  const finding = report.findings.find((row) => row.issue === 667);
  assert.ok(finding, "a done roadmap row is judged CLOSED");
  assert.equal(finding.code, "covered-by-open");
  assert.equal(finding.via, "roadmap");
});

test("a roadmap row still in flight is judged open, so its coverage claim is only pending", () => {
  const report = dc.evaluate({
    issues: [issue(710, "OPEN")],
    roadmapRows: [{ issue: 667, status: "in-progress", notes: "closed as covered by #710" }],
  });
  assert.deepEqual(report.findings, []);
  assert.equal(report.conditions.find((row) => row.issue === 667)?.verdict, "pending");
});

test("the comment scan calls gh search with flags the real cli accepts and finds the comment condition", async (t) => {
  const dir = scratch(t);
  const log = path.join(dir, "gh-argv.log");
  const gh = path.join(dir, "gh");
  fs.writeFileSync(
    gh,
    `#!/bin/sh
printf '%s\\n' "$*" >> "${log}"
case "$1" in
  issue)
    case "$2" in
      list) printf '%s' '[{"number":301,"state":"CLOSED","body":""},{"number":260,"state":"OPEN","body":""}]' ;;
      view) printf '%s' '{"number":301,"state":"CLOSED","body":"","comments":["Reabrir #301 cuando #260 lande"]}' ;;
    esac ;;
  search)
    case " $* " in
      *" --state all "*) echo 'invalid argument "all" for "--state" flag: valid values are {open|closed}' >&2; exit 1 ;;
    esac
    printf '%s' '[{"number":301}]' ;;
esac
`,
    "utf8",
  );
  fs.chmodSync(gh, 0o755);

  const read = await dc.readCorpus({ ghBin: gh, cwd: dir });
  assert.ok(read.issues.some((row) => row.number === 301), "the issue list is read");
  assert.deepEqual(
    read.degradations.filter((code) => code.startsWith("unavailable-forge-comment-scan-")),
    [],
    "the comment scan runs clean: --state all is not a value gh search accepts",
  );
  const argv = fs.readFileSync(log, "utf8").split("\n").filter(Boolean);
  const searches = argv.filter((line) => line.startsWith("search "));
  assert.ok(searches.length > 0, "the comment scan ran");
  for (const line of searches) assert.doesNotMatch(line, /--state/u, "search issues takes no --state flag");

  const report = dc.evaluate({ issues: read.issues });
  const condition = report.conditions.find((row) => row.issue === 301 && row.via === "comment");
  assert.ok(condition, "the comment-carried condition reaches the corpus");
  assert.equal(condition.kind, "reopen-when");
  assert.deepEqual(condition.cites, [260]);
});

test("a cache file is deterministic; a failed forge read degrades by name and never reads as an empty corpus", async (t) => {
  const dir = scratch(t);
  const cache = path.join(dir, "issues.json");
  fs.writeFileSync(
    cache,
    JSON.stringify([issue(301, "CLOSED", S301.body, S301.comments), issue(260, "CLOSED")]),
    "utf8",
  );

  const first = await dc.readCorpus({ issuesFile: cache });
  const second = await dc.readCorpus({ issuesFile: cache });
  assert.deepEqual(first, second, "the cache path is a pure read");
  assert.deepEqual(first.degradations, []);
  assert.equal(first.truncated, false);
  assert.equal(first.issues.length, 2);

  const broken = await dc.readCorpus({ issuesFile: path.join(dir, "absent.json") });
  assert.deepEqual(broken.issues, []);
  assert.equal(broken.degradations.length, 1);
  assert.match(broken.degradations[0], /^unavailable-forge-issues-file-/u);

  const missingCli = await dc.readCorpus({ ghBin: path.join(dir, "no-such-gh") });
  assert.deepEqual(missingCli.issues, [], "an unreachable forge is not an empty corpus presented as truth");
  assert.match(missingCli.degradations[0] ?? "", /^unavailable-forge-issue-list-/u);
});

test("a corpus read that hits its limit declares the truncation", () => {
  const report = dc.evaluate({
    issues: [issue(1, "OPEN", "Reopen when #2 lands."), issue(2, "OPEN")],
    limit: 2,
  });
  assert.equal(report.corpus.truncated, true);
  assert.ok(
    report.degradations.includes("corpus-truncated-at-limit"),
    "a truncated corpus says so instead of reading as complete",
  );
});

/* --------------------------------------------------------------- output contract */

test("two runs over one corpus print identical bytes, and --json carries the same facts", () => {
  const input = {
    issues: [issue(301, "CLOSED", S301.body, S301.comments), issue(260, "CLOSED")],
  };
  const once = dc.render(dc.evaluate(input));
  const twice = dc.render(dc.evaluate(input));
  assert.equal(once, twice, "no clock, no path, no hash: the same corpus prints the same block");
  assert.doesNotMatch(once, /\/(?:home|tmp|Users)\//u, "no absolute path reaches the receipt");

  const json = JSON.parse(JSON.stringify(dc.evaluate(input)));
  assert.equal(json.verdict, "VIOLATION");
  assert.equal(json.conditions[0].issue, 301);
  assert.equal(json.findings[0].code, "condition-stalled");
  assert.equal(json.mode, "sweep");
});

test("the sweep writes nothing and prints no text from the corpus", async (t) => {
  const dir = scratch(t);
  const cache = path.join(dir, "issues.json");
  fs.writeFileSync(
    cache,
    JSON.stringify([
      issue(301, "CLOSED", "UNIQUE-CORPUS-MARKER-42", [`UNIQUE-CORPUS-MARKER-42\n\nReabrir #301 cuando #260 lande`]),
      issue(260, "CLOSED"),
    ]),
    "utf8",
  );
  const before = fs.readdirSync(dir).sort();

  const run = await capture(() => dc.main(["--sweep", "--issues-file", cache]));
  assert.equal(run.code, 1, "the sweep reports and exits non-zero on findings");
  assert.equal(fs.readdirSync(dir).sort().join(","), before.join(","), "the sweep creates no file");
  assert.ok(!run.stdout.includes("UNIQUE-CORPUS-MARKER-42"), "no third-party text reaches the receipt");

  const source = read(MODULE_REL);
  assert.doesNotMatch(source, /writeFileSync|appendFileSync|unlinkSync|rmSync/u, "the module has no write path");
  assert.doesNotMatch(source, /"issue",\s*"close"|"issue",\s*"edit"|"issue",\s*"comment"/u, "the module mutates no forge state");
});

test("the exit contract is 0 clean, 1 findings, 2 usage, and stderr carries no receipt line", async () => {
  const clean = await capture(() => dc.main(["--close-check", "704", "--issues-file", "/nonexistent.json"]));
  assert.equal(clean.code, 2, "an unreadable cache cannot be mistaken for a clean answer");
  assert.match(clean.stderr, /^usage: /mu);
  assert.equal(clean.stdout, "");

  const usage = await capture(() => dc.main(["--close-check"]));
  assert.equal(usage.code, 2);

  const unknown = await capture(() => dc.main(["--nonsense"]));
  assert.equal(unknown.code, 2);
  assert.match(unknown.stderr, /unknown argument/u);
});

/* ------------------------------------------------------- the declared surfaces */

test("ISSUE_PROCESS.md states the condition lifecycle and its commands", () => {
  const text = read("skills/triage-issue/references/ISSUE_PROCESS.md");
  assert.match(text, /delivery-conditions --close-check/u, "the close path names the guard command");
  assert.match(text, /delivery-conditions --sweep/u, "the lifecycle names the sweep");
  assert.match(text, /delivery-condition@1/u, "the pattern table is declared where the process owns it");
});

test("the declared pattern table equals the module's table (both directions)", () => {
  const text = read("skills/triage-issue/references/ISSUE_PROCESS.md");
  const block = /```text\ndelivery-condition@1\n([\s\S]*?)```/u.exec(text);
  assert.ok(block, "the delivery-condition@1 block is fenced and versioned");

  const lines = block[1].split("\n").filter((line) => line.includes("|"));
  const [header, ...rows] = lines;
  const columns = header.split("|").map((cell) => cell.trim());
  const kindAt = columns.indexOf("kind");
  const phraseAt = columns.indexOf("phrase");
  assert.ok(kindAt > 0 && phraseAt > 0, "the block declares kind and phrase columns");

  const declared = new Set();
  for (const row of rows) {
    const cells = row.split("|").map((cell) => cell.trim());
    for (const phrase of (cells[phraseAt] ?? "").split("·")) {
      const clean = phrase.trim();
      if (clean !== "") declared.add(`${cells[kindAt]}::${clean}`);
    }
  }

  const expected = new Set(dc.CONDITION_PATTERNS.map((row) => `${row.kind}::${row.phrase}`));
  assert.deepEqual([...declared].sort(), [...expected].sort(), "the doc and the module state the same table");
});

test("the scheduled workflow runs the sweep on a cron and fails on findings", () => {
  const workflow = read(".github/workflows/delivery-conditions.yml");
  assert.match(workflow, /^on:\n(?:.*\n)*?\s+schedule:/mu, "the workflow is scheduled");
  assert.match(workflow, /cron:\s*"[^"]+"/u, "the schedule names a cron expression");
  assert.match(workflow, /workflow_dispatch/u, "and an operator can run it by hand");
  assert.match(workflow, /delivery-conditions --sweep/u, "it runs the sweep");
  assert.match(workflow, /GITHUB_STEP_SUMMARY/u, "the block lands in the run summary");
  assert.doesNotMatch(workflow, /continue-on-error/u, "a findings exit is never swallowed");
  assert.doesNotMatch(workflow, /delivery-conditions --sweep[^\n]*\|\|\s*true/u, "and never masked with a shell fallback");
});

// ---------------------------------------------------------------------------
// issue #991 — the exit contract the scheduled sweep runs under (decision B:
// the weekly red must mean a real stall, never understood noise). Three
// changes, each conservative in its own direction:
//
//   1. a TRANSIENT forge read (rate-limited, throttled) is retried once with a
//      backoff before it degrades — a scheduled run that reds on GH's secondary
//      rate limit every Monday is a broken notification, not a finding;
//   2. a STABLE phantom search hit (gh returned a number, `gh issue view`
//      answers "Could not resolve", i.e. the number is not a resolvable issue
//      in this repo — deleted/renumbered) is a visible skipped-hit degradation
//      that does not flip the verdict: a deleted issue's prose is unreachable
//      by every reader, so it cannot carry a machine-checkable condition;
//   3. the DEFAULT corpus scope rises above this repository's live size so
//      truncation stops firing every run — while a corpus that genuinely hits
//      its declared limit still refuses (unchanged, fail-closed).
// ---------------------------------------------------------------------------

test("a transient forge read is retried once before it degrades", async (t) => {
  const dir = scratch(t);
  const log = path.join(dir, "gh-argv.log");
  const gh = path.join(dir, "gh");
  fs.writeFileSync(
    gh,
    `#!/bin/sh
case "$1" in
  issue)
    case "$2" in
      list) printf '%s' '[{"number":301,"state":"CLOSED","body":""}]' ;;
      view)
        hits=$(cat "${log}.count" 2>/dev/null || echo 0)
        hits=$((hits+1))
        printf '%s' "$hits" > "${log}.count"
        if [ "$hits" -le 1 ]; then
          printf '%s' 'gh: HTTP 403: You have exceeded a secondary rate limit' >&2
          exit 1
        fi
        printf '%s' '{"number":301,"state":"CLOSED","body":"","comments":["Reabrir #301 cuando #260 lande"]}' ;;
    esac ;;
  search)
    printf '%s' '[{"number":301}]' ;;
esac
`,
    "utf8",
  );
  fs.chmodSync(gh, 0o755);

  const response = await dc.readCorpus({ ghBin: gh, cwd: dir, retryBackoffMs: 1 });
  assert.deepEqual(
    response.degradations.filter((code) => code.startsWith("unavailable-forge-")),
    [],
    "the rate-limited view succeeds on retry — no degradation is recorded",
  );
  assert.ok(response.issues.some((row) => row.number === 301), "the retry's entry reaches the corpus");
});

test("a phantom search hit is a named skipped-hit degradation that never flips the verdict", () => {
  const phantom = "unavailable-forge-issue-view-graphql-Could-not-resolve-to-an-Issue";
  const report = dc.evaluate({
    issues: [issue(301, "OPEN", S301.body, S301.comments), issue(260, "OPEN")],
    degradations: [phantom],
  });
  assert.ok(report.degradations.includes(phantom), "the phantom hit stays visible by name");
  assert.equal(report.verdict, "PASS", "a hit that resolves to no issue in this repo carries no condition");
  assert.equal(report.corpus.unjudged, 0, "and it is not counted as an unjudged corpus member");
});

test("a genuine forge failure still refuses to read as PASS", () => {
  const report = dc.evaluate({
    issues: [issue(301, "CLOSED", S301.body, S301.comments)],
    degradations: ["unavailable-forge-comment-scan-http-403-you-have-exceeded-a-secondary-rate-limit"],
  });
  assert.equal(report.verdict, "UNRESOLVED", "a rate limit that survived the retry is still a blind spot — red");
});

test("the declared corpus scope sits above this repository's live size", () => {
  assert.ok(
    dc.DEFAULT_LIMIT >= 1500,
    `DEFAULT_LIMIT (${dc.DEFAULT_LIMIT}) must exceed the live issue count (~510) with headroom, so the weekly sweep never self-truncates`,
  );
  assert.ok(
    dc.DEFAULT_COMMENT_LIMIT >= 200,
    `DEFAULT_COMMENT_LIMIT (${dc.DEFAULT_COMMENT_LIMIT}) must cover the comment-scan hits in full`,
  );
});

test("identical recorded copies collapse to one finding (issue #301: the weekly re-post)", () => {
  // The live corpus carries the phrase one hundred and eight times across #301's
  // bot comments — one follow-up, re-posted every Monday by the sweep itself.
  // The follow-up is singular; the finding is singular.
  const comments = Array.from({ length: 108 }, () => "Reabrir #301 cuando #260 lande");
  const report = dc.evaluate({
    issues: [issue(301, "CLOSED", S301.body, comments), issue(260, "CLOSED")],
  });
  const findings = report.findings.filter((row) => row.issue === 301);
  assert.equal(findings.length, 1, "one identify stall, however many copies repeat it");
  assert.ok(report.findings.find((row) => row.code === "condition-stalled"), "the stall is named");
});

// ---------------------------------------------------------------------------
// issue #991 directed correction — the unified exit semantics contract
// (owner evidence comment 2026-12-15, issuecomment-7742597804). The five
// fail-closed reading producers observed against a carrier-absent target must
// answer the one table the crate README publishes, and the table must answer
// without ambiguity whether a REFUSAL and an INSUFFICIENT-INPUT share an exit
// code: they do — both exit 1, distinguished by the receipt's own verdict or
// refusal line, never by the exit code.
// ---------------------------------------------------------------------------

/** The cells of one versioned block, as an array of trimmed cell arrays. */
function blockRows(marker: string): string[][] {
  const text = read("packages/agentic-workflow/README.md");
  const opening = `\`\`\`text\n${marker}\n`;
  const at = text.indexOf(opening);
  assert.notEqual(at, -1, `${marker} is fenced and versioned in the crate README`);
  const end = text.indexOf("\n```", at + opening.length);
  assert.notEqual(end, -1, `${marker} is closed`);
  return text
    .slice(at + opening.length, end)
    .split("\n")
    .filter((line) => line.includes("|"))
    .map((line) => line.split("|").map((cell) => cell.trim()));
}

test("exit-semantics@1 joins REFUSAL and INSUFFICIENT-INPUT on exit 1 and is a declared normative surface", () => {
  const rows = blockRows("exit-semantics@1");
  const [header, ...body] = rows;
  assert.deepEqual(header, ["exit", "class", "rule"], "the block publishes its own columns");
  const byExit = new Map(body.map((cells) => [cells[0], cells]));
  for (const code of ["0", "1", "2"]) assert.ok(byExit.has(code), `exit ${code} is declared`);

  const nonPass = (byExit.get("1")?.[2] ?? "").toLowerCase();
  assert.match(nonPass, /refusal/u, "exit 1 names a refusal");
  assert.match(nonPass, /insufficient-input/u, "exit 1 names insufficient-input");
  assert.match(nonPass, /share/u, "exit 1 states the two classes share the code");
  assert.match(nonPass, /distinguished by the receipt/u, "and names where the distinction lives instead");

  assert.match(read("AGENTS.md"), /^exit-semantics \| packages\/agentic-workflow\/README\.md \| block:exit-semantics@1 \| n\/a \| no$/mu,
    "the machine table is registered in normative-surfaces@1");
  assert.match(read("skills/triage-issue/references/ISSUE_PROCESS.md"), /exit-semantics@1/u,
    "the condition lifecycle cites the exit contract instead of keeping a second copy");
});

test("the five observed producers conform to exit-semantics@1 against a carrier-absent target", async (t) => {
  const bare = scratch(t);
  const observed: Array<[string, string, string[], number, string]> = [
    ["restatement-sweep", "../packages/agentic-workflow/src/restatement-sweep/index.ts", ["--repo", bare], 1, "REFUSED"],
    ["coverage-gap", "../packages/agentic-workflow/src/coverage-gap/index.ts", ["--repo", bare], 1, "insufficient-input"],
    ["journal-corpus", "../packages/agentic-workflow/src/journal-corpus/index.ts", ["--repo", bare], 1, "insufficient-input"],
    ["retention-debt", "../packages/agentic-workflow/src/retention-debt/index.ts", ["--root", bare], 0, "PASS"],
    ["decision-promotion", "../packages/agentic-workflow/src/decision-promotion/index.ts", ["--root", bare], 0, "clean"],
  ];
  for (const [name, modulePath, argv, expected, verdict] of observed) {
    const mod = await import(modulePath);
    const run = await capture(() => mod.main(argv));
    assert.equal(run.code, expected, `${name} exits ${expected} on the observed carrier-absent case`);
    assert.match(run.stdout, new RegExp(`(?:verdict\\s*[:|]\\s*|verdict )${verdict}`, "u"), `${name} prints its own verdict (${verdict})`);
  }
});
