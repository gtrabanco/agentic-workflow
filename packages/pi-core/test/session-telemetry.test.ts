// session-telemetry.test.ts — issue #383 (S4, S4a, S4b): the session
// accumulator that turns pi's own numbers into one unit sample.
//
// The corpus is the four failure shapes the accumulator exists to prevent:
// counting a session span as work, counting a hung tool as model time, emitting
// two samples for one settled run — a later run boundary owns the next sample —
// and letting one broken sink cost the others their row. Every case injects the
// clock, so nothing here depends on how long the suite takes.

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { TELEMETRY_PHASE_SOURCE_DISCRIMINATOR, TELEMETRY_SAMPLE_FIELDS } from "@gtrabanco/agentic-workflow-schema";

import { createSessionTelemetry, phaseFromCommand, unitFromCommand } from "@gtrabanco/pi-core/session-telemetry";
import type { TelemetrySample, TelemetrySinkFailure } from "@gtrabanco/pi-core/session-telemetry";

/** The non-null sample a flush/emit answered; a null there is a suite failure. */
function sampleOf(result: TelemetrySample | null): TelemetrySample {
  assert.notEqual(result, null, "the accumulator answered a sample");
  return result as TelemetrySample;
}
import { readFileSync } from "node:fs";
import { tempRoot } from "../../../scripts/temp-root.ts";

/** A clock the test owns, in milliseconds. */
function clockAt(start = 0) {
  let value = start;
  return {
    now: () => value,
    set: (next: number) => {
      value = next;
    },
    advance: (by: number) => {
      value += by;
    },
  };
}

const DATE = "2026-11-03";

/** An accumulator with one recording sink, over a clock the caller owns. */
function accumulator(overrides: Record<string, any> = {}) {
  const clock = overrides.clock ?? clockAt();
  const written: TelemetrySample[] = [];
  const telemetry = createSessionTelemetry({
    enabled: true,
    unit: "383-measured-acceptance",
    changedPaths: 12,
    sinks: [{ name: "recording", write: (sample) => written.push(sample) }],
    now: clock.now,
    date: () => DATE,
    source: "pi:session=abc",
    ...overrides,
  });
  return { telemetry, written, clock };
}

test("disabled telemetry counts nothing and emits nothing — absence, never an estimate", () => {
  const { telemetry, written } = accumulator({ enabled: false });
  telemetry.onTurnStart({ timestamp: 0 });
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 500 } } });
  telemetry.onToolEnd({ durationMs: 90_000 });
  assert.equal(telemetry.peek(), null);
  assert.equal(telemetry.flush(), null);
  assert.deepEqual(written, []);
});

test("tokens and turns accumulate across turns from the provider's own usage", () => {
  const { telemetry, written } = accumulator();
  telemetry.onTurnStart({ timestamp: 0 });
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 100 } } });
  telemetry.onTurnStart({ timestamp: 10 });
  telemetry.onTurnEnd({ message: { usage: { input: 150, output: 50, cacheRead: 50 } } });
  const sample = sampleOf(telemetry.flush());
  assert.equal(sample.tokens, 350, "a usage record without totalTokens sums its parts");
  assert.equal(sample.turns, 2);
  assert.equal(written.length, 1);
});

test("model time is the turn window minus the tools it ran", () => {
  const clock = clockAt(0);
  const { telemetry, clock: same } = accumulator({ clock });
  telemetry.onTurnStart({ timestamp: 0 });
  same.set(400);
  telemetry.onToolEnd({ durationMs: 400 });
  same.set(1000);
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 10 } } });
  const sample = sampleOf(telemetry.flush());
  assert.equal(sample.model_ms, 600, "1000 ms of window, 400 ms of tool: the model spent 600");
  assert.equal(sample.tool_ms, 400);
});

test("a hung tool reports as tool time, never as work", () => {
  const clock = clockAt(0);
  const { telemetry } = accumulator({ clock });
  telemetry.onTurnStart({ timestamp: 0 });
  clock.set(900_000);
  telemetry.onToolEnd({ durationMs: 900_000 });
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 10 } } });
  const sample = sampleOf(telemetry.flush());
  assert.equal(sample.model_ms, 0, "a command waiting on a network is not the model thinking");
  assert.equal(sample.tool_ms, 900_000);
});

