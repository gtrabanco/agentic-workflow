// src/settings/console.ts
// `/agentic-workflow-settings` (SPEC S4, S11, AC10, D-P8).
//
// The console edits **one file at a time** but always opens on the **merged**
// view, because "what will this command actually run on?" is the only question an
// operator has, and the answer depends on both scopes. Two rules keep it honest:
// a scope whose file does not parse cannot be overwritten (that file is evidence
// the operator must fix, not noise to clobber), and the project scope is refused
// while the project is untrusted — the same gate the loader applies (AC13).
//
// P5 (feature 63): the flow is scope → profile → routes. Every command operates
// on the active profile's route (for "default" this is top-level; for a named
// profile it is `profiles.<name>`). The profile defaults to "default", so
// existing tests that never answer a profile prompt keep working unchanged.

import { dirname } from "node:path";

import { materializeConfig } from "@gtrabanco/agentic-workflow/config/materialize";

import { loadConfig, configFilePaths } from "@gtrabanco/pi-core/config/load";
import type { ConfigProblem } from "@gtrabanco/pi-core/config/types";
import type { StateFlowConfig } from "@gtrabanco/pi-core/config/types";

import { effectiveRoute } from "@gtrabanco/pi-core/config/merge";
import { parseConfigFile, parseModelReference } from "@gtrabanco/pi-core/config/schema";
import { MAX_MODEL_CHAIN, SETTLE_POLICIES, STATE_FLOW_MISSING_POLICIES, THINKING_LEVELS, UNAVAILABLE_ROUTE_POLICIES } from "@gtrabanco/pi-core/config/types";
import type { RoutingControls, SettingsUi } from "@gtrabanco/pi-core/routing/types";
import type { ConfigFile, ModelRef, ModelSetting, ProfileFile, Route, RouteFile, SettlePolicy, ThinkingSetting, UnavailableRoutePolicy } from "@gtrabanco/pi-core/config/types";

import { renderMergedConfig, routePath, DEFAULT_ROUTE } from "./view.js";
import { applyConfigEdits } from "./jsonc-write.js";
import { SELECT_OPTION_LIMIT, pagedSelect, providerOf } from "./picker.js";
import { getEmbedProfiles, getProviderPresets, resolvePresetEntry } from "@gtrabanco/pi-core/config/presets";
import type { EmbedProfileEntry } from "@gtrabanco/pi-core/config/embed-profile";
import {
  EmbedProfileRefusal,
  applyEmbedProfile,
  planEmbedProfile,
  renderEmbedProfileReport,
} from "@gtrabanco/pi-core/config/embed-profile";

export interface SettingsDeps {
  ui: SettingsUi;
  agentDir: string;
  cwd: string;
  projectTrusted: boolean;
  /** Routed command names — what the operator may attach an override to. */
  commands: readonly string[];
  /** `provider/modelId` references from the live registry, when one is reachable. */
  models?: readonly string[];
  readFile(path: string): string | null;
  writeFile(path: string, text: string): void;
  /**
   * The router's live state, when the console was opened from a session that owns
   * one. A routed turn that never settled — Pi starts it inside an action that
   * swallows failures — leaves the latch held with no `agent_settled` coming, and
   * every later command refuses. The operator needs a way out that is not
   * "restart Pi", and the console is the only surface with room to explain it.
   */
  routing?: RoutingControls;
  /**
   * The materialization engine, injectable for a test. The default is the
   * crate's own `config default` engine, so the console and the CLI share one
   * implementation, one backup rule and one extension coverage.
   */
  materializeDefaults?: (options: { projectDir: string; globalDir: string; scope: "both"; backup: true }) => MaterializeReceipt;
}

/**
 * The console's dialog seam with its own intent stated (issue #752 S3): every
 * dialog reports `question` — what a settings prompt actually waits for —
 * unless the call says otherwise, and the calls that authorize a write or
 * destroy a draft pass `permission` explicitly. Nothing is left to the host's
 * default, so a future default change cannot silently reclassify a prompt.
 */
function questionFirst(ui: SettingsUi): SettingsUi {
  return {
    ...ui,
    select: (title, options, blockedKind = "question") => ui.select(title, options, blockedKind),
    input: (title, placeholder, blockedKind = "question") => ui.input(title, placeholder, blockedKind),
    confirm: (title, message, blockedKind = "question") => ui.confirm(title, message, blockedKind),
  };
}

interface MaterializeReceipt {
  contract: string;
  scope: string;
  files: {
    scope: string;
    file: string;
    path: string;
    existed: boolean;
    written: boolean;
    backup: string | null;
    materialized: string[];
    removed: string[];
  }[];
}

export type ConsoleOutcome =
  | { status: "saved"; scope: "global" | "project"; path: string; file: ConfigFile }
  | { status: "cancelled"; edited: boolean };

/** The console's questions. `test/settings-console.test.mjs` drives the flow
 * through these strings, so renaming one fails the tests that use it rather than
 * silently re-sequencing them. */
