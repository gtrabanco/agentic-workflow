import { readFileSync, readdirSync, existsSync, lstatSync, readlinkSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, isAbsolute, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { getAgentDir, isToolCallEventType } from "@earendil-works/pi-coding-agent";

import { publishSkillsRoot } from "../runtime.js";
import type {
  ExtensionAPI,
  ExtensionCommandContext,
  ExtensionContext,
} from "@earendil-works/pi-coding-agent";
import type { SelectListTheme } from "@earendil-works/pi-tui";

import { loadConfig } from "@gtrabanco/pi-core/config/load";
import { configHealthNotice } from "@gtrabanco/pi-core/config/health";
import { evaluateToolCall, isProtectedPath, isScratchPath, normalizeTarget } from "@gtrabanco/pi-core/config/path-policy";
import { applyGitIdentityGuard, findGitConfigWrites, guardOptions, scratchDirs } from "@gtrabanco/pi-core/guards/git-identity";
import { parseRunnerCitation, readRunnerMapping, runnerCitationRefusal } from "./runner-citation.js";
import { startGuardPlugins } from "@gtrabanco/pi-core/guards/plugin-core";
import { enforceToolChoice } from "@gtrabanco/pi-core/guards/tool-choice";
import type { ToolChoiceAvailability, ToolChoiceDecision } from "@gtrabanco/pi-core/guards/tool-choice";
import { resolveToolChoiceAvailability } from "@gtrabanco/agentic-workflow/tool-choice/availability";
import { createGitIdentityConsentStore, gitIdentityConsentPath } from "@gtrabanco/pi-core/guards/git-identity-consent";
import { DEFAULT_TOOL_CHOICE, THINKING_LEVELS } from "@gtrabanco/pi-core/config/types";
import type { EffectiveConfig, GuardMode } from "@gtrabanco/pi-core/config/types";
import { createExtension } from "./factory.js";
import type { CommandRegistrar } from "./factory.js";
import { readGitStatusBounded } from "./receipt-guard.js";
import { planLedgerGuard } from "@gtrabanco/pi-core/guards/plan-ledger";
import { relayCompleteGuard } from "@gtrabanco/pi-core/guards/relay-complete";
import { relayBashGuard } from "@gtrabanco/pi-core/guards/relay-bash-guard";
import { relayJudgmentOf } from "./relay-judgment.js";
import { RELAY_SETTLE_GUARDED_DOCUMENTS, auditRelaySettle, shaOf } from "@gtrabanco/pi-core/guards/relay-settle-audit";
import type { DialogBlockedKind, InvocationContext, SettingsUi } from "@gtrabanco/pi-core/routing/types";
import { createPickerComponent, PICKER_MAX_VISIBLE, pagedSelect } from "../settings/picker.js";
import { createHintStore, createSerenaReadinessStore, stateFilePath } from "@gtrabanco/pi-core/routing/state";
import { createSerenaReadinessGate, readInitWorkspaceRevision } from "@gtrabanco/pi-core/routing/serena-readiness";
import { createTelemetryWiring, type TelemetryWiring } from "./telemetry-wiring.js";
import { resolveIdentity } from "../telemetry-identity.js";
import { runAutoReconstruct } from "../telemetry-reconstruct-once.js";
import { execFileSync } from "node:child_process";
import { createAutoLogSessionWiring, type AutoLogSessionWiring } from "./auto-log-session-wiring.js";
import { stampWorktreeSession } from "../worktree-session.js";
import { registerSessionTitles } from "./session-titles-wiring.js";
import { createStateFlowLifecycle, type StateFlowBackend, type StateFlowLifecycle } from "@gtrabanco/pi-core/stateflow/lifecycle";
import { createRelayDispatchWiring } from "./relay-dispatch-wiring.js";
import { createHooksWiring } from "./hooks-wiring.js";
import type { HooksContext } from "./hooks-wiring.js";
import { createInvocationWatch } from "./log-session-command.js";
import { provisionEngram, readDeclaredServerNamesFrom, readInstalledPackageSourcesFrom, isNativeEngramPackage, piSettingsPaths, resolveEngramBinary, declaredMcpServerPaths } from "./engram.js";
import type { EngramServerConfig } from "./engram.js";
import { runSettingsConsole } from "../settings/console.js";
import { readConfigFile, writeConfigFile } from "../settings/store.js";
import { SETTINGS_COMMAND } from "@gtrabanco/pi-core/routing/types";

/**
 * Pi adapter — the only file in the package that imports Pi values (SPEC
 * "Package layout": `dist/extension/index.js`).
 *
 * Its whole job is translation between Pi's context and the narrow view the
 * router understands, with no casts: `M` is bound to Pi's own `Model`, so every
 * model reference the router stores and hands back is the exact object
 * `ctx.modelRegistry` produced. Routing, configuration, and lifecycle live in
 * the Pi-free modules this wires — which is what lets AC3–AC12 be tested
 * without a session.
 */

const skillsDir = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..", "skills");

/**
 * The runner mapping the packaged skills carry (issue #696), read once from the
 * staged bundle's own `RUNNER.md` — the same owner text `bundle-skills.ts`
 * injects. Lazy and tolerant: a package without the bundle still refuses the
 * shell citation, it just points at the contract instead of quoting it.
 */
let runnerMapping: string | null | undefined;
function canonRunnerMapping(): string | null {
  if (runnerMapping === undefined) {
    runnerMapping = readRunnerMapping(join(skillsDir, "runner-contract", "references", "RUNNER.md"));
  }
  return runnerMapping;
}

type PiModel = NonNullable<ExtensionContext["model"]>;
type PiThinkingLevel = Parameters<ExtensionAPI["setThinkingLevel"]>[0];

/**
 * Compile-time drift guard (SPEC "Risks": Pi can add thinking levels). The
 * mirrored union in `@gtrabanco/pi-core/config/types` must stay equal to Pi's; when it changes,
 * this stops compiling instead of rejecting a valid level at runtime.
 */
type ThinkingLevelsMirrorMatchesPi = [PiThinkingLevel] extends [(typeof THINKING_LEVELS)[number]]
  ? [(typeof THINKING_LEVELS)[number]] extends [PiThinkingLevel]
    ? true
    : false
  : false;
const thinkingLevelsInSyncWithPi: ThinkingLevelsMirrorMatchesPi = true;

/**
 * The options `ctx.ui.custom()` receives here: the host's own parameter type
 * plus the 1.5.1 `blocked` overlay-status option, which the peer floor's
 * typings (1.1.0) predate. The intersection keeps this package's shape checked;
 * the single cast at the call site is what lets the floor leg compile.
 */
type CustomOpenOptions = NonNullable<Parameters<ExtensionContext["ui"]["custom"]>[1]> & {
  blocked?: { kind: "question"; message: string };
};

/**
 * The dialog options this package passes: the host's own `ExtensionUIDialogOptions`
 * plus the 1.6.1 `blockedKind`, which the peer floor's typings (1.1.0) and the
 * workspace pin (1.4.0) predate. The intersection keeps this package's shape
 * checked on every leg, and the object is structurally assignable to the host's
 * option type — no cast at the call sites.
 */
type DialogOptions = NonNullable<Parameters<ExtensionContext["ui"]["select"]>[2]> & {
  blockedKind?: DialogBlockedKind;
};

/**
 * The option object for a declared blocked kind, or `undefined` when the caller
 * declares none: then the host's own default stands (`permission` for
 * `confirm()`, `question` for `select()`/`input()`), and a host older than 1.6.1
 * sees exactly the two-argument call it always saw.
 */
function dialogOptions(blockedKind: DialogBlockedKind | undefined): DialogOptions | undefined {
  return blockedKind === undefined ? undefined : { blockedKind };
}

/**
 * The interactive slice the settings console sees: Pi's own `ui` plus the rich
 * picker (P4). The picker is terminal-only, so a non-TUI mode (headless/RPC)
 * gets the plain `select` path — the console never dead-ends (OB-12, PE-004).
 * Exported as a test seam: the fallback's bounded paging (AC8) is exercised
 * directly, without standing up the whole extension.
 */
export function richUi(ctx: ExtensionContext): SettingsUi {
  const base = ctx.ui;
  return {
    select: (title, options, blockedKind) => base.select(title, [...options], dialogOptions(blockedKind)),
    input: (title, placeholder, blockedKind) => base.input(title, placeholder, dialogOptions(blockedKind)),
    confirm: (title, message, blockedKind) => base.confirm(title, message, dialogOptions(blockedKind)),
    notify: (message, kind) => base.notify(message, kind),
    pick: async (title, options, opts = {}) => {
      if (ctx.mode !== "tui") {
        // Non-TUI: the host's `select` dialog carries the same 24-option cap, so
        // an over-cap list pages instead of crashing `pick` (AC8, PE-002). A
        // list within the cap is one call with the same options, in order.
        const picked = await pagedSelect(
          (selectTitle, selectOptions) => base.select(selectTitle, [...selectOptions]),
          title,
          [...options],
        );
        if (opts.multiple) return picked ? [picked] : undefined;
        return picked;
      }
      const items = options.map((value) => ({ value, label: value }));
      // The picker is an overlay, and since 1.5.1 an overlay that names what it
      // waits for reports blocked program status (OSC 7501) until it calls
      // `done()` (issue #694, verified against 1.6.1's typings: `blocked` is an
      // object, never a boolean). The peer floor is 1.1.0, whose typings predate
      // the option and whose hosts ignore the unknown key, so the options object
      // crosses as a declared cast — never a second implementation, never an
      // `any`.
      const overlayOptions: CustomOpenOptions = {
        overlay: true,
        blocked: { kind: "question", message: title },
      };
      const result = await base.custom<string | undefined>(
        (_tui, theme, _keybindings, done) => {
          const selectListTheme: SelectListTheme = {
            selectedPrefix: (text) => theme.bold(`› ${text}`),
            selectedText: (text) => theme.inverse(text),
            description: (text) => `  ${text}`,
            scrollInfo: (text) => theme.bold(text),
            noMatch: (text) => theme.italic(text),
          };
          return createPickerComponent({
            items,
            maxVisible: PICKER_MAX_VISIBLE,
            theme: selectListTheme,
            initial: opts.initial,
            onSelect: (value) => done(value),
            onCancel: () => done(undefined),
          });
        },
        overlayOptions as Parameters<ExtensionContext["ui"]["custom"]>[1],
      );
      if (opts.multiple) return result === undefined ? undefined : [result];
      return result;
    },
  };
}

function toInvocationContext(ctx: ExtensionContext): InvocationContext<PiModel> {
  // The wait-for-idle bridge: the session-control half of a command context,
  // kept structural so an event context (which never carries it) stays one
  // that answers nothing instead of one that invents a settle it cannot run.
  const waitCommand = (ctx as Partial<ExtensionCommandContext>).waitForIdle;
  const waitForIdle = typeof waitCommand === "function" ? () => waitCommand.call(ctx) : undefined;
  return {
    cwd: ctx.cwd,
    // Issue #429: the invocation record is keyed by the id the host names, read
    // defensively — a host that names none is the declared fallback the core
    // states, never an id this adapter invents.
    sessionId: sessionIdOf(ctx),
    get model() {
      return ctx.model;
    },
    isIdle: () => ctx.isIdle(),
    isProjectTrusted: () => ctx.isProjectTrusted(),
    ...(waitForIdle !== undefined ? { waitForIdle } : {}),
    notify: (message, kind) => ctx.ui.notify(message, kind),
    ui: richUi(ctx),
    availableModels: () => ctx.modelRegistry.getAll(),
    find: (provider, modelId) => ctx.modelRegistry.find(provider, modelId),
    hasConfiguredAuth: (model) => ctx.modelRegistry.hasConfiguredAuth(model),
  };
}

/**
 * The session id Pi hands a context, or undefined. Read structurally: the peer
 * floor is a range, and a context without a session manager is a caller that
 * named no id rather than a fault to throw on.
 */
function sessionIdOf(ctx: ExtensionContext): string | undefined {
  const id = (ctx.sessionManager as unknown as { getSessionId?: () => unknown } | undefined)?.getSessionId?.();
  return typeof id === "string" && id !== "" ? id : undefined;
}

/**
 * Issue #913 B — record this session on the worktree it runs in.
 *
 * The push gate's worktree audit reads `<per-worktree git dir>/aw-session.json`
 * (`scripts/worktree-guard.ts`) and treats a worktree whose recorded owner is
 * still alive as in flight: reported, never push-blocking, never pruned. Written
 * on `session_start` and refreshed on every `turn_start`, so the stamp is as
 * fresh as the work. The writer answers an outcome — a primary checkout, a path
 * that is not a repository or a filesystem that refuses changes nothing here,
 * and a session with no id writes nothing at all.
 */
function stampWorktreeSessionFor(ctx: ExtensionContext): void {
  const session = sessionIdOf(ctx);
  if (session === undefined) return;
  stampWorktreeSession({ cwd: ctx.cwd, session });
}

/** Issue #174 — the backend's two mode commands, as 0.27.x registers them. */
const STATE_FLOW_START_COMMAND = "state-flow-active";
const STATE_FLOW_STOP_COMMAND = "state-flow-off";

/**
 * The shipped State Flow backend over Pi's documented API (issue #174, PE-002,
 * PE-003). Detection reads the session's command list and fails closed on the
 * mode **pair**: dispatching a mode command the session does not have would
 * fall through `prompt()` to the model as a literal prompt, so half a backend
 * counts as no backend. The mode switches are extension-command dispatches,
 * which Pi executes immediately and without starting a turn.
 */
function createStateFlowBackend(pi: ExtensionAPI): StateFlowBackend {
  const hasCommand = (name: string): boolean => {
    try {
      if (typeof pi.getCommands !== "function") return false;
      return pi.getCommands().some((command) => command.name === name && command.source === "extension");
    } catch {
      // A host that cannot name its commands cannot promise the dispatch lands:
      // fail closed to "backend missing".
      return false;
    }
  };
  return {
    detect: () => hasCommand(STATE_FLOW_START_COMMAND) && hasCommand(STATE_FLOW_STOP_COMMAND),
    start: () => void pi.sendUserMessage(`/${STATE_FLOW_START_COMMAND}`, { expandPromptTemplates: true }),
    stop: () => void pi.sendUserMessage(`/${STATE_FLOW_STOP_COMMAND}`, { expandPromptTemplates: true }),
  };
}

function toRegistrar(pi: ExtensionAPI, noteCommand: (name: string, args: readonly string[]) => void): CommandRegistrar<PiModel> {
  return {
    registerCommand: (name, options) =>
      pi.registerCommand(name, {
        ...(options.description ? { description: options.description } : {}),
        handler: async (args, ctx) => {
          // Issue #383: the session learns which unit it is working on from the
          // command that names it, never from a model's claim.
          noteCommand(name, String(args ?? "").split(/\s+/).filter(Boolean));
          await options.handler(args, toInvocationContext(ctx));
        },
      }),
  };
}

/** Every unit decision ledger's `path-protection-records@1` block, concatenated. */
function collectRecordTexts(root: string): string {
  const texts: string[] = [];
  for (const parent of ["docs/features", "docs/fix"]) {
    const base = join(root, parent);
    let entries: import("node:fs").Dirent[];
    try {
      entries = readdirSync(base, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      try {
        texts.push(readFileSync(join(base, entry.name, "decisions.md"), "utf8"));
      } catch {
        // A unit without a decisions ledger contributes no records.
      }
    }
  }
  return texts.join("\n");
}

/**
 * Canonicalise an absolute target even when it does not exist yet. `realpathSync`
 * refuses a path whose final component is absent, so the longest existing prefix
 * is canonicalised and the missing tail re-appended; a symlink at the final
 * component is followed explicitly, because a write follows it even when its
 * destination is absent (F28). Resolution errors fail closed.
 */
function resolveRealTarget(target: string): { ok: true; real: string } | { ok: false; reason: string } {
  let current = target;
  for (let hops = 0; hops < 40; hops += 1) {
    let link: string | null = null;
    try {
      if (lstatSync(current).isSymbolicLink()) link = readlinkSync(current);
    } catch {
      // The path does not exist: canonicalise its longest existing prefix.
      return { ok: true, real: resolveExistingPrefix(current) };
    }
    if (link === null) {
      try {
        return { ok: true, real: realpathSync(current) };
      } catch (error) {
        return { ok: false, reason: error instanceof Error ? error.message : String(error) };
      }
    }
    current = isAbsolute(link) ? link : resolve(dirname(current), link);
  }
  return { ok: false, reason: "too many symbolic links" };
}

/** Canonicalise the longest existing prefix of `target` and re-append the missing tail. */
function resolveExistingPrefix(target: string): string {
  const tail: string[] = [];
  let current = target;
  for (;;) {
    try {
      const real = realpathSync(current);
      return tail.length === 0 ? real : join(real, ...tail.reverse());
    } catch {
      const parent = dirname(current);
      if (parent === current) return target;
      tail.push(basename(current));
      current = parent;
    }
  }
}

/**
 * Pi's MCP registrar, read structurally rather than imported: the package's
 * peer floor is a range, and a host older than `registerMcpServer` must degrade
 * (the provisioning module reports `unsupported-host`) instead of throwing at
 * load.
 */
function mcpRegistrar(pi: ExtensionAPI): ((name: string, config: EngramServerConfig) => void) | null {
  const candidate = (pi as unknown as { registerMcpServer?: unknown }).registerMcpServer;
  if (typeof candidate !== "function") return null;
  return (name, config) => {
    (candidate as (this: ExtensionAPI, n: string, c: EngramServerConfig) => void).call(pi, name, config);
  };
}

/**
 * The server names the operator already has declared — the set the anti-shadow
 * guard is judged against. Both surfaces are unioned: Pi's own `getMcpServers()`
 * (read structurally for the same peer-floor reason as the registrar; it is the
 * merged view the host applies), and the `mcp.json` files Pi reads for this
 * session, user file and trusted project file alike. Either one answering is
 * enough to refuse; reading only the user file was the F6 defect, which
 * registered over a project declaration and then reported precedence over a
 * file it had never opened.
 */
function declaredServerNames(pi: ExtensionAPI, agentDir: string, ctx: ExtensionContext): string[] {
  const names = new Set(readDeclaredServerNamesFrom(declaredMcpServerPaths({ agentDir, cwd: ctx.cwd, projectTrusted: ctx.isProjectTrusted() })));
  const candidate = (pi as unknown as { getMcpServers?: unknown }).getMcpServers;
  if (typeof candidate === "function") {
    try {
      const listed = (candidate as () => { name?: unknown }[]).call(pi);
      if (Array.isArray(listed)) {
        for (const server of listed) if (typeof server?.name === "string") names.add(server.name);
      }
    } catch {
      // A host that cannot answer is not a declaration: the file reads stand.
    }
  }
  return [...names];
}

/**
 * Pi's tool registrar, read structurally like `registerMcpServer` above: the
 * peer floor is a range and a partial host (or a test double) that names no
 * `registerTool` registers no tools — real pi ≥ 0.99 always does (issue #274).
 */
function toolRegistrar(pi: ExtensionAPI): { registerTool(tool: unknown): void } | null {
  const candidate = (pi as unknown as { registerTool?: unknown }).registerTool;
  if (typeof candidate !== "function") return null;
  return {
    registerTool: (tool) => {
      (candidate as (this: ExtensionAPI, t: unknown) => void).call(pi, tool);
    },
  };
}

/**
 * The tool a host receives (issue #678). `workflow-tools.ts` is Pi-free and
 * declares `execute(params, cwd)`; pi calls a tool as
 * `execute(toolCallId, params, signal, onUpdate, ctx)`, and this adapter is the
 * one place that knows it. Registering the spec unchanged handed the spec the
 * toolCallId as `params` — every params-reading tool threw its own argument
 * check, and the one tool that read no params forwarded the abort signal as its
 * cwd. The translation is total: the host's `cwd` is the project root the spec
 * runs in, and every other field rides along untouched.
 *
 * The result is translated too (issue #696's AC5): a spec answers
 * `{ text, structuredContent, isError }`, while pi's `AgentToolResult` carries
 * the model-facing text as `content: [{ type: "text", text }]` and reserves
 * `structuredContent` for programmatic callers. Returning the spec's shape
 * unchanged therefore reached the model as an *empty* tool result — the command
 * ran, printed its envelope, and the session saw nothing — which is how the
 * incident's own `/batch-scheduler` run could report exit 0 with no plan.
 */
export function hostTool(tool: unknown): unknown {
  const spec = tool as { execute?: unknown };
  if (typeof spec?.execute !== "function") return tool;
  const run = spec.execute as (
    params: Record<string, unknown>,
    cwd: string,
    ctx?: { isProjectTrusted?: () => boolean },
  ) => Promise<unknown>;
  return {
    ...(tool as object),
    execute: async (
      _toolCallId: string,
      params: Record<string, unknown>,
      _signal: unknown,
      _onUpdate: unknown,
      ctx: { cwd: string; isProjectTrusted?: () => boolean },
    ) => {
      const result = await run.call(tool, params, ctx.cwd, ctx);
      return hostToolResult(result);
    },
  };
}

/**
 * Translate one Pi-free tool result into the host's result shape, or pass it
 * through untouched when it already is one (a foreign tool, or an error thrown
 * before the spec produced a result).
 */
export function hostToolResult(result: unknown): unknown {
  if (result === null || typeof result !== "object") return result;
  const spec = result as { text?: unknown; structuredContent?: unknown; isError?: unknown };
  if (typeof spec.text !== "string") return result;
  const translated: Record<string, unknown> = {
    content: spec.text === "" ? [] : [{ type: "text", text: spec.text }],
    details: spec.structuredContent ?? null,
  };
  if (spec.structuredContent !== undefined) translated.structuredContent = spec.structuredContent;
  if (spec.isError === true) translated.isError = true;
  return translated;
}

export default function extension(pi: ExtensionAPI): void {
  const agentDir = getAgentDir();
  // The installed skills tree is this package's own fact, published once per
  // session so every crate command the session spawns (the workflow-doctor
  // battery among them) declares it instead of guessing a layout.
  publishSkillsRoot();
  // Issue #719 S1/S4 — the doc-index embedding default is applied by the preset
  // that ships the profile (decision D5), in the companion's own module graph,
  // right after it registers: Pi promises no inter-package load order, so a read
  // of the preset registry from here could find it empty and silently answer
  // keyword-only. This entry stays provider-neutral and decides nothing about
  // embeddings; a project without such a preset keeps the crate's shipped
  // keyword-only behaviour.
  const hint = createHintStore({ path: stateFilePath(agentDir) });
  // One gate for both entry points (AC9): session start says it first, and a
  // session that begins by running a command says it there instead. The
  // revision is the bundled init-workspace's own, so an upgrade that ships a
  // newer provisioning contract can tell the operator the project predates it.
  const serenaReadiness = createSerenaReadinessGate({
    store: createSerenaReadinessStore({ path: stateFilePath(agentDir) }),
    revision: readInitWorkspaceRevision(skillsDir),
  });
  // Said once per session: an override that was ignored (or a malformed file)
  // is reported the first time the guard runs, never on every tool call.
  let reportedDegradations = false;
  // Issue #610 — the shell-tool-choice carrier's posture, resolved on the first
  // bash call and kept for the session: the availability answer is the crate's
  // one reading of the doctor's resolver (`findOnPath`), never a second probe
  // here, and the config is read once because a misconfigured file must not pay
  // a parse per command.
  let toolChoicePosture:
    | { config: typeof DEFAULT_TOOL_CHOICE; availability: ToolChoiceAvailability; disposition: GuardMode }
    | null = null;
  // Issue #626 — the guard dispositions are read from the same session config
  // the tool-choice posture needs, once: the receipt guard is consulted on every
  // tool call, so a per-call parse would pay for the same bytes twice. The
  // identity guard keeps its own fresh read — it only pays for a `git config`
  // write, and a mid-session edit there is what an operator expects to apply.
  let resolvedGuard: ReturnType<typeof resolveSessionGuard> | null = null;
  const resolveSessionGuard = (context: ExtensionContext): EffectiveConfig["guard"] => {
    if (resolvedGuard !== null) return resolvedGuard;
    const loaded = loadConfig({ agentDir, cwd: context.cwd, projectTrusted: context.isProjectTrusted() });
    resolvedGuard = loaded.config.guard;
    return resolvedGuard;
  };
  const resolveToolChoicePosture = (context: ExtensionContext): typeof toolChoicePosture => {
    if (toolChoicePosture !== null) return toolChoicePosture;
    const availability: ToolChoiceAvailability = resolveToolChoiceAvailability();
    const loaded = loadConfig({ agentDir, cwd: context.cwd, projectTrusted: context.isProjectTrusted() });
    const config = loaded.config.toolChoice ?? DEFAULT_TOOL_CHOICE;
    toolChoicePosture = { config, availability, disposition: loaded.config.guard.toolChoice };
    return toolChoicePosture;
  };
  // Issue #1037 — the L3 settle audit's before-snapshot. The guarded packet
  // documents are hashed once at the session's first chance (the guarded set
  // is the closed packet document set, so the cost is O(guarded files) per
  // settle, never per tool call). The settle boundary diffs the pair and
  // records a finding with the derived undo/retry; the audit never blocks.
  let packetSnapshotBefore: Record<string, string | null> | null = null;
  // The session's own record of what ran: one row per tool execution, read by
  // the settle audit's attribution rule and never the bash command text (S3/S4).
  const sessionAttributions: Array<{ toolName: string; path: string; cwd: string }> = [];
  const packetSnapshot = (workspace: string): Record<string, string | null> => {
    const roots = relayPacketRoots(workspace);
    const snapshots: Record<string, string | null> = {};
    for (const slug of roots) {
      for (const document of RELAY_SETTLE_GUARDED_DOCUMENTS) {
        const path = `.agentic-workflow/relays/${slug}/${document}`;
        const absolute = join(workspace, path);
        snapshots[path] = existsSync(absolute) ? shaOf(readFileSync(absolute, "utf8")) : null;
      }
    }
    return snapshots;
  };
  // Issue #383 — the session accumulator. Pi builds a fresh extension instance
  // per session (its runtime factory rebuilds the services, and the resource
  // loader re-runs every factory), so one instance owns one session's sample.
  let telemetry: TelemetryWiring | null = null;
  // Issue #394 — the journal writer, a second and independent wiring (S4):
  // turning the log off never stops the measurement, and turning telemetry off
  // never costs the entry. Nothing is registered while the switch says `off`.
  let autoLog: AutoLogSessionWiring | null = null;
  // Issue #429 — the settled turn's memory of this session's `/log-session`
  // invocations. It owes nothing to the two switches above: a session that
  // recorded an invocation and wrote no entry says so once, whatever the config
  // says about telemetry or the mechanical journal.
  const invocations = createInvocationWatch();
  const noteCommand = (name: string, args: readonly string[]): void => telemetry?.noteCommand(name, args);
  // Issue #413 — the seam-hooks dispatcher: consent-gated, opt-in per seam, off
  // by default, so the wiring itself is inert until init-workspace consent and
  // a declared `enabled` group both exist. The narrow context is built per
  // call: the dispatcher never holds a session-bound object.
  // Issue #863 — the Relay dispatch seam: a leg never dispatches on the
  // dispatcher's own model, so the pending leg's tier reference is filled into
  // the call at the moment it is made (owner: `@gtrabanco/pi-core/routing/relay-dispatch`).
  const relayDispatch = createRelayDispatchWiring({ agentDir });
  const hooksWiring = createHooksWiring({ agentDir });
  // Issue #514 — the git identity guard's persisted approvals: one file of its
  // own beside the config, never inside it (writing state must not rewrite
  // configuration).
  const gitIdentityConsent = createGitIdentityConsentStore({ path: gitIdentityConsentPath(agentDir) });
  const toHooksContext = (ctx: ExtensionContext): HooksContext => ({
    cwd: ctx.cwd,
    isProjectTrusted: () => ctx.isProjectTrusted(),
    ui: { notify: (message, kind) => ctx.ui.notify(message, kind) },
  });

  // Issue #174: one lifecycle per session — its ownership flag must not leak
  // across sessions, so it is built where the session-bound `pi` is in scope.
  const stateFlow: StateFlowLifecycle = createStateFlowLifecycle(createStateFlowBackend(pi));

  // Issue #857 — the session display name follows the skill and the lane step.
  // A workflow command's first user message is the whole skill document wrapped
  // in `<skill …>`, so a session named by that message shows the XML; this
  // wiring names it instead, through Pi's own display-name API (feature-detected,
  // so an older peer host registers nothing). Registered at load, before any
  // run can start.
  registerSessionTitles(pi);

  const { router, guards } = createExtension<PiModel>({
    registrar: toRegistrar(pi, noteCommand),
    // Issue #274: the deferred workflow tools register alongside the commands,
    // through the one structural read above — absent on a host without the API.
    toolRegistrar: toolRegistrar(pi) ?? undefined,
    // Issue #690: the same attribution gate the command registrar feeds, handed
    // to the deferred tools — the runner door is the only path a unit-scoped
    // subcommand takes when the model dispatches the work, so a session that
    // never types a slash command still learns which unit it is working on.
    workflowTools: { onRunnerCommand: noteCommand },
    // Issue #678: the host convention belongs here, not in the Pi-free specs —
    // the factory hands `registerTool` what this adapter says a tool is.
    toolShipping: hostTool,
    // Issue #963 — the crate-owned leg-dispatch tool: its host seams are the
    // host's own `events` bus (the pi-web bridge transport emits on) and the
    // ambient environment (the bridge probe reads the session marker).
    relayDispatch: {
      host: (pi as unknown as { events?: { emit?: (channel: string, payload: Record<string, unknown>) => void } }).events
        ? { events: (pi as unknown as { events: { emit: (channel: string, payload: Record<string, unknown>) => void } }).events }
        : undefined,
      env: process.env,
    },
    // Issue #174: the episode lifecycle, bound to the shipped backend.
    stateFlow,
    // Resolved per call: the router must never hold a session-bound object
    // between turns, because Pi can hand a new session to the same extension.
    surface: () => ({
      sendUserMessage: (content, options) => pi.sendUserMessage(content, options),
      setModel: (model) => pi.setModel(model),
      getThinkingLevel: () => pi.getThinkingLevel(),
      setThinkingLevel: (level) => pi.setThinkingLevel(level),
    }),
    skillsDir,
    agentDir,
    hint,
    serenaReadiness,
    loadConfig: (ctx) => loadConfig({ agentDir, cwd: ctx.cwd, projectTrusted: ctx.isProjectTrusted() }),
    // The console edits the same files the dispatcher reads (SPEC S4, AC10).
    settings: ({ ctx, catalogue: routed, routing }) =>
      runSettingsConsole({
        routing,
        ui: ctx.ui,
        agentDir,
        cwd: ctx.cwd,
        projectTrusted: ctx.isProjectTrusted(),
        commands: routed.commands.map((command) => command.name),
        models: ctx.availableModels().map((model) => `${model.provider}/${model.id}`),
        readFile: readConfigFile,
        writeFile: writeConfigFile,
      }),
  });

  // One `session_start` listener carries both first chances, in this order.
  //
  // The readiness nudge (AC9) hears the session here, and the gate latches so
  // the command path never repeats it — soft by construction, because the gate
  // swallows a broken read and a failed latch.
  //
  // Memory substrate (feature 66, AC3) comes second: ask-first,
  // registrable-not-persisted. Registration runs on the session rather than at
  // load so an older Pi host is reported instead of throwing, and so the
  // operator reads back exactly what was written. Nothing is provisioned
  // without the `memory.engram` opt-in, and a config file that does not parse
  // is never read as one: its consent is unknown, and the refusal says so
  // instead of telling an opted-in operator to opt in.
  pi.on("session_start", (_event, ctx) => {
    // Issue #913 B — attribution before anything else: a concurrent push's
    // worktree audit must not read this checkout as a leftover from its first
    // minute. A stated no-op on the primary checkout.
    stampWorktreeSessionFor(ctx);
    // Issue #915 — the first read of the session. A config file that does not
    // parse used to be discovered by whichever routed command touched it, and
    // the field report is three sessions lost before anyone saw the file name.
    // One load here answers both the health report and every switch below, so a
    // broken file is named (file + `line:column`) before a command can run, and
    // the handler reads the config once instead of three times.
    const projectTrusted = ctx.isProjectTrusted();
    const loaded = loadConfig({ agentDir, cwd: ctx.cwd, projectTrusted });
    const health = configHealthNotice(loaded);
    if (health.notice) ctx.ui.notify(health.message, health.notice);

    const message = serenaReadiness.check(ctx.cwd);
    if (message) ctx.ui.notify(message, "warning");

    // Issue #1037 — the L3 close-out audit's before-snapshot: the guarded
    // packet documents are hashed once, at the session's first chance, so the
    // settle boundary diffs a pair instead of re-reading a whole workspace.
    packetSnapshotBefore = packetSnapshot(ctx.cwd);
    // Issue #413 — the seam-hooks session:start seam. Inert until consent + an
    // `enabled` group exist; a broken hook config is announced here (latched)
    // and then behaves as the declared no-op.
    void hooksWiring.onSessionStart(toHooksContext(ctx));

    // Issue #654 — the project's own guards. Declared in the extension file,
    // registered with the operator-level permission layer when it is installed;
    // an absent package or a session with no id is a stated skip, once, and never
    // a silent no-op. The call is cheap when nothing is declared.
    void startGuardPlugins({
      config: loaded.config.guardPlugins,
      sessionId: sessionIdOf(ctx),
      notify: (message, kind) => ctx.ui.notify(message, kind),
    });

    if (loaded.config.telemetry?.enabled === true && telemetry === null) {
      // The id is read once, here: pi invalidates a captured context after the
      // session is replaced, and one extension instance serves one session.
      // Read defensively (sessionIdOf): a context without a session manager
      // named no id — the sample records that, it does not throw.
      const sessionId = sessionIdOf(ctx);
      // #504 S3: the same switch writes the per-session JSONL beside the ledger,
      // at the path the base feature section resolves (`.pi/.telemetry/…` by
      // default). A relative path is the project's, never the process's cwd of
      // the moment — the sample belongs to the tree it measured — so the project
      // root is the BASE, never the second segment (issue #690: `resolve(relative,
      // root)` answered with the root itself, which pointed the sink at a
      // directory and made every JSONL write fail).
      // #855 — the operator's own switches: the stats they disabled, the program
      // they declared as an egress, and whether an empty ledger fills itself. The
      // schema section is strict, so a malformed value never reaches this point;
      // these reads only narrow a valid one.
      const telemetryConfig = loaded.config.telemetry;
      const jsonFile = typeof telemetryConfig.jsonFile === "string"
        ? resolve(ctx.cwd, telemetryConfig.jsonFile)
        : undefined;
      const disabledStats = Array.isArray(telemetryConfig.disabledStats) ? telemetryConfig.disabledStats : [];
      const declaredWriter = telemetryConfig.writer;
      const gitText = (args: readonly string[]): string => {
        try {
          return execFileSync("git", ["-C", ctx.cwd, ...args], { encoding: "utf8" });
        } catch {
          return "";
        }
      };
      telemetry = createTelemetryWiring({
        root: ctx.cwd,
        enabled: true,
        jsonFile,
        disabled: disabledStats,
        identity: (unit) => resolveIdentity(ctx.cwd, { unit, git: gitText }),
        writer: declaredWriter !== null && typeof declaredWriter === "object" && typeof declaredWriter.command === "string"
          ? { command: declaredWriter.command, args: declaredWriter.args }
          : undefined,
        autoReconstruct: telemetryConfig.autoReconstruct === false
          ? undefined
          : () => runAutoReconstruct({
            root: ctx.cwd,
            ledgerPath: resolve(ctx.cwd, "docs/workflow/TIER_COST.md"),
            jsonFile,
            report: (message) => ctx.ui.notify(message, "warning"),
          }),
        // Issue #690 S3: a destination that refuses its sample is the operator's
        // business, and `notify` is where this extension already says things a
        // person has to act on. The wiring latches it to one line per sink per
        // session, so a permanently broken ledger asks once instead of per run.
        onDegraded: (message) => ctx.ui.notify(message, "warning"),
        sessionId: () => sessionId,
      });
      telemetry.register(pi);
    }
    // Issue #394 — the same first chance, a separate switch: `off` registers no
    // listener at all, and an opted-in project gets the journal writer whether
    // or not telemetry is enabled (S1, S4).
    if (loaded.config.logSession.enabled && autoLog === null) {
      autoLog = createAutoLogSessionWiring({
        root: ctx.cwd,
        enabled: loaded.config.logSession.enabled,
        publisher: loaded.config.logSession.publisher,
      });
      autoLog.register(pi);
    }
    const report = provisionEngram({
      consented: loaded.config.memory?.engram === true,
      configInvalid: !loaded.ok,
      binaryPath: resolveEngramBinary(),
      // Issue #531 — the native gentle-engram package already provides the
      // mem_* tools, so the MCP path registers nothing beside it; a set
      // ENGRAM_URL names an externally managed server and is reported as a
      // deliberate choice, not a missing binary. Pi reads the package list from
      // the user settings file and, for a trusted project, `<cwd>/.pi`.
      nativePackagePresent: isNativeEngramPackage(
        readInstalledPackageSourcesFrom(piSettingsPaths({ agentDir, cwd: ctx.cwd, projectTrusted })),
      ),
      engramUrl: process.env.ENGRAM_URL ?? null,
      // Issue #538 S7 — the override is the evidence that separates "absent"
      // from "unresolvable" when the binary does not resolve.
      engramBin: process.env.ENGRAM_BIN ?? null,
      declaredNames: declaredServerNames(pi, agentDir, ctx),
      register: mcpRegistrar(pi),
    });
    // Issue #538 — the report is a consent × runtime-health state machine: a
    // healthy opted-in install says nothing, a broken one says once what failed
    // and how to repair it, and the opt-out says nothing at all. The level is
    // the module's `notice` (it decides the outcome, so it decides how loudly
    // the outcome is delivered); the adapter only renders it.
    if (report.notice !== "silent") ctx.ui.notify(report.message, report.notice);
  });
  // Issue #913 B — the heartbeat: a turn start is the cheapest moment that
  // proves this session is still working in this worktree, so the stamp never
  // ages past the guard's ttl while the session is alive.
  pi.on("turn_start", (_event, ctx) => stampWorktreeSessionFor(ctx));
  pi.on("model_select", (event) => router.noteModelSelect(event.model));
  pi.on("thinking_level_select", (event) => router.noteThinkingLevelSelect(event.level));
  // Issue #413 — the seam-hooks session:end seam, at the session shutdown the
  // host reports (PE-001). A hook's block cannot undo a closing session, so
  // the wiring reports instead of blocking — inside its shutdown budget.
  // The promise is returned: pi awaits every `session_shutdown` handler before
  // teardown completes, so the seam's report lands before the process exits (N3).
  pi.on("session_shutdown", (_event, ctx) => hooksWiring.onSessionShutdown(toHooksContext(ctx)));
  // The inline-receipt path is impossible: a `gh pr comment` carrying a
  // REVIEW-PASS / merge-ready marker is blocked before it runs, and the reason
  // names the script that proves the receipt landed (issue #182). The guard
  // itself filters to `bash`, so every tool call is checked — nesting it under
  // one tool name would make the block unreachable for the calls it exists for.
  pi.on("tool_call", async (event, ctx) => {
    // Issue #863 — the Relay dispatch seam, before every other guard: pi fires
    // `tool_call` before the tool runs and `event.input` is mutable here, which
    // is the whole mechanism. The seam decides and the wiring resolves; pi
    // re-validates nothing after this handler, so only the two fields the caller
    // omitted are ever written, from the crate's one owner of the resolution.
    if (event.toolName === "dispatch_relay") {
      const input = event.input as unknown as Record<string, unknown>;
      const decision = relayDispatch.onToolCall({
        toolName: event.toolName,
        input,
        cwd: ctx.cwd,
        projectTrusted: ctx.isProjectTrusted(),
      });
      if (decision.kind === "block") return { block: true, reason: decision.reason };
      if (decision.kind === "fill") {
        if (decision.patch.model !== undefined) input.model = decision.patch.model;
        if (decision.patch.thinkingLevel !== undefined) input.thinkingLevel = decision.patch.thinkingLevel;
      }
      return undefined;
    }
    let command = "command" in event.input && typeof event.input.command === "string" ? event.input.command : undefined;
    // Issue #696 — the symbolic runner citation is never a shell command. The
    // mapping usually reaches the session with the skill itself (the bundle
    // injects it); a session that skimmed both still reaches bash with
    // `runner <subcommand>`, which can only answer 127 and send it hunting for a
    // binary the contract never installs. The seam refuses that form and states
    // the same canon block, so one failure becomes one lesson.
    if (event.toolName === "bash" && typeof command === "string" && command !== "") {
      const citation = parseRunnerCitation(command);
      if (citation !== null) return { block: true, reason: runnerCitationRefusal(citation, canonRunnerMapping()) };
    }
    // Issue #610 — the shell-tool-choice carrier: the cheapest decision, taken
    // before anything reads the command text, so the convention is re-made at
    // command time instead of relied on from prose read once. A rewrite lands on
    // the call itself (`event.input` is mutable) and every guard below judges the
    // command that will actually run.
    if (event.toolName === "bash" && typeof command === "string" && command !== "") {
      const posture = resolveToolChoicePosture(ctx);
      const choice: ToolChoiceDecision = enforceToolChoice(command, {
        ...(posture ?? { availability: { rg: false, bun: false } }),
        // Issue #696 — a repair hint is a claim about the session's project, so
        // the existence answer is the caller's (the classifier stays pure).
        existsPath: (rel) => existsSync(resolve(ctx.cwd, rel)),
      });
      if (choice.block) return { block: true, reason: choice.reason };
      if (typeof choice.command === "string" && choice.command !== command) {
        event.input.command = choice.command;
        command = choice.command;
      }
    }
    // Issue #1037 — the L2 closed-pattern bash pre-filter over the relay packet
    // documents. One bash command is inspected only against the published
    // direct-write pattern set aimed at a guarded packet path; a trigger refuses
    // the call naming the repair (`runner relay check <slug>`), and every other
    // command is untouched. The guard reads the command and the workspace, no
    // shell grammar beyond the closed set (S6) and no audit cost per call (S3).
    // The #444 judgment (S2/F5) rides beside the deterministic answer: asked
    // when the `command-risk` consumer is on, recorded, never authority — its
    // mapping answers `execute` on every input, so the refusal text gains a
    // signal line and the call's own verdict never moves.
    if (event.toolName === "bash" && typeof command === "string" && command !== "") {
      const bashDecision = relayBashGuard({ toolName: "bash", command, cwd: ctx.cwd });
      if (bashDecision.trigger) {
        const judgment = await relayJudgmentOf({
          command,
          path: bashDecision.paths?.[0] ?? "",
          slug: bashDecision.slug ?? "",
          pattern: bashDecision.pattern ?? "",
          cwd: ctx.cwd,
        });
        return { block: true, reason: judgment.record ? `${bashDecision.refusal} ${judgment.record}` : bashDecision.refusal };
      }
    }
    const receipt = guards.receiptGuard({ toolName: event.toolName, command }, resolveSessionGuard(ctx).receipt);
    if (receipt.block) return receipt;
    // Issue #514 — the agent-side git identity guard (Layer 1). Only a command
    // that actually performs a `git config` write pays for the config read; a
    // read-only or `-c` invocation is allowed by the parse alone.
    if (event.toolName === "bash" && typeof command === "string" && findGitConfigWrites(command).length > 0) {
      const loaded = loadConfig({ agentDir, cwd: ctx.cwd, projectTrusted: ctx.isProjectTrusted() });
      const identity = await applyGitIdentityGuard(
        command,
        // Issue #763 S3: a bash call is what a model asked to run, so its origin is
        // `agent` — it may never mint, request or renew an identity-write approval.
        { ...guardOptions(loaded.config.gitIdentity, ctx.cwd, scratchDirs(), loaded.config.guard.gitIdentity), origin: "agent" },
        {
          // A session with no UI cannot ask, so it blocks in every mode except
          // `allow`, which never asks: an unanswered prompt is not consent, and
          // guessing one is how attribution was lost before.
          interactive: ctx.hasUI === true,
          approved: (key, origin) => gitIdentityConsent.approved(ctx.cwd, key, origin),
          remember: (key, origin) => gitIdentityConsent.remember(ctx.cwd, key, origin),
          confirm: (question) =>
            ctx.ui.confirm("git identity guard", question, dialogOptions("permission")),
          notify: (message, kind) => ctx.ui.notify(message, kind),
        },
      );
      if (identity.block) return identity;
    }
    // Issue #413 — the pre:commit / pre:push seams: a bash `git commit` or
    // `git push` first runs the project's declared, consented, enabled checks,
    // and a failing check blocks the tool call with the requirement quoted.
    // Issue #654 — bash's own write containment is the operator-level permission
    // layer's (`pi install npm:@gotgenes/pi-permission-system`), which owns the
    // shell grammar, the external-directory map and the session grants. This
    // package no longer parses a command, so a bash call reaches the seams
    // without a second, differently-shaped gate in front of them.
    if (event.toolName === "bash" && typeof command === "string" && command !== "") {
      return hooksWiring.onToolCall({ toolName: event.toolName, input: { command } }, toHooksContext(ctx));
    }
    // Tier 2 path prevention (feature 60): block a write/edit to an existing
    // protected path with no matching justification record; reads and new-file
    // creates pass. Reads the same effective policy the Tier 1 gate reads.
    if (!isToolCallEventType("write", event) && !isToolCallEventType("edit", event)) return undefined;
    const targetPath = event.input.path;
    if (typeof targetPath !== "string" || targetPath === "") return undefined;
    const loaded = loadConfig({ agentDir, cwd: ctx.cwd, projectTrusted: ctx.isProjectTrusted() });
    if (!reportedDegradations && loaded.pathProtectionDegradations.length > 0) {
      reportedDegradations = true;
      for (const degradation of loaded.pathProtectionDegradations) {
        ctx.ui.notify(`pi-agentic-workflow: path protection — ${degradation.code}: ${degradation.detail}`, "warning");
      }
    }
    const absolute = isAbsolute(targetPath) ? targetPath : resolve(ctx.cwd, targetPath);
    let realRoot = ctx.cwd;
    try {
      realRoot = realpathSync(ctx.cwd);
    } catch {
      // ctx.cwd always exists; fall back to the lexical root.
    }
    // Canonicalise the target even when it does not exist yet, so the
    // containment check and the protected-glob match run on the same basis as
    // `realpathSync(ctx.cwd)` (F27) and a dangling symlink cannot route a write
    // outside the project root (F28).
    const resolvedTarget = resolveRealTarget(absolute);
    if (!resolvedTarget.ok) {
      return {
        block: true,
        reason:
          `"${targetPath}" could not be resolved (${resolvedTarget.reason}); ` +
          `path protection cannot verify it, so the write is blocked.`,
      };
    }
    const relativeTarget = normalizeTarget(relative(realRoot, resolvedTarget.real));
    // Fail closed on a target that escapes the project root: the policy is
    // repo-relative, so an out-of-root path cannot be verified (F7). OS-temp
    // scratch is the one documented exception (issue #654): a write under the
    // temp roots is not durable storage, and the permission layer's
    // `external_directory` surface is where an operator decides about durable
    // outside paths — refusing scratch here only pushed agents into bash heredocs.
    if (relativeTarget === "" || relativeTarget === ".." || relativeTarget.startsWith("../") || isAbsolute(relativeTarget)) {
      if (relativeTarget !== "" && isScratchPath(resolvedTarget.real, SCRATCH_ROOTS)) return undefined;
      return {
        block: true,
        reason:
          `"${targetPath}" resolves outside the project root (${ctx.cwd}); ` +
          `path protection cannot verify it, so the write is blocked.`,
      };
    }
    // Issue #842 S4 — the plan-close ledger guard, on the same event the path
    // protection gate runs. A write that leaves a unit doc plan-done with no
    // obligation ledger is refused here, with the reason and the repair command,
    // instead of surfacing at plan close or at the merge gate. A design-stage
    // write never fires: the due-condition is the plan, so the shipped `ask`
    // disposition costs a session nothing until the piece is owed.
    //
    // The reads are scoped to a `SPEC.md` target — a coarse pre-filter, never a
    // second copy of the rule, which stays in the guard and in `unit-lineage`.
    const input = event.input as { content?: unknown; edits?: unknown };
    // Issue #1016 — the Complete-transition packet gate: a write/edit that
    // leaves a relay packet's status.md at `State: Complete` runs the same
    // packet fault set `relay check` prints and is refused while any fault
    // remains. Scoped to the packet path, so an ordinary write pays no check.
    if (relativeTarget.includes(".agentic-workflow/relays/") && relativeTarget.endsWith("/status.md")) {
      const completeDecision = relayCompleteGuard({
        toolName: event.toolName,
        path: relativeTarget,
        workspace: ctx.cwd,
        content: typeof input.content === "string" ? input.content : undefined,
        edits: Array.isArray(input.edits) ? (input.edits as Array<{ oldText: string; newText: string }>) : undefined,
        current: existsSync(absolute) ? readFileSync(absolute, "utf8") : null,
      });
      if (completeDecision.block) return { block: true, reason: completeDecision.reason };
    }
    if (relativeTarget === "SPEC.md" || relativeTarget.endsWith("/SPEC.md")) {
      const separateLedgerFile = join(dirname(absolute), "planning-obligations.md");
      const ledgerDecision = planLedgerGuard(
        {
          toolName: event.toolName,
          path: relativeTarget,
          content: typeof input.content === "string" ? input.content : undefined,
          edits: Array.isArray(input.edits) ? (input.edits as Array<{ oldText: string; newText: string }>) : undefined,
          current: existsSync(absolute) ? readFileSync(absolute, "utf8") : null,
          separateLedgerText: existsSync(separateLedgerFile) ? readFileSync(separateLedgerFile, "utf8") : null,
        },
        resolveSessionGuard(ctx).planLedger,
      );
      if (ledgerDecision.block) return { block: true, reason: ledgerDecision.reason };
    }
    // Lazy: read the records corpus (every unit's decisions.md) only once the
    // target is a known existing protected path, never on every write/edit (F13).
    if (!existsSync(absolute)) return undefined;
    if (!isProtectedPath(loaded.config.pathProtection, relativeTarget)) return undefined;
    const decision = evaluateToolCall({
      toolName: event.toolName,
      targetPath: relativeTarget,
      targetExists: true,
      policy: loaded.config.pathProtection,
      recordsText: collectRecordTexts(ctx.cwd),
    });
    return decision.block ? { block: true, reason: decision.reason } : undefined;
  });
  // Issue #413 — the post:commit seam: a `git commit` that already ran lets
  // its declared post-seam checks report; a failure cannot block retroactively,
  // so it arrives as a warning notice (declared, never silent).
  pi.on("tool_result", (event, ctx) => {
    const command = typeof event.input?.command === "string" ? event.input.command : undefined;
    // Issue #1037 — the session's own record: every tool execution the host
    // reports is attributed by its tool name and path, so the L3 settle audit
    // reads the record and never re-parses a bash command's text (S3/S4).
    const input = (event.input ?? {}) as { path?: unknown };
    if (typeof event.toolName === "string") {
      sessionAttributions.push({
        toolName: event.toolName,
        path: typeof input.path === "string" ? input.path : "",
        cwd: ctx.cwd,
      });
    }
    if (event.toolName !== "bash" || command === undefined) return undefined;
    void hooksWiring.onToolResult({ toolName: event.toolName, input: { command }, isError: event.isError }, toHooksContext(ctx));
    return undefined;
  });
  pi.on("agent_settled", (event, ctx) => {
    // pi 1.1.0+: event may carry { aborted: true }
    const aborted = (event as unknown as Record<string, unknown>)?.aborted === true;
    void settleRun(ctx, aborted);
  });

  /**
   * Settle the run: the router, the episode, the terminal hygiene — and the
   * issue #1037 L3 audit of the relay packet documents at that boundary.
   */
  const settleRun = (ctx: ExtensionContext, aborted: boolean): void => {
    // Issue #1037 — the L3 settle audit: the guarded packet documents' shas,
    // before vs after. A change with a legitimate writer's record (the same
    // write/edit channel that produced the before-snapshot) is permitted and
    // left written; a change with no legitimate writer is a finding with the
    // derived undo/retry. It never blocks and never stops the lane — the
    // finding is the receipt (the net under L2's closed trigger set).
    if (packetSnapshotBefore !== null) {
      const after = packetSnapshot(ctx.cwd);
      const before = packetSnapshotBefore;
      // The window's own record: the executions the accumulator saw while this
      // snapshot pair was live, emptied after the audit reads it so a record
      // never outlives its settle (F3) — a stale write from an earlier settle
      // must not permit a later one's change.
      const windowAttributions = [...sessionAttributions];
      sessionAttributions.length = 0;
      // The rows carry the documents' own shas (F4): the pair the audit reads is
      // what `shaOf(document bytes)` produces, so a finding's undo evidence is
      // re-hashable against the file — never a digest of a digest.
      const snapshots = Object.entries(before)
        .filter(([path]) => after[path] !== before[path])
        .map(([path, value]) => ({
          slug: /^\.agentic-workflow\/relays\/([^/]+)\//u.exec(path)?.[1] ?? "",
          path,
          before: value,
          after: after[path],
        }));
      const audit = auditRelaySettle(snapshots, windowAttributions);
      for (const finding of audit.findings) {
        ctx.ui.notify(
          `relay packet audit — ${finding.path} changed with no legitimate writer: ${finding.undo}`,
          "warning",
        );
      }
      packetSnapshotBefore = after;
    }
    void router.settle(toInvocationContext(ctx), aborted);
    // Issue #174: the episode lifecycle settles on the same event — the stop
    // is dispatched through `sendUserMessage`, which Pi defers while the
    // settled actions drain, so it lands right after the restore and an abort
    // still clears the package-owned episode.
    void stateFlow.settle(aborted);
    // Terminal hygiene is said out loud once the turn is over; a clean tree
    // stays silent. The probe is time-bounded (2000 ms) and swallows timeout,
    // spawn error and non-zero status, so an unresponsive git can never park
    // the settled turn — best-effort by construction (issue #182 F4).
    // The dirty-worktree warning still fires on abort (an aborted run is exactly
    // when half-applied edits can be left behind).
    const warning = guards.dirtyWorktreeWarning(readGitStatusBounded(ctx.cwd));
    if (warning) ctx.ui.notify(warning, "warning");
    // The second settled-turn notice (issue #429): a session that invoked
    // `/log-session` and left no entry is never allowed to end in silence. The
    // check is a file read of this session's own record — no git, no spawn, no
    // state for another session.
    const missed = invocations.check(ctx.cwd, sessionIdOf(ctx));
    if (missed) ctx.ui.notify(missed, "warning");
  };
}

/**
 * Issue #1037 — the packet slugs under a workspace's relay root. The relay
 * root itself is the crate's own constant (read through the guard module's
 * owner, never re-declared here).
 */
function relayPacketRoots(workspace: string): string[] {
  const root = join(workspace, ".agentic-workflow", "relays");
  try {
    return readdirSync(root, { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && existsSync(join(root, entry.name, "status.md")))
      .map((entry) => entry.name)
      .sort();
  } catch {
    return [];
  }
}

/**
 * Issue #654 — the OS-temp scratch roots Tier 2's containment excepts, in both
 * spellings the filesystem may hand back (the `mktemp` mandate writes there).
 * Computed once at load: a symlinked temp root resolves to one prefix, and the
 * per-call comparison is a prefix test.
 */
const SCRATCH_ROOTS = [...new Set(
  [tmpdir(), "/tmp", "/var/tmp"].flatMap((path) => {
    try {
      return [path, realpathSync(path)];
    } catch {
      return [path];
    }
  }),
)];

// Exported so the settings console (P4) names the same command without relisting it.
export { SETTINGS_COMMAND };
void thinkingLevelsInSyncWithPi;
