/**
 * contract.ts — the published extension contract (issue #859, D3).
 *
 * An extension is a project-declared directory, `.agentic-workflow/extensions/
 * <name>/`, carrying one `extension.json` descriptor and one ES module. The
 * **type contract** is this file's — one versioned, typable surface the schema
 * package publishes (`EXTENSIONS_CONSENT_SCHEMA`, the config half, and
 * `EXTENSION_STATES`, the lifecycle set) and this crate validates (the
 * descriptor half, because the loader that has to answer `degraded` lives here
 * and data-only validation belongs beside the reader).
 *
 * The contract is versioned: a descriptor declares `contractVersion`, an
 * unknown or too-new one is a typed refusal, and the supported version moves
 * only with a release that teaches both sides the new shape. The state set's
 * owner is the schema package (`vocabulary-residency@1` — one owner, every
 * consumer imports it); the version is published here, and the set is
 * re-exported under the name this crate's consumers already read:
 *
 *   EXTENSION_CONTRACT_VERSION — the descriptor version this install loads
 *   EXTENSION_STATES           — the lifecycle state of one extension
 *                                (declared in
 *                                `@gtrabanco/agentic-workflow-schema`)
 *
 * JSDoc types carry the TypeScript resolution for plain JS consumers; the
 * crate's exports map (`package.json`) points `types` at the `.d.mts` twin of
 * this file, so a TS project reads real declarations while a JS consumer keeps
 * reading the values here. Both read one shape.
 */

import { EXTENSION_STATES } from "@gtrabanco/agentic-workflow-schema";

/**
 * The descriptor contract version this install loads. A descriptor that names
 * a different one is refused (never coerced): a newer extension may rely on a
 * field this loader does not know, and loading it half-way would run code
 * against a contract nobody agreed to.
 */
export const EXTENSION_CONTRACT_VERSION = 1;

/**
 * What one extension resolved to — re-exported from the schema package, which
 * owns the set. `inert` is a consent state (it names the file to edit),
 * `degraded` a descriptor defect, `refused` a registration the seam declined,
 * and `failed` the extension's own runtime error — the four ways an extension
 * does not run, told apart because their repairs differ.
 */
export { EXTENSION_STATES };

/**
 * One extension's descriptor — the parsed `extension.json`.
 */
export interface ExtensionDescriptor {
  /** The descriptor version this install loads. */
  contractVersion: number;
  /** The kebab-case subcommand the extension registers. */
  command: string;
  /** The `.mjs` inside the extension's directory (default `<command>.mjs`). */
  module?: string;
  /** Author metadata — the session record's fallback. */
  summary?: string;
  /** Author metadata — the help row's family comes from the registration. */
  family?: string;
}

/** Where an extension's descriptor and module live, relative to the project root. */
export const EXTENSIONS_DIR = ".agentic-workflow/extensions";

/** The descriptor's file name inside an extension's directory. */
export const EXTENSION_DESCRIPTOR_FILE = "extension.json";

/**
 * The error branch every deferred-tool schema is published with.
 *
 * A tool's declared `outputSchema` is its **success** shape: the one thing an
 * extension author knows and should write once. The failure shape is not the
 * author's to invent — a caller needs one branch it can always read, and a
 * per-extension spelling of `{ ok: false, error }` would make every consumer
 * guess. So the seam composes `{ oneOf: [declared, this] }`, and a throwing
 * `execute` answers exactly these keys.
 */
export const EXTENSION_TOOL_ERROR_SCHEMA = Object.freeze({
  type: "object",
  additionalProperties: false,
  required: ["ok", "error"],
  properties: {
    ok: { const: false },
    error: { type: "string", description: "the failure's own message, verbatim" },
  },
}) as unknown as {
  readonly type: "object";
  readonly additionalProperties: false;
  readonly required: readonly ["ok", "error"];
  readonly properties: {
    readonly ok: { readonly const: false };
    readonly error: { readonly type: "string"; readonly description: string };
  };
};

/** What a deferred tool's `parameters` falls back to: no input beyond the call itself. */
export const EXTENSION_TOOL_EMPTY_PARAMETERS = Object.freeze({
  type: "object",
  additionalProperties: false,
  properties: {},
}) as unknown as {
  readonly type: "object";
  readonly additionalProperties: false;
  readonly properties: Record<string, never>;
};

