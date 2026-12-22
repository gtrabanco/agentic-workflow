// auto-log-session-wiring.test.ts — the session lifecycle (feature #394, S1/S4/
// S9/S10/S11).
//
// The wiring is a factory over a `pi`-shaped object (`on(event, handler)`), so
// this suite drives `session_start`, `session_shutdown` and the settle boundary
// `agent_settled` directly and never needs a live session. What it pins, in the
// order the requirements state them:
//
//  - **Off registers nothing.** Not a listener that wakes up to find itself
//    disabled: `pi.on` is never called.
//  - **One entry per session, at the first boundary that closes it** — a settled
//    run, or the shutdown after it when no run settled — then the marker is
//    gone; a second boundary appends nothing.
//  - **The failure states are the feature**: no journal, no marker, a foreign
//    marker, a publisher that fails — each has its own case below, because a
//    journal writer that only works when everything is fine is a journal writer
//    nobody can trust.
//  - **The two switches are two wirings** (S4): the matrix at the end drives the
//    telemetry wiring and this one over the same `pi` double, and asserts that
//    turning either one off leaves the other's output intact.

import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { createAutoLogSessionWiring } from "../dist/extension/auto-log-session-wiring.js";
import { createTelemetryWiring } from "../dist/extension/telemetry-wiring.js";
import { markerPath, readMarker } from "../dist/auto-log-session.js";
import { sandboxGitEnv } from "./git-sandbox.ts";
import { renderEntry } from "@gtrabanco/agentic-workflow/log/render";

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

/** A throwaway git project with a journal, a seeded commit and a ledger. */
function project({ journal = true, ledger = false }: { journal?: boolean; ledger?: boolean } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "auto-log-wiring-"));
  const run = (args: string[]): string => execFileSync("git", ["-c", "user.name=suite", "-c", "user.email=suite@example.test", "-c", "commit.gpgsign=false", ...args], { cwd: root, encoding: "utf8", env: sandboxGitEnv() });
  run(["init", "-q", "-b", "main"]);
  fs.mkdirSync(path.join(root, "docs/fix/394-auto-log-session"), { recursive: true });
  fs.writeFileSync(path.join(root, "docs/fix/394-auto-log-session/SPEC.md"), "# 394\n\n## Risk tier\n\n- **Tier** — `standard` · **Task Size** — `small`\n");
  if (journal) fs.writeFileSync(path.join(root, "docs/LOGS.md"), "# Session log\n\n");
  if (ledger) {
    fs.mkdirSync(path.join(root, "docs/workflow"), { recursive: true });
    fs.writeFileSync(path.join(root, "docs/workflow/TIER_COST.md"), TIER_COST_LEDGER);
  }
  fs.writeFileSync(path.join(root, "seed.txt"), "seed\n");
  run(["add", "."]);
  run(["commit", "-q", "-m", "seed"]);
  return { root, run };
}

/** The minimum ledger the `tier-cost@1` sink accepts. */
const TIER_COST_LEDGER = [
  "# Tier cost",
  "",
  "```text",
  "tier-cost@1",
  "column | meaning",
  "unit | the unit",
  "changed_paths | paths",
  "tokens | tokens",
  "turns | turns",
  "model_ms | model millis",
  "tool_ms | tool millis",
  "observed | day",
  "source | provenance",
  "```",
  "",
  "| unit | changed_paths | tokens | turns | model_ms | tool_ms | observed | source |",
  "|---|---|---|---|---|---|---|---|",
  "",
].join("\n");

const NOW = () => Date.parse("2026-11-04T15:12:43Z");
const SESSION = "s-394";

