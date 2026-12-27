// test-obligation: protects=packages/agentic-workflow/src/telemetry/ledger.ts obligations=contract,failure-path,boundary
/**
 * telemetry-grammar.test.ts — the `tier-cost@N` grammar's three generations
 * (issue #504's `@2`, issue #855's `@3`).
 *
 * The ledger is the one document a sample is appended into by two producers
 * (the live sink and the reconstruction), and its grammar is the table's own
 * header. Three rules, one case each:
 *
 *  - **A widening is a new generation, never an edited one.** `@3` publishes the
 *    widened sample's column list; `@1` and `@2` keep the accepted shapes they
 *    were written with, because a project's ledger is a committed document that
 *    is never rewritten to follow a reader.
 *  - **`@3` can express absence.** Any cell may be the literal `null` — an
 *    operator's opt-out or a value nobody observed — while a measured zero stays
 *    `0`. `@2` cannot: its count cells are digits only, so a widened sample
 *    written there must carry a value, and the writer says so instead of writing
 *    a plausible one.
 *  - **The header is the contract.** A row whose cell count drifts from the
 *    declared header, or a header carrying a column no published sample field
 *    carries, is refused — the failure the round-trip exists to catch.
 *
 * Red-first: the `@3` half imports `TIER_COST_V3_CONTRACT_ID` and `V2_COLUMNS`,
 * which the module publishes only once the widening lands.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import {
  TELEMETRY_NULLABLE_FIELDS,
  TELEMETRY_PHASE_SOURCE_DISCRIMINATOR,
  TELEMETRY_SAMPLE_FIELDS,
} from "@gtrabanco/agentic-workflow-schema";

import {
  COLUMNS,
  COLUMNS_BY_CONTRACT,
  LEGACY_COLUMNS,
  TIER_COST_CONTRACT_ID,
  TIER_COST_CONTRACT_IDS,
  TIER_COST_LEGACY_CONTRACT_ID,
  TIER_COST_V2_CONTRACT_ID,
  TIER_COST_V3_CONTRACT_ID,
  V2_COLUMNS,
  appendLedgerSample,
  parseLedger,
  prepareLedgerAppend,
  sessionKeyOf,
} from "../src/telemetry/ledger.ts";
import type { LedgerParse, LedgerRow, TelemetrySample } from "../src/telemetry/ledger.ts";
import { tempRoot } from "../../../scripts/temp-root.ts";

/** A parsed ledger (its success arm): the cases all assert a well-formed read. */
const rowsOf = (parsed: LedgerParse): { contract: string; rows: LedgerRow[] } => {
  assert.ok(!("error" in parsed), `expected a parsed ledger, got ${JSON.stringify(parsed)}`);
  return parsed as { contract: string; rows: LedgerRow[] };
};

/** A refusal (the `LedgerParse` error arm): the cases assert a malformed read is refused by name. */
const errorOf = (parsed: LedgerParse): { error: string; detail?: string } => {
  assert.ok("error" in parsed, `expected a refusal, got ${JSON.stringify(parsed)}`);
  return parsed as { error: string; detail?: string };
};

/** The block + table text one ledger is written as. */
function ledgerText({ contract, columns, rows }: { contract: string; columns: readonly string[]; rows: readonly (readonly (string | number | null)[])[] }): string {
  const declarations = columns.map((column) => `${column} | \`x\` | what it holds`).join("\n");
  const head = `| ${columns.join(" | ")} |`;
  const rule = `|${columns.map(() => "---").join("|")}|`;
  const body = rows.map((cells) => `| ${cells.join(" | ")} |`).join("\n");
  const table = body === "" ? `${head}\n${rule}` : `${head}\n${rule}\n${body}`;
  return `# Measured acceptance\n\n\`\`\`text\n${contract}\ncolumn | shape | what it holds\n${declarations}\n\`\`\`\n\n${table}\n`;
}

/** One `@3` row: every published field, in the published order. */
function v3Row(overrides: Record<string, string | number | null> = {}): string[] {
  const sample = {
    unit: "855-telemetry-analytics",
    phase: "execute-phase",
    version: "5.0.1",
    model: "glm5.3-flash",
    changed_paths: 4,
    tokens: 1000,
    turns: 3,
    input_tokens: 600,
    output_tokens: 300,
    cache_read_tokens: 60,
    cache_write_tokens: 20,
    reasoning_tokens: 20,
    model_ms: 900,
    tool_ms: 60,
    observed: "2026-12-07",
    source: "pi:session=abc",
    provider: "nan",
    pr: 856,
    issue: 855,
    title: "telemetry analytics",
    started_at: "2026-12-07T09:00:00Z",
    ended_at: "2026-12-07T10:00:00Z",
    duration_ms: 3_600_000,
    subcommands: "execute-phase,unit-lane",
    skills: "execute-phase",
    tools: "bash,edit",
    mcps: "serena",
    ...overrides,
  };
  return TELEMETRY_SAMPLE_FIELDS.map((field) => (sample[field] === null ? "null" : String(sample[field])));
}

