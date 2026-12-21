/**
 * telemetry.ts — the session sample's published vocabulary (issue #504, unit
 * `docs/features/494-telemetry-by-turn/`; widened by #855, unit
 * `docs/features/855-telemetry-analytics/`; row identity widened in place by
 * #946, unit `docs/features/976-telemetry-corpus-fold/`).
 *
 * The accumulator in `@gtrabanco/pi-agentic-workflow` measures a session; this
 * module is the one home for *what a sample is*, so the projections that read
 * it — the `tier-cost@N` ledger columns, the per-session JSONL line and the
 * committed JSON Schema — cannot drift from each other. A field added to one of
 * them and not the others is the defect that made this module exist.
 *
 * Four rules:
 *
 *  - **The phase vocabulary is closed in both directions.** A label that names
 *    no command is dead and a command with no label is unmeasurable; the
 *    coverage test (`packages/pi-agentic-workflow/test/telemetry-coverage.test.mjs`) crosses this list
 *    against the repository's real command surface, and the invariant is
 *    "new command → register telemetry; delete command → remove telemetry;
 *    rename command → update telemetry".
 *  - **The field list is the ledger's column order.** `TELEMETRY_SAMPLE_FIELDS`
 *    is what the current `tier-cost@N` grammar declares and what a sample object
 *    carries, in the same order, so a reader that trusts one and a writer that
 *    trusts the other agree by construction. A widening appends; every earlier
 *    grammar stays a prefix, which is what lets a widened sample be written into
 *    an older ledger. `telemetry-sample@3` (#946) widens the *row* contract in
 *    place without adding a field: a settled run that ends in a new phase emits
 *    its own row, whose `source` carries the phase discriminator `#<phase>`.
 *  - **The spine is never absent.** `unit`, `observed` and `source` are
 *    neither nullable nor disableable; `source` additionally carries the
 *    phase discriminator the per-phase row's identity is spelled with, so
 *    `telemetryPhaseFromSource` reads a row's phase back from its source.
 *  - **Absence is `null`, and `0` is a measured zero.** `TELEMETRY_NULLABLE_FIELDS`
 *    declares every field that may say "nobody measured this" — an operator's
 *    opt-out and a session that could not observe it are the same absence, and
 *    no reader may read it as a zero.
 *  - **Data, never prose.** The schema carries types and required fields. No
 *    `description`, no `$comment`: an explanation belongs in the ledger's
 *    documentation, never in the telemetry output.
 */

/**
 * Every command that can name a telemetry phase, in workflow order.
 *
 * Seventeen user-invocable skills (`skills/<name>/SKILL.md` with
 * `user-invocable: true`) plus the six native command names the Pi package
 * registers in code. A label is a command's own name, because a sample names
 * what the operator dispatched.
 */
export const PHASE_LABELS = Object.freeze([
  // Setup.
  "init-workspace",
  // Design, plan and route.
  "unit-lane",
  "triage-issue",
  "issue-fold",
  "batch-scheduler",
  "discover-repository-state",
  "resolve-repository-state",
  // Execute.
  "execute-phase",
  "fold-findings",
  // Review and audit.
  "review-change",
  "audit-pr",
  "audit-docs",
  "product-audit",
  "agentic-workflow-doctor",
  "aw-doctor",
  // Document.
  "log-session",
  // Session and autopilot.
  "advance",
  "workflow-status",
  // Native commands registered by the package in code.
  "flow",
  "draft",
  "aw-index",
  "agentic-workflow-settings",
  "aw-settings",
] as const);

/** The five provider usage fields the sample breaks `tokens` down into. */
export const TELEMETRY_TOKEN_FIELDS = Object.freeze([
  "input_tokens",
  "output_tokens",
  "cache_read_tokens",
  "cache_write_tokens",
  "reasoning_tokens",
] as const);

/**
 * The sample's twenty-seven fields, in the order the current `tier-cost@N`
 * ledger declares them: the identity of the work, then the provider's counts,
 * then the runtime's, then the provenance, then the analytics tail #855 adds.
 * Every earlier generation is a prefix of this list — the widening is additive
 * at the row level, which is what lets a `@1` or `@2` ledger keep being written
 * from a sample that carries more than its table declares.
 *
 * `provider`, `pr`, `issue` and `title` name the work's wider identity;
 * `started_at`/`ended_at`/`duration_ms` are the session's own window (never a
 * per-turn reading); `subcommands`, `skills`, `tools` and `mcps` are the usage
 * corpus, comma-joined and sorted so a row is stable. Every one of them is a
 * comma-joined token list of names the runtime already knows — never a prompt,
 * an output, a diff or a file body (S10).
 */
export const TELEMETRY_SAMPLE_FIELDS = Object.freeze([
  "unit",
  "phase",
  "version",
  "model",
  "changed_paths",
  "tokens",
  "turns",
  ...TELEMETRY_TOKEN_FIELDS,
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
] as const);

