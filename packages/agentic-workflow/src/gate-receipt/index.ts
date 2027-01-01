/**
 * gate-receipt — the machine receipt for the project verification gate
 * (issue #409, unit `docs/features/108-machine-gate-receipts/`).
 *
 * The gate already exists (`scripts/local-gate.ts`); what it prints is a human
 * log. This runner turns one run into the `gate-receipt@1` document the review
 * and audit passes consume — exit codes, per-check verdicts and bounded failing
 * fragments — and keeps the full log on disk, referenced and never inlined.
 *
 * Validity is the declared content manifest (owner directive S12): the runner
 * signs a minimal, declared closure (`GATE_MANIFEST_PATTERNS`) and `verify`
 * re-hashes exactly the paths the receipt declares. HEAD is provenance, so an
 * unrelated commit or an unsigned new file cannot invalidate evidence, and one
 * mutated signed byte cannot leave it current. No gate re-run is needed to
 * answer "is this evidence still true?" — a local hash comparison answers it.
 *
 * The runner's own limits are the schema's: the inlined fragments are bounded
 * (≤8 rows of ≤240 characters) and the manifest is data, not context (one row
 * per signed file; 1,568 rows / 217 KiB measured on this repository). A filtered
 * run (`-- --only …`) records what ran but is `degraded` with
 * `partial-gate-selection` — a subset is never merge evidence.
 *
 * The gate handshake is declared: `<gate> --json <path>` writes a
 * `local-gate-result@1` document (`scripts/local-gate.ts` does; a project's own
 * gate script can). Anything else — no document, an unreadable one, a foreign
 * schema token — is a **degraded** receipt with a bounded raw tail and the
 * `unrecognized-gate-output` reason. It is never a silent pass.
 *
 * Usage
 *   gate-receipt run [--root <dir>] [--receipt <path>] [--log <path>]
 *                                    [--gate <script>] [-- <gate args...>]
 *   gate-receipt verify [--root <dir>] [--receipt <path>] [--json]
 *   (node fallback, same argv)
 *
 * `run` exit: the gate's own exit code; an unknown gate service refuses
 *             pre-write and answers the refusal's own nonzero exit (#1188).
 * `verify` exit: 0 current and `pass`; 1 current and not `pass`; 3 missing;
 *                4 stale (signed bytes changed); 5 invalid (not a receipt).
 *
 * Its sibling suite is `packages/agentic-workflow/test/gate-receipt.test.mjs`.
 */

import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { forgeAttributionBlock } from "../review-receipt/attribution.ts";
import { recordGateDebt } from "./debt.ts";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

/** Where a run writes the envelope, relative to the project root. */
export const GATE_RECEIPT_PATH = ".agentic-workflow/gate/gate-receipt.json";

/** Where a run writes the full log, relative to the project root. */
export const GATE_LOG_PATH = ".agentic-workflow/gate/gate-receipt.log";

/** The gate handshake document's schema token. */
export const GATE_RESULT_SCHEMA = "local-gate-result@1";

/**
 * The gate script the producer runs when a caller names none, relative to the
 * root. It is a named constant because the drift gate that keeps the producer
 * reachable reads this home instead of restating the path (issue #728).
 */
export const GATE_DEFAULT_SCRIPT = "scripts/local-gate.ts";

/** One signed manifest entry. */
export interface ManifestEntry {
  path: string;
  sha256: string;
}

/** One check row of a receipt. */
export interface ReceiptCheck {
  id: string;
  status: string;
  exit_code: number | null;
  duration_ms: number;
  fragments: string[];
}

/** The assembled `gate-receipt@1` document. */
export interface GateReceipt {
  contract: string;
  version: number;
  schema: string;
  verdict: string;
  degraded: string[];
  provenance: { head_sha: string | null; generated_at: string; gate_command: string[] };
  manifest: { digest: string; entries: ManifestEntry[] };
  gate: { exit_code: number; duration_ms: number; log_ref: string };
  checks: ReceiptCheck[];
}