export const prompts = {
  scope: "Which file should the console edit?",
  menu: "What do you want to change?",
  inFlight: (command: string): string => `a routed /${command} is still held`,
  undoInFlight: "Undo a routing that never started",
  undone: "The routing was undone and the session put back.",
  command: "Which command?",
  policyChoice: "What should happen when a configured model is unavailable?",
  settleChoice: "What should happen after a routed command settles?",
  saveTo: (path: string): string => `Save the draft to ${path}?`,
  discard: "Discard the draft?",
  setDefaultRoute: "Set the default route",
  setOverride: "Set a command override",
  clearOverride: "Clear a command override",
  bulkApply: "Apply one route to several commands",
  bulkClear: "Clear several overrides",
  switchProfile: "Switch the profile being edited",
  rotateProfile: "Rotate the active profile",
  clearDemotion: "Clear the active profile demotion",
  demotionCleared: "The profile demotion was cleared.",
  demotionClearFailed: "The profile demotion could not be cleared — the state file was not writable.",
  toggleRecommended: "Toggle recommended models",
  toggleProfilePersist: "Toggle profile demotion persistence",
  profile: "Which profile?",
  newProfile: "Name the new profile",
  profileBuiltIn: (name: string): string => `The "${name}" profile is built into the package and cannot be edited — create a profile to override it.`,
  profileNamed: (name: string): string => `Editing profile "${name}"`,
  addAnother: "Add another?",
  policy: "Set the unavailable-route policy",
  settle: "Set the post-command model keep/restore policy",
  stateFlow: "State Flow (execution-state mode)",
  stateFlowAction: "What should change in State Flow?",
  stateFlowToggle: "Toggle the enabled switch",
  stateFlowAllowlistAdd: "Add a command to the allowlist",
  stateFlowAllowlistRemove: "Remove a command from the allowlist",
  stateFlowMissing: "Set the missing-backend policy",
  stateFlowMissingChoice: "What should a command do when the state-flow backend is missing?",
  stateFlowDone: "Done with State Flow",
  stateFlowStatus: (sf: StateFlowConfig): string =>
    `stateFlow: enabled=${sf.enabled} · backend=${sf.backend} · allowlist=[${sf.commands.join(", ")}] · onBackendMissing=${sf.onBackendMissing}`,
  stateFlowAllowlistNotEmpty: "The allowlist cannot be emptied — that would disable state-mode for every command. Remove entries only while at least one remains.",
  save: "Save",
  cancel: "Cancel",
  model: (target: string): string => `Model for ${target}?`,
  modelPicked: (target: string): string => `Which model for ${target}?`,
  modelProvider: (target: string): string => `Provider for ${target}?`,
  thinking: (target: string): string => `Thinking level for ${target}?`,
  fields: "Which fields should change?",
  fieldsBoth: "model and thinking",
  fieldsModel: "model only",
  fieldsThinking: "thinking only",
  chainAction: (target: string): string => `Model chain for ${target}?`,
  chainAppend: "Add a fallback",
  chainRemoveLast: "Remove the last",
  chainDone: "Done",
  embedProfile: "Doc index embedding profile",
  embedProfileProvider: "Which preset's embedding profile?",
  embedProfileConfirm: "Write the preset's embedding profile into .agentic-workflow/index.json?",
  materialize: "Materialize default values into the config files",
  materializeConfirm: "Materialize the explicit defaults now?",
  materializeConfirmDetail: "The existing files are copied to <file>.bak-<timestamp> before anything changes.",
  materializeExplanation: (projectDir: string, globalDir: string): string =>
    [
      "This writes every declared config option explicitly, with its shipped default and a comment that documents it.",
      `Directories: ${projectDir} (project) and ${globalDir} (global) — every config file there, and a missing one is created.`,
      "Values you already set are preserved exactly — only options you left undefined gain their default.",
      "A key the schema no longer declares is dropped, after the existing file is copied to <file>.bak-<timestamp>.",
      "The existing file is backed up first; this console has no opt-out.",
    ].join("\n"),
  // The refusal names the operation, never a launcher: pi resolves and spawns the
  // runner itself, and the invocation prose lives in the skills (issue #555).
  materializeUntrusted:
    "The project config (.pi/) is not writable while this project is untrusted — trust the project, then run the config materialization from this console (or the crate's own `config default --scope global` outside pi).",
  materializeDeclined: "Nothing was written.",
} as const;

const GLOBAL_LABEL = "Global";
const PROJECT_LABEL = "Project";
const TYPED = "Type another reference…";
const INHERIT = "inherit";

