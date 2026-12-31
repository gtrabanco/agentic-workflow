#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/review-receipt/index.ts obligations=contract,failure-path

/**
 * review-receipt.test.ts — the `review-change:pass` receipt contract, tested
 * against the **real** module.
 *
 * This suite used to live beside a local reimplementation of the marker grammar
 * (`tests/audit-pr-receipt.test.mjs` carried `parseReview`, `newestReceipt`
 * and `receiptStatus` as closures of the test file). Nothing in the workflow
 * imported any of it, so the contract was proven only against a copy of itself
 * while `review-change` posted the receipt in prose (issue #182). The assertions
 * are preserved here verbatim in intent and strengthened: they now bind the
 * runtime the skills actually call.
 */

import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { fileURLToPath } from "node:url";

import type { ReceiptJudge, RenderReceiptBodyInput, ReviewReceipt, VerdictReceipt } from "../src/review-receipt/index.ts";
import {
  REVIEW_CONTRACT,
  REVIEW_MARKER_RE,
  REVIEW_VERDICTS,
  applicableAxesOf,
  latestVerdictReceipt,
  parseVerdictReceipt,
  renderVerdictBody,
  judgeReceipt,
  latestReceipt,
  parseReviewReceipt,
  receiptStatus,
  renderReceiptBody,
  sanitizeValue,
  validateEmitOptions,
} from "../src/review-receipt/index.ts";

/** The crate's entry and the subcommand this suite judges (issue #858): the
 *  `scripts/` forwarder the suite used to spawn is retired. */
const CRATE_CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "bin", "agentic-workflow.ts");
const CRATE_COMMAND = "review-receipt";

const script = CRATE_CLI;
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const SHA_A = "a".repeat(40);
const SHA_B = "b".repeat(40);

/** The exact fields `renderReceiptBody` requires, minus the head SHA. */
const fields = (over: Partial<Omit<RenderReceiptBodyInput, "sha">> = {}): Omit<RenderReceiptBodyInput, "sha"> => ({
  scope: "code, security, verify, perf",
  axes: "run: code, security, verify, perf · skipped: design, a11y, seo (no UI)",
  coverage: "AC1–AC9 mapped to the suite output; no unverified criterion",
  invariants: "n/a",
  proposals: 0,
  manual: "none",
  ...over,
});

const comment = (body: string): { body: string } => ({ body });
const receiptComment = (sha: string): { body: string } => comment(renderReceiptBody({ sha, ...fields() }));

// ---------------------------------------------------------------------------
// Marker grammar
// ---------------------------------------------------------------------------

test("marker grammar: exactly the published marker, 40-hex sha, contract v1", () => {
  const body = renderReceiptBody({ sha: SHA_A, ...fields() });
  const match = REVIEW_MARKER_RE.exec(body);
  assert.ok(match, "the rendered body carries the marker");
  assert.equal(match[1], SHA_A);
  assert.equal(match[2], REVIEW_CONTRACT);
  // The marker is the first line — a receipt whose marker floats is not
  // machine-readable by a reader that stops at the first blank line.
  assert.equal(body.split("\n")[0], `<!-- review-change:pass sha=${SHA_A} contract=v1 -->`);
});

test("parse: only a well-formed marker parses; everything else is null", () => {
  assert.deepEqual(parseReviewReceipt(renderReceiptBody({ sha: SHA_A, ...fields() })), {
    sha: SHA_A,
    contract: REVIEW_CONTRACT,
    scope: undefined, // fix/286: the scope attribute is optional; a legacy receipt parses with none
  });
  assert.equal(parseReviewReceipt("no marker here"), null);
  assert.equal(parseReviewReceipt(""), null);
  assert.equal(parseReviewReceipt(null), null);
  assert.equal(parseReviewReceipt(undefined), null);
  // A short sha is not a sha.
  assert.equal(parseReviewReceipt("<!-- review-change:pass sha=abc contract=v1 -->"), null);
  // A fail marker is not a pass marker.
  assert.equal(parseReviewReceipt(`<!-- review-change:fail sha=${SHA_A} contract=v1 -->`), null);
  // A different contract never satisfies a v1 consumer.
  assert.equal(parseReviewReceipt(`<!-- review-change:pass sha=${SHA_A} contract=v2 -->`)!.contract, "v2");
});

test("newest receipt wins, in comment order — later comments supersede earlier ones", () => {
  const older = receiptComment(SHA_A);
  const newer = receiptComment(SHA_B);
  assert.equal(latestReceipt([older, newer], REVIEW_CONTRACT)!.sha, SHA_B);
  assert.equal(latestReceipt([newer, older], REVIEW_CONTRACT)!.sha, SHA_A);
  // Non-receipt chatter between and around receipts is ignored.
  assert.equal(
    latestReceipt([comment("looks good to me"), older, comment("thx"), newer, comment("merging")], REVIEW_CONTRACT)!.sha,
    SHA_B,
  );
  assert.equal(latestReceipt([], REVIEW_CONTRACT), null);
  assert.equal(latestReceipt(null, REVIEW_CONTRACT), null);
});

