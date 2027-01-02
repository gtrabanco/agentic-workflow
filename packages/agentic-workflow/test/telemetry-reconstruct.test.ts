// telemetry-reconstruct.test.ts — issue #624, unit
// docs/fix/624-reconstruct-telemetry-from-pi-transcripts.
//
// The frozen corpus for `agentic-workflow telemetry reconstruct`. Two halves:
// the pure mapping is driven against committed Pi transcripts, and the CLI /
// merge is driven against a throwaway project with its own agent directory, so
// no case reads the real `~/.pi/agent/sessions` store or the repository ledger.
//
// Red-first: the import below fails on `ERR_MODULE_NOT_FOUND` until
// `src/telemetry/reconstruct.ts` exists, and the CLI cases fail until the bin
// dispatches `telemetry`. The suite lands before the module (repo rule).

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { TELEMETRY_SAMPLE_FIELDS } from "@gtrabanco/agentic-workflow-schema";

import {
  DEFAULT_JSONL,
  RECONSTRUCT_CONTRACT_ID,
  listTranscripts,
  main,
  mergeIntoJsonl,
  mergeIntoLedger,
  piAgentDir,
  reconstructProject,
  corpusHonesty,
  reconstructRecord,
  sessionKeyOf,
  statsOf,
} from "../src/telemetry/reconstruct.ts";
import { V2_COLUMNS, appendLedgerSample, parseLedger } from "../src/telemetry/ledger.ts";
import type { ReconstructedRecord } from "../src/telemetry/reconstruct.ts";
import { tempRoot } from "../../../scripts/temp-root.ts";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES = path.join(HERE, "fixtures/telemetry-reconstruct/sessions");
const BIN = path.join(HERE, "..", "bin", "agentic-workflow.ts");

/** A fixture transcript's text, with its `<PROJECT>` placeholder still in place. */
function fixture(name: string): string {
  return fs.readFileSync(path.join(FIXTURES, name), "utf8");
}

/** A throwaway Pi agent directory holding the named fixtures. */
function agentStore(project: string, files: Record<string, string> = {}): string {
  const agent = tempRoot("reconstruct-agent-");
  const dir = path.join(agent, "sessions", "--project--");
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, source] of Object.entries(files) as Array<[string, string]>) {
    fs.writeFileSync(path.join(dir, name), source.split("<PROJECT>").join(project));
  }
  return agent;
}

/** A throwaway project with an empty `tier-cost@2` ledger and a JSONL store. */
function project({ ledger = true, jsonl = false }: { ledger?: boolean; jsonl?: boolean } = {}): string {
  const root = tempRoot("reconstruct-project-");
  if (ledger) {
    fs.mkdirSync(path.join(root, "docs/workflow"), { recursive: true });
    fs.writeFileSync(path.join(root, "docs/workflow/TIER_COST.md"), ledgerText([]));
  }
  if (jsonl) {
    fs.mkdirSync(path.join(root, ".pi/.telemetry"), { recursive: true });
    fs.writeFileSync(path.join(root, DEFAULT_JSONL), "");
  }
  return root;
}

/**
 * The ledger document the sink appends to: the grammar, the header and rows.
 *
 * The fixture stays on `tier-cost@2` on purpose — it is the grammar a project's
 * committed ledger keeps, and the reconstruction must write into whichever block
 * the file declares (#855's `@3` is the current generation, not the only one).
 */
function ledgerText(rows: Array<Record<string, unknown>>): string {
  const columns = V2_COLUMNS.join(" | ");
  return [
    "# Ledger fixture",
    "",
    "```text",
    "tier-cost@2",
    `column | shape | what it holds`,
    ...V2_COLUMNS.map((column) => `${column} | <value> | a column`),
    "```",
    "",
    `| ${columns} |`,
    `|${V2_COLUMNS.map(() => "---").join("|")}|`,
    ...rows.map((row: Record<string, unknown>) => `| ${V2_COLUMNS.map((column) => String(row[column] ?? "null")).join(" | ")} |`),
    "",
  ].join("\n");
}

/** A full record, as the live sink writes it: every published field. */
function liveRecord(source: string, overrides: Record<string, unknown> = {}): ReconstructedRecord {
  return {
    unit: "383-measured-acceptance",
    phase: "execute-phase",
    version: "4.10.0",
    model: "qwen3.6",
    changed_paths: 3,
    tokens: 100,
    turns: 1,
    input_tokens: 10,
    output_tokens: 20,
    cache_read_tokens: 30,
    cache_write_tokens: 40,
    reasoning_tokens: 5,
    model_ms: 1000,
    tool_ms: 200,
    observed: "2026-11-01",
    source,
    provider: "nan",
    pr: 856,
    issue: 855,
    title: "a unit title",
    started_at: "2026-11-01T09:00:00Z",
    ended_at: "2026-11-01T10:00:00Z",
    duration_ms: 3_600_000,
    subcommands: "execute-phase",
    skills: "execute-phase",
    tools: "bash,edit",
    mcps: "serena",
    ...overrides,
  } as ReconstructedRecord;
}

/** Run the command with captured streams; returns the exit code and both. */
function run(argv: string[], options: { cwd?: string; env?: Record<string, string> } = {}): { code: number; stdout: string; stderr: string } {
  let stdout = "";
  let stderr = "";
  const code = main(argv, {
    cwd: options.cwd ?? process.cwd(),
    env: { PI_WEB_DATA_DIR: tempRoot("reconstruct-piweb-empty-"), ...options.env },
    stdout: (text) => (stdout += text),
    stderr: (text) => (stderr += text),
  });
  return { code, stdout, stderr };
}

// ── The mapping (S4) ─────────────────────────────────────────────────────

test("record: a transcript maps to the published sample fields, in the published order", () => {
  const { record } = reconstructRecord(path.join(FIXTURES, "session-full.jsonl"));
  assert.ok(record);
  assert.deepEqual(Object.keys(record), [...TELEMETRY_SAMPLE_FIELDS], "the record carries the published field order");
  assert.deepEqual(record, {
    unit: null,
    phase: null,
    version: null,
    model: "qwen3.6",
    changed_paths: null,
    tokens: 402,
    turns: 2,
    input_tokens: 300,
    output_tokens: 30,
    cache_read_tokens: 60,
    cache_write_tokens: 1,
    reasoning_tokens: 11,
    model_ms: 2000,
    tool_ms: null,
    observed: "2026-11-01",
    source: "pi:reconstruct=sess-full",
    provider: "nan",
    pr: null,
    issue: null,
    title: null,
    started_at: "2026-11-01T09:00:00.000Z",
    ended_at: "2026-11-01T09:00:05.000Z",
    duration_ms: 5000,
    subcommands: null,
    skills: null,
    tools: "bash",
    mcps: null,
  });
  assert.equal(record.model_ms, 2000, "model_ms sums assistant durations only; the toolResult's 700ms is not model time");
});

