#!/usr/bin/env node
// test-obligation: protects=scripts/tier-cost.ts obligations=contract,failure-path,distribution-contract

/**
 * tier-cost.test.ts — the measured acceptance's frozen corpus (issue #383,
 * `360b` of #360's `D360-1`).
 *
 * The instrument answers one question per unit: how many tokens did it cost,
 * how many ceremony steps did it skip, and which tier did it record. Every
 * number is a committed fact or a sink's own payload — never a model's claim
 * (S7) — and no cell is a session span (S4a): the timestamps of a session
 * measure absence, not work.
 *
 * The corpus is the fixture matrix below: a throwaway tree per case, never the
 * real project, so a red case names a shape and not a directory that happens to
 * be dirty. The suite lands before the module (the repo's red-first rule):
 * every case below fails on `ERR_MODULE_NOT_FOUND` until `scripts/tier-cost.ts`
 * exists.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { tempRoot } from "../scripts/temp-root.ts";
import { TELEMETRY_SAMPLE_FIELDS } from "../packages/agentic-workflow-schema/dist/index.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CLI = path.join(ROOT, "scripts/tier-cost.ts");

const {
  COLUMNS,
  V2_COLUMNS,
  LEGACY_COLUMNS,
  COLUMNS_BY_CONTRACT,
  TIER_COST_V2_CONTRACT_ID,
  TIER_COST_V3_CONTRACT_ID,
  CEREMONY_STEPS,
  TIER_COST_CONTRACT_ID,
  TIER_COST_CONTRACT_IDS,
  TIER_COST_LEGACY_CONTRACT_ID,
  parseLedger,
  readLedger,
  aggregate,
  compare,
  ceremonyOf,
  resolveTier,
} = await import("../scripts/tier-cost.ts");

type LedgerParse = ReturnType<typeof parseLedger>;
type LedgerRead = ReturnType<typeof readLedger>;
type ParseOk = { contract: string; columns: string[]; rows: Array<Record<string, string | number | null>> };
type ParseErr = { error: string; detail?: string };

/** Narrow a `parseLedger` answer to the parsed arm (the type `rows`/`columns` live on). */
const parsedOf = (parsed: LedgerParse): ParseOk => {
  if ("error" in parsed && parsed.error !== undefined) throw new Error(`expected a parsed ledger, got ${JSON.stringify(parsed)}`);
  return parsed as ParseOk;
};
/** Narrow a `parseLedger` refusal to its named cause. */
const parseErrorOf = (parsed: LedgerParse): ParseErr => {
  if (!("error" in parsed) || parsed.error === undefined) throw new Error(`expected a refusal, got ${JSON.stringify(parsed)}`);
  return parsed as ParseErr;
};
/** Narrow a `readLedger` answer to the parsed arm. */
const readOf = (read: LedgerRead): ParseOk => {
  if ("error" in read && read.error !== undefined) throw new Error(`expected a read ledger, got ${JSON.stringify(read)}`);
  return read as ParseOk;
};
/** Narrow a `readLedger` refusal to its named cause. */
const readErrorOf = (read: LedgerRead): ParseErr => {
  if (!("error" in read) || read.error === undefined) throw new Error(`expected a read refusal, got ${JSON.stringify(read)}`);
  return read as ParseErr;
};

/** A throwaway project root; the caller fills it and it is removed by the OS. */
function project(files: Record<string, string>): string {
  const dir = tempRoot("tier-cost-");
  for (const [rel, text] of Object.entries(files)) {
    fs.mkdirSync(path.join(dir, path.dirname(rel)), { recursive: true });
    fs.writeFileSync(path.join(dir, rel), text);
  }
  return dir;
}

/** The ledger text a sample table is read out of: the grammar block + the rows. */
function ledger(rows: Array<Array<string | number>>, columns: readonly string[] = COLUMNS, contract: string = TIER_COST_CONTRACT_ID): string {
  const declarations = columns.map((c: string) => `${c} | \`x\` | what it holds`).join("\n");
  const head = `| ${columns.join(" | ")} |`;
  const rule = `|${columns.map(() => "---").join("|")}|`;
  const body = rows.map((cells: Array<string | number>) => `| ${cells.join(" | ")} |`).join("\n");
  return `# Tier cost\n\n\`\`\`text\n${contract}\ncolumn | shape | what it holds\n${declarations}\n\`\`\`\n\n${head}\n${rule}\n${body}\n`;
}

