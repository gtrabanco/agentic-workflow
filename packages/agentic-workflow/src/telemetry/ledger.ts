/**
 * ledger.ts — the telemetry sample's two destinations and the `tier-cost@N`
 * grammar they share (issue #504, re-homed by issue #624).
 *
 * The grammar used to live in `scripts/tier-cost.ts` (the reader) and the two
 * appends in `packages/pi-agentic-workflow/src/telemetry-sinks.ts` (the producer).
 * The universal CLI needs the same two appends for a manual reconstruction
 * (#624), and a crate may not import `scripts/`, so the pair moved here: one
 * reader, one writer, three consumers — this module's appends, the Pi sinks that
 * delegate to it, and the root script that re-exports its reader.
 *
 * Three rules, each a test in the sibling suites:
 *
 *  - **The ledger owns the column list; the sample owns the values.** The sink
 *    writes the columns the file declares, in that order, refusing a column the
 *    published sample fields do not carry or a sample that cannot fill one.
 *  - **One row per session.** A session the ledger does not carry appends with
 *    one `O_APPEND` — the kernel places each line atomically, so two sessions
 *    appending from separate processes need no lock, no queue and lose no row —
 *    and a later emission for a session the table already carries replaces that
 *    row through a staged write and an atomic rename (#623 S6). The session is
 *    identified by its `source`'s id after either producer prefix, so the live
 *    sink's `pi:session=<id>` and a reconstruction's `pi:reconstruct=<id>` (#624)
 *    are two producers naming one session — the later emission never appends a
 *    second row. The samples table must be the file's last section, or a row
 *    appended after trailing prose would land outside it.
 *  - **A stale emission never rewrites a fresher row** (#1129). Both producers
 *    name one session and each re-emits with grown totals, so the replacement
 *    guard is ordered by the sample's own window: a row whose `ended_at` ends
 *    strictly before the row the ledger already holds is stale and refused (the
 *    ledger stays byte-identical); a fresher emission — or one ending where the
 *    held row ends, a re-emission for the same window — replaces. A row with no
 *    window (both instants null) carries no ordering and keeps the same-source
 *    whole-row guard. The `stale` status is the refusal's name, so a caller's
 *    receipt can report the skipped row instead of silence.
 *  - **The idempotency guard compares a whole row.** A repeated emission is
 *    dropped, a different sample for a session the ledger already holds is
 *    written only when it is fresher (#1129 — the freshness rule above); the
 *    session identity that keeps two sessions apart lives in the sample's
 *    `source`, not in a key invented here, and a ledger that declares no
 *    `source` column has no identity to replace on, so it keeps the append
 *    contract rather than inventing a key.
 */

import fs from "node:fs";
import path from "node:path";

import { TELEMETRY_SAMPLE_FIELDS } from "@gtrabanco/agentic-workflow-schema";

import { tableCells } from "../writer/merges.ts";

/** The earlier grammar: still read, and still what a project on it writes. */
export const TIER_COST_LEGACY_CONTRACT_ID = "tier-cost@1";

/** The #504 grammar: the widened sample's first generation, with three nullable cells. */
export const TIER_COST_V2_CONTRACT_ID = "tier-cost@2";

/**
 * The grammar this module publishes (#855): the #504 sixteen plus the analytics
 * tail, with any cell allowed to be the literal `null`.
 *
 * A `null` cell is how the ledger says "this stat is absent" — an operator's
 * opt-out (#855 S14) and a value nobody observed read the same way, and a `0`
 * always means a measured zero. The earlier generations cannot express it, so a
 * widened sample written into their table must carry a value; the writer says so
 * rather than inventing one.
 */
export const TIER_COST_V3_CONTRACT_ID = "tier-cost@3";

/** The contract id this module publishes as current. */
export const TIER_COST_CONTRACT_ID: string = TIER_COST_V3_CONTRACT_ID;

/** Every grammar this reader accepts, oldest first. */
export const TIER_COST_CONTRACT_IDS: readonly string[] = Object.freeze([
  TIER_COST_LEGACY_CONTRACT_ID,
  TIER_COST_V2_CONTRACT_ID,
  TIER_COST_V3_CONTRACT_ID,
]);

/** The ledger's only carrier. */
export const LEDGER_PATH = "docs/workflow/TIER_COST.md";