test("record: the widened field list never forces a reconstruction to invent a value", () => {
  const { record } = reconstructRecord(path.join(FIXTURES, "session-full.jsonl"));
  assert.ok(record);
  const invented = ["pr", "issue", "title", "mcps"];
  for (const field of invented) {
    assert.equal(record[field], null, `${field} is null: a transcript answers none of them, and #855's absence is null`);
  }
  assert.equal(record.pr === 0, false, "an unanswerable PR is absent, never a guessed zero");
});

test("record: the fields Pi cannot answer are null, never invented", () => {
  const { record } = reconstructRecord(path.join(FIXTURES, "session-full.jsonl"));
  assert.ok(record);
  for (const field of ["unit", "phase", "version", "changed_paths", "tool_ms"]) {
    assert.equal(record[field as keyof ReconstructedRecord], null, `${field} is null — the transcript cannot answer it`);
  }
});

test("record: the model is the assistant majority, falling back to the last model_change", () => {
  const { record } = reconstructRecord(path.join(FIXTURES, "session-change-only.jsonl"));
  assert.ok(record);
  assert.equal(record.model, "other-model", "no assistant message names a model, so the model_change answers");
  assert.equal(record.tokens, 11, "no totalTokens means the five provider fields are summed");
  assert.equal(record.input_tokens, 5);
  assert.equal(record.output_tokens, 6);
  assert.equal(record.observed, "2026-11-02");
});

test("record: a transcript the mapping cannot trust is skipped with its reason, never invented", () => {
  const noUsage = reconstructRecord(path.join(FIXTURES, "session-no-usage.jsonl"));
  assert.match(noUsage.skip!, /assistant/);
  const malformed = reconstructRecord(path.join(FIXTURES, "session-malformed.jsonl"));
  assert.match(malformed.skip!, /malformed line/);
  const noTime = reconstructRecord(path.join(FIXTURES, "session-no-timestamp.jsonl"));
  assert.match(noTime.skip!, /timestamp/);
});

// ── Discovery (S2, S3a) ──────────────────────────────────────────────────

test("discovery: the old layout is read, and only its marked subagent transcripts are excluded", () => {
  // Evidence from the real store: the old layout (one directory per session,
  // nested `<run>/session.jsonl` transcripts) persists only the spawned
  // subagents' sessions — the operator transcript was never written to it — and
  // each nested transcript marks itself with a `session_info` name prefixed
  // `subagent-`. The reader walks the old layout but excludes what is provably a
  // subagent, wherever it appears.
  const root = project();
  const agent = tempRoot("reconstruct-agent-oldlayout-");
  const dir = path.join(agent, "sessions", "--project--");
  fs.mkdirSync(dir, { recursive: true });
  // New format: the operator session is a flat .jsonl file beside the session dirs.
  fs.writeFileSync(path.join(dir, "session-full.jsonl"), fixture("session-full.jsonl").split("<PROJECT>").join(root));
  // Old format: a parent session directory holding nested run transcripts.
  const parent = path.join(dir, "2026-08-22T10-54-55-817Z_01a0291b-ff49-7cb3-9f42-ab654a28dcfa");
  const subagentRun = path.join(parent, "230bf9e0-a7c9-4d18-8127-d3a279f2d26b", "run-0");
  fs.mkdirSync(subagentRun, { recursive: true });
  fs.writeFileSync(path.join(subagentRun, "session.jsonl"), fixture("session-old-subagent.jsonl").split("<PROJECT>").join(root));
  const operatorRun = path.join(parent, "d8bceb0d-823a-444f-8c4a-e0ecc4202f95", "run-0");
  fs.mkdirSync(operatorRun, { recursive: true });
  fs.writeFileSync(path.join(operatorRun, "session.jsonl"), fixture("session-change-only.jsonl").split("<PROJECT>").join(root));
  // The artifact copy beside the parent is not a session either.
  fs.mkdirSync(path.join(dir, "subagent-artifacts"), { recursive: true });
  fs.writeFileSync(
    path.join(dir, "subagent-artifacts", "230bf9e0-a7c9-4d18-8127-d3a279f2d26b_reviewer_0_transcript.jsonl"),
    fixture("session-old-subagent.jsonl").split("<PROJECT>").join(root),
  );

  const found = listTranscripts({ agentDir: agent, project: root });
  assert.deepEqual(
    found.map((entry) => entry.sessionId).sort(),
    ["sess-change", "sess-full"],
    "the old layout's unmarked transcript is discovered; the marked subagent and the artifact copy are not",
  );
  const { records, skipped } = reconstructProject({ agentDir: agent, project: root });
  assert.equal(records.length, 2);
  assert.equal(skipped.length, 0);
});

test("discovery: only the project's own transcripts are read, and subagent artifacts are not sessions", () => {
  const root = project();
  const agent = agentStore(root, { "session-full.jsonl": fixture("session-full.jsonl"), "session-change-only.jsonl": fixture("session-change-only.jsonl") });
  const other = path.join(agent, "sessions", "--other--");
  fs.mkdirSync(other, { recursive: true });
  fs.writeFileSync(path.join(other, "session-full.jsonl"), fixture("session-full.jsonl").split("<PROJECT>").join("/somewhere/else"));
  const subagentFile = path.join(agent, "sessions", "--project--", "x_subagent_y.jsonl");
  fs.writeFileSync(subagentFile, fixture("session-full.jsonl"));
  fs.mkdirSync(path.join(agent, "sessions", "subagent-artifacts--project--"), { recursive: true });
  fs.writeFileSync(
    path.join(agent, "sessions", "subagent-artifacts--project--", "session-full.jsonl"),
    fixture("session-full.jsonl"),
  );

  const found = listTranscripts({ agentDir: agent, project: root });
  assert.deepEqual(
    found.map((entry) => path.basename(entry.path)),
    ["session-change-only.jsonl", "session-full.jsonl"],
    "the other project and every subagent artifact are excluded",
  );
  assert.equal(piAgentDir({ PI_CODING_AGENT_DIR: "/custom/agent" }, "/home/x"), "/custom/agent");
  assert.equal(piAgentDir({}, "/home/x"), path.join("/home/x", ".pi", "agent"));
});

