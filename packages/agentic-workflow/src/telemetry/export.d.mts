/**
 * export.d.mts — the type projection of `export.mjs` (#855).
 */

/** The export envelope's contract id. */
export declare const TELEMETRY_EXPORT_CONTRACT_ID: string;

/** The formats `--format` accepts. */
export declare const EXPORT_FORMATS: readonly string[];

/** The samples as one CSV document: the published field order is its header. */
export declare function csvOf(samples: readonly Record<string, unknown>[]): string;

/** The export payload the `json` format answers. */
export declare function jsonOf(options: {
  source: unknown;
  filters: Record<string, unknown>;
  samples: readonly Record<string, unknown>[];
}): Record<string, unknown>;