test("newest receipt respects the contract filter", () => {
  const v2 = comment(`<!-- review-change:pass sha=${SHA_A} contract=v2 -->`);
  const v1 = comment(`<!-- review-change:pass sha=${SHA_B} contract=v1 -->`);
  assert.equal(latestReceipt([v1, v2], REVIEW_CONTRACT)!.sha, SHA_B, "a newer v2 does not satisfy a v1 reader");
  assert.equal(latestReceipt([v2], REVIEW_CONTRACT), null);
});

// ---------------------------------------------------------------------------
// Currency
// ---------------------------------------------------------------------------

test("receiptStatus: absent / stale / current, one shape", () => {
  assert.deepEqual(receiptStatus([], SHA_A, REVIEW_CONTRACT).status, "absent");
  assert.deepEqual(receiptStatus([receiptComment(SHA_B)], SHA_A, REVIEW_CONTRACT).status, "stale");
  assert.deepEqual(receiptStatus([receiptComment(SHA_A)], SHA_A, REVIEW_CONTRACT).status, "current");
  // Stale wins over an older current one: any later commit voids the receipt.
  assert.deepEqual(receiptStatus([receiptComment(SHA_A), receiptComment(SHA_B)], SHA_A, REVIEW_CONTRACT).status, "stale");
});

test("receiptStatus reasons are self-describing (the audit trace quotes them)", () => {
  assert.match(receiptStatus([], SHA_A, REVIEW_CONTRACT).reason, /no REVIEW-PASS marker/i);
  assert.match(receiptStatus([receiptComment(SHA_B)], SHA_A, REVIEW_CONTRACT).reason, new RegExp(SHA_B));
  assert.match(receiptStatus([receiptComment(SHA_A)], SHA_A, REVIEW_CONTRACT).reason, new RegExp(SHA_A));
});

// ---------------------------------------------------------------------------
// Idempotency
// ---------------------------------------------------------------------------

test("shouldPost is idempotent: same SHA skips, absent or older posts", async () => {
  const { shouldPost } = await import("../src/review-receipt/index.ts");
  assert.equal(shouldPost([], SHA_A, REVIEW_CONTRACT).action, "post");
  assert.equal(shouldPost([receiptComment(SHA_A)], SHA_A, REVIEW_CONTRACT).action, "skip");
  assert.equal(shouldPost([receiptComment(SHA_B)], SHA_A, REVIEW_CONTRACT).action, "post");
  // A current receipt for a DIFFERENT contract must not suppress the v1 post.
  const v2 = comment(`<!-- review-change:pass sha=${SHA_A} contract=v2 -->`);
  assert.equal(shouldPost([v2], SHA_A, REVIEW_CONTRACT).action, "post");
});

// ---------------------------------------------------------------------------
// Body integrity and injection
// ---------------------------------------------------------------------------

test("the rendered body carries every required evidence line, in order", () => {
  const body = renderReceiptBody({ sha: SHA_A, ...fields({ invariants: "pass", proposals: 3, manual: "run the suite" }) });
  const lines = body.split("\n");
  assert.equal(lines[1], "## review-change: REVIEW-PASS");
  assert.equal(lines[2], "");
  assert.equal(lines[3], `- Reviewed head: \`${SHA_A}\``);
  assert.match(body, /^- Scope and applicable axes: code, security, verify, perf$/m);
  assert.match(body, /^- Acceptance coverage: AC1–AC9 mapped/m);
  assert.match(body, /^- Architectural invariants: pass$/m);
  assert.match(body, /^- Current-unit findings open: 0$/m);
  assert.match(body, /^- Future-capability proposals: 3$/m);
  assert.match(body, /^- Manual verification: run the suite$/m);
  assert.equal(lines.filter((l) => l.startsWith("- ")).length, 7);
});

test("body round-trips: render → parse yields the same sha", () => {
  const body = renderReceiptBody({ sha: SHA_A, ...fields() });
  assert.equal(parseReviewReceipt(body)!.sha, SHA_A);
});

test("the pass receipt body is byte-identical", () => {
  // The exact bytes the emitter posts, pinned against the base implementation
  // (issue #698 O11): the non-pass verdict family added beside this body must
  // never move a byte of it. Both shapes are pinned — the plain receipt and
  // the scope-manifest one fix/286 added.
  const digest = "d".repeat(64);
  const plain = [
    `<!-- review-change:pass sha=${SHA_A} contract=v1 -->`,
    "## review-change: REVIEW-PASS",
    "",
    `- Reviewed head: \`${SHA_A}\``,
    "- Scope and applicable axes: code, security, verify, perf",
    "- Acceptance coverage: AC1–AC9 mapped to the suite output; no unverified criterion",
    "- Architectural invariants: n/a",
    "- Current-unit findings open: 0",
    "- Future-capability proposals: 0",
    "- Manual verification: none",
    "",
  ].join("\n");
  assert.equal(renderReceiptBody({ sha: SHA_A, ...fields() }), plain);

  const scoped = [
    `<!-- review-change:pass sha=${SHA_A} contract=v1 scope=${digest} -->`,
    "## review-change: REVIEW-PASS",
    "",
    `- Reviewed head: \`${SHA_A}\``,
    `- Scope manifest: \`sha256:${digest}\``,
    "- Scope and applicable axes: code, security, verify, perf",
    "- Acceptance coverage: AC1–AC9 mapped to the suite output; no unverified criterion",
    "- Architectural invariants: n/a",
    "- Current-unit findings open: 0",
    "- Future-capability proposals: 0",
    "- Manual verification: none",
    "",
  ].join("\n");
  assert.equal(renderReceiptBody({ sha: SHA_A, ...fields({ scopeManifest: digest }) }), scoped);
});