test("discovery: the pi-web archived-session store is read beside the agent store, deduped by session id (pi-web telemetry seam, issue 1179)", () => {
  const root = project();
  const agent = tempRoot("reconstruct-agent-piweb-");
  // The agent store keeps the CLI layout: sessions/<dir>/<file>.jsonl.
  fs.mkdirSync(path.join(agent, "sessions", "--project--"), { recursive: true });
  fs.writeFileSync(path.join(agent, "sessions", "--project--", "session-full.jsonl"), fixture("session-full.jsonl").split("<PROJECT>").join(root));
  // The pi-web store sits outside the agent dir: <dataDir>/archived-sessions/*.jsonl flat.
  const web = tempRoot("reconstruct-piweb-");
  const archived = path.join(web, "archived-sessions");
  fs.mkdirSync(archived, { recursive: true });
  fs.writeFileSync(path.join(archived, "2026-12-10T00-50-50-100Z_web-archived-session.jsonl"), fixture("session-change-only.jsonl").split("<PROJECT>").join(root));
  // A duplicate the two stores share answers once: pi-web's own id may match an
  // agent-store session (a CLI session archived by pi-web), the lower-path copy wins.
  fs.writeFileSync(path.join(archived, "2026-12-10T00-50-50-101Z_dup-session.jsonl"), fixture("session-full.jsonl").split("<PROJECT>").join(root));

  const found = listTranscripts({ agentDir: agent, project: root, piWebDataDir: web });
  const ids = found.map((entry) => entry.sessionId).sort();
  assert.deepEqual(ids, ["sess-change", "sess-full"], "both stores are read; the duplicated id answers once");

  // The agent store also keeps the loose new-layout sessions directly in
  // sessions/ (this machine's store): a root-level .jsonl file is a session.
  fs.writeFileSync(path.join(agent, "sessions", "2026-12-10T00-50-50-102Z_loose-session.jsonl"), fixture("session-multi-unit.jsonl").split("<PROJECT>").join(root));
  const loose = reconstructProject({ agentDir: agent, project: root, piWebDataDir: web });
  // sess-change answers once (web), sess-full answers once across the web
  // duplicate and the agent-store copy (the path order decides), and the
  // loose root-level session is read: a store the reader skips would drop it.
  assert.deepEqual(
    loose.records.map((r) => String(r.source ?? "")).sort(),
    ["pi:reconstruct=sess-change", "pi:reconstruct=sess-full", "pi:reconstruct=sess-multi"],
    "both stores and the loose new-layout sessions are all read; shared ids answer once",
  );
  assert.equal(loose.skipped.length, 0);
});

// ── The stats envelope (S2) ──────────────────────────────────────────────

test("stats: totals, the two breakdowns and the skipped rows are one JSON answer", () => {
  const root = project();
  const agent = agentStore(root, {
    "session-full.jsonl": fixture("session-full.jsonl"),
    "session-change-only.jsonl": fixture("session-change-only.jsonl"),
    "session-no-usage.jsonl": fixture("session-no-usage.jsonl"),
  });
  const { records, skipped } = reconstructProject({ agentDir: agent, project: root });
  const plain = statsOf({ project: root, records, skipped });
  assert.equal(plain.contract, RECONSTRUCT_CONTRACT_ID);
  assert.equal(plain.sessions, 2);
  assert.equal(plain.skipped, 1);
  assert.deepEqual(plain.totals, {
    sessions: 2,
    tokens: 413,
    turns: 3,
    input_tokens: 305,
    output_tokens: 36,
    cache_read_tokens: 60,
    cache_write_tokens: 1,
    reasoning_tokens: 11,
    model_ms: 2100,
  });
  assert.equal(plain.by_model, undefined, "no flag means no breakdown");

  const byModel = statsOf({ project: root, records, skipped, byModel: true });
  assert.deepEqual(byModel.by_model!.map((group) => group.model), ["qwen3.6", "other-model"]);
  assert.equal(byModel.by_model![0].tokens, 402);

  const byDate = statsOf({ project: root, records, skipped, byDate: true });
  assert.deepEqual(byDate.by_date!.map((group) => group.observed), ["2026-11-01", "2026-11-02"]);

  const filtered = run(["reconstruct", "stats", "--project", root], { env: { PI_CODING_AGENT_DIR: agent } });
  assert.equal(filtered.code, 0);
  const printed = JSON.parse(filtered.stdout);
  assert.equal(printed.contract, RECONSTRUCT_CONTRACT_ID);
  assert.equal(printed.sessions, 2);
  assert.equal(printed.by_model, undefined);
});

// ── Samples (S2) ─────────────────────────────────────────────────────────

test("samples: stdout carries one JSON line per record, and --jsonl writes the same dump", () => {
  const root = project();
  const agent = agentStore(root, {
    "session-full.jsonl": fixture("session-full.jsonl"),
    "session-change-only.jsonl": fixture("session-change-only.jsonl"),
  });
  const printed = run(["reconstruct", "samples", "--project", root], { env: { PI_CODING_AGENT_DIR: agent } });
  assert.equal(printed.code, 0);
  const lines = printed.stdout.trim().split("\n");
  assert.equal(lines.length, 2);
  assert.deepEqual(Object.keys(JSON.parse(lines[0])), [...TELEMETRY_SAMPLE_FIELDS]);
  assert.equal(JSON.parse(lines[0]).source, "pi:reconstruct=sess-change");

  const dump = path.join(root, "dump.jsonl");
  const written = run(["reconstruct", "samples", "--project", root, "--jsonl", dump], { env: { PI_CODING_AGENT_DIR: agent } });
  assert.equal(written.code, 0);
  assert.equal(fs.readFileSync(dump, "utf8"), printed.stdout, "the dump is byte-identical to stdout");
  assert.equal(JSON.parse(written.stdout).samples, 2);
});

// ── Merge (S3a) ──────────────────────────────────────────────────────────

test("merge: write adds only the sessions a destination does not already carry, across both source prefixes", () => {
  const root = project({ jsonl: true });
  const agent = agentStore(root, {
    "session-full.jsonl": fixture("session-full.jsonl"),
    "session-change-only.jsonl": fixture("session-change-only.jsonl"),
  });
  const jsonl = path.join(root, DEFAULT_JSONL);
  const ledger = path.join(root, "docs/workflow/TIER_COST.md");
  // The full session already reached both stores live: the same session id under
  // the live prefix must stop the reconstructed record from being counted twice.
  fs.writeFileSync(jsonl, `${JSON.stringify(liveRecord("pi:session=sess-full"))}\n`);
  fs.writeFileSync(ledger, ledgerText([liveRecord("pi:session=sess-full")]));

  const first = run(["reconstruct", "write", "--jsonl", jsonl, "--ledger", ledger], { cwd: root, env: { PI_CODING_AGENT_DIR: agent } });
  assert.equal(first.code, 0, first.stderr);
  const receipt = JSON.parse(first.stdout);
  assert.equal(receipt.reconstructed, 2);
  assert.equal(receipt.jsonl.added, 1);
  assert.equal(receipt.ledger.added, 1);

  const jsonlLines = fs.readFileSync(jsonl, "utf8").trim().split("\n").map((line) => JSON.parse(line));
  assert.deepEqual(jsonlLines.map((line) => sessionKeyOf(line.source)), ["sess-full", "sess-change"]);
  const ledgerTextNow = fs.readFileSync(ledger, "utf8");
  assert.equal(ledgerTextNow.split("\n").filter((line) => line.includes("pi:reconstruct=sess-change")).length, 1);
  assert.ok(ledgerTextNow.includes("| null | null | null | other-model | 0 | 11 | 1 |"), "the unattributed row is the documented projection");

  const second = run(["reconstruct", "write", "--jsonl", jsonl, "--ledger", ledger], { cwd: root, env: { PI_CODING_AGENT_DIR: agent } });
  assert.equal(second.code, 0);
  assert.deepEqual(JSON.parse(second.stdout).jsonl, { path: jsonl, status: "merged", added: 0, skipped: 2, filled: 0 });
  assert.deepEqual(JSON.parse(second.stdout).ledger, {
    path: ledger,
    status: "merged",
    added: 0,
    skipped: 2,
    // #1129: the live row the ledger already holds outranks the reconstruction's
    // window (`@2` rows carry no `ended_at`), so the skipped row is named stale.
    stale: ["sess-full"],
    // Issue #727: the receipt names the commit the write performed over the class
    // it appended to (`clean` here — nothing was left pending for the class).
    commit: { status: "clean", sha: null, paths: [] },
  });
});

