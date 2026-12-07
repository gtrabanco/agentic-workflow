/**
 * extensions.d.mts — the type projection of `extensions.mjs`, the
 * consent-gated extension loader (issue #859 P2, published as a library
 * surface by P3).
 *
 * Same rule as every twin: a projection of what the module exports, compared
 * against the module by `test/runner.exports.test.mjs`, never a second
 * contract.
 */

/**
 * The consent state one project declares. `state` is one of the loader's
 * consent reading moods: `off` (shipped posture), `on` (the switch names the
 * extension), or `degraded` (a malformed section — the whole section ignored).
 */
export interface ExtensionConsent {
  enabled: boolean;
  consent: string[];
  state: "off" | "on" | "degraded";
  reason: string | null;
  file: string;
}

/** One loaded or declined extension as the session reports it. */
export interface ExtensionSessionEntry {
  name: string;
  state: string;
  [key: string]: unknown;
}

/**
 * The session one load answers. `state` is the session's own (`inert` when the
 * switch is off, `degraded` when the consent section is malformed, `loaded`
 * when at least one extension loaded, `derived` when the switch was on and
 * something was examined).
 */
export interface ExtensionSession {
  state: string;
  root: string;
  consentFile: string;
  reason: string | null;
  extensions: ExtensionSessionEntry[];
  degradations: object[];
}

export declare const EXTENSION_CONTRACT_VERSION: number;
export declare const EXTENSION_STATES: readonly import("@gtrabanco/agentic-workflow-schema").ExtensionState[];
export declare const EXTENSIONS_DIR: string;
export declare const EXTENSION_DESCRIPTOR_FILE: string;

/** Read one project's consent section; an unreadable config is the shipped posture. */
export declare function readConsent(root: string): ExtensionConsent;

/** Load the project's extensions once per process and answer the session. */
export declare function loadExtensions(options?: { root?: string; force?: boolean }): Promise<ExtensionSession>;

/** The dispatch context one session contributes — a registration's second argument. */
export declare function extensionsContext(session: object): {
  extension: { name: string; kind: string };
  degradations: object[];
};

/** The one diagnostic line a session contributes, or null when it has nothing to declare. */
export declare function extensionsNotice(session: object): string | null;

/** Register everything the project consented to, and answer the session. */
export declare function registerProjectExtensions(options?: { root?: string; force?: boolean }): Promise<ExtensionSession>;

/** Forget the cached session and drop the registrations it recorded. */
export declare function resetExtensionsCache(): void;

/** The typed failure the seam raises — `REGISTRY REFUSAL — <message>`. */
export declare function registryRefusal(message: string): Error;