/** One sample object a writer is handed, in the published field order. */
function v3Sample(overrides: Record<string, string | number | null> = {}): TelemetrySample {
  const cells = v3Row(overrides);
  const sample: TelemetrySample = {};
  TELEMETRY_SAMPLE_FIELDS.forEach((field, index) => {
    const cell = cells[index];
    sample[field] = cell === "null" ? null : cell;
  });
  for (const field of ["changed_paths", "tokens", "turns", "input_tokens", "output_tokens", "cache_read_tokens", "cache_write_tokens", "reasoning_tokens", "model_ms", "tool_ms", "pr", "issue", "duration_ms"]) {
    const value = sample[field];
    if (value !== null) sample[field] = Number(value);
  }
  return sample;
}

/** A throwaway project holding one ledger, so an append never touches the repo. */
function projectWithLedger(text: string): { root: string; file: string } {
  const root = tempRoot("telemetry-grammar-");
  const file = path.join(root, "TIER_COST.md");
  fs.writeFileSync(file, text);
  return { root, file };
}

test("the instrument publishes three generations, and the current one is the widened sample", () => {
  assert.deepEqual([...TIER_COST_CONTRACT_IDS], ["tier-cost@1", "tier-cost@2", TIER_COST_V3_CONTRACT_ID]);
  assert.equal(TIER_COST_LEGACY_CONTRACT_ID, "tier-cost@1");
  assert.equal(TIER_COST_V2_CONTRACT_ID, "tier-cost@2");
  assert.equal(TIER_COST_V3_CONTRACT_ID, "tier-cost@3");
  assert.equal(TIER_COST_CONTRACT_ID, TIER_COST_V3_CONTRACT_ID, "a new ledger declares the current grammar");
  assert.deepEqual([...COLUMNS], [...TELEMETRY_SAMPLE_FIELDS], "the current grammar's columns ARE the sample's fields: one declaration, two projections");
  assert.deepEqual([...V2_COLUMNS], [...TELEMETRY_SAMPLE_FIELDS].slice(0, 16), "the @2 sixteen keep their positions");
  assert.deepEqual([...LEGACY_COLUMNS], ["unit", "changed_paths", "tokens", "turns", "model_ms", "tool_ms", "observed", "source"]);
  assert.deepEqual(Object.keys(COLUMNS_BY_CONTRACT).sort(), ["tier-cost@1", "tier-cost@2", "tier-cost@3"]);
});

test("@3 accepts null in any cell: absence is not a zero", () => {
  // Every field an operator may switch off is absent, except one measured count
  // the case keeps — so the grammar is proven to hold both in one row.
  const absent = Object.fromEntries(TELEMETRY_NULLABLE_FIELDS.filter((field) => field !== "changed_paths").map((field) => [field, null]));
  const nulled = v3Row(absent);
  const parsed = rowsOf(parseLedger(ledgerText({ contract: TIER_COST_V3_CONTRACT_ID, columns: COLUMNS, rows: [nulled] })));
  const [row] = parsed.rows;
  for (const field of ["unit", "observed", "source"]) {
    assert.equal((TELEMETRY_NULLABLE_FIELDS as readonly string[]).includes(field), false, `${field} is the sample's spine — it is never null`);
  }
  for (const field of TELEMETRY_NULLABLE_FIELDS) {
    if (field === "changed_paths") continue;
    assert.equal(row[field], null, `${field} reads back as absent`);
  }
  assert.equal(row.tokens, null, "a disabled count is absent, never 0");
  assert.equal(row.changed_paths, 4, "a measured count keeps its number");
});