export async function runSettingsConsole(rawDeps: SettingsDeps): Promise<ConsoleOutcome> {
  // The seam is wrapped once, here, so no dialog in this console can inherit a
  // host default it did not declare (issue #752 S3).
  const deps: SettingsDeps = { ...rawDeps, ui: questionFirst(rawDeps.ui) };
  const paths = configFilePaths(deps.agentDir, deps.cwd);
  const merged = loadConfig({ agentDir: deps.agentDir, cwd: deps.cwd, projectTrusted: deps.projectTrusted, readFile: deps.readFile });
  const openingDemotion = deps.routing?.profileDemotion?.();
  deps.ui.notify(
    renderMergedConfig(
      merged,
      deps.commands,
      {
        providerAvailable: (provider) => (deps.models ?? []).some((m) => m.startsWith(`${provider}/`)),
        ...(openingDemotion ? { demotion: openingDemotion } : {}),
      },
    ).join("\n"),
    "info",
  );
  const opened = await openAScope(deps, paths.global, paths.project);
  if (!opened) return { status: "cancelled", edited: false };

  const { scope, path, original, text } = opened;
  let draft: ConfigFile = original;
  let active = "default";

  for (;;) {
    // Only offered while a turn actually holds the latch or a demotion exists:
    // an option that does nothing is how a console becomes noise.
    const activeDemotion = deps.routing?.profileDemotion?.();
    const choice = await deps.ui.select(prompts.menu, [
      prompts.switchProfile,
      prompts.setDefaultRoute,
      prompts.setOverride,
      prompts.clearOverride,
      prompts.bulkApply,
      prompts.bulkClear,
      prompts.rotateProfile,
      prompts.toggleRecommended,
      prompts.toggleProfilePersist,
      ...(activeDemotion ? [prompts.clearDemotion] : []),
      prompts.policy,
      prompts.settle,
      prompts.stateFlow,
      prompts.embedProfile,
      prompts.materialize,
      ...(deps.routing?.inFlight() ? [prompts.undoInFlight] : []),
      prompts.save,
      prompts.cancel,
    ]);
    if (choice === prompts.undoInFlight) {
      const undone = (await deps.routing?.undoInFlight()) ?? false;
      deps.ui.notify(undone ? prompts.undone : "Nothing was in flight.", undone ? "info" : "warning");
      continue;
    }
    if (choice === prompts.clearDemotion) {
      const cleared = deps.routing?.clearProfileDemotion?.() ?? false;
      deps.ui.notify(cleared ? prompts.demotionCleared : prompts.demotionClearFailed, cleared ? "info" : "warning");
      continue;
    }
    if (choice === undefined || choice === prompts.cancel) {
      return { status: "cancelled", edited: dirty(draft, original) ? await discard(deps.ui) : false };
    }

    // Profile: switch to another profile (scope → profile → routes)
    if (choice === prompts.switchProfile) {
      const picked = await pickProfile(deps, draft, { allowNew: true });
      if (picked === undefined) continue;
      // P5: a preset-contributed profile cannot be edited — create a profile
      // to override it (issue #388: the rule generalizes to every preset).
      if (resolvePresetEntry(picked) !== undefined && draft.profiles?.[picked] === undefined) {
        deps.ui.notify(prompts.profileBuiltIn(picked), "warning");
        continue;
      }
      if (picked !== "default" && !Object.prototype.hasOwnProperty.call(draft.profiles ?? {}, picked)) {
        draft = { ...draft, profiles: { ...(draft.profiles ?? {}), [picked]: {} } };
      }
      active = picked;
      deps.ui.notify(prompts.profileNamed(active), "info");
      continue;
    }

    // Rotate: move a profile to the front of profileOrder, clear demotion
    if (choice === prompts.rotateProfile) {
      const picked = await pickProfile(deps, draft, { allowNew: false });
      if (picked === undefined) continue;
      const base = draft.profileOrder && draft.profileOrder.length > 0 ? draft.profileOrder : ["default"];
      draft = { ...draft, profileOrder: [picked, ...base.filter((n) => n !== picked)] };
      deps.routing?.clearProfileDemotion?.();
      continue;
    }

    // Toggle recommended models
    if (choice === prompts.toggleRecommended) {
      const current = draft.recommendedModels ?? merged.config.recommendedModels;
      draft = { ...draft, recommendedModels: !current };
      continue;
    }

    if (choice === prompts.toggleProfilePersist) {
      const current = draft.profileFallback?.persist ?? merged.config.profileFallback.persist;
      draft = { ...draft, profileFallback: { ...(draft.profileFallback ?? {}), persist: !current } };
      continue;
    }

    // Set default route on the active profile
    if (choice === prompts.setDefaultRoute) {
      const target = active === "default" ? DEFAULT_ROUTE : `profile ${active} default`;
      const routeFile = active === "default"
        ? (draft.default ?? {})
        : (draft.profiles?.[active]?.default ?? {});
      const currentRoute: Route = {
        model: routeFile.model ?? "inherit",
        thinking: routeFile.thinking ?? "inherit",
      };
      const edited = await editRoute(deps, target, currentRoute);
      if (edited) {
        if (active === "default") {
          draft = { ...draft, default: edited };
        } else {
          draft = {
            ...draft,
            profiles: { ...(draft.profiles ?? {}), [active]: { ...(draft.profiles?.[active] ?? {}), default: edited } },
          };
        }
      }
      continue;
    }

    // Set override on active profile's commands
    if (choice === prompts.setOverride) {
      // Use the full command registry so operators can add new overrides (AC4/OB-3).
      const cmdNames = [...new Set([...deps.commands, ...Object.keys(draft.commands ?? {})])];
      const name = await pickCommand(deps, cmdNames);
      if (name === undefined) continue;
      // The initial value comes from the merged config so the picker shows the
      // value in force, matching the original `currentFor(name)` behavior.
      const effective = effectiveRoute(merged.config, name);
      const routeFile = active === "default"
        ? (draft.commands?.[name] ?? {})
        : (draft.profiles?.[active]?.commands?.[name] ?? {});
      const currentRoute: Route = {
        model: typeof routeFile?.model !== "undefined" ? routeFile.model : effective.model,
        thinking: typeof routeFile?.thinking !== "undefined" ? routeFile.thinking : effective.thinking,
      };
      const route = await editRoute(deps, name, currentRoute);
      if (route) {
        if (active === "default") {
          draft = { ...draft, commands: { ...draft.commands, [name]: route } };
        } else {
          draft = {
            ...draft,
            profiles: {
              ...(draft.profiles ?? {}),
              [active]: { ...(draft.profiles?.[active] ?? {}), commands: { ...(draft.profiles?.[active]?.commands ?? {}), [name]: route } },
            },
          };
        }
      }
      continue;
    }

    // Clear override on active profile's commands
    if (choice === prompts.clearOverride) {
      const cmdNames = Object.keys(profileOf(draft, active).commands ?? {});
      const name = await pickCommand(deps, cmdNames);
      if (name === undefined) continue;
      if (active === "default") {
        const rest = { ...draft.commands };
        delete rest[name];
        draft = { ...draft, commands: rest };
      } else {
        const profile = draft.profiles?.[active] ?? {};
        const rest = { ...(profile.commands ?? {}) };
        delete rest[name];
        draft = { ...draft, profiles: { ...(draft.profiles ?? {}), [active]: { ...profile, commands: rest } } };
      }
      continue;
    }

    // Bulk apply on active profile's commands
    if (choice === prompts.bulkApply) {
      // Use the full command registry so operators can apply to new commands (AC4/OB-3).
      const cmdNames = [...new Set([...deps.commands, ...Object.keys(draft.commands ?? {})])];
      const selected = await pickCommandsMulti(deps, cmdNames);
      if (selected === undefined || selected.length === 0) continue;
      const routeFile = active === "default"
        ? (draft.commands?.[selected[0]] ?? {})
        : (draft.profiles?.[active]?.commands?.[selected[0]] ?? {});
      const currentRoute: Route = {
        model: (routeFile as RouteFile).model ?? "inherit",
        thinking: (routeFile as RouteFile).thinking ?? "inherit",
      };
      const route = await editRoute(deps, selected[0], currentRoute);
      if (route === undefined) continue;
      if (active === "default") {
        const nextCommands = { ...draft.commands };
        for (const name of selected) {
          nextCommands[name] = route;
          warnMissingModel(deps, name, route.model ?? INHERIT);
        }
        draft = { ...draft, commands: nextCommands };
      } else {
        const profile = draft.profiles?.[active] ?? {};
        const nextCommands = { ...profile.commands };
        for (const name of selected) {
          nextCommands[name] = route;
          warnMissingModel(deps, name, route.model ?? INHERIT);
        }
        draft = { ...draft, profiles: { ...(draft.profiles ?? {}), [active]: { ...profile, commands: nextCommands } } };
      }
      continue;
    }

    // Bulk clear on active profile's commands
    if (choice === prompts.bulkClear) {
      const cmdNames = Object.keys(profileOf(draft, active).commands ?? {});
      const names = await pickCommandsMulti(deps, cmdNames);
      if (names === undefined || names.length === 0) continue;
      if (active === "default") {
        const rest = { ...draft.commands };
        for (const name of names) delete rest[name];
        draft = { ...draft, commands: rest };
      } else {
        const profile = draft.profiles?.[active] ?? {};
        const rest = { ...(profile.commands ?? {}) };
        for (const name of names) delete rest[name];
        draft = { ...draft, profiles: { ...(draft.profiles ?? {}), [active]: { ...profile, commands: rest } } };
      }
      continue;
    }

    if (choice === prompts.policy) {
      const picked = await deps.ui.select(prompts.policyChoice, [...UNAVAILABLE_ROUTE_POLICIES]);
      if (isPolicy(picked)) draft = { ...draft, onUnavailableRoute: picked };
      continue;
    }
    if (choice === prompts.settle) {
      const picked = await deps.ui.select(prompts.settleChoice, [...SETTLE_POLICIES]);
      if (isSettle(picked)) draft = { ...draft, onSettle: picked };
      continue;
    }
    if (choice === prompts.stateFlow) {
      draft = await editStateFlow(deps, draft, merged.config.stateFlow);
      continue;
    }
    // Issue #541: the doc-index embedding profile. A different file (the crate's
    // committed `index.json`) with its own consent question — never part of this
    // console's draft, so a materialization can be declined without touching the
    // unified config and vice versa.
    if (choice === prompts.embedProfile) {
      await editEmbedProfile(deps);
      continue;
    }
    // Issue #600: the same engine as `config default`, both scopes, a backup
    // always. It is not part of the draft: declining leaves the draft untouched.
    if (choice === prompts.materialize) {
      await materializeDefaults(deps);
      continue;
    }
    if (choice === prompts.save) {
      const saved = await saveScope(deps, scope, path, draft, merged, text);
      if (saved) return { status: "saved", scope, path, file: clean(draft) };
      continue;
    }
    deps.ui.notify(`Unknown choice: ${String(choice)}`, "warning");
  }
}

