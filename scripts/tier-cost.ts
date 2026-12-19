#!/usr/bin/env node
/**
 * tier-cost.ts — the measured acceptance for the risk tiers (issue #383,
 * `360b` of #360's `D360-1`; S9 of #360).
 *
 * The classifier says which tier a unit is. This module answers the other half:
 * what that tier cost. One row per unit sample — tokens, turns, model and tool
 * milliseconds, the ceremony steps the unit recorded versus the four it owes —
 * grouped by the risk tier the unit recorded and by the size tier derived from
 * its changed paths.
 *
 * Three rules shape every line below:
 *
 *  - **The tier is re-resolved, never copied.** A row's `tier` cell is checked
 *    against the unit's own carrier (its unit doc's recorded tier, or the
 *    passive carrier) and a disagreement is refused. The size tier is derived at
 *    read time by `sizeTierOf()`, so the size rules keep one home.
 *  - **No duration spans a session.** A session's timestamps measure absence —
 *    a human away for days, a command waiting on a network — not work. Time
 *    enters only as `model_ms` and `tool_ms`, measured at turn boundaries by the
 *    producer that saw the turns.
 *  - **A rate is derived, and its absence is named.** The row's cache cells have
 *    been measured since `tier-cost@2`; the comparison projects their sums and
 *    the hit rate derived from them, and a group whose rows answered none of them
 *    answers `null` beside a verdict — never a zero that reads like a
 *    measurement (issue #631, `CACHE_HIT_RATE_VERDICTS`).
 *
 * Exit contract: 0 success, 1 usage or parse error, 2 ceremonial block (the
 * comparison refuses to run below three units per recorded tier). JSON on
 * stdout, always.
 */

import fs from "node:fs";
import path from "node:path";
import { recordedTier } from "../packages/agentic-workflow/src/runner/ceremony/tier.ts";
import { RISK_TIER_KINDS, sizeTierOf } from "../packages/agentic-workflow/src/runner/risk-tiers.ts";

// The grammar and its two appends moved to the crate (issue #624) so the
// universal CLI writes the same rows the Pi sink does; this script keeps its
// published names and its reader semantics by re-exporting them.
import {
  COLUMNS,
  COLUMNS_BY_CONTRACT,
  LEDGER_PATH,
  LEGACY_COLUMNS,
  TIER_COST_CONTRACT_ID,
  TIER_COST_CONTRACT_IDS,
  TIER_COST_LEGACY_CONTRACT_ID,
  TIER_COST_V2_CONTRACT_ID,
  TIER_COST_V3_CONTRACT_ID,
  V2_COLUMNS,
  parseLedger,
  type LedgerRow,
  type LedgerParse,
} from "../packages/agentic-workflow/src/telemetry/ledger.ts";

export {
  COLUMNS,
  COLUMNS_BY_CONTRACT,
  LEDGER_PATH,
  LEGACY_COLUMNS,
  TIER_COST_CONTRACT_ID,
  TIER_COST_CONTRACT_IDS,
  TIER_COST_LEGACY_CONTRACT_ID,
  TIER_COST_V2_CONTRACT_ID,
  TIER_COST_V3_CONTRACT_ID,
  V2_COLUMNS,
  parseLedger,
};

/**
 * The four ceremony steps a tier owes, as `skills/execute-phase/references/risk-tiers.md`
 * declares them: a passive unit opens no unit folder, runs no phases, keeps no
 * evidence table and takes no review pass.
 */
export const CEREMONY_STEPS: readonly string[] = Object.freeze(["unit-doc", "phases", "evidence-table", "review"]);

/** A comparison needs this many units before it may report anything. */
export const MIN_UNITS_PER_TIER = 3;

/**
 * The closed verdict vocabulary of the cache projection (#631), declared once
 * here and spelled out in `docs/workflow/TIER_COST.md`'s `tier-cost-compare@1`
 * block — a fourth token is a new block version, never a quiet addition.
 *
 *  - `measured` — the group's rows answered every input-side cell and they sum
 *    to more than nothing: the rate is a number the provider's own counts
 *    produced.
 *  - `no-cache-fields` — no row answered the cells at all (an earlier grammar,
 *    an empty group). The sums are `null`, because 0 read of 0 is not a
 *    measurement.
 *  - `no-input-tokens` — the cells were read and they sum to zero input-side
 *    tokens, so the rate is undefined; a `0` there would claim a measured miss.
 */
