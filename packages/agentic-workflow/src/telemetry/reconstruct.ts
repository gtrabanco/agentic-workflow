#!/usr/bin/env node
/**
 * reconstruct.ts — rebuild telemetry records from Pi's own session transcripts
 * (issue #624, unit `docs/fix/624-reconstruct-telemetry-from-pi-transcripts`).
 *
 * The wiring flushes a session's sample on `session_shutdown`, and a session kept
 * alive between prompts — pi-web's normal shape — never reaches it. Pi's own
 * transcript store preserves the same usage numbers, so this module reads them
 * back and lets an operator merge the missing sessions into the two telemetry
 * stores by hand.
 *
 * Four rules, each a case in `test/telemetry-reconstruct.test.ts`:
 *
 *  - **The transcript is the only source.** A record is derived from the files
 *    Pi wrote; the module reads no git history, and its one attribution rule is
 *    the transcript's own evidence (D1, #947): the worktree path a session's own
 *    commands name, or a write to a unit doc, resolved against the target tree's
 *    real unit census — absence or ambiguity refuses to `unit: null`. No
 *    evidence, no unit: the module never guesses one.
 *  - **A field the transcript cannot answer is `null`, never a zero.** `unit`
 *    (when the evidence refuses it), `phase`, `version`, `changed_paths` and
 *    `tool_ms` when no tool-timing entry was recorded stay null in the record;
 *    `provider` is answerable (an assistant message names it) and the model's
 *    majority rule decides it. The usage corpus answers per cell (census
 *    INV-009, #948): `tools` from the executed `toolCall`/`toolResult` names,
 *    `mcps` from the executed `mcp__<server>__<tool>` name's server segment,
 *    `subcommands` from the runner door's `subcommand` argument, `skills` from
 *    the first user message's `<skill name>` tag — each a partial set (what the
 *    transcript persisted) and `null` when it observed none.
 *    The ledger's integer cells cannot hold a null, so its row is a documented
 *    projection (D2) and is visibly unattributed.
 *
 *    #1030 S6 re-verified that absence against the live store (1242 transcripts,
 *    2026-12-22): a `pi-workflows:tool-timing` custom entry DOES carry
 *    `toolCallId`/`toolName`/`startedAt`/`completedAt`/`durationMs`/`isError`
 *    (9926 entries, none malformed), so the tool budget and the per-tool
 *    breakdown answer; the session window answers from the transcript's own
 *    first and last timestamps; and an executed `mcp__` result DOES persist its
 *    `toolName` (4 hits). Only what the transcript really carries is claimed
 *    here — a claimed absence is re-checked, never inherited from prose.
 *  - **The merge is idempotent across both source prefixes.** A session already
 *    recorded live (`pi:session=<id>`) or by a previous run
 *    (`pi:reconstruct=<id>`) is not written again to the destination that holds
 *    it, so a forced reconciliation never double-counts. A reconstructed row that
 *    is already in the JSONL store has its *null corpus cells* filled in place
 *    (D2, #948) — a live row, and any cell a prior run already filled, is never
 *    touched.
 *  - **Manual only.** Nothing here runs from a session lifecycle event (S3a):
 *    the command is the only entry, and a run reads the store the operator asked
 *    it to read.
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { TELEMETRY_PHASE_SOURCE_DISCRIMINATOR } from "@gtrabanco/agentic-workflow-schema";

import { commitMachineLedgers } from "../machine-ledger/index.ts";
import { LEDGER_PATH, TIER_COST_V3_CONTRACT_ID, appendJsonlSample, appendLedgerSample, orderedSample, parseLedger, prepareLedgerAppend, sessionKeyOf, staleAgainstHeldRow } from "./ledger.ts";
import { armTelemetryMerge } from "./merge-install.ts";

/** The contract id of the answer this command prints. */
export const RECONSTRUCT_CONTRACT_ID = "telemetry-reconstruct@1";

/** The per-session JSONL store the live sink writes, relative to a project root. */
export const DEFAULT_JSONL = ".pi/.telemetry/sessions.jsonl";

/** The provenance prefix a reconstructed record carries (owned by the ledger writer). */
export const RECONSTRUCT_SOURCE_PREFIX = "pi:reconstruct=";

/** The provenance prefix the live sink writes (owned by the ledger writer). */
export const LIVE_SOURCE_PREFIX = "pi:session=";

/** The session identity a provenance string names, whichever sink wrote it
 *  (owned by the ledger writer; re-exported for the merge guards here). */
export { sessionKeyOf };

/** One record a transcript answered, in the published field order. */
export type ReconstructedRecord = Record<string, string | number | null>;

/** One trailhead a transcript was read from, with its resolved project key. */
export interface TranscriptEntry {
  path: string;
  sessionId: string;
  cwd: string;
  timestamp: string | null;
}

/** One transcript's attribution evidence: worktree names and unit-doc write paths. */
export interface AttributionEvidence {
  worktree?: string[];
  unitDocWrites?: string[];
}

/** The attribution verdict: the unit (or null) and the evidence that answered. */
export interface AttributionVerdict {
  unit: string | null;
  source: "none" | "ambiguous" | "unresolved" | "worktree" | "unit-doc-write";
}

/**
 * The C2 lifecycle tail a JSONL row carries beside its published fields (#1030
 * S4/S5). It rides the JSONL line only — the ledger's `tier-cost@2`/`@3` columns
 * never see it — and the key names are the same the live sink writes, so a
 * reader of one store reads the other too.
 */
export interface ReconstructedTail {
  [key: string]: string | number | null | Record<string, number> | undefined;
  /** `cancel-signal=<n>,hard-failure=<n>,provider-retryable=<n>` — the closed abort ledger. */
  aborts: string;
  /** Milliseconds spent in post-failure waits, never charged to model or tool time. */
  stall_ms: number;
  /** The abort class that caused the biggest wait, or `null` when none was measured. */
  stall_cause: string | null;
  /** Bounded text of the last failed turn's error, or `null` when none failed. */
  error: string | null;
  /** One per-tool record: `<toolName>` → milliseconds, the tool budget's own breakdown. */
  tools_by_name?: Record<string, number>;
}

/** The closed abort classes a failed turn is classified into (#1030 S5). */
export const ABORT_CLASSES = Object.freeze(["cancel-signal", "provider-retryable", "hard-failure"] as const);

/** One abort class, from the closed published set. */
export type AbortClass = (typeof ABORT_CLASSES)[number];

/** The longest error text the tail carries; the keywords lead the message. */
export const ERROR_TEXT_LIMIT = 200;

/** The abort class of one failed turn, from `stopReason` + the error text's keywords
 *  alone (#1030 S5): `aborted` is a cancel signal and is never subdivided; a
 *  provider 429/5xx or a retryable transport word is the provider's to retry;
 *  anything else is a hard failure. A clean turn answers `null`. */
export function classifyAbort(stopReason: unknown, errorMessage: unknown): AbortClass | null {
  const reason = String(stopReason ?? "").trim().toLowerCase();
  const text = String(errorMessage ?? "").toLowerCase();
  if (reason === "stop" || reason === "tooluse" || reason === "length" || reason === "pending" || reason === "") return null;
  if (reason === "aborted" || /abort|cancel|interrupt/.test(text)) return "cancel-signal";
  if (/\b(429|500|502|503|504)\b|rate limit|timeout|timed out|econnreset|etimedout|network_error|overloaded|temporar/.test(text)) {
    return "provider-retryable";
  }
  return "hard-failure";
}

/** The C2 tail of one transcript, beside its record. */
export interface ReconstructResult {
  record?: ReconstructedRecord;
  ordered?: ReconstructedRecord;
  tail?: ReconstructedTail;
  evidence?: AttributionEvidence;
  skip?: string;
}

/** One skipped transcript: where it was and why it was skipped. */
export interface SkippedTranscript {
  path: string;
  reason: string;
}

/** Every transcript a project owns, split into records and named skips. */
export interface ReconstructProjectResult {
  transcripts: TranscriptEntry[];
  records: ReconstructedRecord[];
  /** The C2 tail each record travels with, keyed by session key. */
  tails?: Map<string, ReconstructedTail>;
  skipped: SkippedTranscript[];
  attribution: AttributionVerdict[];
}