/**
 * Ask for a scope until one can be edited: an untrusted project is refused
 * without being read, and a scope whose file does not parse is refused so the
 * operator's own file survives (AC10, AC13).
 */

// ---------------------------------------------------------------------------
// Profile helpers (P5, feature 63)
// ---------------------------------------------------------------------------

/** The profile file for a named profile or the default. */
function profileOf(draft: ConfigFile, name: string): ProfileFile {
  if (name === "default") return { ...(draft.default ? { default: draft.default } : {}), ...(draft.commands ? { commands: draft.commands } : {}) };
  return draft.profiles?.[name] ?? {};
}

/**
 * Pick a profile from the list. `allowNew` adds "Name the new profile" to the
 * options; the input must match a lowercase slug pattern.
 */
async function pickProfile(deps: SettingsDeps, draft: ConfigFile, { allowNew }: { allowNew: boolean }): Promise<string | undefined> {
  const names = ["default", ...Object.keys(draft.profiles ?? {}).filter((n) => n !== "default")];
  // Every registered preset's provider is always listed (contributed profile,
  // unless user-defined — issue #388).
  for (const preset of getProviderPresets()) {
    if (!names.includes(preset.provider)) names.push(preset.provider);
    // Amendment 2: a catalog preset also lists each profile entry it carries,
    // under its chain name.
    for (const profile of preset.profiles ?? []) {
      const compound = `${preset.provider}.${profile}`;
      if (!names.includes(compound)) names.push(compound);
    }
  }
  const options = allowNew ? [...names, prompts.newProfile] : names;
  const picked = await pagedSelect((title, list) => deps.ui.select(title, list), prompts.profile, options);
  if (picked === undefined) return undefined;
  if (picked === prompts.newProfile) {
    const name = await deps.ui.input(prompts.newProfile, "lowercase slug");
    if (name === undefined || !/^[a-z0-9][a-z0-9._-]*$/u.test(name.trim())) {
      deps.ui.notify("Rejected: a profile name must be a lowercase slug.", "error");
      return undefined;
    }
    return name.trim();
  }
  return picked;
}

/** A validation dead-end refuses instead of looping (issue #493 S6): after
 *  this many consecutive refused opens the console surfaces a refusal and
 *  cancels — an operator can always close the dialog, but a scripted or stuck
 *  loop must end in a named refusal, never in unbounded allocation. */
const MAX_OPEN_REASKS = 3;

async function openAScope(
  deps: SettingsDeps,
  globalPath: string,
  projectPath: string,
): Promise<{ scope: "global" | "project"; path: string; original: ConfigFile; text: string | null } | undefined> {
  let refused = 0;
  for (;;) {
    const label = await deps.ui.select(prompts.scope, [GLOBAL_LABEL, PROJECT_LABEL]);
    if (!label) return undefined;
    const scope = label === PROJECT_LABEL ? "project" : "global";
    const path = scope === "project" ? projectPath : globalPath;

    if (scope === "project" && !deps.projectTrusted) {
      deps.ui.notify(
        `${path} is not editable while this project is untrusted — trust the project, or edit the global file instead.`,
        "warning",
      );
    } else {
      const text = deps.readFile(path);
      if (text === null) return { scope, path, original: {}, text: null };
      const parsed = parseFile(text, scope, path);
      if (parsed.problems.length === 0) return { scope, path, original: parsed.file, text };
      deps.ui.notify(
        [`Nothing can be saved over an invalid ${scope} file (${path}):`, ...describe(parsed.problems)].join("\n"),
        "error",
      );
    }
    refused += 1;
    if (refused >= MAX_OPEN_REASKS) {
      deps.ui.notify(
        `Stopped: opening ${path} was refused ${refused} times — fix the file (or pick the other scope) and run the console again.`,
        "error",
      );
      return undefined;
    }
  }
}

/** Ask for a model and a thinking level; `undefined` means nothing changed. */
async function editRoute(deps: SettingsDeps, target: string, current: Route): Promise<RouteFile | undefined> {
  const fields = await askFields(deps);
  if (fields === undefined) return undefined; // nothing marked — the route is left untouched (OB-3)

  // Start from the value in force so only the marked field is replaced; the other
  // keeps its merged value (AC4: changing only model asks no thinking question).
  const route: RouteFile = {
    ...(current.model !== undefined ? { model: current.model } : {}),
    ...(current.thinking !== undefined ? { thinking: current.thinking } : {}),
  };
  if (fields.model) {
    const model = await askModel(deps, target, current.model);
    if (model === undefined) return undefined;
    route.model = model;
  }
  if (fields.thinking) {
    const thinking = await askThinking(deps, target, current.thinking);
    if (thinking === undefined) return undefined;
    route.thinking = thinking;
  }
  return route;
}

/** Which fields the operator wants to change; `undefined` means none (leave untouched). */
async function askFields(deps: SettingsDeps): Promise<{ model: boolean; thinking: boolean } | undefined> {
  const choice = await deps.ui.select(prompts.fields, [prompts.fieldsBoth, prompts.fieldsModel, prompts.fieldsThinking]);
  if (choice === prompts.fieldsBoth) return { model: true, thinking: true };
  if (choice === prompts.fieldsModel) return { model: true, thinking: false };
  if (choice === prompts.fieldsThinking) return { model: false, thinking: true };
  return undefined;
}

