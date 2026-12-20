// test-obligation: protects=packages/agentic-workflow-schema/src/machine-region-retirement.ts obligations=contract,failure-path

/**
 * machine-region-retirement.test.mjs — the report's published vocabulary
 * (feature 808, issue #808).
 *
 * The gap this vocabulary closes: the guide's machine region only ever grew,
 * because IR6 fires on a *superseded* surface and a row whose vocabulary lost its
 * last live consumer is never superseded. So the tokens the report prints are a
 * contract, and the contract's one property is that **eligibility is affirmative
 * evidence** — there must be no token a consumer could read as "unknown,
 * therefore removable":
 *
 *  - `retirement-eligible` exists, and nothing else recommends a removal;
 *  - every non-eligible verdict carries a typed reason from the same publication;
 *  - a refusal set stands beside them for the case where the report never ran;
 *  - the consumer classes are published, so a driver reads which classes were
 *    counted instead of parsing the prose that lists them.
 */

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  MACHINE_REGION_ADVISORY,
  MACHINE_REGION_CONSUMER_CLASSES,
  MACHINE_REGION_REASONS,
  MACHINE_REGION_REFUSALS,
  MACHINE_REGION_RETIREMENT_CONTRACT_ID,
  MACHINE_REGION_RETIREMENT_SCHEMA,
  MACHINE_REGION_RETIREMENT_VERSION,
  MACHINE_REGION_TABLES,
  MACHINE_REGION_VERDICTS,
  isMachineRegionConsumerClass,
  isMachineRegionReason,
  isMachineRegionRefusal,
  isMachineRegionVerdict,
} from "../dist/index.js";

const SLUG = /^[a-z][a-z0-9-]*$/u;

/** Every published set, with the token shape it must keep. */
const SETS = [
  ["MACHINE_REGION_VERDICTS", MACHINE_REGION_VERDICTS],
  ["MACHINE_REGION_REASONS", MACHINE_REGION_REASONS],
  ["MACHINE_REGION_CONSUMER_CLASSES", MACHINE_REGION_CONSUMER_CLASSES],
];

test("the verdict set publishes the four verdicts, in report order", () => {
  assert.deepEqual([...MACHINE_REGION_VERDICTS], ["retirement-eligible", "not-eligible", "cleared", "retired"]);
});

test("the reason set publishes the typed reasons a verdict carries", () => {
  assert.deepEqual([...MACHINE_REGION_REASONS], [
    "consumer-found",
    "consumer-unreadable",
    "no-consumer-classes",
    "no-schema-export-source",
    "unresolvable-source",
    "vocabulary-unpublished",
    "publication-cited",
  ]);
});

test("the consumer-class set publishes the closed root list the report counts", () => {
  assert.deepEqual([...MACHINE_REGION_CONSUMER_CLASSES], [
    "schema-source",
    "runner-source",
    "runner-test",
    "companion-source",
    "companion-test",
    "project-script",
    "skill-prose",
    "published-source",
  ]);
});

test("the refusal set publishes the two ways the report declines to run", () => {
  assert.deepEqual([...MACHINE_REGION_REFUSALS], ["GUIDE_MISSING_TABLE", "GUIDE_UNREADABLE"]);
  for (const refusal of MACHINE_REGION_REFUSALS) {
    assert.match(refusal, /^[A-Z][A-Z0-9_]*$/u, `${refusal} is an upper-case refusal code`);
  }
});

test("every published set is frozen, unique and slug-shaped", () => {
  for (const [name, set] of SETS) {
    assert.equal(Object.isFrozen(set), true, `${name} is frozen`);
    assert.equal(new Set(set).size, set.length, `${name} carries no duplicate`);
    for (const token of set) assert.match(token, SLUG, `${name}: ${token} is a lowercase slug`);
  }
});

test("the two tables the report reads are the guide's machine-region tables", () => {
  assert.deepEqual([...MACHINE_REGION_TABLES], ["normative-surfaces@1", "rendered-facts@1"]);
  assert.equal(Object.isFrozen(MACHINE_REGION_TABLES), true);
});

test("the contract identity is one versioned document", () => {
  assert.equal(MACHINE_REGION_RETIREMENT_CONTRACT_ID, "agentic-workflow/machine-region-retirement");
  assert.equal(MACHINE_REGION_RETIREMENT_SCHEMA, "machine-region-retirement@1");
  assert.equal(MACHINE_REGION_RETIREMENT_VERSION, 1);
  assert.equal(MACHINE_REGION_RETIREMENT_SCHEMA, `${MACHINE_REGION_RETIREMENT_SCHEMA.split("@")[0]}@${MACHINE_REGION_RETIREMENT_VERSION}`);
});

test("the advisory names the report recommendation-only, so no reader mistakes it for an action", () => {
  assert.match(MACHINE_REGION_ADVISORY, /^recommendation-only — /u);
  assert.match(MACHINE_REGION_ADVISORY, /owner decides/u);
});

test("the membership guards accept exactly the published members and refuse everything else", () => {
  for (const verdict of MACHINE_REGION_VERDICTS) assert.equal(isMachineRegionVerdict(verdict), true);
  for (const reason of MACHINE_REGION_REASONS) assert.equal(isMachineRegionReason(reason), true);
  for (const klass of MACHINE_REGION_CONSUMER_CLASSES) assert.equal(isMachineRegionConsumerClass(klass), true);
  for (const refusal of MACHINE_REGION_REFUSALS) assert.equal(isMachineRegionRefusal(refusal), true);

  for (const value of ["eligible", "RETIREMENT-ELIGIBLE", "removable", "", null, undefined, 0, []]) {
    assert.equal(isMachineRegionVerdict(value), false, `${String(value)} is not a verdict`);
  }
  for (const value of ["found", "consumer-missing", "", null, 7]) {
    assert.equal(isMachineRegionReason(value), false, `${String(value)} is not a reason`);
  }
  for (const value of ["source", "docs", "", null]) {
    assert.equal(isMachineRegionConsumerClass(value), false, `${String(value)} is not a consumer class`);
  }
  for (const value of ["guide-unreadable", "UNREADABLE", "", null]) {
    assert.equal(isMachineRegionRefusal(value), false, `${String(value)} is not a refusal`);
  }
});

test("no verdict, reason or class token promises a removal the report cannot make", () => {
  // The failure mode this pins: a token that reads as an instruction. The report
  // recommends; the owner removes. `removed`, `remove` and `prune` are therefore
  // outside every published set, and the eligible token is the only affirmative one.
  const banned = /remove|prune|delete|retire-now/u;
  for (const [name, set] of [...SETS, ["MACHINE_REGION_REFUSALS", MACHINE_REGION_REFUSALS]]) {
    for (const token of set) assert.doesNotMatch(token, banned, `${name}: ${token} is not an instruction`);
  }
  const affirmative = MACHINE_REGION_VERDICTS.filter((verdict) => verdict.startsWith("retirement-"));
  assert.deepEqual(affirmative, ["retirement-eligible"]);
});
