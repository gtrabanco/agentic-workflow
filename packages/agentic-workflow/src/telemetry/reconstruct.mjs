#!/usr/bin/env node
/**
 * reconstruct.mjs — rebuild telemetry records from Pi's own session transcripts
 * (issue #624, unit `docs/fix/624-reconstruct-telemetry-from-pi-transcripts`).
 *
 * The wiring flushes a session's sample on `session_shutdown`, and a session kept
 * alive between prompts — pi-web's normal shape — never reaches it. Pi's own
 * transcript store preserves the same usage numbers, so this module reads them
 * back and lets an operator merge the missing sessions into the two telemetry
 * stores by hand.
 *
 * Four rules, each a case in `test/telemetry-reconstruct.test.mjs`:
 *
 *  - **The transcript is the only source.** A record is derived from the files
 *    Pi wrote; the module reads no git history, and its one attribution rule is
 *    the transcript's own evidence (D1, #947): the worktree path a session's own
 *    commands name, or a write to a unit doc, resolved against the target tree's
 *    real unit census — absence or ambiguity refuses to `unit: null`. No
 *    evidence, no unit: the module never guesses one.
 *  - **A field the transcript cannot answer is `null`, never a zero.** `unit`
 *    (when the evidence refuses it), `phase`, `version`, `changed_paths`,
 *    `tool_ms`, `mcps` and #855's window tail stay null in the record; `provider`
 *    is answerable (an assistant message names it) and the model's majority rule
 *    decides it. The usage corpus answers per cell (census INV-009, #948):
 *    `tools` from the executed `toolCall`/`toolResult` names, `subcommands` from
 *    the runner door's `subcommand` argument, `skills` from the first user
 *    message's `<skill name>` tag — each a partial set (what the transcript
 *    persisted) and `null` when it observed none.
 *    The ledger's integer cells cannot hold a null, so its row is a documented
 *    projection (D2) and is visibly unattributed.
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

import { TELEMETRY_PHASE_SOURCE_DISCRIMINATOR, TELEMETRY_SAMPLE_FIELDS } from "@gtrabanco/agentic-workflow-schema";

import { commitMachineLedgers } from "../machine-ledger/index.mjs";
import { LEDGER_PATH, TIER_COST_V3_CONTRACT_ID, appendJsonlSample, appendLedgerSample, orderedSample, parseLedger, prepareLedgerAppend, sessionKeyOf } from "./ledger.mjs";
import { armTelemetryMerge } from "./merge-install.mjs";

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
export function piAgentDir(env = process.env, home = os.homedir()) {
  const configured = String(env.PI_CODING_AGENT_DIR ?? "").trim();
  return configured !== "" ? configured : path.join(home, ".pi", "agent");
}

/** Subagent artifacts are files Pi writes beside a session, never a session. */
const SUBAGENT_DIR = /^subagent-artifacts/;
const SUBAGENT_FILE = /_(subagent|worker|reviewer|scout|delegate)_/;

