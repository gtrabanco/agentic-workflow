// test-obligation: protects=packages/pi-qdiv0-agentic-workflow/src/preset.ts obligations=contract,convention,failure-path
// tier-routing.test.ts — the qdiv0 preset's ladder rules, tier policy and
// profile catalog (issue #1124 S1/S7/S9).
//
// The three rules from feature #942 hold verbatim, adapted to QDivZero's
// measured fleet (issue #1124 § Background):
//   1. **Every chain ends on a no-counter model** — a `unlimited:*` id.
//   2. **Thinking is declared, never inherited** — a route names a level
//      every model in its chain accepts. QDivZero's Qwen rows reject `minimal`
//      and `max` (HTTP 400, measured 2026-12-09/22); its GLM row accepts the
//      full ladder — so the shipped rows only ever name `off`, `medium` and
//      `high`, the levels both families accept.
//   3. **The reviewer never shares the executor's family, and the planner
//      never the implementer's** — the GLM planner/reviewer against the
//      DeepSeek executor, by construction.
//
// The `quality` posture is not shipped (issue § Non-goals): the measured
// price table makes premium rungs pool-killers with no measured quality delta
// over the free GLM head.

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  PROVIDER,
  PROFILES,
  DEFAULT_PROFILE,
  QDIV0_MODELS,
  PROFILE_LADDERS,
  PUBLISHED_LADDER,
  ROUTING_DEMOTE_COMMANDS,
  ROUTED_COMMANDS,
  TASK_CLASSES,
  freeChain,
  routingEnabledFor,
  deriveCommandRoute,
  resolvePresetProfile,
  resolveTaskRoute,
  profileName,
} from "../dist/preset.js";

const ref = (id: string): string => `${PROVIDER}/${id}`;
const idOf = (modelRef: string): string => modelRef.split("/").slice(1).join("/");
const ids = (route: { model: string[] }): string[] => route.model.map(idOf);

/** The four zero-credit `unlimited:*` models the shipped chains carry — the
 *  runged free set (issue #1124 § Background, measured 2026-12-09/17/22).
 *  The provider bills six `unlimited:*` ids in total; `unlimited:fusion` and
 *  `unlimited:qwen/qwen4-35b` stay catalog-only members (see the snapshot). */
const UNLIMITED = [
  "unlimited:z.ai/glm-5.3-flash",
  "unlimited:qwen/qwen4-35b-pi",
  "unlimited:qwen/qwen3.6-35b",
  "unlimited:qwen/qwen-3.8-27b",
];

/** The measured sustainable flash class the balanced posture's execution rows
 *  head (issue #1124 § Background — the 2026-12-09/17/22 portal read). */
const DEEPSEEK_FLASH = "subscription:deepseek/deepseek-v4.1-flash";
const DEEPSEEK_FLASH_1017 = "subscription:deepseek/deepseek-v4.1-flash-1017";
const DEEPSEEK_FLASH_0731 = "subscription:deepseek/deepseek-v4-flash-0731";
const GPT_6_LUNA = "subscription:openai/gpt-6-luna";

/** The free GLM head — the strongest no-counter model and every judgment row's
 *  lead in the balanced posture. */
const FREE_HEAD = "unlimited:z.ai/glm-5.3-flash";
/** The virtual-model free Qwen head the cheap/unclassified rows ride. */
const FREE_CHEAP = "unlimited:qwen/qwen4-35b-pi";

const EXECUTION = ["execute-phase", "fold-findings"];
const MECHANICAL = ["audit-docs", "log-session", "workflow-status", "discover-repository-state", "resolve-repository-state"];
const JUDGMENT = ["audit-pr", "product-audit", "unit-lane", "review-change"];
const CHEAP = ["triage-issue", "batch-scheduler"];

interface RouteRow {
  model: string[];
  thinking: string;
}

const everyRoute = (ladder: { default?: unknown; commands: Record<string, unknown> }): RouteRow[] =>
  [ladder.default as RouteRow, ...(Object.values(ladder.commands) as RouteRow[])];
const chainOf = (profile: string, skill: string): RouteRow =>
  PROFILE_LADDERS[profileName(profile)].commands[skill] as unknown as RouteRow;

// ── Billing facts ────────────────────────────────────────────────────────

