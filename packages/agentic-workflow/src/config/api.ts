// api.ts — the config API the CLI and any tool share (issue #427 S6/S7).
//
// The API knows the schema, never a hand-written field list: `get`/`set`/`list`
// resolve a dotted path against the registered sections, validate before every
// write, and never coerce a value. A caller that does not know the format can
// `list` the nodes, read their defaults and descriptions, and set one path.

import {
  BASE_CONFIG_SECTIONS,
  BASE_CONFIG_STEM,
  composeConfigSchema,
  effectiveSections,
  resolveConfigDocuments,
  sanitizeSectionValue,
  validateJsonSchema,
  validateSectionValue,
} from "@gtrabanco/agentic-workflow-schema";

import { existsSync } from "node:fs";

import type { ConfigDocuments, ConfigExtensionDescriptor, ConfigSectionSpec as ConfigSection } from "@gtrabanco/agentic-workflow-schema";
import { ConfigError } from "./errors.ts";
import { scopeDirectories, readScopeDocuments, writeConfigDocument, writeConfigText, configPathFor } from "./store.ts";
import type { ConfigReadIssue, ScopeDirectories } from "./store.ts";

// The API's published surface keeps the name it always had; the class's home is
// `errors.ts` so the writer can raise the same refusal without a cycle.
export { ConfigError };

/** A schema node the API validates against: an object/anyOf branch with optional properties. */
type SchemaNode = Record<string, any>;

/** The listing row `config list` renders for one declared node. */
export interface ConfigListNode {
  path: string;
  type: string;
  writable: boolean;
  defaultValue: unknown;
  description: string;
  category?: string;
}

/** The resolved config document the API reads: `config` keyed by section key. */
type ResolvedDocuments = Record<string, unknown>;

/** What `createConfigApi` accepts: the two scope roots, the env and any extension keys. */
export interface ConfigApiOptions {
  projectDir?: string;
  globalDir?: string;
  env?: Record<string, string | undefined>;
  extensions?: string[];
}

/** The operations the unified config publishes as a library — the same shapes the CLI mirrors. */
export interface ConfigApi {
  paths: ScopeDirectories;
  sections: ConfigSection[];
  schema(options?: { merged?: boolean }): unknown;
  get(scope: string, path: string[]): { scope: string; path: string[]; section: string; value: unknown };
  set(scope: string, path: string[], value: unknown): { scope: string; path: string[]; section: string; value: unknown; file: string };
  list(options?: { scope?: string; category?: string }): ConfigListNode[];
  showResolved(): { ok: boolean; config: Record<string, unknown>; issues: unknown[]; sources: ScopeDirectories };
  validate(
    scope: string,
    options?: { sanitize?: boolean; noWarnUnknown?: boolean },
  ): { scope: string; ok: boolean; issues: ConfigReadIssue[]; sanitized: boolean }[];
  reset(scope: string, path: string[]): { scope: string; path: string[]; section: string; file: string };
  init(scope: string): { scope: string; path: string; created: boolean };
}

/** The located section and the remaining path inside it. */
interface LocatedPath {
  section: ConfigSection;
  rest: string[];
}

const SCOPES = new Set(["global", "project"]);

/**
 * The whole-document finite refusal (#740 S5, D6): `stringifyJsoncValue`
 * renders a non-finite number as `null`, so any value in the document a write
 * is about to serialize — the written section, another section, or an unknown
 * key alike — must refuse before the bytes move (EXTERNAL VERIFY B1). The
 * issues come from the schema package's own `validateJsonSchema`, so the
 * refusal message has one owner.
 */
function nonFiniteIssues(document: unknown): ConfigReadIssue[] {
  const issues: ConfigReadIssue[] = [];
  const walk = (value: unknown, path: string): void => {
    if (typeof value === "number" && !Number.isFinite(value)) {
      issues.push(...(validateJsonSchema({}, value, path) as ConfigReadIssue[]));
      return;
    }
    if (Array.isArray(value)) {
      value.forEach((item, index) => walk(item, `${path}[${index}]`));
      return;
    }
    if (isRecord(value)) {
      for (const [key, entry] of Object.entries(value)) walk(entry, path ? `${path}.${key}` : key);
    }
  };
  walk(document, "");
  return issues;
}

/** The read issues that belong to the file a write targets (D6): a broken file of the other stem never blocks this write. */
function fileReadIssues(read: { issues: ConfigReadIssue[] }, path: string): ConfigReadIssue[] {
  return read.issues.filter((issue) => issue.path === path);
}

