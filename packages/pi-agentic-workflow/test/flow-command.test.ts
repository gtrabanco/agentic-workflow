// flow-command.test.ts — the two lane entries: `/flow` and `/draft` (issue #669)
//
// What this suite owns: the extension registers both names as first-class
// commands (no SKILL.md, no catalogue entry), `/draft` always sends
// `--stop-after plan` and drops `--yes`, the driver's halt is printed instead of
// dispatched, and a proceeding answer hands the driver's `next:` line to the
// router verbatim. The runner invocation is injected, so the suite owns argv,
// cwd and exit status.

import { test } from "node:test";
import assert from "node:assert/strict";
import { resolve } from "node:path";

import { createExtension } from "../dist/extension/factory.js";
import { DRAFT_COMMAND, FLOW_COMMAND, driverArgs, parseDecision, registerFlowCommands } from "../dist/extension/flow-command.js";
import { ADVANCE_COMMAND, SETTINGS_COMMAND } from "@gtrabanco/pi-core/routing/types";
import { modelRef } from "./helpers/session.ts";

/** A registrar double that records every name Pi was handed. */
function recorder() {
  const registered = new Map<string, any>();
  return {
    registered,
    registrar: { registerCommand: (name: string, options: any) => registered.set(name, options) } as never,
  };
}

const CTX: any = {
  cwd: "/fixture/repo",
  model: modelRef("anthropic/claude-sonnet-4-5"),
  isIdle: () => true,
  isProjectTrusted: () => true,
  notify: () => {},
  find: () => undefined,
  hasConfiguredAuth: () => false,
};

/** The driver's printed block, as `agentic-workflow flow` writes it. */
const proceeding = [
  "FLOW — 901-flow-fixture",
  "unit: 901-flow-fixture",
  "unit-type: feature",
  "next-step: implement",
  "next: /execute-phase 901-flow-fixture P1 (tier: cheap)",
  "stop: none",
  "session: phase-per-turn",
].join("\n");

const halted = [
  "FLOW — 901-flow-fixture",
  "unit: 901-flow-fixture",
  "next-step: halt",
  "next: /flow 901-flow-fixture",
  "stop: after-plan (rule: tier-high)",
  "session: phase-per-turn",
  "",
  "APPROVAL — 901-flow-fixture",
  "unit: 901-flow-fixture",
  "plan: 2 phases — P1, P2",
  "continue: /flow 901-flow-fixture",
].join("\n");

/** One registered handler over an injected runner and dispatch. */
function harness({ status = 0, stdout = proceeding, stderr = "" }: { status?: number; stdout?: string; stderr?: string } = {}) {
  const { registered, registrar } = recorder();
  const spawns: any[] = [];
  const dispatched: any[] = [];
  registerFlowCommands(registrar, {
    launch: async (args: string[]) => ({ source: "test", program: "bun", argv: ["bun", "agentic-workflow", ...args] }),
    run: (request: any) => {
      spawns.push(request);
      return { status, stdout, stderr };
    },
    dispatch: async (command: string) => {
      dispatched.push(command);
      return true;
    },
  } as never);
  return { registered, spawns, dispatched };
}

test("the extension registers /flow and /draft beside the other native commands", () => {
  const { registered, registrar } = recorder();
  createExtension({
    registrar,
    surface: () => ({ sendUserMessage: () => {}, setModel: async () => true, getThinkingLevel: () => "medium", setThinkingLevel: () => {} }),
    skillsDir: resolve(import.meta.dirname, "..", "skills"),
    agentDir: "/fixture/agent",
    hint: { pending: () => false, acknowledge: () => true },
    settings: () => undefined,
  });
  assert.ok(registered.has(FLOW_COMMAND), "/flow is registered");
  assert.ok(registered.has(DRAFT_COMMAND), "/draft is registered");
  assert.ok(registered.has(ADVANCE_COMMAND), "the unattended conductor is still registered");
  assert.ok(registered.has(SETTINGS_COMMAND), "the settings console is still registered");
  assert.equal(FLOW_COMMAND, "flow");
  assert.equal(DRAFT_COMMAND, "draft");
});

test("the driver arguments: draft forces --stop-after plan and drops --yes", () => {
  assert.deepEqual(driverArgs("draft", "901-flow-fixture"), ["--stop-after", "plan", "901-flow-fixture"]);
  assert.deepEqual(driverArgs("draft", "901-flow-fixture --yes"), ["--stop-after", "plan", "901-flow-fixture"]);
  assert.deepEqual(driverArgs("draft", "901-flow-fixture --yes --retriage"), ["--stop-after", "plan", "901-flow-fixture", "--retriage"]);
  assert.deepEqual(driverArgs("flow", "901-flow-fixture --yes"), ["901-flow-fixture", "--yes"]);
  assert.deepEqual(driverArgs("flow", ""), []);
});

