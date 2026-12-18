/**
 * extensions.ts — the consent-gated extension registry (issue #859, P2).
 *
 * P1 shipped the seam: `registry.ts` composes the shipped `RUNNER_COMMANDS`
 * table with the registrations it is handed, and every derived enumeration
 * resolves against the composed answer. This module is the loader that hands
 * them over, and it is the only caller of `registerRunnerCommand` in the crate.
 *
 * Four rules the shape enforces instead of documenting:
 *
 *   * **Off by default, consent twice.** The unified config's `extensions`
 *     section is the first gate (`enabled`, shipped `false`, plus the per-name
 *     `consent` list); the module's own `register` export is the second — a
 *     module that exports none is refused by name. An extension the switch
 *     enables but the consent list omits is `inert`, and its state names the
 *     consent file to edit rather than failing silently. The section is the
 *     **project's** own decision: the global scope's copy of it grants nothing,
 *     and the file the state names is the one the store resolves
 *     (`json → jsonc → json5`), never a hardcoded `.json`.
 *   * **Deterministic discovery.** One directory per extension under
 *     `.agentic-workflow/extensions/`, walked in name order, so two runs over
 *     one tree answer the same registrations in the same order. The directory
 *     name is the identity: a descriptor naming another name is degraded.
 *   * **Nothing is thrown at a caller.** A descriptor that does not parse, a
 *     version this install does not load, a module that fails on import, a
 *     `register()` that throws, a `register()` that registers nothing the
 *     descriptor promised, and a registration the seam refuses all answer a
 *     declared state with a reason. The shipped surface always survives.
 *   * **A loaded extension never touches a shipped byte.** Registration is
 *     additive through the seam; the shipped table stays frozen, and a shipped
 *     command's receipt is byte-identical with and without extensions loaded.
 *
 * The session is computed once per process and cached: `registerRunnerCommand`
 * has no unregister, so re-reading a tree that already registered would collide
 * with itself. A caller that needs a different root asks for a different
 * process — the CLI's own contract.
 */

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { createConfigApi } from "../config/api.mjs";
import { BASE_CONFIG_STEM, PROJECT_CONFIG_DIR, configPathFor } from "../config/store.mjs";
import {
  EXTENSION_CONTRACT_VERSION,
  EXTENSION_DESCRIPTOR_FILE,
  EXTENSION_STATES,
  EXTENSIONS_DIR,
  extensionModuleName,
  validateExtensionDescriptor,
} from "../extensions/contract.mjs";
import { registryRefusal, registerRunnerCommand, resetRunnerRegistry, resolveRunnerRegistry } from "./registry.ts";
import type { RunnerRegistrationSpec } from "./registry.ts";

export { EXTENSION_CONTRACT_VERSION, EXTENSION_STATES, EXTENSIONS_DIR, EXTENSION_DESCRIPTOR_FILE } from "../extensions/contract.mjs";

/** The consent state one project declares. */
export interface ConsentState {
  enabled: boolean;
  consent: string[];
  state: "off" | "on" | "degraded";
  reason: string | null;
  file: string;
}

/** One extension's resolved state record. */
export interface ExtensionRecord {
  name: string;
  kind: "project";
  state: string;
  reason: string | null;
  commands: string[];
  dir: string;
  consentFile?: string;
  summary?: string | null;
  partial?: string[];
}

/** One degradation row a session reports. */
export interface ExtensionDegradation {
  name: string;
  state: string;
  reason: string | null;
}

/** The session `loadExtensions` answers. */
export interface ExtensionSession {
  state: string;
  root: string;
  consentFile: string;
  reason: string | null;
  extensions: ExtensionRecord[];
  degradations: ExtensionDegradation[];
  notice?: string;
}

/** The module-shaped extension a project directs at a directory. */
interface ExtensionModule {
  register?: (context: ExtensionRegisterContext) => unknown | Promise<unknown>;
}

/** The context the loader hands an extension's `register()`. */
export interface ExtensionRegisterContext {
  name: string;
  root: string;
  descriptor: Record<string, unknown>;
  registerRunnerCommand: (spec: RunnerRegistrationSpec) => void;
  resolveRunnerRegistry: typeof resolveRunnerRegistry;
  session: () => ExtensionSession | null;
}

/** A config-shaped error carrying the API's own `code` and `issues`. */
interface ConfigErrorShape {
  code?: string;
  issues?: { path: string; message: string }[];
  message?: string;
  name?: string;
}

/** The consent section's config view the loader reads. */
interface ConfigApiView {
  get: (scope: string, path: string[]) => { value: unknown };
}

