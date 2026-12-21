/**
 * telemetry.test.mjs — the session sample's published vocabulary (issue #504,
 * unit docs/features/494-telemetry-by-turn/).
 *
 * The corpus was observed RED before `src/telemetry.ts` existed (the owner's
 * application workflow: one test per requested rule, red first). What it pins:
 *
 *  - **One home for the phase vocabulary.** `PHASE_LABELS` is an exact set: a
 *    label that names no command is a dead label and a command with no label is
 *    an unmeasurable phase, so the set is closed in both directions (S2, S8).
 *  - **The sample's field list is declared once.** The ledger's `tier-cost@2`
 *    columns, the JSONL line and the JSON Schema are all projections of
 *    `TELEMETRY_SAMPLE_FIELDS`; a field added to one surface and not the others
 *    is exactly the drift those projections exist to make impossible (S1, S4).
 *  - **The schema is derived, not written.** `telemetrySampleJsonSchema()`
 *    builds its properties from the field list, so the committed
 *    `docs/telemetry/schema.json` can only be a projection of it (S6).
 *  - **Data, never prose.** No property carries a description: the sample is a
 *    machine surface and its explanations live in separate documentation (S9).
 */

import { test } from "node:test";
import assert from "node:assert/strict";

import {
  PHASE_LABELS,
  TELEMETRY_DISABLEABLE_FIELDS,
  TELEMETRY_NULLABLE_FIELDS,
  TELEMETRY_PHASE_SOURCE_DISCRIMINATOR,
  TELEMETRY_SAMPLE_FIELDS,
  TELEMETRY_TOKEN_FIELDS,
  telemetryPhaseFromSource,
  telemetrySampleJsonSchema,
} from "../dist/index.js";

/** The command surface the labels must equal, read from the repository tree. */
const COMMANDS = [
  // The seventeen user-invocable skills at the cut (skills/<name>/SKILL.md).
  "agentic-workflow-doctor",
  "audit-docs",
  "audit-pr",
  "aw-doctor",
  "batch-scheduler",
  "discover-repository-state",
  "execute-phase",
  "fold-findings",
  "init-workspace",
  "issue-fold",
  "log-session",
  "product-audit",
  "resolve-repository-state",
  "review-change",
  "triage-issue",
  "unit-lane",
  "workflow-status",
  // The six native command names the package registers in code
  // (routing/types.ts: ADVANCE_COMMAND, AW_INDEX_COMMAND, SETTINGS_COMMAND,
  // SETTINGS_COMMAND_ALIAS, and issue #669's FLOW_COMMAND / DRAFT_COMMAND).
  "advance",
  "flow",
  "draft",
  "aw-index",
  "agentic-workflow-settings",
  "aw-settings",
];

/**
 * The sample's twenty-seven fields: the `tier-cost@2` sixteen in their order,
 * then the analytics tail #855 appends (`tier-cost@3`). The order is the
 * ledger's column order, so a widening is always an append.
 */
const FIELDS = [
  "unit",
  "phase",
  "version",
  "model",
  "changed_paths",
  "tokens",
  "turns",
  "input_tokens",
  "output_tokens",
  "cache_read_tokens",
  "cache_write_tokens",
  "reasoning_tokens",
  "model_ms",
  "tool_ms",
  "observed",
  "source",
  "provider",
  "pr",
  "issue",
  "title",
  "started_at",
  "ended_at",
  "duration_ms",
  "subcommands",
  "skills",
  "tools",
  "mcps",
];

/** The `tier-cost@2` sixteen, in their published order — the widening's prefix. */
const V2_FIELDS = FIELDS.slice(0, 16);

/** A canonical sample: every field, the shape the accumulator emits. */
const SAMPLE = {
  unit: "494-telemetry-by-turn",
  phase: "execute-phase",
  version: "4.10.0",
  model: "anthropic/claude-sonnet-4-5",
  changed_paths: 7,
  tokens: 1_500,
  turns: 4,
  input_tokens: 800,
  output_tokens: 300,
  cache_read_tokens: 250,
  cache_write_tokens: 100,
  reasoning_tokens: 50,
  model_ms: 9_400,
  tool_ms: 600,
  observed: "2026-11-17",
  source: "pi:session=abc",
  provider: "anthropic",
  pr: 856,
  issue: 855,
  title: "Enhanced telemetry analytics",
  started_at: "2026-11-17T10:00:00Z",
  ended_at: "2026-11-17T10:42:00Z",
  duration_ms: 2_520_000,
  subcommands: "execute-phase,unit-lane",
  skills: "execute-phase",
  tools: "bash,edit,read",
  mcps: "serena",
};

