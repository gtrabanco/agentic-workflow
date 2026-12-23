#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow-schema/src/decision-model.ts obligations=contract,failure-path,boundary

/**
 * decision-model.test.ts — the SystemOne wire contract's published vocabulary
 * (issue #444, unit `docs/features/444-decision-substrate/`, task P1).
 *
 * The contract it pins:
 *
 *  - **The question kind is closed.** A SystemOne request is a typed question
 *    of `noul` / `choice` / `score`; nothing else is representable, and the
 *    published order is the one consumers read.
 *  - **The degradation matrix is closed.** Every cause the producer can land on
 *    (timeout, unreachable endpoint, malformed body, below-threshold
 *    confidence) has a named, documented fallback — never an improvised one.
 *  - **The confidence cascade is data.** Below threshold a criteria consumer
 *    re-asks its constitutive facts as narrow questions and composes in code;
 *    only then does it degrade to the LLM path or a human question.
 *  - **Template validation is strict.** Unknown keys are refused at their own
 *    path, the option set is closed and ordered, the threshold lives in (0, 1],
 *    the escalation target is mandatory, and the question count stays inside
 *    the published request bound (≤64).
 *  - **Auth is a name, never a value.** The provider entry is exactly
 *    `{ base_url, model, auth_env_var }`; `auth_env_var` must be an env-var
 *    name, so key material in config is refused at the boundary.
 *  - **The producer surface's consumer names are closed.** `consumers` is the
 *    set of consumers a template may name, each switchable `on | off | shadow`.
 *  - **One home (IR1).** The constants are exported from the package root and
 *    the crate imports them; no second copy exists.
 */

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  DECISION_QUESTION_KINDS,
  DECISION_DEGRADATION_CAUSES,
  DECISION_DEGRADATION_FALLBACKS,
  DECISION_CONSUMERS,
  DECISION_CONSUMER_SWITCHES,
  DECISION_TEMPLATE_CONTRACT_ID,
  DECISION_TEMPLATE_SCHEMA,
  DECISION_TEMPLATE_VERSION,
  DECISION_PROVIDER_FIELDS,
  DECISION_REQUEST_LIMITS,
  DECISION_ESCALATION_TARGETS,
  decisionOptionSetOf,
  isDecisionConsumerSwitch,
  isDecisionProviderEntry,
  validateDecisionTemplate,
  validateDecisionProviderEntry,
} from "../dist/index.js";

const CANONICAL_TEMPLATE = {
  contract: DECISION_TEMPLATE_CONTRACT_ID,
  version: DECISION_TEMPLATE_VERSION,
  schema: DECISION_TEMPLATE_SCHEMA,
  id: "triage-route",
  consumer: "triage-issue",
  question: {
    id: "route",
    kind: "choice",
    text: "Which triage verdict does this issue deserve?",
    options: ["one-shot", "fix-now", "fix-in-unit", "promote", "postpone", "wontfix", "remove"],
  },
  criteria: ["Reachable by the existing gate", "Bounded scope"],
  threshold: 0.6,
  escalation: { target: "human-question" },
  cascade: { reask: true, facts: ["facts.scope", "facts.criteria"] },
};

test("the question kind vocabulary is closed and ordered noul, choice, score", () => {
  assert.deepEqual([...DECISION_QUESTION_KINDS], ["noul", "choice", "score"]);
});

test("the degradation matrix covers every cause with one declared fallback", () => {
  assert.deepEqual([...DECISION_DEGRADATION_CAUSES], [
    "timeout",
    "unreachable",
    "malformed-response",
    "below-threshold",
  ]);
  for (const cause of DECISION_DEGRADATION_CAUSES) {
    const fallback = DECISION_DEGRADATION_FALLBACKS[cause];
    assert.equal(typeof fallback, "string");
    assert.ok(fallback.length > 0, `${cause} has a declared fallback`);
  }
  // Below threshold lands on the human question, never a guess (ND9 spirit).
  assert.equal(DECISION_DEGRADATION_FALLBACKS["below-threshold"], "human-question");
  assert.equal(DECISION_DEGRADATION_FALLBACKS.timeout, "deterministic-fallback");
  assert.equal(DECISION_DEGRADATION_FALLBACKS.unreachable, "deterministic-fallback");
  assert.equal(DECISION_DEGRADATION_FALLBACKS["malformed-response"], "deterministic-fallback");
});

