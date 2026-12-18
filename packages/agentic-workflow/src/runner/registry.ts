/**
 * registry.ts — the universal dispatch seam (issue #859 P1).
 *
 * One seam composes the shipped `RUNNER_COMMANDS` table (runner-commands.ts)
 * with the command registrations an extension session records, and it is the
 * one place every derived enumeration resolves against: the bin's usage line,
 * `help`'s index and the exported vocabularies name what this module resolved,
 * never a second hand-listed copy. A future shipped subcommand and a
 * project-declared extension reach their handler the same way — through
 * `resolveRunnerRegistry()` and its one dispatch door, `runRunnerCommand()`.
 *
 * Composition semantics (fail-closed, deterministic):
 * - shipped first — the shipped table's names and order are the resolution's
 *   head; a registration never shadows a shipped command (typed refusal, both
 *   owners named).
 * - registrations append in registration order, so a caller's order is the
 *   caller's own determinism.
 * - a registration is one call with five validated fields and one required
 *   help row; a malformed one is refused before any state moves. Consent
 *   gating happens in the loader that calls this door (the extension registry,
 *   #859 P2) — the seam only ever sees consented registrations.
 * - the shipped table itself never mutates: `RUNNER_COMMANDS` stays frozen,
 *   and the composed answer is frozen per call.
 * - a registration may also declare a **deferred tool** (`tool`: parameters,
 *   outputSchema, execute). The seam renders it through `deferredToolSpecs()`
 *   as the Pi-free spec a deferred-tool factory (#802) consumes, so the factory
 *   is written once and every tool-declaring extension answers through it with
 *   no per-extension branch.
 */

import { RUNNER_COMMANDS } from "./runner-commands.ts";
import { HELP_FAMILIES, HELP_REGISTRY, registerHelpEntry, renderSubcommandHelp, resetExtensionHelpRows } from "./help.ts";
import type { HelpRow } from "./help.ts";
import { EXTENSION_TOOL_EMPTY_PARAMETERS, EXTENSION_TOOL_ERROR_SCHEMA } from "../extensions/contract.mjs";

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

/** One command's deferred-tool declaration: the data a factory needs, and its handler. */
export interface RunnerRegistrationTool {
  parameters?: Record<string, unknown>;
  outputSchema: Record<string, unknown> & { type: string };
  execute: (params: Record<string, unknown>, context: { cwd?: string }) => Record<string, unknown> | Promise<Record<string, unknown>>;
}

/** One registration — the seam's validated input shape. */
export interface RunnerRegistrationSpec {
  source: string;
  name: string;
  command: RunnerCommandHandler;
  help: RunnerRegistrationHelp;
  tool?: RunnerRegistrationTool;
}

