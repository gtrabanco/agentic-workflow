/**
 * templates.ts — the decision-template loader and provider resolution for the
 * `signal` producer (issue #444, unit `444-decision-substrate`, task P3).
 *
 * Two things live here and nothing else:
 *
 *  - **Template loading.** A decision template is data under
 *    `template/.agentic-workflow/decisions/<id>.json` (S3). The file is read,
 *    parsed and handed to the schema package's strict `decision-template@1`
 *    validator — the wire contract's one owner (IR1). A template that fails a
 *    rule comes back as the validator's own path-named diagnostic, never as a
 *    repaired document: the loader refuses, it never rewrites.
 *  - **Provider resolution.** The provider formula `{ base_url, model,
 *    auth_env_var }` lives on the resolved `decisions` config section (P2). No
 *    section, a `null` provider or a provider that is not a valid entry all
 *    resolve to "no provider" — the fail-closed answer, which the caller turns
 *    into the recorded `unconfigured` degradation instead of a guess (S1, S7).
 *
 * The env-var name is checked, never resolved here: reading `process.env` is
 * the client's business, so this module never touches a credential.
 */

import fs from "node:fs";
import path from "node:path";

import {
  validateDecisionProviderEntry,
  validateDecisionTemplate,
} from "@gtrabanco/agentic-workflow-schema";
import type {
  DecisionDiagnostic,
  DecisionProviderEntry,
  DecisionTemplate,
} from "@gtrabanco/agentic-workflow-schema";

/** Where decision templates live in the scaffold: `template/.agentic-workflow/decisions/`. */
export const DECISION_TEMPLATES_REL = "template/.agentic-workflow/decisions";

/** A template id is the file's slug: no traversal, no extension. */
const TEMPLATE_ID = /^[a-z0-9][a-z0-9._-]*$/u;

export type TemplateLoadResult =
  | { ok: true; template: DecisionTemplate; source: string }
  | { ok: false; issues: readonly DecisionDiagnostic[]; source: string };

/** The directory the loader reads templates from, under a repository root. */
export function decisionTemplatesDir(root: string): string {
  return path.join(path.resolve(root), ...DECISION_TEMPLATES_REL.split("/"));
}

/**
 * Load and validate one template by id from `<root>/template/.agentic-workflow/decisions/`.
 *
 * A bad id (traversal, a slash, an extension) is refused before any read: the
 * id is the file's slug, never a path. A file that does not exist, does not
 * parse, or fails a validation rule comes back as a path-named diagnostic —
 * the caller decides the exit, this function never throws.
 */
export function loadDecisionTemplate(root: string, id: string): TemplateLoadResult {
  const dir = decisionTemplatesDir(root);
  const source = path.join(dir, `${id}.json`);
  if (!TEMPLATE_ID.test(id)) {
    return { ok: false, issues: [{ path: "$.id", message: "must be a lower-case slug (^[a-z0-9][a-z0-9._-]*$)" }], source };
  }
  let text: string;
  try {
    text = fs.readFileSync(source, "utf8");
  } catch (error) {
    const code = (error as { code?: string }).code;
    const message = code === "ENOENT"
      ? `no template "${id}" under ${path.relative(path.resolve(root), dir) || dir}`
      : `cannot read ${source}: ${(error as Error).message}`;
    return { ok: false, issues: [{ path: "$", message }], source };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    return { ok: false, issues: [{ path: "$", message: `is not valid JSON: ${(error as Error).message}` }], source };
  }
  const verdict = validateDecisionTemplate(parsed);
  if (!verdict.ok) return { ok: false, issues: verdict.issues, source };
  return { ok: true, template: verdict.template, source };
}

/** The template ids the loader finds on disk, sorted, so `explain`-less listings are stable. */
export function listDecisionTemplateIds(root: string): string[] {
  const dir = decisionTemplatesDir(root);
  let entries: string[];
  try {
    entries = fs.readdirSync(dir);
  } catch {
    return [];
  }
  return entries
    .filter((name) => name.endsWith(".json"))
    .map((name) => name.slice(0, -".json".length))
    .filter((id) => TEMPLATE_ID.test(id))
    .sort();
}