/** The `stats` answer's totals: every summed field, plus the session count. */
export interface ReconstructTotals {
  sessions: number;
  [field: string]: number;
}

/** One group's sums, plus the group's key. */
export interface ReconstructGroup {
  key: string;
  sessions: number;
  [field: string]: string | number;
}

/** The `stats` answer: the totals every run carries, the asked breakdowns, skips. */
export interface ReconstructStats {
  contract: string;
  project: unknown;
  sessions: number;
  skipped: number;
  skipped_transcripts: unknown[];
  totals: ReconstructTotals;
  by_model?: ReconstructGroup[];
  by_date?: ReconstructGroup[];
}

/** The corpus fill result: how many sessions were filled and which ones. */
export interface CorpusFillResult {
  filled: number;
  sessions: string[];
}

/** The merge result: how many records landed and how many the store held. */
export interface MergeResult {
  added: number;
  skipped: number;
}

/** One source spelling disagreement: which session, which spelling, the incoming one. */
export interface SourceDisagreement {
  session: string;
  existing: string;
  incoming: string;
}

/** The write receipt's destination summary: where the rows landed and how many. */
export interface DestinationReceipt {
  path: string;
  status: string;
  added: number;
  skipped: number;
  /** The session keys whose row the ledger's freshness guard refused as stale (#1129). */
  stale?: string[];
  filled?: number;
  commit?: { status: string; sha: string | null; paths: string[] };
}

/** The attribution receipt: what answered, how many rows it left null. */
export interface AttributionSummary {
  attributed: number;
  unattributed: number;
  by_source: Record<string, number>;
}

/** The `telemetry-reconstruct@1` write receipt. */
export interface ReconstructWriteReceipt {
  contract: string;
  project: string;
  reconstructed: number;
  skipped: number;
  skipped_transcripts: SkippedTranscript[];
  attribution: AttributionSummary;
  jsonl: DestinationReceipt;
  ledger: DestinationReceipt;
  source_disagreements: SourceDisagreement[];
  merge_driver: unknown;
}

/** The closed flag grammar one operation accepts. */
interface OperationGrammar {
  booleans: readonly string[];
  values: readonly string[];
}

/** A refusal: the command answers `RECONSTRUCT REFUSAL — <message>` and exits 2. */
export class ReconstructRefusal extends Error {}

const USAGE = `usage: agentic-workflow telemetry reconstruct <stats|samples|write> [flags]
       agentic-workflow telemetry merge-install [--repo <dir>]

  stats    [--by-model] [--by-date] [--project <path>]
  samples  [--jsonl <path>] [--project <path>]
  write    [--jsonl <path>] [--ledger <path>]

--project   the project whose Pi transcripts are read (default: cwd)
--jsonl     samples: the dump file; write: the store to merge into
            (default: <project>/${DEFAULT_JSONL})
--ledger    the ledger to merge into (default: <project>/${LEDGER_PATH};
            an absent default is reported as absent, never created)
--by-model  stats: add the per-model breakdown
--by-date   add the per-date breakdown
`;

/** Pi's agent directory: `$PI_CODING_AGENT_DIR`, else `~/.pi/agent`. */
export function piAgentDir(env: NodeJS.ProcessEnv = process.env, home: string = os.homedir()): string {
  const configured = String(env.PI_CODING_AGENT_DIR ?? "").trim();
  return configured !== "" ? configured : path.join(home, ".pi", "agent");
}

/** The pi-web data directory: `$PI_WEB_DATA_DIR`, else `~/.pi-web` — the
 *  archive side of the pi-web daemon, whose `archived-sessions/` store holds
 *  the sessions pi-web drives (issue 1179). */
export function piWebDataDir(env: NodeJS.ProcessEnv = process.env, home: string = os.homedir()): string {
  const configured = String(env.PI_WEB_DATA_DIR ?? "").trim();
  return configured !== "" ? configured : path.join(home, ".pi-web");
}

/** A store pi-web archived: its `archived-sessions` directory, or `null` when
 *  this machine never ran pi-web there. A missing store is "no transcripts",
 *  the same absence rule the agent store follows. */
function piWebSessionDirs(env: NodeJS.ProcessEnv, home: string): string[] {
  const dir = path.join(piWebDataDir(env, home), "archived-sessions");
  try {
    fs.statSync(dir);
    return [dir];
  } catch {
    return [];
  }
}

/** Subagent artifacts are files Pi writes beside a session, never a session. */
const SUBAGENT_DIR = /^subagent-artifacts/;
const SUBAGENT_FILE = /_(subagent|worker|reviewer|scout|delegate)_/;

/** The `session_info` name prefix the old layout marks a subagent's transcript with. */
const SUBAGENT_NAME_PREFIX = "subagent-";

/** The header of one transcript: who it was and whether it is a subagent's own. */
interface SessionHeader {
  id: string | null;
  cwd: string;
  timestamp?: unknown;
  subagent: boolean;
}

/**
 * The header of a Pi transcript, plus whether the transcript itself is a
 * subagent's own session, or null when the file is not one.
 *
 * The two store layouts mark a subagent differently: the new layout names the
 * artifact file (`*_reviewer_0_transcript.jsonl`), the old layout nests the
 * transcript under the parent session and marks it with a `session_info` name
 * prefixed `subagent-` before the first message. The marker is read from the
 * transcript's opening lines, so a marked subagent is excluded wherever it is
 * stored — a worker's own file is not a session the operator drove. An
 * unmarked transcript counts, exactly as an unmarked file name does.
 */
function sessionHeader(transcriptPath: string): SessionHeader | null {
  let text: string;
  try {
    text = fs.readFileSync(transcriptPath, "utf8");
  } catch {
    return null;
  }
  let entry: Record<string, unknown>;
  try {
    entry = JSON.parse(text.split("\n", 1)[0]) as Record<string, unknown>;
  } catch {
    return null;
  }
  if (entry?.type !== "session" || typeof entry.cwd !== "string" || entry.cwd === "") return null;
  let subagent = false;
  for (const line of text.split("\n").slice(1)) {
    if (line.trim() === "") continue;
    let opener: Record<string, unknown>;
    try {
      opener = JSON.parse(line) as Record<string, unknown>;
    } catch {
      break; // The opening prefix ends at the first unreadable line.
    }
    if (opener?.type === "session_info") {
      subagent = typeof opener.name === "string" && opener.name.startsWith(SUBAGENT_NAME_PREFIX);
      break;
    }
    if (opener?.type === "message") break; // No session_info before the first message.
  }
  return {
    id: typeof entry.id === "string" && entry.id !== "" ? entry.id : null,
    cwd: entry.cwd,
    timestamp: entry.timestamp,
    subagent,
  };
}

/**
 * The transcripts Pi keeps for `project` (or for every project when it is null),
 * sorted by path so two runs answer the same order.
 *
 * A missing store is "no transcripts", not a failure: a machine that never ran
 * Pi has nothing to reconstruct. Subagents are excluded in both store layouts —
 * a worker's own file is not a session the operator drove: the new layout
 * stores them as artifact files beside the session (`*_reviewer_…_transcript.jsonl`,
 * a `subagent-artifacts/` directory), and the old layout stores them as nested
 * `<run>/session.jsonl` transcripts marked by their own `session_info` name
 * (verified against a real store: every nested transcript is a subagent's —
 * the operator transcript was never persisted in that layout).
 *
 * Pi has two transcript layouts:
 *   - New (post-2026-11): the session's `.jsonl` file directly in the project's
 *     session directory.
 *   - Old (pre-2026-11): one directory per session, holding nested
 *     `<sub-session>/<run>/session.jsonl` transcripts.
 * This reader handles both so a reconstruction is not blind to either.
 */