test("merge: write refuses before writing anything when a destination is not a ledger", () => {
  const root = project();
  const agent = agentStore(root, { "session-full.jsonl": fixture("session-full.jsonl") });
  const jsonl = path.join(root, DEFAULT_JSONL);
  const ledger = path.join(root, "docs/workflow/TIER_COST.md");
  const before = fs.readFileSync(ledger, "utf8");
  fs.writeFileSync(ledger, "# no grammar here\n");
  const refused = run(["reconstruct", "write", "--jsonl", jsonl, "--ledger", ledger], { cwd: root, env: { PI_CODING_AGENT_DIR: agent } });
  assert.equal(refused.code, 2);
  assert.match(refused.stderr, /RECONSTRUCT REFUSAL —/);
  assert.equal(fs.existsSync(jsonl), false, "the JSONL was not created before the ledger was validated");
  assert.equal(fs.readFileSync(ledger, "utf8"), "# no grammar here\n");
  fs.writeFileSync(ledger, before);
});

test("merge: a missing ledger is absent when defaulted and a refusal when named", () => {
  const root = project({ ledger: false });
  const agent = agentStore(root, {});
  const defaulted = run(["reconstruct", "write"], { cwd: root, env: { PI_CODING_AGENT_DIR: agent } });
  assert.equal(defaulted.code, 0);
  assert.equal(JSON.parse(defaulted.stdout).ledger.status, "absent");
  assert.equal(fs.existsSync(path.join(root, "docs/workflow/TIER_COST.md")), false, "an absent ledger is never created");

  const named = run(["reconstruct", "write", "--ledger", path.join(root, "missing.md")], { cwd: root, env: { PI_CODING_AGENT_DIR: agent } });
  assert.equal(named.code, 2);
  assert.match(named.stderr, /RECONSTRUCT REFUSAL —/);
});

test("merge: an absent default ledger with records to merge is reported absent, and the JSONL still merges", () => {
  // External verify 2026-11-18, blocker 1: with at least one record the absent
  // default ledger used to be appended to anyway — ENOENT after the JSONL byte,
  // a refusal with a partial write, against the usage's own "an absent default
  // is reported as absent, never created".
  const root = project({ ledger: false });
  const agent = agentStore(root, { "session-full.jsonl": fixture("session-full.jsonl") });
  const answered = run(["reconstruct", "write"], { cwd: root, env: { PI_CODING_AGENT_DIR: agent } });
  assert.equal(answered.code, 0, answered.stderr);
  const receipt = JSON.parse(answered.stdout);
  assert.deepEqual(receipt.ledger, {
    path: path.join(root, "docs/workflow/TIER_COST.md"),
    status: "absent",
    added: 0,
    skipped: 0,
    // Issue #727: the absent ledger appended nothing, so the class had nothing
    // to commit and the receipt says so instead of implying a write.
    commit: { status: "clean", sha: null, paths: [] },
  });
  assert.equal(fs.existsSync(path.join(root, "docs/workflow/TIER_COST.md")), false, "an absent ledger is never created");
  assert.equal(receipt.jsonl.added, 1, "the JSONL destination still merges");
  assert.equal(fs.readFileSync(path.join(root, DEFAULT_JSONL), "utf8").trim().split("\n").length, 1);
});

test("merge: a ledger the append cannot satisfy refuses before the JSONL byte", () => {
  // Same class as the blocker, one step deeper: the ledger parses (the table is
  // readable) but the append refuses it (trailing prose), so the refusal has to
  // be raised while nothing is written — README: exit 2 refused, nothing written.
  const root = project();
  const agent = agentStore(root, { "session-full.jsonl": fixture("session-full.jsonl") });
  const jsonl = path.join(root, DEFAULT_JSONL);
  const ledger = path.join(root, "docs/workflow/TIER_COST.md");
  fs.appendFileSync(ledger, "\nTrailing prose after the table.\n");
  const refused = run(["reconstruct", "write"], { cwd: root, env: { PI_CODING_AGENT_DIR: agent } });
  assert.equal(refused.code, 2, refused.stdout);
  assert.match(refused.stderr, /RECONSTRUCT REFUSAL — .*last section/);
  assert.equal(fs.existsSync(jsonl), false, "the JSONL was not written before the ledger append was validated");
});

test("merge: the helpers answer the merge without a CLI, and the record text is the published order", () => {
  const root = project({ jsonl: true });
  const jsonl = path.join(root, DEFAULT_JSONL);
  const records = [liveRecord("pi:reconstruct=a")];
  assert.deepEqual(mergeIntoJsonl({ path: jsonl, records }), { added: 1, skipped: 0 });
  assert.deepEqual(mergeIntoJsonl({ path: jsonl, records }), { added: 0, skipped: 1 });
  const ledger = path.join(root, "docs/workflow/TIER_COST.md");
  assert.deepEqual(mergeIntoLedger({ path: ledger, records }), { added: 1, skipped: 0 });
  assert.deepEqual(mergeIntoLedger({ path: ledger, records }), { added: 0, skipped: 1 });
});

// ── The grammar (S2) ─────────────────────────────────────────────────────

test("grammar: an unknown operation, flag or missing value is a refusal, and nothing is written", () => {
  const root = project({ jsonl: true });
  const before = fs.readFileSync(path.join(root, DEFAULT_JSONL), "utf8");
  for (const argv of [
    ["reconstruct"],
    ["reconstruct", "bogus"],
    ["reconstruct", "stats", "--bogus"],
    ["reconstruct", "samples", "--jsonl"],
    ["reconstruct", "write", "extra"],
    ["telemetry"],
  ]) {
    const answered = run(argv, { cwd: root });
    assert.equal(answered.code, 2, `${argv.join(" ")} is refused`);
    assert.match(answered.stderr, /RECONSTRUCT REFUSAL —/);
    assert.equal(JSON.parse(answered.stdout).contract, RECONSTRUCT_CONTRACT_ID);
    assert.equal(JSON.parse(answered.stdout).error, "refusal");
  }
  assert.equal(fs.readFileSync(path.join(root, DEFAULT_JSONL), "utf8"), before, "no destination was touched");
});

// ── The live-tree guard (S3a) ────────────────────────────────────────────

