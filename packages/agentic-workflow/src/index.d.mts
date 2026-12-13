/**
 * index.d.mts — the type projection of `index.mjs`, the public library
 * surface (issue #859 P3).
 *
 * Same rule as every twin: a projection of what the module exports, compared
 * against the module by `test/runner.exports.test.mjs`, never a second
 * contract. The barrel re-exports nothing of its own — each clause points at
 * the owning twin, so every shape has exactly one projection home.
 */

export type { ExtensionDescriptor } from "./extensions/contract.mjs";

export {
  EXTENSION_CONTRACT_VERSION,
  EXTENSION_STATES,
  EXTENSIONS_DIR,
  EXTENSION_DESCRIPTOR_FILE,
  EXTENSION_TOOL_ERROR_SCHEMA,
  validateExtensionDescriptor,
  extensionModuleName,
} from "./extensions/contract.mjs";

export type { DeferredToolSpec, RunnerRegistrationSpec, RunnerRegistrationTool } from "./runner/registry.mjs";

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

/** The telemetry analytics library (issue #855), re-exported at the root. */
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