export function listTranscripts(
  { agentDir = piAgentDir(), project = null, piWebDataDir: webDir }: { agentDir?: string; project?: string | null; piWebDataDir?: string } = {},
): TranscriptEntry[] {
  const sessions = path.join(agentDir, "sessions");
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(sessions, { withFileTypes: true });
  } catch {
    return collectPiWebTranscripts(webDir, project);
  }
  const found: TranscriptEntry[] = [];
  // The loose new layout: the session's own `.jsonl` sits directly beside the
  // session directories (this machine's CLI store carries 492 such files);
  // every rule below — subagent marks, project filter, id — applies as in a
  // per-session directory.
  for (const file of entries) {
    if (!file.isFile() || !file.name.endsWith(".jsonl") || SUBAGENT_FILE.test(file.name)) continue;
    const transcriptPath = path.join(sessions, file.name);
    const header = sessionHeader(transcriptPath);
    if (header === null || header.subagent) continue;
    if (project !== null && path.resolve(header.cwd) !== project) continue;
    found.push({
      path: transcriptPath,
      sessionId: header.id ?? path.basename(file.name, ".jsonl"),
      cwd: path.resolve(header.cwd),
      timestamp: typeof header.timestamp === "string" ? header.timestamp : null,
    });
  }
  for (const entry of entries) {
    if (!entry.isDirectory() || SUBAGENT_DIR.test(entry.name)) continue;
    const dir = path.join(sessions, entry.name);
    let files: string[];
    try {
      files = fs.readdirSync(dir);
    } catch {
      continue;
    }

    // New format: `.jsonl` file directly in the session directory.
    for (const file of files) {
      if (!file.endsWith(".jsonl") || SUBAGENT_FILE.test(file)) continue;
      const transcriptPath = path.join(dir, file);
      const header = sessionHeader(transcriptPath);
      if (header === null || header.subagent) continue;
      if (project !== null && path.resolve(header.cwd) !== project) continue;
      found.push({
        path: transcriptPath,
        sessionId: header.id ?? path.basename(file, ".jsonl"),
        cwd: path.resolve(header.cwd),
        timestamp: typeof header.timestamp === "string" ? header.timestamp : null,
      });
    }

    // Old format: the transcript lives inside a `run-*/session.jsonl` that is
    // one level deeper than the sub-session directory.
    //   sub-session/  (UUID)
    //     run-0/      (run directory)
    //       session.jsonl
    for (const file of files) {
      if (SUBAGENT_DIR.test(file)) continue; // already handled by top-level gate
      const subDir = path.join(dir, file);
      let subEntries: fs.Dirent[];
      try {
        subEntries = fs.readdirSync(subDir, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const sub of subEntries) {
        if (!sub.isDirectory()) continue;
        const runDir = path.join(subDir, sub.name);
        let runEntries: fs.Dirent[];
        try {
          runEntries = fs.readdirSync(runDir, { withFileTypes: true });
        } catch {
          continue;
        }
        for (const runFile of runEntries) {
          if (!runFile.isDirectory()) continue; // e.g. run-0/
          const innerDir = path.join(runDir, runFile.name);
          let innerEntries: fs.Dirent[];
          try {
            innerEntries = fs.readdirSync(innerDir, { withFileTypes: true });
          } catch {
            continue;
          }
          for (const innerFile of innerEntries) {
            if (innerFile.name === "session.jsonl") {
              const transcriptPath = path.join(innerDir, innerFile.name);
              const header = sessionHeader(transcriptPath);
              if (header === null || header.subagent) continue;
              if (project !== null && path.resolve(header.cwd) !== project) continue;
              found.push({
                path: transcriptPath,
                sessionId: header.id ?? path.basename(subDir),
                cwd: path.resolve(header.cwd),
                timestamp: typeof header.timestamp === "string" ? header.timestamp : null,
              });
            }
          }
        }
      }
    }
  }
  return dedupeById(
    [...found, ...collectPiWebTranscripts(webDir, project)].sort((left, right) => left.path.localeCompare(right.path)),
  );
}

/** The pi-web archived-session transcripts (issue 1179): the daemon's
 *  `archived-sessions/` store keeps one flat `.jsonl` per session in the same
 *  transcript format the agent store's new layout carries. A store that does
 *  not exist is "no transcripts"; a transcript here follows the same
 *  subagent-marks and project-filter rules as the agent store's own. */
function collectPiWebTranscripts(webDir: string | undefined, project: string | null): TranscriptEntry[] {
  if (webDir === undefined) return [];
  const archived = path.join(webDir, "archived-sessions");
  let files: string[];
  try {
    files = fs.readdirSync(archived);
  } catch {
    return [];
  }
  const found: TranscriptEntry[] = [];
  for (const file of files) {
    if (!file.endsWith(".jsonl") || SUBAGENT_FILE.test(file)) continue;
    const transcriptPath = path.join(archived, file);
    const header = sessionHeader(transcriptPath);
    if (header === null || header.subagent) continue;
    if (project !== null && path.resolve(header.cwd) !== project) continue;
    found.push({
      path: transcriptPath,
      sessionId: header.id ?? path.basename(file, ".jsonl"),
      cwd: path.resolve(header.cwd),
      timestamp: typeof header.timestamp === "string" ? header.timestamp : null,
    });
  }
  return found;
}

/** One session answers once even when both stores hold it (a CLI session
 *  pi-web archived): the path-sorted order decides, so the earliest-path copy
 *  wins and the drop is deterministic across runs. */
function dedupeById(entries: TranscriptEntry[]): TranscriptEntry[] {
  const byId = new Map<string, TranscriptEntry>();
  for (const entry of entries) {
    const previous = byId.get(entry.sessionId);
    if (previous === undefined || entry.path.localeCompare(previous.path) < 0) byId.set(entry.sessionId, entry);
  }
  return [...byId.values()].sort((left, right) => left.path.localeCompare(right.path));
}

/** One corpus cell's honesty verdict: what answered it and how. */
export interface CorpusHonestyCell {
  status: string;
  source?: string;
  reason?: string;
}

/** The per-cell honesty verdicts of the transcript as a usage-corpus source. */
export interface CorpusHonesty {
  tools: CorpusHonestyCell;
  subcommands: CorpusHonestyCell;
  skills: CorpusHonestyCell;
  mcps: CorpusHonestyCell;
}

/**
 * The per-cell honesty verdicts of the transcript as a usage-corpus source
 * (issue #948; census INV-009, 373 transcripts, 2026-12-14).
 *
 * Each cell is the transcript's own evidence, never an inference: `tools` is the
 * executed name the runtime recorded (`toolCall`/`toolResult`), `subcommands` is
 * the runner door's `subcommand` argument (`agentic_workflow_run`), `skills` is
 * the first user message's `<skill name>` tag. `mcps` answers the same way #1030
 * S6 re-verified it: an executed `mcp__<server>__<tool>` name appears in a
 * `toolResult`'s `toolName` (4 hits in the live store, 2026-12-22), so the server
 * segment is an observation — a catalog mention alone still answers nothing.
 * The derived cells are partial sets (only what the transcript persisted), and a
 * cell the transcript observed nothing for stays `null`.
 */
export function corpusHonesty(): CorpusHonesty {
  return Object.freeze({
    tools: Object.freeze({ status: "honest", source: "executed toolCall/toolResult names" }),
    subcommands: Object.freeze({ status: "partial", source: "agentic_workflow_run subcommand arguments" }),
    skills: Object.freeze({ status: "partial", source: "first user message's skill tag" }),
    mcps: Object.freeze({ status: "honest", source: "executed mcp__ toolResult/toolCall names" }),
  });
}

/** The skills a transcript's first user message tags (`<skill name="x">`). */
const SKILL_TAG = /<skill\s+name=\s*["']([^"']+)["']/g;

/** The runner door's tool name: the one call whose arguments carry a subcommand. */
const RUNNER_DOOR = "agentic_workflow_run";

/** One text block's message content, or an empty string. */
function textOf(content: unknown): string {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content
    .filter((part): part is { type: "text"; text: string } => (part as { type?: unknown })?.type === "text" && typeof (part as { text?: unknown }).text === "string")
    .map((part) => part.text)
    .join("\n");
}

/** One provider field as a non-negative integer; an absent field is a zero. */
function countOf(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0;
}

/** The provider's own token count: the total when given, else its parts. */
function tokensOf(usage: Record<string, unknown> | undefined): number {
  if (typeof usage?.totalTokens === "number") return countOf(usage.totalTokens);
  return ["input", "output", "cacheRead", "cacheWrite", "reasoning"].reduce((sum, field) => sum + countOf(usage?.[field]), 0);
}