test("the decision parser reads the driver's block, not a paraphrase of it", () => {
  assert.deepEqual(parseDecision(proceeding), {
    next: "/execute-phase 901-flow-fixture P1 (tier: cheap)",
    nextStep: "implement",
    stop: "none",
    session: "phase-per-turn",
  });
  assert.deepEqual(parseDecision(halted)!.stop, "after-plan (rule: tier-high)");
  assert.equal(parseDecision(""), null, "an empty answer decides nothing");
});

test("a proceeding answer hands the driver's next line to the router verbatim", async () => {
  const { registered, spawns, dispatched } = harness();
  await registered.get(FLOW_COMMAND).handler("901-flow-fixture", CTX);
  assert.deepEqual(spawns[0].argv.slice(1), ["flow", "901-flow-fixture"], "the runner runs the flow subcommand for the unit");
  assert.deepEqual(dispatched, ["/execute-phase 901-flow-fixture P1 (tier: cheap)"]);
});

test("a halt prints the block and dispatches nothing", async () => {
  const notices: any[] = [];
  const { registered, dispatched } = harness({ stdout: halted });
  await registered.get(FLOW_COMMAND).handler("901-flow-fixture", { ...CTX, notify: (message: any, kind: any) => notices.push({ message, kind }) });
  assert.deepEqual(dispatched, [], "a stop is never dispatched past");
  assert.ok(notices.some((entry) => entry.message.includes("APPROVAL — 901-flow-fixture")), "the approval block is what the operator reads");
});

test("/draft never dispatches a step past the plan, whatever the driver answers", async () => {
  const { registered, dispatched } = harness({ stdout: proceeding });
  await registered.get(DRAFT_COMMAND).handler("901-flow-fixture", CTX);
  assert.deepEqual(dispatched, [], "an implement answer is not a draft's to run");
});

test("/draft dispatches the planning step it was handed", async () => {
  const planning = proceeding.replace("next-step: implement", "next-step: plan").replace("next: /execute-phase 901-flow-fixture P1 (tier: cheap)", "next: /unit-lane 901-flow-fixture");
  const { registered, spawns, dispatched } = harness({ stdout: planning });
  await registered.get(DRAFT_COMMAND).handler("901-flow-fixture", CTX);
  assert.deepEqual(spawns[0].argv.slice(1), ["flow", "--stop-after", "plan", "901-flow-fixture"], "the draft entry is the explicit stop");
  assert.deepEqual(dispatched, ["/unit-lane 901-flow-fixture"]);
});

test("a driver refusal is reported as an error and dispatches nothing", async () => {
  const notices: any[] = [];
  const { registered, dispatched } = harness({ status: 1, stdout: "", stderr: "FLOW REFUSAL — unknown unit: 999-nope\n" });
  await registered.get(FLOW_COMMAND).handler("999-nope", { ...CTX, notify: (message: any, kind: any) => notices.push({ message, kind }) });
  assert.deepEqual(dispatched, []);
  assert.ok(notices.some((entry) => entry.kind === "error" && entry.message.includes("FLOW REFUSAL — unknown unit")), "the refusal is surfaced verbatim");
});

// issue #757 bootstrap (O5): the door is a mirror of the driver's block — a
// parsed bootstrap decision dispatches the router's lane command verbatim, the
// same shape a folder-resolved unit's answer takes, and a refusal surfaces by
// name. The field values mirror the driver's own `renderBootstrap` body.
const bootstrapBlock = (token: string, command: string, readSet: string[]) => [
  `FLOW — ${token}`,
  `unit: ${token}`,
  "planned: no",
  "stop: none",
  "next-step: plan",
  `next: ${command}`,
  `read-set (${readSet.length}):`,
  ...(readSet.length === 0 ? ["  (none)"] : readSet.map((entry: string) => `  ${entry}`)),
  `receipt: route=plan-from-issue · step=plan · tier=unset · continuation=/flow ${token}`,
].join("\n");