/** The name shape an extension directory may carry — the subcommand shape, hoisted. */
const EXTENSION_NAME_SHAPE = /^[a-z][a-z0-9-]*$/;

/** A module specifier that stays inside the extension's own directory. */
const MODULE_SPECIFIER = /^\.?\/?[A-Za-z0-9][A-Za-z0-9._-]*\.mjs$/u;

/**
 * @typedef {object} ExtensionDescriptor
 * @property {number} contractVersion the descriptor version this install loads
 * @property {string} command            the kebab-case subcommand the extension registers
 * @property {string} [module]           the `.mjs` inside the extension's directory (default `<command>.mjs`)
 * @property {string} [summary]          author metadata — the session record's fallback; the help row prints the registration's own summary
 * @property {string} [family]           author metadata — the help row's family comes from the registration
 *
 * The descriptor is identity, consent metadata and author metadata; the help row
 * is declared on the registration beside the command. What a command
 * *answers* is declared beside the command itself (the registration's `tool`
 * block, `runner/registry.ts`), because a schema the module does not back with
 * an `execute` is a promise nobody keeps.
 */

/**
 * Validate one descriptor against the published contract.
 *
 * The answer is a list of refusal reasons — empty means valid — so a caller
 * renders them in one `degraded` line instead of throwing. Every reason names
 * its field: a degradation that does not say what to edit is a dead end.
 *
 * The `writes` key is reserved and refused: an extension registers commands, it
 * never publishes or rewrites the crate's shipped bytes, and accepting the key
 * would let a descriptor claim a capability no seam grants.
 *
 * @param {unknown} value the parsed `extension.json`
 * @param {string} [name] the directory name the descriptor was read from
 * @returns {string[]} refusal reasons, in field order
 */
export function validateExtensionDescriptor(
  value: unknown,
  name?: string,
  contractVersion: number = EXTENSION_CONTRACT_VERSION,
): string[] {
  const reasons: string[] = [];
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return ["the descriptor is not a JSON object"];
  }
  const descriptor = value as Record<string, unknown>;
  if (descriptor.contractVersion === undefined) {
    reasons.push(`contractVersion is required — this install loads extension contract version ${contractVersion}`);
  } else if (descriptor.contractVersion !== contractVersion) {
    reasons.push(
      `contractVersion ${JSON.stringify(descriptor.contractVersion)} is not supported — this install loads extension contract version ${contractVersion}`,
    );
  }
  if (typeof descriptor.name !== "string" || !EXTENSION_NAME_SHAPE.test(descriptor.name)) {
    reasons.push(`name ${JSON.stringify(descriptor.name ?? null)} is not a kebab-case extension name`);
  } else if (typeof name === "string" && descriptor.name !== name) {
    reasons.push(`name "${descriptor.name}" does not match its directory "${name}" — the directory is the identity`);
  }
  if (typeof descriptor.command !== "string" || !EXTENSION_NAME_SHAPE.test(descriptor.command)) {
    reasons.push(`command ${JSON.stringify(descriptor.command ?? null)} is not a kebab-case subcommand name`);
  }
  if (descriptor.module !== undefined && (typeof descriptor.module !== "string" || !MODULE_SPECIFIER.test(descriptor.module))) {
    reasons.push(
      `module ${JSON.stringify(descriptor.module)} must be a single .mjs file name inside the extension's own directory — an extension never loads code from outside it`,
    );
  }
  if (descriptor.summary !== undefined && (typeof descriptor.summary !== "string" || descriptor.summary.trim() === "")) {
    reasons.push("summary must be a non-empty string when it is declared");
  }
  if (descriptor.family !== undefined && typeof descriptor.family !== "string") {
    reasons.push("family must be a shipped help family name when it is declared");
  }
  if (descriptor.writes !== undefined) {
    reasons.push(
      "writes is refused: an extension registers commands, it never writes the crate's shipped bytes — the key names no capability the seam grants",
    );
  }
  return reasons;
}

/**
 * The module a descriptor names, defaulting to `<command>.mjs` in the
 * extension's own directory.
 *
 * @param {ExtensionDescriptor} descriptor
 * @returns {string}
 */
export function extensionModuleName(descriptor: ExtensionDescriptor): string {
  return typeof descriptor.module === "string" ? descriptor.module : `${descriptor.command}.mjs`;
}