/** The UTC day of a transcript timestamp, or null when it names no real instant. */
function dayOf(value: unknown): string | null {
  const date = typeof value === "string" || typeof value === "number" ? new Date(value) : null;
  if (date === null || Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

/** The model that served the most assistant turns, first seen on a tie. */
function majorityModel(modelTurns: Map<string, number>): string | null {
  let best: string | null = null;
  let bestTurns = 0;
  for (const [model, served] of modelTurns) {
    if (served > bestTurns) {
      best = model;
      bestTurns = served;
    }
  }
  return best;
}

/**
 * The attribution rule (issue #947, D1 — the owner's A+ rule).
 *
 * A reconstructed sample's `unit` is decided from the transcript's own worktree
 * evidence, or from a unit-doc WRITE, resolved against the target tree's real
 * unit census:
 *
 *  - a `.worktrees/<name>` path a session's own bash command names is the
 *    strong evidence — the name is the unit's slug (`feat-424-foo` → the unit
 *    census row `424-foo`);
 *  - a `docs/(features|fix)/<NN-slug>` path counts only when the transcript
 *    shows the session WROTE there (a write/edit tool call on a path under that
 *    directory), never from a read/grep mention;
 *  - the union of the named unit slugs must be exactly one and must exist in the
 *    target tree's census; anything else — no evidence, several units, a name
 *    the census does not hold — refuses to `unit: null`.
 */
const WORKTREE_TOKEN = /\.worktrees\/([A-Za-z0-9._-]+)/g;
const UNIT_DOC_PATH = /(?:^|[\\/])docs[\\/](?:features|fix)[\\/](\d+-[a-z0-9-]+)/g;
const UNIT_SLUG = /^(?:feat|fix)-(\d+-[a-z0-9-]+)$/;

/** The unit slug a worktree directory name names (`feat-424-foo` → `424-foo`). */
function unitSlugOfWorktree(name: string): string | null {
  const match = UNIT_SLUG.exec(name);
  return match !== null ? match[1] : null;
}

/**
 * The target tree's real unit census: the `docs/features/<NN-slug>` and
 * `docs/fix/<NN-slug>` directories a checkout holds. A missing docs tree
 * answers an empty census, never a guess.
 */
export function unitCensus(project: string | null | undefined): Set<string> {
  const census = new Set<string>();
  for (const kind of ["features", "fix"]) {
    const dir = path.join(project ?? "", "docs", kind);
    let names: fs.Dirent[];
    try {
      names = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of names) {
      if (entry.isDirectory() && /^\d+-[a-z0-9-]+$/.test(entry.name)) census.add(entry.name);
    }
  }
  return census;
}

/** The distinct unit slugs a transcript's own tool calls name, split by source. */
function namedUnits(worktreeNamed: Iterable<string>, docWrites: Iterable<string>): { worktree: Set<string>; written: Set<string> } {
  const worktree = new Set<string>();
  for (const name of worktreeNamed) {
    const slug = unitSlugOfWorktree(name);
    if (slug !== null) worktree.add(slug);
  }
  return { worktree, written: new Set(docWrites) };
}

/**
 * The attribution verdict for one transcript's evidence against a census.
 *
 * Returns `{ unit, source }` where `source` names the evidence that answered
 * (`worktree`, `unit-doc-write`, or the refusal: `none`, `ambiguous`,
 * `unresolved`) — the receipt prints it, so the answer is observable per row.
 */
export function attributionOf(
  { worktree = [], unitDocWrites = [] }: AttributionEvidence = {},
  census: Set<string> = new Set(),
): AttributionVerdict {
  const named = namedUnits(worktree, unitDocWrites);
  const all = new Set([...named.worktree, ...named.written]);
  if (all.size === 0) return { unit: null, source: "none" };
  if (all.size > 1) return { unit: null, source: "ambiguous" };
  const [only] = all;
  if (!census.has(only)) return { unit: null, source: "unresolved" };
  return { unit: only, source: named.worktree.has(only) ? "worktree" : "unit-doc-write" };
}

/** One transcript's accumulated token counters, in the record's published names. */
interface TokenFields {
  input: number;
  output: number;
  cacheRead: number;
  cacheWrite: number;
  reasoning: number;
  [field: string]: number;
}

/** The record a transcript answered, in the published field order. */
interface ReconstructRecordBuild {
  unit: string | null;
  phase: string | null;
  version: string | null;
  model: string | null;
  changed_paths: number | null;
  tokens: number;
  turns: number;
  input_tokens: number;
  output_tokens: number;
  cache_read_tokens: number;
  cache_write_tokens: number;
  reasoning_tokens: number;
  model_ms: number;
  tool_ms: number | null;
  observed: string;
  source: string;
  provider: string | null;
  pr: number | null;
  issue: number | null;
  title: string | null;
  started_at: string | null;
  ended_at: string | null;
  duration_ms: number | null;
  subcommands: string | null;
  skills: string | null;
  tools: string | null;
  mcps: string | null;
}

/**
 * One transcript as a record, or the reason it was skipped.
 *
 * Only assistant messages are counted, and `model_ms` sums their `durationMs`:
 * a tool-result message carries its own duration, and charging it to the model
 * would report tool time as generation time (PE-003). The record is built in the
 * published field order, so a JSONL line and a reader agree by construction.
 *
 * #1030: the tool budget (`tool_ms`), the per-tool breakdown, the session window
 * and the lifecycle tail answer from what the transcript really carries — the
 * `pi-workflows:tool-timing` custom entries, the entry timestamps and an
 * assistant message's `stopReason`/`errorMessage`. A transcript with none of
 * them answers `null` for the tool budget and zeroes for the lifecycle counts,
 * never an invented number.
 */
export function reconstructRecord(transcriptPath: string): ReconstructResult {
  let text: string;
  try {
    text = fs.readFileSync(transcriptPath, "utf8");
  } catch (error) {
    return { skip: `unreadable: ${error instanceof Error ? error.message : String(error)}` };
  }

  const tokenFields: TokenFields = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, reasoning: 0 };
  let tokens = 0;
  let turns = 0;
  let modelMs = 0;
  let sessionId: string | null = null;
  let firstTimestamp: unknown = null;
  let lastTimestamp: unknown = null;
  let lastChangeProvider: string | null = null;
  let lastModelChange: string | null = null;
  let malformed: string | null = null;
  const modelTurns = new Map<string, number>();
  const providerTurns = new Map<string, number>();
  const worktreeNamed = new Set<string>();
  const unitDocWrites = new Set<string>();
  const toolNames = new Set<string>();
  const subcommands = new Set<string>();
  const skills = new Set<string>();
  const mcpServers = new Set<string>();
  let sawUserMessage = false;
  // #1030 S3/S5: the tool budget, the per-tool breakdown and the lifecycle tail.
  let toolMs = 0;
  let sawToolTiming = false;
  const toolsByName = new Map<string, number>();
  const aborts: Record<AbortClass, number> = { "cancel-signal": 0, "provider-retryable": 0, "hard-failure": 0 };
  let stallMs = 0;
  let stallCause: AbortClass | null = null;
  let stallCauseMs = 0;
  let lastError: string | null = null;
  /** The class of the last failed turn: the wait after it is charged to it. */
  let pendingStallCause: AbortClass | null = null;
  /** The timestamp of the last failed turn's own entry, to measure the gap after it. */
  let lastFailureAt: number | null = null;

  for (const line of String(text).split("\n")) {
    if (line.trim() === "") continue;
    let entry: Record<string, unknown>;
    try {
      entry = JSON.parse(line) as Record<string, unknown>;
    } catch {
      // One unreadable line means the transcript's totals are not provable: the
      // whole transcript is skipped, never a record assembled from the rest.
      malformed ??= line.trim().slice(0, 80);
      continue;
    }
    const entryAt = millisOf(entry.timestamp);
    if (firstTimestamp === null && entry.timestamp !== undefined) firstTimestamp = entry.timestamp;
    if (entryAt !== null) {
      lastTimestamp = entry.timestamp;
      // #1030 S5: the wait that follows a failed turn is a separated budget — the
      // distance from that turn's entry to the next thing that happened, charged
      // to the class that caused it and never folded into model or tool time.
      if (pendingStallCause !== null && lastFailureAt !== null && entryAt > lastFailureAt) {
        const wait = entryAt - lastFailureAt;
        stallMs += wait;
        if (wait > stallCauseMs) {
          stallCause = pendingStallCause;
          stallCauseMs = wait;
        }
        pendingStallCause = null;
      }
    }
    if (entry.type === "custom") {
      // #1030 S3: pi-workflows writes one tool-timing entry per finished tool:
      // the tool budget's own answer, and the breakdown it is made of.
      if (entry.customType === "pi-workflows:tool-timing") {
        const data = (entry.data ?? {}) as Record<string, unknown>;
        const duration = typeof data.durationMs === "number" && Number.isFinite(data.durationMs) ? Math.max(0, Math.trunc(data.durationMs)) : null;
        if (duration !== null) {
          sawToolTiming = true;
          toolMs += duration;
          const name = typeof data.toolName === "string" && data.toolName !== "" ? data.toolName : null;
          if (name !== null) {
            toolsByName.set(name, (toolsByName.get(name) ?? 0) + duration);
            recordMcpServer(name, mcpServers);
          }
        }
      }
      continue;
    }
    if (entry.type === "session") {
      if (sessionId === null && typeof entry.id === "string" && entry.id !== "") sessionId = entry.id;
      continue;
    }
    if (entry.type === "model_change") {
      if (typeof entry.modelId === "string" && entry.modelId !== "") lastModelChange = entry.modelId;
      if (typeof entry.provider === "string" && entry.provider !== "") lastChangeProvider = entry.provider;
      continue;
    }
    if (entry.type !== "message") continue;
    const message = (entry.message ?? {}) as Record<string, unknown>;
    if (message.role === "user") {
      // Census INV-009: a skill dispatch is persisted only as the first user
      // message's `<skill name="x">` tag; later user turns carry none.
      if (!sawUserMessage) {
        sawUserMessage = true;
        for (const match of textOf(message.content).matchAll(SKILL_TAG)) skills.add(match[1]);
      }
      continue;
    }
    if (message.role === "toolResult") {
      // The executed name the runtime recorded: the same evidence as the call,
      // read where a call's name was dropped. #1030 S6: an executed `mcp__` name
      // persists `toolName` here, so the server segment answers `mcps`.
      if (typeof message.toolName === "string" && message.toolName !== "") {
        toolNames.add(message.toolName);
        recordMcpServer(message.toolName, mcpServers);
      }
      continue;
    }
    if (message.role !== "assistant") continue;
    turns += 1;
    for (const call of (Array.isArray(message.content) ? message.content : []) as Record<string, unknown>[]) {
      if (call?.type !== "toolCall") continue;
      if (typeof call.name === "string" && call.name !== "") {
        toolNames.add(call.name);
        recordMcpServer(call.name, mcpServers);
      }
      if (call.name === RUNNER_DOOR) {
        const args = typeof call.arguments === "string" ? safeJson(call.arguments) : ((call.arguments as Record<string, unknown> | undefined) ?? {});
        if (typeof args.subcommand === "string" && args.subcommand !== "") subcommands.add(args.subcommand);
      }
      collectAttributionEvidence(call, worktreeNamed, unitDocWrites);
    }
    if (typeof message.durationMs === "number") modelMs += Math.max(0, message.durationMs);
    if (typeof message.model === "string" && message.model !== "") {
      modelTurns.set(message.model, (modelTurns.get(message.model) ?? 0) + 1);
    }
    if (typeof message.provider === "string" && message.provider !== "") {
      providerTurns.set(message.provider, (providerTurns.get(message.provider) ?? 0) + 1);
    }
    // #1030 S5: a failed turn is classified into the closed abort set, and the
    // wait that follows it is charged to the separated stall budget.
    const abortClass = classifyAbort(message.stopReason, message.errorMessage);
    if (abortClass !== null) {
      aborts[abortClass] += 1;
      pendingStallCause = abortClass;
      lastFailureAt = entryAt;
      const raw = String(message.errorMessage ?? "").trim();
      lastError = raw === "" ? null : raw.slice(0, ERROR_TEXT_LIMIT);
    }
    const usage = (message.usage ?? {}) as Record<string, unknown>;
    tokens += tokensOf(usage);
    for (const field of Object.keys(tokenFields)) tokenFields[field] += countOf(usage[field]);
  }

  if (malformed !== null) return { skip: `malformed line: ${malformed}` };
  if (sessionId === null) return { skip: "no session header" };
  if (firstTimestamp === null) return { skip: "no timestamp" };
  const observed = dayOf(firstTimestamp);
  if (observed === null) return { skip: `unreadable timestamp: ${String(firstTimestamp).slice(0, 40)}` };
  if (turns === 0) return { skip: "no assistant messages" };

  // #1030 S3: the window is measured from the transcript's own edges, wall clock
  // between the first and last entry — never derived from model or tool time.
  const startedAt = millisOf(firstTimestamp);
  const endedAt = millisOf(lastTimestamp);
  const record: ReconstructRecordBuild & Record<string, string | number | null> = {
    unit: null,
    phase: null,
    version: null,
    model: majorityModel(modelTurns) ?? lastModelChange ?? null,
    changed_paths: null,
    tokens,
    turns,
    input_tokens: tokenFields.input,
    output_tokens: tokenFields.output,
    cache_read_tokens: tokenFields.cacheRead,
    cache_write_tokens: tokenFields.cacheWrite,
    reasoning_tokens: tokenFields.reasoning,
    model_ms: Math.round(modelMs),
    tool_ms: sawToolTiming ? Math.round(toolMs) : null,
    observed,
    source: `${RECONSTRUCT_SOURCE_PREFIX}${sessionId}`,
    provider: majorityModel(providerTurns) ?? lastChangeProvider,
    pr: null,
    issue: null,
    title: null,
    started_at: startedAt === null ? null : new Date(startedAt).toISOString(),
    ended_at: endedAt === null ? null : new Date(endedAt).toISOString(),
    duration_ms: startedAt === null || endedAt === null ? null : Math.max(0, endedAt - startedAt),
    subcommands: listOf(subcommands),
    skills: listOf(skills),
    tools: listOf(toolNames),
    mcps: listOf(mcpServers),
  };
  const tail: ReconstructedTail = {
    aborts: ABORT_CLASSES.map((cls) => `${cls}=${aborts[cls]}`).sort().join(","),
    stall_ms: Math.round(stallMs),
    stall_cause: stallCause,
    error: lastError,
    ...(toolsByName.size === 0
      ? {}
      : { tools_by_name: Object.fromEntries([...toolsByName.entries()].sort(([left], [right]) => left.localeCompare(right))) }),
  };
  return {
    record,
    ordered: orderedSample(record),
    tail,
    evidence: { worktree: [...worktreeNamed], unitDocWrites: [...unitDocWrites] },
  };
}

/** One timestamp as milliseconds since the epoch, or null when it names no instant. */
function millisOf(value: unknown): number | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const at = new Date(value).getTime();
  return Number.isNaN(at) ? null : at;
}

