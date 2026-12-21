/**
 * resolve-passes — the deterministic pass→model resolution (issue #201 S2).
 *
 * The ONE owner of the fail-closed resolution chain. It reads the routing
 * config — including the `passes` key — and emits the resolved
 * pass→model/thinking table as JSON with the fail-closed rules applied in
 * code, never re-derived by the model before each spawn. The calling skill
 * only launches each pass with the reference it received.
 *
 * Resolution order for one pass (owner decision 2026-10-12):
 *   1. `passes.<name>` — the operator's explicit entry (`inherit` / `auto` /
 *      pinned reference / chain);
 *   2. `passes.default` — the escape that routes every unlisted pass;
 *   3. `commands.execute-phase` — the configured cheap tier;
 *   4. the inline floor — the pass runs inline at the orchestrator's model,
 *      recorded with a reason: never a spontaneous model choice.
 *
 * Fail-closed on malformed *selected* routes (owner note 2026-09-13, detail
 * 2) — deliberately stricter than interactive routing: an invalid JSON file,
 * an unknown pass name, or an invalid reference in a selected route is a
 * `PassesError`, never a silent fallback.
 *
 * Nothing here imports pi, a harness, or the network: the module is pure over
 * the two file texts, which is what makes it testable with zero pi
 * involvement and reusable by any agent.
 */

import { PASS_NAMES, PASS_DEFAULT_NAME } from "./names.ts";

/** One config route entry as the resolver validates it: optional model/thinking keys. */
export interface RouteEntry {
  model?: unknown;
  thinking?: unknown;
}

/** A pass config entry, merged across scopes. */
interface PassEntry {
  model?: unknown;
  thinking?: unknown;
  [key: string]: unknown;
}

/** One resolved pass row: the model reference, the thinking level and whence it came. */
export interface ResolvedPass {
  model: string | string[] | null;
  thinking: string;
  source: string | null;
  spawn: "pinned" | "auto" | "inline";
  reason: string | null;
}

/** The `resolve-passes@1` receipt: one row per published pass name. */
export interface ResolvedPassTable {
  schema: string;
  command: string;
  passes: Record<string, ResolvedPass>;
}

/** What `resolvePasses` accepts: the two file texts and the routed command. */
export interface ResolvePassesInput {
  globalText?: string | null;
  projectText?: string | null;
  command?: string;
}

/** What `resolveTierReference` accepts: the leg tier and the two file texts. */
export interface ResolveTierInput {
  tier?: unknown;
  globalText?: string | null;
  projectText?: string | null;
}

/** One leg tier's resolved dispatch reference. */
export interface TierReference {
  model: string;
  thinking: string;
  source: string;
}

/** The receipt's fixed contract id (same `<name>@<n>` shape as the other
 *  crate receipts). */
export const PASS_TABLE_CONTRACT_ID = "resolve-passes@1";

/** The routed command a review pass inherits from when its model is `inherit`. */
export const DEFAULT_REVIEW_COMMAND = "review-change";

/** The command route that carries the configured cheap tier (owner decision
 *  2026-10-12: "reuse the `execute-phase` command route"). */
export const CHEAP_TIER_COMMAND = "execute-phase";

const THINKING_LEVELS: string[] = ["off", "minimal", "low", "medium", "high", "xhigh", "max"];
const MAX_MODEL_CHAIN = 4;

/** A resolution failure carries the JSON path the operator can fix. */
export class PassesError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "PassesError";
  }
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

const describe = (v: unknown): string => (typeof v === "string" ? `"${v}"` : JSON.stringify(v) ?? String(v));

/** An exact `provider/modelId` — the split pi performs at the first slash. */
const isModelReference = (v: unknown): v is string =>
  typeof v === "string" && v === v.trim() && !/\s/u.test(v) &&
  v.includes("/") && v.indexOf("/") > 0 && v.indexOf("/") < v.length - 1;

/** Validate one model value at `path`: `inherit`, `auto`, a reference, or a
 *  capped chain of references. Returns the value or throws (fail closed). */