test("a bootstrap decision hands the router's lane command over verbatim, both bridges", async () => {
  const cases = [
    ["752", "/unit-lane --from-issue 752", ["docs/ROADMAP.md"]],
    ["663", "/unit-lane --fix 663", ["docs/fix/README.md"]],
  ];
  for (const [token, command, readSet] of cases as Array<[string, string, string[]]>) {
    const { registered, spawns, dispatched } = harness({ stdout: bootstrapBlock(token, command, readSet) });
    await registered.get(FLOW_COMMAND).handler(token, CTX);
    assert.deepEqual(spawns[0].argv.slice(1), ["flow", token], `the runner runs the flow subcommand for the tracked issue ${token}`);
    assert.deepEqual(dispatched, [command], `the router's own command is dispatched byte-for-byte for ${token}`);
  }
});

test("/draft dispatches the planning hand-off a bootstrap names", async () => {
  const { registered, spawns, dispatched } = harness({ stdout: bootstrapBlock("752", "/unit-lane --from-issue 752", ["docs/ROADMAP.md"]) });
  await registered.get(DRAFT_COMMAND).handler("752", CTX);
  assert.deepEqual(spawns[0].argv.slice(1), ["flow", "--stop-after", "plan", "752"], "the draft entry still composes its explicit stop");
  assert.deepEqual(dispatched, ["/unit-lane --from-issue 752"], "the router's lane command, verbatim — no stop invented at bootstrap");
});

test("a bootstrap refusal surfaces by name and dispatches nothing, both doors", async () => {
  for (const entry of [FLOW_COMMAND, DRAFT_COMMAND]) {
    const notices: any[] = [];
    const { registered, dispatched } = harness({ status: 1, stdout: "", stderr: "FLOW REFUSAL — unknown unit: 999999\n" });
    await registered.get(entry).handler("999999", { ...CTX, notify: (message: any, kind: any) => notices.push({ message, kind }) });
    assert.deepEqual(dispatched, [], `nothing dispatched for /${entry}`);
    assert.ok(notices.some((notice) => notice.kind === "error" && notice.message.includes("FLOW REFUSAL — unknown unit: 999999")), `the refusal is surfaced by name for /${entry}`);
  }
});

// external-verify A2 (2026-11-28): the guard judges the operator's own tokens,
// so the draft's forced `--stop-after plan` can never mask a missing unit.
test("a door without a unit is refused by the door, before the runner runs", async () => {
  const cases = [
    [FLOW_COMMAND, ""],
    [DRAFT_COMMAND, ""],
    [DRAFT_COMMAND, "--yes"],
    [DRAFT_COMMAND, "--stop-after design"],
  ];
  for (const [entry, args] of cases) {
    const notices: any[] = [];
    const { registered, spawns, dispatched } = harness();
    await registered.get(entry).handler(args, { ...CTX, notify: (message: any, kind: any) => notices.push({ message, kind }) });
    assert.equal(spawns.length, 0, `no runner launch for /${entry} with '${args}' (got ${spawns.length})`);
    assert.deepEqual(dispatched, [], `nothing dispatched for /${entry} with '${args}'`);
    assert.ok(
      notices.some((entry) => entry.kind === "warning" && entry.message.includes("needs a unit")),
      `the door warns 'needs a unit' for /${entry} '${args}'`,
    );
  }
});

// ---------------------------------------------------------------------------
// Issue #766 (P1, red-first): the /flow door's loop-trip contract. The trip
// binds on the composed mode the driver's block already carries
// (flow-session-modes@1 — no flag, no new field, D3): a single-session unit's
// /flow invocation dispatches the handed step, re-senses with a fresh driver
// run over disk state (D2), and keeps going until a stop rule, a
// non-advancing settle (the D4 convergence cap — the shape a needs-input halt
// takes on the auto path) or an error. Every other mode keeps today's
// stop-at-hand-off contract, /draft never trips (D6), and the driver's
// re-sense owns continuation under /flow (D7).
// ---------------------------------------------------------------------------

const TRIP_UNIT = "901-flow-fixture";

/** Distinct fingerprints: two different senses must never look like one state. */
const FP_P1 = "11111111111111111111111111111111";
const FP_P2 = "22222222222222222222222222222222";
const FP_GATE = "33333333333333333333333333333333";
const FP_PLAN = "44444444444444444444444444444444";
const P1_HAND = `/execute-phase ${TRIP_UNIT} P1 (tier: cheap)`;
const P2_HAND = `/execute-phase ${TRIP_UNIT} P2 (tier: strong)`;

/**
 * The driver's block, field-for-field as `renderFlow` orders it (the shape the
 * trip reads: `stop`, `session`, `next`, `fingerprint`). An entry that is not a
 * string is a scripted failure: the run exits with its status and stderr.
 */
