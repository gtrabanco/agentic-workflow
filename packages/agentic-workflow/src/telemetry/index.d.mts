/**
 * index.d.mts — the type projection of `index.mjs`, the package root's telemetry
 * reading surface (#855 S5).
 */
export {
  CORE_FIELDS,
  DEFAULT_JSONL,
  FILTER_KEYS,
  GROUP_KEYS,
  SUM_FIELDS,
  TELEMETRY_QUERY_CONTRACT_ID,
  TelemetryRefusal,
  aggregateBy,
  filterSamples,
  readTelemetry,
  runExport,
  runQuery,
} from "./query.mjs";
export type { TelemetryFilters, TelemetryGroup, TelemetrySource } from "./query.mjs";
export { EXPORT_FORMATS, TELEMETRY_EXPORT_CONTRACT_ID, csvOf, jsonOf } from "./export.mjs";
