/**
 * session-telemetry.ts — the session accumulator and its sinks (issue #383,
 * S4/S4a/S4b). It is the one place a unit's cost is observed from inside the
 * runtime that spent it: the model provider's own token counts and the tool
 * runtime's monotonic durations, accumulated per turn and emitted to every
 * registered sink — at each settled run (`emit()`) and once more at teardown
 * (`flush()`), which writes nothing when the last run already emitted the same
 * value.
 *
 * Five rules, each a test in `test/session-telemetry.test.mjs`:
 *
 *  - **Turn boundaries, never a session span.** A session's first and last
 *    timestamps measure how long a person was away. A turn's window, minus the
 *    tools it ran, is the closest honest reading of what the model did.
 *  - **Content-free.** The payload carries a unit id and numbers. No prompt
 *    text, no model output, no diff, no file content — the accumulator never
 *    receives any of them, so no sink can leak what it was never given.
 *  - **Measured when written, never snapshotted early.** The path count and the
 *    provenance string may be functions, resolved as the sample is taken: a
 *    value captured when the accumulator was built describes the tree and the
 *    run *before* the work the sample exists to record.
 *  - **A run boundary emits, a teardown closes (#623 S4/S6).** `emit()` writes
 *    the cumulative sample at a settled run and drops a re-emission of the value
 *    the sinks already hold; `flush()` is the final, latched emission. That is
 *    what lets a session that never shuts down keep emitting without duplicating,
 *    and what keeps the shutdown from adding a second copy of the last run's row.
 *  - **A phase transition is an emission boundary (#946).** A settled run that
 *    ends in a different phase than the last written row emits *that phase's*
 *    own row with its own counts, and the source string carries the phase
 *    discriminator (`pi:session=<id>#<phase>`) so the ledger's session-only
 *    dedup guard never collapses two phases of one session. A session that ran
 *    one phase emits one row, identical to what it emitted before #946.
 *  - **Off means absent.** A disabled accumulator emits nothing and reports
 *    nothing; it never estimates the sample it did not take.
 *  - **A refusal is reported, never swallowed (#690 S3).** A sink that refuses
 *    its sample costs the others nothing — and costs nobody their silence: the
 *    failure travels to `onSinkError` with the sink's name and the refusal's
 *    reason, so a destination that fails on every emission is a stated defect
 *    instead of an empty file nobody hears about.
 *
 * The log writer (#394) consumes this module as a second sink, which is why the
 * interface here is a sink and not a hardcoded writer.
 */

import fs from "node:fs";
import path from "node:path";

import { PHASE_LABELS, TELEMETRY_PHASE_SOURCE_DISCRIMINATOR } from "@gtrabanco/agentic-workflow-schema";

/** The provider's usage record for one assistant message; every field optional. */
export interface MessageUsage {
  totalTokens?: number;
  input?: number;
  output?: number;
  cacheRead?: number;
  cacheWrite?: number;
  reasoning?: number;
}

/**
 * One unit sample — the numbers only, in the ledger's own column order.
 *
 * #504 widened it: `phase`, `version` and `model` name the work, and the five
 * provider fields break `tokens` down, so a cost regression can be attributed
 * to a work type instead of a single opaque number. The eight fields #383
 * shipped keep their meaning; `tokens` is still the provider's own total.
 *
 * #855 appended the analytics tail: the wider identity (`provider`, `pr`,
 * `issue`, `title`), the session's own window (`started_at`, `ended_at`,
 * `duration_ms`) and the usage corpus (`subcommands`, `skills`, `tools`,
 * `mcps`). A tail field is `null` when the session honestly could not observe
 * it *or* when the operator disabled it — the two absences read the same way,
 * and `0` always means a measured zero.
 */
