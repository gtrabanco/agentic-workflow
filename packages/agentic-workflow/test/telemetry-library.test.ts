// test-obligation: protects=packages/agentic-workflow/package.json obligations=contract,distribution-contract
/**
 * telemetry-library.test.ts — the package's reading surface for consumers
 * (issue #855 S5, AC6).
 *
 * The ask is a bare import: `readTelemetry()`, `filterSamples()` and
 * `aggregateBy()` from `@gtrabanco/agentic-workflow`. Two rules:
 *
 *  - **The published entry is reachable and it is the only door.** The bare
 *    specifier resolves through the package's `exports` map, and every deep
 *    `@gtrabanco/agentic-workflow/src/<module>.mjs` specifier the packages and
 *    the docs already use keeps resolving — a map that closed those off would
 *    break 20+ imports nobody asked to change.
 *  - **The functions are the CLI's own.** The library answer and the command's
 *    answer are one implementation: a library that filtered differently from
 *    the CLI would be a second contract wearing the same name.
 *
 * Red-first: the bare import fails while the package publishes no `exports`.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import { tempRoot } from "../../../scripts/temp-root.mjs";

/** One published sample, every field named. */
function sample(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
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
    source: "pi:session=a",
    provider: "nan",
    pr: 856,
    issue: 855,
    title: "telemetry analytics",
    started_at: "2026-12-07T09:00:00Z",
    ended_at: "2026-12-07T10:00:00Z",
    duration_ms: 3_600_000,
    subcommands: "execute-phase",
    skills: "execute-phase",
    tools: "bash,edit",
    mcps: "serena",
    ...overrides,
  };
}

/** A throwaway project holding one JSONL store. */
function project(samples: readonly Record<string, unknown>[]): { root: string; jsonl: string } {
  const root = tempRoot("telemetry-library-");
  fs.mkdirSync(path.join(root, ".pi/.telemetry"), { recursive: true });
  const jsonl = path.join(root, ".pi/.telemetry/sessions.jsonl");
  fs.writeFileSync(jsonl, samples.map((entry) => `${JSON.stringify(entry)}\n`).join(""));
  return { root, jsonl };
}

test("the three functions import from the package root", async () => {
  const library: Record<string, unknown> = await import("@gtrabanco/agentic-workflow");
  for (const name of ["readTelemetry", "filterSamples", "aggregateBy"]) {
    assert.equal(typeof library[name], "function", `${name} is exported from the package root`);
  }
});

test("the mapped telemetry specifiers the packages and the docs use keep resolving", async () => {
  for (const specifier of [
    "@gtrabanco/agentic-workflow/telemetry/ledger",
    "@gtrabanco/agentic-workflow/telemetry/reconstruct",
    "@gtrabanco/agentic-workflow/telemetry/query",
    "@gtrabanco/agentic-workflow/telemetry/index",
    "@gtrabanco/agentic-workflow/journal/fragment",
    "@gtrabanco/agentic-workflow/machine-ledger",
  ]) {
    const module = await import(specifier);
    assert.equal(typeof module, "object", `${specifier} resolves`);
  }
  const manifest = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.ok(manifest.exports["."], "the root entry is declared, not inferred");
  assert.equal(manifest.exports["./src/*"], undefined, "the map is closed — no wildcard re-entry; each surface is enumerated");
});

test("readTelemetry answers the stores, filterSamples narrows them, aggregateBy groups them", async () => {
  const { readTelemetry, filterSamples, aggregateBy } = await import("@gtrabanco/agentic-workflow");
  const { root, jsonl } = project([
    sample({ source: "pi:session=1", pr: 856, tokens: 1000 }),
    sample({ source: "pi:session=2", pr: 857, unit: "857-other", tokens: 500, model: "qwen3.6" }),
    sample({ source: "pi:session=3", pr: null, tokens: null, title: null }),
  ]);

  const read = readTelemetry({ root });
  assert.equal(read.source.kind, "jsonl");
  assert.equal(read.source.path, jsonl);
  assert.equal(read.samples.length, 3);

  const filtered = filterSamples(read.samples, { pr: 856 });
  assert.deepEqual(filtered.map((entry) => entry.source), ["pi:session=1"]);

  const both = filterSamples(read.samples, { pr: 856, model: "qwen3.6" });
  assert.equal(both.length, 0, "the filters intersect, they never union");

  const groups = aggregateBy(read.samples, "unit");
  const unit = groups.find((group) => group.key === "855-telemetry-analytics");
  assert.ok(unit, "the sample's unit is a group");
  assert.equal(unit.samples, 2);
  assert.equal(unit.tokens_sum, 1000, "an unmeasured member adds nothing");
  assert.equal(unit.unmeasured, 1);
  assert.equal(unit.elapsed_ms, 3_600_000);
});

test("a source the caller names is read from the grammar it declares", async () => {
  const { readTelemetry } = await import("@gtrabanco/agentic-workflow");
  const root = tempRoot("telemetry-library-ledger-");
  fs.mkdirSync(path.join(root, "docs/workflow"), { recursive: true });
  const columns = sample();
  const fields = Object.keys(columns);
  const ledger = path.join(root, "docs/workflow/TIER_COST.md");
  fs.writeFileSync(ledger, [
    "# Measured acceptance",
    "",
    "```text",
    "tier-cost@3",
    "column | shape | what it holds",
    ...fields.map((field) => `${field} | \`x\` | what it holds`),
    "```",
    "",
    `| ${fields.join(" | ")} |`,
    `|${fields.map(() => "---").join("|")}|`,
    `| ${fields.map((field) => String(columns[field] ?? "null")).join(" | ")} |`,
    "",
  ].join("\n"));

  const read = readTelemetry({ ledger });
  assert.equal(read.source.kind, "ledger");
  assert.equal(read.source.contract, "tier-cost@3");
  assert.equal(read.samples.length, 1);
  assert.equal(read.samples[0].pr, 856, "the row keeps the numbers its grammar types");
  assert.equal(read.samples[0].title, "telemetry analytics");
});

test("an unknown aggregation key is a refusal, not an empty answer", async () => {
  const { aggregateBy } = await import("@gtrabanco/agentic-workflow");
  assert.throws(() => aggregateBy([sample()], "cost"), /--by accepts pr, unit, model, phase/);
});