/** Ask for one model entry; `undefined` means cancelled/skipped, `"inherit"` means the whole-route setting. */
async function pickModelEntry(deps: SettingsDeps, target: string, current?: ModelSetting): Promise<"inherit" | ModelRef | undefined> {
  const models = deps.models ?? [];
  let answer: string | undefined;
  if (models.length > SELECT_OPTION_LIMIT - 1) {
    // Over the cap: TYPED occupies one dialog slot, so 24 models + TYPED would
    // still crash (Decision 1). The issue's provider-first two-step keeps every
    // dialog bounded in every UI mode (Decision 3).
    answer = await askModelOverCap(deps, target, models, current);
  } else if (typeof deps.ui.pick === "function" && models.length > 0) {
    // Rich seam: filterable, windowed, preselected to the value in force (OB-1).
    const picked = await deps.ui.pick(prompts.modelPicked(target), [...models, TYPED], {
      initial: typeof current === "string" ? current : undefined,
    });
    answer = typeof picked === "string" ? picked : undefined;
    if (answer === TYPED || answer === undefined) answer = await deps.ui.input(prompts.model(target), "provider/modelId or inherit");
  } else if (models.length > 0) {
    answer = await deps.ui.select(prompts.modelPicked(target), [...models, TYPED]);
    if (answer === TYPED || answer === undefined) answer = await deps.ui.input(prompts.model(target), "provider/modelId or inherit");
  } else {
    answer = await deps.ui.input(prompts.model(target), "provider/modelId or inherit");
  }
  if (answer === undefined) return undefined;

  const value = answer.trim();
  if (value === INHERIT) return INHERIT;
  const parts = parseModelReference(value);
  if (!parts) {
    // Rejected in the operator's terms and in the schema's: the value, and the
    // field path the loader would name for the same mistake in a file (AC5).
    deps.ui.notify(
      `Rejected: model must be "provider/modelId" or "inherit" — nothing was changed (${routePath(target)}.model).`,
      "error",
    );
    return undefined;
  }
  return `${parts.provider}/${parts.id}`;
}

/**
 * The provider-first two-step the issue prescribes when the live registry exceeds
 * the single-dialog cap (PE-003, PE-014). Unique providers (prefix before the
 * first `/`, `localeCompare`-sorted) come first — through the rich picker while
 * it fits, `pagedSelect` otherwise — then that provider's models in registry
 * order. "Type another reference…" is the trailing entry of every dialog and
 * still reaches the text input, so a pick-less UI completes the flow (OB-12).
 */
async function askModelOverCap(
  deps: SettingsDeps,
  target: string,
  models: readonly string[],
  current?: ModelSetting,
): Promise<string | undefined> {
  const currentProvider = typeof current === "string" ? providerOf(current) : undefined;
  const providers = [...new Set(models.map((model) => providerOf(model)))].sort((a, b) => a.localeCompare(b));

  const provider = await askProvider(deps, target, providers, currentProvider);
  if (provider === TYPED || provider === undefined) {
    return await deps.ui.input(prompts.model(target), "provider/modelId or inherit");
  }
  const providerModels = models.filter((model) => providerOf(model) === provider);
  const picked = await askModelWithinProvider(deps, target, providerModels, provider, current);
  if (picked === TYPED || picked === undefined) {
    return await deps.ui.input(prompts.model(target), "provider/modelId or inherit");
  }
  return picked;
}

/**
 * Ask which provider. The rich picker handles it while `providers + TYPED` fits
 * the cap (preselected to the value in force's provider); over the cap — Pi
 * imposes no provider ceiling, so a > 24-provider registry is real (PE-014) —
 * the dialog pages instead of crashing.
 */
async function askProvider(
  deps: SettingsDeps,
  target: string,
  providers: readonly string[],
  currentProvider?: string,
): Promise<string | undefined> {
  const title = prompts.modelProvider(target);
  if (typeof deps.ui.pick === "function" && providers.length + 1 <= SELECT_OPTION_LIMIT) {
    const picked = await deps.ui.pick(title, [...providers, TYPED], {
      ...(currentProvider !== undefined ? { initial: currentProvider } : {}),
    });
    return typeof picked === "string" ? picked : undefined;
  }
  return pagedSelect((selectTitle, options) => deps.ui.select(selectTitle, options), title, providers, { trailing: TYPED });
}

/**
 * Ask the model within one provider. The rich picker handles it while `models +
 * TYPED` fits the cap (preselected only when the value in force belongs to this
 * provider); over the cap the dialog pages.
 */
async function askModelWithinProvider(
  deps: SettingsDeps,
  target: string,
  models: readonly string[],
  provider: string,
  current?: ModelSetting,
): Promise<string | undefined> {
  const title = prompts.modelPicked(target);
  if (typeof deps.ui.pick === "function" && models.length + 1 <= SELECT_OPTION_LIMIT) {
    const initial = typeof current === "string" && providerOf(current) === provider ? current : undefined;
    const picked = await deps.ui.pick(title, [...models, TYPED], {
      ...(initial !== undefined ? { initial } : {}),
    });
    return typeof picked === "string" ? picked : undefined;
  }
  return pagedSelect((selectTitle, options) => deps.ui.select(selectTitle, options), title, models, { trailing: TYPED });
}

/** Ask for a model; a lone reference is returned as-is, several references are returned as an ordered chain. */
async function askModel(deps: SettingsDeps, target: string, current?: ModelSetting): Promise<ModelSetting | undefined> {
  // The value in force (OB-3). For a route whose model is already a chain, seed
  // the builder with the current references so the operator sees and edits the
  // chain instead of rebuilding it blind (OB-17 / F2, amendment A1). Fresh and
  // single-string editing keep the existing flow: the picker is preselected to
  // the string value in force.
  const seed: ModelRef[] = Array.isArray(current) ? [...current] : [];

  if (seed.length > 0) {
    // Already a chain: label the current chain, then let the operator append,
    // trim, or keep it. Done with no change leaves the chain byte-identical.
    deps.ui.notify(`Current ${target} model chain: ${seed.join(" → ")}`, "info");
    return buildModelChain(deps, target, [...seed]);
  }

  const first = await pickModelEntry(deps, target, typeof current === "string" ? current : undefined);
  if (first === undefined) return undefined;
  if (first === INHERIT) return INHERIT;

  return buildModelChain(deps, target, [first]);
}

