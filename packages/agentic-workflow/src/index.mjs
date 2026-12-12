/**
 * index.mjs — the crate's public library surface (issue #859 P3).
 *
 * The crate was spawnable for years; this entry is the other consumption
 * shape: a JS or TS consumer imports `@gtrabanco/agentic-workflow` and gets
 * the extension contract, the dispatch registry and the loader — the
 * register-and-run story the exports map documents. One owner per shape:
 * every value here re-exports the module that defines it, and the exported
 * name set is pinned by `test/runner.exports.test.mjs`, so widening the public
 * API is a visible suite edit, never a silent one.
 *
 * The TypeScript reading is the mirrored projection `index.d.mts`; the plain
 * JS reading is the JSDoc beside each owning module.
 */

export {
  EXTENSION_CONTRACT_VERSION,
  EXTENSION_STATES,
  EXTENSIONS_DIR,
  EXTENSION_DESCRIPTOR_FILE,
  EXTENSION_TOOL_ERROR_SCHEMA,
  validateExtensionDescriptor,
  extensionModuleName,
} from "./extensions/contract.mjs";

export {
  registryRefusal,
  registerRunnerCommand,
  hasRunnerCommand,
  hasDeferredTool,
  deferredToolSpecs,
  resolveRunnerRegistry,
  resetRunnerRegistry,
  runRunnerCommand,
} from "./runner/registry.mjs";

export {
  readConsent,
  loadExtensions,
  extensionsContext,
  extensionsNotice,
  registerProjectExtensions,
  resetExtensionsCache,
} from "./runner/extensions.mjs";

export {
  HELP_FAMILIES,
  HELP_NAMES,
  composedHelpNames,
  helpRow,
  renderSubcommandHelp,
  renderHelpIndex,
} from "./runner/help.mjs";

// The telemetry analytics library (issue #855): the root entry re-exports the
// implementation, never a wrapper — one contract wearing one name.
export {
  DEFAULT_JSONL,
  EXPORT_FORMATS,
  GROUP_KEYS,
  SUM_FIELDS,
  TELEMETRY_EXPORT_CONTRACT_ID,
  TELEMETRY_QUERY_CONTRACT_ID,
  TelemetryRefusal,
  aggregateBy,
  csvOf,
  filterSamples,
  jsonOf,
  readTelemetry,
} from "./telemetry/index.mjs";