/** `<server>` of an executed `mcp__<server>__<tool>` name, recorded when one is named. */
function recordMcpServer(toolName: string, servers: Set<string>): void {
  const match = /^mcp__([^_]+(?:_[^_]+)*)__/.exec(toolName);
  if (match !== null) servers.add(match[1]);
}

/** A sorted, comma-joined corpus, or `null` when nothing was observed. */
function listOf(names: Set<string>): string | null {
  return names.size === 0 ? null : [...names].sort().join(",");
}

/** The one place a tool call's attribution evidence is read. */
function collectAttributionEvidence(call: Record<string, unknown>, worktreeNamed: Set<string>, unitDocWrites: Set<string>): void {
  const args = typeof call.arguments === "string" ? safeJson(call.arguments) : ((call.arguments as Record<string, unknown> | undefined) ?? {});
  if (call.name === "bash") {
    const command = String(args.command ?? "");
    for (const match of command.matchAll(WORKTREE_TOKEN)) worktreeNamed.add(match[1]);
    return;
  }
  if (call.name === "write" || call.name === "edit") {
    const written = String(args.path ?? "");
    for (const match of written.matchAll(UNIT_DOC_PATH)) unitDocWrites.add(match[1]);
  }
}

/** The arguments object a tool call carries, or an empty one when unreadable. */
function safeJson(text: string): Record<string, unknown> {
  try {
    return (JSON.parse(text) as Record<string, unknown>) ?? {};
  } catch {
    return {};
  }
}