test("write touches nothing outside the two destinations it names", () => {
  const root = project({ jsonl: true });
  const agent = agentStore(root, { "session-full.jsonl": fixture("session-full.jsonl") });
  const snapshot = (): Record<string, string> => {
    const seen: Record<string, string> = {};
    const walk = (dir: string): void => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else seen[path.relative(root, full)] = fs.readFileSync(full, "utf8");
      }
    };
    walk(root);
    return seen;
  };
  const before = snapshot();
  const runOnce = run(["reconstruct", "write"], { cwd: root, env: { PI_CODING_AGENT_DIR: agent } });
  assert.equal(runOnce.code, 0, runOnce.stderr);
  const after = snapshot();
  const changed = Object.keys({ ...before, ...after }).filter((file) => before[file] !== after[file]);
  assert.deepEqual(changed.sort(), [".pi/.telemetry/sessions.jsonl", "docs/workflow/TIER_COST.md"]);
});

// ── The bin (S2) ─────────────────────────────────────────────────────────

test("bin: `agentic-workflow telemetry reconstruct stats` answers through the real binary", () => {
  const root = project();
  const agent = agentStore(root, { "session-full.jsonl": fixture("session-full.jsonl") });
  const spawned = spawnSync(
    process.execPath,
    [BIN, "telemetry", "reconstruct", "stats", "--project", root],
    { encoding: "utf8", env: { ...process.env, PI_CODING_AGENT_DIR: agent, PI_WEB_DATA_DIR: path.join(agent, "no-web-store") } },
  );
  assert.equal(spawned.status, 0, spawned.stderr);
  const receipt = JSON.parse(spawned.stdout);
  assert.equal(receipt.contract, RECONSTRUCT_CONTRACT_ID);
  assert.equal(receipt.totals.tokens, 402);
});

// ── The merge driver's reconciliation trigger (issue #630 S4) ────────────

test("write: the reconciliation arms the telemetry merge driver and says so", () => {
  const root = project({ jsonl: true });
  const agent = agentStore(root, { "session-full.jsonl": fixture("session-full.jsonl") });
  const git = (args: string[]) => spawnSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd: root, encoding: "utf8" });
  assert.equal(git(["init", "-q", "-b", "main"]).status, 0);

  const written = run(["reconstruct", "write"], { cwd: root, env: { PI_CODING_AGENT_DIR: agent } });
  assert.equal(written.code, 0, written.stderr);
  const receipt = JSON.parse(written.stdout);
  assert.equal(receipt.merge_driver.status, "armed");
  assert.equal(receipt.merge_driver.driver, "agentic-shared-telemetry");
  assert.equal(receipt.merge_driver.declared, false, "the trigger arms the config, never the tracked declaration");
  assert.equal(receipt.merge_driver.next, "agentic-workflow telemetry merge-install");
  const armed = git(["config", "--local", "--get", "merge.agentic-shared-telemetry.driver"]);
  assert.equal(armed.status, 0, "the driver key is armed in the checkout");
  assert.ok(armed.stdout.includes("telemetry %O %A %B %L"));

  // Idempotent: the second reconciliation finds the key already armed.
  const second = run(["reconstruct", "write"], { cwd: root, env: { PI_CODING_AGENT_DIR: agent } });
  assert.equal(second.code, 0, second.stderr);
  assert.equal(JSON.parse(second.stdout).merge_driver.status, "unchanged");
});

test("write: a project that is not a checkout reports the driver unavailable and still writes", () => {
  const root = project({ jsonl: true });
  const agent = agentStore(root, { "session-full.jsonl": fixture("session-full.jsonl") });
  const written = run(["reconstruct", "write"], { cwd: root, env: { PI_CODING_AGENT_DIR: agent } });
  assert.equal(written.code, 0, written.stderr);
  const receipt = JSON.parse(written.stdout);
  assert.equal(receipt.merge_driver.status, "unavailable");
  assert.equal(receipt.merge_driver.detail, "not a git checkout");
  assert.equal(receipt.jsonl.added, 1, "the write landed anyway");
});

// ── Attribution (issue #947, D1 — the A+ rule) ──────────────────────────
//
// D1: a reconstructed sample's `unit` is decided from the transcript's own
// worktree evidence (the worktree path a session's own commands name) or a
// unit-doc WRITE (a write/edit tool call on a path under
// `docs/(features|fix)/<NN-slug>/`), never from a read/grep mention; the
// answer is resolved against the target tree's real unit census; absence or
// ambiguity refuses to `unit: null`. `source` keeps the reconstruct prefix.

/** A throwaway project whose unit census holds two real unit directories. */
function censusProject() {
  const root = project();
  fs.mkdirSync(path.join(root, "docs/features/424-attribution-honesty"), { recursive: true });
  fs.mkdirSync(path.join(root, "docs/features/425-something-else"), { recursive: true });
  return root;
}

/** The attribution verdict a reconstruction answers for one fixture. */
function attributionOf(name: string): any {
  const root = censusProject();
  const agent = agentStore(root, { [`${name}.jsonl`]: fixture(`${name}.jsonl`) });
  const { records } = reconstructProject({ agentDir: agent, project: root });
  assert.equal(records.length, 1, `${name} answers exactly one record`);
  return records[0];
}

test("attribution: a session whose own commands name one worktree carries that unit", () => {
  const record = attributionOf("session-worktree");
  assert.equal(record.unit, "424-attribution-honesty", "the worktree evidence decides the unit");
});

test("attribution: a unit-doc WRITE session carries its unit", () => {
  const record = attributionOf("session-unit-doc-write");
  assert.equal(record.unit, "424-attribution-honesty", "the write to the unit doc decides the unit");
});

test("attribution: a read-only mention of a unit doc attributes nothing", () => {
  const record = attributionOf("session-unit-read-only");
  assert.equal(record.unit, null, "read/grep mentions never attribute");
});

test("attribution: a session naming more than one unit stays null", () => {
  const record = attributionOf("session-multi-unit");
  assert.equal(record.unit, null, "ambiguous evidence refuses to null");
});

test("attribution: an evidence-less session stays null", () => {
  const record = attributionOf("session-full");
  assert.equal(record.unit, null, "no evidence means no attribution");
});

test("attribution: worktree evidence the target census cannot resolve stays null", () => {
  const record = attributionOf("session-unknown-unit");
  assert.equal(record.unit, null, "the resolved unit must exist in the target tree's census");
});

test("attribution: an attributed reconstructed row keeps its reconstruct prefix, and conflict refuses", () => {
  const record = attributionOf("session-worktree");
  assert.ok((record.source as string).startsWith("pi:reconstruct="), "attribution fills unit only — the source prefix is never rewritten");
  assert.equal(sessionKeyOf(record.source as string), "sess-worktree");
  const conflict = attributionOf("session-unit-doc-write");
  assert.equal(conflict.source, "pi:reconstruct=sess-unit-write");
});