test("the gap between two turns adds nothing, however long it is", () => {
  const clock = clockAt(0);
  const { telemetry } = accumulator({ clock });
  telemetry.onTurnStart({ timestamp: 0 });
  clock.set(50);
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 10 } } });
  clock.set(10_000_000);
  telemetry.onTurnStart({ timestamp: 10_000_000 });
  clock.set(10_000_030);
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 10 } } });
  const sample = sampleOf(telemetry.flush());
  assert.equal(sample.model_ms, 80, "50 ms plus 30 ms — a person away for days adds zero");
});

test("one session emits exactly one sample", () => {
  const { telemetry, written } = accumulator();
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 10 } } });
  assert.notEqual(telemetry.flush(), null);
  assert.equal(telemetry.flush(), null, "a second flush is a no-op, not a second row");
  assert.equal(written.length, 1);
});

// --- the run boundary (#623 S4/S6) -----------------------------------------
//
// A session that never tears down still has run boundaries, and the accumulator
// is the only place that knows whether a boundary has something new to say: it
// holds the cumulative counters, and a re-emission of the same value must not be
// written twice. The sink stays dumb (one write is one sample), so the guard
// lives here, beside the state it compares.

test("a run boundary emits the cumulative sample, and an unchanged re-emission writes nothing", () => {
  const { telemetry, written } = accumulator();
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 10 } } });
  const first = sampleOf(telemetry.emit());
  assert.equal(first.tokens, 10, "the boundary emits what the session has measured so far");
  assert.equal(written.length, 1);
  assert.equal(telemetry.emit(), null, "an emission identical to the last one is a re-emission, not a new sample");
  assert.equal(written.length, 1);
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 5 } } });
  const second = sampleOf(telemetry.emit());
  assert.equal(second.tokens, 15, "the next boundary's sample is cumulative: 10 + 5");
  assert.equal(written.length, 2);
  assert.equal(telemetry.emit(), null, "and its own re-emission is dropped too");
});

test("the final flush adds no second copy of the sample a run boundary already wrote", () => {
  const { telemetry, written } = accumulator();
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 10 } } });
  telemetry.emit();
  assert.equal(telemetry.flush(), null, "the last run's sample is already on the sinks");
  assert.equal(written.length, 1);
  assert.equal(telemetry.emit(), null, "the session is closed: a later boundary writes nothing");
});
test("a boundary that measured nothing emits nothing", () => {
  const { telemetry, written } = accumulator({ enabled: false });
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 10 } } });
  assert.equal(telemetry.emit(), null);
  assert.deepEqual(written, []);
});

test("one broken sink costs the others nothing, and never blocks shutdown", () => {
  const clock = clockAt(0);
  const good: TelemetrySample[] = [];
  const telemetry = createSessionTelemetry({
    enabled: true,
    unit: "383-measured-acceptance",
    sinks: [
      { name: "broken", write: () => { throw new Error("publisher down"); } },
      { name: "recording", write: (sample: TelemetrySample) => good.push(sample) },
    ],
    now: clock.now,
    date: () => DATE,
  });
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 10 } } });
  const sample = sampleOf(telemetry.flush());
  assert.equal(good.length, 1, "the sink after the broken one still received the sample");
  assert.equal(sample.unit, "383-measured-acceptance");
});

// --- the degraded report (#690 S3) -----------------------------------------
//
// The broken-sink case above proved the accumulator survives a refusal; it could
// not prove anyone heard it, because `writeCurrent` swallowed the failure in a
// bare `catch {}`. These cases pin the report: which sink refused, why, and that
// reporting it costs no other destination its sample.

test("a sink that refuses its sample is reported with its name and the reason", () => {
  const clock = clockAt(0);
  const good: TelemetrySample[] = [];
  const failures: TelemetrySinkFailure[] = [];
  const telemetry = createSessionTelemetry({
    enabled: true,
    unit: "690-telemetry-attr",
    sinks: [
      { name: "tier-cost-ledger", write: () => { throw new Error("no tier-cost@2 block"); } },
      { name: "jsonl", write: (sample: TelemetrySample) => good.push(sample) },
    ],
    onSinkError: (failure: TelemetrySinkFailure) => failures.push(failure),
    now: clock.now,
    date: () => DATE,
  });
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 10 } } });
  telemetry.flush();

  assert.deepEqual(failures.map((failure) => failure.sink), ["tier-cost-ledger"], "the refusal names the sink that lost the sample");
  assert.match(String((failures[0]!.error as Error).message), /no tier-cost@2 block/, "and carries the refusal's own reason");
  assert.equal(good.length, 1, "the destination that could write still received the sample");
});