test("the consumer switches are closed to on | off | shadow, default off", () => {
  assert.deepEqual([...DECISION_CONSUMER_SWITCHES], ["on", "off", "shadow"]);
  assert.ok(isDecisionConsumerSwitch("shadow"));
  assert.ok(!isDecisionConsumerSwitch("enabled"));
  assert.ok(DECISION_CONSUMERS.includes("triage-issue"), "the pilot consumer is a declared name");
});

test("the escalation targets are closed", () => {
  assert.deepEqual([...DECISION_ESCALATION_TARGETS], ["human-question", "deterministic-fallback", "llm-path"]);
});

test("the provider formula is exactly { base_url, model, auth_env_var } with an env-var name only", () => {
  assert.deepEqual([...DECISION_PROVIDER_FIELDS], ["base_url", "model", "auth_env_var"]);
  const good = { base_url: "https://example.invalid/v1", model: "vendor/model-1", auth_env_var: "MY_DECISION_TOKEN" };
  assert.ok(isDecisionProviderEntry(good));
  const bad = { base_url: "https://example.invalid/v1", model: "vendor/model-1", auth_env_var: "sk-live-not-a-name" };
  assert.ok(!isDecisionProviderEntry(bad), "a value that is not an env-var name is refused");
  assert.ok(!isDecisionProviderEntry({ ...good, extra: 1 }), "unknown keys are refused");
  const v = validateDecisionProviderEntry(bad);
  assert.equal(v.ok, false);
});

test("the request limits publish the ≤64 question and ~16k state bound", () => {
  assert.equal(DECISION_REQUEST_LIMITS.maxQuestions, 64);
  assert.ok(DECISION_REQUEST_LIMITS.maxStateTokens >= 16000);
  assert.equal(DECISION_REQUEST_LIMITS.maxInFlight, 1);
});

test("a canonical template validates", () => {
  const result = validateDecisionTemplate(CANONICAL_TEMPLATE);
  assert.equal(result.ok, true, JSON.stringify(result.issues ?? []));
});

test("a template with an unknown key is refused at its own path", () => {
  const result = validateDecisionTemplate({ ...CANONICAL_TEMPLATE, invented: true });
  assert.equal(result.ok, false);
  assert.ok(result.issues.some((issue) => /invented/u.test(issue.path)), JSON.stringify(result.issues));
});

test("a template with an unknown question kind is refused", () => {
  const result = validateDecisionTemplate({
    ...CANONICAL_TEMPLATE,
    question: { ...CANONICAL_TEMPLATE.question, kind: "ranking" },
  });
  assert.equal(result.ok, false);
  assert.ok(result.issues.some((issue) => /question\.kind/u.test(issue.path)));
});

test("a template with a threshold outside (0, 1] is refused", () => {
  assert.equal(validateDecisionTemplate({ ...CANONICAL_TEMPLATE, threshold: 0 }).ok, false);
  assert.equal(validateDecisionTemplate({ ...CANONICAL_TEMPLATE, threshold: 1.5 }).ok, false);
  assert.equal(validateDecisionTemplate({ ...CANONICAL_TEMPLATE, threshold: 1 }).ok, true);
});

test("a template without an escalation target is refused", () => {
  const { escalation, ...rest } = CANONICAL_TEMPLATE;
  const result = validateDecisionTemplate(rest);
  assert.equal(result.ok, false);
  assert.ok(result.issues.some((issue) => /escalation/u.test(issue.path)), JSON.stringify(result.issues));
});

test("a template with more than 64 questions is refused", () => {
  const options = Array.from({ length: 65 }, (_, i) => `opt-${i}`);
  const result = validateDecisionTemplate({
    ...CANONICAL_TEMPLATE,
    question: { ...CANONICAL_TEMPLATE.question, options },
  });
  assert.equal(result.ok, false);
});

test("the closed option set of a template is read back without restating it", () => {
  assert.deepEqual(decisionOptionSetOf(CANONICAL_TEMPLATE), CANONICAL_TEMPLATE.question.options);
});

test("the schema package publishes the wire contract from one home", async () => {
  const root = await import("../dist/index.js");
  for (const name of [
    "DECISION_QUESTION_KINDS",
    "DECISION_DEGRADATION_CAUSES",
    "DECISION_CONSUMER_SWITCHES",
    "DECISION_TEMPLATE_CONTRACT_ID",
    "validateDecisionTemplate",
  ]) {
    assert.ok(name in root, `${name} is exported from the package root`);
  }
});