function isRecord(value: unknown): value is Record<string, any> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function clone<T>(value: T): T {
  return (value === undefined ? undefined : structuredClone(value)) as T;
}

function deepGet(value: unknown, path: readonly string[]): unknown {
  let cursor = value;
  for (const key of path) {
    if (!isRecord(cursor)) return undefined;
    cursor = cursor[key];
  }
  return cursor;
}

function deepSet(value: unknown, path: readonly string[], next: unknown): unknown {
  if (path.length === 0) return clone(next);
  const root: Record<string, any> = isRecord(value) ? clone(value) : {};
  let cursor = root;
  for (let index = 0; index < path.length - 1; index += 1) {
    const key = path[index];
    if (!isRecord(cursor[key])) cursor[key] = {};
    cursor = cursor[key];
  }
  cursor[path[path.length - 1]] = clone(next);
  return root;
}

function deepDelete(value: unknown, path: readonly string[]): unknown {
  if (!isRecord(value) || path.length === 0) return value;
  const root = clone(value);
  let cursor = root;
  for (let index = 0; index < path.length - 1; index += 1) {
    const key = path[index];
    if (!isRecord(cursor[key])) return value;
    cursor = cursor[key];
  }
  delete cursor[path[path.length - 1]];
  return root;
}

/** The type a node reports — one spelling for `config list` and the materialized comment. */
export function schemaTypeName(schema: SchemaNode): string {
  if (schema.type !== undefined) return Array.isArray(schema.type) ? schema.type.join("|") : schema.type;
  if (schema.anyOf !== undefined) return (schema.anyOf as SchemaNode[]).map((branch) => schemaTypeName(branch)).join("|");
  if (schema.oneOf !== undefined) return (schema.oneOf as SchemaNode[]).map((branch) => schemaTypeName(branch)).join("|");
  return "object";
}

function walkSchema(schema: SchemaNode, path: string, defaultValue: unknown, category: string | undefined, out: ConfigListNode[]): void {
  out.push({
    path,
    type: schemaTypeName(schema),
    writable: true,
    defaultValue: clone(defaultValue),
    description: schema.description ?? "",
    category,
  });
  const objectSchema: SchemaNode | undefined = schema.properties !== undefined
    ? schema
    : (schema.anyOf as SchemaNode[] | undefined)?.find((branch) => branch.type === "object" && branch.properties !== undefined);
  if (objectSchema?.properties === undefined) return;
  for (const [key, child] of Object.entries(objectSchema.properties as Record<string, SchemaNode>)) {
    walkSchema(child, `${path}.${key}`, (defaultValue as Record<string, unknown> | undefined)?.[key], category, out);
  }
}