/**
 * The three fields every sample carries by construction: the row's identity.
 * They are neither nullable nor disableable — a null unit is an unattributable
 * row, a null `source` collapses two sessions into one, and a null `observed`
 * is not a day.
 */
export const TELEMETRY_SPINE_FIELDS = Object.freeze(["unit", "observed", "source"] as const);

/**
 * The phase discriminator a per-phase row's `source` carries (#946, D1): the
 * live sink spells it `pi:session=<id>#<phase>` so the ledger's session-only
 * dedup guard still sees two distinct identities for two phases of one
 * session, and the row's `phase` column equals the suffix.
 */
export const TELEMETRY_PHASE_SOURCE_DISCRIMINATOR = "#";

/**
 * The phase a per-phase row's `source` names, or `null` for a source that
 * carries no discriminator (a row written before `telemetry-sample@3`, a
 * reconstruction, or no source at all). The last suffix wins, so a phase name
 * that itself contains the separator is still the whole suffix.
 */
export function telemetryPhaseFromSource(source: string | null | undefined): string | null {
  if (typeof source !== "string") return null;
  const at = source.lastIndexOf(TELEMETRY_PHASE_SOURCE_DISCRIMINATOR);
  if (at === -1) return null;
  const phase = source.slice(at + TELEMETRY_PHASE_SOURCE_DISCRIMINATOR.length);
  return phase === "" ? null : phase;
}

/**
 * The collected params an operator may disable (`telemetry.disabledStats`), in
 * the published order: every sample field except the three identity keys. The
 * spine is not a stat — disabling `unit`, `observed` or `source` would not
 * produce an anonymous sample, it would produce a row nobody can read.
 */
export const TELEMETRY_DISABLEABLE_FIELDS = Object.freeze(
  TELEMETRY_SAMPLE_FIELDS.filter(
    (field) => !(TELEMETRY_SPINE_FIELDS as readonly string[]).includes(field),
  ),
);

/**
 * The fields a sample may leave unnamed, in the published order.
 *
 * `null` is the sample's one way of saying "nobody measured this": an operator
 * disabling the stat (#855 S14) and a session that honestly could not observe
 * it are the same absence, and `0` always means a measured zero. That is why
 * this set *is* the disableable set: any stat an operator may switch off has to
 * be expressible as absent, a count included.
 */
export const TELEMETRY_NULLABLE_FIELDS = Object.freeze([...TELEMETRY_DISABLEABLE_FIELDS]);

/** The fields whose value is a count: a non-negative integer, never a float. */
const INTEGER_FIELDS = new Set<string>([
  "changed_paths",
  "tokens",
  "turns",
  ...TELEMETRY_TOKEN_FIELDS,
  "model_ms",
  "tool_ms",
  "pr",
  "issue",
  "duration_ms",
]);

/** The two fields that name a UTC instant, not a day: the session's window. */
const INSTANT_FIELDS = new Set<string>(["started_at", "ended_at"]);

/** The one shape a UTC instant takes in a sample: ISO-8601, `Z`-terminated. */
export const TELEMETRY_INSTANT_PATTERN = "^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}(\\.\\d+)?Z$";

/** The fields a sample may leave unnamed — the interface declares them nullable. */
const NULLABLE_FIELDS = new Set<string>(TELEMETRY_NULLABLE_FIELDS);

/** One property's schema, derived from the field's own name and kind. */
function propertyFor(field: string): Record<string, unknown> {
  const nullable = NULLABLE_FIELDS.has(field);
  if (INTEGER_FIELDS.has(field)) {
    const type: string | string[] = nullable ? ["integer", "null"] : "integer";
    return { type, minimum: 0 };
  }
  const type: string | string[] = nullable ? ["string", "null"] : "string";
  if (field === "observed") return { type, pattern: "^\\d{4}-\\d{2}-\\d{2}$" };
  if (INSTANT_FIELDS.has(field)) return { type, pattern: TELEMETRY_INSTANT_PATTERN };
  return { type };
}

/** The shape `telemetrySampleJsonSchema()` answers; plain data, never a class. */
export interface TelemetrySampleJsonSchema {
  $schema: string;
  $id: string;
  type: "object";
  additionalProperties: false;
  required: string[];
  properties: Record<string, Record<string, unknown>>;
}

/**
 * The JSON Schema of one sample — the document `docs/telemetry/schema.json`
 * carries and the per-session JSONL line satisfies.
 *
 * It is *derived* from `TELEMETRY_SAMPLE_FIELDS` on every call, so the committed
 * projection can only be this object and a field added to the list can never
 * land in one place only.
 */
export function telemetrySampleJsonSchema(): TelemetrySampleJsonSchema {
  const properties: Record<string, Record<string, unknown>> = {};
  for (const field of TELEMETRY_SAMPLE_FIELDS) properties[field] = propertyFor(field);
  return {
    $schema: "http://json-schema.org/draft-07/schema#",
    $id: "telemetry-sample@3",
    type: "object",
    additionalProperties: false,
    required: [...TELEMETRY_SAMPLE_FIELDS],
    properties,
  };
}