test("a reporter that throws itself costs no other sink its sample", () => {
  const clock = clockAt(0);
  const good: TelemetrySample[] = [];
  const telemetry = createSessionTelemetry({
    enabled: true,
    unit: "690-telemetry-attr",
    sinks: [
      { name: "broken", write: () => { throw new Error("publisher down"); } },
      { name: "recording", write: (sample: TelemetrySample) => good.push(sample) },
    ],
    onSinkError: () => {
      throw new Error("the report channel is down too");
    },
    now: clock.now,
    date: () => DATE,
  });
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 10 } } });

  assert.equal(sampleOf(telemetry.flush()).unit, "690-telemetry-attr", "the emission still answers the sample it took");
  assert.equal(good.length, 1, "one broken destination, one broken reporter — the healthy sink is untouched");
});

test("every refusing sink is reported, once per sink, and none is invented", () => {
  const clock = clockAt(0);
  const failures: string[] = [];
  const written: TelemetrySample[] = [];
  const telemetry = createSessionTelemetry({
    enabled: true,
    unit: "690-telemetry-attr",
    sinks: [
      { name: "first", write: () => { throw new Error("refused"); } },
      { name: "recording", write: (sample: TelemetrySample) => written.push(sample) },
      { name: "second", write: () => { throw new Error("refused too"); } },
    ],
    onSinkError: (failure: TelemetrySinkFailure) => failures.push(failure.sink),
    now: clock.now,
    date: () => DATE,
  });
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 10 } } });
  telemetry.flush();

  assert.deepEqual(failures, ["first", "second"], "one report per refusing sink, in declaration order");
  assert.equal(written.length, 1, "a sink that wrote is never reported");
});

test("the sample is content-free: every published field, and nothing a model said", () => {
  const { telemetry } = accumulator();
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 10, input: 4, output: 6 } } });
  const sample = sampleOf(telemetry.flush());
  assert.deepEqual(Object.keys(sample).sort(), [...TELEMETRY_SAMPLE_FIELDS].sort(),
    "the accumulator emits the published vocabulary, no more and no less");
  const NAMES = ["unit", "observed", "source", "phase", "version", "model", "provider", "title", "started_at", "ended_at", "subcommands", "skills", "tools", "mcps"];
  const COUNTS = ["changed_paths", "tokens", "turns", "input_tokens", "output_tokens", "cache_read_tokens", "cache_write_tokens", "reasoning_tokens", "model_ms", "tool_ms", "pr", "issue", "duration_ms"];
  for (const [key, value] of Object.entries(sample)) {
    if (NAMES.includes(key)) {
      assert.ok(value === null || typeof value === "string", `${key} is a string or an absent value`);
      continue;
    }
    assert.ok(COUNTS.includes(key), `${key} is a published field`);
    assert.ok(value === null || typeof value === "number", `${key} is a number, or absent`);
  }
  assert.match(sample.observed, /^\d{4}-\d{2}-\d{2}$/);
  assert.doesNotMatch(JSON.stringify(sample), /prompt|response|diff|content/i, "no field carries content");
});

test("the path count is taken when the sample is written, not when the accumulator was built", () => {
  let touched = 0;
  const { telemetry } = accumulator({ changedPaths: () => touched });
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 10 } } });
  touched = 13; // the work happened after the accumulator existed, which is the normal case
  assert.equal(sampleOf(telemetry.flush()).changed_paths, 13, "a snapshot taken at build time would report 0 for every session's own work");
});

test("the provenance string is resolved at emit time, so one builder can name each session", () => {
  let session = "s-1";
  const written: TelemetrySample[] = [];
  const telemetry = createSessionTelemetry({
    enabled: true,
    unit: "383-measured-acceptance",
    changedPaths: 0,
    sinks: [{ name: "recording", write: (sample) => written.push(sample) }],
    now: () => 0,
    date: () => DATE,
    source: () => `pi:session=${session}`,
  });
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 10 } } });
  assert.equal(sampleOf(telemetry.flush()).source, "pi:session=s-1");
  assert.equal(written[0]!.source, "pi:session=s-1");
  session = "s-2";
  assert.equal(written[0]!.source, "pi:session=s-1", "the sample already emitted is not re-read");
});

