// test-obligation: protects=skills/review-verify/SKILL.md,skills/audit-pr/SKILL.md,skills/execute-phase/SKILL.md obligations=contract,boundary

/**
 * staged-verification-consumers.test.mjs — issue #918 P4: the three consumers
 * name the verification receipt as evidence with the owner cited, never
 * restating the schema (IR11).
 *
 *  - `review-verify` consumes a current full receipt beside the gate receipt;
 *  - `audit-pr` accepts a current full receipt as AC-demonstration evidence;
 *  - `execute-phase` records the fast receipt beside the `GATE-RAN` mark;
 *  - the zero-intent full receipt carries the machine-visible limitation.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const read = (relative: string): string => fs.readFileSync(path.join(REPO, relative), "utf8");

const OWNER = /staged-verification|staged verification/u;

test("review-verify: names the full verification receipt as consumed evidence with the owner cited", () => {
  const text = read("skills/review-verify/SKILL.md");
  assert.match(text, OWNER, "the skill names the family");
  assert.match(text, /bunx -y @gtrabanco\/agentic-workflow@.*? staged-verification verify/u, "cites the verify op as the source");
  assert.match(text, /full receipt/u, "names the current full receipt beside the gate receipt");
});

test("audit-pr: accepts a current full receipt as AC-demonstration evidence, owner cited", () => {
  const text = read("skills/audit-pr/SKILL.md");
  assert.match(text, OWNER);
  assert.match(text, /bunx -y @gtrabanco\/agentic-workflow@.*? staged-verification verify/u);
  assert.match(text, /demonstration/iu);
});

test("execute-phase: records the fast receipt beside the GATE-RAN mark, owner cited", () => {
  const text = read("skills/execute-phase/SKILL.md");
  assert.match(text, OWNER);
  assert.match(text, /bunx -y @gtrabanco\/agentic-workflow@.*? staged-verification run --stage fast/u);
  assert.match(text, /GATE-RAN/u);
});

test("the zero-intent case is machine-visible in the full receipt, never omitted (D5)", () => {
  const skill = read("skills/review-verify/SKILL.md");
  assert.match(skill, /zero intent|intent command|intent:manual/iu, "the review-verify clause states the zero-intent limitation");
});
