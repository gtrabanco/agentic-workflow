// tier-routing.test.mjs — the NaN preset's tier policy and its profile
// catalog (issue #388 amendments 1 + 2; re-cut by fix #873; re-cut again by
// feature #942 for the 2026-12.2 fleet, the `max` posture, the explicit
// thinking ladder and the unlimited tail; re-cut a third time by fix #1004 on
// the 2026-12-15 model-capability golden-fixture evidence).
//
// Billing facts are data (`NAN_MODELS`); a profile's ladders are data too
// (`PROFILE_LADDERS`). Since fix #873 the provider bills from one shared credit
// pool: a model either costs nothing ever (`free`, the no-counter cluster) or
// draws from that pool (`paid`). There is no per-model allowance, so no `quota`
// tier exists.
//
// The rules this suite owns (feature #942):
//   1. **Every chain ends on a no-counter model.** An alternative rung that is
//      itself paid offers nothing once the pool is empty — it 402s with the
//      rest — so the last rung is always `free`.
//   2. **Thinking is declared, never inherited.** Every route names a level the
//      chain's models all support; `inherit` is gone from the data.
//   3. **The reviewer never shares the executor's family** and the planner never
//      shares the implementer's. The preset satisfies both by construction; the
//      assertions below are the decorrelation's pin.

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
const ids = (route) => route.model.map(idOf);

/** The three unlimited no-counter models, in catalog order. */
const UNLIMITED = ["qwen4-35b-a3b", "qwen3.6", "gemma4"];

/** The 15 models the provider's rate table prices and the fleet records. */
const CREDIT = [
  "deepseek-v4-flash",
  "glm5.3-flash",
  "qwen3.8-flash",
  "mimo-v2.6-flash",
  "glm5.3",
  "glm5.4",
  "kimi-k3.1-pro",
  "claude-opus-5-5",
  "qwen3.8-max",
  "qwen4-max",
  "deepseek-v4-pro",
  "hy4",
  "hy4-flash",
  "claude-haiku-5-5",
  "claude-sonnet-5-5",
];

/** The one no-counter model every free route leads with (owner decision). */
const FREE_HEAD = "qwen4-35b-a3b";

const EXECUTION = ["execute-phase"];
const FOLD = ["fold-findings"];
const JUDGMENT = ["audit-pr", "product-audit", "unit-lane", "review-change"];
const MECHANICAL = ["audit-docs", "log-session", "workflow-status", "discover-repository-state", "resolve-repository-state"];
const CHEAP = ["triage-issue", "batch-scheduler"];
const everyRoute = (ladder) => [ladder.default, ...Object.values(ladder.commands)];
const chainOf = (profile, skill) => PROFILE_LADDERS[profile].commands[skill];

test("billing facts: every chat model the recorded fleet carries declares a tier", () => {
  assert.deepEqual(Object.keys(NAN_MODELS).sort(), [...UNLIMITED, ...CREDIT].sort(), "the tier map is the recorded fleet");
  assert.equal(Object.keys(NAN_MODELS).length, 18, "18 recorded members: the 3 no-counter plus the 15 priced ones");
  for (const id of UNLIMITED) assert.equal(NAN_MODELS[id], "free", `${id} has no counter and costs no credits, ever`);
  for (const id of CREDIT) assert.equal(NAN_MODELS[id], "paid", `${id} draws from the one shared credit pool`);
  assert.ok(!Object.values(NAN_MODELS).includes("quota"), "the per-model allowance tier is gone with the pool model");
});

test("the zero-credit chain is derived from the billed tier map, in catalog order", () => {
  const expected = Object.entries(NAN_MODELS)
    .filter(([, t]) => t === "free")
    .map(([m]) => ref(m));
  assert.deepEqual(freeChain(), expected);
  assert.deepEqual(freeChain(), UNLIMITED.map(ref), "the no-counter chain keeps its catalog order");
});