test("@3 still refuses a count that is not a count, and an instant that is not one", () => {
  const notACount = parseLedger(ledgerText({ contract: TIER_COST_V3_CONTRACT_ID, columns: COLUMNS, rows: [v3Row({ tokens: "many" })] }));
  assert.equal(errorOf(notACount).error, "row-shape");
  assert.match(errorOf(notACount).detail!, /tokens/);

  const negative = parseLedger(ledgerText({ contract: TIER_COST_V3_CONTRACT_ID, columns: COLUMNS, rows: [v3Row({ duration_ms: "-5" })] }));
  assert.equal(errorOf(negative).error, "row-shape", "a negative count is not a count");

  const notAnInstant = parseLedger(ledgerText({ contract: TIER_COST_V3_CONTRACT_ID, columns: COLUMNS, rows: [v3Row({ started_at: "2026-12-07 09:00" })] }));
  assert.equal(errorOf(notAnInstant).error, "row-shape", "an instant is a UTC ISO-8601 instant, never a local time");

  const notADay = parseLedger(ledgerText({ contract: TIER_COST_V3_CONTRACT_ID, columns: COLUMNS, rows: [v3Row({ observed: "2026-12-07T09:00:00Z" })] }));
  assert.equal(errorOf(notADay).error, "row-shape", "observed is still a day");
});

test("@2 keeps the shape it was written with: a null count cell is refused there", () => {
  const v2Row = V2_COLUMNS.map((field) => (field === "tokens" ? "null" : field === "phase" || field === "version" || field === "model" ? "null" : field === "unit" ? "111-a" : field === "observed" ? "2026-11-03" : field === "source" ? "pi:session=abc" : "1"));
  const parsed = parseLedger(ledgerText({ contract: TIER_COST_V2_CONTRACT_ID, columns: V2_COLUMNS, rows: [v2Row] }));
  assert.equal(errorOf(parsed).error, "row-shape", "a @2 count cell is digits only — the grammar cannot express absence");
  assert.match(errorOf(parsed).detail!, /tokens/);
});

test("@1 and @2 still parse, and each read names the generation it read", () => {
  const legacy = rowsOf(parseLedger(ledgerText({
    contract: TIER_COST_LEGACY_CONTRACT_ID,
    columns: LEGACY_COLUMNS,
    rows: [["111-a", 4, 1000, 3, 900, 60, "2026-11-03", "pi:session=abc"]],
  })));
  assert.equal(legacy.contract, "tier-cost@1");
  assert.equal(legacy.rows[0].tokens, 1000);

  const v2 = rowsOf(parseLedger(ledgerText({
    contract: TIER_COST_V2_CONTRACT_ID,
    columns: V2_COLUMNS,
    rows: [V2_COLUMNS.map((field) => (field === "unit" ? "111-a" : field === "observed" ? "2026-11-03" : field === "source" ? "pi:session=abc" : field === "phase" || field === "version" || field === "model" ? "null" : "1"))],
  })));
  assert.equal(v2.contract, "tier-cost@2");
  assert.equal(v2.rows[0].model, null, "a @2 row keeps its nullable identity cells");
});

test("the header is the contract: an undeclared column and a drifted header are refused", () => {
  const extra = parseLedger(ledgerText({ contract: TIER_COST_V3_CONTRACT_ID, columns: [...COLUMNS, "wall_clock"], rows: [v3Row()] }));
  assert.equal(errorOf(extra).error, "undeclared-column");
  assert.match(errorOf(extra).detail!, /wall_clock/);

  const reordered = [...COLUMNS];
  [reordered[0], reordered[1]] = [reordered[1], reordered[0]];
  const drifted = parseLedger(ledgerText({ contract: TIER_COST_V3_CONTRACT_ID, columns: reordered, rows: [v3Row()] }));
  assert.equal(errorOf(drifted).error, "column-set", "the declared column list is the published order, not a set");
});

test("the writer appends the null cells a sample carries, and replaces a returning session's row", () => {
  const { file } = projectWithLedger(ledgerText({ contract: TIER_COST_V3_CONTRACT_ID, columns: COLUMNS, rows: [] }));
  const disabled = v3Sample({ tokens: null, tools: null, pr: null });
  appendLedgerSample({ ledgerPath: file, sample: disabled });
  const parsed = rowsOf(parseLedger(fs.readFileSync(file, "utf8")));
  assert.equal(parsed.rows.length, 1);
  assert.equal(parsed.rows[0].tokens, null, "a disabled stat is written as the absence it is");
  assert.equal(parsed.rows[0].tools, null);
  assert.equal(parsed.rows[0].pr, null);

  appendLedgerSample({ ledgerPath: file, sample: v3Sample({ tokens: 42 }) });
  const replaced = rowsOf(parseLedger(fs.readFileSync(file, "utf8")));
  assert.equal(replaced.rows.length, 1, "one row per session: the same source replaces, never appends");
  assert.equal(replaced.rows[0].tokens, 42);
});

