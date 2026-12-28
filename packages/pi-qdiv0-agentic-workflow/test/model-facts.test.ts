// test-obligation: protects=packages/pi-qdiv0-agentic-workflow/scripts/derive-model-facts.ts,packages/pi-qdiv0-agentic-workflow/src/model-capabilities.generated.ts obligations=contract,failure-path
// model-facts.test.ts — the derived capability record (issue #1124 S8; the
// mirror of the nan companion's #695 suite).
//
// The record the phase-batching policy reads is not hand-transcribed: it is
// `src/model-capabilities.generated.ts`, written by
// `scripts/derive-model-facts.ts` from `pi-qdiv0-unlimited`'s
// exported `QDIV0_MODEL_FACTS`. This suite owns the derivation's obligations —
// the cell contract, the mapping matrix, the materiality rule, and the equality
// between the shipped record and the artifact it claims to come from.

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  PHASE_BATCHING_CACHE_POSTURES,
  PHASE_BATCHING_TOOL_HARNESSES,
} from "@gtrabanco/agentic-workflow-schema";

import {
  RECORD_CELL_KEYS,
  cachePostureOf,
  deriveModelCapabilities,
  renderArtifact,
  toolHarnessOf,
} from "../scripts/derive-model-facts.ts";
import { MODEL_CAPABILITY_FACTS } from "../src/model-capabilities.generated.ts";

interface ProviderRow {
  contextWindow: number;
  toolCalling: string;
  cacheMode: string;
  provenance: { contextWindow: string; toolCalling: string; cacheMode: string };
}

interface DerivedCell {
  context_window: number;
  tool_harness: string;
  cache_posture: string;
  provenance: { context_window: string; tool_harness: string; cache_posture: string };
}

interface DeriveVerdict {
  status: string;
  changes: string[];
  unexported: string[];
}

interface DeriveResult {
  cells: Record<string, DerivedCell>;
  pin: string | null;
  verdict: DeriveVerdict;
}

const providerRow = (over: Partial<ProviderRow> = {}): ProviderRow => ({
  contextWindow: 1_048_576,
  toolCalling: "openai-tools",
  cacheMode: "unmeasured",
  provenance: { contextWindow: "override", toolCalling: "measured-1209", cacheMode: "none" },
  ...over,
});

const FLEET = Object.freeze(["alpha", "beta"]);
const FACTS = Object.freeze({
  alpha: providerRow(),
  beta: providerRow({ toolCalling: "xml", cacheMode: "automatic", provenance: { contextWindow: "override", toolCalling: "measured-1217", cacheMode: "none" } }),
  gamma: providerRow(), // exported by the provider, not routed by the preset
});
const RATES = Object.freeze({
  alpha: { input: 10.5, cached: 0.21 },
  beta: { input: 7.5, cached: 0.8 },
});

const derive = (over: Record<string, unknown> = {}): DeriveResult =>
  deriveModelCapabilities({ facts: FACTS, routedModels: FLEET, creditRates: RATES, pin: "1.11.4", ...over } as never) as DeriveResult;

const cellsOf = (result: DeriveResult): Record<string, Omit<DerivedCell, "provenance">> =>
  Object.fromEntries(Object.entries(result.cells).map(([slug, cell]) => [slug, { ...cell, provenance: undefined }]));

// ── The cell contract ────────────────────────────────────────────────────

test("derive: the artifact carries the three cells the policy reads and nothing else", () => {
  const { cells } = derive();
  assert.deepEqual(Object.keys(cells).sort(), [...FLEET].sort(), "one row per routed model, no extra");
  for (const [slug, cell] of Object.entries(cells)) {
    assert.deepEqual(
      Object.keys(cell).sort(),
      ["cache_posture", "context_window", "provenance", "tool_harness"],
      `${slug}: the row is the three cells plus their provenance`,
    );
  }
  assert.deepEqual([...RECORD_CELL_KEYS], ["context_window", "tool_harness", "cache_posture"], "the cell set is the published contract");
});

test("derive: a provider fact this policy never reads changes nothing", () => {
  const lean = derive();
  const verbose = derive({
    facts: {
      alpha: providerRow({ billingClass: "credit-standard", maxTokensSemantics: "bounds-total", structuredOutput: true } as Partial<ProviderRow>),
      beta: FACTS.beta,
      gamma: FACTS.gamma,
    },
  });
  assert.deepEqual(cellsOf(verbose), cellsOf(lean), "an unread fact cannot move the record");
  assert.equal(verbose.verdict.status, lean.verdict.status);
});

// ── The mapping matrix ───────────────────────────────────────────────────

test("map: the provider's tool protocol maps onto the published harness ladder's three tokens", () => {
  assert.equal(toolHarnessOf("openai-tools"), "native");
  assert.equal(toolHarnessOf("xml"), "xml");
  assert.equal(toolHarnessOf("unmeasured"), "unmeasured");
  for (const value of ["openai-tools", "xml", "unmeasured"]) {
    assert.ok(PHASE_BATCHING_TOOL_HARNESSES.includes(toolHarnessOf(value)), `${value} maps onto a published token`);
  }
});