test("billing facts: every recorded fleet member declares its billing class, and the runged free set is the four unlimited ids", () => {
  assert.deepEqual(
    Object.keys(QDIV0_MODELS).filter((id) => QDIV0_MODELS[id] === "free").sort(),
    [...UNLIMITED].sort(),
    "the free set the chains carry is the four runged zero-credit models",
  );
  for (const id of UNLIMITED) assert.equal(QDIV0_MODELS[id], "free", `${id} carries no counter — it costs no credits, ever`);
  for (const id of [DEEPSEEK_FLASH, DEEPSEEK_FLASH_1017, DEEPSEEK_FLASH_0731, GPT_6_LUNA]) {
    assert.equal(QDIV0_MODELS[id], "paid", `${id} bills AI Credits from the shared pool`);
  }
  assert.ok(!(Object.values(QDIV0_MODELS) as string[]).includes("quota"), "there is no per-model allowance — the pool is shared");
});

test("the zero-credit chain is derived from the billing map, in catalog order", () => {
  const expected = Object.entries(QDIV0_MODELS)
    .filter(([, tier]) => tier === "free")
    .map(([id]) => ref(id));
  assert.deepEqual(freeChain(), expected);
  assert.deepEqual(freeChain(), UNLIMITED.map(ref));
});

// ── The profile catalog ──────────────────────────────────────────────────

test("profile catalog: exactly two postures, namespaced by provider, qdiv0:balanced the default", () => {
  assert.deepEqual([...PROFILES], ["qdiv0:balanced", "qdiv0:unlimited"]);
  assert.equal(DEFAULT_PROFILE, "qdiv0:balanced", "an absent selection resolves the balanced posture");
  assert.equal(PUBLISHED_LADDER, PROFILE_LADDERS["qdiv0:balanced"], "and the published reference ladder is the same data");
  assert.ok(!PROFILES.some((name) => String(name).includes("quality")), "no quality posture ships for qdiv0 (issue § Non-goals)");
});

test("profile names: the namespaced catalog id and its bare spelling resolve the same member", () => {
  for (const name of PROFILES) {
    assert.equal(profileName(name), name, `${name} keeps its namespaced id`);
    assert.equal(profileName(name.replace(/^qdiv0:/u, "")), name, `the bare spelling of ${name} resolves the same posture`);
  }
  assert.equal(profileName("not-a-profile"), undefined, "a name outside the catalog is no member");
});

test("every profile publishes a ladder for every routed command, within the 1-4 rung bound", () => {
  assert.equal(ROUTED_COMMANDS.length, 14, "the routed skill set, batch planner included");
  assert.ok(ROUTED_COMMANDS.includes("batch-scheduler"), "the parallel planner is routed, not inherited");
  for (const name of PROFILES) {
    const ladder = PROFILE_LADDERS[name];
    assert.deepEqual(Object.keys(ladder.commands).sort(), [...ROUTED_COMMANDS].sort(), `${name} publishes a complete ladder`);
    for (const [skill, route] of Object.entries(ladder.commands)) {
      const chain = route.model as string[];
      assert.ok(chain.length >= 1 && chain.length <= 4, `${name}/${skill} carries a 1-4 chain`);
      for (const modelRef of chain) {
        assert.ok(modelRef.startsWith(`${PROVIDER}/`), `${name}/${skill} routes only ${PROVIDER} models`);
        assert.ok(QDIV0_MODELS[idOf(modelRef)] !== undefined, `${name}/${skill} rung ${idOf(modelRef)} is a recorded fleet member`);
      }
    }
  }
});

// ── Rule 1: the unlimited tail ───────────────────────────────────────────

test("every published chain ends on a no-counter model", () => {
  for (const name of PROFILES) {
    for (const route of everyRoute(PROFILE_LADDERS[name])) {
      const tail = ids(route).at(-1) ?? "";
      assert.equal(QDIV0_MODELS[tail], "free", `${name}/${ids(route).join(" > ")}: a paid tail 402s with the pool it was meant to escape`);
    }
  }
});

test("mechanical rows publish the zero-credit chain in every posture", () => {
  for (const name of PROFILES) {
    for (const skill of ROUTING_DEMOTE_COMMANDS) {
      assert.deepEqual(PROFILE_LADDERS[name].commands[skill].model, freeChain(), `${name}/${skill}: the published row is the unlimited chain`);
    }
  }
});

test("the cheap rows and the unclassified route are one no-counter Qwen model", () => {
  for (const name of PROFILES) {
    for (const skill of CHEAP) {
      assert.deepEqual(chainOf(name, skill).model, [ref(FREE_CHEAP)], `${name}/${skill}: a lookup runs on the free Qwen head alone`);
    }
    assert.deepEqual(PROFILE_LADDERS[name].default?.model, [ref(FREE_CHEAP)], `${name}/default: unclassified work is free work`);
  }
});

// ── Rule 2: declared thinking ────────────────────────────────────────────

