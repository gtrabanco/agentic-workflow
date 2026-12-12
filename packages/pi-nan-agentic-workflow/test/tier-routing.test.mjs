// tier-routing.test.mjs — the NaN preset's tier policy and its profile
// catalog (issue #388 amendments 1 + 2, re-cut by fix #873).
//
// Billing facts are data (`NAN_MODELS`); a profile's ladders are data too
// (`PROFILE_LADDERS`). Since fix #873 the provider bills from one shared credit
// pool: a model either costs nothing ever (`free`, the no-counter cluster) or
// draws from that pool (`paid`). There is no per-model allowance, so no `quota`
// tier exists. Tier routing (on by default) demotes only the mechanical one-way
// passes to the zero-credit chain; everything else — judgment slots included —
// keeps its profile's published ladder. `tierRouting: false` restores the
// selected profile's ladder byte-for-byte.

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  PROVIDER,
  PROFILES,
  DEFAULT_PROFILE,
  NAN_MODELS,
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
} from "../dist/preset.js";

const ref = (id) => `${PROVIDER}/${id}`;
const idOf = (modelRef) => modelRef.split("/")[1];

/** The unlimited no-counter models, in catalog order. */
const UNLIMITED = ["qwen4-35b-a3b", "qwen3.6", "gemma4"];

/** The 15 models the provider's rate table prices, i.e. the credit pool's drawers. */
const CREDIT = [
  "deepseek-v4-flash",
  "glm5.3-flash",
  "qwen3.8-flash",
  "mimo-v2.6-flash",
  "glm5.3",
  "glm5.4",
  "kimi-k3.1-pro",
  "qwen3.8-max",
  "qwen4-max",
  "deepseek-v4-pro",
  "hy4",
  "hy4-flash",
  "claude-haiku-5-5",
  "claude-sonnet-5-5",
  "claude-opus-5-5",
];

const EXECUTION = ["execute-phase", "fold-findings", "discover-repository-state", "resolve-repository-state"];
const PLANNING = ["review-change", "triage-issue", "init-workspace", "advance"];
const JUDGMENT = ["audit-pr", "product-audit", "unit-lane", "review-change"];

test("billing facts: every chat model the provider serves declares a tier", () => {
  assert.deepEqual(Object.keys(NAN_MODELS).sort(), [...UNLIMITED, ...CREDIT].sort(), "the tier map is the 18-model fleet");
  for (const id of UNLIMITED) {
    assert.equal(NAN_MODELS[id], "free", `${id} has no counter and costs no credits, ever`);
  }
  for (const id of CREDIT) {
    assert.equal(NAN_MODELS[id], "paid", `${id} draws from the one shared credit pool`);
  }
  assert.ok(!Object.values(NAN_MODELS).includes("quota"), "the per-model allowance tier is gone with the pool model");
});

test("billing facts: the December-12 re-cut routes the four models whose tool path pi can drive", () => {
  for (const id of ["glm5.4", "claude-haiku-5-5", "claude-sonnet-5-5", "claude-opus-5-5"]) {
    assert.equal(NAN_MODELS[id], "paid", `${id}: the re-cut routes it from the shared pool`);
  }
  for (const id of ["gpt-6.1-sol", "gpt-6.1-terra", "gpt-6-astra"]) {
    assert.equal(NAN_MODELS[id], undefined, `${id}: held catalog-only — pi cannot drive its tool path`);
  }
});

test("the zero-credit chain is derived from the billed tier map, in catalog order", () => {
  const expected = Object.entries(NAN_MODELS)
    .filter(([, t]) => t === "free")
    .map(([m]) => ref(m));
  assert.deepEqual(freeChain(), expected);
  assert.deepEqual(freeChain(), UNLIMITED.map(ref), "qwen4-35b-a3b leads the no-counter chain");
});

test("profile catalog: the four approved postures are declared, economy is the default", () => {
  assert.deepEqual([...PROFILES], ["quality", "balanced", "economy", "no-credits-continue-working"]);
  assert.equal(DEFAULT_PROFILE, "economy");
});

test("every profile publishes a ladder for every routed command", () => {
  for (const name of PROFILES) {
    const ladder = PROFILE_LADDERS[name];
    assert.ok(ladder, `${name} publishes a ladder`);
    assert.deepEqual(Object.keys(ladder.commands).sort(), [...ROUTED_COMMANDS].sort());
    for (const [skill, route] of Object.entries(ladder.commands)) {
      assert.ok(route.model.length >= 1 && route.model.length <= 4, `${name}/${skill} carries a 1-4 chain`);
      for (const modelRef of route.model) {
        assert.ok(modelRef.startsWith(`${PROVIDER}/`), `${name}/${skill} routes only ${PROVIDER} models`);
        assert.ok(NAN_MODELS[idOf(modelRef)] !== undefined, `${name}/${skill} rung ${idOf(modelRef)} is a published catalog model`);
      }
    }
  }
});