test("attribution: the write receipt reports the attribution source per row and the unattributed count", () => {
  const root = censusProject();
  const agent = agentStore(root, {
    "session-worktree.jsonl": fixture("session-worktree.jsonl"),
    "session-unit-doc-write.jsonl": fixture("session-unit-doc-write.jsonl"),
    "session-unit-read-only.jsonl": fixture("session-unit-read-only.jsonl"),
  });
  const jsonl = path.join(root, DEFAULT_JSONL);
  const ledger = path.join(root, "docs/workflow/TIER_COST.md");
  const written = run(["reconstruct", "write", "--jsonl", jsonl, "--ledger", ledger], { cwd: root, env: { PI_CODING_AGENT_DIR: agent } });
  assert.equal(written.code, 0, written.stderr);
  const receipt = JSON.parse(written.stdout);
  assert.ok(receipt.attribution !== undefined, "the receipt names the attribution answers");
  assert.equal(receipt.attribution.attributed, 2, "two rows answer a unit");
  assert.equal(receipt.attribution.unattributed, 1, "the read-only session stays unattributed");
  const rows = fs.readFileSync(jsonl, "utf8").trim().split("\n").map((line) => JSON.parse(line));
  const bySession = Object.fromEntries(rows.map((row) => [sessionKeyOf(row.source), row]));
  assert.equal(bySession["sess-worktree"].unit, "424-attribution-honesty");
  assert.equal(bySession["sess-unit-write"].unit, "424-attribution-honesty");
  assert.equal(bySession["sess-read-only"].unit, null);
  assert.ok(rows.every((row) => row.source.startsWith("pi:reconstruct=")));
});

// ── #946 slice 1 × #948: the two writers' identity grammars disagree ──────
//
// `sessionKeyOf` (#623 S6 / #638) strips a producer prefix and keys the ledger's
// one-row-per-session guard on what follows it: for a live per-phase row
// (`pi:session=<id>#<phase>`, D1) that is `<id>#<phase>`. A reconstruction that
// declared the session id alone (`pi:reconstruct=<id>`) therefore reads as a
// different session from every per-phase row the live sink wrote for it, which is
// what the receipt's top-level `source_disagreements` names before the operator
// merges. The two destinations' own blocks keep the shape their cases pin.

test("the write receipt names a reconstructed row whose source a live per-phase row already shares, and still merges it", () => {
  const root = project();
  const agent = agentStore(root, { "session-worktree.jsonl": fixture("session-worktree.jsonl") });
  const jsonl = path.join(root, DEFAULT_JSONL);
  fs.mkdirSync(path.dirname(jsonl), { recursive: true });
  fs.writeFileSync(jsonl, `${JSON.stringify(liveRecord("pi:session=sess-worktree#execute-phase", { tokens: 999 }))}\n`);
  const written = run(["reconstruct", "write", "--jsonl", jsonl, "--ledger", path.join(root, "docs/workflow/TIER_COST.md")], {
    cwd: root,
    env: { PI_CODING_AGENT_DIR: agent },
  });
  assert.equal(written.code, 0, written.stderr);
  const receipt = JSON.parse(written.stdout);
  assert.equal(receipt.jsonl.added, 1, "the merge appends: the two sources are not equal keys, so nothing was overwritten");
  assert.equal(receipt.source_disagreements.length, 1, "the receipt says which session id the two writers spell differently");
  assert.equal(receipt.source_disagreements[0].session, "sess-worktree");
  assert.equal(receipt.source_disagreements[0].existing, "pi:session=sess-worktree#execute-phase");
  assert.equal(receipt.source_disagreements[0].incoming, "pi:reconstruct=sess-worktree");
  assert.equal(fs.readFileSync(jsonl, "utf8").trim().split("\n").length, 2, "both rows stand in the store: the live row is never touched");
});

test("a store with no differing spelling of the session answers an empty source_disagreements list", () => {
  const root = project();
  const agent = agentStore(root, { "session-worktree.jsonl": fixture("session-worktree.jsonl") });
  const jsonl = path.join(root, DEFAULT_JSONL);
  const written = run(["reconstruct", "write", "--jsonl", jsonl, "--ledger", path.join(root, "docs/workflow/TIER_COST.md")], {
    cwd: root,
    env: { PI_CODING_AGENT_DIR: agent },
  });
  assert.equal(written.code, 0, written.stderr);
  const receipt = JSON.parse(written.stdout);
  assert.deepEqual(receipt.source_disagreements, []);
});

test("merge: a reconstructed row already in the store gets its null corpus cells filled in place, from the transcript", () => {
  const root = project();
  const agent = agentStore(root, { "session-corpus.jsonl": fixture("session-corpus.jsonl") });
  const jsonl = path.join(root, DEFAULT_JSONL);
  fs.mkdirSync(path.dirname(jsonl), { recursive: true });
  const stale = liveRecord("pi:reconstruct=sess-corpus", { tools: null, subcommands: null, skills: null, mcps: null, tokens: 951 });
  fs.writeFileSync(jsonl, `${JSON.stringify(stale)}\n`);
  const written = run(["reconstruct", "write", "--jsonl", jsonl, "--ledger", path.join(root, "docs/workflow/TIER_COST.md")], {
    cwd: root,
    env: { PI_CODING_AGENT_DIR: agent },
  });
  assert.equal(written.code, 0, written.stderr);
  const rows = fs.readFileSync(jsonl, "utf8").trim().split("\n").map((line) => JSON.parse(line));
  assert.equal(rows.length, 1, "the fill is in place: no second row for the session");
  assert.equal(rows[0].tools, "agentic_workflow_run,bash,edit");
  assert.equal(rows[0].subcommands, "diff-guard,phase-lint");
  assert.equal(rows[0].skills, "unit-lane");
  assert.equal(rows[0].mcps, null, "absence stays absence: the transcript cannot observe mcps");
  assert.equal(rows[0].tokens, 951, "only the null corpus cells are filled; every measured cell of the row stands");
  const second = run(["reconstruct", "write", "--jsonl", jsonl, "--ledger", path.join(root, "docs/workflow/TIER_COST.md")], {
    cwd: root,
    env: { PI_CODING_AGENT_DIR: agent },
  });
  assert.equal(second.code, 0, second.stderr);
  assert.equal(fs.readFileSync(jsonl, "utf8").trim().split("\n").length, 1, "a second run adds nothing");
});

test("merge: a live row's corpus cells are never touched — the live sink is the row's owner", () => {
  const root = project();
  const agent = agentStore(root, { "session-corpus.jsonl": fixture("session-corpus.jsonl") });
  const jsonl = path.join(root, DEFAULT_JSONL);
  fs.mkdirSync(path.dirname(jsonl), { recursive: true });
  const live = liveRecord("pi:session=sess-corpus#execute-phase", { tools: "read", subcommands: null, skills: null, mcps: null });
  fs.writeFileSync(jsonl, `${JSON.stringify(live)}\n`);
  const written = run(["reconstruct", "write", "--jsonl", jsonl, "--ledger", path.join(root, "docs/workflow/TIER_COST.md")], {
    cwd: root,
    env: { PI_CODING_AGENT_DIR: agent },
  });
  assert.equal(written.code, 0, written.stderr);
  const rows = fs.readFileSync(jsonl, "utf8").trim().split("\n").map((line) => JSON.parse(line));
  const liveRow = rows.find((row) => row.source === "pi:session=sess-corpus#execute-phase");
  assert.deepEqual(liveRow, live, "the live row stands untouched, its null cells included");
});

