/**
 * contract.d.mts — the type projection of `extensions/contract.mjs`, the
 * versioned extension contract (issue #859 P2/P3).
 *
 * Same rule as every twin: a projection of what the module exports, compared
 * against the module by `test/runner.exports.test.mjs`, never a second
 * contract. `ExtensionDescriptor` and `ExtensionState` are type-level only —
 * the runtime module publishes their shapes as JSDoc beside the exported
 * values.
 */

/**
 * One extension's descriptor — the parsed form of `extension.json`. The
 * loader validates it against the install's `contractVersion`; a mismatch, a
 * missing key and `writes` have typed refusal reasons (`validateExtensionDescriptor`).
 */
export interface ExtensionDescriptor {
  /** The descriptor version this install loads — an unknown or too-new one is a typed refusal. */
  contractVersion: number;
  /** The kebab-case subcommand the extension registers. */
  command: string;
  /** The `.mjs` inside the extension's own directory (default `<command>.mjs`). */
  module?: string;
  /** The one line `help` prints for the command. */
  summary?: string;
  /** A shipped help family (`tooling` when absent). */
  family?: string;
  /** The deferred-tool schema id the command answers with (#802). */
  outputSchema?: string;
}

/** The lifecycle state of one extension as the loader reports it. */
export type ExtensionState = "loaded" | "inert" | "degraded" | "refused" | "failed";

/** The descriptor contract version this install loads. */
export declare const EXTENSION_CONTRACT_VERSION: number;

/** The closed lifecycle state set the loader reports. */
export declare const EXTENSION_STATES: readonly string[];

/** Where an extension's descriptor and module live, relative to the project root. */
export declare const EXTENSIONS_DIR: string;

/** The descriptor's file name inside an extension's directory. */
export declare const EXTENSION_DESCRIPTOR_FILE: string;

/**
 * Validate one descriptor against the published contract; every refusal
 * reason names its field so a caller renders one declared `degraded` line.
 * `writes` is reserved and refused — an extension never writes shipped bytes.
 */
export declare function validateExtensionDescriptor(
  value: unknown,
  name?: string,
  contractVersion?: number,
): string[];

/** The module a descriptor names, defaulting to `<command>.mjs` in its own directory. */
export declare function extensionModuleName(descriptor: ExtensionDescriptor): string;