test("a unit is resolved from the command invocation, deterministically, or not at all", () => {
  const root = tempRoot("telemetry-unit-");
  fs.mkdirSync(path.join(root, "docs/fix/383-measured-acceptance"), { recursive: true });
  fs.mkdirSync(path.join(root, "docs/features/12-a-feature"), { recursive: true });

  assert.equal(unitFromCommand(root, "execute-phase", ["383", "P2"]), "383-measured-acceptance");
  assert.equal(unitFromCommand(root, "execute-phase", ["383-measured-acceptance"]), "383-measured-acceptance");
  assert.equal(unitFromCommand(root, "unit-lane", ["from-issue", "12"]), "12-a-feature");
  assert.equal(unitFromCommand(root, "execute-phase", ["999"]), null, "an issue with no unit dir invents nothing");
  assert.equal(unitFromCommand(root, "log-session", ["383"]), null, "only unit-scoped commands name a unit");
  assert.equal(unitFromCommand(root, "execute-phase", ["--fix"]), null);
});

// --- the breakdown (#504 S1) -----------------------------------------------
//
// #383 collapsed every provider field into `tokens`. These cases pin the
// widening: the total stays what it always was and each provider field is
// carried beside it, so a cost regression can be attributed to what actually
// grew (output against input, cache against uncached, reasoning).

test("the provider's five fields are carried beside the total, never instead of it", () => {
  const { telemetry } = accumulator();
  telemetry.onTurnEnd({ message: { usage: { input: 800, output: 300, cacheRead: 250, cacheWrite: 100, reasoning: 50 } } });
  const sample = sampleOf(telemetry.flush());
  assert.equal(sample.input_tokens, 800);
  assert.equal(sample.output_tokens, 300);
  assert.equal(sample.cache_read_tokens, 250);
  assert.equal(sample.cache_write_tokens, 100);
  assert.equal(sample.reasoning_tokens, 50);
  assert.equal(sample.tokens, 1_500, "the total is the parts' sum when the provider names no total");
});

test("the breakdown accumulates across turns, like the total it belongs to", () => {
  const { telemetry } = accumulator();
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 100, input: 60, output: 40 } } });
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 300, input: 100, output: 200, cacheRead: 7 } } });
  const sample = sampleOf(telemetry.flush());
  assert.equal(sample.tokens, 400, "the provider's own total wins when it names one");
  assert.equal(sample.input_tokens, 160);
  assert.equal(sample.output_tokens, 240);
  assert.equal(sample.cache_read_tokens, 7);
  assert.equal(sample.cache_write_tokens, 0, "a field no turn carried stays a zero, never absent");
  assert.equal(sample.reasoning_tokens, 0);
});

test("a turn with no usage at all leaves every count at zero — absence, never an estimate", () => {
  const { telemetry } = accumulator();
  telemetry.onTurnEnd({ message: {} });
  telemetry.onTurnEnd({});
  const sample = sampleOf(telemetry.flush());
  assert.equal(sample.tokens, 0);
  assert.equal(sample.input_tokens, 0);
  assert.equal(sample.output_tokens, 0);
  assert.equal(sample.turns, 2, "the turns still counted: the session turned twice and spent nothing measured");
});

// --- the phase (#504 S1/S2) -------------------------------------------------

test("a phase is the dispatched command's own name, and only a registered label is one", () => {
  assert.equal(phaseFromCommand("execute-phase"), "execute-phase");
  assert.equal(phaseFromCommand("review-change"), "review-change");
  assert.equal(phaseFromCommand("aw-settings"), "aw-settings", "a native command has a label too");
  assert.equal(phaseFromCommand("log-session-typo"), null, "an unregistered name is no phase, never a guess");
  assert.equal(phaseFromCommand(""), null);
});

test("the sample names its phase, and leaves it unnamed when the caller gave none", () => {
  const { telemetry } = accumulator({ phase: "execute-phase" });
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 10 } } });
  assert.equal(sampleOf(telemetry.flush()).phase, "execute-phase");

  const plain = accumulator();
  plain.telemetry.onTurnEnd({ message: { usage: { totalTokens: 10 } } });
  assert.equal(sampleOf(plain.telemetry.flush()).phase, null, "a sample built without a phase says so instead of inventing one");
});

// --- the version (#504 S1) --------------------------------------------------

test("the version is the package's own, read at emit time, never a literal", () => {
  const manifest = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  const { telemetry } = accumulator({ version: undefined });
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 10 } } });
  assert.equal(sampleOf(telemetry.flush()).version, manifest.version, "the sample names the package that produced it");

  const injected = accumulator({ version: "9.9.9" });
  injected.telemetry.onTurnEnd({ message: { usage: { totalTokens: 10 } } });
  assert.equal(sampleOf(injected.telemetry.flush()).version, "9.9.9", "the suite can own the value, like the clock");
});

