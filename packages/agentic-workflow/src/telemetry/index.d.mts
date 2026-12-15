/**
 * index.d.mts — the type projection of `index.mjs`, the package root's telemetry
 * reading surface (#855 S5).
 */
export {
  DEFAULT_JSONL,
  GROUP_KEYS,
  ROLLUP_KEYS,
  SUM_FIELDS,
  TELEMETRY_QUERY_CONTRACT_ID,
  TelemetryRefusal,
  aggregateBy,
  filterSamples,
  readTelemetry,
  rollupBy,
} from "./query.mjs";
export type { TelemetryFilters, TelemetryGroup, TelemetryRollupGroup, TelemetrySource } from "./query.mjs";
export { EXPORT_FORMATS, TELEMETRY_EXPORT_CONTRACT_ID, csvOf, jsonOf } from "./export.mjs";