test("the phase vocabulary is the repository's real command surface, closed in both directions", () => {
  assert.deepEqual(
    [...PHASE_LABELS].sort(),
    [...COMMANDS].sort(),
    "a label with no command is dead and a command with no label is unmeasurable (S2, S8)",
  );
  assert.equal(new Set(PHASE_LABELS).size, PHASE_LABELS.length, "the vocabulary has no duplicate label");
  assert.ok(Object.isFrozen(PHASE_LABELS), "a published vocabulary is frozen: a caller cannot widen the machine");
});

test("the sample's field list is the ledger's column order, declared exactly once", () => {
  assert.deepEqual([...TELEMETRY_SAMPLE_FIELDS], FIELDS);
  assert.equal(new Set(TELEMETRY_SAMPLE_FIELDS).size, FIELDS.length, "no field is declared twice");
  assert.ok(Object.isFrozen(TELEMETRY_SAMPLE_FIELDS));
  for (const field of [
    "unit", "changed_paths", "tokens", "turns", "model_ms", "tool_ms", "observed", "source",
  ] as string[]) {
    assert.ok((TELEMETRY_SAMPLE_FIELDS as readonly string[]).includes(field), `the tier-cost@1 column ${field} survives the widening (S4)`);
  }
});

test("the token breakdown is the five provider fields, and each one is a sample field", () => {
  assert.deepEqual(
    [...TELEMETRY_TOKEN_FIELDS],
    ["input_tokens", "output_tokens", "cache_read_tokens", "cache_write_tokens", "reasoning_tokens"],
  );
  for (const field of TELEMETRY_TOKEN_FIELDS) {
    assert.ok(TELEMETRY_SAMPLE_FIELDS.includes(field), `${field} is part of the sample it breaks down (S1)`);
  }
});

test("the JSON Schema is a projection of the field list, never a second declaration", () => {
  const schema = telemetrySampleJsonSchema();
  assert.deepEqual(Object.keys(schema.properties), [...TELEMETRY_SAMPLE_FIELDS]);
  assert.deepEqual([...schema.required], [...TELEMETRY_SAMPLE_FIELDS], "every field is required: the shape is closed");
  assert.equal(schema.additionalProperties, false, "an unknown field is refused, not stored");
  assert.equal(schema.type, "object");
});

test("the schema types each field: counts are non-negative integers, identity is a string", () => {
  const { properties } = telemetrySampleJsonSchema();
  for (const field of ["changed_paths", "tokens", "turns", "model_ms", "tool_ms", ...TELEMETRY_TOKEN_FIELDS]) {
    assert.deepEqual(properties[field].type, ["integer", "null"], `${field} is a count, and a disabled count is absent`);
    assert.equal(properties[field].minimum, 0, `${field} is never negative`);
  }
  for (const field of ["unit", "observed", "source"]) {
    assert.equal(properties[field].type, "string", `${field} is a string`);
  }
  assert.deepEqual(
    properties.model.type,
    ["string", "null"],
    "model is nullable: a turn the provider did not name gets no invented model",
  );
  assert.deepEqual(properties.observed.pattern, "^\\d{4}-\\d{2}-\\d{2}$", "observed is a day, not a timestamp");
  assert.deepEqual(
    properties.phase.type,
    ["string", "null"],
    "phase is nullable in the interface S1 declares, and the schema says so",
  );
  assert.deepEqual(properties.version.type, ["string", "null"], "version is nullable for the same reason");
});

test("the schema carries no prose: a machine surface explains itself elsewhere", () => {
  const schema = telemetrySampleJsonSchema();
  const walk = (node: unknown, path: string): void => {
    if (node === null || typeof node !== "object") return;
    for (const [key, value] of Object.entries(node)) {
      assert.notEqual(key, "description", `${path} carries a description (S9: no prose in the telemetry output)`);
      assert.notEqual(key, "$comment", `${path} carries a comment`);
      walk(value, `${path}.${key}`);
    }
  };
  walk(schema, "schema");
});

