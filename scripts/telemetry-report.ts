#!/usr/bin/env node
/**
 * telemetry-report.ts — the session samples as a report (issue #504 S5, unit
 * `docs/features/494-telemetry-by-turn/`).
 *
 * The ledger and the per-session JSONL hold the same sample: the stream carries
 * one cumulative line per settled run, so this command keeps the last line each
 * `source` declared before it answers a question about it — which model spent
 * what, in which phase, over which window. It is the invoked form of the request's `pi telemetry report` —
 * a Pi extension cannot create a `pi <subcommand>` verb, so the bun script the
 * request names beside it (`bun scripts/telemetry-report.ts`) is the door.
 *
 * Three rules, each a case in `tests/telemetry-report.test.mjs`:
 *
 *  - **JSON by default.** stdout carries data; `--human` is the one markdown
 *    answer, and the diagnostics go to stderr.
 *  - **One source per run.** `--ledger` reads the document, `--jsonl` reads the
 *    stream and keeps the last line each session declared — the ledger's
 *    upserted row, read off append-only bytes; asking for both is a refusal,
 *    because a silent preference would make two different reports answer the
 *    same command.
 *  - **A refusal names what it rejected.** An unknown flag, a missing value, a
 *    malformed date or an unreadable file exits 1 with a JSON error on stdout and
 *    the reason on stderr — never an empty table that reads like "no cost".
 *
 * Samples come from the ledger through `scripts/tier-cost.ts`'s own parser, so
 * `tier-cost@1` and `tier-cost@2` rows are read by the module that owns the
 * grammar. The schema package's built vocabulary supplies the field order and
 * `--schema`; the root gate rebuilds that `dist/` when it is stale.
 */

import fs from "node:fs";
import path from "node:path";

import {
  TELEMETRY_SAMPLE_FIELDS,
  telemetrySampleJsonSchema,
} from "../packages/agentic-workflow-schema/dist/index.js";
import { parseLedger } from "./tier-cost.ts";
import type { LedgerRow } from "../packages/agentic-workflow/src/telemetry/ledger.ts";

/** One sample normalised to the published field set. */
type Sample = Record<string, string | number | null>;

/** The flag map `parseArgs` answers on a clean run. */
interface FlagMap {
  [flag: string]: string | boolean | undefined;
}

/** A parsed argv: either the flag map or the refusal that names what it rejected. */
interface ParsedArgs {
  flags?: FlagMap;
  error?: string;
  detail?: string;
  flag?: string;
}

/** The filters a run applies to every sample. */
interface Filters {
  model: string | null;
  unit: string | null;
  from: string | null;
  to: string | null;
}

/** One group's sums, in the report's own field order. */
interface GroupSummary {
  key: string;
  samples: number;
  [sum: `${string}_sum`]: number | null;
}

/** The source a report read its samples from. */
interface SampleSource {
  kind: "jsonl" | "ledger";
  path: string;
  contract?: string;
}

/** The report a successful run prints. */
interface Report {
  contract: string;
  source: SampleSource;
  filters: Filters;
  samples: number;
  by: string | null;
  rows?: Sample[];
  groups?: GroupSummary[];
}

/** A source read: rows and their origin, or the refusal that ended the read. */
interface ReadSamplesResult {
  source?: SampleSource;
  samples?: Sample[];
  error?: string;
  detail?: string;
}

/** The document this command answers; a versioned id, like every other receipt. */
export const REPORT_CONTRACT_ID = "telemetry-report@1";

/** The one aggregation vocabulary: a group key is a sample field's own value. */
export const GROUP_KEYS = Object.freeze(["phase", "unit"]);

/** The ledger a run reads when it names no source. */
export const DEFAULT_LEDGER = "docs/workflow/TIER_COST.md";

/** The flags this command accepts, each with what it answers. */
const FLAGS = Object.freeze({
  ledger: "read the samples from this ledger document (default docs/workflow/TIER_COST.md)",
  jsonl: "read the samples from this per-session JSONL file instead of a ledger",
  model: "only samples whose model id contains this text (case-insensitive)",
  unit: "only samples of this unit directory, or of this issue number",
  from: "only samples observed on or after this YYYY-MM-DD day",
  to: "only samples observed on or before this YYYY-MM-DD day",
  by: `aggregate the samples by one of: ${GROUP_KEYS.join(", ")}`,
  human: "print a markdown table instead of JSON",
  schema: "print the sample's JSON Schema and exit",
  help: "print this usage and exit",
});

/** The flag spellings that take no value. */
const BOOLEAN_FLAGS = new Set(["human", "schema", "help"]);

