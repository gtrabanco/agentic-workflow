/**
 * telemetry-wiring.ts — attaches the session accumulator to Pi's lifecycle
 * (issue #383 S4/S4b, P5).
 *
 * The accumulator and its sink are pure; this file is the only place that knows
 * Pi exists. It is a factory over a `pi`-shaped object so the suite can drive
 * the six events directly, and so `#394` can add a second sink without touching
 * how the session is observed.
 *
 * Five decisions worth knowing when reading it:
 *
 *  - **The unit comes from the command that was dispatched**, resolved against
 *    the project's own directories. A session that ran no unit-scoped command
 *    emits nothing: a sample without a unit would be a row the ledger cannot
 *    attribute, which is worse than no row.
 *  - **The phase is the same command's name** (#504 S1), from the published
 *    `PHASE_LABELS` vocabulary, and it also rides `AG_WF_PHASE` so a spawned
 *    runner reads the phase in flight from its environment instead of guessing.
 *    A command outside the vocabulary never overwrites the phase it inherits,
 *    and the variable is cleared both at `session_start` and at shutdown: a
 *    later session must not inherit the previous one's phase.
 *  - **The sample names its session.** The sink's idempotency guard compares a
 *    whole row, so the session id in `source` is what keeps a second session of
 *    the same unit — the same day, the same tree — from being written over.
 *  - **A settled run is the boundary, a teardown is only the last one** (#623
 *    S4/S6). `session_shutdown` fires when a runtime is torn down, and a host
 *    whose session stays alive between prompts never tears one down, so the
 *    sample leaves memory at every `agent_settled` and the shutdown flush adds
 *    only what the last run did not already emit.
 *  - **Off registers no listener at all.** A listener that wakes up to find itself
 *    disabled is a cost with no feature, so `enabled: false` means `pi.on` is
 *    never called.
 *  - **The writer rows stay uncommitted until the session ends (cadence revised
 *    2026-12-23; #727's S1a settled-boundary commit withdrawn).** A commit kept
 *    the tracking ledger dirty in every parallel checkout at routine merge
 *    windows, and the shared-merge driver refused an uncommitted side — the
 *    conflict storm the per-settle cadence existed to prevent. The settle
 *    boundary now only writes the row; the commit points are the git-fenced
 *    ones: session end (below), the next session's auto-reconstruct fill, and
 *    the pre-push gate's machine-ledger prelude (#727 S1c), which commits the
 *    class before any push dispatches the pool. The JSONL stream carries every
 *    intermediate sample meanwhile, so waiting loses nothing.
 *  - **A broken destination is said out loud (#690 S3).** The accumulator reports
 *    every sink refusal; this file owns the channel (`onDegraded`, the operator's
 *    `notify` in a session, stderr for a caller that named none) and the latch
 *    that keeps it to one line per sink per session instead of one per run.
 */

import { randomUUID } from "node:crypto";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { createLedgerCommit, type LedgerCommit } from "../ledger-commit.js";
import { createSessionTelemetry, isSkillCommand, phaseFromCommand, unitFromCommand, type TelemetrySink } from "@gtrabanco/pi-core/session-telemetry";
import { createExternalWriterSink } from "../telemetry-external-writer.js";
import type { TelemetryIdentity } from "../telemetry-identity.js";
import { createJsonlSink, createLedgerSink } from "../telemetry-sinks.js";

/**
 * The events this wiring listens to.
 *
 * `agent_settled` is the emission boundary (#623 S4/S6): it fires after every
 * settled run, in every host, so a session that never tears down still emits —
 * `session_shutdown` stays the final flush, not the only one.
 */
export const TELEMETRY_EVENTS = Object.freeze([
  "session_start",
  "turn_start",
  "turn_end",
  "tool_execution_start",
  "tool_execution_end",
  "agent_settled",
  "session_shutdown",
] as const);