/**
 * The `tier-cost@1` row, in order. `changed_paths` is a fact — the size tier is
 * derived from it, never stored — and `source` is the producer's own provenance
 * string, so a row can always be traced to the command that wrote it.
 */
export const LEGACY_COLUMNS: readonly string[] = Object.freeze([
  "unit", "changed_paths", "tokens", "turns", "model_ms", "tool_ms", "observed", "source",
]);

/**
 * The `tier-cost@2` row, in order: the `@1` eight widened by the work's identity
 * (`phase`, `version`, `model`) and the provider's five token fields. `tokens`
 * stays the provider's own total; the five break it down so a cost regression
 * can be attributed to what actually grew.
 */
export const V2_COLUMNS: readonly string[] = Object.freeze([
  "unit", "phase", "version", "model", "changed_paths", "tokens", "turns",
  "input_tokens", "output_tokens", "cache_read_tokens", "cache_write_tokens", "reasoning_tokens",
  "model_ms", "tool_ms", "observed", "source",
]);

/**
 * The current row, in order: the published sample's field list, which is the
 * `@2` sixteen with the #855 analytics tail appended. Deriving it from
 * `TELEMETRY_SAMPLE_FIELDS` is what keeps "the ledger's columns are the sample's
 * fields" true by construction — the widening appends, so every earlier grammar
 * stays a prefix.
 */
export const COLUMNS: readonly string[] = Object.freeze([...TELEMETRY_SAMPLE_FIELDS]);

/** Each grammar's published column list — the one authority the parse reads. */
export const COLUMNS_BY_CONTRACT: Readonly<Record<string, readonly string[]>> = Object.freeze({
  [TIER_COST_LEGACY_CONTRACT_ID]: LEGACY_COLUMNS,
  [TIER_COST_V2_CONTRACT_ID]: V2_COLUMNS,
  [TIER_COST_V3_CONTRACT_ID]: COLUMNS,
});

/** The columns whose cell is a count: a non-negative integer, never a float. */
export const INTEGER_COLUMNS: readonly string[] = Object.freeze([
  "changed_paths", "tokens", "turns",
  "input_tokens", "output_tokens", "cache_read_tokens", "cache_write_tokens", "reasoning_tokens",
  "model_ms", "tool_ms", "pr", "issue", "duration_ms",
]);

/** The columns `@1`/`@2` may leave unnamed; those generations carry no more. */
export const NULLABLE_COLUMNS: readonly string[] = Object.freeze(["phase", "version", "model"]);

/** The two columns that name a UTC instant, in the current grammar only. */
const INSTANT_COLUMNS: readonly string[] = Object.freeze(["started_at", "ended_at"]);

/** The day shape `observed` keeps in every grammar. */
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** The `nullable-in-any-cell` rule the current grammar adds. */
const ABSENT = "null";

/** The provenance prefix a reconstructed record carries (#624). */
export const RECONSTRUCT_SOURCE_PREFIX = "pi:reconstruct=";

/** The provenance prefix the live sink writes. */
export const LIVE_SOURCE_PREFIX = "pi:session=";

/** The trimmed cells of one markdown table row — the writer's own splitter,
 * shared with the merge library so a row means the same thing to both. */
const cellsOf = tableCells;

/** A line that declares a grammar: the contract id alone, fenced or not. */
const CONTRACT_LINE = /^tier-cost@(\d+)$/;

/** The UTC-instant shape the current grammar's window cells carry. */
const INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;

/** The fenced block that declares the grammar, as `{ contract, columns, rest }`. */
interface DeclaredBlock {
  contract?: string;
  columns?: string[];
  rest?: string[];
  error?: string;
  detail?: string;
}

/** One parsed ledger row: every published column, numeric cells coerced. */
export type LedgerRow = Record<string, string | number | null>;

/** The parse answer: the declared contract and rows, or a refusal naming its cause. */
export type LedgerParse =
  | { contract: string; columns: string[]; rows: LedgerRow[] }
  | { error: string; detail?: string; contract?: string };

/** One sample as the writer reads it: a record of published fields. */
export type TelemetrySample = Record<string, string | number | null>;

/**
 * The fenced block that declares the grammar, as `{ contract, columns, rest }`.
 *
 * One grammar per ledger: the file says which grammar its table is written in,
 * so a `@1` table is never read as a `@2` one. Two blocks in one file is the
 * ambiguity this refuses — a table whose header disagrees with the block is
 * caught one step later, by the header check.
 */
