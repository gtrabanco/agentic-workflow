// test-obligation: protects=template/docs/workflow/TEST_ECONOMY.md,template/AGENTS.md,skills/unit-lane/references/TESTS.md,skills/execute-phase/references/TEST_IMPACT.md obligations=distribution-contract,convention

/**
 * test-economy-product.test.ts — the test-economy rules are distributed as
 * product, not dogfooded only in this repository.
 *
 * The obligation this suite covers: the template scaffold carries the project's
 * declared test-economy contract (coverage baseline/clamp, fail-closed selective
 * gate, runtime portability subset, audited concurrency, wall report, typecheck
 * step, in-process CLI seam/lazy loading), the guide indexes it, and the shipped
 * test references cite it so a target project receives the same rules this
 * repository applies to its own test estate.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string): string => fs.readFileSync(path.join(ROOT, rel), "utf8");

const TEMPLATE = "template/docs/workflow/TEST_ECONOMY.md";

test("the scaffold ships the test-economy contract template with every declaration slot", () => {
  assert.ok(fs.existsSync(path.join(ROOT, TEMPLATE)), `${TEMPLATE} is part of the distributed scaffold`);
  const text = read(TEMPLATE);
  assert.match(text, /```text\ntest-economy@1\n/u, "the declaration block carries its versioned marker");
  for (const slot of [
    "gate command",
    "wall budget seconds",
    "preferred runtime",
    "fallback runtime",
    "portability subset",
    "selective route map",
    "concurrency allowlist",
    "coverage baseline",
    "typecheck command",
  ]) {
    assert.match(text, new RegExp(`^${slot.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*\\|`, "mu"), `the template declares the ${slot} slot`);
  }
});

test("the distributed contract carries the fail-closed test-economy rules", () => {
  const text = read(TEMPLATE);
  for (const [rule, pattern] of [
    ["coverage baseline/clamp", /coverage baseline[\s\S]*clamp/i],
    ["selective gate empty/targeted semantics", /empty[\s\S]*targeted/i],
    ["fail-closed unmatched path", /unmatched[\s\S]*(full gate|full suite)|(full gate|full suite)[\s\S]*unmatched/i],
    ["declared portability subset", /portability subset/i],
    ["audited concurrency", /concurren[\s\S]*audit/i],
    ["wall report on stderr", /wall[\s\S]*stderr/i],
    ["typecheck gate step", /type-?check/i],
    ["in-process CLI seam", /in-process[\s\S]*(seam|dispatch)/i],
    ["lazy loading", /lazy/i],
  ] as Array<[string, RegExp]>) {
    assert.match(text, pattern, `${TEMPLATE} states the ${rule} rule`);
  }
  assert.doesNotMatch(text, /\b(bun|node)\b/u, "the scaffold contract stays stack-agnostic (no runtime literal)");
});

test("the template guide indexes and cites the test-economy page", () => {
  const guide = read("template/AGENTS.md");
  const map = guide.slice(guide.indexOf("## Documentation map"), guide.indexOf("## Project charter"));
  assert.match(map, /TEST_ECONOMY\.md/u, "the documentation map points at the test-economy page");
  const philosophy = guide.slice(guide.indexOf("## Testing philosophy"), guide.indexOf("## Naming conventions"));
  assert.match(philosophy, /docs\/workflow\/TEST_ECONOMY\.md/u, "the testing philosophy cites the page owner");
});

test("the shipped test references distribute the test-economy rules to target projects", () => {
  const tests = read("skills/unit-lane/references/TESTS.md");
  for (const token of ["docs/workflow/TEST_ECONOMY.md", "coverage baseline", "selective", "portability subset", "concurrency", "wall", "type-check"]) {
    assert.ok(new RegExp(token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "iu").test(tests), `TESTS.md names ${token}`);
  }
  const impact = read("skills/execute-phase/references/TEST_IMPACT.md");
  assert.match(impact, /bunx -y @gtrabanco\/agentic-workflow@.*? test-route/u, "the selective gate names the route-map planner");
  assert.match(impact, /unmatched[\s\S]*(full\s+(?:suite|gate))/iu, "the selective gate states the unmatched fallback");
  assert.match(impact, /empty[\s\S]*tree-state|tree-state[\s\S]*empty/iu, "the selective gate keeps the tree-state rule");
});

test("the bootstrap write seeds the test-economy page so a new project receives it", () => {
  const bootstrap = read("skills/init-workspace/references/BOOTSTRAP_WRITE.md");
  assert.match(bootstrap, /TEST_ECONOMY\.md/u, "the bootstrap write names the seeded test-economy page");
});

test("the template carries the test-utility ladder so target projects classify before deleting", () => {
  // justification: the deletion ladder is the product's rule for cutting test
  // volume on utility, not on coverage — a scaffold that ships the rules page
  // without the ladder ships half the contract (obligation: template contract)
  const template = read("template/docs/workflow/TEST_ECONOMY.md");
  for (const klass of ["Owner-duplicate", "Mirror", "Golden over own bytes", "Trivial-constructor", "Behavior"]) {
    assert.ok(template.includes(klass), `the ladder names the ${klass} class`);
  }
  assert.match(template, /a suite tests behavior on fixtures/u, "the ladder states the ownership rule");
});

test("the template page declares the coverage-floor clamp and its two refusals", () => {
  // justification: the coverage floor is the second diet clamp a target
  // project must receive from the scaffold — a page that ships the baseline
  // slot without the floor and its refusals ships half the law (obligation:
  // template contract, issue 1040 S4)
  const template = read("template/docs/workflow/TEST_ECONOMY.md");
  assert.match(template, /```text\ncoverage-diet@1\n/u, "the template carries the coverage-diet grammar marker");
  for (const [rule, pattern] of [
    ["80% line floor", /80%\s+line\s+floor/i],
    ["90% ideal", /90%\s+.{0,20}ideal/i],
    ["real src only (dist excluded)", /real\s+`?src\/`?[\s\S]{0,200}dist\/?[\s\S]{0,120}(excluded|out of the denominator)/i],
    ["ground-bearing exemption", /exempt\w*[\s\S]{0,200}ground/i],
    ["coverage-under-floor refusal", /GATE REJECTION — coverage-under-floor/u],
    ["exemption-ungrounded refusal", /GATE REJECTION — exemption-ungrounded/u],
    ["exemption carrier path", /packages\/<pkg>\/coverage-exemptions\.json/u],
  ] as Array<[string, RegExp]>) {
    assert.match(template, pattern, `the template states the ${rule}`);
  }
  assert.match(template, /test-economy@1\n[\s\S]*?coverage floor\s*\|/u, "the declaration block names the coverage-floor slot");
});

test("the shipped tests reference carries the coverage-floor contract row and cites the template owner", () => {
  // justification: a target project receives the test-economy contract through
  // TESTS.md, so its coverage-floor row must name the owner docs rather than
  // restate a second copy, and must print both fail-closed refusal traces the
  // vocabulary's must-name rule demands (obligation: distribution contract)
  const tests = read("skills/unit-lane/references/TESTS.md");
  assert.match(tests, /\*\*Coverage floor[\s\S]{0,400}template\/docs\/workflow\/TEST_ECONOMY\.md/u, "the coverage-floor row cites the template owner");
  assert.match(tests, /COVERAGE_EXEMPTION_GROUNDS/u, "the row cites the exemption-grounds owner");
  assert.match(tests, /coverage-exemptions\.json/u, "the row names the exemption carrier");
});

test("a target project learns the diet is fail-closed and how to migrate under it", () => {
  // justification: a tree green before the clamp can go red the moment it
  // lands — the distribution owes the operator the return route (add tests
  // or lodge a grounded exemption), never a silent pass (obligation: template
  // contract, issue 1040 migration note)
  const template = read("template/docs/workflow/TEST_ECONOMY.md");
  assert.match(template, /migrat[\s\S]{0,600}(fail-closed|fail closed)/iu, "the template states the migration posture");
  assert.match(template, /(add the missing tests|lodge a grounded exemption)/iu, "the template names the return route");
});

