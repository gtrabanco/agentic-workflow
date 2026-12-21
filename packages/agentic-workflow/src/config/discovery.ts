// discovery.ts — config extension discovery (issue #427).
//
// A package publishes a config section by shipping a descriptor and naming it
// from its package.json (`agenticWorkflow.config`). An operator may also drop a
// descriptor into `config-extensions/` at either scope. Discovery reads data
// only: it never executes code from an extension.

import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { CONFIG_EXTENSION_CONTRACT, CONFIG_FILE_EXTENSIONS, parseJsonc, validateConfigExtension } from "@gtrabanco/agentic-workflow-schema";

export const CONFIG_EXTENSIONS_DIR_NAME = "config-extensions";

/** One validation issue the discovery reports: the source it came from and the message. */
export interface DiscoveryIssue {
  path: string;
  message: string;
}

/** One discovered extension descriptor and the file it came from. */
export interface DiscoveredExtension {
  descriptor: unknown;
  source: string;
}

/** What `discoverConfigExtensions` accepts: the two roots to scan. */
export interface DiscoverOptions {
  projectDir: string;
  globalDir?: string;
}

/** What discovery answers: the descriptors it accepted and the issues it hit. */
export interface DiscoveryResult {
  extensions: DiscoveredExtension[];
  issues: DiscoveryIssue[];
}

function readJsonFile(path: string): unknown {
  const parsed = parseJsonc(readFileSync(path, "utf8"));
  return parsed.ok ? parsed.value : undefined;
}

function loadDescriptor(path: string, source: string, issues: DiscoveryIssue[]): DiscoveredExtension | undefined {
  if (!existsSync(path)) {
    issues.push({ path: source, message: `declared config extension does not exist: ${path}` });
    return undefined;
  }
  let value;
  try {
    value = readJsonFile(path);
  } catch (error) {
    issues.push({ path: source, message: `cannot read ${path} (${(error as { code?: string }).code ?? "read error"})` });
    return undefined;
  }
  if (value === undefined) {
    issues.push({ path: source, message: `${path} is not valid JSON5` });
    return undefined;
  }
  const descriptorIssues = validateConfigExtension(value as Record<string, unknown>) as DiscoveryIssue[];
  if (descriptorIssues.length > 0) {
    issues.push(...descriptorIssues.map((issue) => ({ path: `${source}:${issue.path}`, message: issue.message })));
    return undefined;
  }
  return { descriptor: value, source };
}

function packageDirectories(projectDir: string): string[] {
  const roots = [join(projectDir, "node_modules"), join(projectDir, "node_modules", "@gtrabanco")];
  const directories = [];
  for (const root of roots) {
    if (!existsSync(root)) continue;
    for (const entry of readdirSync(root)) {
      const candidate = join(root, entry);
      if (!statSync(candidate).isDirectory()) continue;
      if (existsSync(join(candidate, "package.json"))) directories.push(candidate);
    }
  }
  return directories;
}

/**
 * One descriptor per stem (#740 S2): a drop-in may be `.json`, `.jsonc` or
 * `.json5`, and the first candidate in that order wins silently — the same rule
 * every other reader applies, so a renamed descriptor never double-loads.
 */
function dropInDescriptors(root: string): string[] {
  const dir = join(root, CONFIG_EXTENSIONS_DIR_NAME);
  if (!existsSync(dir)) return [];
  const byStem = new Map<string, { extension: string; path: string }>();
  for (const name of readdirSync(dir).sort()) {
    const extension = CONFIG_FILE_EXTENSIONS.find((candidate) => name.endsWith(candidate));
    if (extension === undefined) continue;
    const stem = name.slice(0, -extension.length);
    const current = byStem.get(stem);
    const order = CONFIG_FILE_EXTENSIONS as readonly string[];
    if (current === undefined || order.indexOf(extension) < order.indexOf(current.extension)) {
      byStem.set(stem, { extension, path: join(dir, name) });
    }
  }
  return [...byStem.values()].map((entry) => entry.path).sort();
}

export function discoverConfigExtensions({ projectDir, globalDir }: DiscoverOptions): DiscoveryResult {
  const issues: DiscoveryIssue[] = [];
  const found: DiscoveredExtension[] = [];
  const seen = new Set<string>();
  const accept = (discovered: DiscoveredExtension | undefined): void => {
    if (discovered === undefined) return;
    const key = (discovered.descriptor as { key?: string }).key ?? "";
    if (seen.has(key)) {
      issues.push({ path: discovered.source, message: `duplicate config section "${key}"` });
      return;
    }
    seen.add(key);
    found.push(discovered);
  };

  for (const packageDir of packageDirectories(projectDir)) {
    let manifest: unknown;
    try {
      manifest = readJsonFile(join(packageDir, "package.json"));
    } catch {
      continue;
    }
    const agentic = (manifest as { agenticWorkflow?: unknown } | undefined)?.agenticWorkflow;
    if (typeof agentic !== "object" || agentic === null || Array.isArray(agentic)) continue;
    const configPath = (agentic as { config?: unknown }).config;
    if (typeof configPath !== "string") continue;
    accept(loadDescriptor(resolve(packageDir, configPath), join(packageDir, "package.json"), issues));
  }

  for (const path of [...dropInDescriptors(projectDir), ...(globalDir === undefined ? [] : dropInDescriptors(globalDir))]) {
    accept(loadDescriptor(path, path, issues));
  }

  return { extensions: found, issues };
}

export { CONFIG_EXTENSION_CONTRACT };