/** The Pi-free deferred-tool spec the seam renders. */
export interface DeferredToolSpec {
  readonly name: string;
  readonly label: string;
  readonly description: string;
  readonly parameters: Record<string, unknown>;
  readonly outputSchema: Record<string, unknown>;
  readonly exposure: "deferred";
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

/** One recorded registration as the seam keeps it. */
interface RecordedRegistration {
  source: string;
  name: string;
  command: RunnerCommandHandler;
  help: Readonly<HelpRow>;
  tool: { parameters: Record<string, unknown>; outputSchema: Record<string, unknown> & { type: string }; execute: RunnerRegistrationTool["execute"] } | null;
}

/** The name shape a subcommand may carry — the shipped set's own kebab shape. */
const NAME_SHAPE = /^[a-z][a-z0-9-]*$/;
/** Where a subcommand resolves paths against — the help registry's closed set. */
const RESOLUTIONS: readonly string[] = ["project", "product", "host"];

/** The consented registrations recorded in this process, in registration order. */
const registrations: RecordedRegistration[] = [];

/**
 * The typed failure the seam refuses with. It is an Error whose message carries
 * the closed `REGISTRY REFUSAL —` prefix, so a caller answers the same shape on
 * a CLI (print the line) and in a library (catch and inspect).
 */
export function registryRefusal(message: string): Error {
  const refusal = new Error(`REGISTRY REFUSAL — ${message}`);
  refusal.name = "RegistryRefusal";
  return refusal;
}

/**
 * Validate one registration's `tool` block, answering its composed form.
 *
 * A tool declaration is three things and no fewer: the JSON Schema a caller
 * passes (`parameters` — optional, because most commands take none), the
 * **success** branch a caller validates the answer against (`outputSchema`),
 * and the handler that produces it (`execute`). Any missing or mistyped member
 * is refused by field name, before a help row or a command is recorded: a tool
 * that half-exists would be published by the seam and fail at call time.
 *
 * @param {object} tool
 * @param {string} name the command the tool belongs to
 * @returns {{ parameters: object, outputSchema: object, execute: (params: object, context: { cwd?: string }) => object | Promise<object> }}
 */
function validatedTool(tool: unknown, name: string): { parameters: Record<string, unknown>; outputSchema: Record<string, unknown> & { type: string }; execute: RunnerRegistrationTool["execute"] } {
  if (typeof tool !== "object" || tool === null || Array.isArray(tool)) {
    throw registryRefusal(`invalid registration: tool must be an object for "${name}" — parameters, outputSchema and execute`);
  }
  const { parameters, outputSchema, execute } = tool as { parameters?: unknown; outputSchema?: unknown; execute?: unknown };
  if (parameters !== undefined && (typeof parameters !== "object" || parameters === null || Array.isArray(parameters))) {
    throw registryRefusal(`invalid registration: tool.parameters must be a JSON Schema object for "${name}"`);
  }
  if (typeof outputSchema !== "object" || outputSchema === null || Array.isArray(outputSchema)) {
    throw registryRefusal(`invalid registration: tool.outputSchema is required — the success branch a deferred tool answers with, for "${name}"`);
  }
  if (typeof (outputSchema as { type?: unknown }).type !== "string") {
    throw registryRefusal(`invalid registration: tool.outputSchema must declare a string type — the branch a caller validates against, for "${name}"`);
  }
  if (typeof execute !== "function") {
    throw registryRefusal(`invalid registration: tool.execute is required to be a (params, context) handler for "${name}"`);
  }
  return {
    parameters: (parameters as Record<string, unknown> | undefined) ?? EXTENSION_TOOL_EMPTY_PARAMETERS,
    outputSchema: outputSchema as Record<string, unknown> & { type: string },
    execute: execute as RunnerRegistrationTool["execute"],
  };
}

/**
 * Record one consented extension registration.
 *
 * The spec is `{ source, name, command, help, tool }`: `source` names the extension
 * that owns the command (a refusal names it beside the existing owner), `name`
 * is the kebab-case subcommand, `command` is a `RunnerCommand` handler with the
 * same exit contract a shipped entry keeps, `help` is the row the rendered
 * surfaces print — at least a non-empty `summary` and a known `family`
 * (`tooling` by default), with `usage`, `ops`, `flags` and `resolution`
 * mirroring a shipped `HelpEntry` when the surface is closed — and `tool`
 * declares the same command as a deferred tool: its `parameters` (JSON Schema,
 * default: none), the **success** branch of its `outputSchema`, and the
 * `execute(params, { cwd })` handler a factory calls.
 *
 * Collisions are refused before anything composes: a shipped name is owned by
 * the shipped dispatch table; a registered name is owned by its registering
 * source. Both owners are named in the refusal — shipped first.
 *
 * @param {{ source: string, name: string, command: (args: string[], context?: object) => void | number | Promise<void | number>, help: { summary: string, family?: string, resolution?: "project"|"product"|"host", usage?: string, ops?: string[], flags?: string[] }, tool?: { parameters?: object, outputSchema: object, execute: (params: object, context: { cwd?: string }) => object | Promise<object> } }} spec
 * @returns {void}
 */
export function registerRunnerCommand(spec: RunnerRegistrationSpec): void {
  const { source, name, command, tool } = spec ?? ({} as RunnerRegistrationSpec);
  const help: RunnerRegistrationHelp = (spec?.help ?? {}) as RunnerRegistrationHelp;
  if (typeof source !== "string" || source.trim() === "") {
    throw registryRefusal("invalid registration: source is required — name the extension that owns the command");
  }
  if (typeof name !== "string" || !NAME_SHAPE.test(name)) {
    throw registryRefusal(`invalid registration: name ${JSON.stringify(name ?? null)} is not a kebab-case subcommand name`);
  }
  if (typeof command !== "function") {
    throw registryRefusal(`invalid registration: command is required to be a (args, context) handler for "${name}"`);
  }
  if (typeof help?.summary !== "string" || help.summary.trim() === "") {
    throw registryRefusal(`invalid registration: help.summary is required — the row the rendered surfaces print for "${name}"`);
  }
  const family = help.family ?? "tooling";
  if (!Object.hasOwn(HELP_FAMILIES, family)) {
    throw registryRefusal(`invalid registration: help.family "${family}" is not one of ${Object.keys(HELP_FAMILIES).join(", ")}`);
  }
  if (help.resolution !== undefined && !RESOLUTIONS.includes(help.resolution)) {
    throw registryRefusal(`invalid registration: help.resolution ${JSON.stringify(help.resolution)} is not one of ${RESOLUTIONS.join(", ")}`);
  }
  const declaredTool = tool === undefined ? null : validatedTool(tool, name);

  if (Object.hasOwn(RUNNER_COMMANDS, name)) {
    throw registryRefusal(`command-name collision: "${name}" is owned by the shipped dispatch table; the registration from ${source} is refused`);
  }
  const owned = registrations.find((entry) => entry.name === name);
  if (owned) {
    throw registryRefusal(`command-name collision: "${name}" is owned by ${owned.source}; the registration from ${source} is refused`);
  }

  const helpRow: HelpRow = { ...help, family: family as HelpRow["family"], resolution: help.resolution ?? "product" };
  registerHelpEntry(name, helpRow);
  registrations.push({ source, name, command, help: Object.freeze(helpRow), tool: declaredTool });
}

/**
 * Whether `name` resolves through the seam — a shipped command or a registered
 * extension command.
 * @param {string} name
 * @returns {boolean}
 */
export function hasRunnerCommand(name: string): boolean {
  if (typeof name !== "string") return false;
  return Object.hasOwn(RUNNER_COMMANDS, name) || registrations.some((entry) => entry.name === name);
}

/**
 * The seam's one composed answer: the resolved registry as the bin and the
 * rendered surfaces read it.
 *
 * Without registrations this is the shipped table in shipped order — the
 * answer the pre-extension surface pinned byte-for-byte (AC6's receipts stay
 * byte-identical when no extension is loaded). With registrations the shipped
 * names and order come first and each consented extension appends exactly one
 * name, in its own registration order.
 *
 * @returns {{ names: readonly string[], commands: Readonly<Record<string, RunnerCommand>>, help: Readonly<Record<string, object>> }}
 */
export function resolveRunnerRegistry(): ResolvedRunnerRegistry {
  const commands: Record<string, RunnerCommandHandler> = { ...(RUNNER_COMMANDS as Record<string, RunnerCommandHandler>) };
  for (const entry of registrations) commands[entry.name] = entry.command;
  const help: Record<string, object> = { ...HELP_REGISTRY };
  for (const entry of registrations) help[entry.name] = entry.help;
  return {
    names: [...Object.keys(RUNNER_COMMANDS), ...registrations.map((entry) => entry.name)],
    commands,
    help,
  };
}

/**
 * Drop every registration recorded in this process (issue #859 P2).
 *
 * A registration is process-global by design — one dispatch door, one shipped
 * table, one composed answer — so the caller that knows it is re-reading a
 * project (the extension loader pointed at another root, a suite driving two
 * fixture trees) needs this door to start from the shipped surface rather than
 * colliding with itself. Shipped commands are frozen and never move.
 *
 * @returns {void}
 */
export function resetRunnerRegistry(): void {
  registrations.length = 0;
  resetExtensionHelpRows();
}

/**
 * Whether `name` resolves as a deferred tool (issue #859 P4).
 * @param {string} name the registered subcommand name, never the tool's
 *   `agentic_workflow_*` spelling
 * @returns {boolean}
 */
export function hasDeferredTool(name: string): boolean {
  if (typeof name !== "string") return false;
  return registrations.some((entry) => entry.name === name && entry.tool !== null);
}

/**
 * The deferred-tool projection of the composed surface (issue #859 P4, AC-4).
 *
 * Every registration that declared a `tool` block answers one **Pi-free spec**
 * here — the shape `#802`'s factory consumes, written once for every extension:
 *
 *   { name, label, description, parameters, outputSchema, exposure, execute }
 *
 * `name` is the pi tool namespace plus the command (`agentic_workflow_<name>`),
 * `label`/`description` are the help row's (the line a deferred-tool search
 * matches, so it names the owning extension), `parameters` is the declared JSON
 * Schema (none when absent), `outputSchema` is `{ oneOf: [declared success,
 * published error branch] }`, `exposure` is always `deferred` (zero standing
 * cost — a tool is findable, never declared to the model), and `execute(params,
 * cwd)` answers `{ text, structuredContent, isError }`: the same data as text so
 * the model loses nothing, and a thrown failure as data on the error branch
 * rather than an exception into the caller.
 *
 * Order is registration order, so the caller's own determinism is preserved and
 * two runs over one tree answer the same list.
 *
 * @returns {readonly object[]}
 */
export function deferredToolSpecs(): readonly DeferredToolSpec[] {
  return registrations
    .filter((entry) => entry.tool !== null)
    .map((entry) => {
      const { name, source, help, tool } = entry;
      const declaredTool = tool as NonNullable<RecordedRegistration["tool"]>;
      return Object.freeze({
        name: `agentic_workflow_${name.replaceAll("-", "_")}`,
        label: help.summary,
        description:
          `${help.summary} — a command the "${source}" extension registered through the runner's one ` +
          "dispatch seam; the deferred tool answers the declared schema as structured content, so a caller " +
          "needs no text to parse.",
        parameters: declaredTool.parameters,
        outputSchema: { oneOf: [declaredTool.outputSchema, EXTENSION_TOOL_ERROR_SCHEMA] },
        exposure: "deferred" as const,
        async execute(params?: Record<string, unknown>, cwd?: string): Promise<{ text: string; structuredContent: unknown; isError?: true }> {
          try {
            const outcome = (await declaredTool.execute(params ?? {}, { cwd })) as { structuredContent?: unknown; isError?: boolean } | undefined;
            const structuredContent = outcome?.structuredContent ?? null;
            return { text: JSON.stringify(structuredContent), structuredContent, isError: outcome?.isError === true || undefined };
          } catch (error) {
            const structuredContent = { ok: false, error: String((error as { message?: unknown } | null)?.message ?? error) };
            return { text: JSON.stringify(structuredContent), structuredContent, isError: true };
          }
        },
      });
    });
}

/**
 * Dispatch one subcommand through the seam — the same contract
 * `runRunnerCommand` has always kept: a returned number is the exit code to
 * set, an `undefined` return means the name did not resolve (the bin prints its
 * closed-world refusal), and a name that resolves runs the same handler shape a
 * shipped command runs.
 *
 * One arm is the seam's own: a **registered** command asked for `--help` (or
 * `-h`) answers the help row it declared, because the seam is that row's owner —
 * the bin falls a registered name through to dispatch (it owns no richer door),
 * so without this arm `help <extension>` would run the command instead of
 * teaching it. A shipped command keeps its own help handling untouched.
 *
 * A **registered** command's second argument also carries `extension`
 * (`{ name, kind }`, the registering source), so an extension reads its own
 * owner from the seam instead of closing over it; a shipped command's context
 * is handed over untouched.
 *
 * @param {string} name
 * @param {string[]} args
 * @param {{ feedback?: object, extension?: { name: string, kind: string } }} [context]
 * @returns {number | void | Promise<number | void>}
 */
export function runRunnerCommand(name: string, args: string[], context: object = {}): number | void | Promise<number | void> {
  const handler = resolveRunnerRegistry().commands[name];
  if (!handler) return undefined;
  const registration = registrations.find((entry) => entry.name === name);
  if (registration && args.some((arg) => arg === "--help" || arg === "-h")) {
    process.stdout.write(renderSubcommandHelp(name));
    return 0;
  }
  // A registered command learns which extension owns it from the seam, never by
  // the caller passing it in: the registration already carries the source, and
  // a shipped command's context stays the caller's own object untouched.
  if (!registration) return handler(args, context);
  return handler(args, { ...context, extension: { name: registration.source, kind: "project" } });
}