/** The fields `--by` sums, in the order the table prints them. */
const SUM_FIELDS = Object.freeze([
  "tokens",
  "input_tokens",
  "output_tokens",
  "cache_read_tokens",
  "cache_write_tokens",
  "reasoning_tokens",
  "turns",
  "changed_paths",
  "model_ms",
  "tool_ms",
]);

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Whether a bound names a day that exists — `2026-11-31` has the shape and no
 * such day (O14: a malformed date is a refusal, never an empty table that reads
 * like "no cost"). The round-trip through `Date.UTC` is the calendar itself:
 * February 29 only survives it in a leap year.
 */
function isCalendarDay(value: string): boolean {
  if (!ISO_DAY.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

/** Print a JSON answer on stdout and set the exit code. */
function out(payload: unknown, code = 0): void {
  process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
  process.exitCode = code;
}

/** A refusal: the receipt on stdout, the reason on stderr, exit 1. */
function refuse(error: string, message: string, extra: Record<string, unknown> = {}): void {
  process.stderr.write(`TELEMETRY REPORT REFUSAL — ${message}\n`);
  out({ contract: REPORT_CONTRACT_ID, error, detail: message, ...extra }, 1);
}

/** The usage text `--help` prints. */
function usage(): string {
  const lines = [`telemetry-report — ${REPORT_CONTRACT_ID}`, "", "usage: bun scripts/telemetry-report.ts [flags]", ""];
  for (const [flag, description] of Object.entries(FLAGS)) {
    lines.push(`  --${flag.padEnd(7)} ${description}`);
  }
  return `${lines.join("\n")}\n`;
}

/** The argument vector as a flag map, or the refusal that names what it rejected. */
function parseArgs(argv: string[]): ParsedArgs {
  const flags: FlagMap = {};
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (!arg.startsWith("--")) return { error: "unexpected-argument", detail: `unexpected argument: ${arg}` };
    const name = arg.slice(2);
    if (!(name in FLAGS)) return { error: "unknown-flag", detail: `unknown flag: --${name}`, flag: `--${name}` };
    if (BOOLEAN_FLAGS.has(name)) {
      flags[name] = true;
      continue;
    }
    const value = argv[index + 1];
    if (value === undefined || value.startsWith("--")) return { error: "missing-flag-value", detail: `--${name} needs a value`, flag: `--${name}` };
    flags[name] = value;
    index += 1;
  }
  return { flags };
}

/** One sample normalised to the published field set, in the published order. */
function normalise(row: Sample): Sample {
  const sample: Sample = {};
  for (const field of TELEMETRY_SAMPLE_FIELDS) sample[field] = field in row ? row[field] : null;
  return sample;
}

/** The identity a stream line collapses under, or null when it declares none. */
function sessionKey(sample: Sample): string | null {
  return typeof sample.source === "string" && sample.source !== "" ? sample.source : null;
}

/** Whether a sample passes every filter the run asked for. */
function matches(sample: Sample, filters: Filters): boolean {
  if (filters.model !== null && !String(sample.model ?? "").toLowerCase().includes(filters.model.toLowerCase())) return false;
  if (filters.unit !== null) {
    const unit = String(sample.unit ?? "");
    const wanted = filters.unit;
    const byNumber = /^\d+$/.test(wanted) && unit.startsWith(`${wanted}-`);
    if (unit !== wanted && !byNumber) return false;
  }
  if (filters.from !== null && !(String(sample.observed ?? "") >= filters.from)) return false;
  if (filters.to !== null && !(String(sample.observed ?? "") <= filters.to)) return false;
  return true;
}

/** One group's sums, ordered by the report's own field list. */
function summarise(key: string, samples: Sample[]): GroupSummary {
  const group: GroupSummary = { key, samples: samples.length };
  for (const field of SUM_FIELDS) {
    const { available, total } = samples.reduce(
      (acc, sample) => {
        const value = sample[field];
        return typeof value === "number" ? { available: true, total: acc.total + value } : acc;
      },
      { available: false, total: 0 },
    );
    group[`${field}_sum`] = available ? total : null;
  }
  return group;
}

/** Group the samples by one published key, most expensive first. */
function aggregate(samples: Sample[], key: string): GroupSummary[] {
  const groups = new Map<string, Sample[]>();
  for (const sample of samples) {
    const value = sample[key];
    const name = value === null || value === undefined ? "(unnamed)" : String(value);
    groups.set(name, [...(groups.get(name) ?? []), sample]);
  }
  return [...groups.entries()]
    .map(([name, members]) => summarise(name, members))
    .sort((left, right) => (right.tokens_sum ?? 0) - (left.tokens_sum ?? 0) || left.key.localeCompare(right.key));
}

/** A markdown table of the samples or the groups, whichever the run asked for. */
function humanTable(report: Report): string {
  const columns = report.by === null
    ? ["unit", "phase", "version", "model", "tokens", "input_tokens", "output_tokens", "turns", "observed"]
    : ["key", "samples", ...SUM_FIELDS.map((field) => `${field}_sum`)];
  const rows: Array<Sample | GroupSummary> = report.by === null ? (report.rows ?? []) : (report.groups ?? []);
  const cell = (value: unknown): string => (value === null || value === undefined ? "" : String(value));
  const lines = [
    `| ${columns.join(" | ")} |`,
    `|${columns.map(() => "---").join("|")}|`,
    ...rows.map((row) => `| ${columns.map((column) => cell((row as Record<string, unknown>)[column])).join(" | ")} |`),
  ];
  return `${lines.join("\n")}\n`;
}

/** The rows a source answers, or a refusal-shaped `{ error }`. */
function readSamples(flags: FlagMap, cwd: string): ReadSamplesResult {
  if (flags.ledger !== undefined && flags.jsonl !== undefined) {
    return { error: "two-sources", detail: "two-sources: name --ledger or --jsonl, never both" };
  }
  if (flags.jsonl !== undefined) {
    const file = path.resolve(cwd, String(flags.jsonl));
    let text: string;
    try {
      text = fs.readFileSync(file, "utf8");
    } catch (error) {
      return { error: "unreadable-source", detail: `${file}: ${(error as Error).message}` };
    }
    const samples: Sample[] = [];
    for (const line of text.split("\n")) {
      if (line.trim() === "") continue;
      try {
        samples.push(normalise(JSON.parse(line) as Sample));
      } catch (error) {
        return { error: "unreadable-source", detail: `${file}: a line is not JSON (${(error as Error).message})` };
      }
    }
    // The sink appends a cumulative line per settled run, so the stream holds
    // every run's line of the same session. The ledger upserts them into one
    // row per source; the report reads the stream the same way — the last line
    // each `source` declared wins, in first-seen order. A line declaring no
    // source keeps no identity, so it passes through untouched: the ledger's
    // own grammar appends in that case too.
    const lastLine = new Map<string, number>();
    samples.forEach((sample, index) => {
      const key = sessionKey(sample);
      if (key !== null) lastLine.set(key, index);
    });
    const rows = samples.filter((sample, index) => {
      const key = sessionKey(sample);
      return key === null || lastLine.get(key) === index;
    });
    return { source: { kind: "jsonl", path: file }, samples: rows };
  }

  const file = path.resolve(cwd, flags.ledger === undefined ? DEFAULT_LEDGER : String(flags.ledger));
  let text: string;
  try {
    text = fs.readFileSync(file, "utf8");
  } catch (error) {
    return { error: "unreadable-source", detail: `${file}: ${(error as Error).message}` };
  }
  const parsed = parseLedger(text);
  if ("error" in parsed) {
    return { error: `ledger-${parsed.error}`, detail: `${file}: ${parsed.error} (${parsed.detail ?? "no detail"})` };
  }
  return {
    source: { kind: "ledger", path: file, contract: parsed.contract },
    samples: parsed.rows.map((row: LedgerRow) => normalise(row)),
  };
}

/** The CLI. Every branch that exits without a report names why. */
function main(argv: string[], cwd: string): void {
  const parsed = parseArgs(argv);
  if (parsed.error !== undefined) {
    return refuse(parsed.error, parsed.detail ?? parsed.error, parsed.flag ? { flag: parsed.flag } : {});
  }
  const flags = parsed.flags ?? {};

  if (flags.help === true) {
    process.stdout.write(usage());
    return;
  }
  if (flags.schema === true) return out(telemetrySampleJsonSchema());
  if (flags.by !== undefined && !GROUP_KEYS.includes(String(flags.by))) {
    return refuse("unknown-flag-value", `--by accepts ${GROUP_KEYS.join(", ")}, got ${String(flags.by)}`, { flag: "--by" });
  }
  for (const bound of ["from", "to"]) {
    const value = flags[bound];
    if (value !== undefined && !isCalendarDay(String(value))) {
      return refuse("bad-date", `--${bound} needs YYYY-MM-DD (a day that exists), got ${String(value)}`, { flag: `--${bound}` });
    }
  }

  const read = readSamples(flags, cwd);
  if (read.error !== undefined) return refuse(read.error, read.detail ?? read.error);

  const filters = {
    model: flags.model === undefined ? null : String(flags.model),
    unit: flags.unit === undefined ? null : String(flags.unit),
    from: flags.from === undefined ? null : String(flags.from),
    to: flags.to === undefined ? null : String(flags.to),
  };
  const samples = (read.samples ?? []).filter((sample) => matches(sample, filters));
  const report: Report = {
    contract: REPORT_CONTRACT_ID,
    source: read.source as SampleSource,
    filters,
    samples: samples.length,
    by: flags.by === undefined ? null : String(flags.by),
    ...(flags.by === undefined ? { rows: samples } : { groups: aggregate(samples, String(flags.by)) }),
  };

  if (flags.human === true) {
    process.stdout.write(humanTable(report));
    return;
  }
  return out(report);
}

main(process.argv.slice(2), process.cwd());
