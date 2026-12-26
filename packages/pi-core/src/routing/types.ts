import type { ThinkingLevel } from "../config/types.js";
import type { ProfileDemotion } from "./state.js";

/**
 * The command-surface vocabulary (SPEC "Command surface (api)").
 *
 * Each type here is a NARROWER view of Pi's own API, declared structurally so
 * the routing layer can be tested with plain objects instead of a live session.
 * The one Pi type the router must never touch is the model: Pi's `Model` carries
 * credentials and capability data the package has no business rebuilding, so the
 * router holds it as an opaque `M` and only ever passes back what it received —
 * which is why `setModel` needs no cast in the adapter.
 */

/** A routed slash command: the friendly name plus the canonical skill it runs. */
export interface WorkflowCommand {
  /** Slash name users type, without the leading slash. Equals the skill `name:`. */
  name: string;
  /** Bundled skill directory whose `SKILL.md` is expanded on dispatch. */
  skill: string;
  /** Frontmatter description, shown in Pi's command list. */
  description?: string;
}

/** The identity of a model — all this package reads off Pi's `Model`. */
export interface ModelRef {
  provider: string;
  id: string;
}

export const modelRefKey = (model: ModelRef): string => `${model.provider}/${model.id}`;

/** Model availability: the two questions AC9 asks before a route is applied. */
export interface ModelLookup<M extends ModelRef = ModelRef> {
  find(provider: string, modelId: string): M | undefined;
  hasConfiguredAuth(model: M): boolean;
}

/** The `ExtensionAPI` members that change or run the session. */
export interface ExtensionSurface<M extends ModelRef = ModelRef> {
  sendUserMessage(content: string, options?: { expandPromptTemplates?: boolean }): void;
  /** Resolve a model reference; false when it cannot be used or selected. */
  setModel(model: M): Promise<boolean>;
  getThinkingLevel(): ThinkingLevel;
  setThinkingLevel(level: ThinkingLevel): void;
}

/** Options for the optional rich picker (OB-1, OB-3, P4/P6). */
export interface PickerOptions {
  /** The value already in force, preselected when the picker opens (OB-3). */
  initial?: string;
  /** Allow selecting several entries (bulk apply/clear, P6). */
  multiple?: boolean;
}

/**
 * What a dialog waits for, reported as blocked program status (OSC 7501) so a
 * program-status terminal renders it as the right kind of request. Pi's closed
 * set is `permission | question | auth`; this package opens no login prompt, so
 * it never states `auth` (issue #752 S3).
 */
export type DialogBlockedKind = "question" | "permission";

/** The interactive slice of `ctx.ui` the settings console uses (AC10). */
export interface SettingsUi {
  /** `blockedKind` is forwarded to the host's dialog options (Pi 1.6.1+). */
  select(
    title: string,
    options: readonly string[],
    blockedKind?: DialogBlockedKind,
  ): Promise<string | undefined> | string | undefined;
  input(
    title: string,
    placeholder?: string,
    blockedKind?: DialogBlockedKind,
  ): Promise<string | undefined> | string | undefined;
  confirm(title: string, message: string, blockedKind?: DialogBlockedKind): Promise<boolean> | boolean;
  notify(message: string, kind?: "info" | "warning" | "error"): void;
  /**
   * Optional rich picker: filterable, windowed, with a position indicator and a
   * preselected current value. A structural superset — a caller without it
   * falls back to `select`/`input`. Returns `readonly string[]` when `multiple`.
   */
  pick?(
    title: string,
    options: readonly string[],
    opts?: PickerOptions,
  ): Promise<string | readonly string[] | undefined> | string | readonly string[] | undefined;
}

/**
 * Everything a command handler needs from the invocation, reduced to what we
 * read. `ModelLookup` is part of it because Pi exposes the registry through the
 * context, not through the API object.
 */
export interface InvocationContext<M extends ModelRef = ModelRef> extends ModelLookup<M> {
  readonly cwd: string;
  /** The session's current model, or undefined when none is selected. */
  readonly model: M | undefined;
  isIdle(): boolean;
  isProjectTrusted(): boolean;
  /**
   * Pi's `ExtensionCommandContext.waitForIdle` — the bridge that lets a command
   * await the agent's full settle (automatic retries, auto-compaction and
   * queued continuations included). Present only in command contexts, where
   * waiting is safe; an event context answers nothing, so a consumer that
   * awaits settle treats an absent wait as already-settled.
   */
  waitForIdle?(): Promise<void>;
  /**
   * The id the host names for this session, or undefined when it names none
   * (issue #429). Read-only and never invented: the invocation record keys on it
   * so one session can neither adopt nor clear another's record.
   */
  readonly sessionId?: string;
  /** Pi's `ctx.ui.notify` — the only channel an extension has to the operator. */
  notify(message: string, kind?: "info" | "warning" | "error"): void;
  /** Pi's `ctx.ui`. Routing only notifies through it; the console also asks. */
  readonly ui: SettingsUi;
  /** Pi's `ctx.modelRegistry.getAll()` — what the console can offer to pick from. */
  availableModels(): readonly M[];
}

export type RefusalReason =
  | "invalid-config"
  | "busy"
  | "routed-turn-in-flight"
  | "unavailable-route"
  /** `sendUserMessage` itself threw: the turn never started, so the routing is undone. */
  | "dispatch-failed"
  /** Issue #174: the stateFlow backend is absent and `onBackendMissing` is `"refuse"`. */
  | "state-flow-backend-missing";

export type DispatchOutcome =
  | { status: "dispatched"; routed: boolean; hintShown: boolean; profileSwitched?: { from: string; to: string }; deferred?: boolean }
  | { status: "refused"; reason: RefusalReason; message: string };

/** Slash name of the settings console (SPEC S4, AC3, AC10). */
/** The native conductor command (feature 62): sensor → decide → invoke loop. */
export const ADVANCE_COMMAND = "advance";

/**
 * The native doc-index command (issue #443 S5): one progressive, resumable sync
 * plus its report. Code, not a skill — no `SKILL.md`, no argument hint.
 */
export const AW_INDEX_COMMAND = "aw-index";

/**
 * The two lane entries (issue #669): `/flow` drives a unit through the closed
 * catalog — sense, decide, hand one step over — and `/draft` is the same program
 * stopped after the plan. Both are code, not skills: no `SKILL.md`, no argument
 * hint, no catalogue entry.
 */
export const FLOW_COMMAND = "flow";
export const DRAFT_COMMAND = "draft";

export const SETTINGS_COMMAND = "agentic-workflow-settings";
/** Shorthand alias for the same console — a pointer to the same handler, never a separate route (OB-5, AC6). */
export const SETTINGS_COMMAND_ALIAS = "aw-settings";

/**
 * The router, as the settings console needs it: two verbs, already bound to the
 * session they act on. Declared once because both the console's deps and the
 * factory's handler type speak it, and a console that could call `settle` or
 * `dispatch` would be a second owner of the latch.
 */
export interface RoutingControls {
  inFlight(): boolean;
  undoInFlight(): Promise<boolean>;
  /** The active profile demotion, when one is recorded (visible/clearable). */
  profileDemotion?(): ProfileDemotion | undefined;
  /** Clear the recorded profile demotion (feature 63 rotate action, issue #1032). */
  clearProfileDemotion?(): boolean;
}