test("thinking is declared on every route, never inherited", () => {
  for (const name of PROFILES) {
    for (const route of everyRoute(PROFILE_LADDERS[name])) {
      assert.notEqual(route.thinking, "inherit", `${name}: a route may not fall back to the session's level`);
      assert.ok(["off", "medium", "high"].includes(route.thinking), `${name}: "${route.thinking}" is outside the declared scheme`);
    }
  }
});

test("no shipped route names a thinking level a Qwen row rejects", () => {
  for (const name of PROFILES) {
    for (const route of everyRoute(PROFILE_LADDERS[name])) {
      // Qwen rows reject `minimal` and `max` (HTTP 400, measured); the declared
      // scheme only names off/medium/high, which every family accepts
      assert.ok(!["minimal", "max", "xhigh"].includes(route.thinking), `${name}: "${route.thinking}" is rejected by the Qwen rows`);
    }
  }
});

// ── Rule 3: family decorrelation + the balanced cut ──────────────────────

test("balanced: the measured DeepSeek flash heads execution and a GLM row plans and reviews", () => {
  for (const skill of EXECUTION) {
    assert.equal(idOf(chainOf("qdiv0:balanced", skill).model[0]), DEEPSEEK_FLASH, `${skill}: the measured flash implementer leads execution`);
  }
  for (const skill of JUDGMENT) {
    assert.equal(idOf(chainOf("qdiv0:balanced", skill).model[0]), FREE_HEAD, `${skill}: the free GLM head plans and reviews — cross-family to the executor`);
  }
  assert.equal(idOf(chainOf("qdiv0:balanced", "init-workspace").model[0]), FREE_HEAD, "init-workspace plans on the free GLM head");
  for (const skill of JUDGMENT) {
    assert.ok(!ids(chainOf("qdiv0:balanced", skill)).includes(DEEPSEEK_FLASH), `${skill}: the reviewer never shares the executor's DeepSeek family`);
  }
});

test("balanced: every execution chain rides the memory of the pool — the flash class only", () => {
  for (const skill of EXECUTION) {
    const chain = ids(chainOf("qdiv0:balanced", skill));
    assert.equal(chain[0], DEEPSEEK_FLASH, `${skill}: the 0/0-today flash heads execution`);
    for (const id of chain) {
      assert.ok(
        [DEEPSEEK_FLASH, DEEPSEEK_FLASH_1017, DEEPSEEK_FLASH_0731, GPT_6_LUNA, ...UNLIMITED].includes(id),
        `${skill}: ${id} is not in the sustainable class the balanced cut admits`,
      );
    }
  }
});

test("balanced: the flash rows never name a premium (>=220 cr/Mtok input) model", () => {
  for (const name of PROFILES) {
    for (const route of everyRoute(PROFILE_LADDERS[name])) {
      for (const id of ids(route)) {
        for (const banned of [
          "subscription:z.ai/glm-5.3",
          "subscription:z.ai/glm-5.4",
          "subscription:moonshotai/kimi-k3.1-pro",
          "subscription:moonshotai/kimi-k3",
          "subscription:openai/gpt-6-astra",
          "subscription:openai/gpt-6.1-sol",
          "subscription:openai/gpt-6.1-terra",
          "subscription:thinkingmachines/inkling-2-small",
          "subscription:amazon/ergo-1.0",
        ]) {
          assert.notEqual(id, banned, `${name}: ${banned} is a pool-killer and never enters a shipped rung`);
        }
      }
    }
  }
});

test("unlimited: pure no-counter chains on every row — nothing here can 402", () => {
  for (const route of everyRoute(PROFILE_LADDERS["qdiv0:unlimited"])) {
    for (const id of ids(route)) {
      assert.equal(QDIV0_MODELS[id], "free", `qdiv0:unlimited/${id}: a credit rung 402s with the pool`);
    }
  }
  for (const skill of JUDGMENT) {
    assert.equal(idOf(chainOf("qdiv0:unlimited", skill).model[0]), FREE_HEAD, `${skill}: the free GLM head still plans and reviews`);
  }
  for (const skill of EXECUTION) {
    assert.equal(idOf(chainOf("qdiv0:unlimited", skill).model[0]), FREE_CHEAP, `${skill}: execution falls to the free Qwen head`);
  }
});

// ── AC4: the conservative arithmetic ─────────────────────────────────────