export interface TelemetrySample {
  /** The crate's ledger writer indexes every sample by published column name. */
  readonly [field: string]: string | number | null;
  /**
   * The unit the session worked on, or `null` when no route attributed one
   * (#1030 S1). A null unit is the ledger's own spelling for an honest
   * unattributed row — never an invented name.
   */
  readonly unit: string | null;
  readonly phase: string | null;
  readonly version: string | null;
  readonly model: string | null;
  readonly changed_paths: number | null;
  readonly tokens: number | null;
  readonly turns: number | null;
  readonly input_tokens: number | null;
  readonly output_tokens: number | null;
  readonly cache_read_tokens: number | null;
  readonly cache_write_tokens: number | null;
  readonly reasoning_tokens: number | null;
  readonly model_ms: number | null;
  readonly tool_ms: number | null;
  readonly observed: string;
  readonly source: string;
  readonly provider: string | null;
  readonly pr: number | null;
  readonly issue: number | null;
  readonly title: string | null;
  readonly started_at: string | null;
  readonly ended_at: string | null;
  readonly duration_ms: number | null;
  readonly subcommands: string | null;
  readonly skills: string | null;
  readonly tools: string | null;
  readonly mcps: string | null;
}

/** What a session can derive about the work it is doing, when asked at emit time. */
export interface TelemetryIdentity {
  readonly pr?: number | null;
  readonly issue?: number | null;
  readonly title?: string | null;
}

/** The corpora a session accumulates; each one is a sorted token list. */
export type TelemetryUsageKind = "subcommands" | "skills";

/** The closed abort classes a failed turn is classified into (#1030 S5). */
export const ABORT_CLASSES = Object.freeze(["cancel-signal", "provider-retryable", "hard-failure"] as const);

/** One abort class, from the closed published set. */
export type AbortClass = (typeof ABORT_CLASSES)[number];

/** The longest error text the tail carries; the keywords lead the message. */
export const ERROR_TEXT_LIMIT = 200;

/**
 * The lifecycle tail a sample travels with (#1030 S4/S5). It is the second
 * argument a sink receives — beside the published 27-field sample, never inside
 * it: the ledger grammar (`tier-cost@2`/`@3`) keeps its scored columns, and the
 * richer readings ride the JSONL line alone. Every value answers from events Pi
 * already emits and the tool-call arguments the workflow already uses; no model
 * ever enters the extraction.
 */
export interface TelemetryTail {
  /** `cancel-signal=1,hard-failure=0,provider-retryable=2` — the closed abort ledger. */
  readonly aborts: string | null;
  /** Milliseconds of wait the session spent in post-failure gaps, never model time. */
  readonly stall_ms: number | null;
  /** The abort class that caused the biggest stall, or `null` when no stall was measured. */
  readonly stall_cause: string | null;
  /** Bounded text of the error that caused the stall; the keywords lead, never a prompt. */
  readonly error: string | null;
  /**
   * The per-tool breakdown as a JSON string (`{"bash":300,"read":200}`), the
   * same key and shape the reconstructor writes for the same detail (#1030 O4),
   * and absent when the session ran no tool at all: absence stays absence.
   */
  readonly tools_by_name?: string | null;
}

/** A destination for one sample, with the lifecycle tail beside it when there is one. */
export interface TelemetrySink {
  readonly name: string;
  write(sample: TelemetrySample, tail?: TelemetryTail | null): void;
}

/**
 * One sink's refusal: which destination lost the sample, and why (#690 S3).
 * `error` is the sink's own throw, passed through untouched so the report can
 * carry the reason the writer itself chose — a ledger that refuses a missing
 * grammar and one that refuses a full disk read very differently.
 */
export interface TelemetrySinkFailure {
  readonly sink: string;
  readonly error: unknown;
}

