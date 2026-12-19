#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/runner/ceremony/review.ts,packages/agentic-workflow/src/correction-budget/index.ts obligations=contract,failure-path,boundary

/**
 * review-convergence-cap.test.ts — slice #824 of unit 974: the delta-review
 * convergence cap gains its refusing carrier.
 *
 * The pins, in acceptance-criteria order:
 * - AC-S1a (the refusal): a review dispatch past the convergence cap (default
 *   **2** review attempts, owner Q2) is refused by the runner — exit 2, a typed
 *   envelope naming the count, the cap and the options — never by skill prose.
 *   The operator exit stays the owner's decision: the op refuses and stops, it
 *   never fixes forward.
 * - AC-S1b (the durable count): the attempt count is read from the source the
 *   receipts already guarantee — the unit doc's committed `## Log` `R<n>`
 *   entries — surviving across processes and Relay legs, with no new ledger
 *   family. A count below the cap, or equal to it (the next attempt would be
 *   `cap + 1`), passes; the attempt PAST the cap is refused.
 * - AC-S1c (the replay fixtures): the two historical over-cap patterns — unit
 *   746's post-correction delta reviews (attempts 2 and 3) and unit 799's 14
 *   review sessions — replay as rejected fixtures.
 * - AC-S1d (the composition): the cap composes with the findings-corpus budget
 *   surface (`correction-budget@1`) rather than owning a second economics; it
 *   names that owner and adds no second budget.
 * - AC-NG (the invariants): the review verdicts' vocabulary is unchanged for
 *   S1 (no schema export is added for the cap), and the closed ceremony
 *   registry answers the new op without a new top-level command.
 *
 * The op is `ceremony review cap <unit>` — a `cap` op on the existing `review`
 * object (owner decision D1: the existing ceremony family, never a second
 * top-level command). Its receipt is `review-convergence-cap@1`.
 *
 * Every case runs the shipped bin against a throwaway repository, because that
 * is how a target project runs it.
 */

import { test } from "node:test";
import type { TestContext } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const BIN = fileURLToPath(new URL("../bin/agentic-workflow.ts", import.meta.url));
const FIXTURE_DIR = fileURLToPath(new URL("./fixtures/review-convergence-cap/", import.meta.url));

const CAP_CONTRACT = "review-convergence-cap@1";
const DEFAULT_CAP = 2;

interface CeremonyRun {
  code: number;
  stdout: string;
  json: Record<string, any>;
  stderr: string;
}

/** Run one ceremony operation in `root`; returns { code, json, stdout, stderr }. */
function ceremony(root: string, ...args: string[]): CeremonyRun {
  try {
    const stdout = execFileSync(process.execPath, [BIN, "ceremony", ...args], { cwd: root, encoding: "utf8" });
    return { code: 0, stdout, json: JSON.parse(stdout), stderr: "" };
  } catch (error) {
    const failure = error as { status?: number; stdout?: string; stderr?: string };
    return { code: failure.status ?? 1, stdout: failure.stdout ?? "", json: safe(failure.stdout ?? ""), stderr: failure.stderr ?? "" };
  }
}

const safe = (text: string): Record<string, any> => { try { return JSON.parse(text); } catch { return {}; } };