/**
 * One sample row in the current grammar's published column order. Every cell is
 * a value the sample carries; the tier, the size tier and the ceremony counts
 * are resolved at read time and never stored. The `@3` tail is filled with the
 * values an observable session carries, and a `null` in any of them is the
 * absence the grammar allows (#855).
 */
function row(
  unit: string,
  {
    phase = "execute-phase",
    version = "4.10.0",
    model = "glm5.3-flash",
    changed = 4,
    tokens = 1000,
    turns = 3,
    input = 600,
    output = 300,
    cacheRead = 60,
    cacheWrite = 20,
    reasoning = 20,
    model_ms = 900,
    tool_ms = 60,
    observed = "2026-11-03",
    source = "pi:session=abc",
    provider = "nan",
    pr = 856,
    issue = 855,
    title = "telemetry analytics",
    started_at = "2026-11-03T09:00:00Z",
    ended_at = "2026-11-03T10:00:00Z",
    duration_ms = 3_600_000,
    subcommands = "execute-phase",
    skills = "execute-phase",
    tools = "bash,edit",
    mcps = "serena",
  }: Record<string, unknown> = {},
) {
  const cell = (value: unknown): string => (value === null ? "null" : String(value));
  return [
    unit, phase, version, model, changed, tokens, turns,
    input, output, cacheRead, cacheWrite, reasoning, model_ms, tool_ms, observed, source,
    provider, pr, issue, title, started_at, ended_at, duration_ms, subcommands, skills, tools, mcps,
  ].map(cell);
}

/** One `tier-cost@2` row: the sixteen cells that grammar published. */
function v2Row(unit: string, overrides: Record<string, unknown> = {}): string[] {
  const cells: Record<string, unknown> = {
    unit,
    phase: "execute-phase",
    version: "4.10.0",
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
    observed: "2026-11-03",
    source: "pi:session=abc",
    ...overrides,
  };
  return V2_COLUMNS.map((column: string) => (cells[column] === null ? "null" : String(cells[column])));
}

/** One `tier-cost@1` row: the eight cells the earlier grammar published. */
function legacyRow(unit: string, { changed = 4, tokens = 1000, turns = 3, model = 900, tool = 60, observed = "2026-11-03", source = "pi:session=abc" } = {}) {
  return [unit, changed, tokens, turns, model, tool, observed, source];
}

/** A unit doc that recorded a tier and carries the ceremony steps it owes. */
function unitDoc(tier: string, { tasks = 2, evidence = 1, review = 1 }: { tasks?: number; evidence?: number; review?: number } = {}): string {
  const phaseLines = Array.from({ length: tasks }, (_, i) => `- P${i + 1} — a phase (validator: \`true\` exits 0)`).join("\n");
  const log = [
    ...Array.from({ length: evidence }, (_, i) => `- **E${i + 1}** — 2026-11-03, \`true\` · exit 0 · ok.`),
    ...Array.from({ length: review }, (_, i) => `- **R${i + 1}** — \`HEAD abc\`, verdict PASS, cycle ${i + 1}.`),
  ].join("\n");
  return `# fix/111-a\n\n## Specs\n\n**S1 — a requirement.**\n> the words\n\n- **Tier** — \`${tier}\` · **Task Size** — \`standard\`\n\n## Tasks\n\n${phaseLines}\n\n## Log\n\n${log}\n`;
}

/** A passive unit's carrier: the five declared fields, nothing else. */
function passiveCarrier(id: string): string {
  return `passive-record@1\nid | \`${id}\` | the passive unit's stable id\ntier | passive | the verdict as the classifier emitted it\npaths | docs/x.md | the readback's own scope\nreadback | every changed file read and classified | the structural readback\ngate | \`true\` · exit 0 | the deterministic gate that ran beside it\n`;
}