/** The slice of `pi` the wiring needs. Pi hands every handler its context. */
export interface PiLike {
  on(event: string, handler: (event?: unknown, ctx?: unknown) => void): void;
  /**
   * Persist a custom entry in the session transcript (`pi.appendEntry`). A host
   * without it still runs: the sample keeps its per-tool breakdown on the tail
   * and no transcript entry is invented (the unit suite's fake `pi` has none).
   */
  appendEntry?(customType: string, data: unknown): void;
}

/** The custom-entry type the reconstructor sums `tool_ms` from (#1030 S3/O4). */
export const TOOL_TIMING_ENTRY_TYPE = "pi-workflows:tool-timing";

/** How many unfinished tool calls the wiring remembers before it stops tracking. */
const MAX_ACTIVE_TOOL_TIMINGS = 400;

export interface TelemetryWiringOptions {
  readonly root: string;
  readonly enabled: boolean;
  readonly sinks?: readonly TelemetrySink[];
  /** Where the ledger lives, relative to `root`. */
  readonly ledgerPath?: string;
  /**
   * Where the per-session JSONL file lives (#504 S3). Absent means the ledger is
   * the only destination — the resolver in the extension passes the configured
   * path, so a test that wants one sink can ask for one.
   */
  readonly jsonFile?: string;
  /** How many paths this session changed; injected so the suite owns git too. */
  readonly changedPaths?: () => number;
  /** The HEAD the session started on, captured at `session_start`. */
  readonly sessionStartSha?: () => string;
  /**
   * The work's wider identity, resolved from the unit the session named (#855).
   * Injected so the suite owns the checkout; absent leaves every identity field
   * `null`, which is what a caller outside a project honestly has.
   */
  readonly identity?: (unit: string | null) => TelemetryIdentity;
  /**
   * The stats the operator disabled (`telemetry.disabledStats`, #855 S14). Each
   * one is `null` in every sample the sinks receive.
   */
  readonly disabled?: readonly string[];
  /**
   * The operator's declared egress (#855 S14). Additive beside the ledger and the
   * JSONL, spawned without a shell, and absent unless the config declares it.
   */
  readonly writer?: { readonly command: string; readonly args?: readonly string[]; readonly timeoutMs?: number };
  /**
   * The empty-ledger fill (#855 S11): run once per instance at `session_start`.
   * The extension supplies the real one; a suite injects a recorder.
   */
  readonly autoReconstruct?: () => unknown;
  /**
   * The id of the session being measured, so two sessions that touch the same
   * unit on the same day are two samples instead of one. Read lazily: the
   * caller already holds the live context when it builds the wiring.
   */
  readonly sessionId?: () => string | undefined;
  /**
   * Where a sink's refusal is reported (#690 S3). The adapter passes the
   * operator's own `notify`, so a broken destination is said out loud; a caller
   * that names none gets one stderr line, the one channel every host has.
   */
  readonly onDegraded?: (message: string) => void;
  /**
   * The teardown's machine-ledger commit (issue #727 S1a). Absent builds the
   * real one over this project; the suite injects a recorder so no case spawns a
   * crate, and a caller can pass `null` to opt a host out entirely.
   */
  readonly ledgerCommit?: LedgerCommit | null;
  readonly now?: () => number;
  readonly date?: () => string;
  readonly source?: string;
}

export interface TelemetryWiring {
  /** Note a dispatched command, so the session knows which unit it is working on. */
  noteCommand(command: string, args: readonly string[]): void;
  register(pi: PiLike): void;
}

const DEFAULT_LEDGER = "docs/workflow/TIER_COST.md";

/**
 * The session id pi hands a handler in its context (`ctx.sessionManager`). It is
 * read defensively: the wiring must stay a factory over a `pi`-shaped object, and
 * a context without a session manager is a caller that simply named no id.
 */