/** Drive one full session: start with a context carrying the id, then shutdown. */
function session(wiring: any, { id = SESSION, reason = "quit", start = {}, shutdown = {} }: { id?: string; reason?: string; start?: Record<string, any>; shutdown?: Record<string, any> } = {}) {
  const pi = fakePi();
  wiring.register(pi.pi);
  const ctx = { sessionManager: { getSessionId: () => id } };
  pi.fire("session_start", start, ctx);
  return {
    pi,
    ctx,
    shutdown: (overrides = {}) =>
      pi.fire("session_shutdown", { reason, ...shutdown, ...overrides }, ctx),
  };
}

test("AW-01 off registers no listener at all and writes nothing", () => {
  const { root } = project();
  const pi = fakePi();
  createAutoLogSessionWiring({ root, enabled: false }).register(pi.pi);
  assert.deepEqual(pi.registered(), []);
  assert.equal(fs.existsSync(markerPath(root, SESSION)), false);
  assert.equal(fs.readFileSync(path.join(root, "docs/LOGS.md"), "utf8"), "# Session log\n\n");
  fs.rmSync(root, { recursive: true, force: true });
});

test("AW-02 one session writes the marker on start and exactly one entry on shutdown", () => {
  const { root, run } = project();
  const wiring = createAutoLogSessionWiring({ root, enabled: true, now: NOW });
  const driven = session(wiring);
  const marker = readMarker(root, SESSION);
  assert.ok(marker, "session_start must record the marker");
  assert.equal(marker.sha, run(["rev-parse", "--short", "HEAD"]).trim());

  driven.shutdown();
  const journal = fs.readFileSync(path.join(root, "docs/LOGS.md"), "utf8");
  assert.equal(journal, `# Session log\n\n\n${renderEntry({
    timestamp: "2026-11-04T15:12Z",
    branch: "main",
    reason: "quit",
    commits: { count: 0, range: `${marker.sha}…${marker.sha}` },
    files: [],
  })}`);
  assert.equal(fs.existsSync(markerPath(root, SESSION)), false, "the marker is removed with the entry");
  fs.rmSync(root, { recursive: true, force: true });
});

test("AW-02b a shutdown reason outside the entry grammar is normalized, never dropped", () => {
  const { root, run } = project();
  const wiring = createAutoLogSessionWiring({ root, enabled: true, now: NOW });
  const driven = session(wiring);
  const marker = readMarker(root, SESSION)!;
  driven.shutdown({ reason: "session_shutdown" });
  const journal = fs.readFileSync(path.join(root, "docs/LOGS.md"), "utf8");
  assert.equal(journal, `# Session log\n\n\n${renderEntry({
    timestamp: "2026-11-04T15:12Z",
    branch: "main",
    reason: "unknown",
    commits: { count: 0, range: `${marker.sha}…${marker.sha}` },
    files: [],
  })}`);
  fs.rmSync(root, { recursive: true, force: true });
});

test("AW-03 a second shutdown for the same session appends nothing", () => {
  const { root } = project();
  const driven = session(createAutoLogSessionWiring({ root, enabled: true, now: NOW }));
  driven.shutdown();
  const once = fs.readFileSync(path.join(root, "docs/LOGS.md"), "utf8");
  driven.shutdown();
  assert.equal(fs.readFileSync(path.join(root, "docs/LOGS.md"), "utf8"), once);
  fs.rmSync(root, { recursive: true, force: true });
});

test("AW-04 a project without a journal did not opt in: no marker, no entry, no publisher", () => {
  const { root } = project({ journal: false });
  let published = 0;
  const publisher = { name: "spy", publish: () => { published += 1; return { ok: true }; } };
  const driven = session(createAutoLogSessionWiring({ root, enabled: true, now: NOW, extraPublishers: [publisher] }));
  assert.equal(fs.existsSync(markerPath(root, SESSION)), false);
  driven.shutdown();
  assert.equal(fs.existsSync(path.join(root, "docs/LOGS.md")), false, "the journal is never created");
  assert.equal(published, 0);
  fs.rmSync(root, { recursive: true, force: true });
});

