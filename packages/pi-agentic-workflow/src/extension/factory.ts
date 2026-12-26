import { loadConfig } from "@gtrabanco/pi-core/config/load";
import type { LoadedConfig } from "@gtrabanco/pi-core/config/load";
import { readCatalogue } from "@gtrabanco/pi-core/routing/catalogue";
import type { Catalogue } from "@gtrabanco/pi-core/routing/catalogue";
import { createRouter } from "@gtrabanco/pi-core/routing/dispatch";
import type { Router } from "@gtrabanco/pi-core/routing/dispatch";
import { dirtyWorktreeWarning, receiptGuard } from "./receipt-guard.js";
import { planLedgerGuard } from "@gtrabanco/pi-core/guards/plan-ledger";
import { relayCompleteGuard } from "@gtrabanco/pi-core/guards/relay-complete";
import { ADVANCE_COMMAND, SETTINGS_COMMAND, SETTINGS_COMMAND_ALIAS } from "@gtrabanco/pi-core/routing/types";
import { registerAwIndexCommand } from "./aw-index-command.js";
import type { AwIndexCommandDeps } from "./aw-index-command.js";
import { registerAdvanceCommand } from "./conductor-command.js";
import { DRAFT_COMMAND, FLOW_COMMAND, registerFlowCommands } from "./flow-command.js";
import { LOG_SESSION_COMMAND, registerLogSessionCommand } from "./log-session-command.js";
import type { PlanInvocation } from "./log-session-command.js";
import { createWorkflowTools } from "./workflow-tools.js";
import type { WorkflowToolSpec, WorkflowToolsDeps } from "./workflow-tools.js";
import { relayDispatchToolSpec } from "./relay-dispatch-tool.js";
import type { RelayDispatchExtension, RelayDispatchHost } from "./relay-dispatch-tool.js";
import { relayJudgmentOf } from "./relay-judgment.js";
import type { ExtensionSurface, InvocationContext, ModelRef, RoutingControls } from "@gtrabanco/pi-core/routing/types";
import type { HintStore } from "@gtrabanco/pi-core/routing/state";
import { createProfileStateStore, stateFilePath } from "@gtrabanco/pi-core/routing/state";

/**
 * The Pi-free half of the extension entry (SPEC "Command surface (api)").
 *
 * Given something that can register commands and a surface shaped like
 * `ExtensionAPI`, this wires one command per bundled public skill plus the
 * settings console, and returns the router that owns model lifecycle. Every
 * behaviour in AC3–AC12 is reachable from here, so `index.ts` stays a thin
 * adapter over Pi's real objects and nothing has to be tested against a live
 * session. `M` is the session model type — Pi's `Model` in production, a plain
 * `{provider, id}` in tests.
 */

export interface CommandRegistrar<M extends ModelRef = ModelRef> {
  registerCommand(
    name: string,
    options: {
      description?: string;
      handler: (args: string, ctx: InvocationContext<M>) => void | Promise<void>;
    },
  ): void;
}

/** What the settings command presents (SPEC S4): the console, over the same files. */
export type SettingsHandler<M extends ModelRef = ModelRef> = (input: {
  catalogue: Catalogue;
  ctx: InvocationContext<M>;
  /** Lets the console show and release a latch the operator can otherwise wait on. */
  routing: RoutingControls;
}) => unknown;

