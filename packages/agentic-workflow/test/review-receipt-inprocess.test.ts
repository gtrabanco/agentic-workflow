#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/review-receipt/index.ts obligations=contract,failure-path,boundary

/**
 * review-receipt-inprocess.test.ts — the in-process seam of the review-receipt
 * module (issue #1040 coverage campaign, D20).
 *
 * `review-receipt.test.ts` drives the command by spawning the bin as a child
 * process — a child is not instrumented — so the module's own `run()` body, the
 * pure grammar (markers, verdicts, the scope-aware judge, the body renderers,
 * the emit-option validator) and the CLI branches that need no forge (`render`,
 * `verify --comments-json`, `emit --dry-run`, the emit refusals) stay
 * unmeasured. This suite calls `main(argv)` in-process with
 * `process.stdout.write` / `process.stderr.write` / `process.exitCode` swapped
 * for the call and restored in a `finally`:
 *
 *   - sanitizeValue: control/format characters, comment delimiters, shell openers;
 *   - parseReviewReceipt / latestReceipt / receiptStatus / shouldPost;
 *   - parseVerdictReceipt / latestVerdictReceipt / renderVerdictBody;
 *   - renderReceiptBody (with and without a scope manifest, the 64-hex guard);
 *   - judgeReceipt: same sha, no scope, matching/mismatching scope, an
 *     unresolvable delta, an affecting delta, a non-affecting delta;
 *   - validateEmitOptions: every refusal and a clean bag;
 *   - the CLI: `--help`, unknown command, the parseArgs refusals, render with
 *     and without --scope-manifest, verify from a comments file (absent/stale/
 *     current + the scope-aware current case), emit --dry-run for the pass
 *     family and both non-pass families, the non-pass refusals, the
 *     --scope-base/--scope-manifest exclusivity, and the pass emit refusals.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

import {
  sanitizeValue,
  parseReviewReceipt,
  latestReceipt,
  receiptStatus,
  parseVerdictReceipt,
  latestVerdictReceipt,
  renderVerdictBody,
  judgeReceipt,
  shouldPost,
  renderReceiptBody,
  validateEmitOptions,
  REVIEW_CONTRACT,
  REVIEW_VERDICTS,
  INVARIANT_VALUES,
  main,
} from "../src/review-receipt/index.ts";

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "review-receipt-inprocess-"));
test.after(() => fs.rmSync(scratch, { recursive: true, force: true }));

const SHA = (c: string): string => c.repeat(40);
const SCOPE = "a".repeat(64);
const SCOPE2 = "b".repeat(64);

interface Captured {
  stdout: string;
  stderr: string;
  exitCode: number;
}

async function seam(argv: string[]): Promise<Captured> {
  const out: string[] = [];
  const err: string[] = [];
  const origOut = process.stdout.write;
  const origErr = process.stderr.write;
  const prevCode = process.exitCode;
  process.exitCode = 0;
  (process.stdout as unknown as { write: (c: unknown) => boolean }).write = (c: unknown) => { out.push(String(c)); return true; };
  (process.stderr as unknown as { write: (c: unknown) => boolean }).write = (c: unknown) => { err.push(String(c)); return true; };
  try {
    const result = main(argv);
    if (result && typeof (result as Promise<unknown>).then === "function") await result;
  } finally {
    (process.stdout as unknown as { write: (c: unknown) => boolean }).write = origOut;
    (process.stderr as unknown as { write: (c: unknown) => boolean }).write = origErr;
  }
  const exitCode = typeof process.exitCode === "number" ? process.exitCode : 0;
  process.exitCode = prevCode;
  return { stdout: out.join(""), stderr: err.join(""), exitCode };
}

// ---------------------------------------------------------------------------
// sanitizeValue — control/format characters, comment delimiters, shell openers
// ---------------------------------------------------------------------------

test("sanitizeValue: control and format characters collapse into one inert line", () => {
  assert.equal(sanitizeValue("a\nb\tc"), "a b c");
  assert.equal(sanitizeValue("a\u200bb\u2028c"), "a b c");
  assert.equal(sanitizeValue(null), "");
  assert.equal(sanitizeValue(undefined), "");
});

test("sanitizeValue: comment delimiters and shell interpolation openers are neutralised", () => {
  assert.equal(sanitizeValue("x --> y"), "x --&gt; y");
  assert.equal(sanitizeValue("<!-- x"), "&lt;!-- x");
  assert.equal(sanitizeValue("${VAR}"), "&#36;{VAR}");
  assert.equal(sanitizeValue("$(cmd)"), "&#36;(cmd)");
});

// ---------------------------------------------------------------------------
// the pass receipt grammar
// ---------------------------------------------------------------------------

const PASS_MARKER = (sha: string, contract = "v1", scope?: string): string =>
  `<!-- review-change:pass sha=${sha} contract=${contract}${scope ? ` scope=${scope}` : ""} -->`;

test("parseReviewReceipt: a well-formed marker parses to sha, contract and scope", () => {
  const parsed = parseReviewReceipt(`body\n${PASS_MARKER(SHA("a"), "v1", SCOPE)}\nmore`);
  assert.deepEqual(parsed, { sha: SHA("a"), contract: "v1", scope: SCOPE });
});

test("parseReviewReceipt: a malformed marker or non-string body is null", () => {
  assert.equal(parseReviewReceipt("no marker here"), null);
  assert.equal(parseReviewReceipt(`<!-- review-change:pass sha=abc contract=v1 -->`), null);
  assert.equal(parseReviewReceipt(42), null);
});

test("latestReceipt: the newest matching contract wins, an older one is skipped", () => {
  const comments = [
    { body: PASS_MARKER(SHA("a"), "v1") },
    { body: PASS_MARKER(SHA("b"), "v2") },
    { body: PASS_MARKER(SHA("c"), "v1") },
  ];
  assert.equal(latestReceipt(comments)?.sha, SHA("c"));
  assert.equal(latestReceipt(comments, "v2")?.sha, SHA("b"));
  assert.equal(latestReceipt([], "v1"), null);
  assert.equal(latestReceipt("not a list", "v1"), null);
});

test("receiptStatus: absent, stale and current answer their status and reason", () => {
  const absent = receiptStatus([], SHA("a"));
  assert.equal(absent.status, "absent");
  assert.equal(absent.receipt, null);
  const stale = receiptStatus([{ body: PASS_MARKER(SHA("a")) }], SHA("b"));
  assert.equal(stale.status, "stale");
  assert.match(stale.reason, /receipt at a+, head is b+/u);
  const current = receiptStatus([{ body: PASS_MARKER(SHA("a")) }], SHA("a"));
  assert.equal(current.status, "current");
  assert.match(current.reason, /receipt current at/u);
});

test("shouldPost: a current receipt is skipped, anything else is posted", () => {
  const skip = shouldPost([{ body: PASS_MARKER(SHA("a")) }], SHA("a"));
  assert.equal(skip.action, "skip");
  const post = shouldPost([{ body: PASS_MARKER(SHA("a")) }], SHA("b"));
  assert.equal(post.action, "post");
});

// ---------------------------------------------------------------------------
// the non-pass verdict grammar
// ---------------------------------------------------------------------------

test("parseVerdictReceipt: fail and needs-decision markers parse with their counts", () => {
  const fail = parseVerdictReceipt(`<!-- review-change:fail sha=${SHA("a")} contract=v1 cycle=2 findings=3 -->`);
  assert.deepEqual(fail, { verdict: "REVIEW-FAIL", sha: SHA("a"), contract: "v1", cycle: 2, findings: 3 });
  const decision = parseVerdictReceipt(`<!-- review-change:needs-decision sha=${SHA("b")} contract=v1 cycle=1 findings=0 -->`);
  assert.deepEqual(decision, { verdict: "NEEDS-DECISION", sha: SHA("b"), contract: "v1", cycle: 1, findings: 0 });
  assert.equal(parseVerdictReceipt("a pass marker only"), null);
  assert.equal(parseVerdictReceipt(7), null);
});

test("latestVerdictReceipt: the newest verdict for the contract wins", () => {
  const comments = [
    { body: `<!-- review-change:fail sha=${SHA("a")} contract=v2 cycle=1 findings=1 -->` },
    { body: `<!-- review-change:fail sha=${SHA("b")} contract=v1 cycle=2 findings=1 -->` },
  ];
  assert.equal(latestVerdictReceipt(comments)?.sha, SHA("b"));
  assert.equal(latestVerdictReceipt([], "v1"), null);
  assert.equal(latestVerdictReceipt("nope", "v1"), null);
});

test("renderVerdictBody: a fail body carries the marker and the sanitized summary", () => {
  const body = renderVerdictBody({ verdict: "REVIEW-FAIL", sha: SHA("a"), cycle: 2, findings: 3, summary: "a finding\nwith a newline" });
  assert.match(body, new RegExp(`^<!-- review-change:fail sha=${SHA("a")} contract=${REVIEW_CONTRACT} cycle=2 findings=3 -->$`, "mu"));
  assert.match(body, /^## review-change: REVIEW-FAIL$/mu);
  assert.match(body, /a finding with a newline/u, "the summary is flattened into one line");
});

test("renderVerdictBody: a pass verdict, a bad sha or a bad count is refused", () => {
  assert.throws(() => renderVerdictBody({ verdict: "REVIEW-PASS", sha: SHA("a"), cycle: 1, findings: 0 }), /verdict must be one of/u);
  assert.throws(() => renderVerdictBody({ verdict: "REVIEW-FAIL", sha: "abc", cycle: 1, findings: 0 }), /sha must be a 40-hex commit/u);
  assert.throws(() => renderVerdictBody({ verdict: "REVIEW-FAIL", sha: SHA("a"), cycle: 0, findings: 0 }), /--cycle must be a positive integer/u);
  assert.throws(() => renderVerdictBody({ verdict: "REVIEW-FAIL", sha: SHA("a"), cycle: 1, findings: -1 }), /--findings must be a non-negative integer/u);
});

// ---------------------------------------------------------------------------
// the pass body renderer
// ---------------------------------------------------------------------------

test("renderReceiptBody: the fixed body carries the marker and every evidence line", () => {
  const body = renderReceiptBody({ sha: SHA("a"), scope: "s", axes: "a", coverage: "c", invariants: "pass", proposals: 1, manual: "m" });
  assert.match(body, new RegExp(`^<!-- review-change:pass sha=${SHA("a")} contract=${REVIEW_CONTRACT} -->$`, "mu"));
  assert.match(body, /^## review-change: REVIEW-PASS$/mu);
  assert.match(body, /- Architectural invariants: pass/u);
  assert.match(body, /- Current-unit findings open: 0/u);
});

test("renderReceiptBody: a scope manifest is recorded in the marker and the body", () => {
  const body = renderReceiptBody({ sha: SHA("a"), scope: "s", axes: "a", coverage: "c", invariants: "n/a", scopeManifest: SCOPE });
  assert.match(body, new RegExp(`scope=${SCOPE}`, "u"));
  assert.match(body, new RegExp(`- Scope manifest: \`sha256:${SCOPE}\``, "u"));
});

test("renderReceiptBody: a non-64-hex scope manifest is refused", () => {
  assert.throws(
    () => renderReceiptBody({ sha: SHA("a"), scope: "s", axes: "a", coverage: "c", invariants: "n/a", scopeManifest: "not-hex" }),
    /--scope-manifest must be a 64-hex scope digest/u,
  );
});

// ---------------------------------------------------------------------------
// the scope-aware judge
// ---------------------------------------------------------------------------

test("judgeReceipt: no receipt or a matching sha is current", () => {
  assert.equal(judgeReceipt({ receipt: null, headSha: SHA("a"), changedPaths: null }).current, true);
  const current = judgeReceipt({ receipt: { sha: SHA("a"), contract: "v1", scope: undefined }, headSha: SHA("a"), changedPaths: null });
  assert.equal(current.current, true);
  assert.match(current.reason, /receipt current at/u);
});

test("judgeReceipt: a legacy receipt with no scope manifest is head-bound and stale", () => {
  const judged = judgeReceipt({ receipt: { sha: SHA("a"), contract: "v1", scope: undefined }, headSha: SHA("b"), changedPaths: ["src/x.ts"] });
  assert.equal(judged.current, false);
  assert.deepEqual(judged.changedPaths, []);
  assert.match(judged.reason, /no scope manifest recorded — head-bound/u);
});

const SCOPED = { sha: SHA("a"), contract: "v1", scope: SCOPE };

test("judgeReceipt: a recorded scope digest that differs from the re-derived manifest is stale", () => {
  const judged = judgeReceipt({ receipt: SCOPED, headSha: SHA("b"), changedPaths: ["src/x.ts"], scopeManifest: SCOPE2 });
  assert.equal(judged.current, false);
  assert.match(judged.reason, /recorded scope digest .* differs from the head manifest/u);
});

test("judgeReceipt: an unresolvable head delta is fail-closed", () => {
  const judged = judgeReceipt({ receipt: SCOPED, headSha: SHA("b"), changedPaths: null, scopeManifest: SCOPE });
  assert.equal(judged.current, false);
  assert.match(judged.reason, /head delta could not be resolved/u);
});

test("judgeReceipt: an affecting delta voids the receipt and names the path", () => {
  const judged = judgeReceipt({ receipt: SCOPED, headSha: SHA("b"), changedPaths: ["src/x.ts"], scopeManifest: SCOPE });
  assert.equal(judged.current, false);
  assert.deepEqual(judged.changedPaths, ["src/x.ts"]);
  assert.match(judged.reason, /head delta touches the reviewed surface/u);
});

test("judgeReceipt: a non-affecting delta keeps the receipt current", () => {
  const judged = judgeReceipt({ receipt: SCOPED, headSha: SHA("b"), changedPaths: ["docs/LOGS.md"], scopeManifest: SCOPE });
  assert.equal(judged.current, true);
  assert.match(judged.reason, /non-affecting head delta/u);
  assert.deepEqual(judged.changedPaths, ["docs/LOGS.md"]);
});

// ---------------------------------------------------------------------------
// the emit-option validator
// ---------------------------------------------------------------------------

test("validateEmitOptions: a full valid bag answers no errors", () => {
  assert.deepEqual(
    validateEmitOptions({ pr: "7", head: SHA("a"), scope: "s", axes: "a", coverage: "c", invariants: "pass", proposals: "1" }),
    [],
  );
});

test("validateEmitOptions: every missing or ill-formed option is named", () => {
  const errors = validateEmitOptions({ pr: "0", head: "abc", scopeManifest: "zzz", invariants: "maybe", proposals: "-1" });
  assert.ok(errors.some((e) => /--pr must be a positive integer/u.test(e)));
  assert.ok(errors.some((e) => /--head must be a 40-hex commit SHA/u.test(e)));
  assert.ok(errors.some((e) => /--scope-manifest must be a 64-hex scope digest/u.test(e)));
  assert.ok(errors.some((e) => /--scope is required/u.test(e)));
  assert.ok(errors.some((e) => /--axes is required/u.test(e)));
  assert.ok(errors.some((e) => /--coverage is required/u.test(e)));
  assert.ok(errors.some((e) => /--invariants must be one of/u.test(e)));
  assert.ok(errors.some((e) => /--proposals must be a non-negative integer/u.test(e)));
});

test("the published vocabularies are the closed sets this module keys on", () => {
  assert.deepEqual([...REVIEW_VERDICTS], ["REVIEW-PASS", "REVIEW-FAIL", "NEEDS-DECISION"]);
  assert.deepEqual([...INVARIANT_VALUES], ["pass", "n/a"]);
});

// ---------------------------------------------------------------------------
// the CLI — in-process
// ---------------------------------------------------------------------------

test("review-receipt in-process: no command and --help print the usage block", async () => {
  const bare = await seam([]);
  assert.match(bare.stdout, /^usage: review-receipt <command> \[options\]/u);
  const help = await seam(["--help"]);
  assert.match(help.stdout, /^usage: review-receipt <command>/u);
});

test("review-receipt in-process: an unknown command refuses with the usage block", async () => {
  const result = await seam(["bogus"]);
  assert.match(result.stderr, /review-receipt: unknown command "bogus"/u);
  assert.match(result.stderr, /usage: review-receipt <command>/u, "the refusal carries the usage block");
});

test("review-receipt in-process: a malformed flag vector is a usage refusal", async () => {
  const unknown = await seam(["render", "--bogus"]);
  assert.match(unknown.stderr, /unknown flag: --bogus/u);
  const missing = await seam(["render", "--head"]);
  assert.match(missing.stderr, /--head needs a value/u);
  const booleanValue = await seam(["emit", "--dry-run=1"]);
  assert.match(booleanValue.stderr, /--dry-run takes no value/u);
});

test("review-receipt in-process: render prints the pass body and validates the head", async () => {
  const ok = await seam(["render", "--head", SHA("a"), "--scope", "s", "--axes", "a", "--coverage", "c"]);
  assert.match(ok.stdout, new RegExp(`^<!-- review-change:pass sha=${SHA("a")} contract=${REVIEW_CONTRACT} -->$`, "mu"));
  assert.match(ok.stdout, /^## review-change: REVIEW-PASS$/mu);
  const bad = await seam(["render", "--head", "abc", "--scope", "s", "--axes", "a", "--coverage", "c"]);
  assert.match(bad.stderr, /--head must be a 40-hex commit SHA/u);
});

test("review-receipt in-process: render with a scope manifest records it in the body", async () => {
  const ok = await seam(["render", "--head", SHA("a"), "--scope", "s", "--axes", "a", "--coverage", "c", "--scope-manifest", SCOPE]);
  assert.match(ok.stdout, new RegExp(`scope=${SCOPE}`, "u"));
});

test("review-receipt in-process: verify against a comments file answers absent with exit 3", async () => {
  const file = path.join(scratch, `comments-absent-${Date.now()}.json`);
  fs.writeFileSync(file, "[]");
  const result = await seam(["verify", "--comments-json", file, "--head", SHA("a")]);
  assert.equal(result.exitCode, 3);
  const report = JSON.parse(result.stdout) as { current: boolean; status: string; code: string };
  assert.equal(report.current, false);
  assert.equal(report.status, "absent");
  assert.equal(report.code, "missing-review-receipt");
});

test("review-receipt in-process: verify against a comments file answers current with exit 0", async () => {
  const file = path.join(scratch, `comments-current-${Date.now()}.json`);
  fs.writeFileSync(file, JSON.stringify([{ body: PASS_MARKER(SHA("a")) }]));
  const result = await seam(["verify", "--comments-json", file, "--head", SHA("a")]);
  assert.equal(result.exitCode, 0);
  const report = JSON.parse(result.stdout) as { current: boolean; status: string; receipt: { sha: string } };
  assert.equal(report.current, true);
  assert.equal(report.status, "current");
  assert.equal(report.receipt.sha, SHA("a"));
});

test("review-receipt in-process: verify against a comments file answers stale with exit 4", async () => {
  const file = path.join(scratch, `comments-stale-${Date.now()}.json`);
  fs.writeFileSync(file, JSON.stringify([{ body: PASS_MARKER(SHA("a")) }]));
  const result = await seam(["verify", "--comments-json", file, "--head", SHA("b")]);
  assert.equal(result.exitCode, 4);
  const report = JSON.parse(result.stdout) as { current: boolean; status: string; code: string };
  assert.equal(report.current, false);
  assert.equal(report.status, "stale");
  assert.equal(report.code, "stale-review-receipt");
});

test("review-receipt in-process: verify reports a non-pass verdict receipt beside the status", async () => {
  const file = path.join(scratch, `comments-verdict-${Date.now()}.json`);
  fs.writeFileSync(
    file,
    JSON.stringify([
      { body: PASS_MARKER(SHA("a")) },
      { body: `<!-- review-change:fail sha=${SHA("b")} contract=v1 cycle=1 findings=2 -->` },
    ]),
  );
  const result = await seam(["verify", "--comments-json", file, "--head", SHA("b")]);
  const report = JSON.parse(result.stdout) as { status: string; verdictReceipt?: { verdict: string; findings: number } };
  assert.equal(report.status, "failed");
  assert.equal(report.verdictReceipt?.verdict, "REVIEW-FAIL");
  assert.equal(report.verdictReceipt?.findings, 2);
});

test("review-receipt in-process: verify needs --pr or --comments-json", async () => {
  const result = await seam(["verify", "--head", SHA("a")]);
  assert.match(result.stderr, /verify needs --pr or --comments-json/u);
});

test("review-receipt in-process: emit --dry-run prints the pass body and performs no forge call", async () => {
  const result = await seam(["emit", "--dry-run", "--pr", "7", "--head", SHA("a"), "--scope", "s", "--axes", "a", "--coverage", "c"]);
  assert.equal(result.exitCode, 0, result.stderr);
  assert.match(result.stdout, /^## review-change: REVIEW-PASS$/mu);
});

test("review-receipt in-process: emit --dry-run for a non-pass verdict prints its typed marker", async () => {
  const result = await seam(["emit", "--dry-run", "--pr", "7", "--head", SHA("a"), "--verdict", "REVIEW-FAIL", "--cycle", "2", "--findings", "3"]);
  assert.equal(result.exitCode, 0, result.stderr);
  assert.match(result.stdout, /^## review-change: REVIEW-FAIL$/mu);
  assert.match(result.stdout, new RegExp(`<!-- review-change:fail sha=${SHA("a")} contract=${REVIEW_CONTRACT} cycle=2 findings=3 -->`, "u"));
});

test("review-receipt in-process: a non-pass verdict needs a cycle and a findings count", async () => {
  const noCycle = await seam(["emit", "--dry-run", "--pr", "7", "--head", SHA("a"), "--verdict", "NEEDS-DECISION", "--findings", "0"]);
  assert.match(noCycle.stderr, /a non-pass receipt needs --cycle <positive integer>/u);
  const noFindings = await seam(["emit", "--dry-run", "--pr", "7", "--head", SHA("a"), "--verdict", "NEEDS-DECISION", "--cycle", "1"]);
  assert.match(noFindings.stderr, /a non-pass receipt needs --findings <open count>/u);
});

test("review-receipt in-process: an unknown --verdict is refused", async () => {
  const result = await seam(["emit", "--dry-run", "--pr", "7", "--head", SHA("a"), "--verdict", "MAYBE", "--cycle", "1", "--findings", "0"]);
  assert.match(result.stderr, /--verdict must be one of: REVIEW-PASS \| REVIEW-FAIL \| NEEDS-DECISION/u);
});

test("review-receipt in-process: --scope-base and --scope-manifest are mutually exclusive", async () => {
  const result = await seam(["emit", "--dry-run", "--pr", "7", "--head", SHA("a"), "--scope", "s", "--axes", "a", "--coverage", "c", "--scope-base", "main", "--scope-manifest", SCOPE]);
  assert.match(result.stderr, /--scope-base and --scope-manifest are mutually exclusive/u);
});

test("review-receipt in-process: emit validates every option before it touches the forge", async () => {
  const result = await seam(["emit", "--pr", "7", "--head", "abc"]);
  assert.match(result.stderr, /--head must be a 40-hex commit SHA/u);
  assert.match(result.stderr, /--scope is required/u);
  assert.match(result.stderr, /--axes is required/u);
  assert.match(result.stderr, /--coverage is required/u);
});

test("review-receipt in-process: emit with --comments-json is not a verify-only flag and still needs a head", async () => {
  const result = await seam(["emit", "--comments-json", "x", "--pr", "7"]);
  assert.match(result.stderr, /--head must be a 40-hex commit SHA/u);
});