/** The session a process caches: `{ root }` is the whole key. */
let cached: { root: string; session: ExtensionSession } | null = null;

/** The config section the consent gates read (owner: the schema package). */
const CONSENT_SECTION = "extensions";
const CONSENT_KEYS = ["enabled", "consent"];

/**
 * The consent state one project declares.
 *
 * An absent section, an absent switch and `enabled: false` all answer the
 * shipped posture (off). The **project** scope is the whole answer: a global
 * `extensions` section is not consent for code this project declares. A section
 * carrying a key the contract does not declare answers `degraded` with the legal
 * set named — the whole section is then ignored, because a consent list read out
 * of a section that also says something else is a consent nobody gave.
 *
 * @param {string} root
 * @returns {{ enabled: boolean, consent: string[], state: "off"|"on"|"degraded", reason: string|null, file: string }}
 */
export function readConsent(root: string): ConsentState {
  const api = createConfigApi({ projectDir: root }) as { get: (scope: string, path: string[]) => { value: unknown } };
  const file = configPathFor(join(root, PROJECT_CONFIG_DIR), BASE_CONFIG_STEM) as string;
  // `get("resolved")` fills in the defaults for a section that is present but
  // does not validate, and it merges the global scope into the answer, so the
  // operator's own project bytes are read back here: an unknown key is a consent
  // list nobody gave, and a global grant is not this project's.
  const issues = consentIssues(api, file);
  if (issues.length > 0) {
    return {
      enabled: false,
      consent: [],
      state: "degraded",
      reason: `${issues.map((issue) => issue.message).join("; ")} in ${file} — the extension consent section declares ${CONSENT_KEYS.join(", ")}`,
      file,
    };
  }
  let value: unknown;
  try {
    value = api.get("project", [CONSENT_SECTION]).value;
  } catch {
    // An unreadable config is the shipped posture, never an implicit consent.
    return { enabled: false, consent: [], state: "off", reason: "extensions off — the config could not be read", file };
  }
  const section = typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  const unknown = Object.keys(section).filter((key) => !CONSENT_KEYS.includes(key));
  if (unknown.length > 0) {
    return {
      enabled: false,
      consent: [],
      state: "degraded",
      reason: `unknown key${unknown.length > 1 ? "s" : ""} ${unknown.join(", ")} in ${file} — the extension consent section declares ${CONSENT_KEYS.join(", ")}`,
      file,
    };
  }
  const enabled = section.enabled === true;
  const consent = Array.isArray(section.consent)
    ? section.consent.filter((entry): entry is string => typeof entry === "string" && entry.trim() !== "")
    : [];
  return {
    enabled,
    consent,
    state: enabled ? "on" : "off",
    reason: enabled ? null : "extensions off — set extensions.enabled to load project extensions",
    file,
  };
}

/**
 * The section-level issues the operator's own bytes carry. `config validate`
 * is the on-demand trail for these; the loader asks the same question through
 * the API's project scope, which throws rather than answering the defaults.
 *
 * @param {ReturnType<typeof createConfigApi>} api
 * @param {string} file the consent file, named in every load-path answer
 * @returns {{ path: string, message: string }[]}
 */
function consentIssues(api: { get: (scope: string, path: string[]) => { value: unknown } }, file: string): { path: string; message: string }[] {
  try {
    api.get("project", [CONSENT_SECTION]);
    return [];
  } catch (error) {
    const shaped = error as ConfigErrorShape;
    if (shaped?.code === "INVALID") return shaped.issues ?? [];
    if (shaped?.code === "NOT_FOUND") return [];
    return [{ path: file, message: `the config could not be read (${shaped?.code ?? "error"})` }];
  }
}

/**
 * Every extension directory, in name order — the deterministic walk.
 *
 * @param {string} root
 * @returns {string[]} directory names (no filtering by state)
 */
function extensionDirectories(root: string): string[] {
  const parent = join(root, EXTENSIONS_DIR);
  try {
    // Name order, not enumeration order: `readdir` promises neither, and the
    // registration order a caller sees must not depend on the filesystem.
    return readdirSync(parent)
      .filter((entry) => {
        try {
          return statSync(join(parent, entry)).isDirectory();
        } catch {
          return false;
        }
      })
      .sort();
  } catch {
    return [];
  }
}

/**
 * One extension's own state, after the consent gates.
 *
 * @param {{ root: string, name: string, consent: { enabled: boolean, consent: string[], file: string } }} input
 * @returns {Promise<object>} the extension record
 */