export interface SessionTelemetryOptions {
  /** The telemetry switch; `false` disables counting and emission entirely. */
  readonly enabled: boolean;
  /**
   * The unit the session is working on, as its directory is named — or `null`
   * when no route attributed one (#1030 S1): the sample then carries the
   * literal null unit instead of the session writing nothing. A function is
   * resolved when the sample is written, which is the moment a route that
   * arrives mid-session (`noteCommand`, a unit-doc write) can name the unit.
   */
  readonly unit: string | null | (() => string | null);
  /**
   * The command that named the unit, from the closed `PHASE_LABELS` vocabulary.
   * Absent means the sample names no phase, which is what a caller outside a
   * dispatched command honestly has.
   */
  readonly phase?: string | null;
  /**
   * The producing package's version. Defaults to this package's own manifest —
   * the value a row traces back to — and is injectable for the same reason the
   * clock is: so the suite owns it.
   */
  readonly version?: string | null;
  /**
   * How many paths this session changed. A function is evaluated when the sample
   * is written, which is the only moment the answer is known: a count taken when
   * the accumulator was built would describe the tree before the session worked.
   */
  readonly changedPaths?: number | (() => number);
  readonly sinks?: readonly TelemetrySink[];
  /**
   * Where a sink's refusal is reported. Absent means the caller has no channel
   * to report through, which is an honest absence for a caller with none; the
   * wiring that owns the session supplies one.
   */
  readonly onSinkError?: (failure: TelemetrySinkFailure) => void;
  /** Milliseconds since the epoch; injected so the suite owns the clock. */
  readonly now?: () => number;
  /** `YYYY-MM-DD`; injected for the same reason. */
  readonly date?: () => string;
  /**
   * The producer's provenance string, so a sample traces back to its run. A
   * function is resolved at emit time, which is how one builder can name the
   * session it is about to measure.
   */
  readonly source?: string | (() => string);
  /**
   * The work's wider identity (#855): PR, issue and title, resolved when the
   * sample is written — a branch or a unit doc can change mid-session, and a
   * value read at build time would describe the tree before the work.
   */
  readonly identity?: () => TelemetryIdentity;
  /**
   * The stats the operator disabled (`telemetry.disabledStats`, #855 S14). A
   * disabled field is `null` in every sample — absent, never a zero. The three
   * identity keys are not stats and are refused by the config that names them.
   */
  readonly disabled?: readonly string[];
}

export interface TurnEndMessage {
  readonly usage?: MessageUsage;
  readonly model?: string;
  readonly provider?: string;
  /** Pi's `stopReason` on the assistant message: `stop`, `error`, `aborted`, `length`, … */
  readonly stopReason?: string;
  /** The provider or session error text; bounded to the leading keywords by the tail. */
  readonly errorMessage?: string;
}

export interface SessionTelemetry {
  /** The session's start, which is the window's first edge (#855 S3). */
  onSessionStart(event?: { timestamp?: number }): void;
  onTurnStart(event: { timestamp?: number }): void;
  onTurnEnd(event: { message?: TurnEndMessage }): void;
  /**
   * One finished tool: its duration is tool time, and its name is a usage fact —
   * a `mcp__<server>__<tool>` name also names the MCP server the session used.
   */
  onToolEnd(event: { durationMs?: number; name?: string }): void;
  /** Note a dispatched command (and, when it is one, the skill it belongs to). */
  noteUsage(kind: TelemetryUsageKind, name: string): void;
  /**
   * Note the phase now in flight (#946). A phase different from the one the last
   * written row carried slices the counters: the next emission carries only that
   * phase's work, under its own source identity. A command that names no phase
   * (or the one already in flight) leaves the accumulator whole — the boundary
   * is a transition, never a notification.
   */
  notePhase(phase: string | null): void;
  /** The counters as a sample, without emitting it. */
  peek(): TelemetrySample | null;
  /**
   * Emit the current cumulative sample at a run boundary. Returns the sample it
   * wrote, or `null` when there was nothing new: a disabled accumulator, a
   * closed session, or the same value the sinks already hold (a re-emission is
   * not a second sample).
   */
  emit(): TelemetrySample | null;
  /** Emit the final sample to every sink, once; a second call emits nothing. */
  flush(): TelemetrySample | null;
}

const EPOCH_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** The provider's own token count: the total when given, else its parts. */
function tokensOf(usage: MessageUsage | undefined): number {
  if (!usage) return 0;
  if (typeof usage.totalTokens === "number") return Math.max(0, Math.trunc(usage.totalTokens));
  return sumOf(usage);
}

/** One provider field as a non-negative integer; an absent field is a zero. */
function countOf(value: number | undefined): number {
  return typeof value === "number" ? Math.max(0, Math.trunc(value)) : 0;
}

/** The five provider fields, summed — the total when the provider names none. */
function sumOf(usage: MessageUsage): number {
  return [usage.input, usage.output, usage.cacheRead, usage.cacheWrite, usage.reasoning]
    .reduce<number>((sum, part) => sum + countOf(part), 0);
}

let cachedVersion: string | null | undefined;

/**
 * The package's own version, read from its manifest.
 *
 * `dist/session-telemetry.js` sits one directory below the manifest, so the
 * path is the same in the source tree and in a packed install. A package whose
 * manifest cannot be read answers `null` rather than a literal nobody bumped.
 */