test("an append into a @2 ledger refuses a sample whose declared column it cannot fill", () => {
  const { file } = projectWithLedger(ledgerText({ contract: TIER_COST_V2_CONTRACT_ID, columns: V2_COLUMNS, rows: [] }));
  const sample = v3Sample();
  delete sample.tokens;
  assert.throws(() => prepareLedgerAppend({ ledgerPath: file, sample }), /carries no value for: tokens/);
  assert.equal(fs.readFileSync(file, "utf8").includes("| pi:session=abc |"), false, "a refusal writes nothing");
});

// ── #946: two phases of one session are two rows ─────────────────────────
//
// The per-phase discriminator rides the source spelling as `#<phase>` (D1), so
// the ledger's session-only dedup guard works unchanged: the raw source string
// differs per phase, which is what keeps a second phase's row from replacing the
// first's. These cases pin that the identity survives the round trip.

test("the session identity is the session plus its phase suffix: two phases never collide, one session still matches itself", () => {
  const first = `pi:session=abc${TELEMETRY_PHASE_SOURCE_DISCRIMINATOR}unit-lane`;
  const second = `pi:session=abc${TELEMETRY_PHASE_SOURCE_DISCRIMINATOR}execute-phase`;
  assert.notEqual(sessionKeyOf(first), sessionKeyOf(second), "two phases of one session are two keys: the dedup guard cannot collapse them");
  assert.equal(sessionKeyOf(first), sessionKeyOf(`pi:reconstruct=${sessionKeyOf(first)}`), "a reconstruction naming the same phase still dedups against it");
  assert.equal(sessionKeyOf("pi:session=abc"), "abc", "an un-suffixed session keeps the identity it always had");
});

test("a second phase's row appends beside the first's, and the same phase's later emission replaces its own row", () => {
  const { file } = projectWithLedger(ledgerText({ contract: TIER_COST_V3_CONTRACT_ID, columns: COLUMNS, rows: [] }));
  const first = v3Sample({ source: `pi:session=abc${TELEMETRY_PHASE_SOURCE_DISCRIMINATOR}unit-lane`, tokens: 100 });
  const second = v3Sample({ source: `pi:session=abc${TELEMETRY_PHASE_SOURCE_DISCRIMINATOR}execute-phase`, tokens: 250 });
  appendLedgerSample({ ledgerPath: file, sample: first });
  appendLedgerSample({ ledgerPath: file, sample: second });
  const two = rowsOf(parseLedger(fs.readFileSync(file, "utf8")));
  assert.equal(two.rows.length, 2, "two phases are two rows in one ledger");
  assert.deepEqual(two.rows.map((row) => row.source), [first.source, second.source]);
  assert.deepEqual(two.rows.map((row) => row.tokens), [100, 250], "each row keeps its own phase's counts");

  appendLedgerSample({ ledgerPath: file, sample: { ...first, tokens: 150 } });
  const replaced = rowsOf(parseLedger(fs.readFileSync(file, "utf8")));
  assert.equal(replaced.rows.length, 2, "a later emission of the same phase replaces its own row, never appends a third");
  assert.equal(replaced.rows[0].tokens, 150);
  assert.equal(replaced.rows[1].tokens, 250, "and never touches the other phase's row");
});

// ── #1129: the freshness guard — a stale row never rewrites a fresher one ──
//
// Two producers name one session (the live sink's `pi:session=<id>` and a
// reconstruction's `pi:reconstruct=<id>`). The one-row-per-session guard replaces
// the row the same session already owns — with no freshness check, the live
// sink and the reconstructor rewrite each other's numbers on every fire (the
// ping-pong that stormed the ledger with commits). The guard the replacement
// path owes: a row whose own window ends at or before the one the ledger already
// holds for the session is stale and must be refused, never swapped in.

