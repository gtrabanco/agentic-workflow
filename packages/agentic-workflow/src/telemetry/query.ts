#!/usr/bin/env node
/**
 * query.ts — the analytics read over the telemetry stores (issue #855 S4/S7/S8).
 *
 * The ledger and the per-session JSONL hold the same sample; the JSONL is the
 * wider store (every published field, one cumulative line per settled run) and
 * the ledger is the narrow cost projection its file declares. This module reads
 * either — never both in one run — filters the corpus by the criteria the request
 * names, and groups it when a group key is asked for.
 *
 * Four rules, each a case in `test/telemetry-query.test.mjs`:
 *
 *  - **The filters intersect.** Naming a PR, an issue, a unit, a model, a phase
 *    and a day range narrows by all of them. There is no "last one wins".
 *  - **A sum counts only what was measured.** A `null` cell is an absent value —
 *    an operator's opt-out (#855 S14) or a datum the session could not observe —
 *    and it contributes nothing to a sum while staying `null` in the row. `0`
 *    always means a measured zero, so a group also says how many members
 *    answered no value at all.
 *  - **Elapsed time is derived, never stored.** A group's window is its members'
 *    earliest `started_at` and latest `ended_at`, and a group without one answers
 *    `null` instead of inventing a duration.
 *  - **A refusal names what it rejected** on stderr while stdout carries the
 *    machine receipt (`docs/workflow/FEEDBACK.md`, IR12).
 */

import fs from "node:fs";
import path from "node:path";

import { TELEMETRY_SAMPLE_FIELDS } from "@gtrabanco/agentic-workflow-schema";

import { csvOf, jsonOf } from "./export.ts";
import { LEDGER_PATH, parseLedger } from "./ledger.ts";

/** The query answer's contract id, one generation. */
export const TELEMETRY_QUERY_CONTRACT_ID = "telemetry-query@1";

/** The per-session JSONL store the live sink writes, relative to a project root. */
export const DEFAULT_JSONL = ".pi/.telemetry/sessions.jsonl";

/** The one aggregation vocabulary: a group key is a published sample field. */
export const GROUP_KEYS: readonly string[] = Object.freeze(["pr", "unit", "model", "phase"]);

/** The keys the elapsed rollup answers for (`--rollup`, #949 D3). */
export const ROLLUP_KEYS: readonly string[] = Object.freeze(["unit", "pr"]);

/** The fields a group sums, in the order the answer prints them. */
export const SUM_FIELDS: readonly string[] = Object.freeze([
  "tokens",
  "turns",
  "input_tokens",
  "output_tokens",
  "cache_read_tokens",
  "cache_write_tokens",
  "reasoning_tokens",
  "model_ms",
  "tool_ms",
  "duration_ms",
  "changed_paths",
]);

/**
 * The four fields every live sample carries. A member that answered `null` for
 * any of them is a member whose measurement is absent — an operator's opt-out or
 * a session that could not observe it — and a group says how many of those it
 * holds, so `tokens_sum: 0` can never be mistaken for "measured nothing spent".
 */
export const CORE_FIELDS: readonly string[] = Object.freeze(["tokens", "turns", "model_ms", "tool_ms"]);

/** The filters the corpus can be narrowed by, in the order `--help` prints them. */
export const FILTER_KEYS: readonly string[] = Object.freeze(["pr", "issue", "unit", "model", "phase", "from", "to"]);

/** One sample as the reader carries it: published fields, absent cells `null`. */
export type TelemetrySample = Record<string, unknown>;

/** The filters a corpus can be narrowed by; every named one must pass. */
export interface TelemetryFilters {
  pr?: number | null;
  issue?: number | null;
  unit?: string | null;
  model?: string | null;
  phase?: string | null;
  from?: string | null;
  to?: string | null;
}

/** One read store: where the samples came from and which grammar they answered. */
export interface TelemetrySource {
  kind: "jsonl" | "ledger";
  path: string;
  contract?: string;
}

/** One group's sums, its window, its elapsed time and how many members measured nothing. */
export interface TelemetryGroup {
  key: string;
  samples: number;
  unmeasured: number;
  started_at: string | null;
  ended_at: string | null;
  elapsed_ms: number | null;
  [sum: `${string}_sum`]: number | null;
}

/** One group's elapsed rollup: its window, member count and the sample set it was computed from. */
export interface TelemetryRollupGroup {
  key: string;
  members: number;
  sample_set: (string | null)[];
  window: { started_at: string; ended_at: string; elapsed_ms: number | null } | null;
  elapsed_ms: number | null;
  tokens_sum: number | null;
  turns_sum: number | null;
}

