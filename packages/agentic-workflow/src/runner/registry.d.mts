/**
 * registry.d.mts — the type projection of `registry.mjs`, the universal
 * dispatch seam (issue #859 P1, published as a library surface by P3).
 *
 * Same rule as every twin: a projection of what the module exports, compared
 * against the module by `test/runner.exports.test.mjs`, never a second
 * contract.
 */

/** A command handler with the same exit contract a shipped entry keeps. */
export type RunnerCommandHandler = (args: string[], context?: object) => void | number | Promise<void | number>;

/** The help row a registration declares, mirroring a shipped `HelpEntry`. */
export interface RunnerRegistrationHelp {
  summary: string;
  family?: string;
  resolution?: "project" | "product" | "host";
  usage?: string;
  ops?: string[];
  flags?: string[];
}

/** One registration — the seam's validated input shape. */
export interface RunnerRegistrationSpec {
  /** The extension or package that owns the command (a refusal names it). */
  source: string;
  /** The kebab-case subcommand. */
  name: string;
  /** The handler the seam runs for the name. */
  command: RunnerCommandHandler;
  /** The row the rendered surfaces print — at least a non-empty `summary`. */
  help?: RunnerRegistrationHelp;
}

/** The seam's composed answer: shipped names and order first, registrations appended in order. */
export interface ResolvedRunnerRegistry {
  names: readonly string[];
  commands: Readonly<Record<string, RunnerCommandHandler>>;
  help: Readonly<Record<string, object>>;
}

/** The typed refusal the seam raises — `REGISTRY REFUSAL — <message>`. */
export declare function registryRefusal(message: string): Error;

/** Record one consented registration; shipped-first, never last-wins. */
export declare function registerRunnerCommand(spec: RunnerRegistrationSpec): void;

/** Whether `name` resolves through the seam — shipped or registered. */
export declare function hasRunnerCommand(name: string): boolean;

/** The seam's one composed answer. */
export declare function resolveRunnerRegistry(): ResolvedRunnerRegistry;

/** Drop every registration recorded in this process; shipped rows are frozen. */
export declare function resetRunnerRegistry(): void;

/** Dispatch one subcommand through the seam; `undefined` when the name does not resolve. */
export declare function runRunnerCommand(
  name: string,
  args: string[],
  context?: object,
): number | void | Promise<number | void>;