async function resolveExtension({ root, name, consent }: { root: string; name: string; consent: { enabled: boolean; consent: string[]; file: string } }): Promise<ExtensionRecord> {
  const base = { name, kind: "project" as const, state: "inert", reason: null, commands: [] as string[], dir: join(root, EXTENSIONS_DIR, name) };
  if (!consent.enabled) {
    return { ...base, reason: `extensions off — the consent file is ${consent.file}`, consentFile: consent.file };
  }
  if (!consent.consent.includes(name)) {
    return { ...base, reason: `not consented — add "${name}" to extensions.consent in ${consent.file}`, consentFile: consent.file };
  }

  const descriptorPath = join(base.dir, EXTENSION_DESCRIPTOR_FILE);
  if (!existsSync(descriptorPath)) {
    return { ...base, state: "degraded", reason: `no ${EXTENSION_DESCRIPTOR_FILE} in ${EXTENSIONS_DIR}/${name}/` };
  }
  let descriptor: { contractVersion: number; command: string; module?: string; summary?: string };
  try {
    descriptor = JSON.parse(readFileSync(descriptorPath, "utf8")) as { contractVersion: number; command: string; module?: string; summary?: string };
  } catch (error) {
    return { ...base, state: "degraded", reason: `${EXTENSION_DESCRIPTOR_FILE} does not parse (${(error as Error).message})` };
  }
  const reasons = validateExtensionDescriptor(descriptor as unknown as Record<string, unknown>, name, EXTENSION_CONTRACT_VERSION) as string[];
  if (reasons.length > 0) {
    return { ...base, state: "degraded", reason: reasons.join("; ") };
  }

  const modulePath = join(base.dir, extensionModuleName(descriptor));
  if (!existsSync(modulePath)) {
    return { ...base, state: "degraded", reason: `module ${extensionModuleName(descriptor)} does not exist in ${EXTENSIONS_DIR}/${name}/` };
  }

  let mod: ExtensionModule;
  try {
    mod = (await import(pathToFileURL(modulePath).href)) as ExtensionModule;
  } catch (error) {
    return { ...base, state: "failed", reason: `the module failed on import (${(error as Error).message})` };
  }
  if (typeof mod.register !== "function") {
    return { ...base, state: "degraded", reason: `the module exports no register() function` };
  }

  const registered: string[] = [];
  const context: ExtensionRegisterContext = {
    name,
    root,
    descriptor,
    registerRunnerCommand: (spec: RunnerRegistrationSpec): void => {
      registerRunnerCommand({ ...spec, source: spec?.source ? `${name} (${spec.source})` : name });
      registered.push(spec?.name);
    },
    // The read doors (issue #859 P4): an extension inspects the surface it joined
    // without importing this crate — a project reached through `bunx` has no
    // resolvable copy to import, so the seam hands over what it needs.
    resolveRunnerRegistry,
    // The session this command runs in, or `null` while it is still being
    // composed. A read, never a load: the loader's own cache is the answer, so a
    // command can never re-enter the walk that registered it.
    session: () => cached?.session ?? null,
  };
  try {
    const outcome = (await mod.register(context)) as { summary?: unknown } | null | undefined;
    if (registered.length === 0) {
      // The descriptor names the command; a `register()` that registers none is
      // a promise nobody keeps, so the state says `degraded` instead of claiming
      // a load that published nothing (the contract's `loaded` row).
      return {
        ...base,
        state: "degraded",
        reason: `register() registered no command — ${EXTENSION_DESCRIPTOR_FILE} declares command "${String(descriptor.command)}"`,
      };
    }
    return {
      ...base,
      state: "loaded",
      commands: registered,
      summary: typeof outcome?.summary === "string" ? outcome.summary : ((descriptor.summary as string | null | undefined) ?? null),
    };
  } catch (error) {
    const shaped = error as ConfigErrorShape | null;
    // `commands` mirrors what landed in the process, whichever way this ends: a
    // registration the seam accepted cannot be taken back by a later refusal, and
    // a consumer that attributes a live name (this repository's own `aw-surface`
    // builds its owner map from here) reads this cell, not `partial`.
    if (shaped?.name === "RegistryRefusal" || /^REGISTRY REFUSAL — /u.test(String(shaped?.message ?? ""))) {
      return { ...base, state: "refused", reason: String(shaped?.message), commands: registered, partial: registered };
    }
    return { ...base, state: "failed", reason: `register() threw (${shaped?.message ?? String(error)})`, commands: registered, partial: registered };
  }
}

