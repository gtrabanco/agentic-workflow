// src/command-routes.ts
// The consented materialization of the Relay's two tier routes (fix #873 S8).
//
// A Relay leg resolves its tier through the crate's fail-closed chain, which
// reads only the flat `commands.*` map (`commands.execute-phase` for `cheap`,
// `commands.review-change` for `strong`). A project that installed this preset
// and configured nothing has no such entry, so the (healthy) install answers
// "the cheap tier's route is not configured". This surface fills the two routes
// from the selected posture's ladder — only when the operator confirms, only
// for the keys neither scope already declares, and never at extension load.
//
// The write is the project's `pi-agentic-workflow` config; the two route names
// are the crate's own vocabulary, cited here as data and parity-pinned by the
// suite so a crate rename cannot leave this surface writing a dead key.

import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

import { parseJsonc, stringifyJsoncValue } from "@gtrabanco/agentic-workflow-schema";
import { configFilePaths, loadConfig } from "@gtrabanco/pi-agentic-workflow/dist/config/load.js";
import type { LoadedConfig } from "@gtrabanco/pi-agentic-workflow/dist/config/load.js";
import type { EffectiveConfig, RouteFile } from "@gtrabanco/pi-agentic-workflow/dist/config/types.js";
import { getAgentDir } from "@earendil-works/pi-coding-agent";

import { deriveCommandRoute, type TierRoutingSetting } from "./preset.js";

/**
 * The two routes the crate's relay tier resolver reads (owner:
 * `packages/agentic-workflow/src/passes/resolve.mjs` `TIER_COMMANDS`). This
 * package owns the values it writes here; the crate owns the names it reads,
 * and `test/command-routes.test.mjs` refuses a drift between them.
 */
export const RELAY_TIER_COMMANDS = Object.freeze({ cheap: "execute-phase", strong: "review-change" } as const);

/** The two route keys a ladder entry carries, in the order a fill writes them. */
const ROUTE_KEYS = ["model", "thinking"] as const;
type RouteKey = (typeof ROUTE_KEYS)[number];

export type CommandRouteRefusalReason = "untrusted-project" | "unparseable-config" | "malformed-commands";

/** A refusal names its cause; the handler turns it into the host's error line. */
export class CommandRouteRefusal extends Error {
  readonly reason: CommandRouteRefusalReason;

  constructor(reason: CommandRouteRefusalReason, message: string) {
    super(message);
    this.name = "CommandRouteRefusal";
    this.reason = reason;
  }
}

export interface CommandRouteInput {
  /** The project root; the project config lives under `<cwd>/.pi/`. */
  cwd: string;
  /** The host's agent directory; the global config lives there. */
  agentDir: string;
  /** A project that is not trusted is never written. */
  projectTrusted: boolean;
  /** The selected posture: one name, or an ordered selection whose first entry governs. */
  profile?: string | readonly string[] | undefined;
  /** The preset's tier-routing opt-out, passed through to the derivation. */
  tierRouting?: TierRoutingSetting;
  /** The reader, injectable for the suite; absent means the filesystem. */
  readFile?: (path: string) => string | null;
}

export interface CommandRouteFill {
  command: string;
  keys: RouteKey[];
  route: RouteFile;
}

export interface CommandRouteKept {
  command: string;
  key: RouteKey;
  scope: "project" | "global";
}

export interface CommandRoutePlan {
  /** The project config file the write targets. */
  path: string;
  /** Whether that file already exists (a missing one is created as `.json5`). */
  exists: boolean;
  fills: CommandRouteFill[];
  kept: CommandRouteKept[];
}

