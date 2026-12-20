// test-obligation: protects=packages/pi-agentic-workflow/src/session-titles.ts,packages/pi-agentic-workflow/src/extension/session-titles-wiring.ts obligations=contract,failure-path,boundary
// session-titles.test.ts — the session name follows the work (issue #857).
//
// The defect this closes is the raw skill XML a session list shows when a
// workflow command is the session's first prompt: `<skill name="batch-scheduler"
// location="…">…</skill>` becomes the name because nothing ever named the
// session. Pi's own display-name API (`pi.setSessionName`) is the mechanism, so
// every case below is a pure function or a `pi`-shaped double — no live session,
// no model call, and therefore no token cost (S4).
//
// The precedence rules are the ones worth pinning:
//
//  - a name the operator (or another namer) already set is never overwritten;
//  - a name that *is* the raw skill block — the failure this unit exists to
//    remove — is repaired, whoever wrote it;
//  - once this extension owns the title, each lane step refreshes it, so the
//    session list shows progress instead of a stale first step.

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  MAX_TITLE_LENGTH,
  SKILL_TITLE_PREFIX,
  isSkillBlockTitle,
  parseSessionTitle,
  parseSkillInvocation,
  repairSkillBlockTitle,
  titleForInvocation,
  unitIdOf,
} from "../dist/session-titles.js";
import { registerSessionTitles } from "../dist/extension/session-titles-wiring.js";

/** The prompt Pi builds from `/skill:<name> <args>` (agent-session.js). */
function skillPrompt(name: string, args: string = "", body: string = "Do the thing."): string {
  const block = `<skill name="${name}" location="/skills/${name}/SKILL.md">\nReferences are relative to /skills/${name}.\n\n${body}\n</skill>`;
  return args === "" ? block : `${block}\n\n${args}`;
}

/** A Pi-shaped double: the events this wiring registers, and a live name. */
function piDouble(initialName: string | undefined) {
  const handlers = new Map<string, Array<(payload: any) => any>>();
  const set: string[] = [];
  let name = initialName;
  return {
    handlers,
    set,
    name: () => name,
    setSessionName(next: string) {
      set.push(next);
      name = next;
      for (const handler of handlers.get("session_info_changed") ?? []) handler({ type: "session_info_changed", name: next });
    },
    getSessionName: () => name,
    on(event: string, handler: (payload: any) => any) {
      const list = handlers.get(event) ?? [];
      list.push(handler);
      handlers.set(event, list);
    },
    emit(event: string, payload: Record<string, any>) {
      for (const handler of handlers.get(event) ?? []) handler({ type: event, ...payload });
    },
  };
}

// --- the prompt's skill block ------------------------------------------------

test("an expanded skill prompt names the skill and carries its arguments", () => {
  assert.deepEqual(parseSkillInvocation(skillPrompt("batch-scheduler", "--json")), {
    name: "batch-scheduler",
    args: "--json",
  });
  assert.deepEqual(parseSkillInvocation(skillPrompt("unit-lane", "857-session-titles")), {
    name: "unit-lane",
    args: "857-session-titles",
  });
});

test("a prompt with no skill block is not a skill invocation", () => {
  assert.equal(parseSkillInvocation("fix the failing test"), null);
  assert.equal(parseSkillInvocation(""), null);
  assert.equal(parseSkillInvocation("`<skill name=\"x\" location=\"y\">` quoted in prose"), null);
});

// --- the unit and the step ---------------------------------------------------

test("a unit slug is read from the lane's own argument grammar", () => {
  assert.equal(unitIdOf("857-session-titles"), "857-session-titles");
  assert.equal(unitIdOf("857-session-titles P2 --force"), "857-session-titles");
  assert.equal(unitIdOf("--retriage 857-session-titles"), "857-session-titles");
});

test("an issue-number argument names the unit it opens", () => {
  assert.equal(unitIdOf("--from-issue 857"), "#857");
  assert.equal(unitIdOf("--fix 857"), "#857");
  assert.equal(unitIdOf("--from-issue"), undefined);
});

test("a bare idea argument names no unit", () => {
  assert.equal(unitIdOf('"add a session title"'), undefined);
  assert.equal(unitIdOf(""), undefined);
});

// --- the title ---------------------------------------------------------------

test("a skill invocation titles the session after the skill, never its XML", () => {
  const result = titleForInvocation({ name: "batch-scheduler", args: "" }, {});
  assert.equal(result.title, `${SKILL_TITLE_PREFIX}batch-scheduler`);
  assert.equal(result.state.skill, "batch-scheduler");
});