function checkModel(value: unknown, path: string, { allowAuto = false, allowInherit = false }: { allowAuto?: boolean; allowInherit?: boolean } = {}): unknown {
  if (allowAuto && value === "auto") return value;
  if (allowInherit && value === "inherit") return value;
  if (Array.isArray(value)) {
    if (value.length === 0) {
      throw new PassesError(`${path}: must be a non-empty chain of "provider/modelId" references, got an empty array`);
    }
    if (value.length > MAX_MODEL_CHAIN) {
      throw new PassesError(`${path}: chain holds ${value.length} entries; ${MAX_MODEL_CHAIN} is the maximum`);
    }
    for (let i = 0; i < value.length; i += 1) {
      if (!isModelReference(value[i])) {
        throw new PassesError(`${path}: chain entry ${i + 1} (${describe(value[i])}) must be "provider/modelId"`);
      }
    }
    return value;
  }
  if (!isModelReference(value)) {
    const allowed = [allowInherit ? '"inherit"' : null, allowAuto ? '"auto"' : null, '"provider/modelId", or a chain of references']
      .filter(Boolean)
      .join(", ");
    throw new PassesError(`${path}: must be ${allowed}, got ${describe(value)}`);
  }
  return value;
}

function checkThinking(value: unknown, path: string): string {
  if (value === "inherit" || THINKING_LEVELS.includes(value as string)) return value as string;
  throw new PassesError(`${path}: must be "inherit" or one of ${THINKING_LEVELS.join(", ")}, got ${describe(value)}`);
}

/** Parse one file text. Absent (null/undefined) is fine — nothing declared;
 *  present-but-unparseable is a refusal, never "unconfigured" (F7's rule). */
function parseConfigText(text: unknown, scope: string): Record<string, unknown> {
  if (text === null || text === undefined) return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(text as string);
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new PassesError(`${scope} config is not valid JSON: ${reason}`);
  }
  if (!isRecord(parsed)) {
    throw new PassesError(`${scope} config root must be a JSON object`);
  }
  return parsed;
}

const displayKey = (key: string): string => (/^[a-z0-9][a-z0-9._-]*$/u.test(key) ? key : JSON.stringify(key));

/** Strict validation of the `passes` map the resolver consumes. Unknown pass
 *  names are rejected per the strict-validator rule — a typo'd pass would
 *  otherwise resolve nothing and hide the misspelling. Only this map and the
 *  selected command routes are validated: the pi package owns full-file
 *  validation, and the resolver reads a config an agent of any harness wrote. */
function checkPassesMap(passes: unknown): Record<string, PassEntry> {
  if (passes === undefined) return {};
  if (!isRecord(passes)) {
    throw new PassesError("$.passes: must be an object mapping pass names to pass entries");
  }
  const out: Record<string, PassEntry> = {};
  for (const [name, raw] of Object.entries(passes)) {
    const path = `$.passes.${displayKey(name)}`;
    const display = displayKey(name);
    if (name !== PASS_DEFAULT_NAME && !(PASS_NAMES as readonly string[]).includes(name)) {
      throw new PassesError(
        `${path}: unknown pass name "${display}" (allowed: ${PASS_DEFAULT_NAME}, ${PASS_NAMES.join(", ")})`,
      );
    }
    if (!isRecord(raw)) {
      throw new PassesError(`${path}: pass entry must be an object with optional model/thinking keys`);
    }
    const entry: PassEntry = {};
    for (const [key, value] of Object.entries(raw)) {
      if (key !== "model" && key !== "thinking") {
        throw new PassesError(`${path}.${key}: unknown pass key "${key}" (allowed: model, thinking)`);
      }
      entry[key] =
        key === "model"
          ? checkModel(value, `${path}.model`, { allowAuto: true, allowInherit: true })
          : checkThinking(value, `${path}.thinking`);
    }
    out[name] = entry;
  }
  return out;
}

/** Merge the two scopes' command routes **per key** — the loader's merge rule
 *  (AC3): a project route that sets only `thinking` keeps the global `model`,
 *  the same transaction rule pi's `resolveRoute` applies to every route
 *  scope. A present-but-malformed map is a refusal here (mirroring
 *  `$.passes`); a malformed route in either scope is carried unspread to the
 *  lazy `selectedCommandModel` validation, so a selected malformed route
 *  refuses instead of resolving to the floor. */
function mergeCommandRoutes(globalCommands: unknown, projectCommands: unknown): Record<string, unknown> {
  const checkMap = (value: unknown): Record<string, unknown> => {
    if (value === undefined) return {};
    if (!isRecord(value)) {
      throw new PassesError("$.commands: must be an object mapping command names to routes");
    }
    return value;
  };
  const global = checkMap(globalCommands);
  const project = checkMap(projectCommands);
  const merged: Record<string, unknown> = {};
  for (const name of new Set([...Object.keys(global), ...Object.keys(project)])) {
    const g = global[name];
    const p = project[name];
    if (g === undefined || p === undefined) {
      merged[name] = g === undefined ? p : g;
    } else if (isRecord(g) && isRecord(p)) {
      merged[name] = { ...g, ...p };
    } else {
      // One side is malformed: hand the malformed value to the lazy
      // validator — never spread it into a valid-looking route.
      merged[name] = isRecord(p) ? g : p;
    }
  }
  return merged;
}