test("the instrument publishes every grammar and the exact column set of each", () => {
  assert.equal(TIER_COST_CONTRACT_ID, "tier-cost@3", "the current grammar is the one this module publishes");
  assert.equal(TIER_COST_LEGACY_CONTRACT_ID, "tier-cost@1", "the earlier grammar stays readable (S4: it coexists)");
  assert.equal(TIER_COST_V2_CONTRACT_ID, "tier-cost@2", "the #504 generation stays readable and writable");
  assert.equal(TIER_COST_V3_CONTRACT_ID, "tier-cost@3");
  assert.deepEqual([...TIER_COST_CONTRACT_IDS], ["tier-cost@1", "tier-cost@2", "tier-cost@3"]);
  assert.deepEqual([...COLUMNS], [...TELEMETRY_SAMPLE_FIELDS],
    "the current grammar's row is the published sample, in order: what was measured, never the derived tier");
  assert.deepEqual([...V2_COLUMNS], [
    "unit", "phase", "version", "model", "changed_paths", "tokens", "turns",
    "input_tokens", "output_tokens", "cache_read_tokens", "cache_write_tokens", "reasoning_tokens",
    "model_ms", "tool_ms", "observed", "source",
  ], "the @2 sixteen keep their positions: a widening appends");
  assert.deepEqual(LEGACY_COLUMNS, [
    "unit", "changed_paths", "tokens", "turns", "model_ms", "tool_ms", "observed", "source",
  ], "the @1 eight are all still declared: the widening was additive at the row level");
  assert.deepEqual(Object.keys(COLUMNS_BY_CONTRACT).sort(), ["tier-cost@1", "tier-cost@2", "tier-cost@3"]);
  assert.deepEqual(CEREMONY_STEPS, ["unit-doc", "phases", "evidence-table", "review"], "the four ceremony steps are the ones risk-tiers.md declares");
});

test("every grammar parses, and each read names the grammar it read", () => {
  const current = parsedOf(parseLedger(ledger([row("111-a")])));
  assert.equal(current.contract, "tier-cost@3");
  assert.deepEqual(current.columns, [...COLUMNS]);

  const v2 = parsedOf(parseLedger(ledger([v2Row("111-a")], V2_COLUMNS, "tier-cost@2")));
  assert.deepEqual(v2.columns, [...V2_COLUMNS]);

  const legacy = parsedOf(parseLedger(ledger([legacyRow("111-a")], LEGACY_COLUMNS, "tier-cost@1")));
  assert.equal(legacy.contract, "tier-cost@1");
  assert.deepEqual(legacy.columns, [...LEGACY_COLUMNS], "the row keeps the eight cells it was written with");
  assert.equal(legacy.rows[0].tokens, 1000);
});

test("the current grammar carries the phase, the version, the model and the breakdown", () => {
  const parsed = parsedOf(parseLedger(ledger([row("111-a")])));
  const [sample] = parsed.rows;
  assert.equal(sample.phase, "execute-phase");
  assert.equal(sample.version, "4.10.0");
  assert.equal(sample.model, "glm5.3-flash");
  for (const field of ["tokens", "turns", "input_tokens", "output_tokens", "cache_read_tokens", "cache_write_tokens", "reasoning_tokens", "model_ms", "tool_ms"]) {
    assert.equal(typeof sample[field], "number", `${field} is coerced to a number by the reader`);
  }
  assert.equal(sample.input_tokens, 600);
  assert.equal(sample.reasoning_tokens, 20);
});

test("the grammar is a versioned contract: two blocks or an unknown id are refused", () => {
  const mixed = `${ledger([row("111-a")])}\n# legacy\n\n\`\`\`text\n${
    `tier-cost@1\ncolumn | shape | what it holds\n${LEGACY_COLUMNS.map((c) => `${c} | \`x\` | what it holds`).join("\n")}\n`
  }\`\`\`\n`;
  assert.equal(parseErrorOf(parseLedger(mixed)).error, "ambiguous-grammar", "one grammar per ledger, chosen by the declared block");

  const unknown = ledger([row("111-a")]).replace("tier-cost@3", "tier-cost@9");
  assert.equal(parseErrorOf(parseLedger(unknown)).error, "unknown-grammar", "a grammar this reader does not know is refused, never guessed");
});