test("map: a tool protocol outside the provider's own union is refused by name, never guessed", () => {
  assert.throws(() => toolHarnessOf("responses-only"), /unsupported toolCalling "responses-only"/);
});

test("map: the cache posture matrix — automatic with a cheaper cached rate is discounted, everything else states its own class", () => {
  assert.equal(cachePostureOf("automatic", { input: 10.5, cached: 0.21 }), "discounted");
  assert.equal(cachePostureOf("automatic", { input: 10.5, cached: 10.5 }), "flat");
  assert.equal(cachePostureOf("automatic"), "unmeasured");
  assert.equal(cachePostureOf("opt-in", { input: 10, cached: 1 }), "flat", "an opt-in cache never engages on this route");
  assert.equal(cachePostureOf("unsupported"), "flat");
  assert.equal(cachePostureOf("unmeasured"), "unmeasured");
  for (const value of ["discounted", "flat", "unmeasured"]) {
    assert.ok(PHASE_BATCHING_CACHE_POSTURES.includes(value as never), `${value} is a published posture`);
  }
  assert.throws(() => cachePostureOf("never"), /unsupported cacheMode "never"/);
});

// ── The materiality rule ─────────────────────────────────────────────────

test("materiality: first cut is material, the same cells with the same pin are identical, a new pin is immaterial", () => {
  const first = derive({ recorded: undefined, recordedPin: null });
  assert.equal(first.verdict.status, "material", "the first cut always writes");
  assert.equal(first.pin, "1.11.4");
  assert.deepEqual(first.verdict.changes.length > 0, true);

  const recorded = first.cells;
  const same = derive({ recorded, recordedPin: "1.11.4" });
  assert.equal(same.verdict.status, "identical");
  assert.equal(same.pin, "1.11.4");

  const newer = derive({ recorded, recordedPin: "1.11.4", pin: "1.12.0" });
  assert.equal(newer.verdict.status, "immaterial", "a newer provider release with identical cells rewrites nothing");
  assert.equal(newer.pin, "1.11.4", "and keeps the pin that first asserted these facts");
});

test("materiality: a moved cell is material and names the move", () => {
  const first = derive();
  const moved = derive({
    facts: { alpha: providerRow({ contextWindow: 262_144 }), beta: FACTS.beta, gamma: FACTS.gamma },
    recorded: first.cells,
    recordedPin: "1.11.4",
  });
  assert.equal(moved.verdict.status, "material");
  assert.ok(moved.verdict.changes.some((c) => c.startsWith("alpha.context_window:")), `the change names the cell: ${moved.verdict.changes.join(" | ")}`);
});

test("materiality: a routed model the provider does not export is a hole, never a silent pass", () => {
  const hole = derive({ facts: { alpha: FACTS.alpha, gamma: FACTS.gamma } });
  assert.equal(hole.verdict.status, "unexported");
  assert.deepEqual(hole.verdict.unexported, ["beta"]);
  assert.deepEqual(hole.cells, {});
});

// ── The rendered artifact ────────────────────────────────────────────────

test("render: the artifact carries the provenance header, the pin and one row per routed model", () => {
  const { cells, pin } = derive();
  const rendered = renderArtifact(cells, pin);
  for (const marker of ["GENERATED FILE", "pi-qdiv0-unlimited@1.11.4", "catalog/qdiv0-catalog-2026-12.jsonc", "MODEL_CAPABILITY_FACTS"]) {
    assert.ok(rendered.includes(marker), `the rendered artifact is missing "${marker}"`);
  }
  for (const slug of FLEET) assert.ok(rendered.includes(JSON.stringify(slug)), `the artifact records ${slug}`);
  assert.ok(!rendered.includes(JSON.stringify("gamma")), "an unrouted provider row is not recorded");
});

// ── The shipped record ───────────────────────────────────────────────────

test("shipped record: one row per routed model, and every cell is a published vocabulary member", () => {
  assert.ok(Object.keys(MODEL_CAPABILITY_FACTS).length >= 8, "the shipped record carries the routed fleet");
  for (const [slug, facts] of Object.entries(MODEL_CAPABILITY_FACTS)) {
    assert.ok(facts.context_window > 0, `${slug}: a window is stated`);
    assert.ok(PHASE_BATCHING_TOOL_HARNESSES.includes(facts.tool_harness), `${slug}: a published harness`);
    assert.ok(PHASE_BATCHING_CACHE_POSTURES.includes(facts.cache_posture), `${slug}: a published posture`);
    for (const key of RECORD_CELL_KEYS) {
      assert.equal(typeof facts.provenance[key as keyof typeof facts.provenance], "string", `${slug}: ${key} carries its source id`);
    }
  }
});
