// store.ts — where the unified config files live and how one is read/written.
//
// Two scopes, one file per extension section. The host owns the directories;
// this module never hardcodes a home: the CLI passes them, and the Pi adapter
// passes the directories Pi already resolved.

import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

import {
  BASE_CONFIG_SECTIONS,
  BASE_CONFIG_STEM,
  configFileCandidates,
  parseJsonc,
  resolveConfigFileName,
  stringifyJsoncValue,
} from "@gtrabanco/agentic-workflow-schema";

import { ConfigError } from "./errors.ts";

const PROJECT_CONFIG_DIR = ".pi";

/** Where the two scopes resolve: `globalDir` or `PI_CODING_AGENT_DIR` or `~/.pi/agent`. */
export interface ScopeDirectories {
  project: string;
  global: string;
}

/** The input `scopeDirectories` accepts. */
export interface ScopeDirectoriesInput {
  projectDir?: string;
  globalDir?: string;
  env?: Record<string, string | undefined>;
}

/** One config section as the store consumes it: the file it lives in and its path. */
export interface StoreSection {
  file: string;
  path: readonly string[];
}

/** One validation issue from a read: `{path, message}`. */
export interface ConfigReadIssue {
  path: string;
  message: string;
}

/** One config document read: absent is an empty document, present-but-broken is an issue. */
export interface ConfigDocumentRead {
  exists: boolean;
  value: unknown;
  issues: ConfigReadIssue[];
}

/** Every file a section set names: the documents keyed by file name, plus their resolved paths. */
export interface ScopeDocuments {
  dir: string;
  documents: Record<string, unknown>;
  paths: Record<string, string>;
  issues: ConfigReadIssue[];
}

/** The two scope directories, resolved once. */
export function scopeDirectories({ projectDir = process.cwd(), globalDir, env = process.env }: ScopeDirectoriesInput = {}): ScopeDirectories {
  return {
    project: join(projectDir, PROJECT_CONFIG_DIR),
    global: globalDir ?? env.PI_CODING_AGENT_DIR ?? join(homedir(), ".pi", "agent"),
  };
}

export function sectionFiles(sections: readonly StoreSection[]): string[] {
  return [...new Set(sections.map((section) => section.file))];
}

/**
 * The file a section's stem occupies in one scope: the first existing candidate
 * in silent `json → jsonc → json5` order, or the create name `<stem>.json5`
 * (#740 S2/S3). Writes land on whatever this answered, so a `.jsonc` operator
 * file is never renamed.
 */
export function configPathFor(dir: string, stem: string): string {
  return join(dir, resolveConfigFileName(stem, (fileName: string) => existsSync(join(dir, fileName))));
}

/** Read one file: absent is an empty document, present-but-broken is an issue. */
export function readConfigDocument(path: string): ConfigDocumentRead {
  if (!existsSync(path)) return { exists: false, value: undefined, issues: [] };
  let text: string;
  try {
    text = readFileSync(path, "utf8");
  } catch (error) {
    return { exists: true, value: undefined, issues: [{ path, message: `cannot read the file (${(error as { code?: string }).code ?? "read error"})` }] };
  }
  const parsed = parseJsonc(text);
  if (!parsed.ok) {
    return {
      exists: true,
      value: undefined,
      issues: [{ path, message: `line ${parsed.error.line}:${parsed.error.column}: ${parsed.error.message}` }],
    };
  }
  return { exists: true, value: parsed.value, issues: [] };
}

/** Read every file a section set names, keyed by file name. */
export function readScopeDocuments(dir: string, sections: readonly StoreSection[]): ScopeDocuments {
  const documents: Record<string, unknown> = {};
  const paths: Record<string, string> = {};
  const issues: ConfigReadIssue[] = [];
  for (const file of sectionFiles(sections)) {
    const path = configPathFor(dir, file);
    paths[file] = path;
    const read = readConfigDocument(path);
    documents[file] = read.value;
    issues.push(...read.issues);
  }
  return { dir, documents, paths, issues };
}

/**
 * The writer's own promise (issue #915 S3): the bytes never reach the disk unless
 * they parse back. A renderer that emits an unbalanced document — the shape a
 * hand-written scaffold produced three aborted sessions from — is refused here,
 * typed, and the file keeps its previous bytes instead of leaving every later
 * read refusing a file this tool wrote itself. `materialize` calls it while
 * planning, so its all-or-nothing promise survives a hypothetical render bug.
 */
export function assertConfigRender(path: string, text: string): void {
  const parsed = parseJsonc(text);
  if (parsed.ok) return;
  const message = `line ${parsed.error.line}:${parsed.error.column}: ${parsed.error.message}`;
  throw new ConfigError("RENDER", `refusing to write ${path}: the text does not parse (${message})`, [{ path, message }]);
}

/** Atomic write: a crash never leaves a half-written config an operator must repair. */
function writeAtomic(path: string, text: string): void {
  assertConfigRender(path, text);
  mkdirSync(dirname(path), { recursive: true });
  const temporary = `${path}.${process.pid}.${Date.now()}.tmp`;
  writeFileSync(temporary, text, "utf8");
  renameSync(temporary, path);
}

export function writeConfigDocument(path: string, value: unknown): void {
  writeAtomic(path, stringifyJsoncValue(value));
}

export function writeConfigText(path: string, text: string): void {
  writeAtomic(path, text);
}

export { BASE_CONFIG_SECTIONS, BASE_CONFIG_STEM, PROJECT_CONFIG_DIR, configFileCandidates };