// --- the model (#504 S5, D1) ------------------------------------------------

test("the model is the one that served the most turns, first seen on a tie", () => {
  const { telemetry } = accumulator();
  telemetry.onTurnEnd({ message: { model: "glm5.3-flash", usage: { totalTokens: 10 } } });
  telemetry.onTurnEnd({ message: { model: "deepseek-v4-flash", usage: { totalTokens: 10 } } });
  telemetry.onTurnEnd({ message: { model: "deepseek-v4-flash", usage: { totalTokens: 10 } } });
  assert.equal(sampleOf(telemetry.flush()).model, "deepseek-v4-flash", "two turns against one: the majority names the sample");

  const tie = accumulator();
  tie.telemetry.onTurnEnd({ message: { model: "first", usage: { totalTokens: 10 } } });
  tie.telemetry.onTurnEnd({ message: { model: "second", usage: { totalTokens: 10 } } });
  assert.equal(sampleOf(tie.telemetry.flush()).model, "first", "a tie resolves deterministically to the first model seen");

  const unnamed = accumulator();
  unnamed.telemetry.onTurnEnd({ message: { usage: { totalTokens: 10 } } });
  assert.equal(sampleOf(unnamed.telemetry.flush()).model, null, "a turn that named no model gets no invented one");
});

// ── #855: the widened corpus ──────────────────────────────────────────────

test("the duration is the session window, and it is a field of its own beside the model time", () => {
  const clock = clockAt(1_000);
  const { telemetry } = accumulator({ clock });
  telemetry.onSessionStart({ timestamp: 1_000 });
  telemetry.onTurnStart({ timestamp: 1_000 });
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 10 } } });
  clock.set(61_000);
  const sample = sampleOf(telemetry.flush());
  assert.equal(sample.started_at, new Date(1_000).toISOString(), "started_at is when the session started");
  assert.equal(sample.ended_at, new Date(61_000).toISOString(), "ended_at is when the sample left memory");
  assert.equal(sample.duration_ms, 60_000, "the wall clock the session took");
  assert.equal(sample.model_ms, 0, "model_ms keeps measuring turns minus tools: the two durations never trade places");
});

test("a session the accumulator never saw start reports no window, never a guessed one", () => {
  const { telemetry } = accumulator();
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 10 } } });
  const sample = sampleOf(telemetry.flush());
  assert.equal(sample.started_at, null);
  assert.equal(sample.ended_at, null);
  assert.equal(sample.duration_ms, null, "no window observed means an absent duration, not a zero");
});

test("the provider is the one that served the most turns, first seen on a tie", () => {
  const { telemetry } = accumulator();
  telemetry.onTurnEnd({ message: { provider: "nan", model: "m", usage: { totalTokens: 10 } } });
  telemetry.onTurnEnd({ message: { provider: "openrouter", model: "m", usage: { totalTokens: 10 } } });
  telemetry.onTurnEnd({ message: { provider: "nan", model: "m", usage: { totalTokens: 10 } } });
  assert.equal(sampleOf(telemetry.flush()).provider, "nan");

  const unnamed = accumulator();
  unnamed.telemetry.onTurnEnd({ message: { model: "m", usage: { totalTokens: 10 } } });
  assert.equal(sampleOf(unnamed.telemetry.flush()).provider, null, "a turn that named no provider gets no invented one");
});

test("the usage corpus records commands, skills, tools and MCP servers as sorted token lists", () => {
  const { telemetry } = accumulator();
  telemetry.noteUsage("subcommands", "unit-lane");
  telemetry.noteUsage("subcommands", "execute-phase");
  telemetry.noteUsage("subcommands", "execute-phase");
  telemetry.noteUsage("skills", "execute-phase");
  telemetry.onToolEnd({ durationMs: 5, name: "bash" });
  telemetry.onToolEnd({ durationMs: 5, name: "edit" });
  telemetry.onToolEnd({ durationMs: 5, name: "mcp__serena__find_symbol" });
  telemetry.onToolEnd({ durationMs: 5, name: "mcp__nan_media__generate_image" });
  const sample = sampleOf(telemetry.flush());
  assert.equal(sample.subcommands, "execute-phase,unit-lane", "commands, sorted and de-duplicated");
  assert.equal(sample.skills, "execute-phase");
  assert.equal(sample.tools, "bash,edit,mcp__nan_media__generate_image,mcp__serena__find_symbol");
  assert.equal(sample.mcps, "nan_media,serena", "an MCP server is named by the tool prefix, sorted");
});