/** Every transcript the project owns, split into records and named skips. */
export function reconstructProject(
  { agentDir = piAgentDir(), project = null, piWebDataDir: webDir }: { agentDir?: string; project?: string | null; piWebDataDir?: string } = {},
): ReconstructProjectResult {
  const transcripts = listTranscripts({ agentDir, project, piWebDataDir: webDir });
  const records: ReconstructedRecord[] = [];
  const tails = new Map<string, ReconstructedTail>();
  const skipped: SkippedTranscript[] = [];
  const attribution: AttributionVerdict[] = [];
  const census = unitCensus(project);
  for (const transcript of transcripts) {
    const result = reconstructRecord(transcript.path);
    if (result.record === undefined) {
      skipped.push({ path: transcript.path, reason: result.skip as string });
      continue;
    }
    const verdict = attributionOf(result.evidence, census);
    result.record.unit = verdict.unit;
    records.push(result.record);
    if (result.tail !== undefined) tails.set(sessionKeyOf(String(result.record.source ?? "")), result.tail);
    attribution.push({ source: verdict.source, unit: verdict.unit });
  }
  return { transcripts, records, tails, skipped, attribution };
}

/** The fields a stats group sums, in the order the envelope prints them. */
const SUM_FIELDS: readonly string[] = Object.freeze([
  "tokens",
  "turns",
  "input_tokens",
  "output_tokens",
  "cache_read_tokens",
  "cache_write_tokens",
  "reasoning_tokens",
  "model_ms",
]);

/** One group's sums; an empty group is not a group. */
function summarise(key: string, records: readonly ReconstructedRecord[]): ReconstructGroup {
  const group: Record<string, unknown> = { key, sessions: records.length };
  for (const field of SUM_FIELDS) group[field] = records.reduce((sum, record) => sum + Number(record[field] ?? 0), 0);
  return group as ReconstructGroup;
}

/** Group the records by one field, most expensive first, ties by key. */
function groupBy(records: readonly ReconstructedRecord[], field: string): ReconstructGroup[] {
  const groups = new Map<string, ReconstructedRecord[]>();
  for (const record of records) {
    const key = record[field] === null || record[field] === undefined ? "(unnamed)" : String(record[field]);
    groups.set(key, [...(groups.get(key) ?? []), record]);
  }
  return [...groups.entries()]
    .map(([key, members]) => {
      const group = summarise(key, members) as ReconstructGroup & Record<string, unknown>;
      group[field] = key;
      return group;
    })
    .sort((left, right) => Number(right.tokens) - Number(left.tokens) || String(left[field]).localeCompare(String(right[field])));
}

/**
 * The `telemetry-reconstruct@1` stats answer: the totals every run carries, the
 * two breakdowns only when asked, and the transcripts it skipped — never a
 * silent zero for a session it did not read.
 */
export function statsOf({ project, records, skipped = [], byModel = false, byDate = false }: {
  project: unknown;
  records: ReconstructedRecord[];
  skipped?: unknown[];
  byModel?: boolean;
  byDate?: boolean;
}): ReconstructStats {
  const totals: ReconstructTotals = { sessions: records.length };
  for (const field of SUM_FIELDS) totals[field] = records.reduce((sum, record) => sum + Number(record[field] ?? 0), 0);
  const payload: ReconstructStats = {
    contract: RECONSTRUCT_CONTRACT_ID,
    project,
    sessions: records.length,
    skipped: skipped.length,
    skipped_transcripts: skipped,
    totals,
  };
  if (byModel) payload.by_model = groupBy(records, "model");
  if (byDate) payload.by_date = groupBy(records, "observed");
  return payload;
}

/** One JSON object per record, in the published field order. */
export function recordsText(records: readonly ReconstructedRecord[]): string {
  return records.map((record) => `${JSON.stringify(orderedSample(record))}\n`).join("");
}

/** The rows of a JSONL store, or a refusal naming the line that is not JSON. */
function readJsonlStore(file: string): Record<string, unknown>[] {
  let text: string;
  try {
    text = fs.readFileSync(file, "utf8");
  } catch (error) {
    throw new ReconstructRefusal(`cannot read ${file}: ${error instanceof Error ? error.message : String(error)}`);
  }
  const rows: Record<string, unknown>[] = [];
  const lines = text.split("\n");
  for (let at = 0; at < lines.length; at += 1) {
    if (lines[at].trim() === "") continue;
    try {
      rows.push(JSON.parse(lines[at]) as Record<string, unknown>);
    } catch {
      throw new ReconstructRefusal(`${file}: line ${at + 1} is not JSON`);
    }
  }
  return rows;
}

/**
 * The record as a `tier-cost@N` row.
 *
 * A `@1`/`@2` grammar's count cells are digits only, so the two a
 * reconstruction cannot answer project to `0` (D2) and the row's `null` unit
 * marks it unattributed — the tier report skips it instead of scoring a zero.
 * The current grammar can say "absent" itself, so the row keeps the nulls
 * (#855 S14/AC16) and a consumer reads the absence it actually is.
 */
function ledgerRowOf(record: ReconstructedRecord, contract: string | null): Record<string, string | number | null> {
  const row: Record<string, string | number | null> = orderedSample(record);
  if (contract !== TIER_COST_V3_CONTRACT_ID) {
    if (row.changed_paths === null) row.changed_paths = 0;
    if (row.tool_ms === null) row.tool_ms = 0;
  }
  return row;
}

/** The corpus cells a backfill may fill into an existing reconstructed row (D2). */
const CORPUS_CELLS: readonly string[] = Object.freeze(["tools", "subcommands", "skills", "mcps"]);

/**
 * The corpus fill for one existing store row: the null corpus cells of a
 * *reconstructed* row get the value its transcript derives (D2, #948).
 *
 * Only a row whose source is a reconstruction's (`pi:reconstruct=<id>`) is
 * touched — a live row the session wrote is never rewritten, its own corpus is
 * the live sink's answer. A cell a prior run already filled stands: the fill is
 * `null` → value only, so a second run derives the same cells and writes
 * nothing (the no-op case). `mcps` is always derived as `null` (census
 * INV-009), so absence stays absence.
 */
function corpusFill(existing: Record<string, unknown>, record: ReconstructedRecord): Record<string, unknown> | null {
  if (!String(existing.source ?? "").startsWith(RECONSTRUCT_SOURCE_PREFIX)) return null;
  let filled = false;
  const next: Record<string, unknown> = { ...existing };
  for (const cell of CORPUS_CELLS) {
    if (next[cell] !== null && next[cell] !== undefined) continue;
    if (record[cell] === null || record[cell] === undefined) continue;
    next[cell] = record[cell];
    filled = true;
  }
  return filled ? next : null;
}

/**
 * Apply the corpus fill to the JSONL store: every reconstructed row the store
 * already holds whose transcript now derives a cell its row left `null`.
 *
 * The store is rewritten through a staged file and an atomic rename, so a reader
 * never sees a half-written store; a store with nothing to fill is not written
 * at all (the no-op run). Returns the sessions it filled.
 */
export function fillJsonlCorpus({ path: file, records }: { path: string; records: ReconstructedRecord[] }): CorpusFillResult {
  const rows = readStoreIfPresent(file);
  if (rows.length === 0) return { filled: 0, sessions: [] };
  const bySession = new Map(records.map((record) => [sessionKeyOf(String(record.source ?? "")), record]));
  const sessions: string[] = [];
  const rewritten = rows.map((row) => {
    const record = bySession.get(sessionKeyOf(String(row.source ?? "")));
    if (record === undefined) return row;
    const filled = corpusFill(row, record);
    if (filled === null) return row;
    sessions.push(sessionKeyOf(String(row.source ?? "")));
    return filled;
  });
  if (sessions.length === 0) return { filled: 0, sessions: [] };
  const staged = `${file}.${process.pid}.tmp`;
  try {
    fs.writeFileSync(staged, rewritten.map((row) => `${JSON.stringify(row)}\n`).join(""));
    fs.renameSync(staged, file);
  } finally {
    fs.rmSync(staged, { force: true });
  }
  return { filled: sessions.length, sessions };
}

