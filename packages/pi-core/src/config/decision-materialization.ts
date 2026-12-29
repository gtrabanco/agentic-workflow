// src/config/decision-materialization.ts
// The decision-profile donation's materialization pair (unit 1138, P1).
//
// The embed analog (`embed-profile.ts`'s `planEmbedDefaultOn`/
// `applyEmbedDefaultOn`) ships its donation to the crate over the env channel;
// this pair does the same for a decision profile. Three rules, mirrored from
// the analog:
//
//   * **The credential is the gate.** A donation whose `auth_env_var` is
//     absent or empty withholds — nothing is written.
//   * **Operator config wins.** A `decisions.provider` block the operator wrote
//     outranks the donation: the planner withholds and the trio is never
//     exported. `provider: null` is the shipped default and is not a block.
//   * **A trio this resolver wrote is withdrawn before the next decision.** An
//     operator config written later in the same session wins, and a
//     hand-written export is never mistaken for the resolver's own write.
//
// Nothing here names a provider: the profile is data handed in by the seam.

import { readFileSync } from "node:fs";

import {
  BASE_CONFIG_SECTIONS,
  BASE_CONFIG_STEM,
  resolveConfigDocuments,
} from "@gtrabanco/agentic-workflow-schema";

import { join } from "node:path";

import type { DecisionProfile, RegisteredDecisionProfile } from "./decision-profiles.js";

/** The config file names a scope may carry, in the order the loader tries them. */
const CONFIG_FILE_NAMES = [".json", ".jsonc", ".json5"].map((ext) => `${BASE_CONFIG_STEM}${ext}`);

/**
 * The crate's direct env-var names for the decision provider, spelled once here
 * because the crate keeps its copy private. These three names *are* the
 * crate's public surface — `AGENTIC_WORKFLOW_SIGNAL_*` is the documented
 * env-only decision path — so every caller imports this object instead of
 * re-typing a string.
 */
export const DECISION_DIRECT_ENV = Object.freeze({
  baseUrl: "AGENTIC_WORKFLOW_SIGNAL_BASE_URL",
  model: "AGENTIC_WORKFLOW_SIGNAL_MODEL",
  apiKey: "AGENTIC_WORKFLOW_SIGNAL_API_KEY",
});

/** Why the decision default-on decision went the way it did — the closed set. */
export const DECISION_DEFAULT_ON_REASONS = Object.freeze([
  "default-on",
  "explicit-provider-block",
  "no-credential",
  "operator-environment",
  "unreadable-config",
] as const);
export type DecisionDefaultOnReason = (typeof DECISION_DEFAULT_ON_REASONS)[number];

/** The decision: whether to inject, why, and the exact variables to export. */
export interface DecisionDefaultOnPlan {
  readonly provider: string;
  readonly reason: DecisionDefaultOnReason;
  /** True only when every variable in `env` may be exported. */
  readonly inject: boolean;
  /** The variables to export; empty whenever `inject` is false. */
  readonly env: Readonly<Record<string, string>>;
  /** The operator-facing line the extension prints when the default applies. */
  readonly detail: string | null;
}

export interface DecisionDefaultOnDeps {
  readonly entry: RegisteredDecisionProfile;
  /** The host's agent directory (Pi's `getAgentDir()`), injected — never read here. */
  readonly agentDir: string;
  /** The project directory the config reader resolves from. */
  readonly cwd: string;
  /**
   * Where the profile's `auth_env_var` is read from; defaults to `process.env`.
   * Kept separate from `processEnv` so a caller can inject a credential without
   * pretending it already lives in the process.
   */
  readonly env?: Record<string, string | undefined>;
  /**
   * The process surface the exported variables land in, and the one an
   * operator's own exports are read from. Defaults to `process.env`.
   */
  readonly processEnv?: Record<string, string | undefined>;
  /**
   * Reads one absolute path's text, or `null` when the file is absent. Defaults
   * to the real filesystem: the extension load is the production caller and it
   * has no file seam of its own, so the resolver owns the default read and a
   * suite injects its own bytes.
   */
  readonly readFile?: (path: string) => string | null;
}

/**
 * The trios this resolver exported in this process, keyed by provider — the one
 * witness of authorship a hand-written export can never produce. Process-global
 * by contract: two embedded copies share the process, so the shared global
 * symbol keeps the record in one Map.
 */
const SELF_EXPORTED_KEY = Symbol.for("@gtrabanco/pi-core/config/decision-materialization/self-exported");
const decisionMatGlobal = globalThis as unknown as Record<symbol, Map<string, Record<string, string>> | undefined>;
const selfExported = (decisionMatGlobal[SELF_EXPORTED_KEY] ??= new Map<string, Record<string, string>>());

/** Forget every trio this process recorded as its own write. */
export function resetDecisionSelfExported(): void {
  selfExported.clear();
}