/** The selected command route, validated lazily (fail closed on a malformed
 *  *selected* route; an absent one stays absent so the caller decides whether
 *  that is a floor or a refusal). */
function commandRoute(commands: Record<string, unknown> | undefined, commandName: string): Record<string, unknown> | undefined {
  const route = commands?.[commandName];
  if (route === undefined) return undefined;
  if (!isRecord(route)) {
    throw new PassesError(`$.commands.${displayKey(commandName)}: must be an object with optional model/thinking keys`);
  }
  return route;
}

/** The selected command route's model, validated lazily (fail closed on a
 *  malformed *selected* route) — `inherit` here means "no concrete model". */
function selectedCommandModel(commands: Record<string, unknown> | undefined, commandName: string): unknown {
  const route = commandRoute(commands, commandName);
  if (route === undefined) return undefined;
  if (route.model === undefined || route.model === "inherit") return undefined;
  return checkModel(route.model, `$.commands.${displayKey(commandName)}.model`);
}

/** One resolution step's outcome for a declared model value. An `inherit`
 *  entry resolves against the routed command's model; the `default` escape's
 *  own `inherit` resolves against the cheap-tier route — that escape exists
 *  to route unlisted passes there (owner decision 2026-10-12). */
function resolveDeclaredModel(model: unknown, commands: Record<string, unknown>, inheritTarget: string): { model: unknown; spawn: "pinned" | "auto" | "inline"; source: string | null; reason: string | null } {
  if (model === "auto") {
    return { model: "auto", spawn: "auto", source: null, reason: null };
  }
  if (model === "inherit") {
    const routed = selectedCommandModel(commands, inheritTarget);
    if (routed === undefined) {
      return {
        model: null,
        spawn: "inline",
        source: "floor",
        reason: `no routed model for commands.${inheritTarget} — runs inline at the orchestrator's model`,
      };
    }
    return { model: routed, spawn: "pinned", source: `commands.${inheritTarget}`, reason: null };
  }
  return { model, spawn: "pinned", source: null, reason: null };
}

const FLOOR_REASON =
  "no pass entry, no passes.default, and no commands.execute-phase route — runs inline at the orchestrator's model";

/**
 * Resolve the pass table. Inputs are the two file texts (global then
 * project; the project file wins per entry and per key) and the routed
 * command whose model an `inherit` entry resolves against.
 *
 * @param {{ globalText?: string | null, projectText?: string | null, command?: string }} input
 * @returns {{ schema: string, command: string, passes: Record<string, {
 *   model: string | string[] | null, thinking: string,
 *   source: string | null, spawn: "pinned" | "auto" | "inline",
 *   reason: string | null,
 * }}>} the `resolve-passes@1` receipt
 * @throws {PassesError} on any malformed selected route (fail closed)
 */