export interface ExtensionDeps<M extends ModelRef = ModelRef> {
  registrar: CommandRegistrar<M>;
  /**
   * Issue #274: the deferred workflow-tool registrar. Optional so a session
   * that registers no tools (and every existing double) is unaffected; when
   * present it receives the tool objects the adapter builds from the Pi-free
   * specs of `workflow-tools.ts`.
   */
  toolRegistrar?: { registerTool(tool: unknown): void };
  /**
   * Issue #678: the workflow tools' own seams (spawn, sensor, runtime bin),
   * threaded to `createWorkflowTools` so a suite can drive the registered tools
   * without a live spawn. Production passes none and the module's defaults run.
   */
  workflowTools?: WorkflowToolsDeps;
  /**
   * Issue #678: the tool-object builder — the host-convention translation the
   * adapter owns (`index.ts` turns the Pi-free `execute(params, cwd)` into
   * `execute(toolCallId, params, signal, onUpdate, ctx)`). Defaults to the
   * identity, so a suite that registers the specs raw observes exactly what it
   * always did; the shipped adapter always passes its own.
   */
  toolShipping?: (tool: WorkflowToolSpec) => unknown;
  /**
   * Issue #963 — the crate-owned leg-dispatch tool's host seams: the pi-web
   * event bus (`pi.events`) the bridge transport emits on, and the consented
   * extension transports `auto` probes. Absent → the tool still registers and
   * resolves `subagent`, refusing named on a transport it has no host for.
   */
  relayDispatch?: {
    host?: RelayDispatchHost;
    env?: Record<string, string | undefined>;
    extensions?: RelayDispatchExtension[];
  };
  /** Pi's API is session-bound, so the router resolves the surface per call. */
  surface: (ctx: InvocationContext<M>) => ExtensionSurface<M>;
  /** Directory holding the bundled `skills/` tree. */
  skillsDir: string;
  /** Global agent directory, from Pi's `getAgentDir()`. */
  agentDir: string;
  hint: HintStore;
  settings: SettingsHandler<M>;
  /** Overridable so a test can hand the router an in-memory configuration. */
  loadConfig?: (ctx: InvocationContext<M>) => LoadedConfig;
  /** P4: profile demotion state store (optional — defaults to file-backed). */
  profileState?: import("@gtrabanco/pi-core/routing/state").ProfileStateStore;
  /** Issue #174: the state-flow episode lifecycle (optional — absent on a host
   *  without the wiring, and injectable in tests). */
  stateFlow?: import("@gtrabanco/pi-core/stateflow/lifecycle").StateFlowLifecycle;
  /**
   * Feature 67 D5/AC9: the Serena readiness nudge. Consulted at the first
   * workflow-command dispatch, so a session that never starts through
   * `session_start` still hears it once.
   */
  serenaReadiness?: import("@gtrabanco/pi-core/routing/serena-readiness").SerenaReadinessGate;
  /**
   * Issue #429: the seams of the `/log-session` code door — the Pi-free core
   * supplies all three in production, and a suite injects them to own the
   * clock, the writer run and the settled-turn read.
   */
  logSession?: {
    readonly plan?: PlanInvocation;
    readonly now?: () => number;
    readonly bin?: string;
    readonly run?: import("../log-session-invocation.js").WriterSpawn;
    readonly crateBin?: string | null;
  };
  /**
   * Issue #443 S5: the seams of the native `/aw-index` command — the runner
   * spawn and the entry-point resolution, both real in production and injected
   * by the suite that owns argv, cwd and exit status.
   */
  awIndex?: AwIndexCommandDeps;
  /**
   * Issue #669: the two lane entries' runner seams (`/flow` and `/draft`). The
   * dispatch seam is this factory's own router, so it is not injectable: a
   * suite that wants to observe the hand-off injects `run` and reads the block
   * the handler received.
   */
  flow?: Omit<import("./flow-command.js").FlowCommandDeps<M>, "dispatch">;
}

export interface ExtensionHandle<M extends ModelRef = ModelRef> {
  router: Router<M>;
  catalogue: Catalogue;
  /**
   * The Pi-free predicates the adapter (`index.ts`) binds to Pi's lifecycle
   * events: the inline-receipt block guard and the dirty-worktree notice. They
   * travel with the handle so the entry stays a thin translation layer and the
   * decisions are unit-tested with no session (issue #182).
   */
  guards: {
    receiptGuard: typeof receiptGuard;
    planLedgerGuard: typeof planLedgerGuard;
    relayCompleteGuard: typeof relayCompleteGuard;
    relayJudgmentOf: typeof relayJudgmentOf;
    dirtyWorktreeWarning: typeof dirtyWorktreeWarning;
  };
}