/** A throwaway project carrying one feature unit whose `## Log` holds the given review lines. */
function makeRepo(t: TestContext, { logLines = [], slug = "974-toy" }: { logLines?: string[]; slug?: string } = {}): string {
  const root = mkdtempSync(join(tmpdir(), "review-cap-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "docs/features", slug), { recursive: true });
  writeFileSync(join(root, "docs/features", slug, "SPEC.md"), [
    `# feature/${slug}`,
    "",
    "## Risk tier",
    "",
    "```json",
    '{"contract":"risk-tier-verdict@1","tier":"standard","reason_kind":"empty-change"}',
    "```",
    "",
    "## Log",
    "",
    ...logLines,
    "",
    "## References",
    "",
    "none",
  ].join("\n"));
  return root;
}

/** A review entry in the unit doc's own `R<n>` grammar. */
function reviewEntry(n: number, head: string = "a".repeat(12)): string {
  return `- **R${n}** — HEAD ${head}, cycle ${n}, state open`;
}

/** A feature unit fixture file (a historical over-cap unit doc) copied into a fresh repo. */
function fixtureRepo(t: TestContext, name: string): string {
  const root = mkdtempSync(join(tmpdir(), "review-cap-fixture-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const slug = "974-fixture";
  mkdirSync(join(root, "docs/features", slug), { recursive: true });
  writeFileSync(join(root, "docs/features", slug, "SPEC.md"), readFileSync(join(FIXTURE_DIR, name), "utf8"));
  return root;
}

/** AC-S1a: the refusal is a typed envelope on exit 2 that names the count, the cap and the options. */
function assertRefusal(receipt: Record<string, any>): void {
  assert.equal(receipt.error, undefined, "a refusal is a block, never a usage error");
  assert.equal(receipt.blocked, true, "the refusal is a ceremonial block (exit 2)");
  assert.equal(receipt.contract, CAP_CONTRACT, "the refusal carries the cap contract id");
  assert.equal(receipt.verdict, "cap_exceeded", "the refusal names the cap_exceeded verdict");
  assert.ok(Number.isInteger(receipt.count), "the refusal names the attempt count");
  assert.ok(Number.isInteger(receipt.cap), "the refusal names the cap");
  assert.ok(receipt.count > receipt.cap, "the refusal fires only past the cap");
  assert.ok(Array.isArray(receipt.options) && receipt.options.length > 0, "the refusal names the owner's options");
  assert.ok(receipt.options.every((option) => typeof option === "string" && option.length > 0), "each option is a name");
}

// ===========================================================================
// AC-S1b — the durable count, read from the unit doc's committed `## Log`
// ===========================================================================

test("count below the cap passes with the count the unit doc carries (AC-S1b)", (t) => {
  const root = makeRepo(t, { logLines: [reviewEntry(1)] });
  const r = ceremony(root, "review", "cap", "974-toy");
  assert.equal(r.code, 0, `exit 0 expected, got ${r.code}: ${r.stdout}`);
  assert.equal(r.json.contract, CAP_CONTRACT);
  assert.equal(r.json.verdict, "within_cap");
  assert.equal(r.json.count, 1);
  assert.equal(r.json.cap, DEFAULT_CAP);
});

test("count equal to the cap still passes — the refusal fires on the attempt PAST the cap (AC-S1a/S1b)", (t) => {
  const root = makeRepo(t, { logLines: [reviewEntry(1), reviewEntry(2)] });
  const r = ceremony(root, "review", "cap", "974-toy");
  assert.equal(r.code, 0, `exit 0 expected, got ${r.code}: ${r.stdout}`);
  assert.equal(r.json.verdict, "within_cap");
  assert.equal(r.json.count, DEFAULT_CAP);
  assert.equal(r.json.cap, DEFAULT_CAP);
});

test("the count is read from the committed unit doc — a fresh process reads it back (AC-S1b)", (t) => {
  const root = makeRepo(t, { logLines: [reviewEntry(1), reviewEntry(2)] });
  // The doc is the carrier: reading twice in two processes answers the same count.
  const first = ceremony(root, "review", "cap", "974-toy");
  const second = ceremony(root, "review", "cap", "974-toy");
  assert.deepEqual(first.json, second.json, "the op is byte-stable across processes, read from the doc");
  assert.equal(second.json.count, 2);
});

test("the op writes nothing — no new ledger family (AC-S1b)", (t) => {
  const root = makeRepo(t, { logLines: [reviewEntry(1)] });
  const before = readFileSync(join(root, "docs/features/974-toy/SPEC.md"), "utf8");
  const r = ceremony(root, "review", "cap", "974-toy");
  assert.equal(r.code, 0);
  const after = readFileSync(join(root, "docs/features/974-toy/SPEC.md"), "utf8");
  assert.equal(after, before, "the cap op is read-only over the unit doc");
});

test("a unit with no review entries counts zero and passes (AC-S1b)", (t) => {
  const root = makeRepo(t, { logLines: [] });
  const r = ceremony(root, "review", "cap", "974-toy");
  assert.equal(r.code, 0, r.stdout);
  assert.equal(r.json.count, 0);
  assert.equal(r.json.verdict, "within_cap");
});

// ===========================================================================
// AC-S1a — the refusal past the cap
// ===========================================================================

test("a dispatch past the cap is refused: exit 2, typed envelope, operator-exit vocabulary (AC-S1a)", (t) => {
  const root = makeRepo(t, { logLines: [reviewEntry(1), reviewEntry(2), reviewEntry(3)] });
  const r = ceremony(root, "review", "cap", "974-toy");
  assert.equal(r.code, 2, `exit 2 expected, got ${r.code}: ${r.stdout}`);
  assertRefusal(r.json);
  assert.equal(r.json.count, 3);
  assert.equal(r.json.cap, DEFAULT_CAP);
  assert.match(r.json.stop, /owner/u, "the refusal names the owner as the one who decides the exit");
});

test("a custom cap is honoured through --cap (AC-S1a)", (t) => {
  const root = makeRepo(t, { logLines: [reviewEntry(1), reviewEntry(2)] });
  const r = ceremony(root, "review", "cap", "974-toy", "--cap", "1");
  assert.equal(r.code, 2, `exit 2 expected, got ${r.code}: ${r.stdout}`);
  assertRefusal(r.json);
  assert.equal(r.json.cap, 1);
});

test("a non-numeric --cap is a usage error, never a silent pass (AC-S1a)", (t) => {
  const root = makeRepo(t, { logLines: [reviewEntry(1)] });
  const r = ceremony(root, "review", "cap", "974-toy", "--cap", "two");
  assert.equal(r.code, 1);
  assert.equal(r.json.error, "bad-cap");
});

// ===========================================================================
// AC-S1c — the two historical over-cap patterns replay as rejected fixtures
// ===========================================================================

test("fixture 746 replay: post-correction delta reviews attempts 2–3 past the cap are refused (AC-S1c)", (t) => {
  const root = fixtureRepo(t, "746-delta-attempts.md");
  const r = ceremony(root, "review", "cap", "974-fixture");
  assert.equal(r.code, 2, `exit 2 expected, got ${r.code}: ${r.stdout}`);
  assertRefusal(r.json);
  assert.ok(r.json.count > DEFAULT_CAP, "the 746 history carries more attempts than the cap allows");
});

test("fixture 799 replay: the 14-session history is refused (AC-S1c)", (t) => {
  const root = fixtureRepo(t, "799-fourteen-sessions.md");
  const r = ceremony(root, "review", "cap", "974-fixture");
  assert.equal(r.code, 2, `exit 2 expected, got ${r.code}: ${r.stdout}`);
  assertRefusal(r.json);
  assert.equal(r.json.count, 14);
});

// ===========================================================================
// AC-S1d — the composition with correction-budget@1
// ===========================================================================

test("the cap composes with correction-budget@1 — one owner for the loop's economics (AC-S1d)", (t) => {
  const root = makeRepo(t, { logLines: [reviewEntry(1), reviewEntry(2), reviewEntry(3)] });
  const r = ceremony(root, "review", "cap", "974-toy");
  assert.equal(r.code, 2);
  assert.equal(r.json.composes_with, "correction-budget@1", "the refusal names the budget surface it composes with");
  // The correction-budget module is the one owner of the findings-corpus math:
  // the cap module imports it rather than keeping a second copy of its numbers.
  const source = readFileSync(new URL("../src/runner/ceremony/review.ts", import.meta.url), "utf8");
  assert.match(source, /correction-budget/u, "the cap imports the budget surface, never a second copy");
});

// ===========================================================================
// AC-NG — the invariants S1 must not break
// ===========================================================================

test("the cap adds no review verdicts vocabulary — no schema export is added for it (AC-NG)", async () => {
  const schema = await import("@gtrabanco/agentic-workflow-schema");
  // The cap's own words — `convergence` and a review `CAP` — never a bare `cap`,
  // which also matches the sanctioned slice-10 `MODEL_CAPABILITY*` vocabulary
  // the ceremony-profile matrix publishes (812 S10, README table row).
  const names = Object.keys(schema).filter((name) => /CONVERGENCE|REVIEW.*CAP/u.test(name));
  assert.deepEqual(names, [], "S1 adds no schema-published cap vocabulary");
});

test("the cap answers through the closed ceremony registry, not a second top-level command (AC-NG)", (t) => {
  const root = makeRepo(t, { logLines: [] });
  const r = ceremony(root, "review", "cap", "974-toy");
  assert.equal(r.code, 0);
  assert.equal(r.json.contract, CAP_CONTRACT);
});

test("an unknown unit is a usage error (AC-NG)", (t) => {
  const root = makeRepo(t, { logLines: [] });
  const r = ceremony(root, "review", "cap", "no-such-unit");
  assert.equal(r.code, 1);
  assert.equal(r.json.error, "unknown-slug");
});