test("profile catalog: the five postures are declared, and balanced is the default", () => {
  assert.deepEqual([...PROFILES], ["max", "quality", "balanced", "economy", "no-credits-continue-working"]);
  assert.equal(DEFAULT_PROFILE, "balanced", "an absent selection resolves the mainstream posture");
  assert.equal(PUBLISHED_LADDER, PROFILE_LADDERS.balanced, "and the published reference ladder is the same data");
});

test("every profile publishes a ladder for every routed command, within the 1-4 rung bound", () => {
  assert.equal(ROUTED_COMMANDS.length, 14, "the routed skill set, batch planner included");
  assert.ok(ROUTED_COMMANDS.includes("batch-scheduler"), "the parallel planner is routed, not inherited");
  assert.ok(!ROUTED_COMMANDS.includes("advance"), "/advance dispatches; it rides the unclassified route");
  for (const name of PROFILES) {
    const ladder = PROFILE_LADDERS[name];
    assert.deepEqual(Object.keys(ladder.commands).sort(), [...ROUTED_COMMANDS].sort(), `${name} publishes a complete ladder`);
    for (const [skill, route] of Object.entries(ladder.commands)) {
      assert.ok(route.model.length >= 1 && route.model.length <= 4, `${name}/${skill} carries a 1-4 chain`);
      for (const modelRef of route.model) {
        assert.ok(modelRef.startsWith(`${PROVIDER}/`), `${name}/${skill} routes only ${PROVIDER} models`);
        assert.ok(NAN_MODELS[idOf(modelRef)] !== undefined, `${name}/${skill} rung ${idOf(modelRef)} is a published catalog model`);
      }
    }
  }
});

// ── Rule 1: the unlimited tail ───────────────────────────────────────────