/** The gate handshake document (`local-gate-result@1`). */
export interface GateResultDocument {
  schema?: string;
  steps?: Array<{ id?: unknown; status?: unknown; exit_code?: unknown; duration_ms?: unknown; stderr_tail?: unknown; stdout_tail?: unknown }>;
}

/**
 * The service-lookup refusal the runner's resolver emits before the gate ever
 * starts (issue #1188). It is the lookup's own correct face: the declared gate
 * service is unknown to the installed pin, so no gate ran and no handshake
 * document exists. The runner must not answer it with a receipt.
 */
const UNKNOWN_SERVICE_REFUSAL = /EDIT REFUSAL — Unknown service: /u;

/**
 * Whether a run's raw output is the unknown-service refusal rather than a gate
 * run: the refusal names the service and the gate never started, so there is
 * no run to write a receipt over (issue #1188 S1).
 */
function isUnknownServiceRefusal(rawTail: string, result: GateResultDocument | null): boolean {
  return result === null && UNKNOWN_SERVICE_REFUSAL.test(rawTail);
}

/** The `assembleReceipt` input. */
export interface AssembleReceiptInput {
  root: string;
  entries: ManifestEntry[];
  argv: string[];
  headSha: string | null;
  now: string;
  logRef: string;
  exitCode: number | null;
  durationMs: number;
  result: GateResultDocument | null;
  rawTail?: string;
  partial?: boolean;
}

/** The consumption verdict a consumer reads. */
export interface GateJudgement {
  status: string;
  verdict: string;
  consumed: boolean;
  receiptVerdict?: string;
  blockers: string[];
  changedPaths: string[];
  route: string | null;
  /** Issue #1107 — the attribution block for a stale delta: the grouped
   *  summary plus one line per changed path. `null` when the delta could not
   *  be attributed (fail closed: omitted, never invented). */
  attribution?: string | null;
}

/** The `judgeGateReceipt` input. */
export interface JudgeGateReceiptInput {
  root?: string;
  receiptPath?: string;
}

/** The parsed CLI options for one `main` call. */
export interface GateReceiptOptions {
  command: "run" | "verify" | null;
  root: string;
  receipt: string | null;
  log: string | null;
  gate: string | null;
  json: boolean;
  passthrough: string[];
  env?: Record<string, string | undefined>;
}

/** The declared exit contract of `verify`, so a caller routes on a token. */
export const GATE_VERIFY_EXITS = Object.freeze({ currentPass: 0, currentNotPass: 1, missing: 3, stale: 4, invalid: 5 });