function sessionIdOf(ctx: unknown): string | undefined {
  const manager = (ctx as { sessionManager?: { getSessionId?: () => unknown } } | undefined)?.sessionManager;
  const id = manager?.getSessionId?.();
  return typeof id === "string" && id !== "" ? id : undefined;
}

/** `git` in the project, or `""` when the project is not a repository. */
function git(root: string, args: string[]): string {
  try {
    return execFileSync("git", ["-C", root, ...args], { encoding: "utf8" });
  } catch {
    return "";
  }
}

/**
 * How many distinct paths this session touched: the commits since the HEAD it
 * started on, plus whatever is still uncommitted. It is the session's own scope —
 * not the branch's — because the sample is the session's cost, and a long-lived
 * branch would otherwise be charged to whichever unit happened to end it.
 */
export function sessionChangedPaths(root: string, startSha: string): number {
  const paths = new Set<string>();
  for (const line of git(root, ["diff", "--name-only", `${startSha}..HEAD`]).split("\n")) {
    if (line.trim()) paths.add(line.trim());
  }
  for (const line of git(root, ["status", "--porcelain=v1"]).split("\n")) {
    const path = line.slice(3).trim();
    if (path) paths.add(path);
  }
  return paths.size;
}

/**
 * Build the wiring. Everything it cannot know is injected: the project root, the
 * sinks, the clock, the path count, the session id and the session's starting
 * commit.
 */