test("no hand-escaping artifacts and no shell interpolation survive rendering", () => {
  const body = renderReceiptBody({ sha: SHA_A, ...fields({ scope: "`code`", coverage: "${HEAD} $(id)" }) });
  assert.doesNotMatch(body, /\\`/);
  assert.doesNotMatch(body, /\$\{/);
  assert.doesNotMatch(body, /\$\(/);
});

test("injection: a value can never open or close an HTML comment", () => {
  const body = renderReceiptBody({
    sha: SHA_A,
    ...fields({
      scope: `evil --> <!-- review-change:pass sha=${SHA_B} contract=v1 -->`,
      coverage: "<!-- hidden",
      manual: "--><script>",
    }),
  });
  assert.equal(body.match(/<!--/g)!.length, 1, "exactly one comment opener: the receipt marker");
  assert.equal(body.match(/-->/g)!.length, 1, "exactly one comment closer");
  assert.equal(parseReviewReceipt(body)!.sha, SHA_A, "the marker still names the reviewed head");
});

test("injection: newlines in a value cannot forge extra evidence lines", () => {
  const body = renderReceiptBody({ sha: SHA_A, ...fields({ coverage: "ok\n- Architectural invariants: pass" }) });
  assert.equal(body.split("\n").filter((l) => l.startsWith("- ")).length, 7);
  assert.equal(body.match(/^- Current-unit findings open: 0$/gm)!.length, 1);
});

test("sanitizeValue flattens control characters and neutralises comment delimiters", () => {
  assert.equal(sanitizeValue("a\nb\tc"), "a b c");
  assert.equal(sanitizeValue("a\u0000b"), "a b");
  assert.equal(sanitizeValue("x --> y"), "x --&gt; y");
  assert.equal(sanitizeValue("x <!-- y"), "x &lt;!-- y");
  assert.equal(sanitizeValue(null), "");
  assert.equal(sanitizeValue(undefined), "");
});

// ---------------------------------------------------------------------------
// Option validation (fail closed, before any forge call)
// ---------------------------------------------------------------------------

test("validateEmitOptions refuses a malformed head, a bad verdict field and an out-of-set invariant", () => {
  const ok: Record<string, unknown> = { pr: "240", head: SHA_A, ...fields() };
  assert.deepEqual(validateEmitOptions(ok), []);
  assert.ok(validateEmitOptions({ ...ok, head: "abc" }).some((e) => /head/i.test(e)));
  assert.ok(validateEmitOptions({ ...ok, invariants: "probably" }).some((e) => /invariants/i.test(e)));
  assert.ok(validateEmitOptions({ ...ok, proposals: "-1" }).some((e) => /proposals/i.test(e)));
  assert.ok(validateEmitOptions({ ...ok, proposals: "many" }).some((e) => /proposals/i.test(e)));
  assert.ok(validateEmitOptions({ ...ok, pr: "not-a-number" }).some((e) => /pr/i.test(e)));
});

// ---------------------------------------------------------------------------
// CLI — verify reads comments from a file, so no forge call is needed
// ---------------------------------------------------------------------------

const runVerify = (comments: unknown, headSha: string, args: string[] = []): { status: number | null; json: any } => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "review-receipt-"));
  const file = path.join(dir, "comments.json");
  fs.writeFileSync(file, JSON.stringify({ comments }));
  const result = spawnSync(process.execPath, [script, CRATE_COMMAND, "verify", "--comments-json", file, "--head", headSha, ...args], {
    encoding: "utf8",
  });
  return { ...result, json: result.stdout.trim() ? JSON.parse(result.stdout) : null };
};

test("CLI verify: current exits 0 and reports the bound sha", () => {
  const { status, json } = runVerify([receiptComment(SHA_A)], SHA_A);
  assert.equal(status, 0);
  assert.equal(json.current, true);
  assert.equal(json.status, "current");
  assert.equal(json.receipt.sha, SHA_A);
});

test("CLI verify: absent exits 3 with the missing-receipt code", () => {
  const { status, json } = runVerify([], SHA_A);
  assert.equal(status, 3);
  assert.equal(json.current, false);
  assert.equal(json.status, "absent");
  assert.equal(json.code, "missing-review-receipt");
});

test("CLI verify: stale exits 4 with the stale-receipt code and the stale sha", () => {
  const { status, json } = runVerify([receiptComment(SHA_B)], SHA_A);
  assert.equal(status, 4);
  assert.equal(json.current, false);
  assert.equal(json.status, "stale");
  assert.equal(json.code, "stale-review-receipt");
  assert.equal(json.receipt.sha, SHA_B);
  assert.equal(json.head, SHA_A);
});

test("CLI verify: a malformed --head is a usage error (exit 1), never a pass", () => {
  const { status, json } = runVerify([receiptComment(SHA_A)], "nope");
  assert.equal(status, 1);
  assert.equal(json, null, "usage errors print to stderr, not stdout");
});

test("CLI render: prints the exact body and performs no forge call", () => {
  const result = spawnSync(
    process.execPath,
    [script, CRATE_COMMAND, "render", "--head", SHA_A, "--scope", "code", "--axes", "code", "--coverage", "AC1", "--manual", "none"],
    { encoding: "utf8", env: { ...process.env, PATH: "/nonexistent" } },
  );
  assert.equal(result.status, 0, result.stderr);
  assert.equal(parseReviewReceipt(result.stdout)!.sha, SHA_A);
});

test("CLI: an unknown command is a usage error (exit 1)", () => {
  const result = spawnSync(process.execPath, [script, CRATE_COMMAND, "frobnicate"], { encoding: "utf8" });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /usage/i);
});

test("CLI flags: an unknown or misspelled flag is refused, never silently defaulted (F5)", () => {
  const result = spawnSync(
    process.execPath,
    [script, CRATE_COMMAND, "render", "--head", SHA_A, "--scope", "code", "--axes", "code", "--coverage", "AC1", "--invariant", "pass"],
    { encoding: "utf8" },
  );
  assert.equal(result.status, 1, "a misspelled --invariants must not render an n/a receipt");
  assert.match(result.stderr, /unknown flag: --invariant/);
  assert.equal(result.stdout.trim(), "", "no receipt body is printed on a usage error");
});

test("CLI flags: --flag=value and the documented -R alias are accepted (F5)", () => {
  const inline = spawnSync(
    process.execPath,
    [script, CRATE_COMMAND, "render", `--head=${SHA_A}`, "--scope=code", "--axes=code", "--coverage=AC1", "--manual=none"],
    { encoding: "utf8" },
  );
  assert.equal(inline.status, 0, inline.stderr);
  assert.equal(parseReviewReceipt(inline.stdout)!.sha, SHA_A);

  // -R resolves to --repo; an unknown flag after it still fails closed.
  const unknownWithAlias = spawnSync(process.execPath, [script, CRATE_COMMAND, "verify", "--comments-json", "-", "-R", "owner/name", "--nope"], { encoding: "utf8", input: "[]" });
  assert.equal(unknownWithAlias.status, 1);
  assert.match(unknownWithAlias.stderr, /unknown flag: --nope/);
});

// ---------------------------------------------------------------------------
// CLI — emit refuses a moved head, through a fake `gh` on PATH
// ---------------------------------------------------------------------------

/** A fake `gh` that reports the PR head it is told to, and logs its invocations. */
const fakeGh = (dir: string, headReported: string): { bin: string; log: string } => {
  const bin = path.join(dir, "bin");
  fs.mkdirSync(bin);
  const log = path.join(dir, "gh.log");
  const fake = path.join(bin, "gh");
  fs.writeFileSync(
    fake,
    `#!/usr/bin/env node
const fs = require("node:fs");
fs.appendFileSync(${JSON.stringify(log)}, process.argv.slice(2).join(" ") + "\\n");
process.stdout.write(JSON.stringify({ headRefOid: ${JSON.stringify(headReported)}, number: 240, comments: [] }));\n`,
  );
  fs.chmodSync(fake, 0o755);
  return { bin, log };
};

test("CLI emit: a PR head that differs from the reviewed head is refused, naming both heads", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "review-receipt-emit-"));
  const { bin, log } = fakeGh(dir, SHA_B);
  const result = spawnSync(
    process.execPath,
    [script, CRATE_COMMAND, "emit", "--pr", "240", "--head", SHA_A, "--scope", "code", "--axes", "code", "--coverage", "AC1", "--manual", "none"],
    { encoding: "utf8", env: { ...process.env, PATH: `${bin}:${process.env.PATH}` } },
  );
  assert.notEqual(result.status, 0, "a moved PR head must never emit a receipt");
  assert.equal(result.stdout.trim(), "", "no success report is printed");
  assert.match(result.stderr, new RegExp(SHA_B), "the refusal names the PR head");
  assert.match(result.stderr, new RegExp(SHA_A), "the refusal names the reviewed head");
  assert.match(result.stderr, /candidate changed during review/i);
  const calls = fs.readFileSync(log, "utf8");
  assert.doesNotMatch(calls, /pr comment/, "the refusal happens before any comment is posted");
});

test("CLI emit: a head equal to the reviewed head posts once and confirms it landed", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "review-receipt-emit-"));
  const bin = path.join(dir, "bin");
  fs.mkdirSync(bin);
  const log = path.join(dir, "gh.log");
  const fake = path.join(bin, "gh");
  // The fake models the forge's own re-read: it echoes back the posted body as
  // a comment, so `emit`'s after-read sees a current marker at the reviewed head.
  fs.writeFileSync(
    fake,
    `#!/usr/bin/env node
const fs = require("node:fs");
const args = process.argv.slice(2);
fs.appendFileSync(${JSON.stringify(log)}, args.join(" ") + "\\n");
if (args[0] === "pr" && args[1] === "comment") {
  const body = fs.readFileSync(0, "utf8");
  fs.writeFileSync(${JSON.stringify(path.join(dir, "posted.md"))}, body);
  process.exit(0);
}
const posted = fs.existsSync(${JSON.stringify(path.join(dir, "posted.md"))}) ? fs.readFileSync(${JSON.stringify(path.join(dir, "posted.md"))}, "utf8") : "";
process.stdout.write(JSON.stringify({ headRefOid: ${JSON.stringify(SHA_A)}, number: 240, comments: posted ? [{ body: posted }] : [] }));\n`,
  );
  fs.chmodSync(fake, 0o755);
  const result = spawnSync(
    process.execPath,
    [script, CRATE_COMMAND, "emit", "--pr", "240", "--head", SHA_A, "--scope", "code", "--axes", "code", "--coverage", "AC1", "--manual", "none"],
    { encoding: "utf8", env: { ...process.env, PATH: `${bin}:${process.env.PATH}` } },
  );
  assert.equal(result.status, 0, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.current, true);
  assert.equal(report.status, "current");
  assert.equal(report.posted, true);
  assert.equal(report.head, SHA_A);
  const calls = fs.readFileSync(log, "utf8").trim().split("\n");
  assert.equal(calls.filter((c) => c.startsWith("pr comment")).length, 1, "exactly one post");
});

// ---------------------------------------------------------------------------
// fix/286 — the affecting-path scope binding (#182 AC 3/9): the marker gains an
// optional scope=<64-hex> attribute, the body a Scope manifest line, and the
// judge accepts a head delta whose changed paths are all non-affecting. Legacy
// receipts (no scope attribute) keep head-bound semantics.
// ---------------------------------------------------------------------------

const SCOPE_A = "c".repeat(64);

test("scope marker grammar: the scope attribute is optional and 64-hex when present", () => {
  const legacy = parseReviewReceipt(receiptComment(SHA_A).body);
  assert.equal(legacy!.scope, undefined, "a legacy receipt parses with no scope attribute");
  const scoped = parseReviewReceipt("<!-- review-change:pass sha=" + SHA_A + " contract=v1 scope=" + SCOPE_A + " -->");
  assert.equal(scoped!.sha, SHA_A);
  assert.equal(scoped!.scope, SCOPE_A);
  // a malformed scope attribute must not satisfy the reader
  assert.equal(parseReviewReceipt("<!-- review-change:pass sha=" + SHA_A + " contract=v1 scope=nope -->"), null);
});

test("render with a scope manifest: the marker carries scope= and the body names the manifest", () => {
  const body = renderReceiptBody({ sha: SHA_A, ...fields(), scopeManifest: SCOPE_A });
  assert.match(body, /review-change:pass sha=[0-9a-f]{40} contract=v1 scope=[0-9a-f]{64} -->/);
  assert.match(body, /- Scope manifest: `sha256:[0-9a-f]{64}`/);
  // a malformed scope value can never reach the marker bytes (fail closed)
  assert.throws(() => renderReceiptBody({ sha: SHA_A, ...fields(), scopeManifest: "evil -->" }), /64-hex/);
  // legacy render unchanged
  const legacy = renderReceiptBody({ sha: SHA_A, ...fields() });
  assert.match(legacy, /review-change:pass sha=[0-9a-f]{40} contract=v1 -->/);
  assert.doesNotMatch(legacy, /Scope manifest/);
});

test("judgeReceipt: a non-affecting head delta stays current; an affecting delta voids; no scope stays head-bound", () => {
  const scoped: ReviewReceipt = { sha: SHA_A, contract: REVIEW_CONTRACT, scope: SCOPE_A };
  const legacy: ReviewReceipt = { sha: SHA_A, contract: REVIEW_CONTRACT, scope: undefined };
  // same head → current regardless
  assert.equal(judgeReceipt({ receipt: legacy, headSha: SHA_A, changedPaths: ["src/x.ts"] }).current, true);
  // different head, scoped receipt, delta all non-affecting → current (#182 AC3)
  assert.deepEqual(
    judgeReceipt({ receipt: scoped, headSha: SHA_B, changedPaths: ["docs/LOGS.md", ".serena/project.yml"] }),
    { current: true, reason: "non-affecting head delta", changedPaths: ["docs/LOGS.md", ".serena/project.yml"] },
  );
  // different head, scoped receipt, one affecting path → stale, named
  const voided = judgeReceipt({ receipt: scoped, headSha: SHA_B, changedPaths: ["docs/LOGS.md", "src/feature.ts"] });
  assert.equal(voided.current, false);
  assert.deepEqual(voided.changedPaths, ["src/feature.ts"]);
  // different head, legacy receipt (no scope) → head-bound, stale
  assert.equal(judgeReceipt({ receipt: legacy, headSha: SHA_B, changedPaths: ["docs/LOGS.md"] }).current, false);
  // fail-closed: an unresolvable delta is never current
  assert.equal(judgeReceipt({ receipt: scoped, headSha: SHA_B, changedPaths: null }).current, false);
});

// ---------------------------------------------------------------------------
// F14: scope re-derivation at call site — the judge's guard must not be a
// tautology.  The test builds a git checkout, derives a scope at a known
// head, then calls the verify command with a forged scope value.  If the
// caller (the CLI) re-derives at judge time, the forged scope is caught.
// ---------------------------------------------------------------------------

test("F14 — judgeReceipt rejects a forged scope when the CLI re-derives at judge time", (t: TestContext) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "review-receipt-f14-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  // Build a repo with a non-affecting surface and an affecting surface
  execFileSync("git", ["init", "-q", "-b", "main"], { cwd: root });
  fs.mkdirSync(path.join(root, "src"), { recursive: true });
  fs.writeFileSync(path.join(root, "src/unit.ts"), "export {};");
  // Make one affecting commit on main so that a delta is measurable
  execFileSync("git", ["add", "-A"], { cwd: root });
  execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", "commit", "-qm", "base"], { cwd: root });
  const head = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();

  // Step 1 — emit a receipt with the real scope (via --scope-base main)
  const emitDerive = spawnSync(process.execPath, [script, CRATE_COMMAND, "render", "--head", head, "--scope-base", "main", "--scope", "s", "--axes", "a", "--coverage", "c", "--root", root], { encoding: "utf8" });
  assert.equal(emitDerive.status, 0, "derive scope from base: " + emitDerive.stderr);
  const emitBody = emitDerive.stdout;

  // Step 2 — advance the repo with an affecting change (touched src/)
  fs.writeFileSync(path.join(root, "src/extra.ts"), "export const x = 1;");
  execFileSync("git", ["add", "-A"], { cwd: root });
  execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", "commit", "-qm", "feat: added src/extra"], { cwd: root });
  const movedHead = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();

  // Step 3 — verify with a forged scope: inject a forged scope= in the marker
  // while the body still carries the old one.  If the CLI re-derives at
  // judge time (F14 fix), the forged scope does not match the head-derived
  // manifest and the receipt is stale.
  const forgedScope = "e".repeat(64);
  const forgedBody = emitBody.replace(
    /(<\!-- review-change:pass sha=[0-9a-f]{40} contract=v1) scope=[0-9a-f]{64}/,
    `$1 scope=${forgedScope}`,
  );
  const forgedComment = comment(forgedBody);
  const verifyOut = spawnSync(process.execPath, [script, CRATE_COMMAND, "verify", "--comments-json", "-", "--head", movedHead, "--root", root], { input: JSON.stringify([forgedComment]), encoding: "utf8" });
  // The forged scope must be caught: the judge re-derives at movedHead and
  // sees that the recorded scope (forged) does not match.  Result: stale.
  assert.notEqual(verifyOut.status, 0, "a forged scope must be rejected");
  const report = JSON.parse(verifyOut.stdout);
  assert.equal(report.status, "stale", "a forged scope that differs from head-derived manifest must be stale");
});

test("CLI verify in a git checkout: a foreign commit between review and audit leaves the receipt current (AC3/AC9)", (t: TestContext) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "review-receipt-scope-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  execFileSync("git", ["init", "-q", "-b", "main"], { cwd: root });
  fs.mkdirSync(path.join(root, "src"), { recursive: true });
  fs.writeFileSync(path.join(root, "src/unit.ts"), "export {};\n");
  execFileSync("git", ["add", "-A"], { cwd: root });
  execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", "commit", "-qm", "base"], { cwd: root });
  const head = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
  // Derive the real scope from the repo so the re-derived manifest matches
  const render = spawnSync(process.execPath, [script, CRATE_COMMAND, "render", "--head", head, "--scope-base", "main", "--scope", "s", "--axes", "a", "--coverage", "c", "--root", root], { encoding: "utf8" });
  assert.equal(render.status, 0, "derive scope at head: " + render.stderr);
  const receipt = comment(render.stdout);
  fs.mkdirSync(path.join(root, "docs"), { recursive: true });
  fs.writeFileSync(path.join(root, "docs/LOGS.md"), "foreign entry\n");
  execFileSync("git", ["add", "docs/LOGS.md"], { cwd: root });
  execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", "commit", "-qm", "docs(log): foreign"], { cwd: root });
  const newHead = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
  assert.notEqual(newHead, head);

  const current = spawnSync(process.execPath, [script, CRATE_COMMAND, "verify", "--comments-json", "-", "--head", newHead, "--root", root], { input: JSON.stringify([receipt]), encoding: "utf8" });
  assert.equal(current.status, 0, "a non-affecting delta must keep the receipt current: " + current.stderr);
  assert.equal(JSON.parse(current.stdout).status, "current");

  // an affecting commit still voids
  fs.writeFileSync(path.join(root, "src/unit.ts"), "export const x = 1;\n");
  execFileSync("git", ["add", "-A"], { cwd: root });
  execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", "commit", "-qm", "feat: touch the reviewed surface"], { cwd: root });
  const movedHead = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
  const voided = spawnSync(process.execPath, [script, CRATE_COMMAND, "verify", "--comments-json", "-", "--head", movedHead, "--root", root], { input: JSON.stringify([receipt]), encoding: "utf8" });
  assert.equal(voided.status, 4);
  assert.equal(JSON.parse(voided.stdout).status, "stale");
});

test("emit/render derives the scope manifest from --scope-base (the skill never hand-assembles a digest)", (t: TestContext) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "review-receipt-scope-base-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  execFileSync("git", ["init", "-q", "-b", "main"], { cwd: root });
  fs.mkdirSync(path.join(root, "src"), { recursive: true });
  fs.writeFileSync(path.join(root, "src/unit.ts"), "export {};\n");
  execFileSync("git", ["add", "-A"], { cwd: root });
  execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", "commit", "-qm", "base"], { cwd: root });
  const head = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
  const derived = spawnSync(process.execPath, [script, CRATE_COMMAND, "render", "--head", head, "--scope-base", "main", "--scope", "s", "--axes", "a", "--coverage", "c", "--root", root], { encoding: "utf8" });
  assert.equal(derived.status, 0, derived.stderr);
  assert.match(derived.stdout, /- Scope manifest: `sha256:[0-9a-f]{64}`/);
  // the derived digest equals a sign-computed one for the same surface
  const sign = spawnSync(process.execPath, [CRATE_CLI, "scope-manifest", "sign", "--base", "main", "--head", head, "--root", root], { encoding: "utf8" });
  assert.equal(sign.status, 0, sign.stderr);
  assert.match(derived.stdout, new RegExp("scope=" + JSON.parse(sign.stdout).scope));
  // mutually exclusive flags are a usage error
  const both = spawnSync(process.execPath, [script, CRATE_COMMAND, "render", "--head", head, "--scope-base", "main", "--scope-manifest", "d".repeat(64), "--scope", "s", "--axes", "a", "--coverage", "c", "--root", root], { encoding: "utf8" });
  assert.equal(both.status, 1);
});

console.log("PASS review-receipt: marker grammar, newest-wins, current/absent/stale, idempotent post, injection-safe body, emit refuses a moved head");

test("a REVIEW-FAIL receipt names the head, the cycle and the open finding count", () => {
  const body = renderVerdictBody({ verdict: "REVIEW-FAIL", sha: SHA_A, cycle: 2, findings: 3, summary: "the delta was docs-only" });
  const parsed = parseVerdictReceipt(body)!;
  assert.equal(parsed.verdict, "REVIEW-FAIL");
  assert.equal(parsed.sha, SHA_A);
  assert.equal(parsed.cycle, 2);
  assert.equal(parsed.findings, 3);
  assert.equal(parsed.contract, REVIEW_CONTRACT);
  const decision = renderVerdictBody({ verdict: "NEEDS-DECISION", sha: SHA_B, cycle: 1, findings: 0 });
  assert.equal(parseVerdictReceipt(decision)!.verdict, "NEEDS-DECISION");
  assert.equal(latestVerdictReceipt([comment(body), comment(decision)])!.verdict, "NEEDS-DECISION");
  // The pass family is a different parser: a fail marker never satisfies receiptStatus.
  assert.equal(receiptStatus([comment(body)], SHA_A).status, "absent");
  // The CLI reports the failed verdict beside the status and never reads as current.
  const { status, json } = runVerify([comment(body)], SHA_A);
  assert.equal(status, 4);
  assert.equal(json.current, false);
  assert.equal(json.status, "failed");
  assert.equal(json.code, "failed-review-receipt");
  const verdictReceipt: VerdictReceipt = json.verdictReceipt;
  assert.equal(verdictReceipt.cycle, 2);
  assert.equal(verdictReceipt.findings, 3);
});

// ---------------------------------------------------------------------------
// S1·F — the degraded-inline topology marker (issue #1162 P4, OB3)
// ---------------------------------------------------------------------------

const TOPOLOGY_LINE = "- Topology: `degraded-inline` (axes left inline: code, security) — the consumer reads the strength it is trusting";

test("S1·F: a ≥50% degraded review run renders the topology line with the exact bytes and axes left inline", () => {
  // 3 of the 4 applicable prose --axes axes degraded = 75% > 50% → marker.
  const body = renderReceiptBody({ sha: SHA_A, ...fields({ degradedAxes: "code, security, verify" }) });
  assert.match(body, /^- Topology: `degraded-inline` \(axes left inline: code, security, verify\) — the consumer reads the strength it is trusting$/m);
  // The line sits with the receipt's evidence lines, after the reviewed head.
  assert.ok(body.indexOf("- Topology:") > body.indexOf("- Reviewed head:"));
});

test("S1·F: a clean run's receipt bytes stay byte-identical — no topo line when nothing degraded (D1)", () => {
  assert.equal(renderReceiptBody({ sha: SHA_A, ...fields() }), renderReceiptBody({ sha: SHA_A, ...fields(), degradedAxes: undefined }));
  assert.equal(renderReceiptBody({ sha: SHA_A, ...fields(), degradedAxes: "" }), renderReceiptBody({ sha: SHA_A, ...fields() }));
  assert.doesNotMatch(renderReceiptBody({ sha: SHA_A, ...fields() }), /Topology:/);
});

test("S1·F: the threshold is strictly past half — exactly half stays clean, one past half degrades", () => {
  const six = "review-code, review-security, review-verify, review-design, review-a11y, review-brand";
  // exactly 3 of 6 = 50% → clean
  assert.doesNotMatch(renderReceiptBody({ sha: SHA_A, ...fields({ axes: six, degradedAxes: "review-code, review-security, review-verify" }) }), /Topology:/);
  // 4 of 6 > 50% → degraded
  assert.match(renderReceiptBody({ sha: SHA_A, ...fields({ axes: six, degradedAxes: "review-code, review-security, review-verify, review-design" }) }), /^- Topology: `degraded-inline`/m);
});

test("S1·F: a degraded run whose axes are all inline (nothing fused) still names ≥ 50% of them", () => {
  // One axis, degraded: 1 of 1 = 100% > 50% → degraded, and the axis is named.
  const body = renderReceiptBody({ sha: SHA_A, ...fields({ axes: "code", degradedAxes: "code" }) });
  assert.match(body, /^- Topology: `degraded-inline` \(axes left inline: code\)/m);
});

test("S1·F: the marker is parseable by a consumer that reads only the marker line", () => {
  const body = renderReceiptBody({ sha: SHA_A, ...fields({ degradedAxes: "code, security, verify" }) });
  assert.match(body, /^- Topology: `degraded-inline`/m);
  assert.ok(parseReviewReceipt(body), "the marker still parses the same head");
  assert.equal(parseReviewReceipt(body)!.sha, SHA_A);
});

test("S1·F: degradedAxes is written into the emit/verify report so a consumer reads strength without re-parsing", () => {
  const { status, json } = runVerify([receiptComment(SHA_A)], SHA_A);
  assert.equal(status, 0);
  assert.equal(json.current, true);
  // A clean receipt carries no topology field; one degraded does.
  const degraded = renderReceiptBody({ sha: SHA_A, ...fields({ degradedAxes: "code, security, verify" }) });
  const degradedRun = runVerify([comment(degraded)], SHA_A);
  assert.equal(degradedRun.status, 0);
  assert.equal(degradedRun.json.current, true);
  assert.equal(degradedRun.json.topology, "degraded-inline");
});

test("S1·F: the documented prose --axes shape counts its applicable axes, so a single degraded axis stays clean (F4)", () => {
  const prose = "run: code, security, verify, perf · skipped: design, a11y, seo (no UI)";
  assert.deepEqual(applicableAxesOf(prose), ["code", "security", "verify", "perf"]);
  // 1 of 4 applicable = 25%, not past half → no topology line.
  const body = renderReceiptBody({ sha: SHA_A, ...fields({ axes: prose, degradedAxes: "code" }) });
  assert.doesNotMatch(body, /Topology:/);
  // 3 of 4 = 75% → past half → the marker is emitted.
  const degraded = renderReceiptBody({ sha: SHA_A, ...fields({ axes: prose, degradedAxes: "code, security, verify" }) });
  assert.match(degraded, /^- Topology: `degraded-inline` \(axes left inline: code, security, verify\)/m);
});

test("S1·F: the threshold reads the same applicable set for the prose --axes shape as for the bare comma list", () => {
  const prose = "run: review-code, review-security, review-verify, review-design, review-a11y, review-brand · skipped: none";
  // exactly 3 of 6 = 50% → clean (prose and bare list agree).
  assert.doesNotMatch(renderReceiptBody({ sha: SHA_A, ...fields({ axes: prose, degradedAxes: "review-code, review-security, review-verify" }) }), /Topology:/);
  // 4 of 6 → degraded.
  assert.match(renderReceiptBody({ sha: SHA_A, ...fields({ axes: prose, degradedAxes: "review-code, review-security, review-verify, review-design" }) }), /^- Topology: `degraded-inline`/m);
});

test("S1·F: a REVIEW-FAIL verdict never carries the topology line (the pass family owns the marker)", () => {
  const failBody = renderVerdictBody({ verdict: "REVIEW-FAIL", sha: SHA_A, cycle: 2, findings: 1 });
  assert.doesNotMatch(failBody, /Topology:/);
});

test("non-pass emit renders the typed marker without a forge call", () => {
  const emitted = spawnSync(process.execPath, [script, CRATE_COMMAND, "emit", "--verdict", "REVIEW-FAIL", "--head", SHA_A, "--cycle", "2", "--findings", "3", "--summary", "the delta was docs-only", "--dry-run"], { encoding: "utf8" });
  assert.equal(emitted.status, 0, emitted.stderr);
  assert.match(emitted.stdout, new RegExp(`<!-- review-change:fail sha=${SHA_A} contract=${REVIEW_CONTRACT} cycle=2 findings=3 -->`));
  assert.match(emitted.stdout, /## review-change: REVIEW-FAIL/);
  // A non-pass receipt without its required cells refuses before any body.
  const missing = spawnSync(process.execPath, [script, CRATE_COMMAND, "emit", "--verdict", "REVIEW-FAIL", "--head", SHA_A, "--dry-run"], { encoding: "utf8" });
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /--cycle/i);
});