test("unit-lane opens the lane at `starting`", () => {
  const result = titleForInvocation({ name: "unit-lane", args: "857-session-titles" }, {});
  assert.equal(result.title, "unit-lane 857-session-titles: starting");
  assert.deepEqual(result.state, { unit: "857-session-titles", step: "starting", skill: "unit-lane" });
});

test("a lane re-entry for the same unit reports the planning step", () => {
  const opened = titleForInvocation({ name: "unit-lane", args: "857-session-titles" }, {});
  const again = titleForInvocation({ name: "unit-lane", args: "857-session-titles --retriage" }, opened.state);
  assert.equal(again.title, "unit-lane 857-session-titles: plan");
  assert.equal(again.state.step, "plan");
});

test("execute-phase names the phase it implements", () => {
  const opened = titleForInvocation({ name: "unit-lane", args: "857-session-titles" }, {});
  const phase = titleForInvocation({ name: "execute-phase", args: "857-session-titles P2 --force" }, opened.state);
  assert.equal(phase.title, "unit-lane 857-session-titles: implementing phase 2");
  assert.equal(phase.state.unit, "857-session-titles");
});

test("execute-phase without a phase argument still reports implementation", () => {
  const opened = titleForInvocation({ name: "unit-lane", args: "857-session-titles" }, {});
  const phase = titleForInvocation({ name: "execute-phase", args: "857-session-titles" }, opened.state);
  assert.equal(phase.title, "unit-lane 857-session-titles: implementing");
});

test("the review step keeps the lane's unit", () => {
  const opened = titleForInvocation({ name: "unit-lane", args: "857-session-titles" }, {});
  const review = titleForInvocation({ name: "review-change", args: "packages/pi-agentic-workflow" }, opened.state);
  assert.equal(review.title, "unit-lane 857-session-titles: review");
});

test("a lane step with no unit context stays a plain skill title", () => {
  assert.equal(titleForInvocation({ name: "review-change", args: "src/" }, {}).title, `${SKILL_TITLE_PREFIX}review-change`);
  assert.equal(titleForInvocation({ name: "execute-phase", args: "P2" }, {}).title, `${SKILL_TITLE_PREFIX}execute-phase`);
});

test("an over-long title is clipped to the display budget", () => {
  const { title } = titleForInvocation({ name: "x".repeat(MAX_TITLE_LENGTH * 2), args: "" }, {});
  assert.ok(title.length <= MAX_TITLE_LENGTH, `${title.length} > ${MAX_TITLE_LENGTH}`);
  assert.match(title, /^Skill: /u);
});

test("an over-long lane title keeps its unit and step whole", () => {
  const slug = "854-batch-scheduler-serialize-file-overlap";
  const { title } = titleForInvocation({ name: "execute-phase", args: `${slug} P2` }, {});
  assert.ok(title.endsWith(": implementing phase 2"), title);
  assert.deepEqual(parseSessionTitle(title), { unit: slug, step: "implementing phase 2", skill: null });
});

// --- the repair --------------------------------------------------------------

test("a session name that is the raw skill XML is recognised and repaired", () => {
  const raw = skillPrompt("batch-scheduler");
  assert.equal(isSkillBlockTitle(raw), true);
  assert.equal(repairSkillBlockTitle(raw), `${SKILL_TITLE_PREFIX}batch-scheduler`);
});

test("a readable session name is not mistaken for the defect", () => {
  assert.equal(isSkillBlockTitle("Skill: batch-scheduler"), false);
  assert.equal(isSkillBlockTitle("unit-lane 857-session-titles: review"), false);
  assert.equal(isSkillBlockTitle("My own session"), false);
  assert.equal(repairSkillBlockTitle("My own session"), undefined);
});

// --- resuming a session ------------------------------------------------------

test("a stored lane title restores the unit and the step", () => {
  assert.deepEqual(parseSessionTitle("unit-lane 857-session-titles: implementing phase 2"), {
    unit: "857-session-titles",
    step: "implementing phase 2",
    skill: null,
  });
  assert.deepEqual(parseSessionTitle("Skill: batch-scheduler"), { unit: null, step: null, skill: "batch-scheduler" });
  assert.equal(parseSessionTitle("My own session"), null);
});

// --- the wiring --------------------------------------------------------------

test("before_agent_start names the session after the invoked skill", () => {
  const pi = piDouble(undefined);
  registerSessionTitles(pi);
  pi.emit("before_agent_start", { messageType: "user", prompt: skillPrompt("batch-scheduler") });
  assert.deepEqual(pi.set, [`${SKILL_TITLE_PREFIX}batch-scheduler`]);
});