test("the grammar is the header: an undeclared column is refused, a short row is refused", () => {
  const ok = parsedOf(parseLedger(ledger([row("111-a")])));
  assert.equal(ok.columns.length, COLUMNS.length);
  assert.equal(ok.rows.length, 1);

  const extra = parseErrorOf(parseLedger(ledger([row("111-a")], [...COLUMNS, "wall_clock"])));
  assert.equal(extra.error, "undeclared-column");
  assert.match(extra.detail!, /wall_clock/);

  const short = ledger([[...row("111-a").slice(0, 15)]]);
  assert.equal(parseErrorOf(parseLedger(short)).error, "row-shape");

  const float = ledger([[row("111-a")[0], ...row("111-a").slice(1, 5), "10.5", ...row("111-a").slice(6)]]);
  assert.equal(parseErrorOf(parseLedger(float)).error, "row-shape", "a count is an integer: a float cell is refused, never rounded");
});

test("the tier comes from the unit's carrier at read time, and a unit with no carrier is refused", () => {
  const root = project({
    "docs/fix/111-a/SPEC.md": unitDoc("standard"),
    "docs/passive/222-b.md": passiveCarrier("222-b"),
  });
  assert.equal(resolveTier(root, "111-a"), "standard");
  assert.equal(resolveTier(root, "222-b"), "passive");
  assert.equal(resolveTier(root, "333-ghost"), null);

  const ghost = readLedger(root, ledger([row("333-ghost")]));
  assert.equal(ghost.error, "unknown-unit");

  const read = readLedger(root, ledger([row("111-a"), row("222-b")]));
  assert.equal(read.error, undefined);
  assert.deepEqual(read.rows.map((r) => r.tier), ["standard", "passive"], "no stored tier can disagree with the carrier");
  assert.deepEqual(read.rows.map((r) => r.ceremony_skipped), [0, 4]);
});

test("a recorded tier is read from the template block, the classifier's JSON and a plain sentence", () => {
  const root = project({
    "docs/fix/111-a/SPEC.md": unitDoc("standard"),
    "docs/fix/222-b/SPEC.md": "# fix/222-b\n\n## Log\n\n- **E1** — 2026-11-03, `bun scripts/ceremony.mjs tier classify` · exit 0 · {\"tier\": \"passive\"}.\n",
    "docs/fix/333-c/SPEC.md": "# fix/333-c\n\nRecorded by the classifier: tier: `high`.\n",
    "docs/fix/444-d/SPEC.md": "# fix/444-d\n\n## Specs\n\n**S1 — a requirement.**\n> the words\n",
  });
  assert.equal(resolveTier(root, "111-a"), "standard", "the template's ## Risk tier block is a recorded tier");
  assert.equal(resolveTier(root, "222-b"), "passive", "the classifier's JSON in an evidence line still reads");
  assert.equal(resolveTier(root, "333-c"), "high", "a plain sentence still reads");
  assert.equal(resolveTier(root, "444-d"), null, "a unit that recorded nothing is not given a tier");
});

test("ceremony is counted against the four declared steps, and a doc-less unit invents nothing", () => {
  const root = project({
    "docs/fix/111-a/SPEC.md": unitDoc("standard"),
    "docs/fix/333-bare/SPEC.md": "# fix/333-bare\n\n## Specs\n\n**S1 — a requirement.**\n> the words\n",
    "docs/passive/222-b.md": passiveCarrier("222-b"),
  });
  assert.deepEqual(ceremonyOf(root, "111-a"), { recorded: 4, skipped: 0 });
  assert.deepEqual(ceremonyOf(root, "333-bare"), { recorded: 1, skipped: 3 });
  assert.deepEqual(ceremonyOf(root, "222-b"), { recorded: 0, skipped: 4 });
  assert.deepEqual(ceremonyOf(root, "444-ghost"), { recorded: 0, skipped: 4 });
});

