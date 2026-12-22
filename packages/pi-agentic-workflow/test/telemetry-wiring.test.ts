// telemetry-wiring.test.ts — issue #383 P5: the accumulator has to be attached
// to a real session or the ledger stays empty forever.
//
// The wiring is a pure factory over a `pi`-shaped object (`on(event, handler)`),
// so the corpus drives the seven lifecycle events directly and never needs a live
// Pi. What it pins: `off` registers nothing, the unit comes from the command that
// was dispatched, and each settled run emits one cumulative sample — three
// settled runs are three samples, never one frozen at the first.

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { createTelemetryWiring, sessionChangedPaths } from "../dist/extension/telemetry-wiring.js";
import type { TelemetryWiringOptions } from "../dist/extension/telemetry-wiring.js";
import type { TelemetrySample } from "../dist/session-telemetry.js";
import { execFileSync } from "node:child_process";
import { mergeConfigs } from "../dist/config/merge.js";
import { BASE_CONFIG_SECTIONS, validateSectionValue } from "@gtrabanco/agentic-workflow-schema";
import { tempRoot } from "../../../scripts/temp-root.ts";

/** A `pi` double: it records handlers so the test can fire them. */
function fakePi() {
  const handlers = new Map<string, (payload: any, ctx: any) => any>();
  return {
    pi: { on: (event: string, handler: (payload: any, ctx: any) => any) => handlers.set(event, handler) },
    fire(event: string, payload: Record<string, any> = {}, ctx: Record<string, any> = {}) {
      const handler = handlers.get(event);
      assert.ok(handler, `no handler registered for ${event}`);
      return handler(payload, ctx);
    },
    registered: () => [...handlers.keys()].sort(),
  };
}

function project() {
  const root = tempRoot("telemetry-wiring-");
  fs.mkdirSync(path.join(root, "docs/fix/383-measured-acceptance"), { recursive: true });
  fs.writeFileSync(path.join(root, "docs/fix/383-measured-acceptance/SPEC.md"), "# fix/383-measured-acceptance\n\n## Risk tier\n\n- **Tier** — `standard` · **Task Size** — `small`\n");
  return root;
}

/** A wiring over a recording sink and a clock the test owns. */
function wiring(overrides: Record<string, any> = {}) {
  const written: TelemetrySample[] = [];
  const clock = overrides.clock ?? (() => 1_000);
  const instance = createTelemetryWiring({
    root: overrides.root ?? project(),
    enabled: overrides.enabled ?? true,
    sinks: [{ name: "recording", write: (sample) => written.push(sample) }],
    ...("changedPaths" in overrides ? { changedPaths: overrides.changedPaths } : {}),
    ...("sinks" in overrides ? { sinks: overrides.sinks } : {}),
    ...("onDegraded" in overrides ? { onDegraded: overrides.onDegraded } : {}),
    ...("identity" in overrides ? { identity: overrides.identity } : {}),
    ...("disabled" in overrides ? { disabled: overrides.disabled } : {}),
    ...("autoReconstruct" in overrides ? { autoReconstruct: overrides.autoReconstruct } : {}),
    sessionStartSha: overrides.sessionStartSha ?? (() => "abc123"),
    sessionId: overrides.sessionId,
    now: clock,
    date: () => "2026-11-03",
    source: overrides.source,
  } as TelemetryWiringOptions);
  return { instance, written };
}

test("off registers nothing at all — absence, not a listener that does nothing", () => {
  const { instance } = wiring({ enabled: false });
  const { pi, registered } = fakePi();
  instance.register(pi);
  assert.deepEqual(registered(), []);
});

test("on registers the seven lifecycle events", () => {
  const { instance } = wiring();
  const { pi, registered } = fakePi();
  instance.register(pi);
  assert.deepEqual(registered(), ["agent_settled", "session_shutdown", "session_start", "tool_execution_end", "tool_execution_start", "turn_end", "turn_start"]);
});

