#!/usr/bin/env node
/**
 * bench-aot.ts — the interleaved user-CPU benchmark of the compiled runner
 * binary against `bun run` of the crate entry (unit 1045, D5).
 *
 * The unit's benchmark-first / benchmark-last instrument: the AOT binary's
 * source is converted to strict TypeScript and the performance pass follows,
 * so the same harness measures the typed crate before and after. The
 * methodology is the 1011 post-completion measurement's, made reproducible:
 *
 *   * **interleaved** — rep `r` runs the binary then the source (and the next
 *     rep flips the pair), so a load drift over the run cannot masquerade as a
 *     language delta;
 *   * **user-CPU** — each child is timed with bash's `time` builtin
 *     (`TIMEFORMAT='%U %S'`), the per-invocation user CPU the upstream bun
 *     comment reports (oven-sh/bun#51085); wall-clock is carried beside it but
 *     the delta and its verdict rest on user-CPU, never on wall time;
 *   * **binary vs `bun run`** — the two modes spawn the compiled binary and
 *     `bun <entry>`; no third launcher, no source-mode caching.
 *
 * A row is one measured command: `binaryMs` and `sourceMs` are the medians
 * over the samples, `deltaMs` the signed binary − source difference, `ratio`
 * binary ÷ source, and the verdict maps the ratio through the noise band (a
 * delta inside the band is `within-noise`, never a reported win). No number is
 * asserted — the exit code never depends on how fast the host is: 0 when the
 * measurement ran (a within-noise or slower result is still a result), 1 on a
 * refusal (an absent binary, a child that did not answer), 2 on a usage error.
 *
 * Usage
 *   bun scripts/bench-aot.ts [--json] [--smoke] [--reps <n>] [--samples <n>]
 *                            [--binary <path>] [--entry <rel>] [--command "<args>"]…
 *   bun scripts/bench-aot.ts --list      # the measured commands, one per line
 *   bun scripts/bench-aot.ts --help
 *
 * The harness is a benchmark, never a gate: it is never composed into
 * `scripts/local-gate.mjs` or the root suite. Its sibling suite is
 * `tests/bench-aot.test.mjs`. Read-only: it spawns the two modes, writes
 * nothing, calls no network.
 */

import { spawnSync } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { compileBinaryPath } from "./compile-surface.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CRATE_DIR = path.join(ROOT, "packages", "agentic-workflow");
/** The crate entry the binary is compiled from and the source mode runs. */
export const DEFAULT_ENTRY = "packages/agentic-workflow/bin/agentic-workflow.ts";
/** The compiled binary the binary mode runs (the compile surface owns the path). */
export const DEFAULT_BINARY = compileBinaryPath();

/** The contract id the `--json` document carries. */
export const CONTRACT_ID = "bench-aot@1";

/** A ratio inside this band is noise, never a win (`perf-benchmarks`' band). */
export const NOISE_BAND = 0.05;

const DEFAULT_REPS = 10;
const DEFAULT_SAMPLES = 3;
const SMOKE_REPS = 3;
const SMOKE_SAMPLES = 1;

/** The `--smoke` command set: one cheap startup row — the smoke mode is the
 *  runnable-on-a-small-box check, not a 4-row measurement. */
const SMOKE_COMMANDS = Object.freeze([Object.freeze(["--help"])]);

/** The commands the harness measures by default: cheap startup rows that
 *  answer identically in both modes (the 1011 smoke rows, minus the ones a
 *  source checkout cannot answer standalone). */
export const DEFAULT_COMMANDS = Object.freeze([
  Object.freeze(["--help"]),
  Object.freeze(["config", "list"]),
  Object.freeze(["resolve-passes"]),
  Object.freeze(["resources", "detect"]),
]);