test("the canonical sample validates, and each way of breaking it is refused", async () => {
  const Ajv = (await import("ajv")).default;
  const validate = new (Ajv as unknown as new (opts: { strict: boolean; allErrors: boolean }) => { compile: (schema: unknown) => ((data: unknown) => boolean) & { errors?: unknown } })({ strict: true, allErrors: true }).compile(telemetrySampleJsonSchema());
  assert.equal(validate(SAMPLE), true, `the canonical sample must validate: ${JSON.stringify(validate.errors)}`);

  const broken = [
    ["a missing field", { ...SAMPLE, tokens: undefined }],
    ["an unknown field", { ...SAMPLE, cost_usd: 1 }],
    ["a negative count", { ...SAMPLE, tokens: -1 }],
    ["a frational count", { ...SAMPLE, turns: 1.5 }],
    ["a timestamp where a day belongs", { ...SAMPLE, observed: "2026-11-17T10:00:00Z" }],
    ["a null unit", { ...SAMPLE, unit: null }],
    ["a local time where a UTC instant belongs", { ...SAMPLE, started_at: "2026-11-17 10:00" }],
    ["a day where an instant belongs", { ...SAMPLE, ended_at: "2026-11-17" }],
    ["a negative PR", { ...SAMPLE, pr: -1 }],
    ["a fractional issue", { ...SAMPLE, issue: 85.5 }],
  ];
  for (const [why, value] of broken) {
    assert.equal(validate(value), false, `${why} must be refused`);
  }
  assert.equal(validate({ ...SAMPLE, phase: null }), true, "a nullable field accepts null");
  assert.equal(validate({ ...SAMPLE, version: null }), true, "a nullable field accepts null");
  assert.equal(validate({ ...SAMPLE, pr: null, issue: null, duration_ms: null }), true,
    "an unobserved identity or window is null, never a guessed zero");
  assert.equal(validate({ ...SAMPLE, subcommands: null, skills: null, tools: null, mcps: null }), true,
    "a corpus nothing observed is null, never an empty string that reads as measured-empty");
});

test("the schema is JSON-serialisable as it stands: the committed projection is this object", () => {
  const schema = telemetrySampleJsonSchema();
  assert.equal(typeof schema.$schema, "string", "the document declares its dialect");
  assert.deepEqual(JSON.parse(JSON.stringify(schema)), schema, "nothing in the schema is a function or a class");
});

test("the widening is an append: the tier-cost@2 sixteen keep their positions and the analytics tail follows source", () => {
  assert.deepEqual([...TELEMETRY_SAMPLE_FIELDS].slice(0, 16), V2_FIELDS,
    "a widened sample is written into a @1/@2 ledger by column name, so re-ordering the prefix would silently re-label a row");
  assert.deepEqual([...TELEMETRY_SAMPLE_FIELDS].slice(16), [
    "provider", "pr", "issue", "title", "started_at", "ended_at", "duration_ms",
    "subcommands", "skills", "tools", "mcps",
  ]);
});

test("the nullable set is declared once and says which fields may be absent", () => {
  assert.deepEqual(
    [...TELEMETRY_NULLABLE_FIELDS],
    TELEMETRY_SAMPLE_FIELDS.filter((field) => !["unit", "observed", "source"].includes(field)),
    "any stat an operator may disable has to be expressible as absent — a count included; the spine never is",
  );
  assert.deepEqual([...TELEMETRY_NULLABLE_FIELDS], [...TELEMETRY_DISABLEABLE_FIELDS],
    "the two sets are one rule read twice: disabled and unobserved are the same absence");
  assert.ok(Object.isFrozen(TELEMETRY_NULLABLE_FIELDS), "a published vocabulary is frozen");
  for (const field of TELEMETRY_NULLABLE_FIELDS) {
    assert.ok(TELEMETRY_SAMPLE_FIELDS.includes(field), `${field} is a sample field, not a phantom`);
  }
  assert.ok(!TELEMETRY_NULLABLE_FIELDS.includes("unit"), "the unit is the sample's spine: a null unit is an unattributable row");
  assert.ok(!TELEMETRY_NULLABLE_FIELDS.includes("source"), "source is the row's identity: null would collapse two sessions into one");
  assert.ok(!TELEMETRY_NULLABLE_FIELDS.includes("observed"), "observed is a day: a null day is not one");
});