test("the aggregate groups by both published tiers and prints no single figure", () => {
  const rows = [
    { tier: "passive", changed_paths: 2, tokens: 100, turns: 1, ceremony_skipped: 4 },
    { tier: "passive", changed_paths: 3, tokens: 300, turns: 2, ceremony_skipped: 4 },
    { tier: "standard", changed_paths: 9, tokens: 900, turns: 5, ceremony_skipped: 0 },
  ];
  const out = aggregate(rows);
  assert.equal(out.by_risk_tier.passive.units, 2);
  assert.equal(out.by_risk_tier.passive.tokens_sum, 400);
  assert.equal(out.by_risk_tier.passive.tokens_median, 200);
  assert.equal(out.by_risk_tier.standard.units, 1);
  assert.equal(out.by_size_tier.prose.units, 2, "a passive row is prose by the size rules, never by a second rule here");
  assert.equal(out.by_size_tier.large.units, 1, "9 changed paths is past the small bound");
  for (const banned of ["total_tokens", "savings", "delta_total", "overall"]) {
    assert.ok(!(banned in out), `the aggregate never synthesises a single figure (${banned})`);
  }
});

test("the comparison refuses below three units per tier and names the counts it saw", () => {
  const thin = compare([{ tier: "passive", changed_paths: 2, tokens: 100 }, { tier: "standard", changed_paths: 9, tokens: 900 }]);
  assert.equal(thin.verdict, "insufficient-corpus");
  assert.equal(thin.by_risk_tier.passive.units, 1);
  assert.equal(thin.by_risk_tier.high.units, 0);

  const full = compare([
    { tier: "passive", changed_paths: 2, tokens: 100, ceremony_skipped: 4 },
    { tier: "passive", changed_paths: 2, tokens: 200, ceremony_skipped: 4 },
    { tier: "passive", changed_paths: 2, tokens: 300, ceremony_skipped: 4 },
    { tier: "standard", changed_paths: 9, tokens: 900, ceremony_skipped: 0 },
    { tier: "standard", changed_paths: 9, tokens: 950, ceremony_skipped: 0 },
    { tier: "standard", changed_paths: 9, tokens: 990, ceremony_skipped: 0 },
  ]);
  assert.equal(full.verdict, "ok");
  assert.equal(full.by_risk_tier.passive.tokens_median, 200);
  assert.equal(full.by_risk_tier.standard.ceremony_skipped_sum, 0);
});

test("an empty ledger is a ledger: no samples aggregate to nothing and the comparison blocks", () => {
  const empty = parsedOf(parseLedger(ledger([])));
  assert.deepEqual(empty.rows, []);

  const grouped = aggregate([]);
  assert.equal(grouped.rows, 0);
  assert.equal(grouped.by_risk_tier.passive.units, 0);
  assert.equal(grouped.by_size_tier.prose.units, 0);

  assert.equal(compare([]).verdict, "insufficient-corpus", "no samples is the smallest corpus, never a clean bill");
});

test("time is never a span: the module carries no wall-clock token, and no flag accepts a model's number", () => {
  const source = fs.readFileSync(path.join(ROOT, "scripts/tier-cost.ts"), "utf8");
  assert.doesNotMatch(source, /wall_clock|wall-clock|\belapsed\b|savings/i, "S4a: no span-shaped cell, no claim of a saving in minutes");

  const usage = spawnSync(process.execPath, [CLI, "aggregate", "--model", "cheap"], { encoding: "utf8" });
  assert.equal(usage.status, 1, "an unknown flag is a usage error: no model-emitted value has a door in (S7)");
});

