#!/usr/bin/env node
// test-obligation: protects=skills/unit-lane/references/ORCHESTRATE.md obligations=contract,independence

/**
 * model-discipline-docs.test.ts — the model-distinctness floor for judge
 * passes (issue #1136).
 *
 * The owner's finding: `one-shot` and the relay inline/degraded routes read
 * "one session" as "one model", collapsing plan/implement/review onto the
 * conductor's model and dropping the review pass entirely. The corrected
 * contract:
 *
 *   1. one home — the floor lives beside the review-authority rule in
 *      ORCHESTRATE.md (never weaker, and distinct models across the
 *      plan/implement/review set, the owner's recorded exception the only
 *      silence exception);
 *   2. every surface that speaks for a review pass cites that home instead of
 *      restating the rule (IR11) — POLICY.md, RELAY.md, risk-tiers.md;
 *   3. the relay inline/degraded hand-off and the seam's decided values state
 *      the floor for the review step;
 *   4. a same-model review is labelled `same-model` with the recorded owner
 *      exception, never silent;
 *   5. "no review pass" never survives as a second copy that says the opposite
 *      of the corrected record.
 *
 * Deliberately assertion-per-rule: a surface that loses the clause names
 * itself.
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (relative: string): string => readFileSync(path.join(ROOT, relative), "utf8");

const ORCHESTRATE = "skills/unit-lane/references/ORCHESTRATE.md";
const POLICY = "skills/pre-execution-review/references/POLICY.md";
const RELAY = "skills/unit-lane/references/RELAY.md";
const RISK_TIERS = "skills/execute-phase/references/risk-tiers.md";
const ISSUE_WORKFLOW = "docs/workflow/ISSUE_WORKFLOW.md";
const AW_APPLY = "skills/aw-apply/SKILL.md";

test("#1136 the distinctness floor has one home, beside the review-authority rule", () => {
  const text = read(ORCHESTRATE);
  assert.match(text, /never weaker/, "the review-authority rule's own wording is untouched");
  assert.match(text, /distinct (?:from|than)|two distinct models|different model/i,
    "ORCHESTRATE.md states the model-distinctness floor beside the authority rule");
  assert.match(text, /owner(?:'s)? (?:has )?(?:explicitly )?(?:requested|configured|recordin[a-z]*)|recorded owner exception|the owner(?:'s)? exception/i,
    "the floor names the owner's recorded exception, never silent");
  assert.match(text, /same-model/i,
    "the home orders the honest diversity label when the floor degrades");
});

test("#1136 POLICY cites the home instead of licensing same-model silence", () => {
  const text = read(POLICY);
  assert.ok(!text.includes("a different model is not",),
    "POLICY.md still reads \"a different model is not [the requirement]\" without the floor beside it (issue #1136)");
  assert.match(text, /ORCHESTRATE/i,
    "the independence table cites ORCHESTRATE's floor for judge passes");
  assert.match(text, /same-model/i,
    "a same-model review keeps the honest diversity label with its recorded exception");
});

test("#1136 the relay inline/degraded hand-off states the floor for the review step", () => {
  const text = read(RELAY);
  assert.match(text, /Model routing[\s\S]*?distinct/i,
    "the Model-routing section carries the distinctness floor (citation, not restatement)");
  assert.match(text, /Degradation[\s\S]{0,400}?distinct|per-phase hand-off[^.]*distinct/i,
    "the degraded per-phase hand-off states the review's distinct-model clause");
});

test("#1136 the compressed lane's fused review keeps the floor", () => {
  const text = read(RISK_TIERS);
  assert.match(text, /fused review[^.]*distinct|one fused review run[^.]*distinct/i,
    "the size_tier:small modulation states the fused review's distinct-model clause");
});

test("#1136 the workflow index's one-shot row reads the corrected record", () => {
  const text = read(ISSUE_WORKFLOW);
  assert.ok(!text.includes("no review pass"),
    "ISSUE_WORKFLOW.md still summarizes one-shot as \"no review pass\" (issue #1136)");
  assert.match(text, /distinct/i, "the row carries the distinct-review clause");
});

test("#1136 aw-apply's one-shot routing box points at the corrected record", () => {
  const text = read(AW_APPLY);
  assert.match(text, /review machinery do not run|one-shot record/i,
    "the routing box still names the one-shot record it defers to");
  assert.ok(!text.includes("review pass runs on the same model"),
    "no same-model licence survives in the routing box");
});
