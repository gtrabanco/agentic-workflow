/**
 * query.d.mts — the type projection of `query.mjs` (#855).
 */

/** The query answer's contract id. */
export declare const TELEMETRY_QUERY_CONTRACT_ID: string;

/** The per-session JSONL store the live sink writes, relative to a project root. */
export declare const DEFAULT_JSONL: string;

/** The one aggregation vocabulary. */
export declare const GROUP_KEYS: readonly string[];

/** The keys the elapsed rollup answers for (`--rollup`, #949 D3). */
export declare const ROLLUP_KEYS: readonly string[];

/** The fields a group sums. */
export declare const SUM_FIELDS: readonly string[];

/** The filters the corpus can be narrowed by. */
export declare const FILTER_KEYS: readonly string[];

/** The four fields every live sample carries. */
export declare const CORE_FIELDS: readonly string[];

/** A refusal: a closed code, a message naming what was rejected, and exit 2. */
export declare class TelemetryRefusal extends Error {
  readonly code: string;
  constructor(code: string, detail: string);
}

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

/** The corpus one store answers. */
export declare function readTelemetry(options?: {
  root?: string;
  jsonl?: string;
  ledger?: string;
}): { source: TelemetrySource; samples: Record<string, unknown>[] };

/** The samples the filters keep. */
export declare function filterSamples(
  samples: readonly Record<string, unknown>[],
  filters?: TelemetryFilters,
): Record<string, unknown>[];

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

/** Group the samples by one published key, most expensive first. */
export declare function aggregateBy(samples: readonly Record<string, unknown>[], key: string): TelemetryGroup[];

/** One group's elapsed rollup: its window, member count and the sample set it was computed from. */
export interface TelemetryRollupGroup {
  key: string;
  members: number;
  sample_set: (string | null)[];
  window: { started_at: string; ended_at: string; elapsed_ms: number } | null;
  elapsed_ms: number | null;
  tokens_sum: number | null;
  turns_sum: number | null;
}

/** The elapsed rollup per group, derived at read time — nothing is stored. */
export declare function rollupBy(samples: readonly Record<string, unknown>[], key: string): TelemetryRollupGroup[];

/** The `telemetry query` answer. */
export declare function runQuery(flags: Record<string, unknown>, cwd?: string): Record<string, unknown>;

/** The `telemetry export` answer: the envelope, or the CSV document. */
export declare function runExport(flags: Record<string, unknown>, cwd?: string): Record<string, unknown> | string;

/** The CLI entry: `telemetry query …` / `telemetry export …`. Exit 0 answered · 2 refused. */
export declare function main(
  argv: readonly string[],
  deps?: { cwd?: string; stdout?: (text: string) => void; stderr?: (text: string) => void },
): number;
