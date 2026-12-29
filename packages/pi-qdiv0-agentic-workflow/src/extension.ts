// src/extension.ts
// The companion's Pi extension entry: registers the QDivZero preset into the
// main package's provider-preset seam at load time (issue #1124 S1/S2/S3) and
// donates the Clef 2 decision profile into the #444 decision substrate (S4).
// The main package never names a provider; this file is the only place the two
// meet.
//
// Registration is idempotent (the seam's registry replaces by provider id), so
// both the top-level side effect and the extension call are safe.

import { registerProviderPreset } from "@gtrabanco/pi-core/config/presets";
import {
  DECISION_DIRECT_ENV,
  applyDecisionDefaultOn,
  type DecisionDefaultOnResult,
} from "@gtrabanco/pi-core/config/decision-materialization";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { getAgentDir } from "@earendil-works/pi-coding-agent";
import { PROVIDER, PROFILES, DEFAULT_PROFILE, resolvePresetProfile } from "./preset.js";
import { QDIV0_DECISION_PROFILE, registerQdiv0DecisionProfile } from "./decision-profile.js";

/** The declared decision env trio, re-exported for the companion's consumers. */
export { DECISION_DIRECT_ENV };

/** The lines this process already said — one per distinct decision, never per load. */
const reported = new Set<string>();

/** Clears the once-per-process memo; the seam's tests own their own dialect. */
export function resetDecisionDefaultReports(): void {
  reported.clear();
}

/** Where a report goes when no host seam is injected: stderr, never stdout. */
function reportToStderr(line: string, kind: "info" | "warning"): void {
  process.stderr.write(`${kind === "warning" ? "warning: " : ""}${line}\n`);
}

export interface Qdiv0DecisionDefaultDeps {
  /** The host's agent directory; defaults to Pi's own (`getAgentDir()`). */
  readonly agentDir?: string;
  /** The project directory the config reader resolves from; defaults to `process.cwd()`. */
  readonly cwd?: string;
  /** Where the profile's `auth_env_var` is read from; defaults to `process.env`. */
  readonly env?: Record<string, string | undefined>;
  /** The process surface the exported trio lands in; defaults to `process.env`. */
  readonly processEnv?: Record<string, string | undefined>;
  /** Where the one operator-facing detail line goes; defaults to stderr. */
  readonly report?: (line: string, kind: "info" | "warning") => void;
}

/**
 * Apply the qdiv0 decision donation to this process's env surface (unit 1138
 * P3): the env trio `AGENTIC_WORKFLOW_SIGNAL_*` reaches `signal run`'s provider
 * resolution when operator config is absent and `QDIV0_API_KEY` is present.
 *
 * Mirrors the nan embed analog's module-top call after `register()`: the
 * planner owns the whole decision (operator config wins, absent credential
 * withholds, a self-exported trio is withdrawn before the next decision), and
 * the detail line is said once per process.
 */
export function applyQdiv0DecisionDefault(deps: Qdiv0DecisionDefaultDeps = {}): DecisionDefaultOnResult {
  const report = deps.report ?? reportToStderr;
  const result = applyDecisionDefaultOn({
    entry: { provider: PROVIDER, profile: QDIV0_DECISION_PROFILE },
    agentDir: deps.agentDir ?? getAgentDir(),
    cwd: deps.cwd ?? process.cwd(),
    env: deps.env,
    processEnv: deps.processEnv,
  });
  if (result.plan.detail === null) return result;
  const line = `pi-qdiv0-agentic-workflow: ${result.plan.detail}`;
  if (reported.has(line)) return result;
  reported.add(line);
  report(line, result.plan.reason === "unreadable-config" ? "warning" : "info");
  return result;
}

function register(): void {
  registerProviderPreset({
    provider: PROVIDER,
    profiles: PROFILES,
    defaultProfile: DEFAULT_PROFILE,
    // The resolve the seam hands the resolver is the bare catalog member
    // (`balanced`, `unlimited`); `resolvePresetProfile` folds it back onto the
    // catalog id, so both spellings reach the same ladder.
    resolveProfile: ({ config, profile }) =>
      resolvePresetProfile({ tierRouting: config.tierRouting, profile }),
  });
  // S4: the Clef 2 decision donation — data only, shadow-first, nothing
  // activates without the owner's credential (#444 / #1138).
  registerQdiv0DecisionProfile();
  // Unit 1138 P3: apply the donation to the env channel right after the
  // registration that publishes it, so `signal run` in a spawned runner
  // resolves it without a config block (mirrors nan's embed analog).
  applyQdiv0DecisionDefault();
}

register();

export default function extension(pi?: ExtensionAPI): void {
  register();
  // The host may carry a `registerCommand` surface; this preset ships no
  // command of its own beyond the preset registration, so nothing else is
  // registered here.
  void pi;
}