export interface CommandRouteReceipt {
  path: string;
  written: boolean;
  backup: string | null;
  fills: CommandRouteFill[];
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const defaultReadFile = (path: string): string | null => (existsSync(path) ? readFileSync(path, "utf8") : null);

/** The first profile of an ordered selection; absent keeps the preset's default. */
function profileOf(profile: string | readonly string[] | undefined): string | undefined {
  return Array.isArray(profile) ? profile[0] : (profile as string | undefined);
}

/** One scope's document, refused by name when a present file cannot be read. */
function documentOf(path: string, readFile: (path: string) => string | null): { exists: boolean; value: Record<string, unknown> } {
  const text = readFile(path);
  if (text === null) return { exists: false, value: {} };
  const parsed = parseJsonc(text);
  if (!parsed.ok) {
    throw new CommandRouteRefusal(
      "unparseable-config",
      `${path} is not a valid config — line ${parsed.error.line}:${parsed.error.column}: ${parsed.error.message}`,
    );
  }
  return { exists: true, value: parsed.value };
}

/** The `commands` map of one scope, refused when it is present but not an object. */
function commandsOf(document: Record<string, unknown>, path: string): Record<string, unknown> {
  if (document.commands === undefined) return {};
  if (!isRecord(document.commands)) {
    throw new CommandRouteRefusal("malformed-commands", `${path}: "commands" must be an object mapping command names to routes`);
  }
  return document.commands;
}

/** One command's declared route in a scope (never invented, never spread from a non-object). */
function routeOf(commands: Record<string, unknown>, command: string, path: string): Record<string, unknown> {
  const route = commands[command];
  if (route === undefined) return {};
  if (!isRecord(route)) {
    throw new CommandRouteRefusal(
      "malformed-commands",
      `${path}: commands.${command} must be an object with optional model/thinking keys`,
    );
  }
  return route;
}

const declares = (route: Record<string, unknown>, key: RouteKey): boolean => Object.hasOwn(route, key);

/** What the materialization would write, without writing it. */
export function planCommandRouteMaterialization(input: CommandRouteInput): CommandRoutePlan {
  if (!input.projectTrusted) {
    throw new CommandRouteRefusal(
      "untrusted-project",
      "the project config is not writable while the project is untrusted — trust the project, then run the command again",
    );
  }
  const paths = configFilePaths(input.agentDir, input.cwd);
  const readFile = input.readFile ?? defaultReadFile;
  const project = documentOf(paths.project, readFile);
  const global = documentOf(paths.global, readFile);
  const projectCommands = commandsOf(project.value, paths.project);
  const globalCommands = commandsOf(global.value, paths.global);

  const fills: CommandRouteFill[] = [];
  const kept: CommandRouteKept[] = [];
  for (const command of Object.values(RELAY_TIER_COMMANDS)) {
    const projectRoute = routeOf(projectCommands, command, paths.project);
    const globalRoute = routeOf(globalCommands, command, paths.global);
    const route = deriveCommandRoute(command, { tierRouting: input.tierRouting, profile: profileOf(input.profile) });
    const keys = ROUTE_KEYS.filter((key) => {
      if (declares(projectRoute, key)) {
        kept.push({ command, key, scope: "project" });
        return false;
      }
      if (declares(globalRoute, key)) {
        kept.push({ command, key, scope: "global" });
        return false;
      }
      return true;
    });
    if (keys.length > 0) fills.push({ command, keys, route });
  }
  return { path: paths.project, exists: project.exists, fills, kept };
}

/** Apply the plan: back up an existing file, fill only the planned keys, write JSON. */
export function applyCommandRouteMaterialization(input: CommandRouteInput): CommandRouteReceipt {
  const plan = planCommandRouteMaterialization(input);
  if (plan.fills.length === 0) return { path: plan.path, written: false, backup: null, fills: [] };

  const readFile = input.readFile ?? defaultReadFile;
  const document = documentOf(plan.path, readFile).value;
  const commands: Record<string, unknown> = { ...commandsOf(document, plan.path) };
  for (const fill of plan.fills) {
    const current = routeOf(commands, fill.command, plan.path);
    const next: Record<string, unknown> = { ...current };
    for (const key of fill.keys) next[key] = fill.route[key];
    commands[fill.command] = next;
  }

  const backup = existsSync(plan.path) ? `${plan.path}.bak-${new Date().toISOString().replace(/[:.]/gu, "-")}` : null;
  if (backup !== null) copyFileSync(plan.path, backup);
  mkdirSync(dirname(plan.path), { recursive: true });
  writeFileSync(plan.path, stringifyJsoncValue({ ...document, commands }));

  return { path: plan.path, written: true, backup, fills: plan.fills };
}

/** The line the operator reads before the confirmation. */
export function renderCommandRoutePlan(plan: CommandRoutePlan): string {
  const label = (command: string) =>
    command === RELAY_TIER_COMMANDS.cheap ? "cheap" : command === RELAY_TIER_COMMANDS.strong ? "strong" : command;
  const lines = [`relay tier routes — ${plan.path}`];
  for (const fill of plan.fills) {
    const chain = (fill.route.model as readonly string[] | undefined)?.join(" → ") ?? "inherit";
    lines.push(`  ${fill.command} (${label(fill.command)}): fill ${fill.keys.join(", ")} → ${chain} · thinking ${fill.route.thinking ?? "inherit"}`);
  }
  for (const row of plan.kept) {
    lines.push(`  ${row.command} (${label(row.command)}): keep your ${row.key} from the ${row.scope} config`);
  }
  return lines.join("\n");
}

// ── The command handler ───────────────────────────────────────────────────

export const COMMAND_ROUTES_COMMAND = "nan-command-routes";

/** What the handler needs from its host; the two impure seams are injectable. */
export interface CommandRoutesHandlerDeps {
  /** The host's agent directory; defaults to Pi's own. */
  agentDir?: string;
  /** The config loader; defaults to the main package's. */
  loadConfig?: (input: { agentDir: string; cwd: string; projectTrusted: boolean }) => LoadedConfig;
  plan?: typeof planCommandRouteMaterialization;
  apply?: typeof applyCommandRouteMaterialization;
}

export interface CommandRoutesHostContext {
  readonly cwd: string;
  isProjectTrusted(): boolean;
  readonly ui: {
    notify(message: string, kind?: "info" | "warning" | "error"): void;
    confirm(title: string, message: string, opts?: unknown): Promise<boolean>;
  };
}

function presetProfileInput(config: EffectiveConfig): string | readonly string[] | undefined {
  return config.presetProfile;
}

export function createCommandRoutesHandler(
  deps: CommandRoutesHandlerDeps = {},
): (args: string, ctx: CommandRoutesHostContext) => Promise<void> {
  const load = deps.loadConfig ?? loadConfig;
  const plan = deps.plan ?? planCommandRouteMaterialization;
  const apply = deps.apply ?? applyCommandRouteMaterialization;
  const agentDir = deps.agentDir ?? getAgentDir();

  return async (_args, ctx) => {
    if (!ctx.isProjectTrusted()) {
      ctx.ui.notify(
        `/${COMMAND_ROUTES_COMMAND} — the project config is not writable while the project is untrusted; trust the project, then run the command again.`,
        "warning",
      );
      return;
    }
    const loaded = load({ agentDir, cwd: ctx.cwd, projectTrusted: true });
    if (!loaded.ok) {
      ctx.ui.notify(
        `/${COMMAND_ROUTES_COMMAND} — the config did not load; nothing was written.\n${loaded.problems
          .map((problem) => `  ${problem.scope} ${problem.path}: ${problem.message}`)
          .join("\n")}`,
        "error",
      );
      return;
    }

    const input: CommandRouteInput = {
      cwd: ctx.cwd,
      agentDir,
      projectTrusted: true,
      profile: presetProfileInput(loaded.config),
      tierRouting: loaded.config.tierRouting,
    };
    let planned: CommandRoutePlan;
    try {
      planned = plan(input);
    } catch (error) {
      ctx.ui.notify(`/${COMMAND_ROUTES_COMMAND} — ${error instanceof Error ? error.message : String(error)}`, "error");
      return;
    }

    ctx.ui.notify(renderCommandRoutePlan(planned), "info");
    if (planned.fills.length === 0) {
      ctx.ui.notify(`/${COMMAND_ROUTES_COMMAND} — nothing to write: every key the preset declares already has a value.`, "info");
      return;
    }

    const keys = planned.fills.reduce((count, fill) => count + fill.keys.length, 0);
    const accepted = await ctx.ui.confirm(
      `Write the relay tier routes?`,
      `${planned.path} — ${keys} key(s) filled from the preset; values you already wrote are kept.`,
      "permission",
    );
    if (!accepted) {
      ctx.ui.notify(`/${COMMAND_ROUTES_COMMAND} — nothing was written.`, "info");
      return;
    }

    try {
      const receipt = apply(input);
      ctx.ui.notify(
        receipt.written
          ? `/${COMMAND_ROUTES_COMMAND} — wrote ${receipt.path} (${receipt.fills.length} route(s)${receipt.backup === null ? "" : `, backup ${receipt.backup}`}).`
          : `/${COMMAND_ROUTES_COMMAND} — nothing was written: the routes were complete.`,
        "info",
      );
    } catch (error) {
      ctx.ui.notify(`/${COMMAND_ROUTES_COMMAND} — nothing was written: ${error instanceof Error ? error.message : String(error)}`, "error");
    }
  };
}
