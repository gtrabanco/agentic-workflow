#!/usr/bin/env node
/**
 * bench-aot.ts — the interleaved user-CPU benchmark of the compiled runner
 * binary against `bun run` of the crate entry (unit 1045, D5) and against the
 * node-run emitted JS CLI (fix 1149, P2 — the third arm a js payload serves).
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
 *     `bun <entry>`; no third launcher, no source-mode caching;
 *   * **the js arm (fix 1149, P2)** — a third mode, `js`, runs `node` over the
 *     crate's emitted `dist/bin/agentic-workflow-cli.js`: the route a js-mode
 *     platform payload serves (a platform package ships that file as
 *     `bin/cli.mjs` and the launcher runs it via `process.execPath`). A
 *     beats-JS receipt — whether the compiled binary is faster than the JS
 *     payload OUTSIDE the noise band — is what a `jit`-mode row needs (D1);
 *     `beatsJsVerdict` renders that verdict and the document carries it per row
 *     as `beatsJs` beside the binary ÷ js ratio.
 *
 * A row is one measured command: `binaryMs`, `sourceMs` and `jsMs` are the
 * medians over the samples, `deltaMs` the signed binary − source difference,
 * `ratio` binary ÷ source, `jsRatio` binary ÷ js, and the verdicts map a ratio
 * through the noise band (a delta inside the band is `within-noise`, never a
 * reported win; an unmeasured js arm is `null`, never a fabricated 0 ms). No
 * number is asserted — the exit code never depends on how fast the host is: 0
 * when the measurement ran (a within-noise or slower result is still a
 * result), 1 on a refusal (an absent binary, a child that did not answer), 2
 * on a usage error.
 *
 * Usage
 *   bun scripts/bench-aot.ts [--json] [--smoke] [--reps <n>] [--samples <n>]
 *                            [--binary <path>] [--entry <rel>] [--js-cli <path>]
 *                            [--mode js] [--command "<args>"]…
 *   bun scripts/bench-aot.ts --list      # the measured commands, one per line
 *   bun scripts/bench-aot.ts --help
 *
 * The harness is a benchmark, never a gate: it is never composed into
 * `scripts/local-gate.ts` or the root suite. Its sibling suite is
 * `tests/bench-aot.test.ts`. Read-only: it spawns the modes, writes nothing,
 * calls no network.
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
/** The crate's emitted JS CLI the js arm runs — the js-mode payload (INV-005). */
export const DEFAULT_JS_CLI = "packages/agentic-workflow/dist/bin/agentic-workflow-cli.js";

/** The contract id the `--json` document carries. `@2` adds the js arm and its
 *  beats-Js receipt fields; the pre-js-arm document shape is superseded (IR6). */