/** Append to the JSONL store only the sessions it does not already carry. */
export function mergeIntoJsonl({ path: file, records, tails }: { path: string; records: ReconstructedRecord[]; tails?: Map<string, ReconstructedTail> }): MergeResult {
  const known = new Set(readStoreIfPresent(file).map((row) => sessionKeyOf(String(row.source ?? ""))));
  const added = records.filter((record) => !known.has(sessionKeyOf(String(record.source ?? ""))));
  for (const record of added) {
    appendJsonlSample({ path: file, sample: record, tail: tailOf(record, tails) });
  }
  return { added: added.length, skipped: records.length - added.length };
}

/** The tail a record travels with, as the JSONL writer takes it, or null when it carries none. */
function tailOf(record: ReconstructedRecord, tails: Map<string, ReconstructedTail> | undefined): Record<string, string | number | null> | null {
  if (tails === undefined) return null;
  const tail = tails.get(sessionKeyOf(String(record.source ?? "")));
  if (tail === undefined) return null;
  const out: Record<string, string | number | null> = {};
  for (const [key, value] of Object.entries(tail)) {
    if (value === undefined || typeof value === "object") continue;
    out[key] = value;
  }
  const tools = tail.tools_by_name;
  if (tools !== undefined) out.tools_by_name = JSON.stringify(tools);
  return out;
}

/** Append to the ledger only the sessions it does not already carry. */
export function mergeIntoLedger({ path: file, records }: { path: string; records: ReconstructedRecord[] }): MergeResult {
  const parsed = parseLedger(fs.readFileSync(file, "utf8"));
  if ("error" in parsed) {
    throw new ReconstructRefusal(`${file}: ${parsed.error} (${parsed.detail ?? "no detail"})`);
  }
  const known = new Set(parsed.rows.map((row) => sessionKeyOf(String(row.source ?? ""))));
  const added = records.filter((record) => !known.has(sessionKeyOf(String(record.source ?? ""))));
  for (const record of added) appendLedgerSample({ ledgerPath: file, sample: ledgerRowOf(record, parsed.contract) });
  return { added: added.length, skipped: records.length - added.length };
}

function readStoreIfPresent(file: string): Record<string, unknown>[] {
  return fs.existsSync(file) ? readJsonlStore(file) : [];
}

/** The session id a source names, whichever spelling a writer gave it (#946 D1). */
function sessionIdOf(source: string): string {
  return sessionKeyOf(source).split(TELEMETRY_PHASE_SOURCE_DISCRIMINATOR, 1)[0];
}

/**
 * The rows the store already carries for a session an incoming record names, with
 * a different source spelling than the record's own.
 *
 * `sessionKeyOf` keys the ledger's one-row-per-session guard on the source after
 * its producer prefix, so a live per-phase row (`pi:session=<id>#<phase>`) and a
 * reconstruction of the same session (`pi:reconstruct=<id>`) are different keys:
 * the merge appends beside the live row instead of replacing it. That is honest —
 * the reconstruction carries the session's whole-window totals, not the phase's —
 * and the operator reads the disagreement here before merging.
 */
function sourceDisagreementsOf(rows: readonly Record<string, unknown>[], records: readonly ReconstructedRecord[]): SourceDisagreement[] {
  const bySession = new Map<string, Set<string>>();
  for (const row of rows) {
    const source = typeof row.source === "string" && row.source !== "" ? row.source : null;
    if (source === null) continue;
    const id = sessionIdOf(source);
    if (!bySession.has(id)) bySession.set(id, new Set());
    bySession.get(id)?.add(source);
  }
  const found: SourceDisagreement[] = [];
  for (const record of records) {
    const id = sessionIdOf(String(record.source ?? ""));
    const spelled = bySession.get(id);
    if (spelled === undefined) continue;
    for (const existing of spelled) {
      if (existing !== record.source) found.push({ session: id, existing, incoming: String(record.source ?? "") });
    }
  }
  return [...found].sort((left, right) => left.session.localeCompare(right.session) || left.existing.localeCompare(right.existing));
}

/** The flag grammar each operation accepts; anything else is a refusal. */
const OPERATIONS: Readonly<Record<string, OperationGrammar>> = Object.freeze({
  stats: { booleans: ["by-model", "by-date", "help"], values: ["project"] },
  samples: { booleans: ["help"], values: ["jsonl", "project"] },
  write: { booleans: ["help"], values: ["jsonl", "ledger"] },
});

/** Parse the closed flag grammar of one operation. */
function parseCommand(argv: readonly string[]): { operation: string; flags: Record<string, string | boolean> } {
  const operation = argv[0];
  if (operation === undefined) throw new ReconstructRefusal("expected one of stats, samples, write");
  const grammar = OPERATIONS[operation];
  if (grammar === undefined) throw new ReconstructRefusal(`unknown operation: ${operation} (expected stats, samples, write)`);
  const flags: Record<string, string | boolean> = {};
  for (let index = 1; index < argv.length; index += 1) {
    const arg = argv[index];
    if (!arg.startsWith("--")) throw new ReconstructRefusal(`unexpected argument: ${arg}`);
    const name = arg.slice(2);
    if (grammar.booleans.includes(name)) {
      flags[name] = true;
      continue;
    }
    if (!grammar.values.includes(name)) throw new ReconstructRefusal(`unknown flag: --${name} (${operation})`);
    const value = argv[index + 1];
    if (value === undefined || value.startsWith("--")) throw new ReconstructRefusal(`--${name} needs a value`);
    flags[name] = value;
    index += 1;
  }
  return { operation, flags };
}

/** A directory the operator named, or the refusal that says it is not one. */
function projectDir(value: string | undefined, cwd: string): string {
  const resolved = path.resolve(cwd, value ?? ".");
  let stat: fs.Stats;
  try {
    stat = fs.statSync(resolved);
  } catch {
    throw new ReconstructRefusal(`project not found: ${resolved}`);
  }
  if (!stat.isDirectory()) throw new ReconstructRefusal(`not a directory: ${resolved}`);
  return resolved;
}

/** The `attribution` receipt summary: what answered, how many rows it left null. */
function attributionSummary(attribution: readonly AttributionVerdict[]): AttributionSummary {
  const bySource: Record<string, number> = {};
  for (const entry of attribution) bySource[entry.source] = (bySource[entry.source] ?? 0) + 1;
  const attributed = attribution.filter((entry) => entry.unit !== null).length;
  return { attributed, unattributed: attribution.length - attributed, by_source: bySource };
}