test("the CLI reads a ledger, aggregates it, and blocks the comparison on a thin corpus", () => {
  const root = project({
    "docs/fix/111-a/SPEC.md": unitDoc("standard", { tasks: 1, evidence: 1, review: 0 }),
    "docs/workflow/TIER_COST.md": ledger([row("111-a")]),
  });
  const ledgerPath = path.join(root, "docs/workflow/TIER_COST.md");

  const read = JSON.parse(execFileSync(process.execPath, [CLI, "read", "--ledger", ledgerPath], { encoding: "utf8" }));
  assert.equal(read.contract, "tier-cost@3", "the read names the grammar it read");
  assert.equal(read.rows.length, 1);
  assert.equal(read.rows[0].phase, "execute-phase");
  assert.equal(read.rows[0].tokens, 1000);
  assert.equal(read.rows[0].turns, 3);
  assert.equal(read.rows[0].ceremony_recorded, 3);
  assert.equal(read.rows[0].ceremony_skipped, 1);

  const agg = JSON.parse(execFileSync(process.execPath, [CLI, "aggregate", "--ledger", ledgerPath], { encoding: "utf8" }));
  assert.equal(agg.by_risk_tier.standard.units, 1);

  const cmp = spawnSync(process.execPath, [CLI, "compare", "--ledger", ledgerPath], { encoding: "utf8" });
  assert.equal(cmp.status, 2, "a ceremonial block, never exit 0 with invented data");
  assert.match(cmp.stdout, /insufficient-corpus/);

  const again = execFileSync(process.execPath, [CLI, "read", "--ledger", ledgerPath], { encoding: "utf8" });
  assert.equal(again, execFileSync(process.execPath, [CLI, "read", "--ledger", ledgerPath], { encoding: "utf8" }), "the same ledger yields the same bytes");
});

test("a reconstructed row is skipped: it names no unit and is not tier evidence (issue #624)", () => {
  // The row `agentic-workflow telemetry reconstruct` appends: the S4 record's
  // nulls in the grammar's nullable cells, 0 in its two count cells, and a
  // provenance that says it was reconstructed rather than measured live. It is
  // data about a session, never a unit's tier evidence, so the read skips it and
  // the unit rows beside it still answer.
  const root = project({ "docs/fix/111-a/SPEC.md": unitDoc("standard") });
  const text = ledger([
    row("111-a"),
    row("null", {
      phase: null, version: null, model: "qwen3.6", changed: 0, tokens: 402, turns: 2,
      input: 300, output: 30, cacheRead: 60, cacheWrite: 1, reasoning: 11, model_ms: 2000,
      tool_ms: 0, observed: "2026-11-01", source: "pi:reconstruct=sess-full",
      provider: null, pr: null, issue: null, title: null, started_at: null, ended_at: null,
      duration_ms: null, subcommands: null, skills: null, tools: null, mcps: null,
    }),
  ]);
  const read = readLedger(root, text);
  assert.equal(read.error, undefined);
  assert.equal(read.rows.length, 1, "the unattributed reconstruction is skipped, the measured unit row stays");
  assert.equal(read.rows[0].unit, "111-a");
  assert.equal(aggregate(read.rows).rows, 1);
});

test("a named unit that resolves to no carrier still refuses the whole ledger", () => {
  const root = project({ "docs/fix/111-a/SPEC.md": unitDoc("standard") });
  const read = readErrorOf(readLedger(root, ledger([row("111-a"), row("999-ghost")])));
  assert.equal(read.error, "unknown-unit", "the skip is narrow: only the literal null unit is a reconstruction");
  assert.match(read.detail!, /999-ghost/);
});

// --- Issue #631: the cache half of the measurement --------------------------
//
// The `@2` row has carried `cache_read_tokens`/`cache_write_tokens` since #504
// and the comparison projected neither. These cases are the projection's whole
// contract: what a group answers when the cells are there, what it answers when
// they are not (a verdict, never a zero that reads like a measurement), and that
// every key the command published before keeps its value.

/** The cache cells of one group, as the size tier group carries them too. */
const cacheOf = (group: { cache_read_tokens_sum: number | null; cache_write_tokens_sum: number | null; cache_hit_rate: number | null; cache_hit_rate_verdict: string }) => ({
  read: group.cache_read_tokens_sum,
  write: group.cache_write_tokens_sum,
  rate: group.cache_hit_rate,
  verdict: group.cache_hit_rate_verdict,
});