/** Drive the ordered chain builder over the given starting chain; a single entry collapses to a bare reference. */
async function buildModelChain(deps: SettingsDeps, target: string, chain: ModelRef[]): Promise<ModelSetting | undefined> {
  for (;;) {
    const atCap = chain.length >= MAX_MODEL_CHAIN;
    if (atCap) {
      deps.ui.notify(
        `A model chain is capped at ${MAX_MODEL_CHAIN} references — remove the last to make room (${routePath(target)}.model).`,
        "info",
      );
    }
    const action = await deps.ui.select(prompts.chainAction(target), [
      ...(atCap ? [] : [prompts.chainAppend]),
      prompts.chainRemoveLast,
      prompts.chainDone,
    ]);
    if (action === prompts.chainAppend) {
      const next = await pickModelEntry(deps, target);
      if (next === undefined) continue;
      if (next === INHERIT) {
        deps.ui.notify(
          `Only "provider/modelId" references can be chain entries; "inherit" is a whole-route setting (${routePath(target)}.model).`,
          "error",
        );
        continue;
      }
      chain.push(next);
    } else if (action === prompts.chainRemoveLast) {
      if (chain.length > 1) chain.pop();
    } else {
      break;
    }
  }
  return chain.length === 1 ? chain[0] : chain;
}

async function askThinking(deps: SettingsDeps, target: string, current?: ThinkingSetting): Promise<ThinkingSetting | undefined> {
  const options = [...THINKING_LEVELS, INHERIT];
  let answer: string | undefined;
  if (typeof deps.ui.pick === "function") {
    const picked = await deps.ui.pick(prompts.thinking(target), options, {
      initial: typeof current === "string" ? current : undefined,
    });
    answer = typeof picked === "string" ? picked : undefined;
  } else {
    answer = await deps.ui.select(prompts.thinking(target), options);
  }
  if (answer === undefined) return undefined;
  if (answer === INHERIT || isThinkingLevel(answer)) return answer;
  deps.ui.notify(`Rejected: thinking must be one of ${THINKING_LEVELS.join(", ")}, or "inherit" (${routePath(target)}.thinking).`, "error");
  return undefined;
}

async function pickCommand(deps: SettingsDeps, options: readonly string[]): Promise<string | undefined> {
  if (options.length === 0) {
    deps.ui.notify("There is no command to pick here.", "warning");
    return undefined;
  }
  const sorted = [...options].sort((a, b) => a.localeCompare(b));
  return pagedSelect((title, list) => deps.ui.select(title, list), prompts.command, sorted);
}

/** Multi-select command picker over the seam's `multiple` mode; a non-rich UI falls back to repeated single selects. */
async function pickCommandsMulti(deps: SettingsDeps, options: readonly string[]): Promise<readonly string[] | undefined> {
  if (options.length === 0) {
    deps.ui.notify("There is no command to pick here.", "warning");
    return undefined;
  }
  const sorted = [...options].sort((a, b) => a.localeCompare(b));
  if (typeof deps.ui.pick === "function") {
    const picked = await deps.ui.pick(prompts.command, sorted, { multiple: true });
    if (picked === undefined) return undefined;
    return typeof picked === "string" ? [picked] : picked;
  }
  // Non-rich fallback: repeatedly select one candidate until the operator stops.
  const chosen: string[] = [];
  for (;;) {
    const remaining = sorted.filter((option) => !chosen.includes(option));
    if (remaining.length === 0) break;
    const picked = await pagedSelect((title, list) => deps.ui.select(title, list), prompts.command, remaining);
    if (picked === undefined) break;
    chosen.push(picked);
    if (!(await deps.ui.confirm(prompts.addAnother, `Picked ${chosen.join(", ")}.`))) break;
  }
  return chosen.length > 0 ? chosen : undefined;
}

/** Advisory per-command warning when a chosen reference is absent from the live registry (OB-4). */
function warnMissingModel(deps: SettingsDeps, target: string, model: ModelSetting): void {
  if (!deps.models || deps.models.length === 0) return;
  const refs = typeof model === "string" ? [model] : model;
  for (const ref of refs) {
    if (ref !== INHERIT && !deps.models.includes(ref)) {
      deps.ui.notify(
        `/${target}: ${ref} is not in the live model registry — dispatch will decide availability when the route runs.`,
        "warning",
      );
    }
  }
}

async function saveScope(
  deps: SettingsDeps,
  scope: "global" | "project",
  path: string,
  draft: ConfigFile,
  merged: { config: { recommendedModels: boolean } },
  /** The bytes the console opened: the save edits them instead of re-serializing (issue #521 S7). */
  original: string | null,
): Promise<boolean> {
  const file = clean(draft);
  // P5: materialize recommendedModels when a registered preset's provider is
  // available but the key is absent — the save writes the effective value (AC11).
  const presetAvailable = getProviderPresets().some((preset) =>
    (deps.models ?? []).some((m) => m.startsWith(`${preset.provider}/`)),
  );
  if (file.recommendedModels === undefined && presetAvailable) {
    file.recommendedModels = merged.config.recommendedModels;
  }
  const text = applyConfigEdits(original, file);
  const problems = problemsFor(file, scope, path);
  if (problems.length > 0) {
    deps.ui.notify(["Nothing saved — the draft is invalid:", ...describe(problems)].join("\n"), "error");
    return false;
  }
  if (!(await deps.ui.confirm(prompts.saveTo(path), describeRouting(file), "permission"))) {
    deps.ui.notify("Nothing saved.", "info");
    return false;
  }
  deps.writeFile(path, text);
  deps.ui.notify(`${scope === "project" ? "Project" : "Global"} routing saved to ${path}`, "info");
  return true;
}

/**
 * The State Flow submenu (issue #174): the effective status first, then the
 * three editable knobs. The allowlist edit works on the file draft but seeds
 * from the effective list, because the allowlist resolves whole — a file that
 * names only `enabled` already means "the shipped two-command allowlist".
 */