function flowBlock({ step, next, stop = "none", session = "single-session", fingerprint, stopAfter = "none", planned = "yes", approval = false }: Record<string, any>) {
  const block = [
    `FLOW — ${TRIP_UNIT}`,
    `unit: ${TRIP_UNIT}`,
    "unit-type: feature",
    "scope: small",
    "tier: standard",
    `planned: ${planned}`,
    "steps: research, design, plan, implement, tests, evidence, review, docs, release",
    "skipped: none",
    "retriage: no",
    `stop-after: ${stopAfter}`,
    `stop: ${stop}`,
    `next-step: ${step}`,
    `next: ${next ?? `/flow ${TRIP_UNIT}`}`,
    `session: ${session}`,
    "read-set (2):",
    `  docs/features/${TRIP_UNIT}/SPEC.md`,
    `  docs/features/${TRIP_UNIT}/decisions.md`,
    `receipt: route=execute · step=${step} · tier=cheap · continuation=/flow ${TRIP_UNIT}`,
    `fingerprint: ${fingerprint}`,
  ].join("\n");
  if (!approval) return block;
  return `${block}\n\n${[
    `APPROVAL — ${TRIP_UNIT}`,
    `unit: ${TRIP_UNIT}`,
    "plan: 2 phases — P1, P2",
    "tiers: implement: cheap, tests: strong",
    "unlocks: implement, tests",
    "tier: standard",
    `session: ${session}`,
    `continue: /flow ${TRIP_UNIT}`,
  ].join("\n")}`;
}

/**
 * The trip harness over the same injected seams: block `at` is the answer run
 * number `at` gave, so every spawn advances the script. Sensing past the
 * schedule is a named refusal — an over-sensing loop can never pass by
 * accident, and an over-dispatching one shows in `dispatched`.
 */
function tripHarness({ blocks, dispatchOutcome }: any = {}) {
  const { registered, registrar } = recorder();
  const spawns: any[] = [];
  const dispatched: any[] = [];
  const notices: any[] = [];
  const ctx = { ...CTX, notify: (message: any, kind: any) => notices.push({ message, kind }) };
  registerFlowCommands(registrar, {
    launch: async (args: string[]) => ({ source: "test", program: "bun", argv: ["bun", "agentic-workflow", ...args] }),
    run: (request) => {
      const answer = blocks?.[spawns.length];
      spawns.push(request);
      if (answer === undefined) {
        return { status: 1, stdout: "", stderr: `FLOW REFUSAL — the trip oversensed its ${blocks?.length ?? 0} scripted block(s)\n` };
      }
      if (typeof answer === "string") return { status: 0, stdout: `${answer}\n`, stderr: "" };
      return { status: answer.status ?? 1, stdout: answer.stdout ?? "", stderr: answer.stderr ?? "" };
    },
    dispatch: async (command) => {
      dispatched.push(command);
      return dispatchOutcome ?? true;
    },
  });
  return { registered, spawns, dispatched, notices, ctx };
}

test("the composed mode owns the loop: a phase-per-turn unit dispatches its one step and re-senses nothing (AC2)", async () => {
  const { registered, spawns, dispatched } = tripHarness({
    blocks: [flowBlock({ step: "implement", next: P1_HAND, session: "phase-per-turn", fingerprint: FP_P1 })],
  });
  await registered.get(FLOW_COMMAND).handler(TRIP_UNIT, CTX);
  assert.equal(spawns.length, 1, "one driver run — the owner re-invokes for the next phase");
  assert.deepEqual(dispatched, [P1_HAND]);
});

test("the composed mode owns the loop: an orchestrate unit dispatches its one step and re-senses nothing (AC3)", async () => {
  const { registered, spawns, dispatched } = tripHarness({
    blocks: [flowBlock({ step: "implement", next: P1_HAND, session: "orchestrate", fingerprint: FP_P1 })],
  });
  await registered.get(FLOW_COMMAND).handler(TRIP_UNIT, CTX);
  assert.equal(spawns.length, 1, "one driver run — the owner re-invokes for the next step");
  assert.deepEqual(dispatched, [P1_HAND]);
});

test("the composed mode owns the loop: a relay unit dispatches its one step and re-senses nothing (AC4)", async () => {
  const { registered, spawns, dispatched } = tripHarness({
    blocks: [flowBlock({ step: "implement", next: P1_HAND, session: "relay", fingerprint: FP_P1 })],
  });
  await registered.get(FLOW_COMMAND).handler(TRIP_UNIT, CTX);
  assert.equal(spawns.length, 1, "one driver run — the Relay packet owns continuity");
  assert.deepEqual(dispatched, [P1_HAND]);
});