function declaredBlock(text: string): DeclaredBlock {
  const lines = String(text).split("\n");
  const markers = lines
    .map((line, index) => ({ index, marker: CONTRACT_LINE.test(line.trim()) ? line.trim() : null }))
    .filter((entry): entry is { index: number; marker: string } => entry.marker !== null);
  if (markers.length === 0) return { error: "missing-contract", detail: `no ${TIER_COST_CONTRACT_ID} block` };
  if (markers.length > 1) {
    return { error: "ambiguous-grammar", detail: `two grammar blocks: ${markers.map((entry) => entry.marker).join(", ")}` };
  }
  const { index: open, marker: contract } = markers[0];
  if (!TIER_COST_CONTRACT_IDS.includes(contract)) {
    return { error: "unknown-grammar", detail: `${contract}, expected one of ${TIER_COST_CONTRACT_IDS.join(", ")}` };
  }
  const close = lines.findIndex((line, index) => index > open && line.trim().startsWith("```"));
  const end = close === -1 ? lines.length : close;
  const declarations: string[] = [];
  for (const line of lines.slice(open + 1, end)) {
    if (line.trim() === "" || line.trim().startsWith("column |")) continue;
    const [column] = cellsOf(line);
    if (column) declarations.push(column);
  }
  return { contract, columns: declarations, rest: lines.slice(end + 1) };
}

/**
 * Read the ledger text: the grammar block first, then the first table whose
 * header is exactly the declared columns. A header carrying a column the grammar
 * does not publish is refused, and so is a row whose cell count drifted — the
 * grammar is the header, so a widened table would silently stop being read.
 */
export function parseLedger(text: string): LedgerParse {
  const declared = declaredBlock(text);
  if (declared.error !== undefined) return declared as LedgerParse;
  const contract = declared.contract as string;
  const declaredColumns = declared.columns as string[];

  const published = COLUMNS_BY_CONTRACT[contract];
  const extra = declaredColumns.filter((column) => !published.includes(column));
  if (extra.length > 0) return { error: "undeclared-column", contract, detail: extra.join(", ") };
  if (declaredColumns.length !== published.length || published.some((column, index) => declaredColumns[index] !== column)) {
    return { error: "column-set", contract, detail: `expected ${published.join(", ")}` };
  }

  const lines = declared.rest as string[];
  const headerAt = lines.findIndex((line) => cellsOf(line).length > 1 && line.includes("|"));
  if (headerAt === -1) return { error: "missing-table", contract, detail: `no sample table after the ${contract} block` };

  const rows: LedgerRow[] = [];
  // The current grammar's one addition to the row shape: a cell may be the
  // literal `null`, which is how a disabled or unobserved stat is written.
  // The earlier generations keep their own rule — a count cell is digits only.
  const anyCellMayBeAbsent = contract === TIER_COST_V3_CONTRACT_ID;
  for (const line of lines.slice(headerAt + 2)) {
    if (!line.trim().startsWith("|")) break;
    const cells = cellsOf(line);
    if (cells.length !== published.length) {
      return { error: "row-shape", contract, detail: `${cells.length} cells, expected ${published.length}: ${line.trim()}` };
    }
    const record: LedgerRow = Object.fromEntries(published.map((column, index) => [column, cells[index]]));
    if (anyCellMayBeAbsent) {
      for (const column of published) if (record[column] === ABSENT) record[column] = null;
    }
    for (const numeric of INTEGER_COLUMNS.filter((column) => published.includes(column))) {
      const cell = record[numeric];
      if (cell === null && anyCellMayBeAbsent) continue;
      if (typeof cell !== "string" || !/^\d+$/.test(cell)) {
        return { error: "row-shape", contract, detail: `${record.unit}: ${numeric} is not a non-negative integer` };
      }
      record[numeric] = Number(cell);
    }
    for (const nullable of NULLABLE_COLUMNS.filter((column) => published.includes(column))) {
      if (record[nullable] === "null") record[nullable] = null;
    }
    if (anyCellMayBeAbsent) {
      const observed = record.observed;
      if (observed !== null && (typeof observed !== "string" || !DAY.test(observed))) {
        return { error: "row-shape", contract, detail: `${record.unit}: observed is not a YYYY-MM-DD day` };
      }
      for (const instant of INSTANT_COLUMNS.filter((column) => published.includes(column))) {
        const cell = record[instant];
        if (cell === null) continue;
        if (typeof cell !== "string" || !INSTANT.test(cell)) {
          return { error: "row-shape", contract, detail: `${record.unit}: ${instant} is not a UTC ISO-8601 instant` };
        }
      }
    }
    rows.push(record);
  }
  return { contract, columns: [...published], rows };
}