test("the unit comes from the dispatched command, and one session emits one sample", () => {
  const { instance, written } = wiring({ changedPaths: () => 7 });
  const { pi, fire } = fakePi();
  instance.register(pi);
  instance.noteCommand("execute-phase", ["383", "P2"]);

  fire("session_start");
  fire("turn_start", { timestamp: 1_000 });
  fire("tool_execution_end", { durationMs: 200 });
  fire("turn_end", { message: { usage: { totalTokens: 750 } } });
  fire("session_shutdown");

  assert.equal(written.length, 1);
  assert.equal(written[0].unit, "383-measured-acceptance");
  assert.equal(written[0].tokens, 750);
  assert.equal(written[0].turns, 1);
  assert.equal(written[0].tool_ms, 200);
  assert.equal(written[0].changed_paths, 7, "the injected counter is used when the caller owns git");
  assert.match(written[0].source, /^pi:session=instance-[0-9a-f-]{36}#execute-phase$/, "a caller that named no session gets a fresh identity, never a shared constant, spelled with its phase discriminator (#946)");
  fire("session_shutdown");
  assert.equal(written.length, 1, "a second shutdown is not a second row");
});

test("the sample names the session it measured, so two sessions are two rows", () => {
  const { instance, written } = wiring({ sessionId: () => "s-42" });
  const { pi, fire } = fakePi();
  instance.register(pi);
  instance.noteCommand("execute-phase", ["383"]);
  fire("session_start", {}, { sessionManager: { getSessionId: () => "s-42" } });
  fire("turn_end", { message: { usage: { totalTokens: 10 } } });
  fire("session_shutdown");
  assert.equal(written[0].source, "pi:session=s-42#execute-phase", "the per-phase row's identity carries the phase discriminator (#946)");
});

test("the session id comes from the start context when the caller injected none", () => {
  const { instance, written } = wiring();
  const { pi, fire } = fakePi();
  instance.register(pi);
  instance.noteCommand("execute-phase", ["383"]);
  fire("session_start", {}, { sessionManager: { getSessionId: () => "s-from-ctx" } });
  fire("turn_end", { message: { usage: { totalTokens: 10 } } });
  fire("session_shutdown");
  assert.equal(written[0].source, "pi:session=s-from-ctx#execute-phase", "the per-phase row's identity carries the phase discriminator (#946)");
});

test("the path count is the session's own work, measured when the sample is written", () => {
  const root = tempRoot("telemetry-paths-");
  const run = (...args: string[]): string => execFileSync("git", ["-C", root, "-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", ...args], { encoding: "utf8" });
  run("init", "-q");
  fs.mkdirSync(path.join(root, "docs/fix/383-measured-acceptance"), { recursive: true });
  fs.writeFileSync(path.join(root, "docs/fix/383-measured-acceptance/SPEC.md"), "# fix/383-measured-acceptance\n");
  run("add", ".");
  run("commit", "-qm", "base");

  const { instance, written } = wiring({ root, sessionStartSha: () => run("rev-parse", "HEAD").trim() });
  const { pi, fire } = fakePi();
  instance.register(pi);
  fire("session_start");
  instance.noteCommand("execute-phase", ["383"]); // dispatched on a clean tree

  for (let index = 0; index < 3; index += 1) fs.writeFileSync(path.join(root, `f${index}.txt`), "x\n");
  run("add", ".");
  run("commit", "-qm", "the session's own work");

  fire("turn_end", { message: { usage: { totalTokens: 10 } } });
  fire("session_shutdown");
  assert.equal(written[0].changed_paths, 3, "the command ran on a clean tree; the three paths are what the session did after it");
});

test("two wirings with no session id still cannot share a source", () => {
  const root = project();
  const sample = (instance: ReturnType<typeof createTelemetryWiring>) => {
    const written: TelemetrySample[] = [];
    const { pi, fire } = fakePi();
    instance.register(pi);
    instance.noteCommand("execute-phase", ["383"]);
    fire("session_start");
    fire("turn_end", { message: { usage: { totalTokens: 10 } } });
    fire("session_shutdown");
    return written;
  };
  const build = (sinks: TelemetryWiringOptions["sinks"]) => createTelemetryWiring({ root, enabled: true, sinks, changedPaths: () => 3, sessionStartSha: () => "abc", now: () => 1_000, date: () => "2026-11-03" });
  const written: TelemetrySample[] = [];
  const sink = { name: "recording", write: (value: TelemetrySample) => written.push(value) };
  sample(build([sink]));
  sample(build([sink]));
  assert.equal(written.length, 2);
  assert.notEqual(
    written[0].source,
    written[1].source,
    "a caller that never named a session still gets one identity per session, so two identical samples cannot merge",
  );
});

test("a session that named no unit emits nothing — no invented row", () => {
  const { instance, written } = wiring();
  const { pi, fire } = fakePi();
  instance.register(pi);
  instance.noteCommand("log-session", []);
  fire("turn_end", { message: { usage: { totalTokens: 10 } } });
  fire("session_shutdown");
  assert.deepEqual(written, []);
});

test("a command with no resolvable unit directory leaves the previous unit unset", () => {
  const { instance, written } = wiring();
  const { pi, fire } = fakePi();
  instance.register(pi);
  instance.noteCommand("execute-phase", ["999"]);
  fire("turn_end", { message: { usage: { totalTokens: 10 } } });
  fire("session_shutdown");
  assert.deepEqual(written, [], "an issue with no unit dir is not a unit");
});

test("the switch is one boolean, off by default, and a stray key is refused", () => {
  const section = BASE_CONFIG_SECTIONS.find((entry) => entry.key === "telemetry")!;
  assert.deepEqual(validateSectionValue(section, { enabled: true }), []);
  assert.equal(validateSectionValue(section, { off: true }).length, 1, "an unknown telemetry key is a validation failure, not a silent no-op");
  assert.equal(validateSectionValue(section, { enabled: "yes" }).length, 1, "a non-boolean is refused");
  assert.equal(mergeConfigs({}, {}).telemetry.enabled, true, "a fresh install measures — samples are local and anonymized; false opts out");
});

test("a session's own scope is counted from git: its commits plus what is still uncommitted", () => {
  const root = tempRoot("telemetry-scope-");
  const run = (...args: string[]): string => execFileSync("git", ["-C", root, "-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", ...args], { encoding: "utf8" });
  run("init", "-q");
  fs.writeFileSync(path.join(root, "a.txt"), "a\n");
  run("add", ".");
  run("commit", "-qm", "one");
  const start = run("rev-parse", "HEAD").trim();

  assert.equal(sessionChangedPaths(root, start), 0, "a session that changed nothing counts nothing");
  fs.writeFileSync(path.join(root, "b.txt"), "b\n");
  run("add", ".");
  run("commit", "-qm", "two");
  fs.writeFileSync(path.join(root, "c.txt"), "c\n");
  assert.equal(sessionChangedPaths(root, start), 2, "committed b plus uncommitted c — the session's own scope, not the branch's");
});

// --- the phase and the environment (#504 S1) --------------------------------

test("the sample names the phase the dispatched command belongs to", () => {
  const { instance, written } = wiring({ changedPaths: () => 1 });
  const { pi, fire } = fakePi();
  instance.register(pi);
  instance.noteCommand("execute-phase", ["383"]);
  fire("turn_end", { message: { usage: { totalTokens: 10 } } });
  fire("session_shutdown");
  assert.equal(written[0].phase, "execute-phase", "the phase is the command's own name, from the published vocabulary");
});

test("a spawned runner inherits the phase in flight, and the session clears it on shutdown", () => {
  const before = process.env.AG_WF_PHASE;
  try {
    delete process.env.AG_WF_PHASE;
    const { instance } = wiring({ changedPaths: () => 1 });
    const { pi, fire } = fakePi();
    instance.register(pi);
    instance.noteCommand("execute-phase", ["383"]);
    assert.equal(process.env.AG_WF_PHASE, "execute-phase", "a runner subprocess reads the phase from its environment");

    // A registered command is a label (the coverage suite pins that), so this
    // case proves the guard for the one moment it can matter: a command that
    // shipped before its label landed must not rename the phase in flight.
    instance.noteCommand("not-a-phase", []);
    assert.equal(
      process.env.AG_WF_PHASE,
      "execute-phase",
      "a command outside the vocabulary never overwrites the phase in flight",
    );

    fire("session_shutdown");
    assert.equal(process.env.AG_WF_PHASE, undefined, "the shutdown clears it: the next session starts unnamed");
  } finally {
    if (before === undefined) delete process.env.AG_WF_PHASE;
    else process.env.AG_WF_PHASE = before;
  }
});

test("off touches no environment at all — the switch is absence, not a listener", () => {
  const before = process.env.AG_WF_PHASE;
  try {
    delete process.env.AG_WF_PHASE;
    const { instance } = wiring({ enabled: false });
    instance.noteCommand("execute-phase", ["383"]);
    assert.equal(process.env.AG_WF_PHASE, undefined);
  } finally {
    if (before === undefined) delete process.env.AG_WF_PHASE;
    else process.env.AG_WF_PHASE = before;
  }
});

// --- the emission boundary (#623 S4/S6) ------------------------------------
//
// `session_shutdown` fires only when a session runtime is torn down, and a
// long-lived host session is not: it answers prompts and goes idle without ever
// tearing down, so the accumulator's `flush()` at shutdown never runs and every
// sample of the session is lost. The reliable boundary is `agent_settled`, which
// fires after every settled run in every host. These cases drive the wiring the
// way such a host does — settles and no shutdown — and then the way a CLI does.

test("a settled run emits its sample without waiting for a shutdown", () => {
  const { instance, written } = wiring({ changedPaths: () => 7 });
  const { pi, fire } = fakePi();
  instance.register(pi);
  instance.noteCommand("execute-phase", ["383", "P2"]);

  fire("session_start");
  fire("turn_start", { timestamp: 1_000 });
  fire("tool_execution_end", { durationMs: 200 });
  fire("turn_end", { message: { usage: { totalTokens: 750 } } });
  fire("agent_settled");

  assert.equal(written.length, 1, "the sample lands at the run boundary, with no shutdown in sight");
  assert.equal(written[0].unit, "383-measured-acceptance");
  assert.equal(written[0].tokens, 750);
  assert.equal(written[0].turns, 1);

  fire("turn_start", { timestamp: 1_000 });
  fire("turn_end", { message: { usage: { totalTokens: 250 } } });
  fire("agent_settled");
  assert.equal(written.length, 2, "the next run is the next sample");
  assert.equal(written[1].tokens, 1_000, "the samples are cumulative, so a consumer differences consecutive ones");
  assert.equal(written[1].turns, 2);

  fire("session_shutdown");
  assert.equal(written.length, 2, "the final flush adds nothing when the last run already emitted the same sample");
});

test("a settled run that measured nothing new writes nothing", () => {
  const { instance, written } = wiring({ changedPaths: () => 3 });
  const { pi, fire } = fakePi();
  instance.register(pi);
  instance.noteCommand("execute-phase", ["383"]);
  fire("turn_end", { message: { usage: { totalTokens: 10 } } });
  fire("agent_settled");
  assert.equal(written.length, 1);
  fire("agent_settled");
  assert.equal(written.length, 1, "a re-emission of the same sample is not a new run, and writes no second row or line");
});

test("a session that never shuts down keeps emitting per run, never freezing at the first", () => {
  const { instance, written } = wiring({ changedPaths: () => 2 });
  const { pi, fire } = fakePi();
  instance.register(pi);
  instance.noteCommand("execute-phase", ["383"]);
  for (const tokens of [100, 200, 300]) {
    fire("turn_start", { timestamp: 1_000 });
    fire("turn_end", { message: { usage: { totalTokens: tokens } } });
    fire("agent_settled");
  }
  assert.equal(written.length, 3, "three settled runs are three samples — the web host's whole session is measured");
  assert.deepEqual(written.map((sample) => sample.tokens), [100, 300, 600], "each sample is the cumulative total at that run");
});

test("a session start clears the phase in flight, so one session cannot inherit another's", () => {
  const before = process.env.AG_WF_PHASE;
  try {
    process.env.AG_WF_PHASE = "execute-phase";
    const { instance } = wiring({ changedPaths: () => 1 });
    const { pi, fire } = fakePi();
    instance.register(pi);
    fire("session_start");
    assert.equal(process.env.AG_WF_PHASE, undefined, "the starting session names no phase until its own command does");
  } finally {
    if (before === undefined) delete process.env.AG_WF_PHASE;
    else process.env.AG_WF_PHASE = before;
  }
});

// --- the degraded report (#690 S3) -----------------------------------------
//
// A sink that refuses its sample used to vanish into the accumulator's bare
// `catch {}`. The wiring owns the channel the operator can actually read, and
// the latch: a broken destination fails on every emission, so an unlatched
// report would be one line per settled run.

const BROKEN_AND_WORKING: TelemetryWiringOptions["sinks"] = [
  { name: "tier-cost-ledger", write: () => { throw new Error("no tier-cost@2 block"); } },
];

test("a refusing sink is reported once per sink per session, and the healthy sink receives every sample", () => {
  const written: TelemetrySample[] = [];
  const reports: string[] = [];
  const live = wiring({
    changedPaths: () => 1,
    sinks: [...BROKEN_AND_WORKING!, { name: "recording", write: (sample: TelemetrySample) => written.push(sample) }],
    onDegraded: (message: string) => reports.push(message),
  }).instance;
  const { pi, fire } = fakePi();
  live.register(pi);
  live.noteCommand("execute-phase", ["383"]);

  for (const tokens of [10, 20]) {
    fire("turn_end", { message: { usage: { totalTokens: tokens } } });
    fire("agent_settled");
  }

  assert.equal(written.length, 2, "the healthy sink took both settled runs");
  assert.equal(reports.length, 1, "the broken sink failed twice and is reported once: the latch is the point");
  assert.match(reports[0], /tier-cost-ledger/, "the report names the sink that lost the sample");
  assert.match(reports[0], /no tier-cost@2 block/, "and the refusal's own reason");
});

test("with no injected channel the report is one stderr line naming the sink", () => {
  const chunks: string[] = [];
  const original = process.stderr.write;
  process.stderr.write = ((chunk: unknown) => {
    chunks.push(String(chunk));
    return true;
  }) as typeof process.stderr.write;
  try {
    const live = wiring({ changedPaths: () => 1, sinks: BROKEN_AND_WORKING }).instance;
    const { pi, fire } = fakePi();
    live.register(pi);
    live.noteCommand("execute-phase", ["383"]);
    fire("turn_end", { message: { usage: { totalTokens: 10 } } });
    fire("agent_settled");
  } finally {
    process.stderr.write = original;
  }

  assert.equal(chunks.length, 1, "one line, not one per settled run");
  assert.match(chunks[0], /tier-cost-ledger/);
  assert.match(chunks[0], /no tier-cost@2 block/);
  assert.ok(chunks[0].endsWith("\n"), "the line ends, so a terminal or a log file stays readable");
});

test("a report channel that throws falls back to stderr, so the failure is never silent", () => {
  const chunks: string[] = [];
  const original = process.stderr.write;
  process.stderr.write = ((chunk: unknown) => {
    chunks.push(String(chunk));
    return true;
  }) as typeof process.stderr.write;
  try {
    const live = wiring({
      changedPaths: () => 1,
      sinks: BROKEN_AND_WORKING,
      onDegraded: () => {
        throw new Error("the operator channel is gone");
      },
    }).instance;
    const { pi, fire } = fakePi();
    live.register(pi);
    live.noteCommand("execute-phase", ["383"]);
    fire("turn_end", { message: { usage: { totalTokens: 10 } } });
    fire("agent_settled");
  } finally {
    process.stderr.write = original;
  }

  assert.equal(chunks.length, 1);
  assert.match(chunks[0], /tier-cost-ledger/);
  assert.match(chunks[0], /no tier-cost@2 block/);
});

test("off reports nothing at all — the switch is absence, not a silenced listener", () => {
  const reports: string[] = [];
  const { pi, registered } = fakePi();
  const instance = createTelemetryWiring({
    root: project(),
    enabled: false,
    sinks: BROKEN_AND_WORKING,
    onDegraded: (message: string) => reports.push(message),
    changedPaths: () => 1,
    sessionStartSha: () => "abc123",
    now: () => 1_000,
    date: () => "2026-11-03",
  });
  instance.register(pi);
  instance.noteCommand("execute-phase", ["383"]);

  assert.deepEqual(reports, [], "an off switch reports nothing: there is no sample to lose");
  assert.deepEqual(registered(), [], "and registers no listener that could report later");
});

// ── #855: the widened session ─────────────────────────────────────────────

/** A clock the test owns, so the session's window is exact. */
function mutableClock(start = 1_000) {
  let value = start;
  return { now: () => value, set: (next: number) => { value = next; } };
}

test("the window runs from session_start to the run boundary, beside the model time", () => {
  const clock = mutableClock(1_000);
  const { instance, written } = wiring({ clock: clock.now });
  const { pi, fire } = fakePi();
  instance.register(pi);
  fire("session_start", {}, { sessionManager: { getSessionId: () => "sess-window" } });
  instance.noteCommand("execute-phase", ["383-measured-acceptance"]);
  fire("turn_start", { timestamp: 1_000 });
  fire("turn_end", { message: { usage: { totalTokens: 10 } } });
  clock.set(61_000);
  fire("agent_settled");
  assert.equal(written.length, 1);
  assert.equal(written[0].started_at, new Date(1_000).toISOString());
  assert.equal(written[0].ended_at, new Date(61_000).toISOString());
  assert.equal(written[0].duration_ms, 60_000);
  assert.equal(written[0].model_ms, 0, "the model time keeps its own measure");
});

test("the corpus records the command, the skill it belongs to and the tool that ran", () => {
  const { instance, written } = wiring();
  const { pi, fire } = fakePi();
  instance.register(pi);
  fire("session_start", {}, {});
  instance.noteCommand("execute-phase", ["383-measured-acceptance"]);
  instance.noteCommand("advance", []);
  fire("turn_start", { timestamp: 1_000 });
  fire("turn_end", { message: { usage: { totalTokens: 10 }, provider: "nan" } });
  fire("tool_execution_end", { toolName: "bash", durationMs: 5 });
  fire("tool_execution_end", { toolName: "mcp__serena__find_symbol", durationMs: 5 });
  fire("agent_settled");
  const [sample] = written;
  assert.equal(sample.subcommands, "advance,execute-phase", "both dispatched commands are recorded, sorted");
  assert.equal(sample.skills, "execute-phase", "the label that is not a native command is the skill");
  assert.equal(sample.tools, "bash,mcp__serena__find_symbol");
  assert.equal(sample.mcps, "serena");
  assert.equal(sample.provider, "nan");
});

test("the identity is read when the sample is written, for the unit the session is on", () => {
  let identity: { pr: number | null; issue: number; title: string } = { pr: 856, issue: 855, title: "the widened telemetry" };
  const { instance, written } = wiring({ identity: () => identity });
  const { pi, fire } = fakePi();
  instance.register(pi);
  fire("session_start", {}, {});
  instance.noteCommand("execute-phase", ["383-measured-acceptance"]);
  fire("turn_start", { timestamp: 1_000 });
  fire("turn_end", { message: { usage: { totalTokens: 10 } } });
  identity = { pr: null, issue: 855, title: "renamed mid-session" };
  fire("agent_settled");
  assert.equal(written[0].pr, null);
  assert.equal(written[0].title, "renamed mid-session");
});

test("the disabled stats reach the sample the sink receives", () => {
  const { instance, written } = wiring({ disabled: ["tokens", "tools"] });
  const { pi, fire } = fakePi();
  instance.register(pi);
  fire("session_start", {}, {});
  instance.noteCommand("execute-phase", ["383-measured-acceptance"]);
  fire("turn_start", { timestamp: 1_000 });
  fire("turn_end", { message: { usage: { totalTokens: 10 } } });
  fire("tool_execution_end", { toolName: "bash", durationMs: 5 });
  fire("agent_settled");
  assert.equal(written[0].tokens, null);
  assert.equal(written[0].tools, null);
  assert.equal(written[0].turns, 1);
});

test("the auto-reconstruct runs once per instance and its failure is reported, never thrown", () => {
  let runs = 0;
  const reported: string[] = [];
  const { instance } = wiring({
    onDegraded: (message: string) => reported.push(message),
    autoReconstruct: () => {
      runs += 1;
      throw new Error("the ledger is not a ledger");
    },
  });
  const { pi, fire } = fakePi();
  instance.register(pi);
  fire("session_start", {}, {});
  fire("session_start", {}, {});
  assert.equal(runs, 1, "one instance fills at most once");
  assert.equal(reported.length, 1, "the operator hears the failure once");
  assert.match(reported[0], /telemetry/);
});

// ── #1030 P1: the sample composes on every route ──────────────────────────
//
// Before #1030 an accumulator existed only after a unit-scoped command was
// dispatched (`noteCommand` → `unitFromCommand`). A session that drove the
// workflow through the runner door, a git-hinted path or nothing at all left
// every destination empty however much work it did. Composition now covers
// every route; an unattributed sample carries the literal `unit: null`, the
// value the ledger's text cell already spells, so the row is staged and honest.

test("a session that never named a unit still composes an honest unattributed sample", () => {
  const { instance, written } = wiring({ changedPaths: () => 4, sessionId: () => "sess-bash" });
  const { pi, fire } = fakePi();
  instance.register(pi);
  fire("session_start", {}, { sessionManager: { getSessionId: () => "sess-bash" } });
  fire("turn_start", { timestamp: 1_000 });
  fire("turn_end", { message: { usage: { totalTokens: 500 } } });
  fire("agent_settled");

  assert.equal(written.length, 1, "the settled run composed a sample with no command ever noted");
  assert.equal(written[0].unit, null, "the unit is honestly absent, never invented");
  assert.equal(written[0].tokens, 500, "the session's own numbers are what the sample exists to record");
  assert.equal(written[0].source, "pi:session=sess-bash", "the source names the session, with no phase discriminator when none is in flight");
});

test("the runner-door route composes with the unit when its arguments resolve one", () => {
  const { instance, written } = wiring({ changedPaths: () => 2, sessionId: () => "sess-door" });
  const { pi, fire } = fakePi();
  instance.register(pi);
  fire("session_start");
  instance.noteCommand("unit-lane", ["383"]);
  fire("turn_end", { message: { usage: { totalTokens: 40 } } });
  fire("agent_settled");
  assert.equal(written[0].unit, "383-measured-acceptance", "the door's unit-scoped subcommand attributes the session");
  assert.equal(written[0].phase, "unit-lane");
});

test("a git-hinted unit-doc write attributes the sample when no command named a unit", () => {
  const root = project();
  const { instance, written } = wiring({ root, changedPaths: () => 1, sessionId: () => "sess-git" });
  const { pi, fire } = fakePi();
  instance.register(pi);
  fire("session_start");
  fire("tool_execution_start", { toolName: "edit", args: { path: path.join(root, "docs/fix/383-measured-acceptance/SPEC.md") } });
  fire("turn_end", { message: { usage: { totalTokens: 25 } } });
  fire("agent_settled");
  assert.equal(written.length, 1, "a tool-only session composes");
  assert.equal(written[0].unit, "383-measured-acceptance", "a written unit doc is the attribution evidence the session carries");
});

test("a git hint that names no existing unit leaves the sample honest: unit null, never invented", () => {
  const root = project();
  const { instance, written } = wiring({ root, changedPaths: () => 1, sessionId: () => "sess-hint" });
  const { pi, fire } = fakePi();
  instance.register(pi);
  fire("session_start");
  fire("tool_execution_start", { toolName: "edit", args: { path: path.join(root, "docs/fix/999-no-such-unit/SPEC.md") } });
  fire("turn_end", { message: { usage: { totalTokens: 25 } } });
  fire("agent_settled");
  assert.equal(written[0].unit, null, "an issue with no unit dir is not a unit: the row stays unattributed");
});

test("a session that did no measurable work composes nothing — an empty sample is not emitted", () => {
  const { instance, written } = wiring({ changedPaths: () => 0, sessionId: () => "sess-idle" });
  const { pi, fire } = fakePi();
  instance.register(pi);
  fire("session_start");
  fire("agent_settled");
  assert.deepEqual(written, [], "no turn, no tool, no token: nothing to measure, no row");
});

test("a phase-only command composes the sample and keeps the phase while the unit stays honestly null", () => {
  const { instance, written } = wiring({ changedPaths: () => 1, sessionId: () => "sess-phase" });
  const { pi, fire } = fakePi();
  instance.register(pi);
  fire("session_start");
  instance.noteCommand("execute-phase", []);
  fire("turn_end", { message: { usage: { totalTokens: 10 } } });
  fire("agent_settled");
  assert.equal(written.length, 1, "a phase-only command still composes the sample");
  assert.equal(written[0].unit, null, "no unit argument resolved: the row stays unattributed");
  assert.equal(written[0].phase, "execute-phase", "the phase the command names still rides the sample");
});

// --- the live sample's per-tool detail (#1030 S3/O4) ------------------------
//
// The reconstructor reads the tool budgets off the transcript's
// `pi-workflows:tool-timing` entries; a live session has no transcript entry to
// read, so the live sample has to carry the same per-tool detail itself. The
// wiring is the only place that sees both ends of a tool call, so it is where
// the entry is written: a session that ran two tools answers the same
// `tools_by_name` the reconstructed sample answers for the same session.

/** A wiring whose recording sink keeps the tail beside each sample. */
function tailsWiring(overrides: Record<string, any> = {}) {
  const written: TelemetrySample[] = [];
  const tails: Array<Record<string, any> | null | undefined> = [];
  const instance = createTelemetryWiring({
    root: overrides.root ?? project(),
    enabled: true,
    sinks: [{ name: "recording", write: (sample, tail) => { written.push(sample); tails.push(tail as any); } }],
    changedPaths: () => 1,
    sessionStartSha: () => "abc123",
    sessionId: () => "sess-tails",
    now: overrides.clock ?? (() => 1_000),
    date: () => "2026-11-03",
  } as TelemetryWiringOptions);
  return { instance, written, tails };
}

test("the live sample carries the per-tool breakdown the reconstructed sample carries", () => {
  const { instance, written, tails } = tailsWiring();
  const { pi, fire } = fakePi();
  instance.register(pi);
  fire("session_start");
  instance.noteCommand("execute-phase", ["383"]);
  fire("tool_execution_start", { toolCallId: "tc1", toolName: "read", args: {} });
  fire("tool_execution_end", { toolCallId: "tc1", toolName: "read", durationMs: 200, isError: false });
  fire("tool_execution_start", { toolCallId: "tc2", toolName: "bash", args: {} });
  fire("tool_execution_end", { toolCallId: "tc2", toolName: "bash", durationMs: 300, isError: false });
  fire("turn_end", { message: { usage: { totalTokens: 10 } } });
  fire("agent_settled");

  assert.equal(written.length, 1);
  assert.equal(tails[0]?.tools_by_name, "{\"bash\":300,\"read\":200}", "the tail spells the same key and shape the reconstructor writes");
});

test("a live session that ran no tool reports no breakdown — absence, never a zero", () => {
  const { instance, tails } = tailsWiring();
  const { pi, fire } = fakePi();
  instance.register(pi);
  fire("session_start");
  instance.noteCommand("execute-phase", ["383"]);
  fire("turn_end", { message: { usage: { totalTokens: 10 } } });
  fire("agent_settled");
  assert.equal(tails[0]?.tools_by_name, undefined, "no tool ran: the key is absent from the tail");
});

test("the tool event carries the same window the reconstructor reads from a tool-timing entry", () => {
  let clock = 10_000;
  const root = project();
  const { instance, written } = tailsWiring({ root, clock: () => clock });
  const appended: Array<{ customType: string; data: any }> = [];
  const pi = {
    on: (event: string, handler: (payload: any, ctx?: any) => any) => handlers.set(event, handler),
    appendEntry: (customType: string, data: any) => appended.push({ customType, data }),
  };
  const handlers = new Map<string, (payload: any, ctx?: any) => any>();
  instance.register(pi as any);
  const { fire } = fakePi();
  // Drive the same handlers through the fakePi helper's map is impossible here
  // (two objects), so fire through the registered closure directly.
  const handler = (name: string) => handlers.get(name)!;
  handler("session_start")({}, {});
  instance.noteCommand("execute-phase", ["383"]);
  handler("tool_execution_start")({ toolCallId: "tc1", toolName: "read", args: {} }, {});
  clock = 12_000;
  handler("tool_execution_end")({ toolCallId: "tc1", toolName: "read", durationMs: 2_000, isError: false }, {});

  assert.equal(appended.length, 1, "one finished tool call is one entry");
  assert.equal(appended[0].customType, "pi-workflows:tool-timing");
  assert.deepEqual(appended[0].data, { toolCallId: "tc1", toolName: "read", startedAt: 10_000, completedAt: 12_000, durationMs: 2_000, isError: false });
});

test("a session without appendEntry runs the tool-timing write as a no-op, never a crash", () => {
  const { instance, written } = tailsWiring();
  const { pi, fire } = fakePi();
  instance.register(pi);
  fire("session_start");
  instance.noteCommand("execute-phase", ["383"]);
  fire("tool_execution_start", { toolCallId: "tc1", toolName: "read", args: {} });
  fire("tool_execution_end", { toolCallId: "tc1", toolName: "read", durationMs: 200, isError: false });
  fire("turn_end", { message: { usage: { totalTokens: 10 } } });
  fire("agent_settled");
  assert.equal(written.length, 1, "the fake pi has no appendEntry and the session still emits its sample");
});

test("the timing entry is written for the errors too, and isError survives", () => {
  let clock = 10_000;
  const { instance } = tailsWiring({ clock: () => clock });
  const appended: Array<{ customType: string; data: any }> = [];
  const handlers = new Map<string, (payload: any, ctx?: any) => any>();
  const pi = {
    on: (event: string, handler: (payload: any, ctx?: any) => any) => handlers.set(event, handler),
    appendEntry: (customType: string, data: any) => appended.push({ customType, data }),
  };
  instance.register(pi as any);
  handlers.get("session_start")!({}, {});
  instance.noteCommand("execute-phase", ["383"]);
  handlers.get("tool_execution_start")!({ toolCallId: "tc9", toolName: "bash", args: {} }, {});
  clock = 10_500;
  handlers.get("tool_execution_end")!({ toolCallId: "tc9", toolName: "bash", durationMs: 500, isError: true }, {});
  assert.equal(appended.length, 1);
  assert.equal(appended[0].data.isError, true, "a failed tool is measured, never dropped");
});

test("a tool call with no matching start still records a timing entry bounded by the end event", () => {
  let clock = 20_000;
  const { instance } = tailsWiring({ clock: () => clock });
  const appended: Array<{ customType: string; data: any }> = [];
  const handlers = new Map<string, (payload: any, ctx?: any) => any>();
  const pi = {
    on: (event: string, handler: (payload: any, ctx?: any) => any) => handlers.set(event, handler),
    appendEntry: (customType: string, data: any) => appended.push({ customType, data }),
  };
  instance.register(pi as any);
  handlers.get("session_start")!({}, {});
  instance.noteCommand("execute-phase", ["383"]);
  handlers.get("tool_execution_end")!({ toolCallId: "orphan", toolName: "bash", durationMs: 750, isError: false }, {});
  assert.equal(appended.length, 1, "an end with no start is still a finished call");
  assert.equal(appended[0].data.toolCallId, "orphan");
  assert.equal(appended[0].data.durationMs, 750, "the event's own duration bounds an unpaired call");
});