export function createExtension<M extends ModelRef = ModelRef>(deps: ExtensionDeps<M>): ExtensionHandle<M> {
  const { registrar, surface, skillsDir, agentDir, hint, settings } = deps;
  const catalogue = readCatalogue(skillsDir);

  const read = (ctx: InvocationContext<M>): LoadedConfig =>
    deps.loadConfig?.(ctx) ?? loadConfig({ agentDir, cwd: ctx.cwd, projectTrusted: ctx.isProjectTrusted() });

  // A skill that cannot become a command is a packaging fact the operator must
  // see, and Pi exposes notifications only through the invocation context — so
  // the first command run in the session carries the report, once.
  let reported = catalogue.issues.length === 0;
  const reportCatalogueIssues = (ctx: InvocationContext<M>): void => {
    if (reported) return;
    reported = true;
    for (const issue of catalogue.issues) {
      ctx.notify(`pi-agentic-workflow: skills/${issue.dir}: ${issue.message}`, "warning");
    }
  };

  const knownCommands = new Set<string>([
    ...catalogue.commands.map((entry) => entry.name),
    ADVANCE_COMMAND,
    SETTINGS_COMMAND,
    SETTINGS_COMMAND_ALIAS,
    FLOW_COMMAND,
    DRAFT_COMMAND,
  ]);
  // P4: build the profile state store when not provided.
  const profileState = deps.profileState ?? createProfileStateStore({ path: stateFilePath(agentDir) });
  const router = createRouter<M>({ surface, loadConfig: read, hint, settingsCommand: SETTINGS_COMMAND, knownCommands, profileState, stateFlow: deps.stateFlow });

  // Said once per state, not once per command: the gate latches in memory for
  // this session and in the package's state file for later ones.
  const reportSerenaReadiness = (ctx: InvocationContext<M>): void => {
    const message = deps.serenaReadiness?.check(ctx.cwd);
    if (message) ctx.notify(message, "warning");
  };

  for (const command of catalogue.commands) {
    // Issue #429: a name this package owns in code is registered by its handler,
    // not by the prose dispatch. The catalogue entry stays (routing, the console
    // and the typo report read it), and the name is claimed exactly once — Pi
    // keeps duplicates and suffixes them (`/log-session:1`), so a second door
    // beside this one is the failure, not the fallback. One binding site, so the
    // next anchored command lands here and nowhere else.
    if (command.name === LOG_SESSION_COMMAND) {
      registerLogSessionCommand<M>(registrar, {
        command,
        dispatch: (entry, args, ctx) => router.dispatch(entry, args, ctx),
        ...(deps.logSession ?? {}),
      });
      continue;
    }
    registrar.registerCommand(command.name, {
      ...(command.description ? { description: command.description } : {}),
      handler: async (args, ctx) => {
        reportCatalogueIssues(ctx);
        reportSerenaReadiness(ctx);
        await router.dispatch(command, args, ctx);
      },
    });
  }

  // One handler for both names — `/aw-settings` is a pointer to the same console
  // and the same two config files, never a separate route surface (OB-5, AC6).
  const settingsHandler = async (_args: string, ctx: InvocationContext<M>): Promise<void> => {
    reportCatalogueIssues(ctx);
    reportSerenaReadiness(ctx);
    // Bound for the console: two verbs and the session they act on, so it cannot
    // reach for `settle` or `dispatch` by accident.
    const routing = {
      inFlight: () => router.inFlight(),
      undoInFlight: () => router.undoInFlight(ctx),
      profileDemotion: () => router.profileDemotion(),
      clearProfileDemotion: () => router.clearProfileDemotion(),
    };
    try {
      await settings({ catalogue, ctx, routing });
    } catch (error) {
      // A console that dies mid-question must say so, not take the session down.
      ctx.notify(`Settings could not be opened: ${(error as Error).message}`, "error");
    }
  };

  // The native conductor command (feature 62): registered in code, not derived
  // from a skill dir, and able to invoke every catalogue command by name.
  registerAdvanceCommand(registrar, { router, readConfig: read }, knownCommands);

  // The native doc-index command (issue #443 S5): one code door beside the
  // conductor, with no skill dir behind it and no catalogue entry to keep.
  registerAwIndexCommand<M>(registrar, deps.awIndex ?? {});

  // The two lane entries (issue #669): `/flow` drives a unit through the closed
  // catalog and `/draft` stops after the plan. Both hand their step over through
  // the same dispatch every catalogue command uses, so the handed step is an
  // ordinary invocation and no second routing path exists.
  registerFlowCommands<M>(registrar, {
    dispatch: async (command, ctx) => {
      const body = command.replace(/^\//u, "").trim();
      const at = body.indexOf(" ");
      const name = at === -1 ? body : body.slice(0, at);
      const forwarded = at === -1 ? "" : body.slice(at + 1).trim();
      reportCatalogueIssues(ctx);
      reportSerenaReadiness(ctx);
      const outcome = await router.dispatch({ name, skill: name }, forwarded, ctx);
      // A dispatched routed turn settles before the dispatch resolves so a
      // re-sense reads the hand's own disk state (INV-004, issue #766). Pi's
      // waitForIdle covers automatic retries, auto-compaction and queued
      // continuations; a refusal reports at once — nothing to wait for.
      if (outcome.status === "dispatched") await ctx.waitForIdle?.();
      return outcome;
    },
    ...(deps.flow ?? {}),
  });

  registrar.registerCommand(SETTINGS_COMMAND, {
    description: "Show and configure per-command model routing",
    handler: settingsHandler,
  });
  registrar.registerCommand(SETTINGS_COMMAND_ALIAS, {
    description: "Show and configure per-command model routing",
    handler: settingsHandler,
  });

  // Issue #274 — the deferred tool surface: the envelope-emitting scripts as
  // thin wrappers over the same spawns the skills take. Deferred exposure
  // means registration costs the session nothing until `tool_search` or a
  // codemode script reaches for one. Issue #678: the object each spec is
  // registered as comes from `toolShipping` — the adapter's host-convention
  // translation, which reads `ctx.cwd`; the factory's default is the identity,
  // so nothing about a spec-only double changes.
  if (deps.toolRegistrar) {
    const ship = deps.toolShipping ?? ((tool: WorkflowToolSpec) => tool);
    const specs: WorkflowToolSpec[] = [...createWorkflowTools(deps.workflowTools ?? {})];
    // Issue #963 — the crate-owned leg-dispatch tool registers beside its
    // `agentic_workflow_*` siblings (D1); pi-relay's `dispatch_relay` stays for
    // foreign packets and the namespace prefix keeps the two tokens distinct.
    if (deps.relayDispatch !== undefined) {
      specs.push(
        relayDispatchToolSpec({
          host: deps.relayDispatch.host,
          env: deps.relayDispatch.env,
          extensions: deps.relayDispatch.extensions,
          agentDir: () => deps.agentDir,
        }),
      );
    }
    for (const tool of specs) {
      deps.toolRegistrar.registerTool(ship(tool));
    }
  }

  return { router, catalogue, guards: { receiptGuard, planLedgerGuard, relayCompleteGuard, relayJudgmentOf, dirtyWorktreeWarning } };
}