/**
 * Load the project's extensions once per process and answer the session.
 *
 * The answer is the declining case's whole story: `state` is the session's own
 * (`inert` when the switch is off, `degraded` when the consent section is
 * malformed, `loaded` when at least one extension loaded, `derived` when the
 * switch was on and something was examined), and `degradations` is what a
 * caller must declare — one line per extension that did not load cleanly.
 *
 * The cache is the process's answer, and `resetExtensionsCache` is the only
 * door that re-reads: a `force` flag was published for one release and could
 * never work, because a session's registrations cannot be unregistered — a
 * second walk without the reset collides with the first (F8). Deleted rather
 * than repaired, so no caller can ask for a state the seam cannot give.
 *
 * @param {{ root?: string }} [options]
 * @returns {Promise<{ state: string, root: string, consentFile: string, reason: string|null, extensions: object[], degradations: object[] }>}
 */
export async function loadExtensions({ root = process.cwd() }: { root?: string } = {}): Promise<ExtensionSession> {
  const projectRoot = resolve(root);
  if (cached !== null && cached.root === projectRoot) return cached.session;

  const consent = readConsent(projectRoot);
  const names = extensionDirectories(projectRoot);
  const extensions: ExtensionRecord[] = [];
  for (const name of names) {
    extensions.push(await resolveExtension({ root: projectRoot, name, consent }));
  }

  const loaded = extensions.filter((entry) => entry.state === "loaded");
  const degradations: ExtensionDegradation[] = extensions
    .filter((entry) => entry.state === "degraded" || entry.state === "refused" || entry.state === "failed")
    .map((entry) => ({ name: entry.name, state: entry.state, reason: entry.reason }));

  const state = consent.state === "degraded"
    ? "degraded"
    : !consent.enabled
      ? "inert"
      : loaded.length > 0
        ? "loaded"
        : "derived";

  const session: ExtensionSession = {
    state,
    root: projectRoot,
    consentFile: consent.file,
    reason: consent.reason,
    extensions,
    degradations,
  };
  cached = { root: projectRoot, session };
  return session;
}

/**
 * The session-level summary a host renders — which extension this project
 * loaded and what did not load. It is **not** a command's dispatch context:
 * the seam supplies that itself (`runRunnerCommand` adds `extension` naming
 * the registration's owner), because one session can load several extensions
 * and a session-wide summary cannot name the one a command belongs to.
 *
 * `extension` is `{ name: null, kind: null }` when the session loaded none
 * (F7). The degradations ride beside it so a host states both in one line.
 *
 * @param {object} session
 * @returns {{ extension: { name: string|null, kind: string|null }, degradations: object[] }}
 */
export function extensionsContext(session: ExtensionSession): { extension: { name: string | null; kind: string | null } | ExtensionRecord; degradations: ExtensionDegradation[] } {
  return {
    extension: session.extensions.find((entry) => entry.state === "loaded") ?? { name: null, kind: null },
    degradations: session.degradations,
  };
}

/**
 * The one diagnostic line a session contributes, or `null` when it has nothing
 * to declare. Declared once per session — the loader is cached, so this text
 * never repeats inside one process.
 *
 * @param {object} session
 * @returns {string|null}
 */
export function extensionsNotice(session: ExtensionSession): string | null {
  const loaded = session.extensions.filter((entry) => entry.state === "loaded").length;
  if (session.degradations.length === 0) {
    return loaded > 0 ? `extensions: ${loaded} loaded` : null;
  }
  const parts = session.degradations.map((entry) => `${entry.name} ${entry.state} (${entry.reason})`);
  return `extensions: ${loaded} loaded, ${session.degradations.length} not (${parts.join("; ")})`;
}

/**
 * Register everything the project consented to, and answer the session. The
 * bin's one call: it never throws, and a nothing-to-do project costs one config
 * read.
 *
 * @param {{ root?: string }} [options]
 * @returns {Promise<object>} the session `loadExtensions` answered
 */
export async function registerProjectExtensions(options: { root?: string } = {}): Promise<ExtensionSession> {
  const session = await loadExtensions(options);
  const notice = extensionsNotice(session);
  if (notice !== null) session.notice = notice;
  return session;
}

/**
 * Forget the cached session and drop the registrations it recorded — what a
 * caller asks for when it points the loader at a different project root in the
 * same process. A registration has no unregister, so re-reading a tree without
 * this door would collide with itself; the shipped surface is untouched.
 */
export function resetExtensionsCache(): void {
  cached = null;
  resetRunnerRegistry();
}

export { registryRefusal };
