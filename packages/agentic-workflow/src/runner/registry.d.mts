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
  /** The row the rendered surfaces print — `summary` is required, so a registration without it is refused. */
  help: RunnerRegistrationHelp;
  /** The same command as a deferred tool; absent means CLI-only. */
  tool?: RunnerRegistrationTool;
}

/** One command's deferred-tool declaration (#859 P4): the data a factory needs, and its handler. */
export interface RunnerRegistrationTool {
  /** The JSON Schema a caller passes; absent means the call takes no input. */
  parameters?: Record<string, unknown>;
  /** The **success** branch of the answer; the published error branch is composed beside it. */
  outputSchema: Record<string, unknown> & { type: string };
  /** The handler the factory calls; a throw answers the error branch as data. */
  execute: (params: Record<string, unknown>, context: { cwd?: string }) => Record<string, unknown> | Promise<Record<string, unknown>>;
}

/**
 * The Pi-free deferred-tool spec the seam renders (#859 P4, `#802`'s input):
 * JSON Schemas in, `{ text, structuredContent, isError }` out.
 */
export interface DeferredToolSpec {
  /** The pi tool name: `agentic_workflow_<command with dashes as underscores>`. */
  readonly name: string;
  /** The help row's summary. */
  readonly label: string;
  /** The search document a deferred-tool lookup matches. */
  readonly description: string;
  /** The declared parameters, verbatim. */
  readonly parameters: Record<string, unknown>;
  /** `{ oneOf: [declared success, EXTENSION_TOOL_ERROR_SCHEMA] }`. */
  readonly outputSchema: Record<string, unknown>;
  /** Always `deferred`: findable, never declared to the model. */
  readonly exposure: "deferred";
  /** Run the tool; a thrown failure answers the error branch instead of throwing. */
  execute(
    params?: Record<string, unknown>,
    cwd?: string,
  ): Promise<{ text: string; structuredContent: unknown; isError?: true }>;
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

/** Whether `name` (the registered command name) also publishes a deferred tool. */
export declare function hasDeferredTool(name: string): boolean;

/** Every tool-declaring registration, in registration order, as a factory-ready spec. */
export declare function deferredToolSpecs(): readonly DeferredToolSpec[];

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