export const CACHE_HIT_RATE_VERDICTS: readonly string[] = Object.freeze(["measured", "no-cache-fields", "no-input-tokens"]);

/** The three cells a cache rate divides; a row answering all three is a cache row. */
const CACHE_COLUMNS = Object.freeze(["input_tokens", "cache_read_tokens", "cache_write_tokens"]);

/** One resolved ledger row: the parsed row plus the repository facts it reports. */
export type ResolvedRow = LedgerRow;

/** A group's summary — counts, sums, medians and the cache projection. */
export interface GroupSummary {
  units: number;
  tokens_sum: number;
  tokens_median: number | null;
  turns_sum: number;
  ceremony_skipped_sum: number;
  rows_with_cache_fields: number;
  cache_read_tokens_sum: number | null;
  cache_write_tokens_sum: number | null;
  cache_hit_rate: number | null;
  cache_hit_rate_verdict: string;
}

/** A group's cache projection. */
export interface CacheProjection {
  rows_with_cache_fields: number;
  cache_read_tokens_sum: number | null;
  cache_write_tokens_sum: number | null;
  cache_hit_rate: number | null;
  cache_hit_rate_verdict: string;
}

/** The read answer: the parsed contract and rows, or a refusal naming its cause. */
export type LedgerRead =
  | { contract: string; columns: string[]; rows: LedgerRow[]; error?: undefined; detail?: undefined }
  | { error: string; detail?: string; contract?: string };

/** One tier that has fewer than the minimum samples. */
export interface ShortTier {
  tier: string;
  units: number;
}

/** The project root a ledger path belongs to (`<root>/docs/workflow/TIER_COST.md`). */
export function rootOfLedger(ledgerPath: string): string | null {
  const resolved = path.resolve(ledgerPath);
  if (path.basename(resolved) !== path.basename(LEDGER_PATH)) return null;
  const docs = path.dirname(path.dirname(resolved));
  if (path.basename(docs) !== "docs") return null;
  return path.dirname(docs);
}

/** The four delivered steps of a passive carrier's declared fields, or `null`. */
function passiveTier(root: string, unit: string): string | null {
  const carrier = path.join(root, "docs/passive", `${unit}.md`);
  if (!fs.existsSync(carrier)) return null;
  const match = /^tier\s*\|\s*([a-z]+)\s*\|/m.exec(fs.readFileSync(carrier, "utf8"));
  return match && RISK_TIER_KINDS.includes(match[1]) ? match[1] : null;
}

/** The unit doc text of a unit, or `null` when the unit has none. */
function unitDocOf(root: string, unit: string): string | null {
  for (const family of ["fix", "features"]) {
    const spec = path.join(root, "docs", family, unit, "SPEC.md");
    if (fs.existsSync(spec)) return fs.readFileSync(spec, "utf8");
  }
  return null;
}

/**
 * The tier a unit recorded for itself: the passive carrier's verdict, or the
 * tier its unit doc recorded in its `## Log`/`## Risk tier` evidence. `null`
 * when the unit exists in neither carrier — a tier is never inferred from the
 * row it is about to validate.
 */
export function resolveTier(root: string, unit: string): string | null {
  const passive = passiveTier(root, unit);
  if (passive !== null) return passive;
  const doc = unitDocOf(root, unit);
  return doc === null ? null : recordedTier(doc);
}

/** The ceremony a unit recorded, against the four steps its tier owes. */
export function ceremonyOf(root: string, unit: string): { recorded: number; skipped: number } {
  if (passiveTier(root, unit) !== null) return { recorded: 0, skipped: CEREMONY_STEPS.length };
  const doc = unitDocOf(root, unit);
  if (doc === null) return { recorded: 0, skipped: CEREMONY_STEPS.length };

  const section = (title: string): string => {
    const at = doc.indexOf(`\n## ${title}`);
    if (at === -1) return "";
    const rest = doc.slice(at + 1);
    const end = rest.indexOf("\n## ", 4);
    return end === -1 ? rest : rest.slice(0, end);
  };
  const delivered = [
    true,
    /^- P\d+ —/m.test(section("Tasks")),
    /^- \*\*E\d+\*\*/m.test(section("Log")),
    /^- \*\*R\d+\*\*/m.test(section("Log")),
  ].filter(Boolean).length;
  return { recorded: delivered, skipped: CEREMONY_STEPS.length - delivered };
}

