/**
 * index.mjs — the telemetry reading surface a consumer imports from the package
 * root (issue #855 S5, AC6).
 *
 * Three functions and the contract ids they answer with. This module exists so
 * the bare specifier `@gtrabanco/agentic-workflow` has one entry: the manifest's
 * `exports` map points here, and every deep `src/**` import the packages and the
 * docs already use stays reachable through the same map.
 *
 * The index deliberately re-exports the *implementation*, never a wrapper: a
 * library that filtered or aggregated differently from `telemetry query` would
 * be a second contract wearing the same name.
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
export { EXPORT_FORMATS, TELEMETRY_EXPORT_CONTRACT_ID, csvOf, jsonOf } from "./export.mjs";