test("every published chain ends on a no-counter model", () => {
  for (const name of PROFILES) {
    for (const route of everyRoute(PROFILE_LADDERS[name])) {
      const tail = ids(route).at(-1);
      assert.equal(NAN_MODELS[tail], "free", `${name}/${ids(route).join(">")}: a paid tail 402s with the pool it was meant to escape`);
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

test("the cheap rows are one no-counter model, and the unclassified route is the same", () => {
  for (const name of PROFILES) {
    for (const skill of CHEAP) {
      assert.deepEqual(chainOf(name, skill).model, [ref(FREE_HEAD)], `${name}/${skill}: a lookup runs on the strongest free model alone`);
    }
    assert.deepEqual(PROFILE_LADDERS[name].default.model, [ref(FREE_HEAD)], `${name}/default: unclassified work is free work`);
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

test("the thinking scheme follows the row class", () => {
  const expected = { judgment: "high", execution: "medium", cheap: "off", mechanical: "off" };
  for (const name of PROFILES) {
    const buysReasoning = name === "max";
    for (const skill of JUDGMENT) {
      if (name === "no-credits-continue-working") continue;
      assert.equal(chainOf(name, skill).thinking, expected.judgment, `${name}/${skill}: judgment reasons hard`);
    }
    for (const skill of EXECUTION) {
      const level = buysReasoning ? "high" : expected.execution;
      assert.equal(chainOf(name, skill).thinking, level, `${name}/${skill}: execution ${level}`);
    }
    for (const skill of FOLD) {
      assert.equal(chainOf(name, skill).thinking, expected.judgment, `${name}/${skill}: a repair reasons hard in every posture`);
    }
    for (const skill of [...CHEAP, ...MECHANICAL]) {
      assert.equal(chainOf(name, skill).thinking, expected.cheap, `${name}/${skill}: a lookup reasons not at all`);
    }
    assert.equal(PROFILE_LADDERS[name].default.thinking, expected.cheap, `${name}/default: off`);
  }
  for (const skill of JUDGMENT) {
    assert.equal(chainOf("no-credits-continue-working", skill).thinking, "high", `the degraded posture keeps its judgment level (free models still reason)`);
  }
});

// ── Rule 3: family decorrelation ─────────────────────────────────────────

test("quality: deepseek-1214 executes, GLM plans and reviews, kimi is the escape executor", () => {
  // fix #1004 (A2): the 1214 snapshot behind the deepseek-v4-flash id passed the
  // executor fixture fully, so it heads `quality`'s execution rows; kimi is the
  // second rung (the best independently measured terminal model), glm5.4 the
  // planner/review head on price evidence, and glm5.3 takes no rung anywhere.
  const QUALITY_EXECUTION = ["deepseek-v4-flash", "kimi-k3.1-pro", "glm5.4", "qwen4-35b-a3b"];
  for (const skill of [...EXECUTION, ...FOLD]) {
    assert.deepEqual(ids(chainOf("quality", skill)), QUALITY_EXECUTION, `${skill}: the measured executor leads, kimi is the escape rung`);
  }
  for (const skill of JUDGMENT) {
    assert.deepEqual(
      ids(chainOf("quality", skill)),
      ["glm5.4", "kimi-k3.1-pro", "qwen4-35b-a3b"],
      `${skill}: the reviewer/planner is GLM 5.4, never the executor's DeepSeek family`,
    );
  }
  assert.deepEqual(
    ids(chainOf("quality", "init-workspace")),
    ["glm5.3-flash", "glm5.4", "qwen4-35b-a3b"],
    "init-workspace keeps the GLM flash head and drops the retired glm5.3 rung",
  );
  assert.equal(chainOf("quality", "execute-phase").thinking, "medium", "implementation runs at the declared medium level");
  assert.equal(chainOf("quality", "fold-findings").thinking, "high", "a repair reasons hard");
});

test("glm5.3 takes no rung in any posture, and its successor and flash sibling hold the slots", () => {
  const glm53 = /^glm5\.3$/u;
  for (const name of PROFILES) {
    for (const route of everyRoute(PROFILE_LADDERS[name])) {
      for (const modelRef of ids(route)) {
        assert.ok(!glm53.test(modelRef), `${name}: glm5.3 was dominated on price and capability claims and lost every rung`);
      }
    }
  }
  const routed = Object.values(PROFILE_LADDERS).flatMap((ladder) => everyRoute(ladder).flatMap(ids));
  assert.ok(routed.includes("glm5.4"), "glm5.4 is the price-led planner and judgment rung");
  assert.ok(routed.includes("glm5.3-flash"), "glm5.3-flash keeps its fast-tier slots");
  assert.equal(NAN_MODELS["glm5.3"], "paid", "glm5.3 stays a billed member of the recorded fleet");
});

test("balanced and economy: the executor is DeepSeek, the reviewer/planner is never DeepSeek", () => {
  for (const name of ["balanced", "economy"]) {
    for (const skill of [...EXECUTION, ...FOLD]) {
      assert.equal(idOf(chainOf(name, skill).model[0]), "deepseek-v4-flash", `${name}/${skill}: the measured implementer leads`);
    }
    for (const skill of ["unit-lane", "init-workspace", "review-change", "product-audit", "audit-pr"]) {
      assert.equal(idOf(chainOf(name, skill).model[0]), "glm5.3-flash", `${name}/${skill}: the planning/review lead is GLM, a different family`);
    }
  }
  assert.equal(
    idOf(chainOf("balanced", "audit-pr").model[0]),
    "glm5.3-flash",
    "balanced's merge gate leads with the planner family (the declared same-family exception)",
  );
  // fix #1004 (A3): the smoke-validated glm5.3-flash leads economy's merge gate
  // too; mimo-v2.6-flash stays second (it was never smoked).
  assert.deepEqual(
    ids(chainOf("economy", "audit-pr")),
    ["glm5.3-flash", "mimo-v2.6-flash", "deepseek-v4-flash", "qwen4-35b-a3b"],
    "economy's merge gate leads the measured reviewer and keeps the independent Xiaomi rung behind it",
  );
});

test("max: kimi executes, GLM plans, and opus is the third execution rung with its review rows intact", () => {
  const MAX_EXECUTION = ["kimi-k3.1-pro", "glm5.4", "claude-opus-5-5", "qwen4-35b-a3b"];
  for (const skill of [...EXECUTION, ...FOLD]) {
    assert.deepEqual(ids(chainOf("max", skill)), MAX_EXECUTION, `${skill}: opus is demoted off the executor head`);
    assert.equal(chainOf("max", skill).thinking, "high", `${skill}: max buys reasoning on execution`);
  }
  for (const skill of ["audit-pr", "product-audit", "review-change"]) {
    assert.deepEqual(
      ids(chainOf("max", skill)),
      ["kimi-k3.1-pro", "glm5.4", "claude-opus-5-5", "qwen4-35b-a3b"],
      `${skill}: the review row is unchanged — opus stays reachable as its last paid rung`,
    );
    assert.notEqual(idOf(chainOf("max", skill).model[0]), "claude-opus-5-5", `${skill}: the author's own model never reviews it`);
  }
  assert.deepEqual(ids(chainOf("max", "unit-lane")), ["glm5.4", "kimi-k3.1-pro", "qwen4-35b-a3b"], "planning is GLM 5.4, never the executor's family");
  assert.equal(idOf(chainOf("max", "init-workspace").model[0]), "glm5.4", "setup plans on GLM 5.4");
});

// ── The fleet's routing decisions ────────────────────────────────────────

test("the December models are routed exactly where the evidence supports them", () => {
  const routed = Object.values(PROFILE_LADDERS).flatMap((ladder) => everyRoute(ladder).flatMap(ids));
  assert.ok(routed.includes("glm5.4"), "glm5.4 is the price-led planner and judgment rung");
  assert.ok(routed.includes("claude-opus-5-5"), "opus keeps its review rungs and the third execution rung in max");
  for (const blocked of ["claude-sonnet-5-5", "claude-haiku-5-5", "gpt-6.1-sol", "gpt-6.1-terra", "gpt-6-astra"]) {
    assert.ok(!routed.includes(blocked), `${blocked}: held out of every ladder by the 2026-12.2 verdict`);
  }
  // Recorded members without a rung: the fleet answers for them, the ladders do not.
  for (const member of ["claude-haiku-5-5", "claude-sonnet-5-5", "glm5.3"]) {
    assert.equal(NAN_MODELS[member], "paid", `${member} stays a billed member of the recorded fleet`);
    assert.ok(!routed.includes(member), `${member} takes no rung`);
  }
  for (const unrouted of ["qwen4-max", "qwen3.8-max", "deepseek-v4-pro", "qwen3.8-flash", "hy4"]) {
    assert.ok(!routed.includes(unrouted), `${unrouted} stays a catalog member without a rung`);
  }
});

test("no ladder offers a more expensive paid alternative where a cheaper one is preferred", () => {
  for (const name of PROFILES) {
    for (const route of everyRoute(PROFILE_LADDERS[name])) {
      assert.ok(!ids(route).includes("deepseek-v4-pro"), `${name}: the pro tier is not an escalation rung`);
    }
  }
});

test("hy4-flash and mimo keep their capacity/reviewer roles", () => {
  assert.deepEqual(ids(chainOf("balanced", "execute-phase")), ["deepseek-v4-flash", "hy4-flash", "glm5.3-flash", "qwen4-35b-a3b"], "the capacity alternate sits right behind the identical-tariff first rung");
  assert.ok(ids(chainOf("economy", "audit-pr")).includes("mimo-v2.6-flash"), "mimo reviews economy's merge gate");
});

// ── Derivation and resolution ────────────────────────────────────────────

test("demotion set: the mechanical one-way passes demote, the repository-state pair included", () => {
  assert.deepEqual([...ROUTING_DEMOTE_COMMANDS].sort(), [
    "audit-docs",
    "discover-repository-state",
    "log-session",
    "resolve-repository-state",
    "workflow-status",
  ]);
});

test("the repository-state rows are mechanical: the unlimited chain, thinking off, in every posture", () => {
  // fix #1004 (S15): both passes read evidence and write one contract-shaped
  // ledger (repository-state@1) — judged by `runner repository-state`, never a
  // code edit or a design verdict — so they ride the no-counter chain like the
  // other mechanical rows.
  for (const name of PROFILES) {
    for (const skill of ["discover-repository-state", "resolve-repository-state"]) {
      assert.deepEqual(chainOf(name, skill).model, freeChain(), `${name}/${skill}: the mechanical pass rides the no-counter chain`);
      assert.equal(chainOf(name, skill).thinking, "off", `${name}/${skill}: and it does not reason`);
    }
  }
  assert.ok(ROUTING_DEMOTE_COMMANDS.includes("discover-repository-state"), "routing-on demotes the discovery pass");
  assert.ok(ROUTING_DEMOTE_COMMANDS.includes("resolve-repository-state"), "routing-on demotes the contradiction resolver");
  assert.ok(!EXECUTION.includes("discover-repository-state"), "the discovery pass is not an execution row any more");
  assert.ok(!EXECUTION.includes("resolve-repository-state"), "the resolver is not an execution row any more");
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

test("default resolution (no config at all) is the balanced ladder with routing on", () => {
  const resolved = resolvePresetProfile({});
  for (const skill of ROUTING_DEMOTE_COMMANDS) {
    assert.deepEqual(resolved.commands[skill].model, freeChain(), `${skill} rides the zero-credit chain`);
  }
  assert.deepEqual(resolved.commands["audit-pr"], PROFILE_LADDERS.balanced.commands["audit-pr"]);
  assert.deepEqual(resolved.commands["execute-phase"], PROFILE_LADDERS.balanced.commands["execute-phase"]);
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
  assert.deepEqual(resolvePresetProfile({ tierRouting: false, profile: "balanced" }), PUBLISHED_LADDER);
  assert.deepEqual(resolvePresetProfile({ tierRouting: { enabled: false }, profile: "balanced" }), PUBLISHED_LADDER);
});

test("routing-off per skill: only that skill keeps the published order", () => {
  const resolved = resolvePresetProfile({ tierRouting: { skills: { "execute-phase": false } } });
  assert.deepEqual(resolved.commands["execute-phase"], PROFILE_LADDERS.balanced.commands["execute-phase"]);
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

// ── Spawned task classes ─────────────────────────────────────────────────

test("task-class routing: a strength-sensitive spawned task resolves its command row", () => {
  assert.deepEqual(resolveTaskRoute("review-axis", { tierRouting: true, profile: "balanced" }), PROFILE_LADDERS.balanced.commands["review-change"]);
  assert.deepEqual(resolveTaskRoute("audit-verdict", { profile: "quality" }), PROFILE_LADDERS.quality.commands["audit-pr"]);
  assert.deepEqual(resolveTaskRoute("planning", { profile: "max" }), PROFILE_LADDERS.max.commands["unit-lane"]);
});

test("task-class routing: a low-stakes spawned task rides the unclassified route, routing on or off", () => {
  for (const tierRouting of [true, false, undefined]) {
    const route = resolveTaskRoute("summarization", { tierRouting, profile: "balanced" });
    assert.deepEqual(route, PROFILE_LADDERS.balanced.default, `routing ${tierRouting}: low-stakes work is free work`);
    assert.equal(route.thinking, "off", "and it does not reason");
  }
});

test("task-class routing: an unknown class resolves like the unclassified route", () => {
  assert.deepEqual(resolveTaskRoute("something-new", { profile: "economy" }), PROFILE_LADDERS.economy.default);
});

test("the task-class catalog is closed data with boolean classifications and their command rows", () => {
  for (const cls of ["summarization", "triage", "mechanical-logging", "review-axis", "audit-verdict", "planning", "conduction"]) {
    assert.ok(TASK_CLASSES[cls], `${cls} is classified`);
    assert.equal(typeof TASK_CLASSES[cls].strengthSensitive, "boolean");
  }
  for (const [cls, entry] of Object.entries(TASK_CLASSES)) {
    if (!entry.strengthSensitive) {
      assert.equal(entry.command, undefined, `${cls}: a low-stakes class names no command`);
      continue;
    }
    assert.ok(ROUTED_COMMANDS.includes(entry.command), `${cls}: a strength-sensitive class names a routed command`);
    assert.notEqual(entry.command, "triage-issue", `${cls}: never a cheap row`);
  }
});