export function packageVersion(): string | null {
  if (cachedVersion === undefined) {
    try {
      const manifest = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { version?: unknown };
      cachedVersion = typeof manifest.version === "string" && manifest.version !== "" ? manifest.version : null;
    } catch {
      cachedVersion = null;
    }
  }
  return cachedVersion;
}

/**
 * The phase a dispatched command names, or `null` for a name the vocabulary does
 * not publish. The set is closed: a command that ran without being registered is
 * a coverage defect the repository's own test catches (`S7`), never a label
 * invented here.
 */
export function phaseFromCommand(command: string): string | null {
  return (PHASE_LABELS as readonly string[]).includes(command) ? command : null;
}

/**
 * The labels that are native commands this package registers in code, not
 * skills a project installs. The vocabulary publishes both in one list because a
 * sample names whatever was dispatched; the usage corpus (#855 S13) splits them,
 * and this set is the split's only home — the six names are the ones the
 * `PHASE_LABELS` docblock already accounts for.
 */
export const NATIVE_COMMANDS = Object.freeze([
  "advance",
  "flow",
  "draft",
  "aw-index",
  "agentic-workflow-settings",
  "aw-settings",
] as const);

/** Whether a dispatched command names a skill rather than a native command. */
export function isSkillCommand(command: string): boolean {
  return phaseFromCommand(command) !== null && !(NATIVE_COMMANDS as readonly string[]).includes(command);
}

/**
 * The accumulator. Event handlers are safe to call in any order and any number
 * of times: an unbalanced `onToolEnd` still counts, a `onTurnEnd` with no open
 * window counts its tokens and zero milliseconds.
 */