/** The `session_info` name prefix the old layout marks a subagent's transcript with. */
const SUBAGENT_NAME_PREFIX = "subagent-";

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
function sessionHeader(transcriptPath) {
  let text;
  try {
    text = fs.readFileSync(transcriptPath, "utf8");
  } catch {
    return null;
  }
  let entry;
  try {
    entry = JSON.parse(text.split("\n", 1)[0]);
  } catch {
    return null;
  }
  if (entry?.type !== "session" || typeof entry.cwd !== "string" || entry.cwd === "") return null;
  let subagent = false;
  for (const line of text.split("\n").slice(1)) {
    if (line.trim() === "") continue;
    let opener;
    try {
      opener = JSON.parse(line);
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
export function listTranscripts({ agentDir = piAgentDir(), project = null } = {}) {
  const sessions = path.join(agentDir, "sessions");
  let entries;
  try {
    entries = fs.readdirSync(sessions, { withFileTypes: true });
  } catch {
    return [];
  }
  const found = [];
  for (const entry of entries) {
    if (!entry.isDirectory() || SUBAGENT_DIR.test(entry.name)) continue;
    const dir = path.join(sessions, entry.name);
    let files;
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
      let subEntries;
      try {
        subEntries = fs.readdirSync(subDir, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const sub of subEntries) {
        if (!sub.isDirectory()) continue;
        const runDir = path.join(subDir, sub.name);
        let runEntries;
        try {
          runEntries = fs.readdirSync(runDir, { withFileTypes: true });
        } catch {
          continue;
        }
        for (const runFile of runEntries) {
          if (!runFile.isDirectory()) continue; // e.g. run-0/
          const innerDir = path.join(runDir, runFile.name);
          let innerEntries;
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
  return found.sort((left, right) => left.path.localeCompare(right.path));
}

/**
 * The per-cell honesty verdicts of the transcript as a usage-corpus source
 * (issue #948; census INV-009, 373 transcripts, 2026-12-14).
 *
 * Each cell is the transcript's own evidence, never an inference: `tools` is the
 * executed name the runtime recorded (`toolCall`/`toolResult`), `subcommands` is
 * the runner door's `subcommand` argument (`agentic_workflow_run`), `skills` is
 * the first user message's `<skill name>` tag. `mcps` is refused: an
 * `mcp__<server>__<tool>` mention in a transcript is a tool-catalog offer, and a
 * catalog is what the harness *could* call — never an observation that it did.
 * The three derived cells are partial sets (only what the transcript persisted),
 * and a cell the transcript observed nothing for stays `null`.
 */
export function corpusHonesty() {
  return Object.freeze({
    tools: Object.freeze({ status: "honest", source: "executed toolCall/toolResult names" }),
    subcommands: Object.freeze({ status: "partial", source: "agentic_workflow_run subcommand arguments" }),
    skills: Object.freeze({ status: "partial", source: "first user message's skill tag" }),
    mcps: Object.freeze({ status: "refused", reason: "an mcp mention is a catalog offer, not an observation" }),
  });
}

/** The skills a transcript's first user message tags (`<skill name="x">`). */
const SKILL_TAG = /<skill\s+name=\s*["']([^"']+)["']/g;

/** The runner door's tool name: the one call whose arguments carry a subcommand. */
const RUNNER_DOOR = "agentic_workflow_run";

/** One text block's message content, or an empty string. */
function textOf(content) {
  if (typeof content === "string") return content;
  if (!Array.isArray(content)) return "";
  return content.filter((part) => part?.type === "text" && typeof part.text === "string").map((part) => part.text).join("\n");
}

/** One provider field as a non-negative integer; an absent field is a zero. */
function countOf(value) {
  return typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.trunc(value)) : 0;
}

/** The provider's own token count: the total when given, else its parts. */
function tokensOf(usage) {
  if (typeof usage?.totalTokens === "number") return countOf(usage.totalTokens);
  return ["input", "output", "cacheRead", "cacheWrite", "reasoning"].reduce((sum, field) => sum + countOf(usage?.[field]), 0);
}

/** The UTC day of a transcript timestamp, or null when it names no real instant. */
function dayOf(value) {
  const date = typeof value === "string" || typeof value === "number" ? new Date(value) : null;
  if (date === null || Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

/** The model that served the most assistant turns, first seen on a tie. */
function majorityModel(modelTurns) {
  let best = null;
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
function unitSlugOfWorktree(name) {
  const match = UNIT_SLUG.exec(name);
  return match !== null ? match[1] : null;
}

/**
 * The target tree's real unit census: the `docs/features/<NN-slug>` and
 * `docs/fix/<NN-slug>` directories a checkout holds. A missing docs tree
 * answers an empty census, never a guess.
 */
export function unitCensus(project) {
  const census = new Set();
  for (const kind of ["features", "fix"]) {
    const dir = path.join(project, "docs", kind);
    let names;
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
function namedUnits(worktreeNamed, docWrites) {
  const worktree = new Set();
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
export function attributionOf({ worktree = [], unitDocWrites = [] } = {}, census = new Set()) {
  const named = namedUnits(worktree, unitDocWrites);
  const all = new Set([...named.worktree, ...named.written]);
  if (all.size === 0) return { unit: null, source: "none" };
  if (all.size > 1) return { unit: null, source: "ambiguous" };
  const [only] = all;
  if (!census.has(only)) return { unit: null, source: "unresolved" };
  return { unit: only, source: named.worktree.has(only) ? "worktree" : "unit-doc-write" };
}

/**
 * One transcript as a record, or the reason it was skipped.
 *
 * Only assistant messages are counted, and `model_ms` sums their `durationMs`:
 * a tool-result message carries its own duration, and charging it to the model
 * would report tool time as generation time (PE-003). The record is built in the
 * published field order, so a JSONL line and a reader agree by construction.
 */
export function reconstructRecord(transcriptPath) {
  let text;
  try {
    text = fs.readFileSync(transcriptPath, "utf8");
  } catch (error) {
    return { skip: `unreadable: ${error.message}` };
  }

  const tokenFields = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, reasoning: 0 };
  let tokens = 0;
  let turns = 0;
  let modelMs = 0;
  let sessionId = null;
  let firstTimestamp = null;
  let lastModelChange = null;
  let lastChangeProvider = null;
  let malformed = null;
  const modelTurns = new Map();
  const providerTurns = new Map();
  const worktreeNamed = new Set();
  const unitDocWrites = new Set();
  const toolNames = new Set();
  const subcommands = new Set();
  const skills = new Set();
  let sawUserMessage = false;

  for (const line of String(text).split("\n")) {
    if (line.trim() === "") continue;
    let entry;
    try {
      entry = JSON.parse(line);
    } catch {
      // One unreadable line means the transcript's totals are not provable: the
      // whole transcript is skipped, never a record assembled from the rest.
      malformed ??= line.trim().slice(0, 80);
      continue;
    }
    if (firstTimestamp === null && entry.timestamp !== undefined) firstTimestamp = entry.timestamp;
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
    const message = entry.message ?? {};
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
      // read where a call's name was dropped.
      if (typeof message.toolName === "string" && message.toolName !== "") toolNames.add(message.toolName);
      continue;
    }
    if (message.role !== "assistant") continue;
    turns += 1;
    for (const call of Array.isArray(message.content) ? message.content : []) {
      if (call?.type !== "toolCall") continue;
      if (typeof call.name === "string" && call.name !== "") toolNames.add(call.name);
      if (call.name === RUNNER_DOOR) {
        const args = typeof call.arguments === "string" ? safeJson(call.arguments) : call.arguments ?? {};
        if (typeof args.subcommand === "string" && args.subcommand !== "") subcommands.add(args.subcommand);
      }
      collectAttributionEvidence(call, worktreeNamed, unitDocWrites);
    }
    if (typeof message.durationMs === "number") modelMs += Math.max(0, message.durationMs);
    if (typeof message.model === "string" && message.model !== "") {
      modelTurns.set(message.model, (modelTurns.get(message.model) ?? 0) + 1);
    }
    // The provider that served an assistant turn is in the transcript; nothing
    // else in #855's tail is (a transcript has no branch, no PR, no tool
    // durations and no command log), so those stay absent.
    if (typeof message.provider === "string" && message.provider !== "") {
      providerTurns.set(message.provider, (providerTurns.get(message.provider) ?? 0) + 1);
    }
    const usage = message.usage ?? {};
    tokens += tokensOf(usage);
    for (const field of Object.keys(tokenFields)) tokenFields[field] += countOf(usage[field]);
  }

  if (malformed !== null) return { skip: `malformed line: ${malformed}` };
  if (sessionId === null) return { skip: "no session header" };
  if (firstTimestamp === null) return { skip: "no timestamp" };
  const observed = dayOf(firstTimestamp);
  if (observed === null) return { skip: `unreadable timestamp: ${String(firstTimestamp).slice(0, 40)}` };
  if (turns === 0) return { skip: "no assistant messages" };

  const record = {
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
    tool_ms: null,
    observed,
    source: `${RECONSTRUCT_SOURCE_PREFIX}${sessionId}`,
    provider: majorityModel(providerTurns) ?? lastChangeProvider,
    pr: null,
    issue: null,
    title: null,
    started_at: null,
    ended_at: null,
    duration_ms: null,
    subcommands: listOf(subcommands),
    skills: listOf(skills),
    tools: listOf(toolNames),
    // Census INV-009: `mcp__` is never an executed name in a transcript — the
    // mentions are tool-catalog offers, so the honest answer is absence.
    mcps: null,
  };
  return { record, ordered: orderedSample(record), evidence: { worktree: [...worktreeNamed], unitDocWrites: [...unitDocWrites] } };
}

/** A sorted, comma-joined corpus, or `null` when nothing was observed. */
function listOf(names) {
  return names.size === 0 ? null : [...names].sort().join(",");
}

/** The one place a tool call's attribution evidence is read. */
function collectAttributionEvidence(call, worktreeNamed, unitDocWrites) {
  const args = typeof call.arguments === "string" ? safeJson(call.arguments) : call.arguments ?? {};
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
function safeJson(text) {
  try {
    return JSON.parse(text) ?? {};
  } catch {
    return {};
  }
}

/** Every transcript the project owns, split into records and named skips. */
export function reconstructProject({ agentDir = piAgentDir(), project = null } = {}) {
  const transcripts = listTranscripts({ agentDir, project });
  const records = [];
  const skipped = [];
  const attribution = [];
  const census = unitCensus(project);
  for (const transcript of transcripts) {
    const result = reconstructRecord(transcript.path);
    if (result.record === undefined) {
      skipped.push({ path: transcript.path, reason: result.skip });
      continue;
    }
    const verdict = attributionOf(result.evidence, census);
    result.record.unit = verdict.unit;
    records.push(result.record);
    attribution.push({ source: verdict.source, unit: verdict.unit });
  }
  return { transcripts, records, skipped, attribution };
}

/** The fields a stats group sums, in the order the envelope prints them. */
const SUM_FIELDS = Object.freeze([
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
function summarise(key, records) {
  const group = { key, sessions: records.length };
  for (const field of SUM_FIELDS) group[field] = records.reduce((sum, record) => sum + record[field], 0);
  return group;
}

/** Group the records by one field, most expensive first, ties by key. */
function groupBy(records, field) {
  const groups = new Map();
  for (const record of records) {
    const key = record[field] === null || record[field] === undefined ? "(unnamed)" : String(record[field]);
    groups.set(key, [...(groups.get(key) ?? []), record]);
  }
  return [...groups.entries()]
    .map(([key, members]) => {
      const group = summarise(key, members);
      group[field] = key;
      return group;
    })
    .sort((left, right) => right.tokens - left.tokens || String(left[field]).localeCompare(String(right[field])));
}

/**
 * The `telemetry-reconstruct@1` stats answer: the totals every run carries, the
 * two breakdowns only when asked, and the transcripts it skipped — never a
 * silent zero for a session it did not read.
 */
export function statsOf({ project, records, skipped = [], byModel = false, byDate = false }) {
  const totals = { sessions: records.length };
  for (const field of SUM_FIELDS) totals[field] = records.reduce((sum, record) => sum + record[field], 0);
  const payload = {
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
export function recordsText(records) {
  return records.map((record) => `${JSON.stringify(orderedSample(record))}\n`).join("");
}

/** The rows of a JSONL store, or a refusal naming the line that is not JSON. */
function readJsonlStore(file) {
  let text;
  try {
    text = fs.readFileSync(file, "utf8");
  } catch (error) {
    throw new ReconstructRefusal(`cannot read ${file}: ${error.message}`);
  }
  const rows = [];
  const lines = text.split("\n");
  for (let at = 0; at < lines.length; at += 1) {
    if (lines[at].trim() === "") continue;
    try {
      rows.push(JSON.parse(lines[at]));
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
function ledgerRowOf(record, contract) {
  const row = orderedSample(record);
  if (contract !== TIER_COST_V3_CONTRACT_ID) {
    if (row.changed_paths === null) row.changed_paths = 0;
    if (row.tool_ms === null) row.tool_ms = 0;
  }
  return row;
}

/** The corpus cells a backfill may fill into an existing reconstructed row (D2). */
const CORPUS_CELLS = Object.freeze(["tools", "subcommands", "skills", "mcps"]);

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
function corpusFill(existing, record) {
  if (!String(existing.source ?? "").startsWith(RECONSTRUCT_SOURCE_PREFIX)) return null;
  let filled = false;
  const next = { ...existing };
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
export function fillJsonlCorpus({ path: file, records }) {
  const rows = readStoreIfPresent(file);
  if (rows.length === 0) return { filled: 0, sessions: [] };
  const bySession = new Map(records.map((record) => [sessionKeyOf(record.source), record]));
  const sessions = [];
  const rewritten = rows.map((row) => {
    const record = bySession.get(sessionKeyOf(row.source));
    if (record === undefined) return row;
    const filled = corpusFill(row, record);
    if (filled === null) return row;
    sessions.push(sessionKeyOf(row.source));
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
export function mergeIntoJsonl({ path: file, records }) {
  const known = new Set(readStoreIfPresent(file).map((row) => sessionKeyOf(row.source)));
  const added = records.filter((record) => !known.has(sessionKeyOf(record.source)));
  for (const record of added) appendJsonlSample({ path: file, sample: record });
  return { added: added.length, skipped: records.length - added.length };
}

/** Append to the ledger only the sessions it does not already carry. */
export function mergeIntoLedger({ path: file, records }) {
  const parsed = parseLedger(fs.readFileSync(file, "utf8"));
  if (parsed.error !== undefined) {
    throw new ReconstructRefusal(`${file}: ${parsed.error} (${parsed.detail ?? "no detail"})`);
  }
  const known = new Set(parsed.rows.map((row) => sessionKeyOf(row.source)));
  const added = records.filter((record) => !known.has(sessionKeyOf(record.source)));
  for (const record of added) appendLedgerSample({ ledgerPath: file, sample: ledgerRowOf(record, parsed.contract) });
  return { added: added.length, skipped: records.length - added.length };
}

function readStoreIfPresent(file) {
  return fs.existsSync(file) ? readJsonlStore(file) : [];
}

/** The session id a source names, whichever spelling a writer gave it (#946 D1). */
function sessionIdOf(source) {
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
function sourceDisagreementsOf(rows, records) {
  const bySession = new Map();
  for (const row of rows) {
    const source = typeof row.source === "string" && row.source !== "" ? row.source : null;
    if (source === null) continue;
    const id = sessionIdOf(source);
    if (!bySession.has(id)) bySession.set(id, new Set());
    bySession.get(id).add(source);
  }
  const found = [];
  for (const record of records) {
    const id = sessionIdOf(record.source);
    const spelled = bySession.get(id);
    if (spelled === undefined) continue;
    for (const existing of spelled) {
      if (existing !== record.source) found.push({ session: id, existing, incoming: record.source });
    }
  }
  return [...found].sort((left, right) => left.session.localeCompare(right.session) || left.existing.localeCompare(right.existing));
}

/** The flag grammar each operation accepts; anything else is a refusal. */
const OPERATIONS = Object.freeze({
  stats: { booleans: ["by-model", "by-date", "help"], values: ["project"] },
  samples: { booleans: ["help"], values: ["jsonl", "project"] },
  write: { booleans: ["help"], values: ["jsonl", "ledger"] },
});

/** Parse the closed flag grammar of one operation. */
function parseCommand(argv) {
  const operation = argv[0];
  if (operation === undefined) throw new ReconstructRefusal("expected one of stats, samples, write");
  const grammar = OPERATIONS[operation];
  if (grammar === undefined) throw new ReconstructRefusal(`unknown operation: ${operation} (expected stats, samples, write)`);
  const flags = {};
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
function projectDir(value, cwd) {
  const resolved = path.resolve(cwd, value ?? ".");
  let stat;
  try {
    stat = fs.statSync(resolved);
  } catch {
    throw new ReconstructRefusal(`project not found: ${resolved}`);
  }
  if (!stat.isDirectory()) throw new ReconstructRefusal(`not a directory: ${resolved}`);
  return resolved;
}

/** The `attribution` receipt summary: what answered, how many rows it left null. */
function attributionSummary(attribution) {
  const bySource = {};
  for (const entry of attribution) bySource[entry.source] = (bySource[entry.source] ?? 0) + 1;
  const attributed = attribution.filter((entry) => entry.unit !== null).length;
  return { attributed, unattributed: attribution.length - attributed, by_source: bySource };
}

/** The write half: plan every append, then apply it — a refusal writes nothing. */
function write(flags, { cwd, env }) {
  const project = projectDir(undefined, cwd);
  const jsonl = path.resolve(cwd, flags.jsonl ?? DEFAULT_JSONL);
  const ledgerDefault = path.resolve(cwd, LEDGER_PATH);
  const ledger = flags.ledger === undefined ? ledgerDefault : path.resolve(cwd, flags.ledger);
  const { records, skipped, attribution } = reconstructProject({ agentDir: piAgentDir(env), project });

  // Read every destination first: a malformed store or an explicitly named
  // missing ledger refuses before a single row is appended — and the ledger
  // append itself is planned (grammar, header, tail) while nothing is written,
  // so a refusal at either destination leaves every destination untouched.
  const jsonlRows = readStoreIfPresent(jsonl);
  const ledgerExists = fs.existsSync(ledger);
  if (!ledgerExists && flags.ledger !== undefined) throw new ReconstructRefusal(`ledger not found: ${ledger}`);
  let ledgerRows = [];
  let ledgerContract = null;
  if (ledgerExists) {
    const parsed = parseLedger(fs.readFileSync(ledger, "utf8"));
    if (parsed.error !== undefined) {
      throw new ReconstructRefusal(`${ledger}: ${parsed.error} (${parsed.detail ?? "no detail"})`);
    }
    ledgerRows = parsed.rows;
    ledgerContract = parsed.contract;
  }

  const jsonlKnown = new Set(jsonlRows.map((row) => sessionKeyOf(row.source)));
  const jsonlAdded = records.filter((record) => !jsonlKnown.has(sessionKeyOf(record.source)));
  // The live sink names a per-phase row `pi:session=<id>#<phase>` (#946 D1) while
  // a reconstruction names the session id alone (`pi:reconstruct=<id>`), so the
  // two spellings are different ledger keys: the merge appends beside the live
  // row instead of replacing it. The receipt names that disagreement for the
  // operator: the rows are one session, spelled two ways.
  const jsonlDisagreements = sourceDisagreementsOf(jsonlRows, records);
  const ledgerKnown = new Set(ledgerRows.map((row) => sessionKeyOf(row.source)));
  // An absent default ledger is a status, never an append: nothing to plan and
  // nothing created (the usage's own "reported as absent, never created").
  const ledgerAdded = ledgerExists ? records.filter((record) => !ledgerKnown.has(sessionKeyOf(record.source))) : [];
  const ledgerPlans = ledgerAdded.map((record) => prepareLedgerAppend({ ledgerPath: ledger, sample: ledgerRowOf(record, ledgerContract) }));
  const ledgerDisagreements = ledgerExists && ledgerPlans.length > 0 ? sourceDisagreementsOf(ledgerRows, records) : [];

  // Issue #630 S4 — a reconciliation is frequently the first telemetry a project
  // ever writes, so it arms the telemetry merge driver on its way. The arming is
  // git config only (never a tracked file, `D7`) and never costs the write: a
  // project that is not a checkout reports `unavailable` and the reconstruction
  // still lands.
  const mergeDriver = armTelemetryMerge({ root: project });

  for (const record of jsonlAdded) appendJsonlSample({ path: jsonl, sample: record });
  const jsonlFilled = fillJsonlCorpus({ path: jsonl, records });
  for (const apply of ledgerPlans) apply();

  // Issue #727 S1b: a reconstruction is usually the *only* writer a
  // never-closed session gets, so the rows it just appended are committed here.
  // The class's own reader does the commit: path-scoped, lock-serialised, and a
  // clean or locked answer is a status, never a refusal of the write above.
  const ledgerCommit =
    ledgerPlans.length === 0
      ? { status: "clean", sha: null, paths: [] }
      : commitMachineLedgers({ root: project, classes: ["telemetry"] });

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
export function main(argv, { cwd = process.cwd(), env = process.env, stdout = (text) => process.stdout.write(text), stderr = (text) => process.stderr.write(text) } = {}) {
  try {
    if (argv.length === 1 && (argv[0] === "--help" || argv[0] === "-h")) {
      stdout(USAGE);
      return 0;
    }
    if (argv[0] === "merge-install") throw new ReconstructRefusal("merge-install is served by src/telemetry/merge-install.mjs, not this module");
    if (argv[0] !== "reconstruct") throw new ReconstructRefusal(`expected "reconstruct" or "merge-install", got ${JSON.stringify(argv[0] ?? "")}`);
    const { operation, flags } = parseCommand(argv.slice(1));
    if (flags.help === true) {
      stdout(USAGE);
      return 0;
    }

    if (operation === "stats") {
      const project = projectDir(flags.project, cwd);
      const { records, skipped } = reconstructProject({ agentDir: piAgentDir(env), project });
      stdout(`${JSON.stringify(statsOf({ project, records, skipped, byModel: flags["by-model"] === true, byDate: flags["by-date"] === true }), null, 2)}\n`);
      return 0;
    }

    if (operation === "samples") {
      const project = projectDir(flags.project, cwd);
      const { records, skipped } = reconstructProject({ agentDir: piAgentDir(env), project });
      const text = recordsText(records);
      if (flags.jsonl === undefined) {
        stdout(text);
        return 0;
      }
      const file = path.resolve(cwd, flags.jsonl);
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