/** One store as the reader parsed it, before the answer narrows it. */
interface StoreRead {
  kind: "jsonl" | "ledger";
  path: string;
  contract?: string;
  samples: TelemetrySample[];
}

/** The closed flag grammar one operation accepts. */
interface FlagGrammar {
  booleans: readonly string[];
  values: readonly string[];
}

/** A refusal: a closed code, a message naming what was rejected, and exit 2. */
export class TelemetryRefusal extends Error {
  readonly code: string;
  constructor(code: string, detail: string) {
    super(detail);
    this.name = "TelemetryRefusal";
    this.code = code;
  }
}

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Whether a bound names a day that exists — `2026-02-31` has the shape, not the day. */
function isCalendarDay(value: string): boolean {
  if (!ISO_DAY.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/** One sample normalised to the published field set, in the published order. */
function normalise(row: Record<string, unknown>): TelemetrySample {
  const sample: TelemetrySample = {};
  for (const field of TELEMETRY_SAMPLE_FIELDS) sample[field] = field in row ? row[field] : null;
  return sample;
}

/** One store line as JSON, or the refusal naming the line that is not. */
function readJsonlStore(file: string): StoreRead {
  let text: string;
  try {
    text = fs.readFileSync(file, "utf8");
  } catch (error) {
    throw new TelemetryRefusal("unreadable-source", `${file}: ${error instanceof Error ? error.message : String(error)}`);
  }
  const samples: TelemetrySample[] = [];
  const lines = text.split("\n");
  for (let at = 0; at < lines.length; at += 1) {
    if (lines[at].trim() === "") continue;
    try {
      samples.push(normalise(JSON.parse(lines[at]) as Record<string, unknown>));
    } catch {
      throw new TelemetryRefusal("unreadable-source", `${file}: line ${at + 1} is not JSON`);
    }
  }
  // The sink appends a cumulative line per settled run, so the stream holds every
  // run's line of the same session. The last line each `source` declared is the
  // session's total; a line naming no source keeps no identity and passes through.
  const last = new Map<string, number>();
  samples.forEach((sample, index) => {
    const key = typeof sample.source === "string" && sample.source !== "" ? sample.source : null;
    if (key !== null) last.set(key, index);
  });
  const rows = samples.filter((sample, index) => {
    const key = typeof sample.source === "string" && sample.source !== "" ? sample.source : null;
    return key === null || last.get(key) === index;
  });
  return { kind: "jsonl", path: file, samples: rows };
}

/** One ledger read through its own declared grammar, then normalised. */
function readLedgerStore(file: string): StoreRead {
  let text: string;
  try {
    text = fs.readFileSync(file, "utf8");
  } catch (error) {
    throw new TelemetryRefusal("unreadable-source", `${file}: ${error instanceof Error ? error.message : String(error)}`);
  }
  const parsed = parseLedger(text);
  if ("error" in parsed) {
    throw new TelemetryRefusal(`ledger-${parsed.error}`, `${file}: ${parsed.error} (${parsed.detail ?? "no detail"})`);
  }
  return {
    kind: "ledger",
    path: file,
    contract: parsed.contract,
    samples: parsed.rows.map(normalise),
  };
}

/** A path the caller named, resolved against the project it belongs to. */
function resolvePath(root: string, value: string): string {
  return path.isAbsolute(value) ? value : path.resolve(root, value);
}

/**
 * Read the corpus from one store.
 *
 * No store named means the JSONL the live sink writes, else the project's own
 * ledger; naming both is refused, because a silent preference would let two
 * different reports answer the same call. A project carrying neither is refused
 * by name rather than answered with an empty corpus that reads as "no cost".
 */
export function readTelemetry({ root = process.cwd(), jsonl, ledger }: { root?: string; jsonl?: string; ledger?: string } = {}): {
  source: TelemetrySource;
  samples: TelemetrySample[];
} {
  if (jsonl !== undefined && ledger !== undefined) {
    throw new TelemetryRefusal("two-sources", "two-sources: name jsonl or ledger, never both");
  }
  const project = path.resolve(root);
  if (jsonl !== undefined) return settle(readJsonlStore(resolvePath(project, jsonl)));
  if (ledger !== undefined) return settle(readLedgerStore(resolvePath(project, ledger)));
  const jsonlDefault = path.join(project, DEFAULT_JSONL);
  if (fs.existsSync(jsonlDefault)) return settle(readJsonlStore(jsonlDefault));
  const ledgerDefault = path.join(project, LEDGER_PATH);
  if (fs.existsSync(ledgerDefault)) return settle(readLedgerStore(ledgerDefault));
  throw new TelemetryRefusal(
    "no-source",
    `no JSONL store at ${jsonlDefault} and no ledger at ${ledgerDefault}; run a session with telemetry enabled or \`telemetry reconstruct write\``,
  );
}

/** One store read as `{ source, samples }`, with the metadata the answer names. */
function settle(store: StoreRead): { source: TelemetrySource; samples: TelemetrySample[] } {
  const source: TelemetrySource = { kind: store.kind, path: store.path };
  if (store.contract !== undefined) source.contract = store.contract;
  return { source, samples: store.samples };
}

/**
 * The samples a set of filters keeps. Every filter named must pass; a filter left
 * `null`/`undefined` constrains nothing. `(unnamed)` is the group spelling, and it
 * is accepted as a filter value so a group's key can be replayed as a filter.
 */
export function filterSamples(samples: readonly TelemetrySample[], filters: TelemetryFilters = {}): TelemetrySample[] {
  const wanted = {
    pr: filters.pr ?? null,
    issue: filters.issue ?? null,
    unit: filters.unit ?? null,
    model: filters.model ?? null,
    phase: filters.phase ?? null,
    from: filters.from ?? null,
    to: filters.to ?? null,
  };
  return samples.filter((sample) => {
    if (wanted.pr !== null && sample.pr !== wanted.pr) return false;
    if (wanted.issue !== null && sample.issue !== wanted.issue) return false;
    if (wanted.unit !== null) {
      const unit = String(sample.unit ?? "");
      const byNumber = /^\d+$/.test(wanted.unit) && unit.startsWith(`${wanted.unit}-`);
      if (unit !== wanted.unit && !byNumber) return false;
    }
    if (wanted.model !== null) {
      if (wanted.model === "(unnamed)") {
        if (sample.model !== null) return false;
      } else if (!String(sample.model ?? "").toLowerCase().includes(wanted.model.toLowerCase())) {
        return false;
      }
    }
    if (wanted.phase !== null) {
      if (wanted.phase === "(unnamed)") {
        if (sample.phase !== null) return false;
      } else if (sample.phase !== wanted.phase) {
        return false;
      }
    }
    if (wanted.from !== null && !(String(sample.observed ?? "") >= wanted.from)) return false;
    if (wanted.to !== null && !(String(sample.observed ?? "") <= wanted.to)) return false;
    return true;
  });
}

/** A group key's printable name: an absent value is named, never guessed. */
function keyOf(sample: TelemetrySample, field: string): string {
  const value = sample[field];
  return value === null || value === undefined ? "(unnamed)" : String(value);
}

/** One group's sums, its window and how many members answered no value at all. */
function summarise(key: string, members: readonly TelemetrySample[]): TelemetryGroup {
  const group: Record<string, unknown> = { key, samples: members.length };
  for (const field of SUM_FIELDS) {
    const measured = members.map((member) => member[field]).filter((value): value is number => typeof value === "number");
    group[`${field}_sum`] = measured.length === 0 ? null : measured.reduce((sum, value) => sum + value, 0);
  }
  group.unmeasured = members.filter((member) => CORE_FIELDS.some((field) => typeof member[field] !== "number")).length;
  const starts = members.map((member) => member.started_at).filter((value): value is string => typeof value === "string").sort();
  const ends = members.map((member) => member.ended_at).filter((value): value is string => typeof value === "string").sort();
  const startedAt = starts[0] ?? null;
  const endedAt = ends.at(-1) ?? null;
  group.started_at = startedAt;
  group.ended_at = endedAt;
  group.elapsed_ms = startedAt === null || endedAt === null
    ? null
    : Math.max(0, Date.parse(endedAt) - Date.parse(startedAt));
  return group as unknown as TelemetryGroup;
}

/**
 * Group the samples by one published key, most expensive first, ties by key name.
 *
 * The elapsed window is derived here from the members' own timestamps: a stored
 * rollup would be a second truth nothing recomputes, and the ask is to answer
 * "how long did this feature take" from the samples themselves.
 */
export function aggregateBy(samples: readonly TelemetrySample[], key: string): TelemetryGroup[] {
  if (!GROUP_KEYS.includes(key)) {
    throw new TelemetryRefusal("unknown-flag-value", `--by accepts ${GROUP_KEYS.join(", ")}, got ${String(key)}`);
  }
  const groups = new Map<string, TelemetrySample[]>();
  for (const sample of samples) {
    const name = keyOf(sample, key);
    groups.set(name, [...(groups.get(name) ?? []), sample]);
  }
  return [...groups.entries()]
    .map(([name, members]) => summarise(name, members))
    .sort((left, right) => (right.tokens_sum ?? -1) - (left.tokens_sum ?? -1) || left.key.localeCompare(right.key));
}

/** The flags each operation accepts; anything else is a refusal. */
const FLAGS: Readonly<Record<string, FlagGrammar>> = Object.freeze({
  query: { booleans: ["help"], values: ["root", "jsonl", "ledger", "pr", "issue", "unit", "model", "phase", "from", "to", "by", "rollup"] },
  export: { booleans: ["help"], values: ["root", "jsonl", "ledger", "pr", "issue", "unit", "model", "phase", "from", "to", "format"] },
});

/** The closed flag grammar of one operation. */
function parseFlags(argv: readonly string[], operation: string): Record<string, string | boolean> {
  const grammar = FLAGS[operation];
  const flags: Record<string, string | boolean> = {};
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (!arg.startsWith("--")) throw new TelemetryRefusal("unexpected-argument", `unexpected argument: ${arg}`);
    const name = arg.slice(2);
    if (grammar.booleans.includes(name)) {
      flags[name] = true;
      continue;
    }
    if (!grammar.values.includes(name)) throw new TelemetryRefusal("unknown-flag", `unknown flag: --${name}`);
    const value = argv[index + 1];
    if (value === undefined || value.startsWith("--")) throw new TelemetryRefusal("missing-flag-value", `--${name} needs a value`);
    flags[name] = value;
    index += 1;
  }
  return flags;
}

/** One whole number the caller named, or the refusal that says it is not one. */
function wholeNumber(flag: string, value: string | boolean | undefined): number | null {
  if (value === undefined) return null;
  const text = String(value);
  if (!/^\d+$/.test(text)) throw new TelemetryRefusal("bad-flag-value", `--${flag} needs a whole number, got ${text}`);
  return Number(text);
}

/** The run's filters, validated: every value is the shape its criterion needs. */
function filtersOf(flags: Record<string, string | boolean>): TelemetryFilters {
  for (const bound of ["from", "to"]) {
    const value = flags[bound];
    if (value !== undefined && !isCalendarDay(String(value))) {
      throw new TelemetryRefusal("bad-date", `--${bound} needs YYYY-MM-DD (a day that exists), got ${String(value)}`);
    }
  }
  const text = (name: string): string | null => (flags[name] === undefined ? null : String(flags[name]));
  return {
    pr: wholeNumber("pr", flags.pr),
    issue: wholeNumber("issue", flags.issue),
    unit: text("unit"),
    model: text("model"),
    phase: text("phase"),
    from: text("from"),
    to: text("to"),
  };
}

/** The corpus one operation reads, filters and answers — query and export share it. */
function collect(flags: Record<string, string | boolean>, cwd: string): {
  source: TelemetrySource;
  filters: TelemetryFilters;
  samples: TelemetrySample[];
} {
  const root = path.resolve(cwd, flags.root === undefined ? "." : String(flags.root));
  const read = readTelemetry({
    root,
    ...(flags.jsonl === undefined ? {} : { jsonl: String(flags.jsonl) }),
    ...(flags.ledger === undefined ? {} : { ledger: String(flags.ledger) }),
  });
  const filters = filtersOf(flags);
  return { source: read.source, filters, samples: filterSamples(read.samples, filters) };
}

/**
 * The elapsed rollup (issue #949, D3 — the read-time shrink): one row per group
 * carrying the window (earliest start → latest end), the member count and the
 * sample set the aggregate was computed from, so a consumer can re-derive and
 * agree. Nothing is stored: the aggregate is this answer, derived on every read.
 *
 * An absent window is absent: a group whose samples carry no window answers
 * `window: null` and `elapsed_ms: null`, never a zero duration.
 */
export function rollupBy(samples: readonly TelemetrySample[], key: string): TelemetryRollupGroup[] {
  if (!ROLLUP_KEYS.includes(key)) {
    throw new TelemetryRefusal("unknown-flag-value", `--rollup accepts ${ROLLUP_KEYS.join(", ")}, got ${String(key)}`);
  }
  return aggregateBy(samples, key).map((group) => {
    const members = samples.filter((sample) => keyOf(sample, key) === group.key);
    return {
      key: group.key,
      members: group.samples,
      sample_set: members.map((sample) => (typeof sample.source === "string" ? sample.source : null)),
      window:
        group.started_at === null || group.ended_at === null
          ? null
          : { started_at: group.started_at, ended_at: group.ended_at, elapsed_ms: group.elapsed_ms },
      elapsed_ms: group.elapsed_ms,
      tokens_sum: group.tokens_sum,
      turns_sum: group.turns_sum,
    };
  });
}

/** The `telemetry query` answer: rows, or the groups the run asked for. */
export function runQuery(flags: Record<string, unknown>, cwd: string = process.cwd()): Record<string, unknown> {
  const resolved = flags as Record<string, string | boolean>;
  const { source, filters, samples } = collect(resolved, cwd);
  const key = (resolved.rollup ?? resolved.by) as string | undefined;
  const answer: Record<string, unknown> = {
    contract: TELEMETRY_QUERY_CONTRACT_ID,
    source,
    filters,
    samples: samples.length,
    by: key ?? null,
  };
  if (resolved.rollup !== undefined) answer.rollup = resolved.rollup;
  if (key === undefined) answer.rows = samples;
  else answer.groups = resolved.rollup === undefined ? aggregateBy(samples, key) : rollupBy(samples, key);
  return answer;
}

/** The `telemetry export` answer: the bytes, plus the envelope the JSON format prints. */
export function runExport(flags: Record<string, unknown>, cwd: string = process.cwd()): unknown {
  const resolved = flags as Record<string, string | boolean>;
  const { source, filters, samples } = collect(resolved, cwd);
  const format = resolved.format ?? "json";
  if (format === "json") return jsonOf({ source, filters, samples });
  if (format === "csv") return csvOf(samples);
  throw new TelemetryRefusal("bad-flag-value", `--format accepts json, csv, got ${String(format)}`);
}

const USAGE = `usage: agentic-workflow telemetry <query|export> [flags]

  query   read the corpus and answer rows, or the groups --by names
  export  print the corpus as json (default) or csv

--root <dir>   the project to read (default: cwd)
--jsonl <p>    read this per-session JSONL store (default <root>/${DEFAULT_JSONL})
--ledger <p>   read this ledger instead (default <root>/${LEDGER_PATH})
--pr <n>       only samples of this pull request
--issue <n>    only samples of this issue
--unit <u>     only samples of this unit directory, or of this issue number
--model <m>    only samples whose model id contains this text, case-insensitively;
               (unnamed) selects the samples no model served
--phase <p>    only samples of this phase; (unnamed) selects the unphased ones
--from <day>   only samples observed on or after this YYYY-MM-DD day
--to <day>     only samples observed on or before this YYYY-MM-DD day
--by <key>     query: aggregate by one of ${GROUP_KEYS.join(", ")}
--rollup <k>   query: the elapsed rollup per ${ROLLUP_KEYS.join(" or ")} — window, member count,
               sample set; derived at read time, nothing is stored
--format <f>   export: json or csv (default json)
`;

/**
 * The CLI entry: `telemetry query …` / `telemetry export …`.
 *
 * stdout carries the answer (a JSON envelope, or the CSV document), stderr
 * carries a refusal and the feedback channel's diagnostics. Exit 0 answered ·
 * 2 refused.
 */
export function main(
  argv: readonly string[],
  { cwd = process.cwd(), stdout = (text: string) => process.stdout.write(text), stderr = (text: string) => process.stderr.write(text) }: {
    cwd?: string;
    stdout?: (text: string) => void;
    stderr?: (text: string) => void;
  } = {},
): number {
  const operation = argv[0];
  const label = operation === "export" ? "EXPORT" : "QUERY";
  try {
    if (operation === undefined || operation === "--help" || operation === "-h") {
      stdout(USAGE);
      return 0;
    }
    if (operation !== "query" && operation !== "export") {
      throw new TelemetryRefusal("usage", `expected "query" or "export", got ${JSON.stringify(operation)}`);
    }
    const flags = parseFlags(argv.slice(1), operation);
    if (flags.help === true) {
      stdout(USAGE);
      return 0;
    }
    const answer = operation === "query" ? runQuery(flags, cwd) : runExport(flags, cwd);
    if (typeof answer === "string") {
      stdout(answer);
      return 0;
    }
    stdout(`${JSON.stringify(answer, null, 2)}\n`);
    return 0;
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    const code = error instanceof TelemetryRefusal ? error.code : "internal";
    stderr(`TELEMETRY ${label} REFUSAL — ${detail}\n`);
    stdout(`${JSON.stringify({ contract: operation === "export" ? jsonOf({ source: null, filters: {}, samples: [] }).contract : TELEMETRY_QUERY_CONTRACT_ID, error: code, detail })}\n`);
    return 2;
  }
}

// `agentic-workflow telemetry query|export` imports this module; running it
// directly is the same command, which keeps a checkout usable without the bin.
if (import.meta.url === `file://${process.argv[1]}`) process.exit(main(process.argv.slice(2)));
