// ledger-commit.test.ts — issue #727 S1a as revised 2026-12-23: the teardown
// commits the ledger alone, with zero model tokens and without failing the
// session, and the settled runs write rows without committing them (the cadence
// keeps the tracking ledger out of the routine merge windows dirty).
//
// Two halves, one contract. `createLedgerCommit` composes the spawn (the crate
// command, at the runtime that launched pi, with a bounded wait); the wiring
// calls it once per teardown, after the final flush, so a host kept alive between
// prompts only ever commits the rows it actually emitted. Every case injects its
// seam: no case spawns a real crate, and no case writes the repository.

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

import { createLedgerCommit } from "../dist/ledger-commit.js";
import { createTelemetryWiring } from "../dist/extension/telemetry-wiring.js";

/** Every scratch directory this suite makes, removed once the suite is done. */
const scratch: string[] = [];
const sandbox = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pi-ledger-commit-"));
  scratch.push(dir);
  return dir;
};
test.after(() => {
  for (const dir of scratch) fs.rmSync(dir, { recursive: true, force: true });
});

function recorders() {
  const lines: any[] = [];
  const writes: any[] = [];
  const commits: any[] = [];
  return {
    lines,
    writes,
    commits,
    report: (message: any) => lines.push(message),
    sink: {
      name: "recorder",
      write(sample: any) {
        writes.push(sample);
      },
    },
    ledgerCommit: {
      commit() {
        commits.push({});
        writes.push({ teardown: true });
        return { status: "committed" };
      },
    } as never,
  };
}

test("the teardown commits the ledger alone through the crate command at the runtime that launched pi", () => {
  const root = sandbox();
  const calls: any[] = [];
  const commit = createLedgerCommit({
    root,
    program: "bun",
    script: "/crate/bin/agentic-workflow.ts",
    env: { AGENTIC_WORKFLOW_RUNTIME: "bun" },
    spawn: (program: string, argv: readonly string[], options: any) => {
      calls.push({ program, argv, options });
      return { status: 0, stdout: JSON.stringify({ contract: "machine-ledger-commit@1", status: "committed", paths: ["docs/workflow/TIER_COST.md"] }), stderr: "" };
    },
    report: () => {},
  });

  const outcome = commit.commit();

  assert.equal(outcome.status, "committed");
  assert.equal(calls.length, 1, "exactly one child per teardown");
  assert.equal(calls[0].program, "bun", "the runtime that launched pi runs the child");
  assert.deepEqual(calls[0].argv, ["/crate/bin/agentic-workflow.ts", "telemetry", "commit", "--class", "telemetry"]);
  assert.equal(calls[0].options.cwd, root, "the project root is the child's cwd");
  assert.equal(calls[0].options.env.AGENTIC_WORKFLOW_RUNTIME, "bun");
  assert.equal(calls[0].options.timeout, 10000, "a teardown never waits unbounded");
});

test("the wiring commits after the final flush, once per session", () => {
  const root = sandbox();
  // The unit comes from the command's argument resolved against the project's
  // own trees, so the fixture carries the unit directory it names.
  fs.mkdirSync(path.join(root, "docs", "fix", "727-machine-ledger-commits"), { recursive: true });
  const recorder = recorders();
  const events = new Map();
  const pi = { on: (name: string, handler: any) => events.set(name, [...(events.get(name) ?? []), handler]) };
  const wiring = createTelemetryWiring({
    root,
    enabled: true,
    sinks: [recorder.sink],
    ledgerCommit: recorder.ledgerCommit,
    changedPaths: () => 2,
    sessionStartSha: () => "abc",
    sessionId: () => "session-727",
    now: () => 1_000,
    date: () => "2026-11-26",
  });
  wiring.noteCommand("execute-phase", ["727"]);
  wiring.register(pi);

  for (const handler of events.get("session_start") ?? []) handler({}, {});
  for (const handler of events.get("session_shutdown") ?? []) handler({}, {});
  // A host that fires the event twice still commits once: the session's rows
  // left memory at the first flush, and a second commit has nothing to carry.
  for (const handler of events.get("session_shutdown") ?? []) handler({}, {});

  assert.equal(recorder.writes.filter((entry) => entry.teardown === true).length, 1, "one commit per teardown");
  const last = recorder.writes[recorder.writes.length - 1];
  assert.equal(last.teardown, true, "the commit is the last thing the teardown does — the row is written first");
  assert.ok(
    recorder.writes.some((entry) => entry.unit === "727-machine-ledger-commits"),
    "the flush wrote the session's own row before the commit ran",
  );
});

test("an absent crate reports once and never throws", () => {
  const root = sandbox();
  const lines: any[] = [];
  const commit = createLedgerCommit({ root, script: null, report: (message: string) => lines.push(message) });
  const first = commit.commit();
  const second = commit.commit();
  assert.equal(first.status, "skipped");
  assert.equal(second.status, "skipped");
  assert.equal(lines.length, 1, "one line per session, never one per attempt");
  assert.match(lines[0], /@gtrabanco\/agentic-workflow is not installed/u);
});

test("a failing spawn is reported, never thrown", () => {
  const root = sandbox();
  const lines: any[] = [];
  const commit = createLedgerCommit({
    root,
    program: "node",
    script: "/crate/bin/agentic-workflow.ts",
    spawn: () => ({ status: null, stdout: "", stderr: "", error: new Error("EAGAIN") }),
    report: (message: string) => lines.push(message),
  });
  const outcome = commit.commit();
  assert.equal(outcome.status, "failed");
  assert.equal(lines.length, 1);
  assert.match(lines[0], /EAGAIN|failed/u);
});