test("a name the extension did not set is never overwritten", () => {
  const pi = piDouble("My own session");
  registerSessionTitles(pi);
  pi.emit("before_agent_start", { messageType: "user", prompt: skillPrompt("batch-scheduler") });
  assert.deepEqual(pi.set, []);
  assert.equal(pi.name(), "My own session");
});

test("once the extension owns the title, each lane step refreshes it", () => {
  const pi = piDouble(undefined);
  registerSessionTitles(pi);
  pi.emit("before_agent_start", { messageType: "user", prompt: skillPrompt("unit-lane", "857-session-titles") });
  pi.emit("before_agent_start", { messageType: "user", prompt: skillPrompt("execute-phase", "857-session-titles P2") });
  assert.deepEqual(pi.set, [
    "unit-lane 857-session-titles: starting",
    "unit-lane 857-session-titles: implementing phase 2",
  ]);
});

test("a foreign name written after the extension owns the title does not stop the next step", () => {
  const pi = piDouble(undefined);
  registerSessionTitles(pi);
  pi.emit("before_agent_start", { messageType: "user", prompt: skillPrompt("unit-lane", "857-session-titles") });
  pi.setSessionName("A model's own title");
  pi.emit("before_agent_start", { messageType: "user", prompt: skillPrompt("review-change", "src/") });
  assert.equal(pi.name(), "unit-lane 857-session-titles: review");
});

test("a session name that is the raw skill XML is repaired, whoever wrote it", () => {
  const pi = piDouble(undefined);
  registerSessionTitles(pi);
  pi.emit("session_info_changed", { name: skillPrompt("batch-scheduler") });
  assert.deepEqual(pi.set, [`${SKILL_TITLE_PREFIX}batch-scheduler`]);
});

test("repairing its own title is not a loop", () => {
  const pi = piDouble(undefined);
  registerSessionTitles(pi);
  pi.emit("before_agent_start", { messageType: "user", prompt: skillPrompt("batch-scheduler") });
  assert.deepEqual(pi.set, [`${SKILL_TITLE_PREFIX}batch-scheduler`], "one set, and no reaction to its own change");
});

test("a resumed session keeps its unit from the stored title", () => {
  const pi = piDouble("unit-lane 857-session-titles: implementing phase 2");
  registerSessionTitles(pi);
  pi.emit("session_start", { reason: "resume" });
  pi.emit("before_agent_start", { messageType: "user", prompt: skillPrompt("review-change", "src/") });
  assert.equal(pi.name(), "unit-lane 857-session-titles: review");
});

test("a prompt that names no skill changes nothing", () => {
  const pi = piDouble(undefined);
  registerSessionTitles(pi);
  pi.emit("before_agent_start", { messageType: "user", prompt: "just fix the test" });
  pi.emit("before_agent_start", { messageType: "custom", message: { customType: "x" } });
  assert.deepEqual(pi.set, []);
});

test("a host without the naming API registers no listener", () => {
  const registrations: string[] = [];
  registerSessionTitles({ on: (event) => registrations.push(event) });
  assert.deepEqual(registrations, []);
});

// --- the external-verify correction corpus (2026-12-07) ----------------------
// B2, A3, A6, A4 of docs/features/857-session-titles/external-verify.md —
// extracted as failing checks before the fixes (frozen-failure corpus).

test("a raw-XML overwrite restores the title this wiring already composed", () => {
  const pi = piDouble(undefined);
  registerSessionTitles(pi);
  pi.emit("before_agent_start", { messageType: "user", prompt: skillPrompt("unit-lane", "857-session-titles") });
  pi.emit("before_agent_start", { messageType: "user", prompt: skillPrompt("execute-phase", "857-session-titles P2") });
  pi.setSessionName(skillPrompt("audit-pr"));
  assert.equal(pi.name(), "unit-lane 857-session-titles: implementing phase 2");
});

test("a prompt that quotes a block without leading with it is not an invocation", () => {
  const quoted = 'What does this mean?\n<skill name="foo" location="/skills/foo/SKILL.md">\nbody\n</skill>\nThanks';
  assert.equal(parseSkillInvocation(quoted), null);
});

test("a readable name that merely contains a skill tag is not the defect", () => {
  const name = 'My notes about <skill name="batch-scheduler" location="x"> docs';
  assert.equal(isSkillBlockTitle(name), false);
  assert.equal(repairSkillBlockTitle(name), undefined);
});