async function editStateFlow(deps: SettingsDeps, draft: ConfigFile, effective: StateFlowConfig): Promise<ConfigFile> {
  for (;;) {
    // The status line follows the draft: what the file declares overrides the
    // effective value field by field, so the operator sees the edit land.
    const fileStateFlow = draft.stateFlow ?? {};
    const shown: StateFlowConfig = {
      enabled: fileStateFlow.enabled ?? effective.enabled,
      backend: fileStateFlow.backend ?? effective.backend,
      commands: fileStateFlow.commands ?? effective.commands,
      stopOn: fileStateFlow.stopOn ?? effective.stopOn,
      onBackendMissing: fileStateFlow.onBackendMissing ?? effective.onBackendMissing,
    };
    deps.ui.notify(prompts.stateFlowStatus(shown), "info");
    const action = await deps.ui.select(prompts.stateFlowAction, [
      prompts.stateFlowToggle,
      prompts.stateFlowAllowlistAdd,
      prompts.stateFlowAllowlistRemove,
      prompts.stateFlowMissing,
      prompts.stateFlowDone,
    ]);
    if (action === undefined || action === prompts.stateFlowDone) return draft;

    if (action === prompts.stateFlowToggle) {
      // Toggle against what the file declares, else against the effective value.
      const current = fileStateFlow.enabled ?? effective.enabled;
      draft = { ...draft, stateFlow: { ...fileStateFlow, enabled: !current } };
      continue;
    }

    // The list in force is what the edit seeds from: the file's declaration,
    // else the effective allowlist — so the saved file always names the whole
    // intended set (the merge never half-merges a list).
    const currentList = fileStateFlow.commands ?? effective.commands;
    if (action === prompts.stateFlowAllowlistAdd) {
      const candidates = deps.commands.filter((name) => !currentList.includes(name));
      if (candidates.length === 0) {
        deps.ui.notify("Every command is already in the allowlist.", "info");
        continue;
      }
      const picked = await deps.ui.select(prompts.stateFlowAllowlistAdd, [...candidates]);
      if (picked === undefined) continue;
      draft = { ...draft, stateFlow: { ...fileStateFlow, commands: [...currentList, picked] } };
      continue;
    }
    if (action === prompts.stateFlowAllowlistRemove) {
      if (currentList.length <= 1) {
        deps.ui.notify(prompts.stateFlowAllowlistNotEmpty, "warning");
        continue;
      }
      const picked = await deps.ui.select(prompts.stateFlowAllowlistRemove, [...currentList]);
      if (picked === undefined) continue;
      draft = { ...draft, stateFlow: { ...fileStateFlow, commands: currentList.filter((name) => name !== picked) } };
      continue;
    }
    if (action === prompts.stateFlowMissing) {
      const picked = await deps.ui.select(prompts.stateFlowMissingChoice, [...STATE_FLOW_MISSING_POLICIES]);
      if (picked === undefined || !isStateFlowMissing(picked)) continue;
      draft = { ...draft, stateFlow: { ...fileStateFlow, onBackendMissing: picked } };
      continue;
    }
  }
}

async function discard(ui: SettingsUi): Promise<boolean> {
  const dropped = await ui.confirm(prompts.discard, "Your edits are not in any config file yet.", "permission");
  if (!dropped) ui.notify("Draft kept — nothing was saved.", "info");
  return Boolean(dropped);
}

/**
 * The doc-index embedding profile (issue #541 S4/S7): show, per key, whether the
 * value came from the preset, the operator or the default — then ask before
 * writing. The file is the crate's committed `.agentic-workflow/index.json`, not
 * the unified config this console edits, so the write is its own consented step
 * and never rides the draft/save flow.
 */
/**
 * Materialize every declared default into the config files (issue #600 S7).
 *
 * The console runs the crate's own engine in-process — one implementation for
 * the CLI and the console, so the merge/backup contract cannot drift. It always
 * backs up (`backup: true`); the CLI's `--no-backup` has no counterpart here.
 */
async function materializeDefaults(deps: SettingsDeps): Promise<void> {
  if (!deps.projectTrusted) {
    deps.ui.notify(prompts.materializeUntrusted, "warning");
    return;
  }
  const paths = configFilePaths(deps.agentDir, deps.cwd);
  deps.ui.notify(prompts.materializeExplanation(dirname(paths.project), dirname(paths.global)), "info");
  const confirmed = await deps.ui.confirm(prompts.materializeConfirm, prompts.materializeConfirmDetail, "permission");
  if (!confirmed) {
    deps.ui.notify(prompts.materializeDeclined, "info");
    return;
  }
  const run = deps.materializeDefaults ?? ((options: { projectDir: string; globalDir: string; scope: "both"; backup: true }) => materializeConfig(options));
  let receipt: MaterializeReceipt;
  try {
    receipt = run({ projectDir: deps.cwd, globalDir: deps.agentDir, scope: "both", backup: true });
  } catch (error) {
    deps.ui.notify(`Nothing was written — ${error instanceof Error ? error.message : String(error)}`, "error");
    return;
  }
  const written = receipt.files.filter((file) => file.written).length;
  const lines = [`config default — ${written} file(s) written, ${receipt.files.length - written} unchanged.`];
  for (const file of receipt.files) {
    const backup = file.backup === null ? "" : ` · backup ${file.backup}`;
    const names = file.materialized.slice(0, 6).join(", ") + (file.materialized.length > 6 ? ", …" : "");
    const detail = names === "" ? "" : ` (${names})`;
    lines.push(`${file.scope} ${file.file}: ${file.written ? "written" : "unchanged"} · ${file.materialized.length} materialized${detail} · ${file.removed.length} removed${backup}`);
  }
  deps.ui.notify(lines.join("\n"), "info");
}

async function editEmbedProfile(deps: SettingsDeps): Promise<void> {
  const available = getEmbedProfiles();
  if (available.length === 0) {
    deps.ui.notify(
      "No installed preset ships a doc-index embedding profile — nothing to apply. (A provider package registers one; the main package never names a provider.)",
      "warning",
    );
    return;
  }
  if (!deps.projectTrusted) {
    deps.ui.notify(
      ".agentic-workflow/index.json is committed project state and is not editable while this project is untrusted — trust the project, then re-open this action.",
      "warning",
    );
    return;
  }

  let entry: EmbedProfileEntry = available[0];
  if (available.length > 1) {
    const picked = await deps.ui.select(
      prompts.embedProfileProvider,
      available.map((candidate) => candidate.provider),
    );
    const chosen = available.find((candidate) => candidate.provider === picked);
    if (chosen === undefined) return;
    entry = chosen;
  }

  let plan;
  try {
    plan = planEmbedProfile({ root: deps.cwd, entry, readFile: deps.readFile });
  } catch (error) {
    if (error instanceof EmbedProfileRefusal) {
      deps.ui.notify(error.message, "error");
      return;
    }
    throw error;
  }

  deps.ui.notify(renderEmbedProfileReport(plan).join("\n"), "info");
  if (plan.fills.length === 0) {
    deps.ui.notify("Nothing to write — every key the preset declares already has a value.", "info");
    return;
  }

  const accepted = await deps.ui.confirm(
    prompts.embedProfileConfirm,
    `${plan.path} — ${plan.fills.length} key(s) filled from the ${entry.provider} preset; values already written are kept.`,
    "permission",
  );
  if (!accepted) {
    deps.ui.notify("Nothing was written — the project's index config is unchanged.", "info");
    return;
  }

  try {
    const result = applyEmbedProfile({ root: deps.cwd, plan, writeFile: deps.writeFile });
    deps.ui.notify(
      result.wrote
        ? `Wrote ${result.path} — ${plan.fills.length} key(s) from the ${entry.provider} preset.`
        : `Nothing was written — ${result.path} was already complete.`,
      "info",
    );
  } catch (error) {
    if (error instanceof EmbedProfileRefusal) deps.ui.notify(error.message, "error");
    else throw error;
  }
}

