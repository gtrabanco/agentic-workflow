/**
 * api.d.mts — the type projection of `config/api.mjs`, the programmatic
 * config-API surface `docs/workflow/CONFIG.md` documents (issue #859 P3).
 *
 * Same rule as every twin: a projection of what the module exports, compared
 * against the module by `test/runner.exports.test.mjs`, never a second
 * contract.
 */

/** The typed refusal the API raises — a refusal names its kind and issues. */
export declare class ConfigError extends Error {}

/** Every config node answers its type with this spelling (`string`, `integer|number`, …). */
export declare function schemaTypeName(schema: object): string;

/**
 * The operations the unified config publishes as a library — the same shapes
 * the CLI mirrors. Paths are dot-separated section paths (`["logSession"]`).
 */
export interface ConfigApi {
  /** The section manifests; `merged` joins every declared section. */
  schema(options?: { merged?: boolean }): unknown;
  /** The resolved value at one path — resolved scope answers filled-in defaults. */
  get(scope: "global" | "project" | "resolved", path: string[]): unknown;
  /** Write and validate in one step; the file is never rewritten on refusal. */
  set(scope: "global" | "project", path: string[], value: unknown): { scope: string; path: string; file: string };
  /** Every declared node; `scope: "resolved"` answers the effective values. */
  list(options?: { scope?: "global" | "project" | "resolved"; category?: string }): object[];
  /** The full resolved config as text. */
  showResolved(): string;
  /** Every declared file per scope; issues are the file's own validation findings. */
  validate(
    scope: "global" | "project" | "both",
    options?: { sanitize?: boolean; noWarnUnknown?: boolean },
  ): { scope: string; ok: boolean; issues: object[]; sanitized: boolean }[];
  /** Reset one path (or a whole section) back to its shipped value. */
  reset(scope: "global" | "project", path: string[]): { scope: string; path: string; section: string; file: string };
  /** Create the init template file; refuses to overwrite an existing one. */
  init(scope: "global" | "project"): { scope: string; path: string; created: boolean };
}

export declare function createConfigApi(options?: {
  projectDir?: string;
  globalDir?: string;
  env?: Record<string, string | undefined>;
  extensions?: string[];
}): ConfigApi;

/** The init template: every section documented, nothing enabled by surprise. */
export declare function renderInitTemplate(): string;