const DEFAULT_RECEIPT = GATE_RECEIPT_PATH;
const DEFAULT_LOG = GATE_LOG_PATH;
const MAX_FRAGMENTS = 8;
const MAX_FRAGMENT_CHARS = 240;
const RAW_TAIL_CHARS = 8 * 1024;
const ANSI = /\u001b\[[0-9;]*[A-Za-z]/gu;
const SKIP_DIRS = new Set([".git", ".serena", ".pi-web", ".agentic-workflow", ".worktrees", "dist", "node_modules"]);

/** The built schema runtime, loaded lazily so `--help` and `--list` never need it. */
interface SchemaRuntime {
  GATE_MANIFEST_PATTERNS: readonly string[];
  validateGateReceipt(receipt: unknown): { ok: boolean; errors: string[]; receipt: GateReceipt } & { ok: true };
  digestGateManifest(entries: ManifestEntry[]): string;
  compareGateReceiptToCurrent(receipt: GateReceipt, current: ManifestEntry[]): { fresh: boolean; changedPaths: string[] };
}
let schemaPromise: Promise<SchemaRuntime> | null = null;
function schema(): Promise<SchemaRuntime> {
  schemaPromise ??= schemaRuntime();
  return schemaPromise;
}

/** Lowercase SHA-256 of one file's bytes. */
function sha256File(absolute: string): string {
  return createHash("sha256").update(fs.readFileSync(absolute)).digest("hex");
}

/** One glob pattern → the regular expression it means over a relative path. */
export function globToRegExp(pattern: string): RegExp {
  let source = "";
  for (let index = 0; index < pattern.length; index += 1) {
    const char = pattern[index];
    if (char === "*") {
      if (pattern[index + 1] === "*") {
        // `**/` spans zero or more directories; a trailing `**` spans the rest.
        if (pattern[index + 2] === "/") {
          source += "(?:[^/]+/)*";
          index += 2;
        } else {
          source += ".*";
          index += 1;
        }
      } else {
        source += "[^/]*";
      }
    } else if ("\\^$.|?+()[]{}".includes(char)) {
      source += `\\${char}`;
    } else {
      source += char;
    }
  }
  return new RegExp(`^${source}$`, "u");
}

/** Every regular file under `root`, relative and POSIX-separated. */
function walkFiles(root: string): string[] {
  const files: string[] = [];
  const walk = (absolute: string, relative: string): void => {
    let entries: import("node:fs").Dirent[];
    try {
      entries = fs.readdirSync(absolute, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.isSymbolicLink()) continue;
      const childRelative = relative ? `${relative}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name)) walk(path.join(absolute, entry.name), childRelative);
      } else if (entry.isFile()) {
        files.push(childRelative);
      }
    }
  };
  walk(root, "");
  return files.sort();
}

/**
 * The declared closure, signed. Build output and dependencies are never signed,
 * and the pattern list is the schema package's published constant — one home.
 */
export async function buildManifest(root: string, patterns: readonly string[] | null = null): Promise<ManifestEntry[]> {
  const resolved = patterns ?? (await schema()).GATE_MANIFEST_PATTERNS;
  const matchers = [...resolved].map(globToRegExp);
  return walkFiles(root)
    .filter((relative) => matchers.some((matcher) => matcher.test(relative)))
    .map((relative) => ({ path: relative, sha256: sha256File(path.join(root, relative)) }));
}

/**
 * Bounded failing fragments: the check's own first error lines, ANSI stripped,
 * 8 rows of at most 240 characters. The full log stays where it is.
 */
export function boundedFragments(text: unknown): string[] {
  const lines = String(text ?? "")
    .replace(ANSI, "")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
  const signal = /(not ok|\berror\b|assertion|expected|failed|fail\b|finding|✗)/iu;
  const prioritized = lines.filter((line) => signal.test(line));
  const picked = (prioritized.length > 0 ? prioritized : lines).slice(0, MAX_FRAGMENTS);
  return picked.map((line) => (line.length > MAX_FRAGMENT_CHARS ? `${line.slice(0, MAX_FRAGMENT_CHARS - 3)}...` : line));
}

/** The check status the receipt's closed vocabulary carries. */
function checkStatus(step: { status?: string }): string {
  if (step.status === "passed" || step.status === "failed") return step.status;
  return "skipped";
}

/**
 * The envelope for one run: pure assembly over the gate result document. A
 * missing or foreign result document is a degraded receipt whose single row
 * carries the bounded raw tail — never a pass.
 */
export async function assembleReceipt({ root, entries, argv, headSha, now, logRef, exitCode, durationMs, result, rawTail = "", partial = false }: AssembleReceiptInput): Promise<GateReceipt> {
  const { validateGateReceipt } = await schema();
  const failedExit = Number.isInteger(exitCode) ? exitCode : null;
  let checks: ReceiptCheck[];
  let degraded: string[];
  let verdict: string;

  if (!result || result.schema !== GATE_RESULT_SCHEMA || !Array.isArray(result.steps)) {
    degraded = ["unrecognized-gate-output"];
    verdict = "degraded";
    checks = [{
      id: "unrecognized-gate-output",
      status: "skipped",
      exit_code: failedExit,
      duration_ms: Math.max(0, Math.round(durationMs)),
      fragments: boundedFragments(rawTail),
    }];
  } else {
    checks = result.steps.map((step) => ({
      id: String(step.id),
      status: checkStatus(step as { status?: string }),
      exit_code: Number.isInteger(step.exit_code) ? (step.exit_code as number) : null,
      duration_ms: Number.isInteger(step.duration_ms) && (step.duration_ms as number) >= 0 ? (step.duration_ms as number) : 0,
      fragments: step.status === "failed" ? boundedFragments(`${step.stderr_tail ?? ""}\n${step.stdout_tail ?? ""}`) : [],
    }));
    const failed = checks.filter((check) => check.status === "failed").length;
    if (failed > 0) {
      verdict = "fail";
      degraded = [];
    } else if (checks.length > 0 && checks.every((check) => check.status === "passed") && !partial) {
      verdict = "pass";
      degraded = [];
    } else if (checks.length > 0 && checks.every((check) => check.status === "passed")) {
      // A filtered run (`-- --only …`) proves only the steps it ran. It is a
      // usable record, never merge evidence, so it can never say `pass`.
      verdict = "degraded";
      degraded = ["partial-gate-selection"];
    } else {
      // A run that produced no check, or one that only skipped, is evidence of
      // nothing: the receipt says so instead of implying green.
      verdict = "degraded";
      degraded = ["gate-step-not-run"];
    }
  }

  const { digestGateManifest } = await schema();
  const receipt = {
    contract: "agentic-workflow/gate-receipt",
    version: 1,
    schema: "gate-receipt@1",
    verdict,
    degraded,
    provenance: {
      head_sha: headSha,
      generated_at: now,
      gate_command: argv,
    },
    manifest: { digest: digestGateManifest(entries), entries },
    gate: {
      exit_code: failedExit === null ? 1 : failedExit,
      duration_ms: Math.max(0, Math.round(durationMs)),
      log_ref: logRef,
    },
    checks,
  };
  const validated = validateGateReceipt(receipt);
  if (!validated.ok) throw new Error(`the assembled receipt is not contract-valid: ${validated.errors.join("; ")}`);
  return validated.receipt;
}

/** The current digest of exactly the paths a receipt declares. */
async function hashDeclaredEntries(root: string, entries: ManifestEntry[]): Promise<ManifestEntry[]> {
  const current: ManifestEntry[] = [];
  for (const entry of entries) {
    const absolute = path.join(root, entry.path);
    try {
      if (!fs.statSync(absolute).isFile()) continue;
    } catch {
      continue;
    }
    current.push({ path: entry.path, sha256: sha256File(absolute) });
  }
  return current;
}

/**
 * The consumption verdict. `consumed` is true only for a `current` receipt;
 * missing, unreadable and stale all answer `fail` with a re-run route, so a
 * consumer can never read absence as evidence.
 */
export async function judgeGateReceipt({ root = process.cwd(), receiptPath = DEFAULT_RECEIPT }: JudgeGateReceiptInput = {}): Promise<GateJudgement> {
  const absolute = path.resolve(root, receiptPath);
  const relative = path.relative(root, absolute) || receiptPath;
  const rerun = `re-run \`runner gate-receipt run\` before consuming the gate evidence`;
  let document: unknown;
  try {
    document = JSON.parse(fs.readFileSync(absolute, "utf8"));
  } catch (error) {
    const missing = error && (error as NodeJS.ErrnoException).code === "ENOENT";
    return {
      status: missing ? "missing" : "invalid",
      verdict: "fail",
      consumed: false,
      blockers: [missing ? `gate receipt is missing: ${relative}` : `gate receipt is unreadable: ${relative}`],
      changedPaths: [],
      route: rerun,
    };
  }

  const runtime = await schema();
  const validated = runtime.validateGateReceipt(document);
  if (!validated.ok) {
    return {
      status: "invalid",
      verdict: "fail",
      consumed: false,
      blockers: [`gate receipt is not valid: ${validated.errors.slice(0, 3).join("; ")}`],
      changedPaths: [],
      route: rerun,
    };
  }

  const current = await hashDeclaredEntries(root, validated.receipt.manifest.entries);
  const fresh = await runtime.compareGateReceiptToCurrent(validated.receipt, current);
  if (fresh.fresh) {
    return {
      status: "current",
      verdict: validated.receipt.verdict,
      consumed: true,
      blockers: validated.receipt.verdict === "pass" ? [] : [`gate verdict is ${validated.receipt.verdict}`],
      changedPaths: [],
      route: validated.receipt.verdict === "pass" ? null : rerun,
    };
  }
  // Issue #1107 — attribution explains, it never exempts: the stale verdict,
  // its blockers and its route are computed above and stay byte-identical. The
  // attribution is derived beside them from the receipt's recorded head to the
  // current head, and omitted (`null`) when that delta cannot be resolved.
  const receiptHead = validated.receipt.provenance.head_sha;
  const head = readHead(root);
  const attribution = receiptHead && head && receiptHead !== head
    ? forgeAttributionBlock({ root, from: receiptHead, head, changedPaths: fresh.changedPaths })
    : null;
  return {
    status: "stale",
    verdict: "fail",
    consumed: false,
    receiptVerdict: validated.receipt.verdict,
    blockers: [`gate receipt is stale: ${fresh.changedPaths.join(", ") || "signed content changed"}`],
    changedPaths: fresh.changedPaths,
    route: rerun,
    attribution,
  };
}

/* ------------------------------------------------------------------ CLI */

const USAGE = [
  "usage: gate-receipt run [--root <dir>] [--receipt <path>] [--log <path>]",
  "                                         [--gate <script>] [-- <gate args...>]",
  "       gate-receipt verify [--root <dir>] [--receipt <path>] [--json]",
  "       (node fallback, same argv)",
].join("\n");

function usage(message: string): never {
  process.stderr.write(`gate-receipt: ${message}\n${USAGE}\n`);
  process.exit(2);
}

function parseArgs(argv: string[], defaultRoot: string): GateReceiptOptions {
  const options: GateReceiptOptions = { command: null, root: defaultRoot, receipt: null, log: null, gate: null, json: false, passthrough: [] };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--") {
      options.passthrough = argv.slice(index + 1);
      break;
    }
    if (arg === "run" || arg === "verify") {
      if (options.command) usage(`only one command may be named, got ${options.command} and ${arg}`);
      options.command = arg;
    } else if (arg === "--root" || arg === "--receipt" || arg === "--log" || arg === "--gate") {
      const value = argv[index + 1];
      if (value === undefined) usage(`${arg} needs a value`);
      const key = arg.slice(2) as "root" | "receipt" | "log" | "gate";
      options[key] = arg === "--root" ? path.resolve(value) : value;
      index += 1;
    } else if (arg === "--json") {
      options.json = true;
    } else {
      usage(`unknown argument ${arg}`);
    }
  }
  if (!options.command) usage("name a command: run or verify");
  return options;
}

/** The gate argv: the project's own gate script, plus the declared handshake.
 *
 * The runtime is resolved explicitly — never `process.execPath`: under the
 * compiled install that path *is* this binary (crate-entry.ts's embedded
 * mode), and handing it the gate script makes it read the path as a
 * subcommand instead of running the project's gate (F8's root cause). `bun`
 * first per the repo's runtime convention, `node` as the guaranteed fallback,
 * and an `AGENTIC_WORKFLOW_RUNTIME` override wins everywhere it is set.
 */
function gateRuntime(options: { env?: Record<string, string | undefined> }): string {
  const env = options.env ?? process.env as unknown as Record<string, string | undefined>;
  const override = String(env.AGENTIC_WORKFLOW_RUNTIME ?? "").trim();
  if (override === "node") return "node";
  if (override === "bun") return "bun";
  // The runtime is resolved outside the process: the crate never trusts its own
  // execPath as the gate runtime (under the compiled install that path *is* the
  // binary). `bun` first, else whatever the PATH answers with the crates's node
  // seam, else this process's executable as the guaranteed last resort.
  const probe = spawnSync("which", ["bun"], { encoding: "utf8" });
  const bun = probe.status === 0 ? String(probe.stdout ?? "").trim() : "";
  if (bun !== "" ) return bun;
  return process.execPath;
}

export function gateArgv(options: GateReceiptOptions, context: { execPath?: string; env?: Record<string, string | undefined> } = {}): string[] {
  const runtime = gateRuntime({ env: context.env ?? options.env });
  if (options.gate) return [runtime, path.resolve(options.root, options.gate)];
  return [runtime, path.join(options.root, GATE_DEFAULT_SCRIPT)];
}

/** Run the gate, tee its output to the terminal and to the full log on disk. */
async function runGate(options: GateReceiptOptions, resultPath: string): Promise<number> {
  const receiptAbsolute = path.resolve(options.root, options.receipt ?? DEFAULT_RECEIPT);
  const logAbsolute = path.resolve(options.root, options.log ?? DEFAULT_LOG);
  fs.mkdirSync(path.dirname(receiptAbsolute), { recursive: true });
  fs.mkdirSync(path.dirname(logAbsolute), { recursive: true });
  const log = fs.openSync(logAbsolute, "w");
  const argv = [...gateArgv(options), "--json", resultPath, ...options.passthrough];
  let rawTail = "";
  const started = Date.now();

  const exitCode = await new Promise<number>((resolve) => {
    let child: import("node:child_process").ChildProcess;
    try {
      child = spawn(argv[0], argv.slice(1), { cwd: options.root, stdio: ["ignore", "pipe", "pipe"], env: process.env });
    } catch (error) {
      rawTail = `gate-receipt: could not run ${argv[0]}: ${(error as Error).message}\n`;
      fs.writeSync(log, rawTail);
      resolve(1);
      return;
    }
    const capture = (chunk: Buffer | string): void => {
      fs.writeSync(log, chunk as string);
      rawTail = (rawTail + chunk.toString("utf8")).slice(-RAW_TAIL_CHARS);
    };
    child.stdout?.on("data", (chunk: Buffer) => {
      process.stdout.write(chunk);
      capture(chunk);
    });
    child.stderr?.on("data", (chunk: Buffer) => {
      process.stderr.write(chunk);
      capture(chunk);
    });
    child.on("error", (error: Error) => {
      rawTail += `gate-receipt: could not run ${argv[0]}: ${error.message}\n`;
      resolve(1);
    });
    child.on("close", (code: number | null) => resolve(code ?? 1));
  });
  fs.closeSync(log);

  let result: GateResultDocument | null = null;
  try {
    result = JSON.parse(fs.readFileSync(resultPath, "utf8")) as GateResultDocument;
  } catch {
    result = null;
  }

  // Issue #1188 — the unknown-service transit refuses before any receipt write.
  // The lookup refusal is right for the service; the gate never ran, so a
  // zero-check degraded receipt over it is the fail-open this seam removes.
  // The refusal's own exit answers, one value run-to-run, and the mint banner
  // never prints: nothing was minted.
  if (isUnknownServiceRefusal(rawTail, result)) {
    return exitCode === 0 ? 1 : exitCode;
  }

  const headSha = readHead(options.root);
  const entries = await buildManifest(options.root);
  const receipt = await assembleReceipt({
    root: options.root,
    entries,
    argv,
    headSha,
    now: new Date().toISOString(),
    logRef: path.relative(options.root, logAbsolute),
    exitCode,
    durationMs: Date.now() - started,
    result,
    rawTail,
    partial: options.passthrough.length > 0,
  });
  fs.writeFileSync(receiptAbsolute, `${JSON.stringify(receipt, null, 2)}\n`);

  // Unit 1162 S6 — fold this run's identical failed test ids into the
  // standing-red ledger. The count is consecutive: an id that passes this run
  // leaves the ledger, so a fixed red is no debt.
  const failedIds = receipt.checks
    .filter((check) => check.status === "failed")
    .flatMap((check) => check.fragments);
  recordGateDebt({ root: options.root, failed: failedIds, now: new Date().toISOString() });

  const counts = receipt.checks.reduce<Record<string, number>>((tally, check) => ({ ...tally, [check.status]: (tally[check.status] ?? 0) + 1 }), {});
  process.stdout.write(
    `\nGATE RECEIPT — wrote ${path.relative(options.root, receiptAbsolute)}\n` +
      `verdict: ${receipt.verdict}\n` +
      `checks: ${counts.passed ?? 0} passed, ${counts.failed ?? 0} failed, ${counts.skipped ?? 0} skipped\n` +
      `log: ${receipt.gate.log_ref}\n`,
  );
  // A degraded or failed envelope is never a pass, even when the gate command
  // itself exited 0: the receipt is the verdict a consumer reads.
  if (receipt.verdict === "pass") return exitCode;
  return exitCode === 0 ? 1 : exitCode;
}

/** The commit the run happened on, or `null` outside a checkout. */
function readHead(root: string): string | null {
  try {
    const head = fs.readFileSync(path.join(root, ".git", "HEAD"), "utf8").trim();
    if (/^[0-9a-f]{40,64}$/u.test(head)) return head;
  } catch {
    // A worktree's `.git` is a file; fall through to the git CLI below.
  }
  try {
    const result = spawnSync("git", ["-C", root, "rev-parse", "HEAD"], { encoding: "utf8" });
    return result.status === 0 ? result.stdout.trim() || null : null;
  } catch {
    return null;
  }
}

/** The fixed `verify` block, plus the machine verdict under `--json`. */
function report(judgement: GateJudgement, receiptPath: string): string {
  const verdict = judgement.status === "current" && judgement.verdict === "pass" ? "pass" : judgement.verdict;
  const lines = [
    `GATE RECEIPT — status: ${judgement.status}`,
    `verdict: ${verdict}`,
    `receipt: ${receiptPath}`,
  ];
  if (judgement.changedPaths.length > 0) lines.push(`changed: ${judgement.changedPaths.join(", ")}`);
  if (judgement.attribution) lines.push(`attribution: ${judgement.attribution.split("\n").join("\n  ")}`);
  for (const blocker of judgement.blockers) lines.push(`blocker: ${blocker}`);
  if (judgement.route) lines.push(`route: ${judgement.route}`);
  return `${lines.join("\n")}\n`;
}

export async function main(argv: string[] = process.argv.slice(2), context: { root?: string } = {}): Promise<number> {
  if (argv.includes("--help") || argv.includes("-h")) {
    process.stdout.write(`${USAGE}\n`);
    return 0;
  }
  const options = parseArgs(argv, path.resolve(context.root ?? process.cwd()));

  if (options.command === "run") {
    // The handshake document lives beside the receipt it feeds, never in the OS
    // temp root: a full gate run takes tens of minutes, and a host temp sweeper
    // that removes `/tmp/gate-*` mid-run loses the only written verdict (the
    // ENOENT that degraded an all-green 22-step run). `.agentic-workflow/` is
    // gitignored and outside the signed manifest closure.
    const gateDir = path.join(options.root, ".agentic-workflow", "gate");
    fs.mkdirSync(gateDir, { recursive: true });
    const dir = fs.mkdtempSync(path.join(gateDir, "run-"));
    const resultPath = path.join(dir, "result.json");
    try {
      return await runGate(options, resultPath);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }

  const judgement = await judgeGateReceipt({ root: options.root, receiptPath: options.receipt ?? DEFAULT_RECEIPT });
  if (options.json) {
    process.stdout.write(`${JSON.stringify({
      status: judgement.status,
      verdict: judgement.verdict,
      consumed: judgement.consumed,
      blockers: judgement.blockers,
      changed_paths: judgement.changedPaths,
      route: judgement.route,
      ...(judgement.attribution !== undefined ? { attribution: judgement.attribution } : {}),
    }, null, 2)}\n`);
  } else {
    process.stdout.write(report(judgement, options.receipt ?? DEFAULT_RECEIPT));
  }
  if (judgement.status === "missing") return GATE_VERIFY_EXITS.missing;
  if (judgement.status === "invalid") return GATE_VERIFY_EXITS.invalid;
  if (judgement.status === "stale") return GATE_VERIFY_EXITS.stale;
  return judgement.verdict === "pass" ? GATE_VERIFY_EXITS.currentPass : GATE_VERIFY_EXITS.currentNotPass;
}

/**
 * The published schema runtime. Inside the crate the package is the dependency
 * (issue #553): the rebuild-then-load dance `scripts/schema-runtime.ts` exists
 * for a root test that must never read a stale installed build, and a shipped
 * command always reads what it ships with.
 */
function schemaRuntime(): Promise<SchemaRuntime> {
  return import("@gtrabanco/agentic-workflow-schema") as unknown as Promise<SchemaRuntime>;
}