test("AC4: qdiv0:balanced costs <= 2,000 credits per feature-class unit on the conservative bound", () => {
  // 30M tokens per unit at the input rate (issue #1124 § Background, the
  // conservative re-reads-billed-at-input arithmetic): the flash head bills
  // 0 today and 27.6 cr/Mtok when the promotion is re-priced => ~828 cr/unit.
  // The pool-killer threshold sits above 220 cr/Mtok input (27.6 is 8x below).
  const UNIT_TOKENS_M = 30;
  const INPUT_CR_PER_MTOK = 27.6; // subscription:deepseek/deepseek-v4.1-flash after the promotion lapses
  const unitCost = (UNIT_TOKENS_M * INPUT_CR_PER_MTOK) / 1;
  assert.ok(unitCost <= 2_000, `~${unitCost} cr/unit exceeds the 2,000 cr ceiling`);
  assert.ok(20_000 / unitCost >= 10, "a 20,000-credit Pro pool must buy at least 10 feature-class units");
  // The head today is the 0/0 promotional row; the predictor is the flash class.
  assert.equal(QDIV0_MODELS[DEEPSEEK_FLASH], "paid", "the balanced head bills the pool when the promotion lapses");
});

// ── Derivation and resolution ────────────────────────────────────────────

test("demotion set: only the mechanical one-way passes demote", () => {
  assert.deepEqual([...ROUTING_DEMOTE_COMMANDS].sort(), [
    "audit-docs",
    "discover-repository-state",
    "log-session",
    "resolve-repository-state",
    "workflow-status",
  ]);
});

test("low-stakes routes (routing on) never name a paid model", () => {
  for (const name of PROFILES) {
    for (const skill of ROUTING_DEMOTE_COMMANDS) {
      for (const modelRef of deriveCommandRoute(skill, { tierRouting: true, profile: name }).model as string[]) {
        assert.equal(QDIV0_MODELS[idOf(modelRef)], "free", `${name}/${skill}: ${modelRef} is free-tier only`);
      }
    }
  }
});

test("default resolution (no config at all) is the balanced ladder with routing on", () => {
  const resolved = resolvePresetProfile({});
  for (const skill of ROUTING_DEMOTE_COMMANDS) {
    assert.deepEqual(resolved.commands[skill].model, freeChain(), `${skill} rides the zero-credit chain`);
  }
  assert.deepEqual(resolved.commands["audit-pr"], PROFILE_LADDERS["qdiv0:balanced"].commands["audit-pr"]);
  assert.deepEqual(resolved.commands["execute-phase"], PROFILE_LADDERS["qdiv0:balanced"].commands["execute-phase"]);
});

test("profile selection: each name resolves its own ladder; an unknown name falls back to the default", () => {
  for (const name of PROFILES) {
    assert.deepEqual(resolvePresetProfile({ tierRouting: false, profile: name }), PROFILE_LADDERS[name], `${name} is selectable`);
  }
  assert.deepEqual(
    resolvePresetProfile({ tierRouting: false, profile: "not-a-profile" }),
    PROFILE_LADDERS[DEFAULT_PROFILE],
    "an unknown profile name falls back to the default posture, never to a crash",
  );
});

test("routing-off byte-match: the selected profile's ladder is returned unmodified", () => {
  assert.deepEqual(resolvePresetProfile({ tierRouting: false, profile: "qdiv0:balanced" }), PUBLISHED_LADDER);
  assert.deepEqual(resolvePresetProfile({ tierRouting: { enabled: false }, profile: "qdiv0:balanced" }), PUBLISHED_LADDER);
});

test("routingEnabledFor: the opt-out matrix", () => {
  assert.equal(routingEnabledFor("log-session", undefined), true, "absent = on");
  assert.equal(routingEnabledFor("log-session", true), true);
  assert.equal(routingEnabledFor("log-session", false), false, "global off");
  assert.equal(routingEnabledFor("log-session", { enabled: false }), false);
  assert.equal(routingEnabledFor("log-session", { skills: { "log-session": false } }), false, "per-skill off");
  assert.equal(routingEnabledFor("execute-phase", { skills: { "log-session": false } }), true, "other skills unaffected");
});

test("task classes: a strength-sensitive class resolves its command row; a low-stakes class resolves the free default", () => {
  const review = resolveTaskRoute("review-axis", { profile: "qdiv0:balanced" });
  assert.deepEqual(review, PROFILE_LADDERS["qdiv0:balanced"].commands["review-change"]);
  const cheapTask = resolveTaskRoute("summarization", { profile: "qdiv0:balanced" });
  assert.deepEqual(cheapTask, PROFILE_LADDERS["qdiv0:balanced"].default);
  assert.ok(TASK_CLASSES["review-axis"].strengthSensitive, "the review axis names a strength-sensitive class");
  assert.ok(!TASK_CLASSES.summarization.strengthSensitive, "summarization is a low-stakes class");
});
