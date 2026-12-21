#!/usr/bin/env node
// test-obligation: protects=skills/review-change/references/REVIEW_PROCESS.md,skills/review-change/references/ADVERSARIAL_SETUP.md,skills/review-verify/SKILL.md obligations=contract,convention

/**
 * review-passes-retired.test.ts — unit 972 P2 (slice 1 / #825 S2): the two
 * retired ceremony passes stay retired as pass surfaces.
 *
 * P1 replaced `workflow-discipline` and `spec-drift` with the gate-citation
 * step. P2 carries their residue to its one honest home: the residual judgment
 * surface (AC wording vs. what shipped) belongs to `review-verify`, and the
 * two axes are named nowhere in `skills/review-change` but their own
 * retirement sentence.
 *
 * The justification line: this suite guards the observable contract that a
 * review process cannot quietly re-grow a retired pass — a reader of
 * `review-change` must meet the citation step and `review-verify`'s absorbed
 * surface, never an axis that would spin up a fresh LLM pass — not the shape
 * of the prose it reads.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...parts: string[]): string => fs.readFileSync(path.join(ROOT, ...parts), "utf8");

const PROCESS = read("skills", "review-change", "references", "REVIEW_PROCESS.md");
const ADVERSARIAL = read("skills", "review-change", "references", "ADVERSARIAL_SETUP.md");
const SKILL = read("skills", "review-change", "SKILL.md");
const VERIFY = read("skills", "review-verify", "SKILL.md");

const RETIRED = ["workflow-discipline", "spec-drift"];

/** Occurrences of one retired axis name across the review-change skill tree. */
const occurrences = (tree: string, name: string): number => {
  let count = 0;
  const walk = (dir: string): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith(".md") && read(path.relative(ROOT, full)).includes(name)) count += 1;
    }
  };
  walk(path.join(ROOT, tree));
  return count;
};

test("the retired axes are named nowhere in review-change but their retirement sentence", () => {
  for (const name of RETIRED) {
    const files = occurrences("skills/review-change", name);
    assert.ok(files <= 1, `${name}: at most one file still names the retired axis (found ${files})`);
  }
  // The one surviving mention is the retirement itself, never a live step.
  const retirement = PROCESS.split("\n").filter((line) => line.includes("retired"));
  assert.ok(retirement.length > 0, "REVIEW_PROCESS.md carries the retirement sentence");
  assert.match(PROCESS, /LLM passes are retired/, "the retirement is stated as a retirement");
});

test("the adversarial route's process list names the citation step, not the retired passes", () => {
  assert.doesNotMatch(ADVERSARIAL, /workflow-discipline/, "ADVERSARIAL_SETUP.md stops naming the retired pass");
  assert.doesNotMatch(ADVERSARIAL, /SPEC drift/, "ADVERSARIAL_SETUP.md stops naming spec-drift's old pass");
  assert.match(ADVERSARIAL, /gate-citation step/, "the adversarial route composes the citation step once");
});

test("review-change carries no live spec-drift finding axis", () => {
  // The mechanical half stays a finding of this review; the axis token is not
  // re-litigated as a pass.
  const liveAxis = PROCESS.split("\n").filter((line) => line.includes("`spec-drift` finding"));
  assert.equal(liveAxis.length, 0, "no live `spec-drift` finding axis survives in REVIEW_PROCESS.md");
  assert.match(PROCESS, /stays here/, "the mechanical AC-coverage finding stays with the review");
});

test("review-verify carries the absorbed judgment surface (AC wording vs. what shipped)", () => {
  assert.match(VERIFY, /AC wording vs\. what shipped/, "review-verify names the surface it absorbed");
  assert.match(VERIFY, /spec-drift/, "review-verify names the retired axis it absorbs");
  assert.match(VERIFY, /judgment surface/, "review-verify states the surface is judgment, not a re-run");
});

test("the retired axis vocabulary stays in the findings corpus for historical rows", () => {
  // Historical findings rows still carry the axis token; the corpus keeps the
  // token resolvable so old ledgers do not lose their axis.
  const corpus = read("packages", "agentic-workflow", "src", "findings-corpus", "index.ts");
  assert.match(corpus, /"spec-drift"/, "the findings corpus keeps the historical axis token");
});

test("the review-change skill's finder list still names review-verify", () => {
  assert.match(SKILL, /review-verify/, "review-change composes review-verify as a finder");
});