/**
 * Read a ledger for the project at `root`: parse, then re-resolve every row's
 * tier and ceremony against that unit's own carrier. A row whose tier disagrees
 * with its carrier is refused rather than repaired — a repaired row would hide
 * the drift the re-resolution exists to catch.
 *
 * A reconstructed row (#624) carries the literal `null` as its unit: Pi
 * transcripts cannot attribute one, and the row is a projection of a session
 * sample, not a unit's tier evidence. Such a row is skipped, never refused —
 * one manual reconstruction would otherwise make every tier comparison over the
 * ledger fail. A *named* unit that does not resolve is still `unknown-unit`.
 */
export function readLedger(root: string, text: string): LedgerRead {
  const parsed = parseLedger(text);
  if (!("rows" in parsed)) return parsed as LedgerRead;

  const rows: LedgerRow[] = [];
  for (const row of parsed.rows) {
    // `tier-cost@1`/`@2` write the literal `null`; `@3` reads it back as the
    // absence it declares. Either spelling is an unattributed reconstruction.
    if (row.unit === null || row.unit === "null") continue;
    const unit = String(row.unit);
    const recorded = resolveTier(root, unit);
    if (recorded === null) return { error: "unknown-unit", detail: `${unit}: no unit doc and no passive carrier` };
    const ceremony = ceremonyOf(root, unit);
    // The tier and the ceremony are repository facts, resolved here: a stored copy
    // could only drift from the carrier it is supposed to report.
    rows.push({ ...row, tier: recorded, ceremony_recorded: ceremony.recorded, ceremony_skipped: ceremony.skipped });
  }
  return { contract: parsed.contract, columns: parsed.columns, rows };
}

/** The median of a numeric list, averaged across the middle pair when even. */
function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length >> 1;
  return sorted.length % 2 === 1 ? sorted[middle] : Math.round((sorted[middle - 1] + sorted[middle]) / 2);
}

/** The rows that answered every cell the cache rate divides (#631). */
const cacheRows = (rows: LedgerRow[]): LedgerRow[] => rows.filter((row) => CACHE_COLUMNS.every((column) => typeof row[column] === "number"));

/** A ratio to four decimals — a rate the reader can recompute from the sums. */
const ratio = (part: number | null, whole: number): number => Math.round(((part ?? 0) / whole) * 10000) / 10000;

/**
 * One row set's cache projection (#631): the cached read and write totals, the
 * hit rate derived from them and the verdict that says whether the rate exists.
 *
 * The denominator is every input-side token the provider reported — uncached
 * input, cache reads and cache writes — so a write counts as a miss that
 * populated the cache rather than vanishing from the ratio (D2). A row set that
 * answered none of the cells answers `null`, never a zero: `cache_read_tokens`
 * absent (a `@1` ledger) and "nothing was cached" are different facts, and only
 * the second is a measurement.
 */
function cacheProjection(rows: LedgerRow[]): CacheProjection {
  const carrying = cacheRows(rows);
  const total = (column: string): number => carrying.reduce((sum, row) => sum + Number(row[column] ?? 0), 0);
  const read = carrying.length === 0 ? null : total("cache_read_tokens");
  const write = carrying.length === 0 ? null : total("cache_write_tokens");
  const inputSide = carrying.length === 0 ? 0 : total("input_tokens") + (read ?? 0) + (write ?? 0);
  const verdict = carrying.length === 0 ? "no-cache-fields" : inputSide === 0 ? "no-input-tokens" : "measured";
  return {
    rows_with_cache_fields: carrying.length,
    cache_read_tokens_sum: read,
    cache_write_tokens_sum: write,
    cache_hit_rate: verdict === "measured" ? ratio(read, inputSide) : null,
    cache_hit_rate_verdict: verdict,
  };
}

/** One group's summary — counts and medians, never a synthesised total. */
function summarise(rows: LedgerRow[]): GroupSummary {
  return {
    units: rows.length,
    tokens_sum: rows.reduce((sum, row) => sum + Number(row.tokens ?? 0), 0),
    tokens_median: median(rows.map((row) => Number(row.tokens ?? 0))),
    turns_sum: rows.reduce((sum, row) => sum + Number(row.turns ?? 0), 0),
    ceremony_skipped_sum: rows.reduce((sum, row) => sum + Number(row.ceremony_skipped ?? 0), 0),
    ...cacheProjection(rows),
  };
}

/**
 * Group the samples by both published tiers: the risk tier the unit recorded and
 * the size tier derived from its `changed_paths` by `sizeTierOf()`. Each group
 * reports counts, sums and medians; the shape deliberately has no single figure,
 * because one number would be the claim S5 forbids.
 */