test("AW-05 a marker left by another session is never adopted, and only a stale one is swept", () => {
  const { root, run } = project();
  // A crashed session's marker, older than the retention window, and a marker of
  // another session that is still recent. Neither may become this session's range.
  fs.mkdirSync(path.join(root, ".pi"), { recursive: true });
  fs.writeFileSync(markerPath(root, "crashed-session"), "deadbee 1700000000 2023-11-14T22:13Z\n");
  fs.writeFileSync(markerPath(root, "live-elsewhere"), `cafebabe ${Math.floor((NOW() - 60_000) / 1000)} 2026-11-04T15:11Z\n`);

  // This session marks its own HEAD, commits, then shuts down: its range must be
  // the work it did, never the crashed marker's sha.
  const wiring = createAutoLogSessionWiring({ root, enabled: true, now: NOW });
  const pi = fakePi();
  wiring.register(pi.pi);
  const ctx = { sessionManager: { getSessionId: () => SESSION } };
  pi.fire("session_start", {}, ctx);
  fs.writeFileSync(path.join(root, "work.txt"), "w\n");
  run(["add", "."]);
  run(["commit", "-q", "-m", "session work"]);
  pi.fire("session_shutdown", { reason: "quit" }, ctx);
  const journal = fs.readFileSync(path.join(root, "docs/LOGS.md"), "utf8");
  assert.match(journal, /- \*\*Commits:\*\* 1 `/u, "the entry counts this session's commit");
  assert.equal(journal.includes("deadbee"), false, "the crashed marker's sha never reaches the entry");
  assert.equal(fs.existsSync(markerPath(root, "crashed-session")), false, "a stranded marker past the retention window is swept at session start (#623 S3)");
  assert.equal(fs.existsSync(markerPath(root, "live-elsewhere")), true, "another session's recent marker is never touched");
  fs.rmSync(root, { recursive: true, force: true });
});

test("AW-06 a shutdown with no session_start wrote nothing — no entry from an unmarked session", () => {
  const { root } = project();
  const pi = fakePi();
  createAutoLogSessionWiring({ root, enabled: true, now: NOW }).register(pi.pi);
  pi.fire("session_shutdown", { reason: "quit" }, { sessionManager: { getSessionId: () => SESSION } });
  assert.equal(fs.readFileSync(path.join(root, "docs/LOGS.md"), "utf8"), "# Session log\n\n");
  fs.rmSync(root, { recursive: true, force: true });
});

test("AW-07 a failing publisher keeps the local entry and never escapes shutdown", () => {
  const { root } = project();
  const wiring = createAutoLogSessionWiring({
    root,
    enabled: true,
    now: NOW,
    extraPublishers: [
      { name: "boom", publish: () => { throw new Error("backend down"); } },
      { name: "declined", publish: () => ({ ok: false, error: "refused" }) },
    ],
  });
  const driven = session(wiring);
  assert.doesNotThrow(() => driven.shutdown());
  const journal = fs.readFileSync(path.join(root, "docs/LOGS.md"), "utf8");
  assert.match(journal, /^## 2026-11-04T15:12Z — main — auto \(quit\)$/mu);
  fs.rmSync(root, { recursive: true, force: true });
});

test("AW-08 the declared publisher receives the frozen payload, journal first", () => {
  const { root } = project();
  const seen: Array<[string, any]> = [];
  const recorder = (name: string) => ({ name, publish: (facts: any) => { seen.push([name, facts]); return { ok: true }; } });
  const wiring = createAutoLogSessionWiring({
    root,
    enabled: true,
    now: NOW,
    extraPublishers: [recorder("second")],
  });
  session(wiring).shutdown();
  assert.deepEqual(seen.map(([name]) => name), ["second"]);
  const facts = seen[0][1];
  assert.deepEqual(Object.keys(facts).sort(), ["branch", "commits", "files", "reason", "timestamp"]);
  assert.equal(facts.timestamp, "2026-11-04T15:12Z");
  assert.equal(facts.reason, "quit");
  // The same payload the journal rendered from — one shape, no prose.
  assert.equal(JSON.stringify(facts).includes("## "), false);
  fs.rmSync(root, { recursive: true, force: true });
});

test("AW-09 the switch the config resolves to is the switch the wiring obeys", () => {
  const { root } = project();
  const off = fakePi();
  createAutoLogSessionWiring({ root, enabled: false, now: NOW }).register(off.pi);
  assert.deepEqual(off.registered(), [], "off registers nothing to obey it");
  assert.equal(fs.readFileSync(path.join(root, "docs/LOGS.md"), "utf8"), "# Session log\n\n");

  session(createAutoLogSessionWiring({ root, enabled: true, now: NOW }), { id: "session-on" }).shutdown();
  assert.match(fs.readFileSync(path.join(root, "docs/LOGS.md"), "utf8"), /auto \(quit\)/u);
  fs.rmSync(root, { recursive: true, force: true });
});

/* ── S4: the independence matrix ───────────────────────────────────────── */

test("AW-10 telemetry on with the log off writes the ledger row and no journal entry", () => {
  const { root } = project({ ledger: true });
  const pi = fakePi();
  const telemetry = createTelemetryWiring({ root, enabled: true, now: () => NOW(), date: () => "2026-11-04", sessionId: () => "tel-1" });
  telemetry.register(pi.pi);
  createAutoLogSessionWiring({ root, enabled: false, now: NOW }).register(pi.pi);
  assert.deepEqual(pi.registered(), ["agent_settled", "session_shutdown", "session_start", "tool_execution_end", "tool_execution_start", "turn_end", "turn_start"]);
  telemetry.noteCommand("unit-lane", ["394-auto-log-session"]);
  pi.fire("session_start", {}, { sessionManager: { getSessionId: () => "tel-1" } });
  pi.fire("turn_start", { timestamp: NOW() });
  pi.fire("turn_end", { message: { usage: { totalTokens: 120 } } });
  pi.fire("session_shutdown", { reason: "quit" }, { sessionManager: { getSessionId: () => "tel-1" } });
  const ledger = fs.readFileSync(path.join(root, "docs/workflow/TIER_COST.md"), "utf8");
  assert.match(ledger, /^\| 394-auto-log-session \| .* \| 2026-11-04 \| /mu, "telemetry still measured the session");
  assert.equal(fs.readFileSync(path.join(root, "docs/LOGS.md"), "utf8"), "# Session log\n\n", "the log is off");
  fs.rmSync(root, { recursive: true, force: true });
});

test("AW-11 the log on with telemetry off writes the entry and no ledger row", () => {
  const { root } = project({ ledger: true });
  const pi = fakePi();
  createAutoLogSessionWiring({ root, enabled: true, now: NOW }).register(pi.pi);
  const ctx = { sessionManager: { getSessionId: () => SESSION } };
  pi.fire("session_start", {}, ctx);
  pi.fire("session_shutdown", { reason: "quit" }, ctx);
  assert.match(fs.readFileSync(path.join(root, "docs/LOGS.md"), "utf8"), /auto \(quit\)/u);
  assert.equal(fs.readFileSync(path.join(root, "docs/workflow/TIER_COST.md"), "utf8"), TIER_COST_LEDGER, "telemetry is off");
  fs.rmSync(root, { recursive: true, force: true });
});

test("AW-12 in a carrier project the entry goes to a fragment and docs/LOGS.md is untouched (issue #405, AC1)", () => {
  const { root, run } = project();
  fs.mkdirSync(path.join(root, ".agentic-workflow", "journal"), { recursive: true });
  const wiring = createAutoLogSessionWiring({ root, enabled: true, now: NOW });
  const driven = session(wiring);
  const marker = readMarker(root, SESSION);
  assert.ok(marker, "session_start must record the marker");
  driven.shutdown();

  const journal = fs.readFileSync(path.join(root, "docs/LOGS.md"), "utf8");
  assert.equal(journal, "# Session log\n\n", "the merge-to-main aggregator is the only writer of the journal");
  const fragments = fs.readdirSync(path.join(root, ".agentic-workflow", "journal"));
  assert.deepEqual(fragments, ["20261104T151243Z-main-mechanical-s-394.md"], "the name is the grammar's identity, session slug included");
  const fragment = fs.readFileSync(path.join(root, ".agentic-workflow", "journal", fragments[0]), "utf8");
  assert.equal(fragment, renderEntry({
    timestamp: "2026-11-04T15:12Z",
    branch: "main",
    reason: "quit",
    commits: { count: 0, range: `${marker.sha}…${marker.sha}` },
    files: [],
  }));
  fs.rmSync(root, { recursive: true, force: true });
});

/* ── the reliable boundary (#623 S3/S4) ──────────────────────────────── */

// `session_shutdown` fires only when a session runtime is torn down. A host whose
// sessions stay alive between prompts never tears one down, so the marker it
// writes at `session_start` and the entry only the shutdown would publish are
// both stranded. The run boundary (`agent_settled`) is where the entry lands
// instead, and the shutdown stays the fallback for a session that never settled.
// One entry per session, whichever boundary got there first: the journal is
// append-only by the repository's own write gate, so a second boundary could not
// replace the first one's entry.

const entriesIn = (root: string): number => fs.readFileSync(path.join(root, "docs/LOGS.md"), "utf8").split("\n").filter((line: string) => line.startsWith("## ")).length;

test("AW-13 a session that never shuts down still writes its entry at a settled run", () => {
  const { root } = project();
  const wiring = createAutoLogSessionWiring({ root, enabled: true, now: NOW });
  const driven = session(wiring);
  assert.ok(readMarker(root, SESSION), "session_start recorded the marker");

  driven.pi.fire("agent_settled", {}, driven.ctx);

  assert.equal(entriesIn(root), 1, "the settled run published the entry, with no shutdown in sight");
  assert.match(fs.readFileSync(path.join(root, "docs/LOGS.md"), "utf8"), /auto \(settled\)/u, "the entry names the boundary it was written at");
  assert.equal(fs.existsSync(markerPath(root, SESSION)), false, "the marker is removed at the run boundary too");

  driven.shutdown();
  assert.equal(entriesIn(root), 1, "the shutdown adds no second entry: one session, one entry, whatever boundary wrote it");
  fs.rmSync(root, { recursive: true, force: true });
});

test("AW-14 a second settled run adds no second entry, and the shutdown still publishes when no run settled", () => {
  const { root } = project();
  const driven = session(createAutoLogSessionWiring({ root, enabled: true, now: NOW }));
  driven.pi.fire("agent_settled", {}, driven.ctx);
  driven.pi.fire("agent_settled", {}, driven.ctx);
  assert.equal(entriesIn(root), 1, "two settled runs of one session are still one entry");

  // The fallback half: a session whose first boundary is the shutdown.
  const second = session(createAutoLogSessionWiring({ root, enabled: true, now: NOW }), { id: "s-394-b" });
  second.shutdown();
  assert.equal(entriesIn(root), 2, "a session that never settled is written by its shutdown");
  fs.rmSync(root, { recursive: true, force: true });
});
test("AW-15 a project without a journal publishes nothing at the run boundary either", () => {
  const { root } = project({ journal: false });
  const driven = session(createAutoLogSessionWiring({ root, enabled: true, now: NOW }));
  driven.pi.fire("agent_settled", {}, driven.ctx);
  assert.equal(fs.existsSync(path.join(root, "docs/LOGS.md")), false, "no opt-in means no journal, at every boundary");
  fs.rmSync(root, { recursive: true, force: true });
});