test("the comparison projects per-tier cache hit-rate and the cached-token totals (issue #631 S5)", () => {
  const rows = [
    { tier: "standard", changed_paths: 4, tokens: 1000, turns: 3, ceremony_skipped: 0, input_tokens: 100, cache_read_tokens: 300, cache_write_tokens: 100 },
    { tier: "standard", changed_paths: 4, tokens: 900, turns: 2, ceremony_skipped: 0, input_tokens: 0, cache_read_tokens: 400, cache_write_tokens: 0 },
  ];
  const out = aggregate(rows);
  // 700 read, 100 written, 100 uncached: the denominator is every input-side
  // token the provider reported, so a write is a miss that populated the cache.
  assert.deepEqual(cacheOf(out.by_risk_tier.standard), { read: 700, write: 100, rate: 0.7778, verdict: "measured" });
  assert.deepEqual(cacheOf(out.by_size_tier.small), { read: 700, write: 100, rate: 0.7778, verdict: "measured" },
    "the size tier groups carry the same projection, never a second rule");
  assert.deepEqual(cacheOf(out.by_risk_tier.high), { read: null, write: null, rate: null, verdict: "no-cache-fields" },
    "a tier with no rows measures nothing: its cells are absent, not zero");

  const comparison = compare(rows);
  assert.deepEqual(comparison.cache, { verdict: "measured", rows: 2, rows_with_cache_fields: 2 });
  assert.equal(comparison.by_risk_tier.standard.cache_hit_rate, 0.7778, "the rate reaches the comparison's own payload");
});

test("a ledger without the cache cells answers a verdict, never a silent zero (issue #631 S7)", () => {
  // A `tier-cost@1` ledger is a real adopter: its eight columns carry no cache
  // cells, so the group must say so rather than report 0 read of 0.
  const root = project({ "docs/fix/111-a/SPEC.md": unitDoc("standard") });
  const read = readOf(readLedger(root, ledger([legacyRow("111-a")], LEGACY_COLUMNS, "tier-cost@1")));
  const out = aggregate(read.rows);
  assert.deepEqual(cacheOf(out.by_risk_tier.standard), { read: null, write: null, rate: null, verdict: "no-cache-fields" });
  assert.equal(compare(read.rows).cache.verdict, "no-cache-fields", "the command names the precondition it is missing");
  assert.equal(out.by_risk_tier.standard.units, 1, "the tier still answers everything it did before (S9)");
  assert.equal(out.by_risk_tier.standard.tokens_sum, 1000);
});

test("carried cells that sum to no input-side token answer no-input-tokens, never a rate (issue #631 S7)", () => {
  const rows = [
    { tier: "passive", changed_paths: 1, tokens: 0, turns: 0, ceremony_skipped: 4, input_tokens: 0, cache_read_tokens: 0, cache_write_tokens: 0 },
  ];
  assert.deepEqual(cacheOf(aggregate(rows).by_risk_tier.passive), { read: 0, write: 0, rate: null, verdict: "no-input-tokens" },
    "the cells were read and they sum to nothing: a 0.0 rate would claim a measured miss nobody observed");
  assert.equal(compare(rows).cache.verdict, "no-input-tokens");
});

test("an empty corpus answers a declared cache verdict and no rate (issue #631 S7)", () => {
  const grouped = aggregate([]);
  assert.deepEqual(cacheOf(grouped.by_risk_tier.passive), { read: null, write: null, rate: null, verdict: "no-cache-fields" });
  assert.deepEqual(compare([]).cache, { verdict: "no-cache-fields", rows: 0, rows_with_cache_fields: 0 },
    "no samples is the smallest corpus, and it names the verdict instead of inventing a figure");
});

test("every key the comparison published before keeps its value (issue #631 S9)", () => {
  const rows = [
    { tier: "passive", changed_paths: 2, tokens: 100, turns: 1, ceremony_skipped: 4, input_tokens: 50, cache_read_tokens: 25, cache_write_tokens: 5 },
    { tier: "passive", changed_paths: 2, tokens: 300, turns: 2, ceremony_skipped: 4, input_tokens: 150, cache_read_tokens: 75, cache_write_tokens: 15 },
    { tier: "passive", changed_paths: 2, tokens: 500, turns: 4, ceremony_skipped: 4, input_tokens: 250, cache_read_tokens: 125, cache_write_tokens: 25 },
  ];
  const comparison = compare(rows);
  assert.equal(comparison.contract, TIER_COST_CONTRACT_ID, "the row grammar a consumer routes on does not move (D1)");
  assert.equal(comparison.verdict, "ok");
  assert.equal(comparison.by_risk_tier.passive.units, 3);
  assert.equal(comparison.by_risk_tier.passive.tokens_sum, 900);
  assert.equal(comparison.by_risk_tier.passive.tokens_median, 300);
  assert.equal(comparison.by_risk_tier.passive.turns_sum, 7);
  assert.equal(comparison.by_risk_tier.passive.ceremony_skipped_sum, 12);
  assert.equal(comparison.by_size_tier.prose.units, 3);
  assert.deepEqual(comparison.short_tiers, []);
});