function problemsFor(file: ConfigFile, scope: "global" | "project", path: string): ConfigProblem[] {
  // The draft is judged exactly as the file it would become — one validator, no
  // second opinion that could disagree with the loader (P2).
  return parseFile(JSON.stringify(file), scope, path).problems;
}

function withScope(issue: { path: string; message: string }, scope: "global" | "project", file: string): ConfigProblem {
  return { scope, file, path: issue.path, message: issue.message };
}

/** The line the save confirmation repeats back, so the operator signs what they see. */
function describeRouting(file: ConfigFile): string {
  const routes = [
    file.default ? `default: ${file.default.model ?? "inherit"} / ${file.default.thinking ?? "inherit"}` : "default: inherit / inherit",
    ...Object.entries(file.commands ?? {}).map(([name, route]) => `${name}: ${route.model ?? "inherit"} / ${route.thinking ?? "inherit"}`),
    ...(file.profileOrder && file.profileOrder.length > 0 ? [`profiles: ${file.profileOrder.join(" → ")}`] : []),
    ...(file.recommendedModels !== undefined ? [`recommended models: ${file.recommendedModels}`] : []),
    ...(file.tierRouting !== undefined ? [`tier routing: ${describeTierRouting(file.tierRouting)}`] : []),
    ...(file.presetProfile !== undefined
      ? [`preset profile: ${Array.isArray(file.presetProfile) ? file.presetProfile.join(" → ") : file.presetProfile}`]
      : []),
    `unavailable: ${file.onUnavailableRoute ?? "stop"}`,
    `settle: ${file.onSettle ?? "keep"}`,
  ];
  return routes.join(" · ");
}

/**
 * The canonical write order for a config file. `dirty()` compares the cleaned
 * draft against the cleaned file as JSON text, so the order is part of the
 * contract: the same keys written in a different order would read as an edit.
 * Keys outside this list are appended in the draft's own order, so a key the
 * console never prompts for still survives the save (F4).
 */
const KEY_ORDER = [
  "default",
  "commands",
  "onUnavailableRoute",
  "onSettle",
  "pathProtection",
  "advance",
  "recommendedModels",
  "tierRouting",
  "presetProfile",
  "memory",
  "telemetry",
  "profiles",
  "profileOrder",
  "profileFallback",
];

/**
 * Keep everything the file held or the operator set; drop only what says nothing
 * (an empty route). Eliding by VALUE — treating an explicit `inherit` or `stop` as
 * absent because a shipped default happens to agree — silently discards the only
 * two moves that matter at project scope: switching a command off under a global
 * route, and re-arming fail-closed over a global `inherit` (F4).
 *
 * The copy is driven by the draft's OWN keys, not by a list of the keys this
 * console edits. Enumerating them silently deleted every valid key the console
 * never prompts for — `memory` (the Engram consent switch, feature 66 AC3),
 * `pathProtection` and `advance` — so an opt-in written by hand vanished on the
 * next save with no message and no error (F4/VF-4). A key the parser accepted is
 * never a key this function may drop.
 */
function clean(draft: ConfigFile): ConfigFile {
  const kept: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(draft)) {
    if (value === undefined) continue;
    if (key === "commands") {
      const commands: Record<string, RouteFile> = {};
      for (const [name, route] of Object.entries((value ?? {}) as Record<string, RouteFile>)) {
        if (route && Object.keys(route).length > 0) commands[name] = { ...route };
      }
      if (Object.keys(commands).length > 0) kept.commands = commands;
      continue;
    }
    if (key === "profiles") {
      const profiles: Record<string, ProfileFile> = {};
      for (const [name, profile] of Object.entries((value ?? {}) as Record<string, ProfileFile>)) {
        if (profile && Object.keys(profile).length > 0) profiles[name] = structuredClone(profile);
      }
      if (Object.keys(profiles).length > 0) kept.profiles = profiles;
      continue;
    }
    if (Array.isArray(value)) {
      // `profileOrder` is the only list at this level: an empty order says
      // nothing, so it is elided exactly as the empty route was.
      if (value.length > 0) kept[key] = [...value];
      continue;
    }
    if (typeof value === "object" && value !== null && Object.keys(value).length === 0) continue;
    kept[key] = typeof value === "object" && value !== null ? structuredClone(value) : value;
  }

  const file: Record<string, unknown> = {};
  for (const key of KEY_ORDER) {
    if (key in kept) file[key] = kept[key];
  }
  for (const key of Object.keys(kept)) {
    if (!(key in file)) file[key] = kept[key];
  }
  return file as ConfigFile;
}

function parseFile(text: string, scope: "global" | "project", path: string): { file: ConfigFile; problems: ConfigProblem[] } {
  const result = parseConfigFile(text);
  return result.ok
    ? { file: result.config, problems: [] }
    : { file: {}, problems: result.issues.map((issue) => withScope(issue, scope, path)) };
}

function describe(problems: readonly ConfigProblem[]): string[] {
  return problems.map((problem) => `  ${problem.path}: ${problem.message}`);
}

function dirty(a: ConfigFile, b: ConfigFile): boolean {
  return JSON.stringify(clean(a)) !== JSON.stringify(clean(b));
}

function isThinkingLevel(value: string): value is ThinkingSetting {
  return (THINKING_LEVELS as readonly string[]).includes(value);
}

/** The save-confirmation line for the tier-routing opt-out (issue #388). */
function describeTierRouting(value: NonNullable<ConfigFile["tierRouting"]>): string {
  if (typeof value === "boolean") return value ? "on" : "off";
  const parts: string[] = [];
  if (value.enabled !== undefined) parts.push(value.enabled ? "on" : "off");
  if (value.skills) parts.push(Object.entries(value.skills).map(([name, flag]) => `${name}: ${flag ? "on" : "off"}`).join(", "));
  return parts.length > 0 ? parts.join(" · ") : "on";
}

function isPolicy(value: string | undefined): value is UnavailableRoutePolicy {
  return value === "stop" || value === "inherit";
}

function isSettle(value: string | undefined): value is SettlePolicy {
  return value === "keep" || value === "restore";
}

function isStateFlowMissing(value: string): value is (typeof STATE_FLOW_MISSING_POLICIES)[number] {
  return (STATE_FLOW_MISSING_POLICIES as readonly string[]).includes(value);
}