/** The write half: plan every append, then apply it — a refusal writes nothing. */
function write(flags: Record<string, string | boolean>, { cwd, env }: { cwd: string; env: NodeJS.ProcessEnv }): ReconstructWriteReceipt {
  const project = projectDir(undefined, cwd);
  const jsonl = path.resolve(cwd, String(flags.jsonl ?? DEFAULT_JSONL));
  const ledgerDefault = path.resolve(cwd, LEDGER_PATH);
  const ledger = flags.ledger === undefined ? ledgerDefault : path.resolve(cwd, String(flags.ledger));
  const { records, tails, skipped, attribution } = reconstructProject({ agentDir: piAgentDir(env), project, piWebDataDir: piWebDataDir(env) });

  // Read every destination first: a malformed store or an explicitly named
  // missing ledger refuses before a single row is appended — and the ledger
  // append itself is planned (grammar, header, tail) while nothing is written,
  // so a refusal at either destination leaves every destination untouched.
  const jsonlRows = readStoreIfPresent(jsonl);
  const ledgerExists = fs.existsSync(ledger);
  if (!ledgerExists && flags.ledger !== undefined) throw new ReconstructRefusal(`ledger not found: ${ledger}`);
  let ledgerRows: Record<string, unknown>[] = [];
  let ledgerContract: string | null = null;
  let ledgerColumns: readonly string[] = [];
  if (ledgerExists) {
    const parsed = parseLedger(fs.readFileSync(ledger, "utf8"));
    if ("error" in parsed) {
      throw new ReconstructRefusal(`${ledger}: ${parsed.error} (${parsed.detail ?? "no detail"})`);
    }
    ledgerRows = parsed.rows;
    ledgerContract = parsed.contract;
    ledgerColumns = parsed.columns;
  }

  const jsonlKnown = new Set(jsonlRows.map((row) => sessionKeyOf(String(row.source ?? ""))));
  const jsonlAdded = records.filter((record) => !jsonlKnown.has(sessionKeyOf(String(record.source ?? ""))));
  // The live sink names a per-phase row `pi:session=<id>#<phase>` (#946 D1) while
  // a reconstruction names the session id alone (`pi:reconstruct=<id>`), so the
  // two spellings are different ledger keys: the merge appends beside the live
  // row instead of replacing it. The receipt names that disagreement for the
  // operator: the rows are one session, spelled two ways.
  const jsonlDisagreements = sourceDisagreementsOf(jsonlRows, records);
  const ledgerKnown = new Set(ledgerRows.map((row) => sessionKeyOf(String(row.source ?? ""))));
  // An absent default ledger is a status, never an append: nothing to plan and
  // nothing created (the usage's own "reported as absent, never created").
  const ledgerAdded = ledgerExists ? records.filter((record) => !ledgerKnown.has(sessionKeyOf(String(record.source ?? "")))) : [];
  const ledgerPlans = ledgerAdded.map((record) => prepareLedgerAppend({ ledgerPath: ledger, sample: ledgerRowOf(record, ledgerContract) }));
  // #1129: a session the ledger already carries is skipped, but the receipt
  // names the rows whose incoming record the ledger's own freshness rule refuses
  // as stale — a record that differs from the held row and does not outrun it
  // (`staleAgainstHeldRow`, the same rule `prepareLedgerAppend` applies on the
  // append path). An identical re-emission stays a silent no-op, never stale.
  const ledgerStale: string[] = [];
  if (ledgerExists) {
    for (const record of records) {
      const key = sessionKeyOf(String(record.source ?? ""));
      if (!ledgerKnown.has(key)) continue;
      const held = ledgerRows.find((row) => sessionKeyOf(String(row.source ?? "")) === key);
      if (held === undefined) continue;
      const existing = ledgerColumns.map((column) => held[column] as string | number | null);
      if (staleAgainstHeldRow({ existing, incoming: ledgerRowOf(record, ledgerContract), declared: ledgerColumns })) {
        ledgerStale.push(key);
      }
    }
  }
  const ledgerDisagreements = ledgerExists && ledgerPlans.length > 0 ? sourceDisagreementsOf(ledgerRows, records) : [];

  // Issue #630 S4 — a reconciliation is frequently the first telemetry a project
  // ever writes, so it arms the telemetry merge driver on its way. The arming is
  // git config only (never a tracked file, `D7`) and never costs the write: a
  // project that is not a checkout reports `unavailable` and the reconstruction
  // still lands.
  const mergeDriver = armTelemetryMerge({ root: project });

  for (const record of jsonlAdded) appendJsonlSample({ path: jsonl, sample: record, tail: tailOf(record, tails) });
  const jsonlFilled = fillJsonlCorpus({ path: jsonl, records });
  for (const plan of ledgerPlans) plan.apply();

  // Issue #727 S1b: a reconstruction is usually the *only* writer a
  // never-closed session gets, so the rows it just appended are committed here.
  // The class's own reader does the commit: path-scoped, lock-serialised, and a
  // clean or locked answer is a status, never a refusal of the write above.
  const ledgerCommit: { status: string; sha: string | null; paths: string[] } =
    ledgerPlans.length === 0
      ? { status: "clean", sha: null, paths: [] }
      : (() => {
          const outcome = commitMachineLedgers({ root: project, classes: ["telemetry"] }) as {
            status: string;
            sha?: string | null;
            paths?: string[];
          };
          return { status: outcome.status, sha: outcome.sha ?? null, paths: outcome.paths ?? [] };
        })();

  return {
    contract: RECONSTRUCT_CONTRACT_ID,
    project,
    reconstructed: records.length,
    skipped: skipped.length,
    skipped_transcripts: skipped,
    attribution: attributionSummary(attribution),
    jsonl: {
      path: jsonl,
      status: "merged",
      added: jsonlAdded.length,
      skipped: records.length - jsonlAdded.length,
      filled: jsonlFilled.filled,
    },
    ledger: {
      path: ledger,
      status: ledgerExists ? "merged" : "absent",
      added: ledgerAdded.length,
      skipped: ledgerExists ? records.length - ledgerAdded.length : 0,
      // Named only when a skip answered `stale`: the field is the operator's
      // visibility hook (#1129), absent when there is no stale row to report.
      ...(ledgerStale.length > 0 ? { stale: ledgerStale } : {}),
      commit: { status: ledgerCommit.status, sha: ledgerCommit.sha, paths: ledgerCommit.paths },
    },
    // A source spelling that names the same session a destination already holds
    // under another writer's grammar: the live sink's per-phase row spells
    // `pi:session=<id>#<phase>` (#946 D1), a reconstruction declares
    // `pi:reconstruct=<id>`, and the ledger's identity rule reads them as two
    // keys (#623 S6 / #638). Named here so the operator sees it before merging.
    source_disagreements: [...jsonlDisagreements, ...ledgerDisagreements],
    merge_driver: mergeDriver,
  };
}

/**
 * The CLI entry: `telemetry reconstruct <stats|samples|write> [flags]`.
 *
 * stdout carries the answer (a JSONL dump for `samples` without `--jsonl`, a
 * `telemetry-reconstruct@1` receipt otherwise); stderr carries a refusal and the
 * universal feedback channel's diagnostics. Exit 0 answered · 2 refused.
 */
export function main(
  argv: readonly string[],
  { cwd = process.cwd(), env = process.env, stdout = (text: string) => process.stdout.write(text), stderr = (text: string) => process.stderr.write(text) }: {
    cwd?: string;
    env?: NodeJS.ProcessEnv;
    stdout?: (text: string) => void;
    stderr?: (text: string) => void;
  } = {},
): number {
  try {
    if (argv.length === 1 && (argv[0] === "--help" || argv[0] === "-h")) {
      stdout(USAGE);
      return 0;
    }
    if (argv[0] === "reconstruct" && argv.length === 2 && (argv[1] === "--help" || argv[1] === "-h")) {
      stdout(USAGE);
      return 0;
    }
    if (argv[0] === "merge-install") throw new ReconstructRefusal("merge-install is served by src/telemetry/merge-install.ts, not this module");
    if (argv[0] !== "reconstruct") throw new ReconstructRefusal(`expected "reconstruct" or "merge-install", got ${JSON.stringify(argv[0] ?? "")}`);
    const { operation, flags } = parseCommand(argv.slice(1));
    if (flags.help === true) {
      stdout(USAGE);
      return 0;
    }

    if (operation === "stats") {
      const project = projectDir(flags.project as string | undefined, cwd);
      const { records, skipped } = reconstructProject({ agentDir: piAgentDir(env), project, piWebDataDir: piWebDataDir(env) });
      stdout(`${JSON.stringify(statsOf({ project, records, skipped, byModel: flags["by-model"] === true, byDate: flags["by-date"] === true }), null, 2)}\n`);
      return 0;
    }

    if (operation === "samples") {
      const project = projectDir(flags.project as string | undefined, cwd);
      const { records, skipped } = reconstructProject({ agentDir: piAgentDir(env), project, piWebDataDir: piWebDataDir(env) });
      const text = recordsText(records);
      if (flags.jsonl === undefined) {
        stdout(text);
        return 0;
      }
      const file = path.resolve(cwd, String(flags.jsonl));
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, text);
      stdout(`${JSON.stringify({ contract: RECONSTRUCT_CONTRACT_ID, path: file, samples: records.length, skipped: skipped.length })}\n`);
      return 0;
    }

    stdout(`${JSON.stringify(write(flags, { cwd, env }), null, 2)}\n`);
    return 0;
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    stderr(`RECONSTRUCT REFUSAL — ${detail}\n`);
    stdout(`${JSON.stringify({ contract: RECONSTRUCT_CONTRACT_ID, error: "refusal", detail })}\n`);
    return 2;
  }
}

// `agentic-workflow telemetry reconstruct` imports this module; running it
// directly is the same command, which keeps a checkout usable without the bin.
if (import.meta.url === `file://${process.argv[1]}`) process.exit(main(process.argv.slice(2)));