test("a corpus nothing observed is absent, never an empty string that reads as measured-empty", () => {
  const { telemetry } = accumulator();
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 10 } } });
  const sample = sampleOf(telemetry.flush());
  for (const field of ["subcommands", "skills", "tools", "mcps", "pr", "issue", "title"]) {
    assert.equal(sample[field], null, `${field} is absent when nothing observed it`);
  }
});

test("the identity is resolved when the sample is written, and its absence stays absent", () => {
  let identity: { pr: number | null; issue: number; title: string } = { pr: 856, issue: 855, title: "telemetry analytics" };
  const { telemetry, written } = accumulator({ identity: () => identity });
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 10 } } });
  telemetry.emit();
  assert.equal(written[0]!.pr, 856);
  assert.equal(written[0]!.issue, 855);
  assert.equal(written[0]!.title, "telemetry analytics");

  identity = { pr: null, issue: 855, title: "a title only a live session knows" };
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 10 } } });
  telemetry.emit();
  assert.equal(written[1]!.pr, null, "a branch that names no PR leaves the field absent, never a guessed zero");
  assert.equal(written[1]!.title, "a title only a live session knows", "the identity is read at emit time, not when the accumulator was built");
});

test("a disabled stat is absent in the sample, never a zero that reads as measured", () => {
  const { telemetry } = accumulator({ disabled: ["tokens", "tools", "duration_ms"] });
  telemetry.onSessionStart({ timestamp: 0 });
  telemetry.onTurnStart({ timestamp: 0 });
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 500 } } });
  telemetry.onToolEnd({ durationMs: 5, name: "bash" });
  const sample = sampleOf(telemetry.flush());
  assert.equal(sample.tokens, null, "a disabled count is absent");
  assert.equal(sample.tools, null, "a disabled corpus is absent");
  assert.equal(sample.duration_ms, null, "a disabled duration is absent");
  assert.equal(sample.turns, 1, "the stats the operator kept keep measuring");
  assert.equal(sample.model_ms, 0);
});

test("the spine is not a stat: disabling it is ignored, because a sample without it is unreadable", () => {
  const { telemetry } = accumulator({ disabled: ["unit", "observed", "source"] });
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 10 } } });
  const sample = sampleOf(telemetry.flush());
  assert.equal(sample.unit, "383-measured-acceptance");
  assert.equal(sample.source, "pi:session=abc");
  assert.match(sample.observed, /^\d{4}-\d{2}-\d{2}$/);
});

// ── #946: per-phase rows (slice 1) ────────────────────────────────────────
//
// #946 changes the accumulator's emission boundary: a settled run that ends in
// a different phase than the last written row emits its own row, carrying its
// own phase's counts. The discriminator rides the source spelling as
// `pi:session=<id>#<phase>` (D1) — the sink's session-only dedup guard is
// untouched, the phase column equals the suffix, and the spine is unchanged.

test("a session that ran two phases emits two rows, each carrying only its own phase's counts", () => {
  const { telemetry, written } = accumulator({ phase: "unit-lane" });
  telemetry.onTurnStart({ timestamp: 0 });
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 100 } } });
  telemetry.noteUsage("subcommands", "unit-lane");
  telemetry.emit();
  assert.equal(written.length, 1);
  assert.equal(written[0]!.phase, "unit-lane");
  assert.equal(written[0]!.tokens, 100);

  telemetry.notePhase("execute-phase");
  telemetry.onTurnStart({ timestamp: 10 });
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 250 } } });
  telemetry.noteUsage("subcommands", "execute-phase");
  telemetry.emit();
  assert.equal(written.length, 2, "the phase transition is its own emission boundary: two phases, two rows");
  assert.equal(written[1]!.phase, "execute-phase");
  assert.equal(written[1]!.tokens, 250, "the second row carries its own phase's counts, not the session's total");
  assert.equal(written[1]!.subcommands, "execute-phase,unit-lane", "the usage corpus is the session's own record, not a per-phase count: it survives the slice");

  telemetry.flush();
  assert.equal(written.length, 2, "the final flush adds no third copy");
});

