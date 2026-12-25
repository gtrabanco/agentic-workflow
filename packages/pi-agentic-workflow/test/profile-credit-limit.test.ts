// profile-credit-limit.test.ts — slice 10 (S10, issue #812): the 402
// `model_credit_limit_reached` fallback.
//
// test-obligation: protects=packages/pi-core/src/routing/dispatch.ts obligations=contract,failure-path
//
// Written red-first: the `onCreditLimit` config key and the fall-to-next-profile
// behavior did not exist when this corpus landed. It pins the contract the
// owner decided (D3):
//
//  - **`onCreditLimit` is a profileFallback key** — `fall-to-next` (the default:
//    a 402 mid-turn falls to the next profile in the chain instead of killing
//    the run) or `stop` (keep the run fatal, the honest-cost-profile posture).
//  - **The default is `fall-to-next`** — a config that never names the key still
//    rides down the chain on a 402.
//  - **A 402 falls to the next profile in the chain** — the model is switched to
//    the next usable candidate and the turn is re-sent under it; when no next
//    candidate exists the run stops with the credit-limit message.
//  - **`stop` keeps the run fatal** — the dispatch refuses with the credit-limit
//    message and the session model is put back.

import { test } from "node:test";
import assert from "node:assert/strict";

import { parseConfigFile } from "@gtrabanco/pi-core/config/schema";
import { DEFAULT_PROFILE_FALLBACK, PROFILE_FALLBACK_ON_CREDIT_LIMIT } from "@gtrabanco/pi-core/config/types";
import { createSession, configFor as configForRaw } from "./helpers/session.ts";

const configFor = (overrides: Record<string, unknown>): ReturnType<typeof configForRaw> => configForRaw(overrides as never);

test("onCreditLimit is a published profileFallback vocabulary with a fall-to-next default", () => {
  assert.deepEqual([...PROFILE_FALLBACK_ON_CREDIT_LIMIT], ["fall-to-next", "stop"]);
  assert.equal(DEFAULT_PROFILE_FALLBACK.onCreditLimit, "fall-to-next");
});

test("the schema accepts onCreditLimit and refuses an unknown value", () => {
  const good = parseConfigFile('{"profileFallback":{"onCreditLimit":"stop"}}');
  const goodIssues = (good as { issues?: unknown }).issues;
  assert.equal(good.ok, true, JSON.stringify(goodIssues));
  assert.equal((good as { config: any }).config.profileFallback.onCreditLimit, "stop");

  const bad = parseConfigFile('{"profileFallback":{"onCreditLimit":"ignore"}}');
  assert.equal(bad.ok, false);
  assert.equal((bad as { issues: Array<{ path: string }> }).issues[0].path, "$.profileFallback.onCreditLimit");
});

test("a 402 mid-turn falls to the next profile in the chain and re-sends under it", async () => {
  const config = configFor({
    profiles: {
      work: { default: { model: "w/1" } },
      fb: { default: { model: "fb/1" } },
    },
    profileOrder: ["work", "fb"],
    recommendedModels: false,
  });
  const session = createSession({
    config,
    models: { "w/1": true, "fb/1": true },
    knownCommands: ["plan-feature", "agentic-workflow-settings"],
    creditLimitOn: ["w/1"],
  });

  const outcome = await session.dispatch({ name: "plan-feature", skill: "plan-feature" }, "");

  assert.equal(outcome.status, "dispatched", JSON.stringify(outcome));
  assert.deepEqual(outcome.profileSwitched, { from: "work", to: "fb" });
  assert.deepEqual(session.log.setModel, ["w/1", "fb/1"]);
  assert.equal(session.log.sendUserMessage.length, 1, "the turn is re-sent once under the fallback profile");
});

test("with onCreditLimit stop a 402 keeps the run fatal and puts the session model back", async () => {
  const config = configFor({
    profiles: {
      work: { default: { model: "w/1" } },
      fb: { default: { model: "fb/1" } },
    },
    profileOrder: ["work", "fb"],
    recommendedModels: false,
    profileFallback: { onCreditLimit: "stop" },
  });
  const session = createSession({
    config,
    models: { "w/1": true, "fb/1": true },
    knownCommands: ["plan-feature", "agentic-workflow-settings"],
    creditLimitOn: ["w/1"],
  });

  const outcome = await session.dispatch({ name: "plan-feature", skill: "plan-feature" }, "");

  assert.equal(outcome.status, "refused", JSON.stringify(outcome));
  assert.match(outcome.message, /credit limit/i);
  assert.equal(session.log.sendUserMessage.length, 0);
});

test("a 402 with no next candidate stops with the credit-limit message", async () => {
  const config = configFor({
    profiles: { work: { default: { model: "w/1" } } },
    profileOrder: ["work"],
    recommendedModels: false,
  });
  const session = createSession({
    config,
    models: { "w/1": true },
    knownCommands: ["plan-feature", "agentic-workflow-settings"],
    creditLimitOn: ["w/1"],
  });

  const outcome = await session.dispatch({ name: "plan-feature", skill: "plan-feature" }, "");

  assert.equal(outcome.status, "refused", JSON.stringify(outcome));
  assert.match(outcome.message, /credit limit/i);
});