export type ProviderResolution =
  | { configured: true; provider: DecisionProviderEntry; authEnvVar: string; source: "config" | "env-fallback" }
  | { configured: false; reason: string };

/**
 * The declared env trio the decision-profile donation travels as (pi-core's
 * `DECISION_DIRECT_ENV` — the one env-channel transport `signal run` can see
 * from the runner process, unit 1138 S1/D1). The names are re-typed here, the
 * crate's own copy: a package boundary is not crossed by importing pi-core's
 * constant, and the vocabulary is public either way.
 */
export const DECISION_ENV_FALLBACK = Object.freeze({
  baseUrl: "AGENTIC_WORKFLOW_SIGNAL_BASE_URL",
  model: "AGENTIC_WORKFLOW_SIGNAL_MODEL",
  apiKey: "AGENTIC_WORKFLOW_SIGNAL_API_KEY",
});

/**
 * Resolve the provider from the resolved `decisions` config value, falling back
 * to the donated env trio when operator config declares no provider.
 *
 * The input is the section's resolved object (or undefined when the section is
 * absent). A valid non-null `provider` entry is the configured answer and
 * outranks any donation; otherwise the env trio (`env` defaults to
 * `process.env`) is a valid provider when all three names are present and it
 * passes the same formula — fail-closed on any missing, empty or malformed
 * value, never a guess.
 */
export function resolveDecisionProvider(
  section: unknown,
  env: Record<string, string | undefined> = process.env,
): ProviderResolution {
  if (section !== undefined && section !== null) {
    if (typeof section !== "object" || Array.isArray(section)) {
      return { configured: false, reason: "decisions is not an object" };
    }
    const provider = (section as Record<string, unknown>).provider;
    if (provider !== undefined && provider !== null) {
      const verdict = validateDecisionProviderEntry(provider, "decisions.provider");
      if (!verdict.ok) {
        const detail = verdict.issues.map((issue) => `${issue.path}: ${issue.message}`).join("; ");
        return { configured: false, reason: `invalid provider entry: ${detail}` };
      }
      return { configured: true, provider: verdict.entry, authEnvVar: verdict.entry.auth_env_var, source: "config" };
    }
  }

  const baseUrl = env[DECISION_ENV_FALLBACK.baseUrl]?.trim();
  const model = env[DECISION_ENV_FALLBACK.model]?.trim();
  const apiKey = env[DECISION_ENV_FALLBACK.apiKey]?.trim();
  if (!baseUrl || !model || !apiKey) {
    return { configured: false, reason: section === undefined || section === null ? "no decisions section" : "no provider configured" };
  }
  const donated = validateDecisionProviderEntry(
    { base_url: baseUrl, model, auth_env_var: DECISION_ENV_FALLBACK.apiKey },
    "decision env",
  );
  if (!donated.ok) {
    const detail = donated.issues.map((issue) => `${issue.path}: ${issue.message}`).join("; ");
    return { configured: false, reason: `invalid provider entry: ${detail}` };
  }
  return { configured: true, provider: donated.entry, authEnvVar: donated.entry.auth_env_var, source: "env-fallback" };
}

/** The switch a consumer carries on the resolved `decisions` section (S8).
 *  Absent is `off`: a consumer the operator did not enable never runs. */
export function consumerSwitchOf(section: unknown, consumer: string): "on" | "off" | "shadow" {
  if (section === null || typeof section !== "object" || Array.isArray(section)) return "off";
  const consumers = (section as Record<string, unknown>).consumers;
  if (consumers === null || typeof consumers !== "object" || Array.isArray(consumers)) return "off";
  const value = (consumers as Record<string, unknown>)[consumer];
  return value === "on" || value === "shadow" ? value : "off";
}