/** One sample's fields in the published order — the JSONL line's own contract. */
export function orderedSample(sample: TelemetrySample): TelemetrySample {
  const values = sample;
  const ordered: TelemetrySample = {};
  for (const field of TELEMETRY_SAMPLE_FIELDS) ordered[field] = values[field];
  return ordered;
}

/**
 * The session identity a provenance string names, whichever sink wrote it: the
 * id after a known producer prefix, else the string itself. The live sink
 * writes `pi:session=<id>` and the #624 reconstruction writes
 * `pi:reconstruct=<id>` — two producers naming one session, so the ledger's
 * one-row-per-session guard keys on this, never on the raw string.
 */
export function sessionKeyOf(source: string | undefined): string {
  const text = String(source ?? "");
  for (const prefix of [RECONSTRUCT_SOURCE_PREFIX, LIVE_SOURCE_PREFIX]) {
    if (text.startsWith(prefix)) return text.slice(prefix.length);
  }
  return text;
}

/**
 * Validate one ledger append and return the function that performs it — the
 * plan half of "plan every append, then apply it".
 *
 * It throws — rather than writing something plausible — when the ledger carries
 * no grammar block, when the sample and the declared columns disagree, when the
 * table's header is not the declared set, or when the table is not the file's
 * last section. Every refusal this append can raise is therefore raised before
 * the caller has written a byte to any destination, which is what makes a
 * refusal write nothing (issue #624's correction of `telemetry reconstruct
 * write`). The plan reads the ledger once, so it is applied without delay —
 * not held across other writes.
 *
 * A row the table already carries plans to a no-op, and a row the same session
 * already owns plans its replacement only when the sample is fresher than the
 * row it would replace — a stale sample plans nothing (#1129): both guards are
 * part of the plan, never a mid-apply surprise. The plan's `status` names which
 * guard answered, so a caller's receipt can report the skip instead of silence.
 */
export interface LedgerAppendPlan {
  /** `appended` · `replaced` · `unchanged` (identical row) · `stale` (refused by freshness). */
  status: LedgerAppendStatus;
  /** The session key of the row a `stale` refusal skipped, else null. */
  stale: string | null;
  /** Perform the planned write (a no-op for `unchanged` and `stale`). */
  apply: () => void;
}

export type LedgerAppendStatus = "appended" | "replaced" | "unchanged" | "stale";

/** One row's freshness instant from the ledger's own `ended_at` cell; null when
 * the row carries none (an earlier grammar, or a window a producer could not
 * measure). */
function endedAtOf(value: string | number | null | undefined): string | null {
  if (typeof value !== "string" || value === "" || value === ABSENT) return null;
  return value;
}

/**
 * Whether an incoming sample for a session the ledger already holds is stale
 * against the row it would replace (#1129).
 *
 * Identity first: a sample whose every declared cell already matches the held
 * row is `unchanged` (a re-emission, not a stale one — a rerun is silent). When
 * the cells differ, the window decides: a sample whose own `ended_at` is
 * strictly before the held row's is stale; a sample with no comparable window
 * (an earlier grammar, or a producer that could not measure it) cannot prove it
 * is fresher and is marked stale too — the ledger's held row owns the numbers
 * it cannot be shown to have outrun.
 */
export function staleAgainstHeldRow({ existing, incoming, declared }: { existing: readonly (string | number | null)[]; incoming: TelemetrySample; declared: readonly string[] }): boolean {
  const cellText = (value: string | number | null | undefined): string =>
    value === null || value === undefined || value === ABSENT ? "" : String(value);
  const identical = declared.every((column, index) => cellText(existing[index]) === cellText(incoming[column]));
  if (identical) return false;
  const endedAt = declared.indexOf("ended_at");
  if (endedAt === -1) return true;
  const incomingEnded = endedAtOf(incoming.ended_at);
  const existingEnded = endedAtOf(existing[endedAt]);
  if (incomingEnded === null || existingEnded === null) return true;
  return Date.parse(incomingEnded) < Date.parse(existingEnded);
}