test("the disable-able stat set excludes the sample's spine and nothing else", () => {
  const spine = ["unit", "observed", "source"];
  assert.deepEqual(
    [...TELEMETRY_DISABLEABLE_FIELDS],
    TELEMETRY_SAMPLE_FIELDS.filter((field) => !spine.includes(field)),
    "every collected param can be disabled; the three identity keys cannot, because a disabled identity is not a sample",
  );
  assert.ok(Object.isFrozen(TELEMETRY_DISABLEABLE_FIELDS));
});

test("the schema types the analytics tail: identifiers are nullable counts, the window is an instant, the corpora are token lists", () => {
  const { properties } = telemetrySampleJsonSchema();
  for (const field of ["pr", "issue", "duration_ms"]) {
    assert.deepEqual(properties[field].type, ["integer", "null"], `${field} is a nullable count`);
    assert.equal(properties[field].minimum, 0, `${field} is never negative`);
  }
  for (const field of ["started_at", "ended_at"]) {
    assert.deepEqual(properties[field].type, ["string", "null"], `${field} is a nullable instant`);
    assert.equal(properties[field].pattern, "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(\\.\\d+)?Z$",
      `${field} is a UTC instant, never a day and never a local time`);
  }
  for (const field of ["provider", "title", "subcommands", "skills", "tools", "mcps"]) {
    assert.deepEqual(properties[field].type, ["string", "null"], `${field} is nullable prose-free text`);
  }
});

test("the vocabulary is content-free: no field can carry a prompt, an output, a diff or a file body", () => {
  const forbidden = /prompt|response|output_text|message|body|diff|content|patch|transcript|text/i;
  for (const field of TELEMETRY_SAMPLE_FIELDS) {
    assert.doesNotMatch(field, forbidden, `${field} names content, which the sample may never carry (S10)`);
  }
});

test("the schema id moves with the vocabulary: a widened sample is a new published document", () => {
  assert.equal(telemetrySampleJsonSchema().$id, "telemetry-sample@3");
});

// ── #946: the per-phase sample (telemetry-sample@3) ────────────────────────
//
// Slice 1 changes the row's identity, not the row's fields: a settled run that
// ends in a second phase emits its own row, and the discriminator rides the
// `source` string as `#<phase>`. These cases pin the widening's public half.

test("telemetry-sample@3 keeps every earlier grammar a prefix and adds no field", () => {
  assert.deepEqual([...TELEMETRY_SAMPLE_FIELDS], FIELDS, "@3 widens the row contract, never the field list: the 27 fields are unchanged");
  assert.deepEqual([...TELEMETRY_SAMPLE_FIELDS].slice(0, 16), V2_FIELDS, "a @1/@2 ledger keeps reading its own prefix");
});

test("the phase discriminator is pinned once: the `#` suffix on the source spelling", () => {
  assert.equal(TELEMETRY_PHASE_SOURCE_DISCRIMINATOR, "#", "the schema vocabulary pins the separator so a writer and a reader agree without a second spelling");
  assert.equal(telemetryPhaseFromSource("pi:session=abc#execute-phase"), "execute-phase", "a per-phase row's phase IS its source suffix");
  assert.equal(telemetryPhaseFromSource("pi:session=abc"), null, "a row written before @3 has no phase in its source: absent, never guessed");
  assert.equal(telemetryPhaseFromSource("pi:reconstruct=abc"), null, "a reconstruction's source names no phase");
  assert.equal(telemetryPhaseFromSource(null), null, "an absent source names no phase");
});

test("the spine keeps rejecting a null and the disable-able set stays the nullable set", () => {
  const spine = [...TELEMETRY_NULLABLE_FIELDS].length;
  assert.equal(spine, TELEMETRY_SAMPLE_FIELDS.length - 3, "the three spine fields are the only non-nullable ones");
  for (const field of ["unit", "observed", "source"]) {
    assert.equal((TELEMETRY_NULLABLE_FIELDS as readonly string[]).includes(field), false, `${field} is the spine: a sample without it is unreadable`);
    assert.equal((TELEMETRY_DISABLEABLE_FIELDS as readonly string[]).includes(field), false, `${field} cannot be switched off by disabledStats`);
    assert.equal(telemetrySampleJsonSchema().properties[field].type, "string", `${field} is a required string in the schema`);
  }
  assert.deepEqual([...TELEMETRY_NULLABLE_FIELDS], [...TELEMETRY_DISABLEABLE_FIELDS], "disabled and unobserved stay one absence, never the spine");
});
