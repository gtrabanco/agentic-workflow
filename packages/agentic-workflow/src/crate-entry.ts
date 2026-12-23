/**
 * crate-entry.ts — how a crate module starts *this crate's own* CLI (unit 1011,
 * S1/S3; review finding F2).
 *
 * In source mode the crate's entry is a file the runtime is asked to run:
 * `[process.execPath, <bin/agentic-workflow.ts>]`. Inside a `bun compile`
 * bundle the process *is* the entry — `process.execPath` is the compiled binary
 * and the module-relative `bin/agentic-workflow.ts` resolves to a virtual
 * `$bunfs/root/…` name no runtime can open. Handing that name to the binary
 * makes it read the path as a subcommand, and it refuses.
 *
 * One resolver answers for both modes, so every self-spawn seam takes the same
 * argv shape:
 *
 *  - **embedded** (the executable is not the bun runtime) → `[execPath]`: the
 *    binary answers itself, no script path.
 *  - **source** → `[execPath, binPath]`: the script under the runtime, as every
 *    seam has always spawned.
 *
 * Detection reads the process's own executable, not a user's shell: under bun
 * or node the executable is the runtime (`bun`/`node`), while a compiled binary
 * is itself the entry and its module paths live in `$bunfs` — no filesystem
 * path a child could open. A seam may also be told directly (`embedded: true`)
 * so the suite proves both answers without a compiler.
 */

import { existsSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

/**
 * The crate entry the current mode should spawn: the emitted JS bin when the
 * calling module lives under `dist/` (an installed package), the TypeScript
 * source bin in a checkout (tests and bun dev invocation).
 */
export function crateBinPath(moduleUrl: string = import.meta.url): string {
  let root = path.dirname(fileURLToPath(moduleUrl));
  let found: string | null = null;
  for (let depth = 0; depth < 8; depth += 1) {
    if (existsSync(path.join(root, "package.json"))) {
      found = root;
      break;
    }
    const parent = path.dirname(root);
    if (parent === root) break;
    root = parent;
  }
  const packageRoot = found ?? path.resolve(path.dirname(fileURLToPath(moduleUrl)), "..", "..");
  const relative = path.relative(packageRoot, fileURLToPath(moduleUrl));
  const emitted = relative.split(path.sep)[0] === "dist";
  return emitted
    ? path.join(packageRoot, "dist", "bin", "agentic-workflow.js")
    : path.join(packageRoot, "bin", "agentic-workflow.ts");
}

/** The crate's bin, addressed relative to this module's runtime mode. */
const CRATE_BIN = crateBinPath();

/** The input `isEmbeddedProcess` accepts: the executable path to test. */
export interface EmbeddedProcessOptions {
  embedded?: boolean;
  execPath?: string;
}

/** The input `entryArgvFor`/`crateEntryLine`/`crateEntryArgv` accept. */
export interface EntryArgvOptions extends EmbeddedProcessOptions {
  binPath?: string;
}

/** What `spawnCrateEntry` accepts: the injectable spawn and the spawn options. */
export interface SpawnCrateEntryOptions extends EntryArgvOptions {
  spawn: (command: string, args: string[], options: object) => unknown;
  options?: object;
}

/** Whether this module is running inside a `bun compile` bundle. */
export function isEmbeddedProcess({ execPath = process.execPath }: EmbeddedProcessOptions = {}): boolean {
  // A compiled binary is its own executable: the runtime is inside it, so the
  // path's stem is the binary name, never `bun`/`node`.
  const stem = String(execPath).split(/[\\/]/u).pop()!.toLowerCase();
  return !/^(bun|node)(\.exe)?$/u.test(stem);
}

/**
 * The argv a subprocess seam uses for one crate invocation: the entry (the
 * binary itself when embedded, the script under the runtime in source mode)
 * followed by the subcommand and its arguments.
 */
export function entryArgvFor({ embedded = isEmbeddedProcess(), execPath = process.execPath, binPath }: EntryArgvOptions = {}, rest: readonly string[] = []): string[] {
  return embedded ? [execPath, ...rest] : [execPath, binPath ?? fileURLToPath(CRATE_BIN), ...rest];
}

/**
 * The argv git hooks and installer actions use to re-enter the crate: the
 * executable path plus, in source mode only, the entry script. An embedded
 * binary carries its own entry, so a hook line names just the executable.
 */
export function crateEntryLine(options: EntryArgvOptions = {}): string {
  const { embedded = isEmbeddedProcess(), execPath = process.execPath, binPath } = options;
  return embedded ? execPath : `${execPath} ${binPath ?? fileURLToPath(CRATE_BIN)}`;
}

/**
 * One self-spawn seam's argv: the entry for this process, then the subcommand
 * and its arguments.
 *
 * @param rest - the subcommand and its arguments.
 * @param options - the entry overrides (embedded, execPath, binPath).
 * @returns the argv to spawn (without a shell).
 */
export function crateEntryArgv(rest: readonly string[], options: EntryArgvOptions = {}): string[] {
  if (!Array.isArray(rest) || rest.length === 0) throw new Error("crateEntryArgv needs at least the subcommand");
  return entryArgvFor(options, rest);
}

/**
 * The argv after the runtime: the emitted subcommand and its arguments, with
 * the source-mode bin script in front when this process is not embedded.
 */
export function crateEntryRest(rest: readonly string[], options: EntryArgvOptions = {}): string[] {
  return crateEntryArgv(rest, options).slice(1);
}

/**
 * Run a crate subprocess: the entry for this process, then the subcommand and
 * its arguments. `spawn` is injected so a suite proves the argv without a
 * compiler, the same seam the compile contract uses.
 *
 * @param rest - the subcommand and its arguments.
 * @param args - the injectable spawn, spawn options and entry overrides.
 */
export function spawnCrateEntry(rest: readonly string[], { spawn, options = {}, ...entry }: SpawnCrateEntryOptions): unknown {
  const argv = crateEntryArgv(rest, entry);
  return spawn(argv[0], argv.slice(1), options);
}