const USAGE = `usage: bun scripts/bench-aot.ts [--json] [--smoke] [--reps <n>] [--samples <n>]
                                 [--binary <path>] [--entry <rel>] [--command "<args>"]…
       bun scripts/bench-aot.ts --list
       bun scripts/bench-aot.ts --help

  --json            one JSON document (${CONTRACT_ID}) instead of the fixed table
  --smoke           the short run: fewer reps and one sample per mode
  --reps <n>        interleaved reps per command (default ${DEFAULT_REPS}; --smoke ${SMOKE_REPS})
  --samples <n>     sequential samples per rep per mode (default ${DEFAULT_SAMPLES}; --smoke ${SMOKE_SAMPLES})
  --binary <path>   the compiled binary to measure (default the host target's compile output)
  --entry <rel>     the crate entry the source mode runs (default ${DEFAULT_ENTRY})
  --command "<args>"  one measured command; repeatable (default the startup rows)
  --list            print the measured commands, one per line, and exit

exit: 0 the run completed (a result is a result) · 1 a refusal (absent binary,
child failed) · 2 usage error.`;

/* ── pure statistics ─────────────────────────────────────────────────────── */

/** The two measurement modes the harness compares. */
export type Mode = "binary" | "source";

/** One step of the interleaved run order. */
export interface OrderStep {
  rep: number;
  mode: Mode;
}

/** The argv each mode spawns for one command. */
export interface ModeArgvs {
  source: string[];
  binary: string[];
}

/** One timed invocation's readings. */
export interface Reading {
  wallMs: number;
  userMs: number | null;
  sysMs: number | null;
  status: number | null;
  error: string | null;
}

/** The spawn boundary `measureOnce` and `measureCommand` accept. */
export type Spawn = typeof spawnSync;

/** One measured command Row of the document. */
export interface BenchRow {
  command: string;
  argv: ModeArgvs;
  binaryMs: number;
  sourceMs: number;
  deltaMs: number;
  ratio: number;
  verdict: string;
  binarySamples: number[];
  sourceSamples: number[];
  binaryWallMs: number | null;
  sourceWallMs: number | null;
}

/** The `--json` machine document. */
export interface BenchDocument {
  contract: string;
  binary: string;
  entry: string;
  reps: number;
  samples: number;
  noiseBand: number;
  commands: BenchRow[];
}

/** One command's outcome: the measured row, or the failure that refused it. */
export type CommandOutcome =
  | { row: BenchRow; failure?: undefined }
  | { failure: { mode: Mode; command: string; reading: Reading }; row?: undefined };

/** The parsed CLI options. */
export interface BenchOptions {
  json: boolean;
  smoke: boolean;
  list: boolean;
  help: boolean;
  reps: number;
  samples: number;
  binary: string;
  entry: string;
  commands: string[][];
}

/** The median of `values`: the middle value (odd) or the mean of the two
 *  middles (even), `null` for an empty set. Never sorts the caller's array. */
export function median(values: readonly number[] | undefined): number | null {
  if (!Array.isArray(values) || values.length === 0) return null;
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[middle];
  return (sorted[middle - 1] + sorted[middle]) / 2;
}

/** The direction verdict for a binary ÷ source ratio through the noise band. */
export function verdictFor(ratio: number): string {
  if (!Number.isFinite(ratio) || ratio === 0) return "within-noise";
  if (ratio > 1 + NOISE_BAND) return "binary-slower";
  if (ratio < 1 - NOISE_BAND) return "binary-faster";
  return "within-noise";
}

/** The two modes' run order: the sequence alternates binary/source for every
 *  step, so a monotonic load drift lands on both modes equally and no rep can
 *  repeat its predecessor's mode. Each rep runs once per mode. */
export function interleaveOrder(reps: number): OrderStep[] {
  const order: OrderStep[] = [];
  for (let step = 0; step < reps * 2; step += 1) {
    order.push({ rep: Math.floor(step / 2), mode: step % 2 === 0 ? "binary" : "source" });
  }
  return order;
}

/** The argv each mode spawns for one command: `bun <entry>` and the binary,
 *  each followed by the command's own args. */
export function modeArgvs({ binary, entry, command }: { binary: string; entry: string; command: string[] }): ModeArgvs {
  return {
    source: ["bun", entry, ...command],
    binary: [binary, ...command],
  };
}

/* ── the measurement ─────────────────────────────────────────────────────── */

/**
 * Run one argv and read its user and system CPU seconds through bash's `time`
 * builtin (`TIMEFORMAT='%U %S'` on stderr). Returns `{ wallMs, userMs, sysMs,
 * status }`; `userMs` is `null` when the shell could not print a reading.
 */