test("merge: a cell a prior run already filled is never rewritten, and an @2 ledger row carries no corpus column", () => {
  const root = project();
  const agent = agentStore(root, { "session-corpus.jsonl": fixture("session-corpus.jsonl") });
  const jsonl = path.join(root, DEFAULT_JSONL);
  fs.mkdirSync(path.dirname(jsonl), { recursive: true });
  const stale = liveRecord("pi:reconstruct=sess-corpus", { tools: "read", subcommands: null, skills: null, mcps: null });
  fs.writeFileSync(jsonl, `${JSON.stringify(stale)}\n`);
  const written = run(["reconstruct", "write", "--jsonl", jsonl, "--ledger", path.join(root, "docs/workflow/TIER_COST.md")], {
    cwd: root,
    env: { PI_CODING_AGENT_DIR: agent },
  });
  assert.equal(written.code, 0, written.stderr);
  const rows = fs.readFileSync(jsonl, "utf8").trim().split("\n").map((line) => JSON.parse(line));
  assert.equal(rows[0].tools, "read", "a filled cell is the row's own answer and is never rewritten");
  assert.equal(rows[0].subcommands, "diff-guard,phase-lint", "an empty cell is filled");
  const ledger = fs.readFileSync(path.join(root, "docs/workflow/TIER_COST.md"), "utf8");
  const ledgerLine = ledger.split("\n").filter((line) => line.includes("pi:reconstruct=sess-corpus")).at(-1);
  assert.ok(ledgerLine !== undefined, "@2 ledger merges the row it does not carry");
  assert.equal(ledgerLine.includes("diff-guard"), false, "the @2 grammar declares no corpus column, so the ledger row carries none");
});

// ── #1030 P2: the transcript's real fields (S3, S4, S5, S6) ───────────────
//
// S6's own rule applied: every claim below was re-verified against the live
// store on 2026-12-22 (1242 transcripts, 9926 `pi-workflows:tool-timing` events,
// 4 executed `mcp__*` tool results, 5 distinct `stopReason` values). A
// `pi-workflows:tool-timing` custom entry carries toolCallId/toolName/startedAt/
// completedAt/durationMs/isError — so `tool_ms`, the session window and the
// per-tool breakdown answer; `mcp__` names DO appear in an executed toolResult's
// `toolName`, so `mcps` answers; `stopReason` + `errorMessage` answer the abort
// classes and the wait that follows a failed turn answers `stall_ms`.

/** The C2 tail one JSONL row carries beyond the published 27 fields. */
function tailOf(row: Record<string, unknown>): Record<string, unknown> {
  const published = new Set<string>(TELEMETRY_SAMPLE_FIELDS as readonly string[]);
  return Object.fromEntries(Object.entries(row).filter(([key]) => !published.has(key)));
}

/** The rows of a JSONL store, parsed. */
function jsonlRows(file: string): Array<Record<string, unknown>> {
  return fs.readFileSync(file, "utf8").trim().split("\n").map((line) => JSON.parse(line) as Record<string, unknown>);
}

test("P2 records: tool-timing answers tool_ms, the session window and the per-tool breakdown", () => {
  const { record } = reconstructRecord(path.join(FIXTURES, "session-tail.jsonl"));
  assert.ok(record);
  // tool-timing durations: 2000 + 1500 + 250; the model's own durations are
  // 400 + 300 + 100 + 50 and are never charged to the tool budget.
  assert.equal(record.tool_ms, 3750, "tool_ms sums the tool-timing durations and nothing else");
  assert.equal(record.model_ms, 850, "model_ms stays the assistant durations");
  assert.equal(record.started_at, "2026-11-10T09:00:00.000Z", "the window's first edge is the transcript's first timestamp");
  assert.equal(record.ended_at, "2026-11-10T09:01:00.000Z", "the window's second edge is the session's last entry");
  assert.equal(record.duration_ms, 60_000, "duration is wall clock between the two edges, never model time");
  assert.equal(record.turns, 4, "every assistant message counts, failed turns included");
});

test("P2 records: the JSONL line carries the C2 tail; the ledger projection stays the 27 columns", () => {
  const root = project();
  const agent = agentStore(root, { "session-tail.jsonl": fixture("session-tail.jsonl") });
  const jsonl = path.join(root, DEFAULT_JSONL);
  const written = run(["reconstruct", "write", "--jsonl", jsonl, "--ledger", path.join(root, "docs/workflow/TIER_COST.md")], {
    cwd: root,
    env: { PI_CODING_AGENT_DIR: agent },
  });
  assert.equal(written.code, 0, written.stderr);
  const [row] = jsonlRows(jsonl);
  assert.deepEqual(Object.keys(row).slice(0, TELEMETRY_SAMPLE_FIELDS.length), [...TELEMETRY_SAMPLE_FIELDS], "the published fields lead the line");
  const tail = tailOf(row);
  assert.equal(tail.aborts, "cancel-signal=1,hard-failure=1,provider-retryable=1", "the closed abort ledger");
  assert.equal(tail.stall_ms, 40_000, "only the three post-failure gaps are stall: 17s + 20s + 3s, sequential failures never double-count");
  assert.equal(tail.stall_cause, "provider-retryable", "the class that caused the biggest stall");
  assert.ok(String(tail.error).startsWith("401:"), "bounded text of the last failed turn's error");
  assert.ok(String(tail.error).length <= 200, "bounded error text stays within the tail limit");
  assert.deepEqual(JSON.parse(String(row.tools_by_name)), { bash: 1500, "mcp__nan_search__web_search": 250, read: 2000 }, "one per-tool record for the JSONL tail");

  const ledgerTextOut = fs.readFileSync(path.join(root, "docs/workflow/TIER_COST.md"), "utf8");
  const ledgerLine = ledgerTextOut.split("\n").filter((line) => line.includes("pi:reconstruct=sess-tail")).at(-1) ?? "";
  assert.equal(ledgerLine.includes("stall_ms"), false, "the ledger row never carries the tail");
  assert.equal(ledgerLine.includes("aborts"), false, "the ledger row never carries the tail");
});

test("P2 mcps: an executed mcp__ name answers the mcps cell instead of refusing the whole category", () => {
  const { record } = reconstructRecord(path.join(FIXTURES, "session-tail.jsonl"));
  assert.ok(record);
  assert.equal(record.mcps, "nan_search", "the middle segment of the executed mcp__<server>__<tool> name");
  assert.equal(record.tools, "bash,mcp__nan_search__web_search,read", "the executed tool names stand as the corpus cell");
  assert.equal(corpusHonesty().mcps.status, "honest", "the verdict names the observed evidence, not the refused catalog mention");
  assert.equal(corpusHonesty().mcps.source, "executed mcp__ toolResult/toolCall names");
});