export function createConfigApi({ projectDir = process.cwd(), globalDir, env = process.env, extensions = [] }: ConfigApiOptions = {}): ConfigApi {
  const extensionDescriptors = extensions as unknown as readonly ConfigExtensionDescriptor[];
  const directories = scopeDirectories({ projectDir, globalDir, env });
  const selected = effectiveSections(BASE_CONFIG_SECTIONS, extensionDescriptors);
  if (selected.issues.length > 0) throw new ConfigError("SCHEMA", "the config schema registry is inconsistent", selected.issues);
  const sections = selected.sections as unknown as ConfigSection[];

  const readScope = (scope: string) => {
    if (!SCOPES.has(scope)) throw new ConfigError("SCOPE", `unknown scope "${scope}" (allowed: global, project)`);
    return readScopeDocuments((directories as unknown as Record<string, string>)[scope], sections);
  };

  const resolveAll = () => {
    const global = readScope("global");
    const project = readScope("project");
    const resolved = resolveConfigDocuments({
      sections: BASE_CONFIG_SECTIONS,
      extensions: extensionDescriptors,
      global: global.documents as ConfigDocuments,
      project: project.documents as ConfigDocuments,
    });
    const issues = [...global.issues, ...project.issues, ...resolved.issues];
    return { resolved, issues, global, project };
  };

  const locate = (path: string[]): LocatedPath => {
    if (!Array.isArray(path) || path.length === 0) throw new ConfigError("PATH", "a config path is required");
    const [head, ...rest] = path;
    const byKey = sections.find((section) => section.key === head);
    if (byKey) return { section: byKey, rest };
    const candidates = sections.filter((section) => section.schema.properties?.[head] !== undefined
      || section.schema.anyOf?.some((branch: SchemaNode) => branch.properties?.[head] !== undefined));
    if (candidates.length === 1) return { section: candidates[0], rest: path };
    if (candidates.length > 1) {
      throw new ConfigError("AMBIGUOUS", `"${head}" belongs to several sections: ${candidates.map((section) => section.key).join(", ")}; prefix the section key`);
    }
    throw new ConfigError("UNKNOWN", `unknown config path "${path.join(".")}"`);
  };

  const rawSectionValue = (documents: Record<string, unknown>, section: ConfigSection): unknown => deepGet(documents[section.file], section.path) ?? {};

  const resolveScopeOnly = (scope: string) => {
    const only = readScope(scope);
    const empty = { documents: {} as Record<string, unknown> };
    const resolved = resolveConfigDocuments({
      sections: BASE_CONFIG_SECTIONS,
      extensions: extensionDescriptors,
      global: (scope === "global" ? only.documents : empty.documents) as ConfigDocuments,
      project: (scope === "project" ? only.documents : empty.documents) as ConfigDocuments,
    });
    return { resolved, issues: [...only.issues, ...resolved.issues], read: only };
  };

  return {
    paths: directories,
    sections,
    schema({ merged = false }: { merged?: boolean } = {}) {
      return merged ? composeConfigSchema(BASE_CONFIG_SECTIONS, extensionDescriptors) : composeConfigSchema(BASE_CONFIG_SECTIONS);
    },
    get(scope, path) {
      if (scope === "resolved") {
        const { resolved } = resolveAll();
        const { section, rest } = locate(path);
        const value = deepGet(resolved.config[section.key], rest);
        if (value === undefined) throw new ConfigError("NOT_FOUND", `no value at "${path.join(".")}"`);
        return { scope, path, section: section.key, value };
      }
      const { resolved, issues } = resolveScopeOnly(scope);
      if (issues.length > 0) throw new ConfigError("INVALID", "the config file is not valid", issues);
      const { section, rest } = locate(path);
      const value = deepGet(resolved.config[section.key], rest);
      if (value === undefined) throw new ConfigError("NOT_FOUND", `no value at "${path.join(".")}"`);
      return { scope, path, section: section.key, value };
    },
    set(scope, path, value) {
      if (!SCOPES.has(scope)) throw new ConfigError("SCOPE", `unknown scope "${scope}" (allowed: global, project)`);
      const { section, rest } = locate(path);
      const read = readScope(scope);
      const target = read.paths[section.file];
      // Present-but-broken stays evidence (#740 S6): the write refuses like the
      // read half (`get`) instead of replacing an unparseable file with the one
      // key it wrote (EXTERNAL VERIFY A1).
      const readIssues = fileReadIssues(read, target);
      if (readIssues.length > 0) throw new ConfigError("INVALID", "the config file is not valid", readIssues);
      const document = clone(read.documents[section.file]) ?? {};
      const current = rawSectionValue({ [section.file]: document }, section);
      const next = rest.length === 0 ? value : deepSet(isRecord(current) ? current : {}, rest, value);
      const issues = validateSectionValue(section, next);
      if (issues.length > 0) throw new ConfigError("INVALID", `"${path.join(".")}" was not written`, issues);
      const updated = section.path.length === 0
        ? (rest.length === 0 ? next : deepSet(document, rest, value))
        : deepSet(document, section.path, next);
      const nonFinite = nonFiniteIssues(updated);
      if (nonFinite.length > 0) throw new ConfigError("INVALID", `"${path.join(".")}" was not written`, nonFinite);
      writeConfigDocument(target, updated);
      return { scope, path, section: section.key, value: next, file: read.paths[section.file] };
    },
    list({ scope = "resolved", category }: { scope?: string; category?: string } = {}) {
      const effective = (scope === "resolved" ? resolveAll().resolved.config : resolveScopeOnly(scope).resolved.config) as ResolvedDocuments;
      const nodes: ConfigListNode[] = [];
      for (const section of sections) {
        if (category !== undefined && section.category !== category) continue;
        walkSchema(section.schema, section.key, section.defaults, section.category, nodes);
      }
      return nodes.map((node) => ({
        ...node,
        value: clone(deepGet(effective[node.path.split(".")[0]], node.path.split(".").slice(1))),
      }));
    },
    showResolved() {
      const { resolved, issues } = resolveAll();
      return { ok: issues.length === 0, config: resolved.config as ResolvedDocuments, issues, sources: { global: directories.global, project: directories.project } };
    },
    validate(scope: string, { sanitize = false, noWarnUnknown = false }: { sanitize?: boolean; noWarnUnknown?: boolean } = {}) {
      const results: { scope: string; ok: boolean; issues: ConfigReadIssue[]; sanitized: boolean }[] = [];
      const scopes = scope === "both" ? ["global", "project"] : [scope];
      for (const current of scopes) {
        const read = readScope(current);
        const issues = [...read.issues];
        let changed = false;
        const changedFiles = new Set<string>();
        for (const section of sections) {
          const value = deepGet(read.documents[section.file], section.path);
          if (value === undefined) continue;
          let sectionIssues = validateSectionValue(section, value);
          if (sanitize) {
            const sanitized = sanitizeSectionValue(section, value);
            if (sanitized.removed.length > 0) {
              const document = deepGet(read.documents, [section.file]) ?? {};
              const updated = section.path.length === 0
                ? sanitized.value
                : deepSet(document, section.path, sanitized.value);
              // Salvage in memory first: every section of the file is cleaned
              // before one write serializes it, so no intermediate write can
              // render another section's value as null (#740 S5, D6).
              read.documents[section.file] = updated;
              changedFiles.add(section.file);
              changed = true;
              sectionIssues = validateSectionValue(section, sanitized.value);
            }
          }
          issues.push(...sectionIssues);
        }
        if (changedFiles.size > 0) {
          const remaining = [...changedFiles].flatMap((file) => nonFiniteIssues(read.documents[file]));
          if (remaining.length > 0) {
            throw new ConfigError("INVALID", "nothing was written — the file still carries a non-finite value", remaining);
          }
          for (const file of changedFiles) writeConfigDocument(read.paths[file], read.documents[file]);
        }
        const filtered = noWarnUnknown ? issues.filter((issue) => !issue.message.startsWith("unknown key")) : issues;
        results.push({ scope: current, ok: filtered.length === 0, issues: filtered, sanitized: changed });
      }
      return results;
    },
    reset(scope: string, path: string[]) {
      if (!SCOPES.has(scope)) throw new ConfigError("SCOPE", `unknown scope "${scope}" (allowed: global, project)`);
      const { section, rest } = locate(path);
      const read = readScope(scope);
      const target = read.paths[section.file];
      const readIssues = fileReadIssues(read, target);
      if (readIssues.length > 0) throw new ConfigError("INVALID", "the config file is not valid", readIssues);
      const document = clone(read.documents[section.file]) ?? {};
      let updated: unknown;
      if (rest.length === 0) {
        updated = section.path.length === 0 ? {} : deepDelete(document, section.path);
      } else {
        updated = deepDelete(document, [...section.path, ...rest]);
      }
      const nonFinite = nonFiniteIssues(updated);
      if (nonFinite.length > 0) throw new ConfigError("INVALID", `"${path}" was not written`, nonFinite);
      writeConfigDocument(target, updated);
      return { scope, path, section: section.key, file: read.paths[section.file] };
    },
    init(scope: string) {
      if (!SCOPES.has(scope)) throw new ConfigError("SCOPE", `unknown scope "${scope}" (allowed: global, project)`);
      const path = configPathFor((directories as unknown as Record<string, string>)[scope], BASE_CONFIG_STEM);
      // A present-but-broken file is evidence, not scratch: never overwrite it.
      if (existsSync(path)) {
        throw new ConfigError("EXISTS", `refusing to overwrite ${path}; edit it or remove it first`);
      }
      writeConfigText(path, renderInitTemplate());
      return { scope, path, created: true };
    },
  };
}

/** The `init` template: every section documented, nothing enabled by surprise. */
export function renderInitTemplate(): string {
  const lines = [
    "// =========================================================================",
    "// agentic-workflow config",
    "//",
    "// Project config: .pi/agentic-workflow.json5",
    "// Global config:  ~/.pi/agent/agentic-workflow.json5",
    "// A file named .json or .jsonc is read first when it exists; a new file is",
    "// created as .json5 and every write stays in the file that already exists.",
    "// Resolution: project over global; shipped defaults fill only UNDEFINED keys.",
    "// Every value below is commented out, so this file starts at the defaults.",
    "// =========================================================================",
    "{",
  ];
  for (const section of BASE_CONFIG_SECTIONS) {
    lines.push(`  // ${section.key} — ${section.description}`);
    lines.push(`  // default: ${JSON.stringify(section.defaults)}`);
    lines.push(`  // "${section.key}": ${JSON.stringify(section.defaults)},`);
  }
  lines.push("}");
  return `${lines.join("\n")}\n`;
}
