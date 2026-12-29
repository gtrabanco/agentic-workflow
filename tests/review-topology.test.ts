#!/usr/bin/env node
// test-obligation: protects=skills/review-change/SKILL.md,skills/review-change/references/REVIEW_PROCESS.md,skills/review-change/references/ADVERSARIAL_SETUP.md,skills/unit-lane/references/STEPS.md,AGENTS.md obligations=contract,convention,failure-path

/**
 * review-topology.test.ts — the prose half of unit 823: the review's session
 * topology is owned once and cited everywhere else.
 *
 * The pins:
 *
 *   - `skills/review-change/SKILL.md` carries the `review-topology@1` block —
 *     the one owner of what each mode means — and the per-tier **values** live
 *     only in `catalog.json` (the block restates no table; `IR11`).
 *   - the isolation rule keeps its *reason* (independence: the reviewing
 *     context did not author the diff) and its documented fresh-conversation
 *     fallback, and stops ordering one isolated run per pass unconditionally
 *     (AC-S8).
 *   - `REVIEW_PROCESS.md` reads the receipt before the finder stage instead of
 *     spawning per axis by default; `ADVERSARIAL_SETUP.md` states that the
 *     adversarial route is isolated at every tier (AC-S2/3, AC-S4).
 *   - `skills/unit-lane/references/STEPS.md` points at the owner instead of
 *     carrying a second table.
 *   - the root `AGENTS.md` `normative-surfaces@1` table registers the block, so
 *     the drift gate can read it (AC-S9).
 *   - `docs/workflow/SKILLS.md`'s `review-change` row no longer promises
 *     isolated reviews unconditionally.
 *   - the tracked catalog declares the same contract id the block names, so the
 *     two cannot drift into two vocabularies.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...parts: string[]): string => fs.readFileSync(path.join(ROOT, ...parts), "utf8");

const SKILL = read("skills", "review-change", "SKILL.md");
const PROCESS = read("skills", "review-change", "references", "REVIEW_PROCESS.md");
const ADVERSARIAL = read("skills", "review-change", "references", "ADVERSARIAL_SETUP.md");
const STEPS = read("skills", "unit-lane", "references", "STEPS.md");
const RISK_TIERS = read("skills", "execute-phase", "references", "risk-tiers.md");
const AGENTS = read("AGENTS.md");
const SKILLS_DOC = read("docs", "workflow", "SKILLS.md");
const CATALOG = JSON.parse(read("packages", "agentic-workflow", "src", "runner", "catalog.json"));

/** The one contract block, extracted from the skill that owns it. */
function block() {
  const match = /```text\nreview-topology@1\n([\s\S]*?)```/u.exec(SKILL);
  assert.ok(match, "skills/review-change/SKILL.md carries the `review-topology@1` block");
  return match[1];
}

// ===========================================================================
// The owner block
// ===========================================================================

test("SKILL.md owns the review-topology@1 block with its field grammar", () => {
  // justifies: contract — a reader learns what each mode means from one block,
  // instead of re-deriving the mapping from prose on every run.
  const body = block();
  for (const field of ["tier", "mode", "fused_session", "isolated_axes", "adversarial_mode", "reason"]) {
    assert.match(body, new RegExp(`^${field} \\| `, "mu"), `the block declares the \`${field}\` field`);
  }
  assert.match(body, /none \| fused-inline \| isolated/u, "the mode vocabulary is published in the block");
  assert.match(body, /passive \| standard \| high/u, "the tier vocabulary is the classifier's own");
});

test("the block states that the per-tier values are the catalog's, never a second table", () => {
  // justifies: contract — two copies of the per-tier mapping drift; the block
  // owns the reading rule and the machine owns the values.
  assert.match(block(), /catalog/iu, "the block names the catalog as the value owner");
  const proseAfterBlock = SKILL.slice(SKILL.indexOf("review-topology@1"));
  assert.doesNotMatch(proseAfterBlock, /^\|\s*`?standard`?\s*\|/mu, "the skill carries no second tier→mode table");
  assert.equal((SKILL.match(/fused-inline/gu) ?? []).length <= 6, true, "the token is not scattered through the skill");
});

test("the block names the one reader, through the runner contract", () => {
  // justifies: contract — a topology a model decides by feel is the defect the
  // declaration exists to remove.
  assert.match(SKILL, /bunx -y @gtrabanco\/agentic-workflow@.*? ceremony review topology/u, "the reader is named by its shipped invocation");
  assert.match(SKILL, /RUNNER\.md/u, "the launcher is cited to its owner, never spelled twice");
});

// ===========================================================================
// The isolation rule (AC-S8)
// ===========================================================================

test("the isolation rule keeps its reason and its documented fallback", () => {
  // justifies: convention — the fused default must contradict the rule's
  // default only; dropping its reason would leave a rule nobody can judge.
  const section = SKILL.slice(SKILL.indexOf("## Session topology"), SKILL.indexOf("## Progressive loading"));
  assert.ok(section.length > 0, "the isolation rule section is reachable");
  assert.match(section, /fresh conversation/u, "the documented fallback survives verbatim");
  assert.match(section, /independen/iu, "the reason (independence) survives");
  assert.match(section, /author of the diff|did not author/iu, "the reason is stated, not just named");
});