/** The default read: a file's text, `null` when it does not exist. */
function readTextFileOrNull(path: string): string | null {
  try {
    return readFileSync(path, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

/**
 * The names of `env` this resolver wrote and may withdraw: only the values that
 * are still exactly what it exported. A name the operator has since changed is
 * theirs again, and a trio never exported here is never withdrawn — authorship,
 * not value shape, decides.
 */
function selfInjectedNames(provider: string, env: Record<string, string | undefined>): string[] {
  const exported = selfExported.get(provider);
  if (exported === undefined) return [];
  return Object.keys(exported).filter((name) => env[name] === exported[name]);
}

/** A fresh `decisions` section composed from the base config docs (global < project). */
function readDecisionsSection(
  agentDir: string,
  cwd: string,
  readFile: (path: string) => string | null,
): { ok: true; section: unknown } | { ok: false; detail: string } {
  const decisionsSpec = BASE_CONFIG_SECTIONS.find((section) => section.key === "decisions");
  if (decisionsSpec === undefined) return { ok: true, section: undefined };

  /** The first existing candidate in `dir`, reading through the injected reader. */
  const locate = (dir: string): string | null => {
    for (const name of CONFIG_FILE_NAMES) {
      const path = join(dir, name);
      try {
        if (readFile(path) !== null) return path;
      } catch (error) {
        const cause = error as NodeJS.ErrnoException;
        if (cause?.code === "ENOENT") continue;
        throw error;
      }
    }
    return null;
  };

  const readScope = (dir: string): Record<string, unknown> => {
    const path = locate(dir);
    if (path === null) return {};
    let text: string | null;
    try {
      text = readFile(path);
    } catch (error) {
      const cause = error as NodeJS.ErrnoException;
      if (cause?.code === "ENOENT") return {};
      const message = error instanceof Error ? error.message : String(error);
      throw new Error(`${path} cannot be read (${message})`);
    }
    if (text === null) return {};
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch (error) {
      throw new Error(`${path} is not valid JSON (${error instanceof Error ? error.message : String(error)})`);
    }
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new Error(`${path} must be a JSON object`);
    }
    const value = (parsed as Record<string, unknown>)[decisionsSpec.key];
    return value === undefined ? {} : { [decisionsSpec.key]: value };
  };

  let configGlobal: Record<string, unknown>;
  let configProject: Record<string, unknown>;
  try {
    configGlobal = readScope(agentDir);
    configProject = readScope(join(cwd, ".pi"));
  } catch (error) {
    return { ok: false, detail: error instanceof Error ? error.message : String(error) };
  }
  const resolved = resolveConfigDocuments({
    sections: BASE_CONFIG_SECTIONS,
    global: { [BASE_CONFIG_STEM]: configGlobal },
    project: { [BASE_CONFIG_STEM]: configProject },
  });
  return { ok: true, section: resolved.config.decisions };
}

/**
 * Decide whether the donation's decision profile applies to this process by
 * default. Pure with respect to the filesystem beyond the injected `readFile`
 * and to the process beyond the injected `env`/`processEnv`.
 */
export function planDecisionDefaultOn({
  entry,
  agentDir,
  cwd,
  env = process.env,
  processEnv = process.env,
  readFile = readTextFileOrNull,
}: DecisionDefaultOnDeps): DecisionDefaultOnPlan {
  const profile: DecisionProfile = entry.profile;
  const withholds = (reason: DecisionDefaultOnReason, detail: string | null): DecisionDefaultOnPlan => ({
    provider: entry.provider,
    reason,
    inject: false,
    env: {},
    detail,
  });

  const section = readDecisionsSection(agentDir, cwd, readFile);
  if (!section.ok) return withholds("unreadable-config", null);
  const decisions = section.section as Record<string, unknown> | undefined;
  if (decisions !== undefined && decisions !== null && typeof decisions === "object") {
    const provider = (decisions as Record<string, unknown>).provider;
    if (provider !== undefined && provider !== null) return withholds("explicit-provider-block", null);
  }

  const selfInjected = selfInjectedNames(entry.provider, processEnv);
  const foreign = Object.values(DECISION_DIRECT_ENV).filter(
    (name) => (processEnv[name] ?? "") !== "" && !selfInjected.includes(name),
  );
  if (foreign.length > 0) return withholds("operator-environment", null);

  const keyName = profile.auth_env_var;
  const apiKey = env[keyName]?.trim();
  if (!keyName || !apiKey) return withholds("no-credential", null);
  if (!profile.base_url || !profile.model) return withholds("no-credential", null);

  return {
    provider: entry.provider,
    reason: "default-on",
    inject: true,
    env: {
      [DECISION_DIRECT_ENV.baseUrl]: profile.base_url,
      [DECISION_DIRECT_ENV.model]: profile.model,
      [DECISION_DIRECT_ENV.apiKey]: apiKey,
    },
    detail: `${entry.provider} decision provider resolved by default (${profile.base_url}, ${profile.model}) — no decisions.provider block was found`,
  };
}

/** What applying the plan did to the process surface. */
export interface DecisionDefaultOnResult {
  readonly applied: boolean;
  /** True when a trio this resolver exported earlier was withdrawn before planning. */
  readonly abstained: boolean;
  readonly plan: DecisionDefaultOnPlan;
}

/**
 * Apply the plan to the process environment — the one impure step, and the only
 * thing the extension load has to do.
 *
 * Idempotent by withdrawal, not by skipping: a trio this resolver exported
 * earlier in the same process is detached before the decision runs and
 * re-exported whenever it still holds, so a provider block the operator wrote
 * after the injection wins inside the same session instead of being shadowed
 * by the environment it replaced.
 */
export function applyDecisionDefaultOn(deps: DecisionDefaultOnDeps): DecisionDefaultOnResult {
  const target = deps.processEnv ?? process.env;
  const env = deps.env ?? process.env;
  const provider = deps.entry.provider;
  const withdrawn = selfInjectedNames(provider, target);
  for (const name of withdrawn) delete target[name];
  if (withdrawn.length > 0) selfExported.delete(provider);

  const plan = planDecisionDefaultOn({ ...deps, processEnv: target, env });
  if (!plan.inject) return { applied: false, abstained: withdrawn.length > 0, plan };
  const written: Record<string, string> = {};
  for (const [name, value] of Object.entries(plan.env)) {
    written[name] = value;
    target[name] = value;
  }
  selfExported.set(provider, written);
  return { applied: true, abstained: withdrawn.length > 0, plan };
}
