/**
 * staged-verification — the runner's first runtime consumer of feature 26's
 * frozen `VerificationPlan/Receipt v1` contracts (issue #918).
 *
 * The schema package owns every validator, digest, verdict derivation and
 * freshness predicate; this module only composes them into the lane's staged
 * verification surface:
 *
 *   plan <NN-slug>          — freeze a unit doc's acceptance criteria into a
 *                             `VerificationPlan v1` at the declared home
 *                             (`.agentic-workflow/verify/<unit>/plan.json`) and
 *                             print its digest; the plan digest is what
 *                             receipts bind to (D2).
 *   run --stage fast|full   — execute the stage's commands and emit a SHA-bound
 *                             `VerificationReceipt v1` beside the plan (D3), its
 *                             verdict derived, never proposed (S3).
 *   verify                  — re-derive freshness through the schema predicate
 *                             and name the reason code (D1).
 *
 * No schema code is re-derived here (S4/D6): a gap files a schema delta.
 * No LLM verification happens here (S3): the stages spawn commands.
 *
 * Usage
 *   staged-verification plan <NN-slug> [--root <dir>] [--json]
 *   staged-verification run --stage <fast|full> --unit <NN-slug> [--root <dir>]
 *                           [--gate <script>] [--json]
 *   staged-verification verify --unit <NN-slug> [--stage <fast|full>] [--root <dir>] [--json]
 *   (node fallback, same argv)
 *
 * Exit: plan 0 written · 1 blocked · 2 refusal or usage. run: 0 derived `pass`
 *       · 1 `fail` or `incomplete`. verify: 0 fresh · 1 not-fresh (the reason
 *       code is printed) · 3 missing · 5 invalid.
 */

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

import {
  VERIFICATION_PLAN_CONTRACT_ID,
  VERIFICATION_RECEIPT_CONTRACT_ID,
  compareVerificationReceiptToCurrent,
  computeAcceptanceFingerprint,
  deriveVerificationVerdict,
  digestVerificationPlan,
  digestVerificationReceipt,
  validateVerificationPlanV1,
  validateVerificationReceiptAgainstPlan,
} from "@gtrabanco/agentic-workflow-schema";
import type { VerificationPlanV1, VerificationReceiptV1, VerificationResultV1 } from "@gtrabanco/agentic-workflow-schema";

import { main as runGateReceipt } from "../gate-receipt/index.ts";
import { readDriver } from "../materialize/materialize.ts";
import { acceptanceWindowText, sectionText } from "../runner/unit-doc-phases.ts";

const UNIT_HOMES = Object.freeze(["docs/features", "docs/fix"]);
const GATE_COMMAND_ID_PREFIX = "gate:";

/** The receipt/plan home under the project root (D2/D3). */
export const VERIFY_HOME = ".agentic-workflow/verify";

/** The project gate script the full stage wraps through the handshake (INV-019). */
export const GATE_DEFAULT_SCRIPT = "scripts/local-gate.ts";

/** The gate's handshake document schema token (`local-gate-result@1`). */
export const GATE_RESULT_SCHEMA = "local-gate-result@1";

/** The `verify` exit contract, so a caller routes on a token. */
export const VERIFY_EXITS = Object.freeze({ fresh: 0, notFresh: 1, missing: 3, invalid: 5 }) as { fresh: number; notFresh: number; missing: number; invalid: number };

/**
 * The intent row's id when the project declared a driver, and the command id
 * the undeclared case records. The schema's D3 rule is machine-owned: a
 * `skipped` row's `skipReason` must be the id of an earlier-declared command
 * whose result is non-passed and whose plan entry declares `stopOnFailure` —
 * any other non-null value makes the receipt invalid. So the planner emits the
 * intent row as a `stopOnFailure: true` command whose executable is the
 * project's declared driver; on a zero-intent project the executor records it
 * as `infrastructure-error` with no terminal process result (D4) — the
 * machine-visible limitation — and the derived verdict is `fail`.
 */
const INTENT_COMMAND_ID = "intent:manual";
const OUTPUT_TAIL_BYTES = 16 * 1024;

/** The git identity a fixture spawn uses so no test writes or reads operator config. */
const GIT_CONFIG = ["-c", "user.email=t@example.com", "-c", "user.name=test", "-c", "commit.gpgsign=false"];

/** A bounded evidence reference: where the captured output landed and its digest. */
export interface EvidenceRef {
  ref: string;
  bytes: number;
  sha256: string;
}

/** One plan command as the executor reads it. */
export interface PlanCommand {
  id: string;
  stage: string;
  executable: string;
  args: string[];
  workingDirectoryPolicy: string;
  workingDirectory: string | null;
  timeoutMs: number;
  stopOnFailure: boolean;
  costClass: string;
}

/** The `spawnSync` result fields the outcome matrix reads. */
export interface SpawnResult {
  status?: number | null;
  signal?: string | null;
  error?: { code?: string } | null;
  stdout?: string;
  stderr?: string;
}

/** The `runStage` outcome: the receipt, its files, its digest and the plan. */
export interface RunStageOutcome {
  receipt: VerificationReceiptV1;
  receiptFile: string;
  latestFile: string;
  digest: string;
  plan: VerificationPlanV1;
}

/* ------------------------------------------------------------------ helpers */

/** A typed refusal: a usage or unreadable-input answer, exit 2. */
export class StagedVerificationRefusal extends Error {
  constructor(message: string) {
    super(message);
    this.name = "StagedVerificationRefusal";
  }
}

function refuse(message: string): never {
  throw new StagedVerificationRefusal(message);
}