test("the no-credits posture is a pure unlimited chain on every row", () => {
  const ladder = PROFILE_LADDERS["no-credits-continue-working"];
  const expected = UNLIMITED.map(ref);
  for (const [skill, route] of Object.entries(ladder.commands)) {
    assert.deepEqual(route.model, expected, `${skill}: a credit-drawing model would 402 with the same pool`);
  }
  assert.deepEqual(ladder.default.model, expected, "and the unclassified route holds no credit rung either");
  for (const skill of JUDGMENT) {
    assert.equal(ladder.commands[skill].thinking, "high", `${skill} keeps its judgment thinking level`);
  }
});

test("the economy order is the measured one: execution deepseek-first, planning glm-first", () => {
  const ladder = PROFILE_LADDERS.economy;
  for (const skill of [...EXECUTION, "default"]) {
    const route = skill === "default" ? ladder.default : ladder.commands[skill];
    assert.equal(idOf(route.model[0]), "deepseek-v4-flash", `${skill}: the measured implementer leads`);
    assert.deepEqual(route.model.slice(1).map(idOf), ["glm5.3-flash", "mimo-v2.6-flash", "qwen4-35b-a3b"], `${skill}: escapes follow the blend`);
  }
  for (const skill of PLANNING) {
    const route = ladder.commands[skill];
    assert.equal(idOf(route.model[0]), "glm5.3-flash", `${skill}: the owner's planner leads the planning rows`);
    assert.equal(idOf(route.model[1]), "deepseek-v4-flash", `${skill}: the measured implementer is the first escape`);
  }
});

test("mechanical rows publish the zero-credit chain, and gemma4 stays last", () => {
  for (const name of PROFILES) {
    for (const skill of ROUTING_DEMOTE_COMMANDS) {
      assert.deepEqual(
        PROFILE_LADDERS[name].commands[skill].model,
        freeChain(),
        `${name}/${skill}: the published row is the unlimited chain`,
      );
    }
  }
  for (const name of PROFILES) {
    for (const skill of ROUTING_DEMOTE_COMMANDS) {
      assert.equal(idOf(PROFILE_LADDERS[name].commands[skill].model.at(-1)), "gemma4", `${name}/${skill}: the prose model closes the unlimited chain`);
    }
    // Outside the no-credits posture — which is unlimited-only by design — the
    // prose model never appears on an implementation or judgment row.
    if (name === "no-credits-continue-working") continue;
    const nonMechanical = [
      PROFILE_LADDERS[name].default,
      ...ROUTED_COMMANDS.filter((skill) => !ROUTING_DEMOTE_COMMANDS.includes(skill)).map((skill) => PROFILE_LADDERS[name].commands[skill]),
    ];
    for (const route of nonMechanical) {
      assert.ok(!route.model.map(idOf).includes("gemma4"), `${name}: gemma4 is never an implementation or judgment rung`);
    }
  }
  for (const name of PROFILES) {
    for (const route of [PROFILE_LADDERS[name].default, ...Object.values(PROFILE_LADDERS[name].commands)]) {
      assert.notEqual(idOf(route.model[0]), "gemma4", `${name}: gemma4 never leads a chain`);
    }
  }
});

test("the evidence-thin newcomer and the free flagship are routed only where the evidence supports them", () => {
  const routed = Object.values(PROFILE_LADDERS).flatMap((ladder) =>
    [ladder.default, ...Object.values(ladder.commands)].flatMap((route) => route.model.map(idOf)),
  );
  assert.ok(!routed.includes("qwen4-max"), "qwen4-max has no independent benchmark score, so it takes no rung");
  assert.ok(routed.includes("hy4-flash"), "hy4-flash is a capacity alternate at an identical tariff");
  assert.deepEqual(
    PROFILE_LADDERS.balanced.commands["execute-phase"].model.map(idOf),
    ["deepseek-v4-flash", "hy4-flash", "glm5.3-flash", "mimo-v2.6-flash"],
    "the capacity alternate sits right behind the identical-tariff first rung",
  );
});

test("low-stakes routes (routing on) never name a paid model", () => {
  for (const name of PROFILES) {
    for (const skill of ROUTING_DEMOTE_COMMANDS) {
      for (const modelRef of deriveCommandRoute(skill, { tierRouting: true, profile: name }).model) {
        assert.equal(NAN_MODELS[idOf(modelRef)], "free", `${name}/${skill}: ${modelRef} is free-tier only`);
      }
    }
  }
});

test("demotion set: only the mechanical one-way passes demote", () => {
  assert.deepEqual([...ROUTING_DEMOTE_COMMANDS].sort(), ["audit-docs", "log-session", "workflow-status"]);
});