test("a single-session unit flows hand after hand to its done gate inside one invocation, every settle re-sensed (AC1)", async () => {
  const { registered, spawns, dispatched, ctx } = tripHarness({
    blocks: [
      flowBlock({ step: "implement", next: P1_HAND, fingerprint: FP_P1 }),
      flowBlock({ step: "implement", next: P2_HAND, fingerprint: FP_P2 }),
      flowBlock({ step: "done", next: "/audit-pr", fingerprint: FP_GATE }),
      // The merge gate settles without advancing the route: the same close-out
      // hand comes back, and the cap — not a second /audit-pr — ends the trip.
      flowBlock({ step: "done", next: "/audit-pr", fingerprint: FP_GATE }),
    ],
  });
  await registered.get(FLOW_COMMAND).handler(TRIP_UNIT, ctx);
  assert.equal(spawns.length, 4, "one sense per dispatch plus the re-hand of the gate");
  assert.deepEqual(dispatched, [P1_HAND, P2_HAND, "/audit-pr"], "each progress hand dispatched, the merge gate once");
});

test("a single-session trip re-senses after each settle: the step count pins one sense per hand", async () => {
  const { registered, spawns, dispatched, ctx } = tripHarness({
    blocks: [
      flowBlock({ step: "implement", next: P1_HAND, fingerprint: FP_P1 }),
      flowBlock({ step: "done", next: "/audit-pr", fingerprint: FP_GATE }),
      flowBlock({ step: "done", next: "/audit-pr", fingerprint: FP_GATE }),
    ],
  });
  await registered.get(FLOW_COMMAND).handler(TRIP_UNIT, ctx);
  assert.deepEqual(dispatched, [P1_HAND, "/audit-pr"], "both hands dispatched in order inside the one invocation");
  assert.equal(spawns.length, 3, "the intra-trip re-sense happened: 3 driver runs for 2 hands");
});

test("AC5 explicit: a typed --stop-after plan halts the trip the moment the unit is planned — the loop never cancels it", async () => {
  const { registered, spawns, dispatched, notices, ctx } = tripHarness({
    blocks: [
      flowBlock({ step: "plan", next: `/unit-lane ${TRIP_UNIT}`, stopAfter: "plan", planned: "no", fingerprint: FP_PLAN }),
      flowBlock({ step: "halt", stop: "after-plan (rule: explicit)", stopAfter: "plan", fingerprint: FP_GATE, approval: true }),
    ],
  });
  await registered.get(FLOW_COMMAND).handler(`${TRIP_UNIT} --stop-after plan`, ctx);
  assert.deepEqual(dispatched, [`/unit-lane ${TRIP_UNIT}`], "the planning hand still dispatched");
  assert.equal(spawns.length, 2, "the trip re-sensed after the planning settle and stopped");
  assert.ok(notices.some((entry) => entry.kind === "info" && entry.message.includes("APPROVAL — 901-flow-fixture")), "the halt block is what the operator reads");
});

test("AC5 tier-high: a mid-trip re-sense that fires the recorded tier stop halts the trip (no --yes, so nothing cancels it)", async () => {
  const { registered, spawns, dispatched, notices, ctx } = tripHarness({
    blocks: [
      flowBlock({ step: "implement", next: P1_HAND, fingerprint: FP_P1 }),
      flowBlock({ step: "halt", next: `/flow ${TRIP_UNIT}`, stop: "after-plan (rule: tier-high)", session: "phase-per-turn", fingerprint: FP_P2, approval: true }),
    ],
  });
  await registered.get(FLOW_COMMAND).handler(TRIP_UNIT, ctx);
  assert.deepEqual(dispatched, [P1_HAND], "the hand before the stop dispatched once");
  assert.equal(spawns.length, 2, "the trip halted at the re-sense, never past it");
  assert.ok(notices.some((entry) => entry.kind === "info" && entry.message.includes("(rule: tier-high)")), "the stop's own rule is printed");
});