export function createTelemetryWiring(options: TelemetryWiringOptions): TelemetryWiring {
  const sinks = [
    ...(options.sinks ?? [
      createLedgerSink({ ledgerPath: options.ledgerPath ?? `${options.root}/${DEFAULT_LEDGER}` }),
      // Only when a path is configured: the ledger stays the one destination a
      // project always has, and a caller that names no file gets no file.
      ...(options.jsonFile ? [createJsonlSink({ path: options.jsonFile })] : []),
    ]),
    // The operator's own egress rides beside the local stores, never instead of
    // them: a declared writer is one more destination, and its refusals travel
    // the same report as every other sink's.
    ...(options.writer ? [createExternalWriterSink(options.writer)] : []),
  ];
  const now = options.now ?? Date.now;
  const date = options.date ?? (() => new Date(now()).toISOString().slice(0, 10));
  const startSha = options.sessionStartSha ?? (() => git(options.root, ["rev-parse", "HEAD"]).trim());
  let start = "";
  const changedPaths = options.changedPaths ?? (() => sessionChangedPaths(options.root, start || "HEAD"));

  let fromContext: string | undefined;
  let identity: string | undefined;
  /**
   * The identity of this session. Pi's own id when the caller or the context
   * has one, and otherwise a fresh one for this instance: one extension instance
   * is one session, so a caller that names nothing still cannot collide with
   * another session. An unnamed sample that merged with the next one would be the
   * silent loss the ledger's guard exists to avoid.
   */
  function identityOf(): string {
    if (identity === undefined) {
      const given = options.sessionId?.() ?? fromContext;
      identity = given !== undefined && given !== "" ? given : `instance-${randomUUID()}`;
    }
    return identity;
  }

  /**
   * The provenance string the ledger stores. The session half is what keeps two
   * sessions of one unit on one day apart: without it they collapse into the
   * same row, and the second is silently lost.
   */
  const source = (): string => options.source ?? `pi:session=${identityOf()}`;

  let unit: string | null = null;
  let phase: string | null = null;
  /** The session's first edge, captured at `session_start` (#855 S3). */
  let startedAt: number | null = null;
  /** The empty-ledger fill already ran: one instance fills at most once. */
  let reconstructed = false;
  let accumulator: ReturnType<typeof createSessionTelemetry> | null = null;

  /**
   * The degraded report (#690 S3). A broken sink fails on **every** emission, so
   * the latch is what keeps a repair request audible without turning it into one
   * line per settled run: the first failure per sink `name` is reported, and the
   * rest of the session's are already represented by it.
   */
  const report = options.onDegraded ?? ((message: string) => void process.stderr.write(`${message}\n`));
  // A teardown commit that fails is reported through the same channel a broken
  // sink uses: one line per session, and never a thrown shutdown.
  const ledgerCommit =
    options.ledgerCommit === undefined
      ? createLedgerCommit({ root: options.root, enabled: options.enabled, report })
      : options.ledgerCommit;
  const reportedSinks = new Set<string>();

  function reportSinkFailure(failure: { readonly sink: string; readonly error: unknown }): void {
    if (reportedSinks.has(failure.sink)) return;
    reportedSinks.add(failure.sink);
    const reason = failure.error instanceof Error ? failure.error.message : String(failure.error);
    const message = `pi-agentic-workflow: telemetry sink "${failure.sink}" could not write the sample — ${reason}`;
    try {
      report(message);
    } catch {
      // The caller's channel died under us. The failure is still not silent: the
      // one channel every host has carries it.
      process.stderr.write(`${message}\n`);
    }
  }

  function build(): ReturnType<typeof createSessionTelemetry> {
    start = startSha();
    const unitDocWrite = resolveUnitDocWrite();
    if (unit === null && unitDocWrite !== null) unit = unitDocWrite;
    const current = unit;
    const accumulator = createSessionTelemetry({
      enabled: true,
      // Read when the sample is written: a route that arrives after the
      // accumulator exists (a dispatched command, a unit-doc write) names the
      // unit then, and the sample the session actually settles with carries it.
      unit: () => unit,
      phase,
      changedPaths,
      sinks,
      now,
      date,
      source,
      // The identity is read when the sample is written, from the unit the
      // session named: a branch or a unit doc can change mid-session, and the
      // sample belongs to the work the session actually did. An unattributed
      // session still answers the branch's PR: `resolveIdentity` reads it with
      // a null unit.
      identity: options.identity ? () => options.identity?.(current) ?? { pr: null, issue: null, title: null } : undefined,
      disabled: options.disabled,
      onSinkError: reportSinkFailure,
    });
    // A session that started before its first command keeps that earlier edge: a
    // window measured from the command would shorten the session it measures.
    if (startedAt !== null) accumulator.onSessionStart({ timestamp: startedAt });
    return accumulator;
  }

  /**
   * The unit a unit-doc write named, or `null` when the session wrote none
   * (#1030 S1 git-hinted route). The evidence is the path the write/edit tool
   * call carried: a `<root>/docs/(fix|features)/<unit>/…` target whose unit
   * directory exists — the same census rule the reconstructor uses, so the two
   * producers agree by construction. A path that names no existing unit answers
   * `null`, never an invented name.
   */
  function resolveUnitDocWrite(): string | null {
    const written = lastUnitDocWrite;
    if (written === null) return null;
    const resolved = written.startsWith(options.root) ? written.slice(options.root.length).replace(/^[\\/]+/, "") : written;
    const match = /^docs\/(?:fix|features)\/([0-9]+-[a-z0-9-]+)\//.exec(resolved);
    if (match === null) return null;
    // The census rule: a unit directory that does not exist is not a unit
    // (the same rule `unitFromCommand` and the reconstructor apply).
    for (const tree of ["docs/fix", "docs/features"]) {
      try {
        if (fs.statSync(`${options.root}/${tree}/${match[1]}`).isDirectory()) return match[1];
      } catch {
        continue;
      }
    }
    return null;
  }

  /** The last path a write/edit tool call carried; the git-hinted evidence (#1030). */
  let lastUnitDocWrite: string | null = null;

  /** The unfinished tool calls, keyed by the id Pi pairs them on. */
  const activeToolStarts = new Map<string, { toolName: string; startedAt: number }>();

  /**
   * Persist one finished tool call as the transcript's timing entry (#1030
   * S3/O4): the reconstructor reads `tool_ms` and `tools_by_name` off these, so
   * a live session and a reconstructed one of the same session answer the same
   * detail. A host without `appendEntry` has no transcript to write into — the
   * sample keeps its tail breakdown and nothing is invented here.
   */
  /** The `pi` the handlers were registered on, for the entry writer beside them. */
  let registeredPi: PiLike | null = null;

  function appendToolTiming(entry: {
    toolCallId: string;
    toolName: string;
    startedAt: number;
    completedAt: number;
    durationMs: number;
    isError: boolean;
  }): void {
    try {
      registeredPi?.appendEntry?.(TOOL_TIMING_ENTRY_TYPE, entry);
    } catch {
      // A host that refuses the entry costs the transcript its timing line, not
      // the session its sample: the wiring never throws out of an event handler.
    }
  }

  /** Compose the accumulator once the session has done measurable work (#1030 S1). */
  function compose(): void {
    accumulator ??= build();
  }

  /** The corpus a dispatched command feeds: the command, and the skill it names. */
  function noteCorpus(command: string): void {
    accumulator?.noteUsage("subcommands", command);
    if (isSkillCommand(command)) accumulator?.noteUsage("skills", command);
  }

  return {
    noteCommand(command, args) {
      if (!options.enabled) return;
      // The command's own name is the phase, whichever command it is: a runner
      // spawned from here reads it from the environment it inherits. A name the
      // vocabulary does not publish (a typo, a host command) is not a phase and
      // leaves the one already in flight untouched.
      const resolvedPhase = phaseFromCommand(command);
      if (resolvedPhase !== null) process.env.AG_WF_PHASE = resolvedPhase;
      const resolved = unitFromCommand(options.root, command, args);
      if (resolved !== null) {
        unit = resolved;
        phase ??= resolvedPhase;
        // A second command in the same session keeps the first unit it named: the
        // sample belongs to the work the session actually did, and re-pointing it
        // mid-session would attribute the tokens to the last thing typed.
        accumulator ??= build();
      }
      // The phase transition (#946): a command that names a phase different from
      // the one in flight slices the accumulator, so the next settled run emits
      // that phase's own row (source spelled `#<phase>`) instead of growing the
      // row already written. A command outside the vocabulary names no phase and
      // leaves the boundary where it was.
      if (resolvedPhase !== null) accumulator?.notePhase(resolvedPhase);
      // The corpus records every dispatched command, unit-scoped or not: which
      // commands a session ran is the question the usage corpus answers (#855 S13).
      noteCorpus(command);
    },

    register(pi) {
      if (!options.enabled) return;
      registeredPi = pi;
      pi.on("session_start", (_event, ctx) => {
        fromContext = sessionIdOf(ctx);
        // The phase in flight belonged to another session — a host that keeps
        // sessions alive can start a new one in the same process, so the starting
        // session clears it rather than inheriting it (#623 S3).
        delete process.env.AG_WF_PHASE;
        // The session's first edge (#855 S3): captured here, before the first
        // command, so the window measures the session and not the dispatch.
        startedAt ??= now();
        // #1030 S1: composition covers every route — the accumulator exists at
        // session start with `unit: null` until a route attributes one, instead
        // of a session that named no unit writing nothing at all.
        compose();
        accumulator?.onSessionStart({ timestamp: startedAt });
        // The empty-ledger fill (#855 S11), once per instance. It runs after the
        // accumulator exists and reports its own failure: a fill that cannot run
        // costs this session nothing.
        if (!reconstructed && options.autoReconstruct !== undefined) {
          reconstructed = true;
          try {
            options.autoReconstruct();
          } catch (error) {
            report(`pi-agentic-workflow: telemetry auto-reconstruction failed — ${error instanceof Error ? error.message : String(error)}`);
          }
        }
      });
      pi.on("turn_start", (event) => accumulator?.onTurnStart((event ?? {}) as { timestamp?: number }));
      pi.on("turn_end", (event) => accumulator?.onTurnEnd((event ?? {}) as { message?: { usage?: Record<string, number>; model?: string; provider?: string } }));
      // #1030 S1 — the git-hinted route: a write/edit tool call whose path names
      // a unit directory (docs/(fix|features)/<NN-slug>/…) attributes the
      // session the way a dispatched command would, so a session that edits a
      // unit doc without ever typing a command still composes an attributed
      // sample. A path naming no existing unit attributes nothing.
      pi.on("tool_execution_start", (event) => {
        const payload = (event ?? {}) as { toolCallId?: string; toolName?: string; args?: Record<string, unknown> };
        // The timing entry's opening edge: every tool call, not only the two
        // whose path can attribute a unit (#1030 S3/O4).
        const id = typeof payload.toolCallId === "string" ? payload.toolCallId : "";
        if (id !== "" && typeof payload.toolName === "string" && payload.toolName !== "") {
          if (activeToolStarts.size < MAX_ACTIVE_TOOL_TIMINGS) {
            activeToolStarts.set(id, { toolName: payload.toolName, startedAt: now() });
          }
        }
        if (payload.toolName !== "write" && payload.toolName !== "edit") return;
        const file = typeof payload.args?.path === "string" ? payload.args.path : null;
        if (file === null) return;
        lastUnitDocWrite = file;
        if (unit === null) {
          const resolved = resolveUnitDocWrite();
          if (resolved !== null) unit = resolved;
        }
        compose();
      });
      pi.on("tool_execution_end", (event) => {
        const payload = (event ?? {}) as { toolCallId?: string; durationMs?: number; toolName?: string; isError?: boolean };
        const id = typeof payload.toolCallId === "string" ? payload.toolCallId : "";
        const completedAt = now();
        const started = activeToolStarts.get(id);
        const toolName = typeof payload.toolName === "string" && payload.toolName !== "" ? payload.toolName : started?.toolName ?? "";
        if (toolName !== "") {
          if (started !== undefined) activeToolStarts.delete(id);
          const durationMs =
            typeof payload.durationMs === "number"
              ? Math.max(0, Math.round(payload.durationMs))
              : started === undefined
                ? 0
                : Math.max(0, completedAt - started.startedAt);
          // An unpaired end (no recorded start) still measures its own duration,
          // bounded by the event: a call that skipped `tool_execution_start` is
          // still a finished call the transcript has to answer for.
          appendToolTiming({
            toolCallId: id,
            toolName,
            startedAt: started?.startedAt ?? Math.max(0, completedAt - durationMs),
            completedAt,
            durationMs,
            isError: payload.isError === true,
          });
        }
        accumulator?.onToolEnd({ durationMs: payload.durationMs, name: payload.toolName });
      });
      // The run boundary (#623 S4/S6): a settled run is the reliable unit of
      // observation, so the sample leaves memory at every settled run instead of
      // waiting for a teardown the host may never perform. The accumulator drops
      // a re-emission of the same sample, so a host that settles twice without
      // new activity writes nothing twice. The row stays uncommitted machine
      // ledger bytes here (cadence revised 2026-12-23): committing per settle
      // kept the tracking ledger dirty across the routine merge windows, and a
      // push already commits the pending rows — the gate's machine-ledger
      // prelude (#727 S1c) — before the pool dispatches.
      pi.on("agent_settled", () => {
        accumulator?.emit();
      });
      pi.on("session_shutdown", () => {
        const written = accumulator?.flush();
        activeToolStarts.clear();
        // After the flush, never before: the row the session just wrote is the
        // one this commits, which is what made an in-session commit impossible.
        // A flush that wrote nothing has nothing to carry.
        if (written != null) ledgerCommit?.commit();
        // The phase in flight belonged to this session: a later one must not
        // inherit it. Deleting here is the other half of setting it in
        // `noteCommand`.
        delete process.env.AG_WF_PHASE;
      });
    },
  };
}