export function measureOnce(argv: string[], { cwd = ROOT, spawn = spawnSync }: { cwd?: string; spawn?: Spawn } = {}): Reading {
  const started = Date.now();
  const quoted = argv.map((part) => `'${String(part).replace(/'/g, `'\\''`)}'`).join(" ");
  const result = spawn(
    "bash",
    ["--noprofile", "--norc", "-c", `TIMEFORMAT='%U %S'; time ${quoted} >/dev/null 2>&1`],
    { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], env: { ...process.env, TIMEFORMAT: "%U %S" } },
  );
  const wallMs = Date.now() - started;
  const match = /(\d+\.\d+)\s+(\d+\.\d+)/.exec(result.stderr ?? "");
  return {
    wallMs,
    userMs: match ? Number(match[1]) * 1000 : null,
    sysMs: match ? Number(match[2]) * 1000 : null,
    status: result.status ?? null,
    error: result.error?.message ?? null,
  };
}

/** The fixed table: one header, one line per command. */
export function renderTable(document: BenchDocument): string {
  const width = Math.max(...document.commands.map((row) => row.command.length), 7);
  const lines = [
    `${CONTRACT_ID} — ${document.commands.length} command(s) · ${document.reps} rep(s) · ${document.samples} sample(s) · user-CPU medians (ms)`,
    `${"command".padEnd(width)}  ${"binary ms".padStart(10)}  ${"source ms".padStart(10)}  ${"delta ms".padStart(9)}  ${"ratio".padStart(7)}  verdict`,
  ];
  for (const row of document.commands) {
    lines.push(
      `${row.command.padEnd(width)}  ${row.binaryMs.toFixed(1).padStart(10)}  ${row.sourceMs.toFixed(1).padStart(10)}  ${row.deltaMs.toFixed(1).padStart(9)}  ${row.ratio.toFixed(2).padStart(6)}  ${row.verdict}`,
    );
  }
  lines.push(`noise band: ±${Math.round(NOISE_BAND * 100)}% — inside it the delta is within-noise, never a win`);
  return `${lines.join("\n")}\n`;
}

/** Measure one command: run the interleaved order, collect per-mode samples,
 *  then reduce each mode to its median and the row's verdict. */
export function measureCommand({
  binary,
  entry,
  command,
  reps,
  samples,
  spawn = spawnSync,
  cwd = ROOT,
}: {
  binary: string;
  entry: string;
  command: string[];
  reps: number;
  samples: number;
  spawn?: Spawn;
  cwd?: string;
}): CommandOutcome {
  const argvs = modeArgvs({ binary, entry, command: command });
  const binarySamples: number[] = [];
  const sourceSamples: number[] = [];
  const wallSamples: { binary: number[]; source: number[] } = { binary: [], source: [] };
  let failure: { mode: Mode; command: string; reading: Reading } | null = null;
  for (const step of interleaveOrder(reps)) {
    const argv = argvs[step.mode];
    for (let sample = 0; sample < samples; sample += 1) {
      const reading = measureOnce(argv, { cwd, spawn });
      if (reading.error !== null || reading.status !== 0 || reading.userMs === null) {
        failure = failure ?? { mode: step.mode, command: command.join(" "), reading };
        break;
      }
      (step.mode === "binary" ? binarySamples : sourceSamples).push(reading.userMs);
      wallSamples[step.mode].push(reading.wallMs);
    }
    if (failure !== null) break;
  }
  if (failure !== null) return { failure };
  const binaryMs = median(binarySamples) ?? 0;
  const sourceMs = median(sourceSamples) ?? 0;
  const ratio = sourceMs === 0 ? 1 : binaryMs / sourceMs;
  return {
    row: {
      command: command.join(" "),
      argv: argvs,
      binaryMs,
      sourceMs,
      deltaMs: binaryMs - sourceMs,
      ratio,
      verdict: verdictFor(ratio),
      binarySamples,
      sourceSamples,
      binaryWallMs: median(wallSamples.binary),
      sourceWallMs: median(wallSamples.source),
    },
  };
}

/* ── the CLI ─────────────────────────────────────────────────────────────── */

function usage(message: string): never {
  process.stderr.write(`bench-aot: ${message}\n${USAGE}\n`);
  process.exit(2);
}

export function parseArgs(argv: string[]): BenchOptions {
  const options: {
    json: boolean;
    smoke: boolean;
    list: boolean;
    help: boolean;
    reps: number | null;
    samples: number | null;
    binary: string;
    entry: string;
    commands: string[][];
  } = {
    json: false,
    smoke: false,
    list: false,
    help: false,
    reps: null,
    samples: null,
    binary: DEFAULT_BINARY,
    entry: DEFAULT_ENTRY,
    commands: [],
  };
  const positiveInteger = (flag: string, value: string | undefined): number => {
    if (value === undefined || !/^\d+$/.test(value) || Number(value) < 1) {
      usage(`${flag} needs a positive integer${value === undefined ? "" : `, got ${JSON.stringify(value)}`}`);
    }
    return Number(value);
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--json") options.json = true;
    else if (arg === "--smoke") options.smoke = true;
    else if (arg === "--list") options.list = true;
    else if (arg === "--help" || arg === "-h") options.help = true;
    else if (arg === "--reps") {
      options.reps = positiveInteger("--reps", argv[index + 1]);
      index += 1;
    } else if (arg === "--samples") {
      options.samples = positiveInteger("--samples", argv[index + 1]);
      index += 1;
    } else if (arg === "--binary") {
      const value = argv[index + 1];
      if (!value || value.startsWith("--")) usage("--binary needs a path");
      options.binary = path.resolve(value);
      index += 1;
    } else if (arg === "--entry") {
      const value = argv[index + 1];
      if (!value || value.startsWith("--")) usage("--entry needs a path");
      options.entry = value;
      index += 1;
    } else if (arg === "--command") {
      const value = argv[index + 1];
      if (value === undefined || value === "") usage('--command needs a command string (e.g. "config list")');
      options.commands.push(value.split(/\s+/u).filter(Boolean));
      index += 1;
    } else {
      usage(`unknown argument ${arg}`);
    }
  }
  if (options.smoke) {
    options.reps = options.reps ?? SMOKE_REPS;
    options.samples = options.samples ?? SMOKE_SAMPLES;
  }
  options.reps = options.reps ?? DEFAULT_REPS;
  options.samples = options.samples ?? DEFAULT_SAMPLES;
  if (options.commands.length === 0) {
    options.commands = (options.smoke ? SMOKE_COMMANDS : DEFAULT_COMMANDS).map((command) => [...command]);
  }
  return options as BenchOptions;
}

function main(argv: string[]): number {
  const options = parseArgs(argv);
  if (options.help) {
    process.stdout.write(`${USAGE}\n`);
    return 0;
  }
  if (options.list) {
    for (const command of options.commands) process.stdout.write(`${command.join(" ")}\n`);
    return 0;
  }
  if (!existsSync(options.binary)) {
    process.stderr.write(`bench-aot: the compiled binary is absent at ${options.binary} — run \`bun run build:compile\` in the crate (or pass --binary <path>)\n`);
    return 1;
  }
  const entryPath = path.resolve(ROOT, options.entry);
  if (!existsSync(entryPath)) {
    process.stderr.write(`bench-aot: the source entry is absent at ${entryPath}\n`);
    return 1;
  }
  const commands: BenchRow[] = [];
  for (const command of options.commands) {
    const outcome = measureCommand({ binary: options.binary, entry: options.entry, command, reps: options.reps, samples: options.samples });
    if (outcome.failure !== undefined) {
      process.stderr.write(
        `bench-aot: the ${outcome.failure.mode} mode failed for \`${outcome.failure.command}\` (status ${outcome.failure.reading.status ?? "?"}${outcome.failure.reading.error ? `, ${outcome.failure.reading.error}` : ""})\n`,
      );
      return 1;
    }
    commands.push(outcome.row);
  }
  const document = {
    contract: CONTRACT_ID,
    binary: options.binary,
    entry: options.entry,
    reps: options.reps,
    samples: options.samples,
    noiseBand: NOISE_BAND,
    commands,
  };
  if (options.json) process.stdout.write(`${JSON.stringify(document, null, 2)}\n`);
  else process.stdout.write(renderTable(document));
  return 0;
}

const invokedDirectly = process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedDirectly) process.exit(main(process.argv.slice(2)));