test("a stale row never rewrites a fresher one: the existing row is left byte-identical", () => {
  const { file } = projectWithLedger(ledgerText({ contract: TIER_COST_V3_CONTRACT_ID, columns: COLUMNS, rows: [] }));
  const live = v3Sample({
    source: "pi:session=abc",
    tokens: 900,
    started_at: "2026-12-26T09:00:00Z",
    ended_at: "2026-12-26T09:30:00Z",
  });
  appendLedgerSample({ ledgerPath: file, sample: live });
  const before = fs.readFileSync(file, "utf8");
  const rowsBefore = rowsOf(parseLedger(before)).rows;

  // A reconstruction whose own window ended at 08:00 — an hour earlier than the
  // row the ledger already holds — carries different numbers and provenance.
  const stale = v3Sample({
    source: "pi:reconstruct=abc",
    tokens: 100,
    started_at: "2026-12-26T07:50:00Z",
    ended_at: "2026-12-26T08:00:00Z",
  });
  appendLedgerSample({ ledgerPath: file, sample: stale });

  assert.equal(fs.readFileSync(file, "utf8"), before, "a stale row leaves the ledger byte-identical");
  const rowsAfter = rowsOf(parseLedger(fs.readFileSync(file, "utf8"))).rows;
  assert.equal(rowsAfter.length, rowsBefore.length, "one row per session: never a second row");
  assert.equal(rowsAfter[0].tokens, 900, "the fresher row keeps its numbers");
  assert.equal(rowsAfter[0].source, live.source, "the fresher row keeps its provenance");
});

test("a fresher row does replace the stale one: the coalesced emission is the row that stands", () => {
  const { file } = projectWithLedger(ledgerText({ contract: TIER_COST_V3_CONTRACT_ID, columns: COLUMNS, rows: [] }));
  const stale = v3Sample({
    source: "pi:session=abc",
    tokens: 100,
    started_at: "2026-12-26T07:50:00Z",
    ended_at: "2026-12-26T08:00:00Z",
  });
  appendLedgerSample({ ledgerPath: file, sample: stale });
  const fresh = v3Sample({
    source: "pi:reconstruct=abc",
    tokens: 900,
    started_at: "2026-12-26T09:00:00Z",
    ended_at: "2026-12-26T09:30:00Z",
  });
  appendLedgerSample({ ledgerPath: file, sample: fresh });
  const rows = rowsOf(parseLedger(fs.readFileSync(file, "utf8"))).rows;
  assert.equal(rows.length, 1, "still one row for the session");
  assert.equal(rows[0].tokens, 900, "the fresher row wins");
  assert.equal(rows[0].source, fresh.source);
});

test("two successive emissions with different totals leave exactly one stable row (no ping-pong)", () => {
  const { file } = projectWithLedger(ledgerText({ contract: TIER_COST_V3_CONTRACT_ID, columns: COLUMNS, rows: [] }));
  const first = v3Sample({
    source: "pi:session=ping",
    tokens: 100,
    started_at: "2026-12-26T09:00:00Z",
    ended_at: "2026-12-26T09:10:00Z",
  });
  appendLedgerSample({ ledgerPath: file, sample: first });
  const afterFirst = fs.readFileSync(file, "utf8");

  // A second emission carrying grown totals but an EARLIER-settling window is
  // the stale direction: it must not replace the row the ledger already holds.
  const second = v3Sample({
    source: "pi:reconstruct=ping",
    tokens: 4100,
    started_at: "2026-12-26T08:00:00Z",
    ended_at: "2026-12-26T08:30:00Z",
  });
  appendLedgerSample({ ledgerPath: file, sample: second });

  assert.equal(fs.readFileSync(file, "utf8"), afterFirst, "the second (stale) emission is a no-op, not a replacement");
  const rows = rowsOf(parseLedger(fs.readFileSync(file, "utf8"))).rows;
  assert.equal(rows.length, 1, "one stable row");
  assert.equal(rows[0].tokens, 100, "the row never ping-pongs to the grown total");
});

test("a row with no window (both instants absent) still replaces through the same-source guard", () => {
  // A sample whose window the producer could not measure (`started_at` and
  // `ended_at` null) carries no freshness ordering — the whole-row idempotency
  // guard still governs it: an identical row is a no-op, a differing row replaces.
  const { file } = projectWithLedger(ledgerText({ contract: TIER_COST_V3_CONTRACT_ID, columns: COLUMNS, rows: [] }));
  const first = v3Sample({ source: "pi:session=nowin", tokens: 100, started_at: null, ended_at: null });
  appendLedgerSample({ ledgerPath: file, sample: first });
  const second = v3Sample({ source: "pi:session=nowin", tokens: 200, started_at: null, ended_at: null });
  appendLedgerSample({ ledgerPath: file, sample: second });
  const rows = rowsOf(parseLedger(fs.readFileSync(file, "utf8"))).rows;
  assert.equal(rows.length, 1);
  assert.equal(rows[0].tokens, 200, "no freshness ordering → the later emission replaces as before");
});
