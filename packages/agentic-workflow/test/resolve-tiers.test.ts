// test-obligation: protects=packages/agentic-workflow/src/passes/resolve.ts obligations=contract,failure-path,boundary
/**
 * resolve-tiers.test.mjs — issue #798: a Relay leg tier resolves to a concrete
 * model reference at dispatch time.
 *
 * The defect: nothing resolved a leg's budget tier, so every leg inherited the
 * conductor's model and the tier economics the relay seam exists for were
 * unreachable. The fix keeps the fail-closed chain's single owner
 * (`src/passes/resolve.ts`) and adds one resolution on top of it: a tier names
 * the command route that carries it — `cheap` the configured cheap tier
 * (`commands.execute-phase`), `strong` the review route
 * (`commands.review-change`) — and that route's model IS the leg's reference.
 *
 * Fail-closed is the point (owner decision D2, charter API posture): a tier
 * whose route resolves to no concrete model is a `PassesError` naming the JSON
 * path, never a silent fallback and never an inherit. Written red-first: the
 * module had no tier resolution when this landed.
 */

import { test } from "node:test";
import assert from "node:assert/strict";

import { resolveTierReference, PassesError } from "../src/passes/resolve.ts";

const tier = (name: string | undefined, globalText?: string, projectText?: string) => resolveTierReference({ tier: name, globalText, projectText });

const CHEAP_ROUTE = "commands.execute-phase";
const REVIEW_ROUTE = "commands.review-change";

test("the cheap tier resolves the model the execute-phase route carries, naming that route", () => {
  const global = JSON.stringify({ commands: { "execute-phase": { model: "nan/qwen3.6", thinking: "low" } } });
  assert.deepEqual(tier("cheap", global), { model: "nan/qwen3.6", thinking: "low", source: CHEAP_ROUTE });
});

test("the strong tier resolves the model the review route carries, naming that route", () => {
  const global = JSON.stringify({ commands: { "review-change": { model: "anthropic/claude-opus-4-5", thinking: "high" } } });
  assert.deepEqual(tier("strong", global), {
    model: "anthropic/claude-opus-4-5",
    thinking: "high",
    source: REVIEW_ROUTE,
  });
});

test("the review-authority rule: the strong tier never resolves the cheaper route when both are configured", () => {
  // A coherence review running weaker than its author is the failure
  // ORCHESTRATE.md forbids; the tier's route is chosen by tier, never by
  // whichever route happens to be configured.
  const global = JSON.stringify({
    commands: {
      "execute-phase": { model: "nan/qwen3.6" },
      "review-change": { model: "anthropic/claude-opus-4-5" },
    },
  });
  assert.equal(tier("strong", global).model, "anthropic/claude-opus-4-5");
  assert.equal(tier("strong", global).source, REVIEW_ROUTE);
  assert.equal(tier("cheap", global).model, "nan/qwen3.6");
});

test("a route without a thinking level resolves thinking as inherit — the dispatch omits the flag", () => {
  const global = JSON.stringify({ commands: { "review-change": { model: "nan/glm5.3-flash" } } });
  assert.equal(tier("strong", global).thinking, "inherit");
});

test("a chain-valued route resolves to its first entry — the chain is a fallback order, not a leg sequence", () => {
  const global = JSON.stringify({ commands: { "review-change": { model: ["a/m1", "b/m2"] } } });
  assert.deepEqual(tier("strong", global), { model: "a/m1", thinking: "inherit", source: REVIEW_ROUTE });
});

test("project and global routes merge per key: a project thinking override keeps the global model", () => {
  const global = JSON.stringify({ commands: { "execute-phase": { model: "nan/qwen3.6", thinking: "low" } } });
  const project = JSON.stringify({ commands: { "execute-phase": { thinking: "high" } } });
  assert.deepEqual(tier("cheap", global, project), { model: "nan/qwen3.6", thinking: "high", source: CHEAP_ROUTE });
});

test("fail-closed: a tier whose route is absent is a refusal naming the path, never a fallback to another route", () => {
  const global = JSON.stringify({ commands: { "execute-phase": { model: "nan/qwen3.6" } } });
  assert.throws(() => tier("strong", global), (e) => {
    assert.ok(e instanceof PassesError);
    assert.match(e.message, /\$\.commands\.review-change/);
    return true;
  });
  assert.throws(() => tier("cheap", "{}"), (e) => {
    assert.ok(e instanceof PassesError);
    assert.match(e.message, /\$\.commands\.execute-phase/);
    return true;
  });
});

test("fail-closed: a route whose model is inherit holds no concrete reference — refusal, never inheritance", () => {
  // The exact defect #798 reports: inheritance is what the resolution replaces.
  const global = JSON.stringify({ commands: { "execute-phase": { model: "inherit" } } });
  assert.throws(() => tier("cheap", global), (e) => {
    assert.ok(e instanceof PassesError);
    assert.match(e.message, /\$\.commands\.execute-phase/);
    return true;
  });
});

test("fail-closed: a malformed selected route is a refusal naming its model path", () => {
  const global = JSON.stringify({ commands: { "review-change": { model: "not-a-reference" } } });
  assert.throws(() => tier("strong", global), (e) => {
    assert.ok(e instanceof PassesError);
    assert.match(e.message, /\$\.commands\.review-change\.model/);
    return true;
  });
});

test("fail-closed: a route's invalid thinking level is a refusal naming its path", () => {
  const global = JSON.stringify({ commands: { "review-change": { model: "nan/glm5.3-flash", thinking: "loud" } } });
  assert.throws(() => tier("strong", global), (e) => {
    assert.ok(e instanceof PassesError);
    assert.match(e.message, /\$\.commands\.review-change\.thinking/);
    return true;
  });
});

test("fail-closed: a tier outside the catalog's closed vocabulary is a refusal", () => {
  assert.throws(() => tier("medium", "{}"), PassesError);
  assert.throws(() => tier(undefined, "{}"), PassesError);
});

test("fail-closed: invalid JSON in a present config is a refusal", () => {
  assert.throws(() => tier("cheap", "{not json"), PassesError);
  assert.throws(() => tier("cheap", "{}", '{"commands":[]}'), PassesError);
});