test("default resolution (no config at all) is the economy ladder with routing on", () => {
  const resolved = resolvePresetProfile({});
  for (const skill of ROUTING_DEMOTE_COMMANDS) {
    assert.deepEqual(resolved.commands[skill].model, freeChain(), `${skill} rides the zero-credit chain`);
  }
  // Judgment and execution slots keep the economy ladder verbatim.
  assert.deepEqual(resolved.commands["audit-pr"], PROFILE_LADDERS.economy.commands["audit-pr"]);
  assert.deepEqual(resolved.commands["execute-phase"], PROFILE_LADDERS.economy.commands["execute-phase"]);
});

test("profile selection: each name resolves its own ladder; an unknown name falls back to the default", () => {
  assert.deepEqual(resolvePresetProfile({ tierRouting: false, profile: "quality" }), PROFILE_LADDERS.quality);
  assert.deepEqual(resolvePresetProfile({ tierRouting: false, profile: "balanced" }), PROFILE_LADDERS.balanced);
  assert.deepEqual(resolvePresetProfile({ tierRouting: false, profile: "economy" }), PROFILE_LADDERS.economy);
  assert.deepEqual(
    resolvePresetProfile({ tierRouting: false, profile: "no-credits-continue-working" }),
    PROFILE_LADDERS["no-credits-continue-working"],
  );
  assert.deepEqual(
    resolvePresetProfile({ tierRouting: false, profile: "not-a-profile" }),
    PROFILE_LADDERS[DEFAULT_PROFILE],
    "an unknown profile name falls back to the default posture, never to a crash",
  );
});

test("routing-off byte-match: the selected profile's ladder is returned unmodified", () => {
  assert.deepEqual(resolvePresetProfile({ tierRouting: false, profile: "balanced" }), PUBLISHED_LADDER);
  assert.deepEqual(resolvePresetProfile({ tierRouting: { enabled: false }, profile: "balanced" }), PUBLISHED_LADDER);
});

test("PUBLISHED_LADDER is the balanced posture's reference ladder", () => {
  assert.equal(PUBLISHED_LADDER, PROFILE_LADDERS.balanced);
});

test("routing-off per skill: only that skill keeps the published order", () => {
  const resolved = resolvePresetProfile({ tierRouting: { skills: { "execute-phase": false } } });
  assert.deepEqual(resolved.commands["execute-phase"], PROFILE_LADDERS.economy.commands["execute-phase"]);
  // the rest still derives with routing on
  assert.deepEqual(resolved.commands["workflow-status"].model, freeChain());
});

test("routingEnabledFor: the opt-out matrix", () => {
  assert.equal(routingEnabledFor("log-session", undefined), true, "absent = on");
  assert.equal(routingEnabledFor("log-session", true), true);
  assert.equal(routingEnabledFor("log-session", false), false, "global off");
  assert.equal(routingEnabledFor("log-session", { enabled: false }), false);
  assert.equal(routingEnabledFor("log-session", { skills: { "log-session": false } }), false, "per-skill off");
  assert.equal(routingEnabledFor("execute-phase", { skills: { "log-session": false } }), true, "other skills unaffected");
  assert.equal(routingEnabledFor("log-session", { skills: { "log-session": false }, enabled: true }), false, "per-skill wins over global");
  assert.equal(routingEnabledFor("log-session", { skills: { "log-session": true }, enabled: false }), true, "per-skill on wins over global off");
});

test("task-class routing: strength-sensitive spawned tasks keep the profile ladder", () => {
  const route = resolveTaskRoute("review-axis", { tierRouting: true, profile: "balanced" });
  assert.deepEqual(route, PUBLISHED_LADDER.default);
});

test("task-class routing: a low-stakes spawned task resolves to the zero-credit chain routing-on", () => {
  const route = resolveTaskRoute("summarization", { tierRouting: true, profile: "balanced" });
  assert.deepEqual(route.model, freeChain());
});

test("task-class routing: routing-off gives a low-stakes task the profile ladder", () => {
  const route = resolveTaskRoute("summarization", { tierRouting: false, profile: "balanced" });
  assert.deepEqual(route, PUBLISHED_LADDER.default);
});

test("task-class routing: an unknown class resolves like the unclassified command", () => {
  assert.deepEqual(
    resolveTaskRoute("something-new", { tierRouting: false, profile: "economy" }),
    PROFILE_LADDERS.economy.default,
  );
});

test("the task-class catalog is closed data with boolean classifications", () => {
  for (const cls of ["summarization", "triage", "mechanical-logging", "review-axis", "audit-verdict", "planning", "conduction"]) {
    assert.ok(TASK_CLASSES[cls], `${cls} is classified`);
    assert.equal(typeof TASK_CLASSES[cls].strengthSensitive, "boolean");
  }
});