export function createSessionTelemetry(options: SessionTelemetryOptions): SessionTelemetry {
  const now = options.now ?? Date.now;
  const date = options.date ?? (() => new Date(now()).toISOString().slice(0, 10));
  const sinks = options.sinks ?? [];
  const source = options.source ?? "pi:session";
  const changedPaths = options.changedPaths ?? 0;

  const disabled = new Set(options.disabled ?? []);
  const usage: Record<TelemetryUsageKind, Set<string>> = { subcommands: new Set(), skills: new Set() };
  const toolNames = new Set<string>();
  const mcpServers = new Set<string>();

  let tokens = 0;
  let turns = 0;
  /** A dispatched command was noted: the session did workflow work (#1030 S1). */
  let notedCommand = false;
  let modelMs = 0;
  let toolMs = 0;
  /** Per-tool millisecond totals, keyed by the tool's own name (#1030 O4). */
  const toolMsByName = new Map<string, number>();
  let windowStart: number | null = null;
  let windowToolMs = 0;
  /** The closed abort ledger: one count per class of the published set. */
  const aborts: Record<AbortClass, number> = { "cancel-signal": 0, "provider-retryable": 0, "hard-failure": 0 };
  /** Waits measured in post-failure gaps, never summed into any model time. */
  let stallMs = 0;
  let sawStall = false;
  /** The class of the last failed turn: the cause the next gap is charged to. */
  let pendingStallCause: AbortClass | null = null;
  /** The class the largest measured stall is charged to, kept for the tail. */
  let stallCause: AbortClass | null = null;
  /** Bounded error text of the last failed turn. */
  let lastError: string | null = null;
  /** The end of the last turn, to measure the gap before the next one. */
  let lastTurnEnd: number | null = null;
  /** The session's first edge, from `onSessionStart`; absent means no window. */
  let sessionStart: number | null = null;
  /** The final flush happened: the session is closed, no boundary may emit. */
  let emitted = false;
  /** The identity of the last sample the sinks received, so a re-emission is dropped. */
  let lastWritten = "";
  /** The phase in flight; the source suffix and the phase column read it (#946). */
  let phase: string | null = options.phase ?? null;
  // The provider's own fields, accumulated beside the total they belong to.
  const tokenFields = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, reasoning: 0 };
  // Which model and provider served which turns. A session may switch both, and
  // the sample is the session's cost: it names the majority's, first seen on a tie.
  const modelTurns = new Map<string, number>();
  const providerTurns = new Map<string, number>();

  /** The name that served most turns, first seen on a tie, or `null` for none. */
  function majorityOf(counts: Map<string, number>): string | null {
    let best: string | null = null;
    let bestTurns = 0;
    for (const [name, served] of counts) {
      if (served > bestTurns) {
        best = name;
        bestTurns = served;
      }
    }
    return best;
  }

  function modelOf(): string | null {
    return majorityOf(modelTurns);
  }

  /** A corpus as a sorted, comma-joined list, or `null` when nothing was seen. */
  function corpusOf(names: Set<string>): string | null {
    return names.size === 0 ? null : [...names].sort().join(",");
  }

  /** `null` for a stat the operator disabled: absent, never a zero (#855 S14). */
  function kept<T>(field: string, value: T): T | null {
    return disabled.has(field) ? null : value;
  }

  /**
   * The abort class of one failed turn, from `stopReason` + the error text's
   * keywords alone (#1030 S5): `aborted` is a cancel signal and is never
   * subdivided; a provider 429/5xx or a retryable transport word is the provider's
   * to retry; anything else is a hard failure. A clean `stop` answers `null`.
   */
  function classifyAbort(stopReason: string | undefined, errorMessage: string | undefined): AbortClass | null {
    const reason = String(stopReason ?? "").trim().toLowerCase();
    const text = String(errorMessage ?? "").toLowerCase();
    if (reason === "stop" || reason === "tooluse" || reason === "length" || reason === "pending" || reason === "") return null;
    if (reason === "aborted" || /abort|cancel|interrupt/.test(text)) return "cancel-signal";
    if (/\b(429|500|502|503|504)\b|rate limit|timeout|timed out|econnreset|etimedout|network_error|overloaded|temporar/.test(text)) {
      return "provider-retryable";
    }
    return "hard-failure";
  }

  /** The tail beside the sample: absent fields when the operator disabled them. */
  function tail(): TelemetryTail {
    const ledger = ABORT_CLASSES.map((cls) => `${cls}=${aborts[cls]}`).sort().join(",");
    const breakdown = kept(
      "tools_by_name",
      toolMsByName.size === 0
        ? null
        : JSON.stringify(Object.fromEntries([...toolMsByName.entries()].sort(([left], [right]) => left.localeCompare(right)))),
    );
    return {
      aborts: kept("aborts", ledger),
      stall_ms: kept("stall_ms", sawStall ? Math.round(stallMs) : null),
      stall_cause: kept("stall_cause", sawStall ? stallCause : null),
      error: kept("error", lastError),
      ...(breakdown === null ? {} : { tools_by_name: breakdown }),
    };
  }

  /**
   * The session's provenance string as the identity of this phase's row (#946):
   * the base source spelled with the phase discriminator, or the base alone when
   * no phase is in flight. The discriminator rides the spine `source`, never the
   * nullable `phase` column — a disabled phase stat keeps its identity.
   */
  function phaseSource(): string {
    const base = typeof source === "function" ? source() : source;
    if (phase === null) return base;
    return `${base}${TELEMETRY_PHASE_SOURCE_DISCRIMINATOR}${phase}`;
  }

  /**
   * Slice the session's counters at a phase transition (#946): what was
   * measured before the boundary belongs to the row already written (or the one
   * the sinks hold), and what comes next belongs to this phase's row alone.
   *
   * The *usage corpus* is the exception: `subcommands`, `skills`, `tools` and
   * `mcps` answer "which commands did this session run" (#855 S13), a property
   * of the session, not of one phase — slicing them would make a session's own
   * first command invisible to its last row. Only the measured counters and the
   * model/provider majority are per-phase.
   */
  function sliceCounters(nextPhase: string | null): void {
    if (nextPhase === phase) return;
    phase = nextPhase;
    tokens = 0;
    turns = 0;
    modelMs = 0;
    toolMs = 0;
    toolMsByName.clear();
    windowStart = null;
    windowToolMs = 0;
    tokenFields.input = 0;
    tokenFields.output = 0;
    tokenFields.cacheRead = 0;
    tokenFields.cacheWrite = 0;
    tokenFields.reasoning = 0;
    modelTurns.clear();
    providerTurns.clear();
    lastWritten = "";
  }

  function sample(): TelemetrySample | null {
    if (!options.enabled) return null;
    const observed = date();
    if (!EPOCH_DAY.test(observed)) throw new Error(`observed date must be YYYY-MM-DD, got ${observed}`);
    const identity = options.identity?.() ?? {};
    // The window's second edge is the moment the sample leaves memory, and the
    // duration is the difference: wall clock, never model time.
    const endedAt = sessionStart === null ? null : now();
    return {
      unit: typeof options.unit === "function" ? options.unit() : options.unit,
      phase: kept("phase", phase),
      version: options.version === undefined ? packageVersion() : options.version,
      model: modelOf(),
      changed_paths: kept("changed_paths", typeof changedPaths === "function" ? changedPaths() : changedPaths),
      tokens: kept("tokens", tokens),
      turns: kept("turns", turns),
      input_tokens: kept("input_tokens", tokenFields.input),
      output_tokens: kept("output_tokens", tokenFields.output),
      cache_read_tokens: kept("cache_read_tokens", tokenFields.cacheRead),
      cache_write_tokens: kept("cache_write_tokens", tokenFields.cacheWrite),
      reasoning_tokens: kept("reasoning_tokens", tokenFields.reasoning),
      model_ms: kept("model_ms", Math.max(0, Math.round(modelMs))),
      tool_ms: kept("tool_ms", Math.max(0, Math.round(toolMs))),
      observed,
      source: phaseSource(),
      provider: kept("provider", majorityOf(providerTurns)),
      pr: kept("pr", identity.pr ?? null),
      issue: kept("issue", identity.issue ?? null),
      title: kept("title", identity.title ?? null),
      started_at: kept("started_at", sessionStart === null ? null : new Date(sessionStart).toISOString()),
      ended_at: kept("ended_at", endedAt === null ? null : new Date(endedAt).toISOString()),
      duration_ms: kept("duration_ms", sessionStart === null || endedAt === null ? null : Math.max(0, endedAt - sessionStart)),
      subcommands: kept("subcommands", corpusOf(usage.subcommands)),
      skills: kept("skills", corpusOf(usage.skills)),
      tools: kept("tools", corpusOf(toolNames)),
      mcps: kept("mcps", corpusOf(mcpServers)),
    };
  }

  /**
   * Whether the session has measurable work to emit (#1030 S1): at least one
   * turn, one tool millisecond or one token. A session that only started and
   * settled — no prompt ran, nothing was spent — composes nothing, which is
   * what keeps an idle host from appending an all-zero line at every settle.
   */
  function hasWork(): boolean {
    return turns > 0 || toolMs > 0 || tokens > 0 || notedCommand;
  }

  /**
   * Write the current sample unless the sinks already hold exactly this one. A
   * sample repeated unchanged can only be a re-emission — a run that measured
   * nothing adds no turn, no token and no tool millisecond — and writing it
   * again would be the one duplicate the sinks do not guard against.
   */
  function writeCurrent(): TelemetrySample | null {
    const payload = sample();
    if (payload === null) return null;
    if (!hasWork()) return null;
    const identity = JSON.stringify(payload);
    if (identity === lastWritten) return null;
    lastWritten = identity;
    for (const sink of sinks) {
      try {
        sink.write(payload, tail());
      } catch (error) {
        // One broken destination must not cost the others their sample, and a
        // shutdown must never be blocked by a writer. The refusal is reported
        // instead of vanishing (#690 S3): a sink that refuses on every emission
        // used to be an empty destination nobody was told about.
        try {
          options.onSinkError?.({ sink: sink.name, error });
        } catch {
          // The reporter belongs to the caller; a broken one must not cost the
          // remaining sinks their sample either.
        }
      }
    }
    return payload;
  }

  return {
    onSessionStart(event) {
      if (!options.enabled) return;
      // The first call wins: a host that reports its start twice is still one
      // session, and a later timestamp would shorten the window it measures.
      sessionStart ??= typeof event?.timestamp === "number" ? event.timestamp : now();
    },

    noteUsage(kind, name) {
      if (!options.enabled) return;
      const trimmed = String(name ?? "").trim();
      if (trimmed !== "") {
        notedCommand = true;
        usage[kind].add(trimmed);
      }
    },

    notePhase(next) {
      if (!options.enabled) return;
      sliceCounters(next === null || next === undefined ? null : String(next).trim() === "" ? null : String(next).trim());
    },

    onTurnStart(event) {
      if (!options.enabled) return;
      const started = typeof event.timestamp === "number" ? event.timestamp : now();
      // A turn that follows a failed one opens a stall gap: the wait between the
      // failed turn's end and this turn's start is stall time, never model time.
      if (pendingStallCause !== null && lastTurnEnd !== null && started > lastTurnEnd) {
        stallMs += started - lastTurnEnd;
        sawStall = true;
        stallCause ??= pendingStallCause;
      }
      pendingStallCause = null;
      windowStart = started;
      windowToolMs = 0;
    },

    onTurnEnd(event) {
      if (!options.enabled) return;
      const message = event.message;
      const usage = message?.usage;
      tokens += tokensOf(usage);
      if (usage) {
        tokenFields.input += countOf(usage.input);
        tokenFields.output += countOf(usage.output);
        tokenFields.cacheRead += countOf(usage.cacheRead);
        tokenFields.cacheWrite += countOf(usage.cacheWrite);
        tokenFields.reasoning += countOf(usage.reasoning);
      }
      if (typeof message?.model === "string" && message.model !== "") {
        modelTurns.set(message.model, (modelTurns.get(message.model) ?? 0) + 1);
      }
      if (typeof message?.provider === "string" && message.provider !== "") {
        providerTurns.set(message.provider, (providerTurns.get(message.provider) ?? 0) + 1);
      }
      // #1030 S5: a failed turn is classified into the closed abort set, and the
      // wait that follows it is charged to the separated stall budget.
      const abortClass = classifyAbort(message?.stopReason, message?.errorMessage);
      if (abortClass !== null) {
        aborts[abortClass] += 1;
        pendingStallCause = abortClass;
        const raw = String(message?.errorMessage ?? "").trim();
        lastError = raw === "" ? null : raw.slice(0, ERROR_TEXT_LIMIT);
      }
      lastTurnEnd = now();
      turns += 1;
      if (windowStart !== null) {
        // The window covers the whole turn, tools included; what the model spent
        // is the window minus the tool durations it contains.
        const wall = now() - windowStart;
        modelMs += Math.max(0, wall - windowToolMs);
      }
      windowStart = null;
      windowToolMs = 0;
    },

    onToolEnd(event) {
      if (!options.enabled) return;
      const duration = typeof event.durationMs === "number" ? Math.max(0, event.durationMs) : 0;
      toolMs += duration;
      windowToolMs += duration;
      const name = typeof event.name === "string" ? event.name.trim() : "";
      if (name !== "") {
        toolNames.add(name);
        toolMsByName.set(name, (toolMsByName.get(name) ?? 0) + Math.round(duration));
        // `mcp__<server>__<tool>` is how a tool served by an MCP server is named:
        // the server is the middle segment, and it is observed here rather than
        // guessed from a registry this module cannot read.
        const server = /^mcp__([^_]+(?:_[^_]+)*)__/.exec(name);
        if (server !== null) mcpServers.add(server[1]);
      }
    },

    peek() {
      return sample();
    },

    emit() {
      if (emitted) return null;
      return writeCurrent();
    },

    flush() {
      if (emitted) return null;
      emitted = true;
      return writeCurrent();
    },
  };
}