export function prepareLedgerAppend({ ledgerPath, sample }: { ledgerPath: string; sample: TelemetrySample }): LedgerAppendPlan {
  const text = fs.readFileSync(ledgerPath, "utf8");
  const lines = text.split("\n");

  const marker = /^tier-cost@\d+$/;
  const markerAt = lines.findIndex((line) => marker.test(line.trim()));
  if (markerAt === -1) throw new Error(`${ledgerPath} carries no tier-cost@N block`);
  const contract = lines[markerAt].trim();

  const fenceEnd = lines.findIndex((line, index) => index > markerAt && line.trim().startsWith("```"));
  if (fenceEnd === -1) throw new Error(`${ledgerPath}: the ${marker} block is not closed`);

  const declared: string[] = [];
  for (const line of lines.slice(markerAt + 1, fenceEnd)) {
    if (line.trim() === "" || line.trim().startsWith("column |")) continue;
    const [column] = cellsOf(line);
    if (column) declared.push(column);
  }

  const values = sample;
  // The ledger owns the column list; the sample owns the values. A declared
  // column that is not a published sample field is a grammar the sample cannot
  // satisfy, and one the sample cannot fill is a producer defect: both are
  // refusals, never a row written blind.
  const unpublished = declared.filter((column) => !(TELEMETRY_SAMPLE_FIELDS as readonly string[]).includes(column));
  if (unpublished.length > 0) throw new Error(`${ledgerPath} declares columns no sample carries: ${unpublished.join(", ")}`);
  const missing = declared.filter((column) => !(column in values));
  if (missing.length > 0) throw new Error(`the sample carries no value for: ${missing.join(", ")}`);
  // A grammar older than `@3` cannot say "absent" in a count cell: its cells are
  // digits only, so a null there would write a row its own reader refuses. The
  // text cells keep the historical `null` literal — the spelling a reconstructed
  // row's `unit`, `phase`, `version` and `model` have always carried. Refuse the
  // count case here, by name, instead of writing it.
  if (contract !== TIER_COST_V3_CONTRACT_ID) {
    const absent = declared.filter((column) => values[column] === null && INTEGER_COLUMNS.includes(column));
    if (absent.length > 0) {
      throw new Error(`${ledgerPath} declares ${contract}, whose count cells cannot express absence: ${absent.join(", ")}`);
    }
  }

  const headerAt = lines.findIndex((line, index) => index > fenceEnd && line.trim().startsWith("|"));
  if (headerAt === -1) throw new Error(`${ledgerPath}: no sample table after the ${marker} block`);
  if (cellsOf(lines[headerAt]).join("|") !== declared.join("|")) {
    throw new Error(`${ledgerPath}: the sample table's header is not the declared columns`);
  }

  // An append is only safe where the table ends the file: a row written after
  // trailing prose would sit outside it, and the reader would stop before it.
  if (!text.endsWith("\n")) throw new Error(`${ledgerPath}: the ledger must end with a newline before a row can be appended`);
  const tail = text.slice(0, -1).split("\n").at(-1) ?? "";
  if (!tail.trim().startsWith("|")) {
    throw new Error(`${ledgerPath}: the samples table must be the ledger's last section, found ${JSON.stringify(tail)}`);
  }

  // One row per session: an identical row is a re-emission, and a row whose
  // `source` matches is this very session's earlier emission — the ledger keeps
  // one row per session, whatever its row count per run (#623 S6). Keying on a
  // few other cells (unit, day) would swallow a second session of the same unit,
  // the exact case the ledger exists to record.
  const row = `| ${declared.map((column) => String(values[column])).join(" | ")} |`;
  const dataRows: number[] = [];
  for (let at = headerAt + 2; at < lines.length; at += 1) {
    if (!lines[at].trim().startsWith("|")) break;
    dataRows.push(at);
  }
  const identical = (at: number) => declared.every((column, index) => (cellsOf(lines[at])[index] ?? "") === String(values[column]));
  if (dataRows.some(identical)) return { status: "unchanged", stale: null, apply: () => {} };

  const sourceAt = declared.indexOf("source");
  // Two producers name one session with two prefixes (#624): the live sink's
  // `pi:session=<id>` and a reconstruction's `pi:reconstruct=<id>`. The guard
  // keys on the session identity, so a live flush replaces the row a
  // reconstruction wrote instead of appending a second row for the session.
  const sameSource = sourceAt === -1
    ? undefined
    : dataRows.find((at) => sessionKeyOf(cellsOf(lines[at])[sourceAt] ?? "") === sessionKeyOf(String(values.source)));
  if (sameSource === undefined) {
    return { status: "appended", stale: null, apply: () => fs.appendFileSync(ledgerPath, `${row}\n`) };
  }

  // #1129: the freshness ordering. A sample whose own window ends before the
  // row the ledger already holds is stale — it carries no newer observation and
  // must not rewrite the fresher row (the ping-pong two producers drove when
  // each fire replaced the other's numbers). A fresher sample, or one whose
  // window ends where the held row ends (a re-emission with grown totals for
  // the same window), replaces; a row or sample with no `ended_at` carries no
  // ordering, so the same-source whole-row guard governs it as before.
  const endedAt = declared.indexOf("ended_at");
  const incomingEnded = endedAt === -1 ? null : endedAtOf(values.ended_at);
  const existingEnded = endedAt === -1 ? null : endedAtOf(cellsOf(lines[sameSource])[endedAt]);
  if (incomingEnded !== null && existingEnded !== null && Date.parse(incomingEnded) < Date.parse(existingEnded)) {
    return { status: "stale", stale: sessionKeyOf(String(values.source)), apply: () => {} };
  }

  // The staged write + rename is a whole-file swap, so a reader never sees a
  // half-written ledger. The residual race — another process appending between
  // this read and the swap — costs that process its row in this document; the
  // JSONL stream still carries it, and the row this swap replaces belongs to
  // this session alone.
  lines[sameSource] = row;
  return {
    status: "replaced",
    stale: null,
    apply: () => {
      const staged = `${ledgerPath}.${process.pid}.tmp`;
      try {
        fs.writeFileSync(staged, lines.join("\n"));
        fs.renameSync(staged, ledgerPath);
      } finally {
        fs.rmSync(staged, { force: true });
      }
    },
  };
}