test("a session that ran one phase emits exactly one row, identical in shape to today's", () => {
  const { telemetry, written } = accumulator({ phase: "execute-phase" });
  telemetry.onTurnStart({ timestamp: 0 });
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 100 }, model: "m", provider: "nan" } });
  telemetry.noteUsage("subcommands", "execute-phase");
  telemetry.emit();
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 50 } } });
  telemetry.emit();
  telemetry.flush();
  assert.equal(written.length, 2, "same phase: the run boundary keeps its cumulative contract");
  assert.equal(written[1]!.tokens, 150, "a same-phase boundary is cumulative, never sliced");
  assert.deepEqual(Object.keys(written[0]).sort(), [...TELEMETRY_SAMPLE_FIELDS].sort(), "the row shape is the published vocabulary, unchanged");
});

test("the source spelling carries the phase discriminator, and the suffix equals the phase column", () => {
  const { telemetry, written } = accumulator({ source: () => "pi:session=s-42" });
  telemetry.notePhase("unit-lane");
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 10 } } });
  telemetry.emit();
  assert.equal(written[0]!.source, `pi:session=s-42${TELEMETRY_PHASE_SOURCE_DISCRIMINATOR}unit-lane`, "the source string is the row's identity, phase included");
  assert.equal(written[0]!.phase, "unit-lane");
  assert.equal(written[0]!.source.split(TELEMETRY_PHASE_SOURCE_DISCRIMINATOR).at(-1), written[0]!.phase, "the suite pins suffix == phase column");

  telemetry.notePhase("review-change");
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 5 } } });
  telemetry.emit();
  assert.equal(written[1]!.source, `pi:session=s-42${TELEMETRY_PHASE_SOURCE_DISCRIMINATOR}review-change`);
  assert.notEqual(written[1]!.source, written[0]!.source, "two phases of one session are two distinct identities: the session-only dedup guard cannot collapse them");
});

test("a session that named no phase keeps the un-suffixed source, and a phase with a disabled spine field still keeps its identity", () => {
  const { telemetry, written } = accumulator({ source: () => "pi:session=s-9" });
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 10 } } });
  telemetry.flush();
  assert.equal(written[0]!.source, "pi:session=s-9", "no phase was in flight: the spelling stays what it always was");
  assert.equal(written[0]!.phase, null);

  const disabled = accumulator({ disabled: ["phase", "source"], source: () => "pi:session=s-10" });
  disabled.telemetry.notePhase("execute-phase");
  disabled.telemetry.onTurnEnd({ message: { usage: { totalTokens: 10 } } });
  disabled.telemetry.flush();
  assert.equal(disabled.written[0]!.source, "pi:session=s-10#execute-phase", "the spine source is never disabled, and its discriminator rides with it");
  assert.equal(disabled.written[0]!.phase, null, "a disabled phase stat is absent in the column, never absent from the identity");
});

test("a note of the phase with the same name as the one in flight slices nothing: the boundary is a transition, not a notification", () => {
  const { telemetry, written } = accumulator();
  telemetry.notePhase("execute-phase");
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 10 } } });
  telemetry.emit();
  telemetry.notePhase("execute-phase");
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 5 } } });
  telemetry.emit();
  assert.equal(written.length, 2);
  assert.equal(written[1]!.tokens, 15, "the second boundary is the same phase: cumulative, like today");
});

// ── #1030 P1: the C2 lifecycle tail rides beside the sample ─────────────────
//
// The published 27-field sample stays exactly what it is; the richer readings a
// stuck session is diagnosed by (abort class counts, the separated `stall_ms`
// budget, bounded error text) travel as the sample's *tail* — the second
// argument a sink receives, which the JSONL line carries and the ledger row
// never does (`tier-cost@2` keeps its columns). Every stat here answers from
// the events Pi already emits and the tool-call arguments the workflow already
// uses: no model in the loop, no prompt text.

/** An accumulator whose sink records the tail every sample carried beside it. */
function tailed(overrides: Record<string, any> = {}) {
  const clock = overrides.clock ?? clockAt(1_000);
  const samples: Array<{ sample: TelemetrySample; tail: any }> = [];
  const telemetry = createSessionTelemetry({
    enabled: true,
    unit: "383-measured-acceptance",
    changedPaths: 0,
    sinks: [{ name: "recording", write: (sample: TelemetrySample, tail?: any) => samples.push({ sample, tail }) }],
    now: clock.now,
    date: () => DATE,
    source: "pi:session=abc",
    ...overrides,
  });
  return { telemetry, samples, clock };
}