export function resolvePasses({ globalText = null, projectText = null, command = DEFAULT_REVIEW_COMMAND }: ResolvePassesInput = {}): ResolvedPassTable {
  if (typeof command !== "string" || !/^[a-z0-9][a-z0-9._-]*$/u.test(command)) {
    throw new PassesError(`--command must be a single lowercase slug, got ${describe(command)}`);
  }

  const globalConfig = parseConfigText(globalText, "global");
  const projectConfig = parseConfigText(projectText, "project");
  const globalPasses = checkPassesMap(globalConfig.passes);
  const projectPasses = checkPassesMap(projectConfig.passes);

  // Merge per entry and per key: the project file wins, everything it does
  // not mention keeps the global value — the same transaction rule the pi
  // package's merge applies to every route scope.
  const names = new Set([...Object.keys(globalPasses), ...Object.keys(projectPasses)]);
  const merged: Record<string, PassEntry> = {};
  for (const name of names) {
    merged[name] = {
      ...(globalPasses[name] ?? {}),
      ...(projectPasses[name] ?? {}),
    };
  }

  const commands = mergeCommandRoutes(globalConfig.commands, projectConfig.commands);
  const passes: Record<string, ResolvedPass> = {};
  for (const name of PASS_NAMES) {
    const entry = merged[name] ?? merged[PASS_DEFAULT_NAME];
    let resolved: { model: unknown; spawn: "pinned" | "auto" | "inline"; source?: string | null; reason: string | null };
    let source: string | null;
    if (entry !== undefined && entry.model !== undefined) {
      const isNamedEntry = merged[name] !== undefined && merged[name].model !== undefined;
      // A named pass's `inherit` follows the routed command; the default
      // escape's `inherit` follows the cheap-tier route.
      resolved = resolveDeclaredModel(entry.model, commands, isNamedEntry ? command : CHEAP_TIER_COMMAND);
      source = isNamedEntry ? `passes.${name}` : "passes.default";
      if (resolved.source !== null && resolved.source !== undefined) source = resolved.source;
    } else {
      const cheap = selectedCommandModel(commands, CHEAP_TIER_COMMAND);
      if (cheap !== undefined) {
        resolved = { model: cheap, spawn: "pinned", reason: null };
        source = `commands.${CHEAP_TIER_COMMAND}`;
      } else {
        resolved = { model: null, spawn: "inline", reason: FLOOR_REASON };
        source = "floor";
      }
    }
    passes[name] = {
      model: resolved.model as ResolvedPass["model"],
      thinking: entry?.thinking !== undefined ? checkThinking(entry.thinking, `$.passes.${displayKey(name)}.thinking`) : "inherit",
      source,
      spawn: resolved.spawn,
      reason: resolved.reason,
    };
  }

  return { schema: PASS_TABLE_CONTRACT_ID, command, passes };
}

/** The leg tiers the catalog's `relay.legs` + `budget_tier` rows declare, each
 *  naming the command route that carries its model: the configured cheap tier
 *  for `cheap`, the review route for `strong` — so a coherence review never
 *  resolves weaker than its author (`ORCHESTRATE.md`'s review-authority rule,
 *  cited there and never re-worded here). */
export const TIER_COMMANDS: Readonly<Record<string, string>> = Object.freeze({
  cheap: CHEAP_TIER_COMMAND,
  strong: DEFAULT_REVIEW_COMMAND,
});

/**
 * Resolve one Relay leg tier to the concrete model reference it dispatches
 * with (issue #798). The defect this replaces: nothing resolved a tier, so
 * every leg inherited the conductor's model and the tier economics the relay
 * seam exists for were unreachable.
 *
 * The tier names its route; the route's `model` **is** the leg's reference,
 * a chain resolving to its first entry (the chain is a fallback order, not a
 * leg sequence). Fail closed on every path that would otherwise be an
 * inheritance: an absent route, a route holding no concrete model, a
 * malformed reference or thinking level is a `PassesError` naming the JSON
 * path — the operator's explicit instruction is the only override, never a
 * resolver fallback.
 *
 * @param {{ tier?: string, globalText?: string | null, projectText?: string | null }} input
 * @returns {{ model: string, thinking: string, source: string }} the leg's
 *   `model`/`thinkingLevel` reference and the route it resolved from
 * @throws {PassesError} on any tier outside the catalog's vocabulary, or any
 *   route that cannot yield a concrete reference (fail closed)
 */
export function resolveTierReference({ tier, globalText = null, projectText = null }: ResolveTierInput = {}): TierReference {
  if (typeof tier !== "string" || !Object.hasOwn(TIER_COMMANDS, tier)) {
    throw new PassesError(`tier must be one of ${Object.keys(TIER_COMMANDS).join(", ")}, got ${describe(tier)}`);
  }
  const command = TIER_COMMANDS[tier];
  const globalConfig = parseConfigText(globalText, "global");
  const projectConfig = parseConfigText(projectText, "project");
  const commands = mergeCommandRoutes(globalConfig.commands, projectConfig.commands);
  const path = `$.commands.${displayKey(command)}`;

  const route = commandRoute(commands, command);
  if (route === undefined) {
    throw new PassesError(`${path}: the ${tier} tier's route is not configured, so it holds no model reference to dispatch with`);
  }
  if (route.model === undefined || route.model === "inherit") {
    throw new PassesError(`${path}.model: the ${tier} tier's route holds no concrete model — configure it rather than inheriting the conductor's`);
  }
  const declared = checkModel(route.model, `${path}.model`);

  return {
    model: (Array.isArray(declared) ? declared[0] : declared) as string,
    thinking: route.thinking === undefined ? "inherit" : checkThinking(route.thinking, `${path}.thinking`),
    source: `commands.${command}`,
  };
}