/** The commands whose first argument names a unit. */
const UNIT_COMMANDS = new Set(["execute-phase", "unit-lane", "fold-findings", "workflow-status"]);

const UNIT_TREES = ["docs/fix", "docs/features"] as const;

/**
 * The unit a command invocation names, resolved against the project's own
 * directories — deterministic, from the arguments the caller already has. An
 * argument may be the directory name (`383-measured-acceptance`) or the issue
 * number the directory starts with (`383`); anything else resolves to `null`, and
 * a `null` unit means no sample is invented for it.
 */
export function unitFromCommand(root: string, command: string, args: readonly string[]): string | null {
  if (!UNIT_COMMANDS.has(command)) return null;
  for (const raw of args) {
    const arg = raw.trim();
    if (arg === "" || arg.startsWith("-") || !/^[0-9A-Za-z]/.test(arg)) continue;
    for (const tree of UNIT_TREES) {
      const dir = path.join(root, tree);
      let entries: string[];
      try {
        entries = fs.readdirSync(dir);
      } catch {
        continue;
      }
      const exact = entries.find((name) => name === arg);
      if (exact) return exact;
      if (/^\d+$/.test(arg)) {
        const prefixed = entries.filter((name) => name.startsWith(`${arg}-`)).sort();
        if (prefixed.length === 1) return prefixed[0];
      }
    }
  }
  return null;
}