test("a failed turn is classified into the closed abort set from stopReason and error keywords", () => {
  const { telemetry, samples } = tailed();
  const cases: Array<[string, string, string]> = [
    ["aborted", "The operation was aborted.", "cancel-signal"],
    ["error", "429 Rate limit reached", "provider-retryable"],
    ["error", "Provider finish_reason: network_error", "provider-retryable"],
    ["error", "unexpected model state: refused", "hard-failure"],
  ];
  for (const [stopReason, errorMessage] of cases) {
    telemetry.onTurnEnd({ message: { usage: { totalTokens: 1 }, stopReason, errorMessage } });
  }
  telemetry.flush();
  const { sample, tail } = samples[0]!;
  assert.equal(tail?.aborts, "cancel-signal=1,hard-failure=1,provider-retryable=2",
    "each failed turn lands in exactly one closed class, from stopReason + keyword alone");
  assert.equal(sample.aborts, undefined, "the published sample carries no abort cell: the ledger grammar is untouched");
});

test("a clean session states the abort counts as measured zeros and an absent stall budget", () => {
  const { telemetry, samples } = tailed();
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 1 }, stopReason: "stop" } });
  telemetry.flush();
  assert.equal(samples[0]!.tail?.aborts, "cancel-signal=0,hard-failure=0,provider-retryable=0");
  assert.equal(samples[0]!.tail?.stall_ms, null, "no wait, no budget: absent, never a measured zero");
  assert.equal(samples[0]!.tail?.stall_cause, null);
  assert.equal(samples[0]!.tail?.error, null);
});

test("stall time is a separated budget: a failed turn's wait never lands in model_ms", () => {
  const clock = clockAt(1_000);
  const { telemetry, samples } = tailed({ clock });
  telemetry.onSessionStart({ timestamp: 1_000 });
  telemetry.onTurnStart({ timestamp: 1_000 });
  clock.set(2_000);
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 5 }, stopReason: "error", errorMessage: "429 Rate limit reached" } });
  clock.set(32_000); // 30s of wait after the failed turn
  telemetry.onTurnStart({ timestamp: 32_000 });
  clock.set(33_000);
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 5 }, stopReason: "stop" } });
  telemetry.emit();
  const { sample, tail } = samples[0]!;
  assert.equal(tail?.stall_ms, 30_000, "the wait between the failed turn and the next one is stall time, measured from timestamps");
  assert.equal(sample.model_ms, 2_000, "model_ms counts the two turn windows only, never the wait");
  assert.match(String(tail?.stall_cause), /provider-retryable/);
  assert.match(String(tail?.error), /429 Rate limit reached/);
});

test("bounded error text is capped, keeping the leading keywords", () => {
  const clock = clockAt(1_000);
  const { telemetry, samples } = tailed({ clock });
  telemetry.onTurnStart({ timestamp: 1_000 });
  clock.set(2_000);
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 5 }, stopReason: "error", errorMessage: `429 Rate limit reached ${"x".repeat(500)}` } });
  telemetry.flush();
  const error = String(samples[0]!.tail?.error);
  assert.ok(error.length <= 200, `bounded error text is capped (got ${error.length})`);
  assert.ok(error.startsWith("429 Rate limit reached"), "the leading keywords survive the cap");
});

test("the tail never touches a scored cell and the sample keeps its published vocabulary", () => {
  const { telemetry, samples } = tailed();
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 1 }, stopReason: "error", errorMessage: "500 boom" } });
  telemetry.flush();
  const { sample, tail } = samples[0]!;
  assert.deepEqual(Object.keys(sample).sort(), [...TELEMETRY_SAMPLE_FIELDS].sort(), "the sample is the published vocabulary, no more and no less");
  assert.equal(sample.model_ms, 0, "the tail never touches a scored cell");
  assert.ok(tail !== null && typeof tail === "object", "the tail rides beside the sample");
  for (const extra of ["aborts", "stall_ms", "stall_cause", "error"]) {
    assert.ok(extra in tail, `${extra} is the additive tail`);
  }
});

test("a disabled lifecycle stat is absent in the tail like every other disabled stat", () => {
  const { telemetry, samples } = tailed({ disabled: ["stall_ms", "aborts", "error", "stall_cause"] });
  telemetry.onTurnEnd({ message: { usage: { totalTokens: 1 }, stopReason: "error", errorMessage: "429 Rate limit reached" } });
  telemetry.flush();
  const { tail } = samples[0]!;
  assert.equal(tail?.stall_ms, null);
  assert.equal(tail?.aborts, null);
  assert.equal(tail?.error, null);
  assert.equal(tail?.stall_cause, null);
});