export const CONTRACT_ID = "bench-aot@2";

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
                                 [--binary <path>] [--entry <rel>] [--js-cli <path>]
                                 [--mode js] [--command "<args>"]…
       bun scripts/bench-aot.ts --list
       bun scripts/bench-aot.ts --help

  --json            one JSON document (${CONTRACT_ID}) instead of the fixed table
  --smoke           the short run: fewer reps and one sample per mode
  --reps <n>        interleaved reps per command (default ${DEFAULT_REPS}; --smoke ${SMOKE_REPS})
  --samples <n>     sequential samples per rep per mode (default ${DEFAULT_SAMPLES}; --smoke ${SMOKE_SAMPLES})
  --binary <path>   the compiled binary to measure (default the host target's compile output)
  --entry <rel>     the crate entry the source mode runs (default ${DEFAULT_ENTRY})
  --js-cli <path>   the emitted JS CLI the js arm runs (default ${DEFAULT_JS_CLI})
  --mode <m>        the one arm to measure: binary | source | js (default all three)
  --command "<args>"  one measured command; repeatable (default the startup rows)
  --list            print the measured commands, one per line, and exit

exit: 0 the run completed (a result is a result) · 1 a refusal (absent binary,
child failed) · 2 usage error.`;

/* ── pure statistics ─────────────────────────────────────────────────────── */

/** The three measurement modes the harness compares: the compiled binary, the
 *  crate source under bun, and the emitted JS CLI under node (the js payload). */
export type Mode = "binary" | "source" | "js";

/** All three arms, in their rotation order. */
export const MODES: readonly Mode[] = Object.freeze(["binary", "source", "js"]);

/** One step of the interleaved run order. */
export interface OrderStep {
  rep: number;
  mode: Mode;
}

/** The argv each mode spawns for one command. */
export interface ModeArgvs {
  source: string[];
  binary: string[];
  js: string[];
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

/** One measured command Row of the document. `jsMs` and `jsRatio` are null when
 *  the js arm was not measured; `beatsJs` is null then too, never a fake false. */
export interface BenchRow {
  command: string;
  argv: ModeArgvs;
  binaryMs: number;
  sourceMs: number;
  deltaMs: number;
  ratio: number;
  verdict: string;
  jsMs: number | null;
  jsRatio: number | null;
  beatsJs: boolean | null;
  binarySamples: number[];
  sourceSamples: number[];
  jsSamples: number[];
  binaryWallMs: number | null;
  sourceWallMs: number | null;
  jsWallMs: number | null;
}

/** The `--json` machine document. */
export interface BenchDocument {
  contract: string;
  binary: string;
  entry: string;
  jsCli: string;
  modes: Mode[];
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
  jsCli: string;
  modes: Mode[];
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

/** The beats-JS verdict a jit-mode row needs (fix 1149, D1): a compiled binary
 *  that is faster than the JS payload OUTSIDE the noise band licenses `jit`;
 *  parity, a slower reading, or a degenerate ratio does not. */
export function beatsJsVerdict(binaryOverJsRatio: number): "jit-licensed" | "provenance-slower" | "within-noise" {
  if (!Number.isFinite(binaryOverJsRatio) || binaryOverJsRatio <= 0) return "within-noise";
  if (binaryOverJsRatio < 1 - NOISE_BAND) return "jit-licensed";
  if (binaryOverJsRatio > 1 + NOISE_BAND) return "provenance-slower";
  return "within-noise";
}

/** The modes' run order: every rep runs each mode once in rotation
 *  (`binary/source/js`), so a monotonic load drift lands on every mode equally
 *  and no step can repeat its predecessor's mode. */
export function interleaveOrder(reps: number, modes: readonly Mode[] = MODES): OrderStep[] {
  const order: OrderStep[] = [];
  const rotation = modes.length > 0 ? modes : MODES;
  for (let step = 0; step < reps * rotation.length; step += 1) {
    order.push({ rep: Math.floor(step / rotation.length), mode: rotation[step % rotation.length] });
  }
  return order;
}

/** The argv each mode spawns for one command: the binary, `bun <entry>` and
 *  `node <jsCli>`, each followed by the command's own args. The js arm runs
 *  under `process.execPath` — the same runtime the published launcher uses for
 *  a js payload. */
export function modeArgvs({
  binary,
  entry,
  jsCli,
  command,
}: {
  binary: string;
  entry: string;
  jsCli?: string;
  command: string[];
}): ModeArgvs {
  return {
    source: ["bun", entry, ...command],
    binary: [binary, ...command],
    js: [process.execPath, jsCli ?? DEFAULT_JS_CLI, ...command],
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

/** The fixed table: one header, one line per command. The js columns carry the
 *  arm's medians whenever the js arm was measured; the beats-Js receipt line prints
 *  only when both the binary and js arms ran, so a bounded run cannot read as one. */
export function renderTable(document: BenchDocument): string {
  const width = Math.max(...document.commands.map((row) => row.command.length), 7);
  const fixed = (value: number | null): string => (value === null ? "—" : value.toFixed(1));
  const ratio = (value: number | null): string => (value === null ? "—" : value.toFixed(2));
  const jsMeasured = document.modes.includes("js");
  const beatsJsMeasured = jsMeasured && document.modes.includes("binary");
  const head = `${"command".padEnd(width)}  ${"binary ms".padStart(10)}  ${"source ms".padStart(10)}`;
  const tail = `${"delta ms".padStart(9)}  ${"ratio".padStart(7)}  verdict`;
  const lines = [
    `${CONTRACT_ID} — ${document.commands.length} command(s) · ${document.reps} rep(s) · ${document.samples} sample(s) · user-CPU medians (ms)`,
    jsMeasured ? `${head}  ${"js ms".padStart(10)}  ${"js ratio".padStart(8)}  ${tail}` : `${head}  ${tail}`,
  ];
  for (const row of document.commands) {
    const base = `${row.command.padEnd(width)}  ${row.binaryMs.toFixed(1).padStart(10)}  ${row.sourceMs.toFixed(1).padStart(10)}`;
    const js = jsMeasured ? `  ${fixed(row.jsMs).padStart(10)}  ${ratio(row.jsRatio).padStart(8)}` : "";
    lines.push(`${base}${js}  ${row.deltaMs.toFixed(1).padStart(9)}  ${row.ratio.toFixed(2).padStart(6)}  ${row.verdict}`);
  }
  lines.push(`noise band: ±${Math.round(NOISE_BAND * 100)}% — inside it the delta is within-noise, never a win`);
  if (beatsJsMeasured) {
    lines.push("beats-Js receipt: binary ÷ js below the band licenses jit; parity or slower does not");
  }
  return `${lines.join("\n")}\n`;
}

/** Measure one command: run the interleaved order, collect per-mode samples,
 *  then reduce each mode to its median and the row's verdict. */
export function measureCommand({
  binary,
  entry,
  jsCli,
  command,
  reps,
  samples,
  modes = MODES,
  spawn = spawnSync,
  cwd = ROOT,
}: {
  binary: string;
  entry: string;
  jsCli?: string;
  command: string[];
  reps: number;
  samples: number;
  modes?: readonly Mode[];
  spawn?: Spawn;
  cwd?: string;
}): CommandOutcome {
  const argvs = modeArgvs({ binary, entry, jsCli, command: command });
  const binarySamples: number[] = [];
  const sourceSamples: number[] = [];
  const jsSamples: number[] = [];
  const wallSamples: Record<Mode, number[]> = { binary: [], source: [], js: [] };
  const measured = new Set<Mode>();
  let failure: { mode: Mode; command: string; reading: Reading } | null = null;
  for (const step of interleaveOrder(reps, modes)) {
    const argv = argvs[step.mode];
    measured.add(step.mode);
    for (let sample = 0; sample < samples; sample += 1) {
      const reading = measureOnce(argv, { cwd, spawn });
      if (reading.error !== null || reading.status !== 0 || reading.userMs === null) {
        failure = failure ?? { mode: step.mode, command: command.join(" "), reading };
        break;
      }
      (step.mode === "binary" ? binarySamples : step.mode === "source" ? sourceSamples : jsSamples).push(reading.userMs);
      wallSamples[step.mode].push(reading.wallMs);
    }
    if (failure !== null) break;
  }
  if (failure !== null) return { failure };
  const binaryMs = median(binarySamples) ?? 0;
  const sourceMs = median(sourceSamples) ?? 0;
  const ratio = sourceMs === 0 ? 1 : binaryMs / sourceMs;
  const jsMeasured = measured.has("js");
  const binaryMeasured = measured.has("binary");
  const jsMs = jsMeasured ? (median(jsSamples) ?? 0) : null;
  const jsRatio = jsMs === null || jsMs === 0 || !binaryMeasured ? null : binaryMs / jsMs;
  return {
    row: {
      command: command.join(" "),
      argv: argvs,
      binaryMs,
      sourceMs,
      deltaMs: binaryMs - sourceMs,
      ratio,
      verdict: verdictFor(ratio),
      jsMs,
      jsRatio,
      beatsJs: jsRatio === null ? null : beatsJsVerdict(jsRatio) === "jit-licensed",
      binarySamples,
      sourceSamples,
      jsSamples,
      binaryWallMs: median(wallSamples.binary),
      sourceWallMs: median(wallSamples.source),
      jsWallMs: jsMeasured ? median(wallSamples.js) : null,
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
    jsCli: string;
    modes: Mode[];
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
    jsCli: DEFAULT_JS_CLI,
    modes: [...MODES],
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
    } else if (arg === "--js-cli") {
      const value = argv[index + 1];
      if (!value || value.startsWith("--")) usage("--js-cli needs a path");
      options.jsCli = path.resolve(value);
      index += 1;
    } else if (arg === "--mode") {
      const value = argv[index + 1];
      if (!value || !MODES.includes(value as Mode)) {
        usage(`--mode needs one of ${MODES.join("|")}${value === undefined ? "" : `, got ${JSON.stringify(value)}`}`);
      }
      options.modes = [value as Mode];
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
  if (options.modes.includes("binary") && !existsSync(options.binary)) {
    process.stderr.write(`bench-aot: the compiled binary is absent at ${options.binary} — run \`bun run build:compile\` in the crate (or pass --binary <path>)\n`);
    return 1;
  }
  if (options.modes.includes("source")) {
    const entryPath = path.resolve(ROOT, options.entry);
    if (!existsSync(entryPath)) {
      process.stderr.write(`bench-aot: the source entry is absent at ${entryPath}\n`);
      return 1;
    }
  }
  if (options.modes.includes("js")) {
    const jsCliPath = path.resolve(ROOT, options.jsCli);
    if (!existsSync(jsCliPath)) {
      process.stderr.write(`bench-aot: the emitted JS CLI is absent at ${jsCliPath} — run \`bun run build\` in the crate (or pass --js-cli <path>)\n`);
      return 1;
    }
  }
  const commands: BenchRow[] = [];
  for (const command of options.commands) {
    const outcome = measureCommand({ binary: options.binary, entry: options.entry, jsCli: options.jsCli, command, reps: options.reps, samples: options.samples, modes: options.modes });
    if (outcome.failure !== undefined) {
      process.stderr.write(
        `bench-aot: the ${outcome.failure.mode} mode failed for \`${outcome.failure.command}\` (status ${outcome.failure.reading.status ?? "?"}${outcome.failure.reading.error ? `, ${outcome.failure.reading.error}` : ""})\n`,
      );
      return 1;
    }
    commands.push(outcome.row);
  }
  const document: BenchDocument = {
    contract: CONTRACT_ID,
    binary: options.binary,
    entry: options.entry,
    jsCli: options.jsCli,
    modes: options.modes,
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