test("P2 aborts: stopReason + errorMessage alone classify every failed turn and never subdivide cancel-signal", () => {
  const { record } = reconstructRecord(path.join(FIXTURES, "session-tail.jsonl"));
  assert.ok(record);
  assert.equal(reconstructRecord(path.join(FIXTURES, "session-tail.jsonl")).tail!.aborts, "cancel-signal=1,hard-failure=1,provider-retryable=1");
  // The clean session states its zeros as measured zeros, never absence.
  const clean = reconstructRecord(path.join(FIXTURES, "session-full.jsonl"));
  assert.equal(clean.tail!.aborts, "cancel-signal=0,hard-failure=0,provider-retryable=0");
  assert.equal(clean.tail!.stall_ms, 0, "no failed turn means no wait to charge");
});

test("P2 stall: a failed turn's wait is a separated budget, never model time", () => {
  const { record, tail } = reconstructRecord(path.join(FIXTURES, "session-tail.jsonl"));
  assert.ok(record && tail);
  assert.equal(tail.stall_ms, 40_000);
  assert.equal(tail.stall_cause, "provider-retryable");
  const clean = reconstructRecord(path.join(FIXTURES, "session-full.jsonl"));
  assert.equal(clean.tail!.stall_ms, 0);
  assert.equal(clean.tail!.stall_cause, null);
});

test("P2 absence: a transcript with no tool-timing keeps tool_ms null, never a zero", () => {
  const { record } = reconstructRecord(path.join(FIXTURES, "session-full.jsonl"));
  assert.ok(record);
  assert.equal(record.tool_ms, null, "the window is measured from timestamps, the tool budget is not");
  assert.equal(record.started_at, "2026-11-01T09:00:00.000Z");
  assert.equal(record.duration_ms, 5000, "the window is the first and last entry's own distance");
});

test("P2 docstring claims: the transcript no longer claims to lack tool durations, a window, or mcps", () => {
  const source = fs.readFileSync(path.join(HERE, "..", "src", "telemetry", "reconstruct.ts"), "utf8");
  assert.equal(/a transcript has no branch, no PR, no tool\s*\n?\s*durations/i.test(source), false, "the false claim is corrected");
  assert.equal(/`mcp__` is never an executed name in a transcript/.test(source), false, "the false claim is corrected");
  assert.equal(/an mcp mention is a catalog offer, not an observation/.test(source), false, "the refused verdict no longer rides an unverified absence");
});

// ── #1129: the no-ping-pong property (S2/S4) ─────────────────────────────
//
// The unitary suite drives the reconstructor's merge against a ledger that
// already carries the session's row. A reconstruction whose transcript window
// ends at or before the row the ledger holds is stale and must not rewrite that
// row; a fresher reconstruction wins. The second lane pins the CLI receipt: a
// skipped-as-stale row is named in `ledger.stale`, never left silent.

test("#1129 merge: a stale reconstruction leaves the ledger byte-identical and names the row stale", () => {
  const root = project({ jsonl: true });
  const ledger = path.join(root, "docs/workflow/TIER_COST.md");
  const record = liveRecord("pi:reconstruct=sess-full", {
    tokens: 402,
    started_at: "2026-11-01T09:00:00.000Z",
    ended_at: "2026-11-01T09:00:05.000Z",
  });
  // The ledger already holds the same session's row, settled LATER than the
  // reconstruction's own window (the live sink wrote it in-band).
  const fresher = liveRecord("pi:session=sess-full", {
    tokens: 4100,
    started_at: "2026-11-01T09:00:00.000Z",
    ended_at: "2026-11-01T10:00:00.000Z",
  });
  fs.writeFileSync(ledger, ledgerText([fresher as Record<string, unknown>]));
  const before = fs.readFileSync(ledger, "utf8");

  assert.deepEqual(mergeIntoLedger({ path: ledger, records: [record] }), { added: 0, skipped: 1 });
  assert.equal(fs.readFileSync(ledger, "utf8"), before, "the stale reconstruction did not rewrite the fresher live row");
});

test("#1129 merge: a fresher emission replaces the session's stale row and leaves one row", () => {
  const root = project({ jsonl: true });
  const ledger = path.join(root, "docs/workflow/TIER_COST.md");
  const stale = liveRecord("pi:session=sess-full", {
    tokens: 100,
    started_at: "2026-11-01T08:00:00.000Z",
    ended_at: "2026-11-01T08:30:00.000Z",
  });
  fs.writeFileSync(ledger, ledgerText([stale as Record<string, unknown>]));
  const fresh = liveRecord("pi:reconstruct=sess-full", {
    tokens: 4100,
    started_at: "2026-11-01T09:00:00.000Z",
    ended_at: "2026-11-01T09:30:00.000Z",
  });
  // A fresher row goes through the same one-row-per-session replacement guard
  // the live sink uses (#623 S6) — it replaces, never appends a second row.
  appendLedgerSample({ ledgerPath: ledger, sample: fresh });
  const parsed = parseLedger(fs.readFileSync(ledger, "utf8"));
  assert.ok(!("error" in parsed));
  assert.equal(parsed.rows.length, 1, "still one row per session");
  assert.equal(parsed.rows[0].tokens, 4100, "the fresher emission owns the final numbers");
});

test("#1129 receipt: a skipped-as-stale row is named in ledger.stale, never left silent", () => {
  const root = project({ jsonl: true });
  const agent = agentStore(root, { "session-full.jsonl": fixture("session-full.jsonl") });
  const ledger = path.join(root, "docs/workflow/TIER_COST.md");
  // A live row settled later than the transcript's own window (fixture window
  // ends 2026-11-01T09:00:05).
  const live = liveRecord("pi:session=sess-full", {
    tokens: 4100,
    started_at: "2026-11-01T09:00:00.000Z",
    ended_at: "2026-11-01T12:00:00.000Z",
  });
  fs.writeFileSync(ledger, ledgerText([live as Record<string, unknown>]));
  const before = fs.readFileSync(ledger, "utf8");

  const answered = run(["reconstruct", "write", "--jsonl", path.join(root, DEFAULT_JSONL), "--ledger", ledger], { cwd: root, env: { PI_CODING_AGENT_DIR: agent } });
  assert.equal(answered.code, 0, answered.stderr);
  const receipt = JSON.parse(answered.stdout);
  assert.equal(receipt.ledger.added, 0, "the stale reconstruction added no row");
  assert.equal(receipt.ledger.skipped, 1, "the existing session's row was skipped");
  assert.deepEqual(receipt.ledger.stale, ["sess-full"], "the receipt names the row it skipped as stale");
  assert.equal(fs.readFileSync(ledger, "utf8"), before, "the live row survived untouched, byte for byte");
});