test("the CLI prints the per-tier cache fields (issue #631 S5)", () => {
  const root = project({
    "docs/fix/111-a/SPEC.md": unitDoc("standard"),
    "docs/fix/222-b/SPEC.md": unitDoc("standard"),
    "docs/fix/333-c/SPEC.md": unitDoc("standard"),
    "docs/workflow/TIER_COST.md": ledger([
      row("111-a", { source: "pi:session=a" }),
      row("222-b", { source: "pi:session=b" }),
      row("333-c", { source: "pi:session=c" }),
    ]),
  });
  const ledgerPath = path.join(root, "docs/workflow/TIER_COST.md");
  const cmp = spawnSync(process.execPath, [CLI, "compare", "--ledger", ledgerPath], { encoding: "utf8" });
  assert.equal(cmp.status, 0, "three units on one tier is a corpus the comparison may answer");
  const payload = JSON.parse(cmp.stdout);
  assert.equal(payload.by_risk_tier.standard.cache_read_tokens_sum, 180, "three rows of 60 cached tokens");
  assert.equal(payload.by_risk_tier.standard.cache_write_tokens_sum, 60);
  // The default row carries input 600, cacheRead 60, cacheWrite 20: 1800 uncached
  // input, 180 read, 60 written — the rate divides the reads by all of it, to
  // the four decimals the block declares.
  assert.equal(payload.by_risk_tier.standard.cache_hit_rate, Math.round((180 / (1800 + 180 + 60)) * 10000) / 10000);
  assert.equal(payload.by_risk_tier.standard.cache_hit_rate_verdict, "measured");
  assert.deepEqual(payload.cache, { verdict: "measured", rows: 3, rows_with_cache_fields: 3 });
});

test("the output block is one declared grammar and it names the verdicts the module emits (issue #631 S6)", async () => {
  const { CACHE_HIT_RATE_VERDICTS } = await import("../scripts/tier-cost.ts");
  assert.deepEqual([...CACHE_HIT_RATE_VERDICTS], ["measured", "no-cache-fields", "no-input-tokens"],
    "the closed verdict set, oldest-name-first: a fourth token is a new block version, never a quiet addition");

  const document = fs.readFileSync(path.join(ROOT, "docs/workflow/TIER_COST.md"), "utf8");
  const block = /```text\ntier-cost-compare@1\n([\s\S]*?)```/.exec(document);
  assert.notEqual(block, null, "docs/workflow/TIER_COST.md declares the comparison's output block as a fixed grammar");
  assert.ok(block !== null);
  const declared = block[1].split("\n").filter((line) => line.trim() !== "").map((line) => line.split("|")[0].trim());
  for (const key of ["cache_read_tokens_sum", "cache_write_tokens_sum", "cache_hit_rate", "cache_hit_rate_verdict", "cache"]) {
    assert.ok(declared.includes(key), `the declared block names ${key}, the key the module emits`);
  }
  const verdictCell = block[1].split("\n").find((line) => line.startsWith("cache_hit_rate_verdict |"));
  assert.notEqual(verdictCell, undefined, "the block declares the verdict cell");
  assert.ok(verdictCell !== undefined);
  for (const verdict of CACHE_HIT_RATE_VERDICTS) {
    assert.ok(verdictCell.includes(`\`${verdict}\``), `the block spells the ${verdict} verdict the module emits`);
  }
  const spelled = [...new Set((verdictCell.match(/`([a-z-]+)`/g) ?? []).map((token) => token.slice(1, -1)))].sort();
  assert.deepEqual(spelled, [...CACHE_HIT_RATE_VERDICTS].sort(),
    "the block declares exactly the emitted set: an extra token there orders a verdict nothing emits");
});