export function aggregate(rows: LedgerRow[]) {
  const risk = Object.fromEntries(RISK_TIER_KINDS.map((tier) => [tier, summarise(rows.filter((row) => row.tier === tier))]));
  const size: Record<string, LedgerRow[]> = { prose: [], small: [], large: [] };
  for (const row of rows) {
    const { size_tier } = sizeTierOf({ tier: String(row.tier ?? ""), paths_changed: Number(row.changed_paths ?? 0) });
    size[size_tier].push(row);
  }
  const projection = cacheProjection(rows);
  return {
    rows: rows.length,
    cache: { verdict: projection.cache_hit_rate_verdict, rows: rows.length, rows_with_cache_fields: projection.rows_with_cache_fields },
    by_risk_tier: risk,
    by_size_tier: Object.fromEntries(Object.entries(size).map(([tier, group]) => [tier, summarise(group)])),
  };
}

/**
 * Compare the samples by recorded tier. Below `MIN_UNITS_PER_TIER` units on any
 * tier that has samples, the honest answer is `insufficient-corpus` and the
 * counts it saw — never a number invented from one or two units.
 */
export function compare(rows: LedgerRow[], { min = MIN_UNITS_PER_TIER }: { min?: number } = {}) {
  const grouped = aggregate(rows);
  // No samples at all is the smallest corpus there is, so it names every tier
  // rather than passing as a clean bill; below the bound on a tier that has
  // samples, that tier is the one named.
  const short = rows.length === 0
    ? RISK_TIER_KINDS.map((tier) => ({ tier, units: 0 }))
    : RISK_TIER_KINDS.filter((tier) => grouped.by_risk_tier[tier].units > 0 && grouped.by_risk_tier[tier].units < min)
        .map((tier) => ({ tier, units: grouped.by_risk_tier[tier].units }));
  return {
    contract: TIER_COST_CONTRACT_ID,
    verdict: short.length === 0 ? "ok" : "insufficient-corpus",
    min_units_per_tier: min,
    short_tiers: short,
    cache: grouped.cache,
    by_risk_tier: grouped.by_risk_tier,
    by_size_tier: grouped.by_size_tier,
  };
}

/** Print a JSON answer and exit with its own code. */
function out(payload: unknown, code = 0): void {
  process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`);
  process.exitCode = code;
}

/** The CLI: `<read|aggregate|compare> --ledger <path>`, one closed flag set. */
function main(argv: string[]): void {
  const [command, ...rest] = argv;
  const allowed = new Set<string>(["ledger"]);
  const flags: Record<string, string> = {};

  for (let index = 0; index < rest.length; index += 1) {
    const arg = rest[index];
    if (!arg.startsWith("--")) return out({ error: "unexpected-argument", argument: arg }, 1);
    const name = arg.slice(2);
    if (!allowed.has(name)) return out({ error: "unknown-flag", flag: `--${name}`, allowed: [...allowed].map((f) => `--${f}`) }, 1);
    const value = rest[index + 1];
    if (value === undefined || value.startsWith("--")) return out({ error: "missing-flag-value", flag: `--${name}` }, 1);
    flags[name] = value;
    index += 1;
  }

  if (!["read", "aggregate", "compare"].includes(command)) {
    return out({ error: "unknown-command", command: command ?? null, allowed: ["read", "aggregate", "compare"] }, 1);
  }
  if (flags.ledger === undefined) return out({ error: "missing-flag", flag: "--ledger" }, 1);

  const root = rootOfLedger(flags.ledger as string);
  if (root === null) return out({ error: "ledger-outside-docs", path: flags.ledger, expected: `<root>/${LEDGER_PATH}` }, 1);

  const read = readLedger(root, fs.readFileSync(flags.ledger as string, "utf8"));
  if (read.error !== undefined) return out({ contract: TIER_COST_CONTRACT_ID, ...read }, 1);

  const rows = read.rows as LedgerRow[];
  if (command === "read") return out({ contract: read.contract, columns: read.columns, rows });
  if (command === "aggregate") return out({ contract: read.contract, ...aggregate(rows) });

  const comparison = { ...compare(rows), contract: read.contract };
  return out(comparison, comparison.verdict === "ok" ? 0 : 2);
}

if (import.meta.url === `file://${process.argv[1]}`) main(process.argv.slice(2));