function sha256Hex(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/** The unit folder a `<NN-slug>` token resolves against the two unit homes. */
export interface UnitInfo {
  slug: string;
  dir: string;
  unitDoc: string;
  relative: string;
}

export function resolveUnit(root: string, token: string | undefined): UnitInfo {
  const clean = String(token ?? "")
    .replace(/^docs\/(?:features|fix)\//u, "")
    .replace(/\/SPEC\.md$/u, "")
    .replace(/\/+$/u, "");
  if (clean === "") refuse("a unit token is required (<NN-slug>)");
  for (const home of UNIT_HOMES) {
    const dir = path.join(root, home, clean);
    if (fs.existsSync(path.join(dir, "SPEC.md"))) {
      return { slug: clean, dir, unitDoc: path.join(dir, "SPEC.md"), relative: `${home}/${clean}/SPEC.md` };
    }
  }
  refuse(`unit doc not found: ${clean} (no docs/features or docs/fix folder carries a SPEC.md)`);
}

/** The plan path for a unit: `.agentic-workflow/verify/<unit>/plan.json`. */
export function planPathOf(root: string, slug: string): string {
  return path.join(root, VERIFY_HOME, slug, "plan.json");
}

/** The stable newest-receipt pointer for a stage. */
export function latestPathOf(root: string, slug: string, stage: string): string {
  return path.join(root, VERIFY_HOME, slug, `latest-${stage}.json`);
}

/** The per-run receipt file, named by the plan digest prefix (D3). */
export function receiptPathOf(root: string, slug: string, stage: string, planDigest: string): string {
  return path.join(root, VERIFY_HOME, slug, `receipt-${stage}-${planDigest.slice(0, 12)}.json`);
}

/** Whether a parsed document carries the receipt envelope's own fields (not a foreign object). */
function isReceiptShaped(value: unknown): boolean {
  const shaped = value as Record<string, unknown> | null;
  return shaped !== null && typeof shaped === "object" && !Array.isArray(shaped)
    && shaped.contract === VERIFICATION_RECEIPT_CONTRACT_ID
    && typeof shaped.planDigest === "string"
    && Array.isArray(shaped.results)
    && typeof shaped.stageRequested === "string";
}

/* --------------------------------------------------- the intent-stage slot */

/**
 * The project-declared intent-stage slot: the charter's `Evidence driver`
 * slot, read through the one owner the materialize service uses (`readDriver`).
 * A placeholder or an `n/a` answer declares none; no runtime infers one (IR10).
 *
 * @param {string|null|undefined} guideText the guide's bytes (or a slot line for a quick read)
 * @param {{charter?: boolean}} [options]
 * @returns {{declared: boolean, command: string|null}}
 */
export function readIntentDriver(guideText: string | null | undefined, options: { charter?: boolean } = {}): { declared: boolean; command: string | null } {
  const text = String(guideText ?? "");
  if (options.charter === true) {
    // A bare slot line is accepted so a caller can answer the question without
    // carrying the whole guide; the slot key is the charter's own (DRIVER_SLOT).
    const line = /^\s*-\s*\*\*Evidence driver:\*\*\s*(.*)$/mu.exec(text);
    if (line !== null) {
      const wrapped = `## Project charter\n\n- **Evidence driver:** ${line[1]}\n`;
      return readDriver(wrapped);
    }
  }
  return readDriver(text);
}

/* ------------------------------------------------------------- the plan */

/**
 * The criteria rows of the acceptance source: one `{id, text}` per bullet, in
 * declared order.
 *
 * The acceptance source is the frozen `## Acceptance criteria` section when
 * the doc carries one (the legacy shape, still read); the current fix template
 * is spec-by-reference and declares its acceptance as the numbered `## Specs`
 * requirements instead (issue #1161 S4a — the audit reproduced `staged-
 * verification plan` refusing every spec-shaped unit with "declares no
 * acceptance criteria"). The window is boundary-defined (`acceptanceWindowText`)
 * so an adjacent template ledger sub-section leaves the read unchanged.
 */
export interface AcceptanceCriterion {
  id: string;
  text: string;
}

/**
 * The bullet that owns one criterion in either shape: the legacy acceptance
 * bullet `- **AC<n>** — …` and the spec-requirement line `**S<n>[a-z]? — <title>.**`
 * the `spec-requirement@1` grammar publishes (owner: the fix/feature SPEC
 * template). The `## Specs` line carries the id and title inside the bold span.
 */
const CRITERION_SHAPES = [
  { section: "Acceptance criteria", bullet: /^- \*\*(AC\d+)\*\* — (.*)$/u },
  { section: "Specs", bullet: /^\*\*(S\d+[a-z]?) — (.*?)\.?\*\*$/u },
] as const;

export function readAcceptanceCriteria(unitText: string): AcceptanceCriterion[] {
  for (const shape of CRITERION_SHAPES) {
    const section = shape.section === "Acceptance criteria"
      ? acceptanceWindowText(unitText, shape.section)
      : sectionText(unitText, shape.section);
    if (section === null) continue;
    const criteria: AcceptanceCriterion[] = [];
    for (const line of section.split("\n")) {
      const match = shape.bullet.exec(line.trim());
      if (match !== null) criteria.push({ id: match[1], text: match[2].trim() });
    }
    if (criteria.length > 0) return criteria;
  }
  return [];
}

/**
 * The acceptance fingerprint's inputs (D4): one input per criterion, its `id`
 * the `AC<n>` token and its `blobSha256` the SHA-256 of the criterion's exact
 * frozen line text (the bytes the `ac-hash:` frontmatter section already pins).
 */
export function acceptanceInputsOf(unitText: string): { id: string; blobSha256: string }[] {
  return readAcceptanceCriteria(unitText).map((criterion) => ({
    id: criterion.id,
    blobSha256: sha256Hex(`${criterion.id} — ${criterion.text}\n`),
  }));
}

/** The phase heading a `## Tasks` bullet declares: `- P1 — …` or `- **P1** — …`. */
const PHASE_LINE = /^- \*{0,2}(P\d+)\*{0,2}\b/u;

/** The phase identifiers a unit doc's `## Tasks` section declares (`P1`…`P<n>`), in declared order. */
export function readPhases(unitText: string): string[] {
  const section = sectionText(unitText, "Tasks");
  if (section === null) return [];
  const phases: string[] = [];
  for (const line of section.split("\n")) {
    const match = PHASE_LINE.exec(line.trim());
    if (match !== null && !phases.includes(match[1])) phases.push(match[1]);
  }
  return phases;
}

/** Whether a guided line carries a `(validator: …)` span — the command's own citation. */
function validatorOf(phaseLine: string): string | null {
  const match = /\(validator:\s*([^)]*)\)/u.exec(phaseLine);
  return match === null ? null : match[1].trim();
}

/**
 * The gate steps the project's gate declares (S5: the full stage cites the same
 * gate, never a second inventory). The source of truth is the gate script's own
 * emitted step ids: the gate runs through the declared handshake
 * (`<gate> --json <path>` → `local-gate-result@1`) and its `steps[].id` rows
 * become the plan's `gate:<id>` commands. When the gate script is absent, no
 * `gate:` command is derived; the intent row still makes the plan valid.
 *
 * `gate` names a gate script path relative to `root`; the default is the
 * repository's own gate (`GATE_DEFAULT_SCRIPT`).
 */
export async function readGateSteps(root: string, gate: string | null = null, spawn: typeof spawnSync = spawnSync): Promise<string[]> {
  const gateFile = path.resolve(root, gate ?? GATE_DEFAULT_SCRIPT);
  if (!fs.existsSync(gateFile)) return [];
  const probe = probeGateSteps(root, gate, spawn);
  if (probe !== null) return probe;
  // A gate that speaks no handshake is still read for its declared step table
  // when it exports one (`STEPS`); a bare fixture gate needs the handshake.
  //
  // The `STEPS` table is read from the script's own source, never by importing
  // it: a runtime-built import specifier is a trim boundary the AOT compile
  // cannot see through (unit 1011 S2), and importing a script that exits at top
  // level tears the loader down mid-module. The literal scan keeps the same
  // answer for the exported shape the gate scripts declare.
  return readDeclaredSteps(fs.readFileSync(gateFile, "utf8"));
}

/**
 * The `STEPS` ids a gate script declares in its source text, or `[]` when it
 * declares none. The exported value is an array literal of objects carrying an
 * `id` (`export const STEPS = [{ id: "..." }, ...]`): the literal scan reads
 * those ids without evaluating the module.
 */
function readDeclaredSteps(source: string): string[] {
  const declaration = /(?:export\s+)?const\s+STEPS\s*=\s*\[([\s\S]*?)\]\s*;/u.exec(source);
  if (declaration === null) return [];
  const ids: string[] = [];
  for (const match of declaration[1].matchAll(/\bid\s*:\s*(["'`])([^"'`]*)\1/gu)) ids.push(match[2]);
  return ids;
}

/**
 * Run the gate once with `--json` into a throwaway file and read the declared
 * step ids from the handshake document. Null when the gate wrote no document.
 */
function probeGateSteps(root: string, gate: string | null, spawn: typeof spawnSync): string[] | null {
  const gateFile = path.resolve(root, gate ?? GATE_DEFAULT_SCRIPT);
  if (!fs.existsSync(gateFile)) return null;
  const tmpDir = fs.mkdtempSync(path.join(root, ".agentic-workflow-verify-probe-"));
  const resultPath = path.join(tmpDir, "gate-result.json");
  let document: Record<string, unknown> | null = null;
  try {
    spawn(process.execPath, [gateFile, "--json", resultPath], { cwd: root, encoding: "utf8", timeout: 300000, stdio: ["ignore", "pipe", "pipe"] });
    document = JSON.parse(fs.readFileSync(resultPath, "utf8")) as Record<string, unknown>;
  } catch {
    document = null;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
  if (document === null || document.schema !== GATE_RESULT_SCHEMA || !Array.isArray(document.steps)) return null;
  return (document.steps as { id: string }[]).map((step) => String(step.id));
}

/**
 * Build a unit's `VerificationPlan v1` from its own doc (AC1):
 *
 *  - one `fast` command per declared phase (`phase:<P<n>>`), executing the
 *    phase's own validator command when the doc names one (the repo's bun-first
 *    invocation, `node` fallback) — executable and args kept separate, never a
 *    shell string;
 *  - one `full` command per gate step (`gate:<step-id>`), the same gate the
 *    project's gate inventory declares (S5);
 *  - one `intent` row (`intent:manual`): the charter's declared intent command
 *    when the project has one; when the project declares none the row still
 *    exists and the executor records the explicit skipped-with-reason row (D5).
 */
export async function buildPlan({ root, unitText, guideText, gate = null, spawn = spawnSync }: {
  root: string;
  unitText: string;
  guideText: string | null | undefined;
  gate?: string | null;
  spawn?: typeof spawnSync;
}): Promise<VerificationPlanV1> {
  const criteria = readAcceptanceCriteria(unitText);
  if (criteria.length === 0) {
    refuse("the unit doc declares no acceptance criteria — a plan cannot freeze nothing");
  }
  const commands: Record<string, unknown>[] = [];
  const phases = readPhases(unitText);
  const validatorByPhase = new Map<string, string>();
  const tasksSection = sectionText(unitText, "Tasks") ?? "";
  let currentPhase: string | null = null;
  for (const line of tasksSection.split("\n")) {
    const phase = PHASE_LINE.exec(line.trim());
    if (phase !== null) {
      currentPhase = phase[1];
      const validator = validatorOf(line);
      if (validator !== null) validatorByPhase.set(phase[1], validator);
      continue;
    }
    if (currentPhase !== null && !validatorByPhase.has(currentPhase)) {
      const validator = validatorOf(line);
      if (validator !== null) validatorByPhase.set(currentPhase, validator);
    }
  }
  for (const phase of phases) {
    const validator = validatorByPhase.get(phase);
    const argv = validator === null || validator === undefined
      ? { executable: process.execPath, args: ["-e", "process.exit(0)"] }
      : validatorCommandArgv(validator);
    commands.push({
      id: `phase:${phase}`,
      stage: "fast",
      executable: argv.executable,
      args: argv.args,
      workingDirectoryPolicy: "candidate-root",
      workingDirectory: null,
      timeoutMs: 120000,
      stopOnFailure: true,
      costClass: "cheap",
    });
  }
  const gateSteps = await readGateSteps(root, gate, spawn);
  for (const step of gateSteps) {
    commands.push({
      id: `${GATE_COMMAND_ID_PREFIX}${step}`,
      stage: "full",
      executable: process.execPath,
      args: [gate ?? GATE_DEFAULT_SCRIPT, "--only", step],
      workingDirectoryPolicy: "candidate-root",
      workingDirectory: null,
      timeoutMs: 60000,
      stopOnFailure: false,
      costClass: "expensive",
    });
  }
  const driver = readIntentDriver(guideText ?? "");
  commands.push({
    id: INTENT_COMMAND_ID,
    stage: "full",
    executable: driver.declared ? driverCommandExecutable(driver.command) : process.execPath,
    args: driver.declared ? driverCommandArgs(driver.command) : ["-e", "process.exit(0)"],
    workingDirectoryPolicy: "candidate-root",
    workingDirectory: null,
    timeoutMs: 120000,
    stopOnFailure: driver.declared,
    costClass: driver.declared ? "moderate" : "cheap",
  });
  const plan = { contract: VERIFICATION_PLAN_CONTRACT_ID, commands };
  const validated = validateVerificationPlanV1(plan);
  if (!validated.ok) {
    refuse(`the derived plan is not contract-valid: ${validated.diagnostics.slice(0, 3).map((d) => `${d.code} at ${d.path}`).join("; ")}`);
  }
  return validated.plan;
}

/** A declared intent command's argv split: the executable is the program, the rest are args. */
function driverCommandExecutable(command: string | null): string {
  return (command as string).trim().split(/\s+/u)[0];
}

function driverCommandArgs(command: string | null): string[] {
  return (command as string).trim().split(/\s+/u).slice(1);
}

/** A validator citation (`bun test <path>`) → `{executable, args}` with the runtime pinned. */
function validatorCommandArgv(validator: string): { executable: string; args: string[] } {
  const tokens = validator.replace(/`/gu, "").trim().split(/\s+/u);
  if (tokens[0] === "bun" || tokens[0] === "node") {
    return { executable: process.execPath, args: tokens.slice(1) };
  }
  return { executable: process.execPath, args: ["-e", "process.exit(0)"] };
}

/* ------------------------------------------------- the candidate snapshot */

/** Run git in `root`, returning trimmed stdout (or null on a non-zero exit). */
function git(root: string, args: string[]): string | null {
  const result = spawnSync("git", [...GIT_CONFIG, "-C", root, ...args], { encoding: "utf8" });
  return result.status === 0 ? result.stdout.trimEnd() : null;
}

/** The base commit a candidate snapshot binds: the merge-base with the default branch, or the parent commit. */
function resolveBaseCommit(root: string): string | null {
  const mergeBase = git(root, ["merge-base", "HEAD", "main"]);
  if (mergeBase) return mergeBase;
  const parent = git(root, ["rev-parse", "HEAD~1"]);
  if (parent) return parent;
  return git(root, ["rev-parse", "HEAD"]);
}

/**
 * The candidate-snapshot digest (#138's `digestCandidateSnapshot`): a canonical
 * SHA-256 over the current candidate's facts — base commit, candidate commit,
 * both trees and the changed paths — never a git blob id (INV-026).
 */
export async function candidateSnapshotDigestOf(root: string, acceptanceInputs: { id: string; blobSha256: string }[]): Promise<string> {
  const { digestCandidateSnapshot } = await import("@gtrabanco/agentic-workflow-schema");
  const candidateCommit = git(root, ["rev-parse", "HEAD"]) ?? "0".repeat(40);
  const baseCommit = resolveBaseCommit(root) ?? candidateCommit;
  const objectFormat = git(root, ["rev-parse", "--show-object-format"]) === "sha256" ? "sha256" : "sha1";
  const candidateTree = git(root, ["rev-parse", `${candidateCommit}^{tree}`]) ?? "0".repeat(40);
  const baseTree = git(root, ["rev-parse", `${baseCommit}^{tree}`]) ?? candidateTree;
  const diff = git(root, ["diff", "--name-status", baseCommit, candidateCommit]) ?? "";
  const changedPaths = diff
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line) => {
      const [status, ...rest] = line.split("\t");
      return { path: rest[rest.length - 1], status: status.slice(0, 1) };
    });
  const snapshot = {
    contract: "agentic-workflow/candidate-snapshot@1",
    objectFormat,
    baseCommit,
    candidateCommit,
    baseTree,
    candidateTree,
    acceptanceFingerprint: await computeAcceptanceFingerprint(acceptanceInputs),
    changedPaths,
  };
  return digestCandidateSnapshot(snapshot as unknown as Parameters<typeof digestCandidateSnapshot>[0]);
}

/* -------------------------------------------------------- the stage run */

/** Bound a command's captured output: a reference, its size and its SHA-256, never the bytes. */
function evidenceReference(stream: string, commandId: string, root: string, unitSlug: string, stage: string, output: string | null | undefined): EvidenceRef | null {
  if (output === null || output === undefined) return null;
  const bytes = Buffer.byteLength(output, "utf8");
  const tail = bytes > OUTPUT_TAIL_BYTES ? Buffer.from(output, "utf8").subarray(bytes - OUTPUT_TAIL_BYTES).toString("utf8") : output;
  const evidenceDir = path.join(root, VERIFY_HOME, unitSlug, "evidence");
  fs.mkdirSync(evidenceDir, { recursive: true });
  const file = path.join(evidenceDir, `${stage}-${commandId.replace(/[^A-Za-z0-9._-]/gu, "_")}.${stream}.log`);
  fs.writeFileSync(file, tail);
  return {
    ref: path.relative(root, file).split(path.sep).join("/"),
    bytes: Buffer.byteLength(tail, "utf8"),
    sha256: sha256Hex(tail),
  };
}

/** The D4 exit/signal matrix mapping for one spawned command (AC2). */
function mapResult({ command, spawnResult, startedAt, endedAt, timedOut, spawnError, stdoutRef, stderrRef }: {
  command: PlanCommand;
  spawnResult: SpawnResult;
  startedAt: string;
  endedAt: string;
  timedOut: boolean;
  spawnError: unknown;
  stdoutRef: EvidenceRef | null;
  stderrRef: EvidenceRef | null;
}): VerificationResultV1 {
  if (spawnError) {
    return {
      commandId: command.id,
      status: "infrastructure-error",
      exitCode: null,
      signal: null,
      startedAt,
      endedAt,
      stdout: stdoutRef,
      stderr: stderrRef,
      skipReason: null,
    };
  }
  if (timedOut) {
    return {
      commandId: command.id,
      status: "timed-out",
      exitCode: null,
      signal: spawnResult.signal ?? null,
      startedAt,
      endedAt,
      stdout: stdoutRef,
      stderr: stderrRef,
      skipReason: null,
    };
  }
  if (spawnResult.error) {
    return {
      commandId: command.id,
      status: "infrastructure-error",
      exitCode: null,
      signal: null,
      startedAt,
      endedAt,
      stdout: stdoutRef,
      stderr: stderrRef,
      skipReason: null,
    };
  }
  if (spawnResult.signal) {
    return {
      commandId: command.id,
      status: "failed",
      exitCode: null,
      signal: spawnResult.signal,
      startedAt,
      endedAt,
      stdout: stdoutRef,
      stderr: stderrRef,
      skipReason: null,
    };
  }
  return {
    commandId: command.id,
    status: spawnResult.status === 0 ? "passed" : "failed",
    exitCode: Number.isInteger(spawnResult.status) ? (spawnResult.status as number) : 1,
    signal: null,
    startedAt,
    endedAt,
    stdout: stdoutRef,
    stderr: stderrRef,
    skipReason: null,
  };
}

/** Execute one plan command under its declared timeout and mapping. */
export function executeCommand({ root, command, unitSlug, stage, spawn = spawnSync }: {
  root: string;
  command: PlanCommand;
  unitSlug: string;
  stage: string;
  spawn?: typeof spawnSync;
}): VerificationResultV1 {
  const startedAt = new Date().toISOString();
  const cwd = command.workingDirectoryPolicy === "relative-path" && command.workingDirectory
    ? path.join(root, command.workingDirectory)
    : root;
  const request = {
    cwd,
    encoding: "utf8",
    timeout: command.timeoutMs,
    maxBuffer: 8 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
    env: process.env,
  };
  const result = spawn(command.executable, [...command.args], request as Parameters<typeof spawnSync>[2]) as unknown as SpawnResult;
  const endedAt = new Date().toISOString();
  // spawnSync reports a timeout through `error.code === "ETIMEDOUT"`; an
  // exited runner with no error is a completed command, never a timeout.
  const timedOut = (result.error as { code?: string } | null | undefined)?.code === "ETIMEDOUT";
  const stdoutRef = evidenceReference("stdout", command.id, root, unitSlug, stage, typeof result.stdout === "string" ? result.stdout : "");
  const stderrRef = evidenceReference("stderr", command.id, root, unitSlug, stage, typeof result.stderr === "string" ? result.stderr : "");
  return mapResult({
    command: command as PlanCommand,
    spawnResult: result,
    startedAt,
    endedAt,
    timedOut,
    spawnError: null,
    stdoutRef,
    stderrRef,
  });
}

/**
 * Execute one stage of the stored plan and write the receipt (AC2/AC3).
 *
 * The result rows follow the plan's declared order; a row after a stopped
 * (`stopOnFailure`) non-passed row is recorded as skipped with the trigger id
 * as its skipReason (the schema's D3 attribution); the intent row is an
 * explicit skipped-with-reason row when the project declares no driver (D5).
 */
export async function runStage({ root, unit, stage, gate = null, spawn = spawnSync, now = () => new Date().toISOString() }: {
  root: string;
  unit: string;
  stage: string | null;
  gate?: string | null;
  spawn?: typeof spawnSync;
  now?: () => string;
}): Promise<RunStageOutcome> {
  if (stage !== "fast" && stage !== "full") refuse("--stage must be fast or full");
  const unitInfo = resolveUnit(root, unit);
  const planFile = planPathOf(root, unitInfo.slug);
  if (!fs.existsSync(planFile)) refuse(`no plan frozen for ${unitInfo.slug} — run \`runner staged-verification plan ${unitInfo.slug}\` first`);
  let stored: unknown;
  try {
    stored = JSON.parse(fs.readFileSync(planFile, "utf8"));
  } catch {
    refuse(`the stored plan is unreadable: ${path.relative(root, planFile)}`);
  }
  const validated = validateVerificationPlanV1(stored);
  if (!validated.ok) refuse("the stored plan is not contract-valid — re-freeze it with `runner staged-verification plan`");
  const plan = validated.plan;

  const unitText = fs.readFileSync(unitInfo.unitDoc, "utf8");
  const guideText = fs.existsSync(path.join(root, "AGENTS.md")) ? fs.readFileSync(path.join(root, "AGENTS.md"), "utf8") : "";
  const acceptanceInputs = acceptanceInputsOf(unitText);
  const acceptanceFingerprint = await computeAcceptanceFingerprint(acceptanceInputs);
  const candidateSnapshotDigest = await candidateSnapshotDigestOf(root, acceptanceInputs);
  const planDigest = await digestVerificationPlan(plan);

  const selected = plan.commands.filter((command) => (stage === "fast" ? command.stage === "fast" : true));
  const driver = readIntentDriver(guideText);
  const startedAt = now();
  const results: VerificationResultV1[] = [];
  let trigger: string | null = null;

  for (const command of selected) {
    if (command.id === INTENT_COMMAND_ID && !driver.declared) {
      // D5's machine-visible limitation: the project declared no intent command,
      // so the product surface was not exercised. The schema's D3 rule reserves
      // `skipReason` to fail-fast attribution, so the honest D4 status is
      // `infrastructure-error` — no terminal process result, no invented pass.
      results.push({
        commandId: command.id,
        status: "infrastructure-error",
        exitCode: null,
        signal: null,
        startedAt,
        endedAt: startedAt,
        stdout: null,
        stderr: null,
        skipReason: null,
      });
      continue;
    }
    if (trigger !== null) {
      results.push({
        commandId: command.id,
        status: "skipped",
        exitCode: null,
        signal: null,
        startedAt,
        endedAt: startedAt,
        stdout: null,
        stderr: null,
        skipReason: trigger,
      });
      continue;
    }
    if (command.id.startsWith(GATE_COMMAND_ID_PREFIX) && stage === "full") {
      const gateRow = await runGateStep({ root, command: command as unknown as PlanCommand, gate, unitSlug: unitInfo.slug, spawn, now });
      results.push(gateRow);
      if (gateRow.status !== "passed" && command.stopOnFailure) trigger = command.id;
      continue;
    }
    const row = executeCommand({ root, command: command as unknown as PlanCommand, unitSlug: unitInfo.slug, stage: stage as string, spawn });
    results.push(row);
    if (row.status !== "passed" && command.stopOnFailure) trigger = command.id;
  }

  const receiptBody = {
    contract: VERIFICATION_RECEIPT_CONTRACT_ID,
    planDigest,
    candidateSnapshotDigest,
    acceptanceFingerprint,
    stageRequested: stage,
    results,
  };
  const verdict = deriveVerificationVerdict({ ...receiptBody, verdict: "incomplete" } as unknown as VerificationReceiptV1, plan);
  const receipt = { ...receiptBody, verdict } as unknown as VerificationReceiptV1;

  const checked = await validateVerificationReceiptAgainstPlan(receipt, plan);
  if (!checked.ok) {
    refuse(`the assembled receipt is not contract-valid: ${checked.diagnostics.slice(0, 3).map((d) => `${d.code} at ${d.path}`).join("; ")}`);
  }

  const receiptFile = receiptPathOf(root, unitInfo.slug, stage, planDigest);
  fs.mkdirSync(path.dirname(receiptFile), { recursive: true });
  fs.writeFileSync(receiptFile, `${JSON.stringify(checked.receipt, null, 2)}\n`);
  fs.writeFileSync(latestPathOf(root, unitInfo.slug, stage), `${JSON.stringify(checked.receipt, null, 2)}\n`);

  const digest = await digestVerificationReceipt(checked.receipt);
  return { receipt: checked.receipt, receiptFile, latestFile: latestPathOf(root, unitInfo.slug, stage), digest, plan };
}

/**
 * The full stage's gate row: the project gate runs ONCE through the gate-receipt
 * producer's handshake (`<gate> --json <path>`), and its steps become this
 * stage's full-stage rows — never a second gate inventory (S5). The gate receipt
 * lands at its own home (`.agentic-workflow/gate/gate-receipt.json`) and the
 * step row is derived from it.
 */
async function runGateStep({ root, command, gate, unitSlug, spawn, now }: {
  root: string;
  command: PlanCommand;
  gate: string | null;
  unitSlug: string;
  spawn: typeof spawnSync;
  now: () => string;
}): Promise<VerificationResultV1> {
  const startedAt = now();
  const gateReceiptFile = path.join(root, ".agentic-workflow/gate/gate-receipt.json");
  const resultPath = path.join(root, ".agentic-workflow/verify", unitSlug, "gate-result.json");
  fs.mkdirSync(path.dirname(resultPath), { recursive: true });
  const gateArgv = gate ? ["--gate", gate] : [];
  let exitCode = 0;
  if (!fs.existsSync(gateReceiptFile) || gate !== null) {
    exitCode = await runGateReceipt(["run", "--root", root, ...gateArgv], {});
  }
  let document: Record<string, unknown> | null = null;
  try {
    document = JSON.parse(fs.readFileSync(gateReceiptFile, "utf8")) as Record<string, unknown>;
  } catch {
    document = null;
  }
  const endedAt = now();
  if (document === null || !Array.isArray(document.checks)) {
    return {
      commandId: command.id,
      status: "infrastructure-error",
      exitCode: null,
      signal: null,
      startedAt,
      endedAt,
      stdout: null,
      stderr: null,
      skipReason: null,
    };
  }
  const stepId = command.id.slice(GATE_COMMAND_ID_PREFIX.length);
  const checks = document.checks as { id: string; status?: string }[];
  const check = checks.find((row) => row.id === stepId) ?? checks[0];
  const status = check?.status === "passed" ? "passed" : check?.status === "failed" ? "failed" : "failed";
  return {
    commandId: command.id,
    status,
    exitCode: status === "passed" ? 0 : Number.isInteger(exitCode) && exitCode !== 0 ? exitCode : 1,
    signal: null,
    startedAt,
    endedAt,
    stdout: null,
    stderr: null,
    skipReason: null,
  };
}

/* ------------------------------------------------------------ the verify op */

/**
 * Re-derive freshness of the newest receipt for a stage (or the full stage,
 * then fast) against the current plan, candidate snapshot and acceptance
 * fingerprint (D1). Names the reason code on a not-fresh answer.
 */
export async function verifyStage({ root, unit, stage = null }: { root: string; unit: string; stage?: string | null }): Promise<Record<string, unknown>> {
  const unitInfo = resolveUnit(root, unit);
  const planFile = planPathOf(root, unitInfo.slug);
  if (!fs.existsSync(planFile)) return { status: "missing", detail: "no plan frozen for this unit", exit: VERIFY_EXITS.missing };
  let storedPlan: unknown;
  try {
    storedPlan = JSON.parse(fs.readFileSync(planFile, "utf8"));
  } catch {
    return { status: "invalid", detail: "the stored plan is unreadable", exit: VERIFY_EXITS.invalid };
  }
  const planValid = validateVerificationPlanV1(storedPlan);
  if (!planValid.ok) return { status: "invalid", detail: "the stored plan is not contract-valid", exit: VERIFY_EXITS.invalid };

  const stages = stage === null ? ["full", "fast"] : [stage];
  let chosenStage: string | null = null;
  let chosenFile: string | null = null;
  for (const candidate of stages) {
    const file = latestPathOf(root, unitInfo.slug, candidate);
    if (fs.existsSync(file)) {
      chosenStage = candidate;
      chosenFile = file;
      break;
    }
  }
  if (chosenFile === null) return { status: "missing", detail: "no verification receipt for this unit", exit: VERIFY_EXITS.missing };

  let receipt: unknown;
  try {
    receipt = JSON.parse(fs.readFileSync(chosenFile, "utf8"));
  } catch {
    return { status: "invalid", stage: chosenStage, detail: "the receipt is unreadable", exit: VERIFY_EXITS.invalid };
  }
  // The freshness predicate answers the plan binding FIRST: a stored plan whose
  // bytes moved is `stale-plan` (exit 1), never an invalid receipt. A receipt
  // that fails its own structural shape is `invalid` (exit 5) — distinguish the
  // two: run the predicate on the receipt against its OWN bound plan (the plan
  // the receipt names), then compare the freshness of the current plan.
  const planDigestNow = await digestVerificationPlan(planValid.plan);
  const checked = await validateVerificationReceiptAgainstPlan(receipt, planValid.plan);
  const receiptShapeOk = isReceiptShaped(receipt);
  const planMoved = receiptShapeOk && (receipt as Record<string, unknown>).planDigest !== planDigestNow;
  if (!checked.ok) {
    if (planMoved) {
      // A well-shaped receipt bound to a plan whose bytes moved: freshness's
      // first precedence point answers `stale-plan` (exit 1), never `invalid`.
      return {
        status: "not-fresh",
        stage: chosenStage,
        reasonCode: "stale-plan",
        freshness: { fresh: false, reasonCode: "stale-plan" },
        exit: VERIFY_EXITS.notFresh,
      };
    }
    return {
      status: "invalid",
      stage: chosenStage,
      detail: `the receipt is not valid against the plan: ${checked.diagnostics.slice(0, 3).map((d) => `${d.code} at ${d.path}`).join("; ")}`,
      exit: VERIFY_EXITS.invalid,
    };
  }
  const unitText = fs.readFileSync(unitInfo.unitDoc, "utf8");
  const acceptanceInputs = acceptanceInputsOf(unitText);
  const acceptanceFingerprint = await computeAcceptanceFingerprint(acceptanceInputs);
  const candidateSnapshotDigest = await candidateSnapshotDigestOf(root, acceptanceInputs);
  const freshness = await compareVerificationReceiptToCurrent(checked.receipt, planValid.plan, candidateSnapshotDigest, acceptanceFingerprint);
  if (freshness.fresh) {
    return { status: "fresh", stage: chosenStage, receipt: checked.receipt, freshness, exit: VERIFY_EXITS.fresh };
  }
  return {
    status: "not-fresh",
    stage: chosenStage,
    receipt: checked.receipt,
    reasonCode: freshness.reasonCode,
    freshness,
    exit: VERIFY_EXITS.notFresh,
  };
}

/* ------------------------------------------------------------------ CLI */

const USAGE = [
  "usage: staged-verification plan <NN-slug> [--root <dir>] [--json]",
  "       staged-verification run --stage <fast|full> --unit <NN-slug> [--root <dir>] [--gate <script>] [--json]",
  "       staged-verification verify --unit <NN-slug> [--stage <fast|full>] [--root <dir>] [--json]",
  "       (node fallback, same argv)",
].join("\n");

function usageError(message: string): never {
  process.stderr.write(`staged-verification: ${message}\n${USAGE}\n`);
  process.exit(2);
}

export interface StagedOptions {
  command: string | null;
  root: string;
  unit: string | null;
  stage: string | null;
  gate: string | null;
  json: boolean;
}

function parseArgs(argv: readonly string[], defaultRoot: string): StagedOptions {
  const options: StagedOptions = { command: null, root: defaultRoot, unit: null, stage: null, gate: null, json: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "plan" || arg === "run" || arg === "verify") {
      if (options.command) usageError(`only one command may be named, got ${options.command} and ${arg}`);
      options.command = arg;
    } else if (arg === "--root" || arg === "--unit" || arg === "--stage" || arg === "--gate") {
      const value = argv[index + 1];
      if (value === undefined) usageError(`${arg} needs a value`);
      (options as unknown as Record<string, unknown>)[arg.slice(2)] = arg === "--root" ? path.resolve(value) : value;
      index += 1;
    } else if (arg === "--json") {
      options.json = true;
    } else if (!arg.startsWith("--") && options.command === "plan" && options.unit === null) {
      options.unit = arg;
    } else {
      usageError(`unknown argument ${arg}`);
    }
  }
  if (!options.command) usageError("name a command: plan, run or verify");
  return options;
}

function reportPlan(plan: VerificationPlanV1, digest: string, unitSlug: string, json: boolean): void {
  const fast = plan.commands.filter((command) => command.stage === "fast").length;
  const full = plan.commands.filter((command) => command.stage === "full").length;
  if (json) {
    process.stdout.write(`${JSON.stringify({ contract: "staged-verification-plan@1", unit: unitSlug, digest, commands: plan.commands.length, fast, full }, null, 2)}\n`);
    return;
  }
  process.stdout.write(
    `STAGED VERIFICATION — plan frozen for ${unitSlug}\n` +
      `plan: .agentic-workflow/verify/${unitSlug}/plan.json\n` +
      `digest: ${digest}\n` +
      `commands: ${plan.commands.length} (${fast} fast, ${full} full)\n`,
  );
}

function reportRun(stage: string | null, receipt: VerificationReceiptV1, receiptFile: string, latestFile: string, digest: string, json: boolean): void {
  const counts: Record<string, number> = receipt.results.reduce((tally: Record<string, number>, row: VerificationResultV1) => ({ ...tally, [row.status]: (tally[row.status] ?? 0) + 1 }), {});
  if (json) {
    process.stdout.write(`${JSON.stringify({ contract: "staged-verification-receipt@1", stage, verdict: receipt.verdict, digest, receipt: receiptFile, latest: latestFile, results: receipt.results.map((row) => ({ commandId: row.commandId, status: row.status })) }, null, 2)}\n`);
    return;
  }
  process.stdout.write(
    `STAGED VERIFICATION — ${stage} stage\n` +
      `verdict: ${receipt.verdict}\n` +
      `receipt: .agentic-workflow/verify/…/${path.basename(receiptFile)}\n` +
      `digest: ${digest}\n` +
      `results: ${counts.passed ?? 0} passed, ${counts.failed ?? 0} failed, ${counts.skipped ?? 0} skipped, ${counts["timed-out"] ?? 0} timed-out, ${counts["infrastructure-error"] ?? 0} infrastructure-error\n`,
  );
}

function reportVerify(outcome: Record<string, unknown>, unitSlug: string): string {
  const body = outcome as unknown as { status: string; stage?: string; reasonCode?: string; receipt?: { verdict: string }; detail?: string };
  const lines = [`STAGED VERIFICATION — verify ${unitSlug}`, `status: ${body.status}`];
  if (body.stage) lines.push(`stage: ${body.stage}`);
  if (body.reasonCode) lines.push(`reason: ${body.reasonCode}`);
  if (body.receipt) lines.push(`verdict: ${body.receipt.verdict}`);
  if (body.detail) lines.push(`detail: ${body.detail}`);
  return `${lines.join("\n")}\n`;
}


export async function main(argv: string[] = process.argv.slice(2), context: { root?: string } = {}): Promise<number> {
  if (argv.includes("--help") || argv.includes("-h")) {
    process.stdout.write(`${USAGE}\n`);
    return 0;
  }
  const options = parseArgs(argv, path.resolve(context.root ?? process.cwd()));
  try {
    if (options.command === "plan") {
      if (!options.unit) usageError("plan needs a unit token (<NN-slug>)");
      const unitInfo = resolveUnit(options.root, options.unit);
      const unitText = fs.readFileSync(unitInfo.unitDoc, "utf8");
      const guideText = fs.existsSync(path.join(options.root, "AGENTS.md")) ? fs.readFileSync(path.join(options.root, "AGENTS.md"), "utf8") : "";
      const plan = await buildPlan({ root: options.root, unitText, guideText, gate: options.gate });
      const digest = await digestVerificationPlan(plan);
      const target = planPathOf(options.root, unitInfo.slug);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, `${JSON.stringify(plan, null, 2)}\n`);
      reportPlan(plan, digest, unitInfo.slug, options.json);
      return 0;
    }
    if (options.command === "run") {
      if (!options.unit) usageError("run needs --unit <NN-slug>");
      if (!options.stage) usageError("run needs --stage <fast|full>");
      const outcome = await runStage({ root: options.root, unit: options.unit, stage: options.stage, gate: options.gate });
      reportRun(options.stage, outcome.receipt, outcome.receiptFile, outcome.latestFile, outcome.digest, options.json);
      return outcome.receipt.verdict === "pass" ? 0 : 1;
    }
    if (options.command === "verify") {
      if (!options.unit) usageError("verify needs --unit <NN-slug>");
      if (options.stage !== null && options.stage !== "fast" && options.stage !== "full") usageError("--stage must be fast or full");
      const outcome = await verifyStage({ root: options.root, unit: options.unit, stage: options.stage });
      if (options.json) {
        const view = outcome as Record<string, unknown>;
        process.stdout.write(`${JSON.stringify({
          status: view.status,
          stage: view.stage ?? null,
          reason: view.reasonCode ?? null,
          verdict: (view.receipt as { verdict?: unknown } | undefined)?.verdict ?? null,
          detail: view.detail ?? null,
        }, null, 2)}\n`);
      } else {
        process.stdout.write(reportVerify(outcome, options.unit));
      }
      return Number(outcome.exit);
    }
    return 2;
  } catch (error) {
    if (error instanceof StagedVerificationRefusal) {
      process.stderr.write(`STAGED VERIFICATION REFUSAL — ${error.message}\n`);
      return 2;
    }
    throw error;
  }
}

export default main;