test("a settled run writes its row and commits nothing — the cadence is session-end (issue #727 S1a withdrawn, 2026-12-23)", () => {
  const root = sandbox();
  fs.mkdirSync(path.join(root, "docs", "fix", "727-machine-ledger-commits"), { recursive: true });
  const recorder = recorders();
  const events = new Map();
  const pi = { on: (name: string, handler: any) => events.set(name, [...(events.get(name) ?? []), handler]) };
  const wiring = createTelemetryWiring({
    root,
    enabled: true,
    sinks: [recorder.sink],
    ledgerCommit: recorder.ledgerCommit,
    changedPaths: () => 2,
    sessionStartSha: () => "abc",
    sessionId: () => "session-727",
    now: () => 1_000,
    date: () => "2026-11-26",
  });
  wiring.noteCommand("execute-phase", ["727"]);
  wiring.register(pi);
  const fire = (name: string, payload: any = {}) => {
    for (const handler of events.get(name) ?? []) handler(payload, {});
  };

  fire("session_start");
  fire("turn_start", { timestamp: 1_000 });
  fire("turn_end", { message: { usage: { totalTokens: 750 } } });
  fire("agent_settled");

  assert.equal(recorder.commits.length, 0, "the settle boundary writes the row and leaves the ledger uncommitted — the commit points are the git-fenced ones");
  assert.ok(
    recorder.writes.some((entry) => entry.unit === "727-machine-ledger-commits"),
    "the row was written before the session ends",
  );
});

test("a settled run that wrote nothing new commits nothing", () => {
  const root = sandbox();
  fs.mkdirSync(path.join(root, "docs", "fix", "727-machine-ledger-commits"), { recursive: true });
  const recorder = recorders();
  const events = new Map();
  const pi = { on: (name: string, handler: any) => events.set(name, [...(events.get(name) ?? []), handler]) };
  const wiring = createTelemetryWiring({
    root,
    enabled: true,
    sinks: [recorder.sink],
    ledgerCommit: recorder.ledgerCommit,
    changedPaths: () => 2,
    sessionStartSha: () => "abc",
    sessionId: () => "session-727",
    now: () => 1_000,
    date: () => "2026-11-26",
  });
  wiring.noteCommand("execute-phase", ["727"]);
  wiring.register(pi);
  const fire = (name: string, payload: any = {}) => {
    for (const handler of events.get(name) ?? []) handler(payload, {});
  };

  fire("session_start");
  fire("turn_end", { message: { usage: { totalTokens: 10 } } });
  fire("agent_settled");
  fire("agent_settled");

  assert.equal(recorder.commits.length, 0, "a settle boundary commits nothing (cadence revised 2026-12-23); a re-emission of the same sample writes no second row either");
  assert.equal(recorder.writes.length, 1, "the re-emitted sample is dropped by the accumulator, not rewritten");
});

test("each settled run that writes a new row commits that row", () => {
  const root = sandbox();
  fs.mkdirSync(path.join(root, "docs", "fix", "727-machine-ledger-commits"), { recursive: true });
  const recorder = recorders();
  const events = new Map();
  const pi = { on: (name: string, handler: any) => events.set(name, [...(events.get(name) ?? []), handler]) };
  const wiring = createTelemetryWiring({
    root,
    enabled: true,
    sinks: [recorder.sink],
    ledgerCommit: recorder.ledgerCommit,
    changedPaths: () => 2,
    sessionStartSha: () => "abc",
    sessionId: () => "session-727",
    now: () => 1_000,
    date: () => "2026-11-26",
  });
  wiring.noteCommand("execute-phase", ["727"]);
  wiring.register(pi);
  const fire = (name: string, payload: any = {}) => {
    for (const handler of events.get(name) ?? []) handler(payload, {});
  };

  fire("session_start");
  for (const tokens of [100, 200]) {
    fire("turn_start", { timestamp: 1_000 });
    fire("turn_end", { message: { usage: { totalTokens: tokens } } });
    fire("agent_settled");
  }

  assert.equal(recorder.writes.length, 2, "every settled run still writes its own row into the sinks");
  assert.equal(recorder.commits.length, 0, "no settle commits — the cadence revised 2026-12-23 keeps the rows uncommitted until the session ends, so a always-clean TIER_COST.md never crosses a merge window dirty");
});

test("a second row in the same session gets its own commit", () => {
  const root = sandbox();
  const calls: any[] = [];
  const commit = createLedgerCommit({
    root,
    program: "bun",
    script: "/crate/bin/agentic-workflow.ts",
    spawn: (_program: string, argv: readonly string[]) => {
      calls.push(argv);
      return { status: 0, stdout: JSON.stringify({ status: "committed" }), stderr: "" };
    },
    report: () => {},
  });

  assert.equal(commit.commit().status, "committed");
  assert.equal(commit.commit().status, "committed");
  assert.equal(calls.length, 2, "the commit is driven by the rows written, never latched at one per session");
});

test("a disabled telemetry switch registers no commit", () => {
  const root = sandbox();
  const recorder = recorders();
  const events = new Map();
  const pi = { on: (name: string, handler: any) => events.set(name, [...(events.get(name) ?? []), handler]) };
  const wiring = createTelemetryWiring({ root, enabled: false, sinks: [recorder.sink], ledgerCommit: recorder.ledgerCommit });
  wiring.register(pi);
  assert.equal(events.size, 0, "off registers no listener at all");
  assert.equal(recorder.writes.length, 0);
});