/**
 * Write one sample to the project's ledger, in the order the ledger declares:
 * plan it (every refusal above), then apply it — appending the row of a session
 * the ledger does not carry, replacing the row a returning session owns when
 * the sample is fresher, refusing a stale one (#1129). The caller catches a sink
 * failure so one broken destination never costs the others their sample. The
 * answer is the status the plan reached: `appended`, `replaced`, `unchanged`
 * (an identical row) or `stale` (refused).
 */
export function appendLedgerSample(options: { ledgerPath: string; sample: TelemetrySample }): LedgerAppendStatus {
  const plan = prepareLedgerAppend(options);
  plan.apply();
  return plan.status;
}

/**
 * Append one sample to the per-session JSONL store — the sample itself, in the
 * published field order, with no wrapper and no prose (#504 S3, S9).
 *
 * It refuses a sample that cannot fill every published field, rather than writing
 * a line a consumer would have to special-case: the fields are the contract, and
 * a missing one is a producer defect, not an absent value. The directory is
 * created on demand, so a project needs no `.pi` before its first session; two
 * sessions appending from separate processes each take their own `O_APPEND`,
 * which the kernel places atomically.
 *
 * No duplicate guard: a sample is emitted once per session by construction
 * (`flush()` emits once), so a repeated line would be a repeated sample, not a
 * re-emission to swallow. A caller that merges (the #624 reconstruction) keys on
 * `source` before it appends.
 */
export function appendJsonlSample({ path: file, sample, tail }: { path: string; sample: TelemetrySample; tail?: Record<string, string | number | null> | null }): void {
  const values = sample;
  const missing = TELEMETRY_SAMPLE_FIELDS.filter((field) => !(field in values));
  if (missing.length > 0) throw new Error(`the sample carries no value for: ${missing.join(", ")}`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  // #1030: the lifecycle tail rides beside the published 27 fields — the ledger
  // grammar's columns (`appendLedgerSample`) never see it, and the line keeps the
  // published fields as its prefix so every reader that trusts one trusts both.
  const line = tail ? { ...orderedSample(sample), ...tail } : orderedSample(sample);
  fs.appendFileSync(file, `${JSON.stringify(line)}\n`);
}