test("AC5 decision-required: a mid-trip re-sense that routes to a decision halt dispatches nothing past it", async () => {
  const { registered, spawns, dispatched, notices, ctx } = tripHarness({
    blocks: [
      flowBlock({ step: "implement", next: P1_HAND, fingerprint: FP_P1 }),
      flowBlock({ step: "halt", next: "decision required — stop and surface to the user", stop: "decision-required (rule: decision-required)", fingerprint: FP_P2, approval: true }),
    ],
  });
  await registered.get(FLOW_COMMAND).handler(TRIP_UNIT, ctx);
  assert.deepEqual(dispatched, [P1_HAND], "the decision never dispatched as a command");
  assert.equal(spawns.length, 2, "the trip halted at the re-sense");
  assert.ok(notices.some((entry) => entry.kind === "info" && entry.message.includes("decision-required")), "the halt surfaced the decision route");
});

test("AC5 needs-input (the D4 cap): a settle that does not advance the state re-hands the same step, and the trip halts — never a silent loop", async () => {
  const { registered, spawns, dispatched, notices, ctx } = tripHarness({
    blocks: [
      flowBlock({ step: "implement", next: P1_HAND, fingerprint: FP_P1 }),
      flowBlock({ step: "implement", next: P1_HAND, fingerprint: FP_P1 }),
    ],
  });
  await registered.get(FLOW_COMMAND).handler(TRIP_UNIT, ctx);
  assert.deepEqual(dispatched, [P1_HAND], "the re-handed step dispatched zero times");
  assert.equal(spawns.length, 2, "the cap halted at the identical re-sense");
  assert.ok(
    notices.some((entry) => entry.kind === "warning" && entry.message.includes("did not advance") && entry.message.includes(P1_HAND)),
    "the non-advancing settle is reported by name — the operator sees the re-handed step",
  );
});

test("the cap never loops silently: three identical senses still end after the first halt (O10)", async () => {
  const { registered, spawns, dispatched, ctx } = tripHarness({
    blocks: [
      flowBlock({ step: "implement", next: P1_HAND, fingerprint: FP_P1 }),
      flowBlock({ step: "implement", next: P1_HAND, fingerprint: FP_P1 }),
      flowBlock({ step: "implement", next: P1_HAND, fingerprint: FP_P1 }),
    ],
  });
  await registered.get(FLOW_COMMAND).handler(TRIP_UNIT, ctx);
  assert.equal(spawns.length, 2, "no third sense — the halt happened at the second identical one");
  assert.deepEqual(dispatched, [P1_HAND], "exactly one dispatch across the whole invocation");
});

test("AC5 error: a mid-trip driver refusal surfaces verbatim and ends the trip without a next sense", async () => {
  const { registered, spawns, dispatched, notices, ctx } = tripHarness({
    blocks: [
      flowBlock({ step: "implement", next: P1_HAND, fingerprint: FP_P1 }),
      { status: 1, stderr: `FLOW REFUSAL — unknown unit: ${TRIP_UNIT}\n` },
    ],
  });
  await registered.get(FLOW_COMMAND).handler(TRIP_UNIT, ctx);
  assert.deepEqual(dispatched, [P1_HAND], "the refusal is never dispatched past");
  assert.equal(spawns.length, 2, "the refusal ended the trip at its own re-sense");
  assert.ok(
    notices.some((entry) => entry.kind === "error" && entry.message.includes(`FLOW REFUSAL — unknown unit: ${TRIP_UNIT}`)),
    "the refusal is surfaced verbatim",
  );
});

test("AC5 error: a refused dispatch settles the trip — the routing refusal is never re-sensed over", async () => {
  const { registered, spawns, dispatched, ctx } = tripHarness({
    blocks: [flowBlock({ step: "implement", next: P1_HAND, fingerprint: FP_P1 })],
    dispatchOutcome: { status: "refused", reason: "unknown-command", message: `no route for ${P1_HAND}` },
  });
  await registered.get(FLOW_COMMAND).handler(TRIP_UNIT, ctx);
  assert.deepEqual(dispatched, [P1_HAND]);
  assert.equal(spawns.length, 1, "nothing re-sensed over a turn that refused to run");
});

test("D6 door split: /draft is never tripped — its single-session unit dispatches the plan it was handed and stops", async () => {
  const { registered, spawns, dispatched } = tripHarness({
    blocks: [flowBlock({ step: "plan", next: `/unit-lane ${TRIP_UNIT}`, stopAfter: "plan", planned: "no", session: "single-session", fingerprint: FP_PLAN })],
  });
  await registered.get(DRAFT_COMMAND).handler(TRIP_UNIT, CTX);
  assert.equal(spawns.length, 1, "one driver run — a draft's own stop is its whole contract");
  assert.deepEqual(dispatched, [`/unit-lane ${TRIP_UNIT}`]);
});
