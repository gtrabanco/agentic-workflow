/**
 * registry.mjs — the universal dispatch seam (issue #859 P1).
 *
 * One seam composes the shipped `RUNNER_COMMANDS` table (runner-commands.mjs)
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
 */

import { RUNNER_COMMANDS } from "./runner-commands.mjs";
import { HELP_FAMILIES, HELP_REGISTRY, registerHelpEntry, resetExtensionHelpRows } from "./help.mjs";

/** The name shape a subcommand may carry — the shipped set's own kebab shape. */
const NAME_SHAPE = /^[a-z][a-z0-9-]*$/;
/** Where a subcommand resolves paths against — the help registry's closed set. */
const RESOLUTIONS = ["project", "product", "host"];

/** The consented registrations recorded in this process, in registration order. */
const registrations = [];

/**
 * The typed failure the seam refuses with. It is an Error whose message carries
 * the closed `REGISTRY REFUSAL —` prefix, so a caller answers the same shape on
 * a CLI (print the line) and in a library (catch and inspect).
 */
export function registryRefusal(message) {
  const refusal = new Error(`REGISTRY REFUSAL — ${message}`);
  refusal.name = "RegistryRefusal";
  return refusal;
}

/**
 * Record one consented extension registration.
 *
 * The spec is `{ source, name, command, help }`: `source` names the extension
 * that owns the command (a refusal names it beside the existing owner), `name`
 * is the kebab-case subcommand, `command` is a `RunnerCommand` handler with the
 * same exit contract a shipped entry keeps, and `help` is the row the rendered
 * surfaces print — at least a non-empty `summary` and a known `family`
 * (`tooling` by default), with `usage`, `ops`, `flags` and `resolution`
 * mirroring a shipped `HelpEntry` when the surface is closed.
 *
 * Collisions are refused before anything composes: a shipped name is owned by
 * the shipped dispatch table; a registered name is owned by its registering
 * source. Both owners are named in the refusal — shipped first.
 *
 * @param {{ source: string, name: string, command: (args: string[], context?: object) => void | number | Promise<void | number>, help: { summary: string, family?: string, resolution?: "project"|"product"|"host", usage?: string, ops?: string[], flags?: string[] } }} spec
 * @returns {void}
 */
export function registerRunnerCommand(spec) {
  const { source, name, command, help = {} } = spec ?? {};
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

  if (Object.hasOwn(RUNNER_COMMANDS, name)) {
    throw registryRefusal(`command-name collision: "${name}" is owned by the shipped dispatch table; the registration from ${source} is refused`);
  }
  const owned = registrations.find((entry) => entry.name === name);
  if (owned) {
    throw registryRefusal(`command-name collision: "${name}" is owned by ${owned.source}; the registration from ${source} is refused`);
  }

  const helpRow = { ...help, family, resolution: help.resolution ?? "product" };
  registerHelpEntry(name, helpRow);
  registrations.push({ source, name, command, help: Object.freeze(helpRow) });
}

/**
 * Whether `name` resolves through the seam — a shipped command or a registered
 * extension command.
 * @param {string} name
 * @returns {boolean}
 */
export function hasRunnerCommand(name) {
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
export function resolveRunnerRegistry() {
  const commands = { ...RUNNER_COMMANDS };
  for (const entry of registrations) commands[entry.name] = entry.command;
  const help = { ...HELP_REGISTRY };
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
export function resetRunnerRegistry() {
  registrations.length = 0;
  resetExtensionHelpRows();
}

/**
 * Dispatch one subcommand through the seam — the same contract
 * `runRunnerCommand` has always kept: a returned number is the exit code to
 * set, an `undefined` return means the name did not resolve (the bin prints its
 * closed-world refusal), and a name that resolves runs the same handler shape a
 * shipped command runs.
 *
 * @param {string} name
 * @param {string[]} args
 * @param {{ feedback?: object }} [context]
 * @returns {number | void | Promise<number | void>}
 */
export function runRunnerCommand(name, args, context = {}) {
  const handler = resolveRunnerRegistry().commands[name];
  if (!handler) return undefined;
  return handler(args, context);
}