test("the isolation rule defers to the receipt instead of ordering one run per pass unconditionally", () => {
  // justifies: convention — the superseded sentence ("each applicable pass runs
  // isolated") is what the fusion replaces; leaving it would contradict the block.
  const section = SKILL.slice(SKILL.indexOf("## Session topology"), SKILL.indexOf("## Progressive loading"));
  assert.doesNotMatch(section, /Each applicable pass[^.]*runs\s+\*\*isolated/iu, "the unconditional per-pass order is gone");
  assert.match(section, /mode: fused-inline|`fused-inline`/u, "the fused branch is stated");
  assert.match(section, /mode: isolated|`isolated`/u, "the isolated branch is stated");
});

test("the fused mode moves the finder stage and nothing else (AC-S6)", () => {
  // justifies: boundary — the classifier and the debt transform are not axis
  // finders; a fusion that swallows them would change the review, not its cost.
  const section = SKILL.slice(SKILL.indexOf("## Session topology"), SKILL.indexOf("## Progressive loading"));
  assert.match(section, /finder/iu, "the stage the fusion acts on is named");
  assert.match(section, /classif/iu, "the classifier is named as untouched");
});

// ===========================================================================
// The routes and their references
// ===========================================================================

test("REVIEW_PROCESS.md reads the topology before the finder stage", () => {
  // justifies: contract — the process is what a run follows; a topology the
  // process never reads is a declaration nobody consumes.
  const step1 = PROCESS.slice(PROCESS.indexOf("1. **Route selection."), PROCESS.indexOf("2. **Frozen acceptance"));
  assert.match(step1, /topology/iu, "route selection reads the topology");
  const step4 = PROCESS.slice(PROCESS.indexOf("4. **Applicable pack passes"), PROCESS.indexOf("5. **Optional extras"));
  assert.match(step4, /review-topology@1/u, "the finder step cites the owner block by id");
  assert.match(step4, /fused/iu, "the finder step states the fused branch");
});

test("ADVERSARIAL_SETUP.md states that the adversarial route is isolated at every tier", () => {
  // justifies: boundary — the one route the tier never moves must say so where
  // its contract is authored, not only in the receipt a caller may not read.
  assert.match(ADVERSARIAL, /review-topology@1/u, "the adversarial contract cites the owner block");
  const paragraph = ADVERSARIAL.slice(ADVERSARIAL.indexOf("review-topology@1") - 600, ADVERSARIAL.indexOf("review-topology@1") + 400);
  assert.match(paragraph, /isolated at every tier|isolated at any tier/iu, "the invariant is stated in words");
});

test("STEPS.md points at the owner instead of carrying a second table", () => {
  // justifies: convention — one owner per rule (IR11): a second tier table in
  // the lane reference is the restatement the guide forbids.
  assert.match(STEPS, /review-topology@1/u, "the lane's step reference cites the block by id");
  assert.match(STEPS, /review-change\/SKILL\.md/u, "and names where it lives");
  assert.doesNotMatch(STEPS, /fused_session/u, "no field grammar is restated there");
});

// ===========================================================================
// Registration and currency
// ===========================================================================

test("the AGENTS.md normative-surfaces inventory registers the block", () => {
  // justifies: contract — the drift gate reads that table; an unregistered
  // versioned block is a surface no gate can order.
  const row = AGENTS.split("\n").find((line) => line.startsWith("review-topology "));
  assert.ok(row, "AGENTS.md normative-surfaces@1 has a review-topology row");
  assert.match(row, /skills\/review-change\/SKILL\.md \| block:review-topology@1/u);
});

test("the SKILLS.md review-change row stops promising isolated reviews unconditionally", () => {
  // justifies: convention — documentation currency: the row described the old
  // topology and would contradict the block a reader reaches next.
  const row = SKILLS_DOC.split("\n").find((line) => line.startsWith("| `review-change` | the **change** |"));
  assert.ok(row, "the review-change row is still there");
  assert.doesNotMatch(row, /applicable isolated reviews/iu, "the old unconditional wording is gone");
  assert.match(row, /review-topology@1|fused/iu, "the row names the topology the run reads");
});

test("the tracked catalog and the block agree on one contract id", () => {
  // justifies: contract — two vocabularies for one rule is the drift the block
  // exists to prevent.
  assert.equal(CATALOG.reviewTopology.contract, "review-topology@1");
  assert.match(SKILL, new RegExp(`review-topology@1`), "the block answers the same id");
});

// ===========================================================================
// Negative pins
// ===========================================================================

test("the tier table's owner is untouched — no topology row leaks into risk-tiers.md", () => {
  // justifies: boundary — `risk-tiers.md` owns the tier→ceremony table and its
  // "Depth does not move" rule; a second owner there is the drift this unit avoids.
  assert.doesNotMatch(RISK_TIERS, /fused-inline/u, "the tier reference gains no session-topology row");
  assert.match(RISK_TIERS, /Depth does not move/u, "its own depth rule still stands");
});

test("no review axis checklist changed (AC-S6)", () => {
  // justifies: boundary — the fusion is session composition; an axis checklist
  // that moved with it would change what the review finds, not only what it costs.
  for (const axis of ["review-code", "review-security", "review-verify", "review-design", "review-a11y", "review-brand", "review-perf", "review-seo"]) {
    const text = read("skills", axis, "SKILL.md");
    assert.doesNotMatch(text, /review-topology@1/u, `${axis} carries no topology rule of its own`);
  }
});
