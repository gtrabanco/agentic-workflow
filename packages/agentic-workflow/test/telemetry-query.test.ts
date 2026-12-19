// test-obligation: protects=packages/agentic-workflow/src/telemetry/query.ts obligations=contract,failure-path,boundary
/**
 * telemetry-query.test.ts — `telemetry query` and `telemetry export`
 * (issue #855, unit `docs/features/855-telemetry-analytics/`).
 *
 * The corpus is a throwaway project (`mktemp -d`) holding a per-session JSONL
 * store and a ledger, never the repository's own telemetry: the commands write
 * nothing, but a case that read the live corpus would answer differently on the
 * next session.
 *
 * Four rules, one case each:
 *
 *  - **The filters intersect.** Naming a PR, a unit, a model, a phase and a day
 *    range narrows the corpus by all of them — never by the last one named.
 *  - **A sum counts only what was measured.** A `null` cell (a disabled or
 *    unobserved stat) contributes nothing to a group's sum and reads back as
 *    `null` in the row and in the export: absent, never a zero.
 *  - **Elapsed time is derived at read time** from the samples' own window
 *    (earliest `started_at` to latest `ended_at`), and a group whose samples
 *    carry no window answers `null` instead of a made-up duration.
 *  - **A refusal names what it rejected** and writes nothing.
 *
 * Red-first: the module this suite imports does not exist until P3 lands.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { TELEMETRY_PHASE_SOURCE_DISCRIMINATOR, TELEMETRY_SAMPLE_FIELDS } from "@gtrabanco/agentic-workflow-schema";

import { tempRoot } from "../../../scripts/temp-root.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BIN = path.join(HERE, "..", "bin", "agentic-workflow.ts");

/** One published sample, every field named, with overrides per case. */
type Sample = Record<string, string | number | null>;

function sample(overrides: Sample = {}): Sample {
  return {
    unit: "855-telemetry-analytics",
    phase: "execute-phase",
    version: "5.0.1",
    model: "glm5.3-flash",
    changed_paths: 4,
    tokens: 1000,
    turns: 3,
    input_tokens: 600,
    output_tokens: 300,
    cache_read_tokens: 60,
    cache_write_tokens: 20,
    reasoning_tokens: 20,
    model_ms: 900,
    tool_ms: 60,
    observed: "2026-12-07",
    source: "pi:session=a",
    provider: "nan",
    pr: 856,
    issue: 855,
    title: "telemetry analytics, widened",
    started_at: "2026-12-07T09:00:00Z",
    ended_at: "2026-12-07T10:00:00Z",
    duration_ms: 3_600_000,
    subcommands: "execute-phase",
    skills: "execute-phase",
    tools: "bash,edit",
    mcps: "serena",
    ...overrides,
  };
}

/** A throwaway project holding one JSONL store and, unless asked otherwise, a ledger. */
interface ProjectOptions {
  samples: Sample[];
  ledger?: boolean;
}

function project({ samples, ledger = true }: ProjectOptions): { root: string; jsonl: string; ledger: string } {
  const root = tempRoot("telemetry-query-");
  fs.mkdirSync(path.join(root, ".pi/.telemetry"), { recursive: true });
  const jsonl = path.join(root, ".pi/.telemetry/sessions.jsonl");
  fs.writeFileSync(jsonl, samples.map((entry) => `${JSON.stringify(entry)}\n`).join(""));
  const ledgerPath = path.join(root, "docs/workflow/TIER_COST.md");
  if (ledger) {
    fs.mkdirSync(path.join(root, "docs/workflow"), { recursive: true });
    fs.writeFileSync(ledgerPath, ledgerFixture([sample({ source: "pi:session=ledger", unit: "111-a-ledger-only", tokens: 5 })]));
  }
  return { root, jsonl, ledger: ledgerPath };
}

/** A `tier-cost@2` ledger, the generation a project's committed file declares. */
function ledgerFixture(rows: Sample[]): string {
  const columns = TELEMETRY_SAMPLE_FIELDS.slice(0, 16);
  const block = columns.map((column) => `${column} | \`x\` | what it holds`).join("\n");
  return [
    "# Measured acceptance",
    "",
    "```text",
    "tier-cost@2",
    "column | shape | what it holds",
    block,
    "```",
    "",
    `| ${columns.join(" | ")} |`,
    `|${columns.map(() => "---").join("|")}|`,
    ...rows.map((row) => `| ${columns.map((column) => String(row[column] ?? "null")).join(" | ")} |`),
    "",
  ].join("\n");
}

/** Run the real binary with captured streams. */
interface RunResult {
  code: number | null;
  stdout: string;
  stderr: string;
}

function run(argv: string[], cwd: string): RunResult {
  const result = spawnSync(process.execPath, [BIN, "telemetry", ...argv], { cwd, encoding: "utf8" });
  return { code: result.status, stdout: result.stdout, stderr: result.stderr };
}

/** The rows of a CSV answer, quotes and doubled quotes honoured. */
function csvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  for (let at = 0; at < text.length; at += 1) {
    const char = text[at];
    if (quoted) {
      if (char === '"' && text[at + 1] === '"') {
        cell += '"';
        at += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
      continue;
    }
    if (char === '"') {
      quoted = true;
      continue;
    }
    if (char === ",") {
      row.push(cell);
      cell = "";
      continue;
    }
    if (char === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      continue;
    }
    if (char !== "\r") cell += char;
  }
  if (cell !== "" || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

/** Run a command that answers JSON on stdout, and parse it. */
function json(argv: string[], cwd: string): any {
  const result = run(argv, cwd);
  assert.equal(result.code, 0, `${argv.join(" ")} exited ${result.code}: ${result.stderr}`);
  return JSON.parse(result.stdout);
}

/** Four samples that differ in every criterion the filters name. */
const CORPUS = [
  sample({ source: "pi:session=1", pr: 856, unit: "855-telemetry-analytics", model: "glm5.3-flash", phase: "execute-phase", observed: "2026-12-07", started_at: "2026-12-07T09:00:00Z", ended_at: "2026-12-07T10:00:00Z", tokens: 1000 }),
  sample({ source: "pi:session=2", pr: 856, unit: "855-telemetry-analytics", model: "qwen3.6", phase: "review-change", observed: "2026-12-08", started_at: "2026-12-08T11:00:00Z", ended_at: "2026-12-08T11:30:00Z", tokens: 500 }),
  sample({ source: "pi:session=3", pr: 900, unit: "900-other", model: "glm5.3-flash", phase: "execute-phase", observed: "2026-12-01", tokens: 300, started_at: "2026-12-01T09:00:00Z", ended_at: "2026-12-01T09:10:00Z" }),
  sample({ source: "pi:session=4", pr: null, unit: "855-telemetry-analytics", model: null, phase: null, observed: "2026-11-20", tokens: null, started_at: null, ended_at: null, duration_ms: null }),
];

test("query answers the declared contract, names its source, and reads the JSONL by default", () => {
  const { root, jsonl } = project({ samples: CORPUS, ledger: false });
  const answer = json(["query", "--root", root], root);
  assert.equal(answer.contract, "telemetry-query@1");
  assert.deepEqual(answer.source, { kind: "jsonl", path: jsonl });
  assert.equal(answer.samples, 4);
  assert.deepEqual(Object.keys(answer.rows[0]), [...TELEMETRY_SAMPLE_FIELDS], "a row carries the published field order");
  assert.equal(answer.by, null, "no aggregation unless one is asked for");
});

test("the filters intersect: PR, unit, model, phase and a day range narrow together", () => {
  const { root } = project({ samples: CORPUS, ledger: false });
  const narrowed = json([
    "query", "--root", root,
    "--pr", "856", "--unit", "855-telemetry-analytics", "--model", "glm5.3-flash",
    "--phase", "execute-phase", "--from", "2026-12-01", "--to", "2026-12-07",
  ], root);
  assert.equal(narrowed.samples, 1);
  assert.equal(narrowed.rows[0].source, "pi:session=1");

  const byPhase = json(["query", "--root", root, "--phase", "execute-phase"], root);
  assert.deepEqual(byPhase.rows.map((row: Sample) => row.source).sort(), ["pi:session=1", "pi:session=3"],
    "a phase filter narrows to the phase it names, not to the last criterion");

  // Every fixture row rides issue 855 (the corpus was built for this unit), so
  // the issue filter keeps all of it — and one row does not carry the value, so
  // narrowing by absence splits the corpus instead.
  const byIssue = json(["query", "--root", root, "--issue", "855"], root);
  assert.equal(byIssue.samples, 4, "an issue filter keeps the samples the issue rode");

  const byAbsentIssue = json(["query", "--root", root, "--issue", "999"], root);
  assert.deepEqual(byAbsentIssue.rows.map((row: Sample) => row.source), [],
    "an issue no sample rode keeps nothing — the filters intersect, not default");
});

test("a refusal names what it rejected, on stderr, with exit 2", () => {
  const { root } = project({ samples: CORPUS, ledger: false });
  const badDay = run(["query", "--root", root, "--from", "2026-02-31"], root);
  assert.equal(badDay.code, 2);
  assert.match(badDay.stderr, /TELEMETRY QUERY REFUSAL — .*2026-02-31/);
  assert.equal(JSON.parse(badDay.stdout).error, "bad-date");

  const badBy = run(["query", "--root", root, "--by", "cost"], root);
  assert.equal(badBy.code, 2);
  assert.match(badBy.stderr, /--by accepts pr, unit, model, phase/);

  const unknownFlag = run(["query", "--root", root, "--colour", "red"], root);
  assert.equal(unknownFlag.code, 2);
  assert.match(unknownFlag.stderr, /unknown flag: --colour/);

  const badPr = run(["query", "--root", root, "--pr", "eighty"], root);
  assert.equal(badPr.code, 2, "a PR is a number: a word is refused, never compared as text");
  assert.match(badPr.stderr, /--pr needs a whole number/);
});

test("aggregation groups by pr, unit, model and phase, summing only what was measured", () => {
  const { root } = project({ samples: CORPUS, ledger: false });
  const byUnit = json(["query", "--root", root, "--by", "unit"], root);
  assert.equal(byUnit.by, "unit");
  const unit = byUnit.groups.find((group: Sample) => group.key === "855-telemetry-analytics");
  assert.equal(unit.samples, 3);
  assert.equal(unit.tokens_sum, 1500, "the null-token sample contributes nothing, and it is not counted as a zero");
  assert.equal(unit.unmeasured, 1, "the group says how many members answered no value");

  const byPr = json(["query", "--root", root, "--by", "pr"], root);
  assert.deepEqual(byPr.groups.map((group: Sample) => group.key).sort(), ["(unnamed)", "856", "900"],
    "an absent PR is the unnamed group, never a guessed number");
  const unnamed = byPr.groups.find((group: Sample) => group.key === "(unnamed)");
  assert.equal(unnamed.samples, 1);

  for (const key of ["model", "phase"]) {
    const grouped = json(["query", "--root", root, "--by", key], root);
    assert.equal(grouped.by, key);
    assert.ok(grouped.groups.length > 0, `${key} answers groups`);
    assert.ok(grouped.groups.every((group: Sample) => Array.isArray(group.key) === false));
  }
});

test("elapsed time derives from the samples' own window, and is never stored", () => {
  const { root } = project({ samples: CORPUS, ledger: false });
  const byUnit = json(["query", "--root", root, "--by", "unit"], root);
  const unit = byUnit.groups.find((group: Sample) => group.key === "855-telemetry-analytics");
  assert.equal(unit.started_at, "2026-12-07T09:00:00Z", "the earliest window edge wins");
  assert.equal(unit.ended_at, "2026-12-08T11:30:00Z", "the latest window edge wins");
  assert.equal(unit.elapsed_ms, Date.parse("2026-12-08T11:30:00Z") - Date.parse("2026-12-07T09:00:00Z"),
    "elapsed is the window the samples report, derived at read time");

  const byPhase = json(["query", "--root", root, "--by", "phase"], root);
  const unnamed = byPhase.groups.find((group: Sample) => group.key === "(unnamed)");
  assert.equal(unnamed.elapsed_ms, null, "a group with no window answers null, never a made-up duration");
});

test("abstention survives the query answer and the export: absent, never a zero", () => {
  const { root } = project({ samples: CORPUS, ledger: false });
  const answer = json(["query", "--root", root, "--unit", "855-telemetry-analytics", "--model", "(unnamed)"], root);
  assert.equal(answer.samples, 1);
  assert.equal(answer.rows[0].tokens, null, "the disabled stat reads back as the absence it is");
  assert.equal(answer.rows[0].duration_ms, null);

  const csv = run(["export", "--root", root, "--format", "csv"], root);
  assert.equal(csv.code, 0, csv.stderr);
  const [header, ...rows] = csvRows(csv.stdout);
  assert.deepEqual(header, [...TELEMETRY_SAMPLE_FIELDS], "the CSV header is the published field order");
  const disabled = rows.find((cells) => cells[header.indexOf("source")] === "pi:session=4");
  assert.ok(disabled, "the sample with the disabled stats is exported");
  assert.equal(disabled[header.indexOf("tokens")], "", "an absent cell is empty, never 0");
  assert.equal(disabled[header.indexOf("duration_ms")], "");
  assert.equal(disabled[header.indexOf("model")], "", "an unnamed model is empty, never the text \"null\"");
});

test("export answers JSON and CSV of the same filtered corpus", () => {
  const { root } = project({ samples: CORPUS, ledger: false });
  const payload = json(["export", "--root", root, "--format", "json", "--pr", "856"], root);
  assert.equal(payload.contract, "telemetry-export@1");
  assert.equal(payload.format, "json");
  assert.equal(payload.samples, 2);
  assert.deepEqual(Object.keys(payload.rows[0]), [...TELEMETRY_SAMPLE_FIELDS]);

  const csv = run(["export", "--root", root, "--format", "csv", "--pr", "856"], root);
  assert.equal(csv.code, 0, csv.stderr);
  assert.equal(csvRows(csv.stdout).length, 3, "the header plus the two samples");

  const bad = run(["export", "--root", root, "--format", "yaml"], root);
  assert.equal(bad.code, 2);
  assert.match(bad.stderr, /--format accepts json, csv/);
});

test("a value holding a comma or a quote keeps its cell: the CSV quotes, never splits", () => {
  const { root } = project({ samples: [sample({ title: 'a title, with "quotes"' })], ledger: false });
  const csv = run(["export", "--root", root, "--format", "csv"], root);
  assert.equal(csv.code, 0, csv.stderr);
  assert.ok(csv.stdout.includes('"a title, with ""quotes"""'), "a csv cell is quoted and its quotes doubled");
  const [header, ...rows] = csvRows(csv.stdout);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].length, header.length, "the quoted comma stays inside its cell");
  assert.equal(rows[0][header.indexOf("title")], 'a title, with "quotes"');
});

test("the ledger is the fallback source when no JSONL exists, and naming both refuses", () => {
  const { root, ledger } = project({ samples: [], ledger: true });
  fs.rmSync(path.join(root, ".pi/.telemetry/sessions.jsonl"));
  const answer = json(["query", "--root", root], root);
  assert.equal(answer.source.kind, "ledger");
  assert.equal(answer.source.path, ledger);
  assert.equal(answer.samples, 1, "the ledger's row is read through its own grammar and normalised");

  const both = run(["query", "--root", root, "--jsonl", path.join(root, ".pi/.telemetry/sessions.jsonl"), "--ledger", ledger], root);
  assert.equal(both.code, 2);
  assert.match(both.stderr, /two-sources/);
});

test("an unreadable source is a refusal, never an empty corpus", () => {
  const root = tempRoot("telemetry-query-empty-");
  const answer = run(["query", "--root", root], root);
  assert.equal(answer.code, 2);
  assert.match(answer.stderr, /TELEMETRY QUERY REFUSAL — no JSONL store/);
});

// ── AC3: a reconstructed-and-attributed corpus groups by unit (issue #947) ──

test("a reconstructed-and-attributed corpus answers --by unit without a rollup store", () => {
  const root = tempRoot("telemetry-query-reconstructed-");
  const census = path.join(root, "docs/features/424-attribution-honesty");
  fs.mkdirSync(census, { recursive: true });
  fs.mkdirSync(path.join(root, "docs/workflow"), { recursive: true });
  fs.writeFileSync(
    path.join(root, "docs/workflow/TIER_COST.md"),
    ledgerFixture([sample({ source: "pi:session=live", unit: "855-telemetry-analytics", tokens: 5 })]),
  );
  const sessions = path.join(root, "agent", "sessions", "--project--");
  fs.mkdirSync(sessions, { recursive: true });
  const transcript = (id: string, stamp: string, calls: Array<{ name: string; arguments: unknown }>): string =>
    [
      JSON.stringify({ type: "session", version: 3, id, timestamp: stamp, cwd: root }),
      JSON.stringify({ type: "model_change", id: "m1", parentId: null, timestamp: stamp, provider: "nan", modelId: "qwen3.6" }),
      JSON.stringify({
        type: "message", id: "a1", parentId: "m1", timestamp: stamp,
        message: {
          role: "assistant",
          content: calls.map((call, index) => ({ type: "toolCall", id: `tc${index}`, name: call.name, arguments: call.arguments })),
          provider: "nan", model: "qwen3.6", usage: { input: 100, output: 10, totalTokens: 110 }, durationMs: 1000, timestamp: stamp,
        },
      }),
      "",
    ].join("\n");
  fs.writeFileSync(
    path.join(sessions, "session-worktree.jsonl"),
    transcript("sess-worktree", "2026-11-05T09:00:00.000Z", [{ name: "bash", arguments: { command: `cd ${root}/.worktrees/feat-424-attribution-honesty && ls` } }]),
  );
  fs.writeFileSync(
    path.join(sessions, "session-read-only.jsonl"),
    transcript("sess-read-only", "2026-11-06T09:00:00.000Z", [{ name: "read", arguments: { path: `${census}/SPEC.md` } }]),
  );

  const written = spawnSync(
    process.execPath,
    [BIN, "telemetry", "reconstruct", "write", "--jsonl", path.join(root, ".pi/.telemetry/sessions.jsonl"), "--ledger", path.join(root, "docs/workflow/TIER_COST.md")],
    { cwd: root, encoding: "utf8", env: { ...process.env, PI_CODING_AGENT_DIR: path.join(root, "agent") } },
  );
  assert.equal(written.status, 0, written.stderr);
  assert.equal(JSON.parse(written.stdout).attribution.attributed, 1, "the worktree session answered a unit; the read-only one did not");

  const byUnit = json(["query", "--root", root, "--by", "unit"], root);
  const keys = byUnit.groups.map((group: Sample) => group.key);
  assert.ok(keys.includes("424-attribution-honesty"), "the attributed reconstructed row forms its own unit group");
  assert.ok(keys.includes("(unnamed)"), "the unattributed reconstructed row stays unnamed, never guessed");
  const attributed = byUnit.groups.find((group: Sample) => group.key === "424-attribution-honesty");
  assert.equal(attributed.samples, 1);
  const unnamed = byUnit.groups.find((group: Sample) => group.key === "(unnamed)");
  assert.equal(unnamed.samples, 1);
  assert.equal(fs.existsSync(path.join(root, ".pi/.telemetry/units.jsonl")), false, "no rollup store is invented — the groups derive from the corpus");
});

// ── AC3 (#946): per-phase rows answer per-phase, sums count only the phase ──
//
// A settled run that ends in a new phase emits its own row (D1): the source
// spelling carries the phase discriminator (`pi:session=<id>#<phase>`) and the
// phase column equals the suffix. `telemetry query` answers those rows without a
// schema change — the filters, the sums and the export already name `phase` —
// and a reconstructed row's un-suffixed source stays its own row (the ledger
// identity is the suffix, never a second wildcard).

const PER_PHASE_CORPUS = [
  sample({ source: `pi:session=s1${TELEMETRY_PHASE_SOURCE_DISCRIMINATOR}unit-lane`, phase: "unit-lane", tokens: 100, turns: 1, model_ms: 100, tool_ms: 10 }),
  sample({ source: `pi:session=s1${TELEMETRY_PHASE_SOURCE_DISCRIMINATOR}execute-phase`, phase: "execute-phase", tokens: 250, turns: 2, model_ms: 200, tool_ms: 20 }),
  sample({ source: `pi:session=s2${TELEMETRY_PHASE_SOURCE_DISCRIMINATOR}execute-phase`, phase: "execute-phase", tokens: 50, turns: 1, model_ms: 40, tool_ms: 5 }),
  sample({ source: "pi:reconstruct=r1", phase: null, tokens: 500, turns: 4, model_ms: 400, tool_ms: null }),
];

test("two phases of one session are two rows: --phase keeps only the phase it names, and the un-suffixed row is not that phase", () => {
  const { root } = project({ samples: PER_PHASE_CORPUS, ledger: false });
  const execute = json(["query", "--root", root, "--phase", "execute-phase"], root);
  assert.deepEqual(execute.rows.map((row: Sample) => row.source).sort(), [
    `pi:session=s1${TELEMETRY_PHASE_SOURCE_DISCRIMINATOR}execute-phase`,
    `pi:session=s2${TELEMETRY_PHASE_SOURCE_DISCRIMINATOR}execute-phase`,
  ], "the phase filter answers only that phase's rows — the session's other phase and the un-suffixed row are gone");
  assert.equal(execute.samples, 2);
  for (const row of execute.rows) {
    assert.equal(row.phase, "execute-phase", "the phase column equals the source suffix the row carries");
    assert.equal(row.source.split(TELEMETRY_PHASE_SOURCE_DISCRIMINATOR).at(-1), row.phase);
  }

  const unitLane = json(["query", "--root", root, "--phase", "unit-lane"], root);
  assert.deepEqual(unitLane.rows.map((row: Sample) => row.source), [`pi:session=s1${TELEMETRY_PHASE_SOURCE_DISCRIMINATOR}unit-lane`]);
  assert.equal(unitLane.rows[0].tokens, 100, "the row carries its own phase's counts, not the session's total");

  const unnamed = json(["query", "--root", root, "--phase", "(unnamed)"], root);
  assert.deepEqual(unnamed.rows.map((row: Sample) => row.source), ["pi:reconstruct=r1"],
    "an un-suffixed reconstructed row is the unnamed phase, never folded into a phase it does not name");
});

test("a group's sum counts only what the phase's rows measured: --by phase sums one phase, not the session's other rows", () => {
  const { root } = project({ samples: PER_PHASE_CORPUS, ledger: false });
  const byPhase = json(["query", "--root", root, "--by", "phase"], root);
  const execute = byPhase.groups.find((group: Sample) => group.key === "execute-phase");
  assert.equal(execute.samples, 2, "two rows measured execute-phase");
  assert.equal(execute.tokens_sum, 300, "only the execute-phase rows' tokens: 250 + 50, never the unit-lane row's 100");
  assert.equal(execute.turns_sum, 3);
  assert.equal(execute.tool_ms_sum, 25, "tool time sums only the rows that measured it (20 + 5)");

  const unitLane = byPhase.groups.find((group: Sample) => group.key === "unit-lane");
  assert.equal(unitLane.tokens_sum, 100, "the same session's other phase is its own group, counted once");

  const unnamed = byPhase.groups.find((group: Sample) => group.key === "(unnamed)");
  assert.equal(unnamed.samples, 1);
  assert.equal(unnamed.tool_ms_sum, null, "a group whose one row never measured tool_ms sums to null, never zero");
  assert.equal(unnamed.unmeasured, 1, "the un-suffixed row is unmeasured on a core field and says so");

  const narrowed = json(["query", "--root", root, "--phase", "execute-phase", "--by", "unit"], root);
  assert.equal(narrowed.groups.length, 1);
  assert.equal(narrowed.groups[0].tokens_sum, 300, "filters intersect with the group: the sum is the filtered rows' own");
});

test("a per-phase row exports per-phase: the CSV carries one line per row with its own phase and counts", () => {
  const { root } = project({ samples: PER_PHASE_CORPUS, ledger: false });
  const csv = run(["export", "--root", root, "--format", "csv", "--phase", "execute-phase"], root);
  assert.equal(csv.code, 0, csv.stderr);
  const [header, ...rows] = csvRows(csv.stdout);
  assert.equal(rows.length, 2, "two execute-phase rows, two CSV lines");
  const phaseAt = header.indexOf("phase");
  const tokensAt = header.indexOf("tokens");
  assert.deepEqual(rows.map((cells) => cells[phaseAt]), ["execute-phase", "execute-phase"]);
  assert.deepEqual(rows.map((cells) => Number(cells[tokensAt])).sort((a, b) => a - b), [50, 250]);
});

// ── P7 / #949 slice 3: the elapsed rollup, read at answer time (D3) ────────
//
// The owner's D3 chose the read-time shrink: the aggregate is a first-class
// named query answer (`--rollup unit|pr`), it carries its own provenance
// (window earliest start → latest end, member count, sample set), nothing is
// persisted, and a group whose samples carry no window answers absent — never
// a zero duration.

test("rollup: --rollup unit answers the elapsed aggregate per unit with its provenance, and agrees with --by", () => {
  const { root } = project({ samples: CORPUS, ledger: false });
  const rollup = json(["query", "--root", root, "--rollup", "unit"], root);
  assert.equal(rollup.rollup, "unit");
  assert.equal(rollup.by, "unit");
  const unit = rollup.groups.find((group: Sample) => group.key === "855-telemetry-analytics");
  assert.equal(unit.members, 3, "the member count is the group's own row count");
  assert.deepEqual(unit.sample_set, ["pi:session=1", "pi:session=2", "pi:session=4"], "the sample set the aggregate was computed from");
  assert.equal(unit.window.started_at, "2026-12-07T09:00:00Z");
  assert.equal(unit.window.ended_at, "2026-12-08T11:30:00Z");
  assert.equal(unit.window.elapsed_ms, Date.parse("2026-12-08T11:30:00Z") - Date.parse("2026-12-07T09:00:00Z"));

  const by = json(["query", "--root", root, "--by", "unit"], root);
  const same = by.groups.find((group: Sample) => group.key === "855-telemetry-analytics");
  assert.equal(unit.window.elapsed_ms, same.elapsed_ms, "the named aggregate agrees with the read-time derivation");
  assert.equal(unit.members, same.samples);
});

test("rollup: an absent window rolls up absent — never a zero duration", () => {
  const { root } = project({ samples: CORPUS, ledger: false });
  const rollup = json(["query", "--root", root, "--rollup", "pr"], root);
  const unnamed = rollup.groups.find((group: Sample) => group.key === "(unnamed)");
  assert.equal(unnamed.window, null, "a group whose samples carry no window answers no window");
  assert.equal(unnamed.elapsed_ms, null);
  const pr = rollup.groups.find((group: Sample) => group.key === "900");
  assert.equal(pr.window.elapsed_ms, 600_000, "a group with a window answers its elapsed time");
});

test("rollup: the answer persists nothing — no rollup store is created", () => {
  const { root } = project({ samples: CORPUS, ledger: false });
  const rollup = json(["query", "--root", root, "--rollup", "unit"], root);
  assert.equal(rollup.contract, "telemetry-query@1");
  const created = fs.readdirSync(path.join(root, ".pi/.telemetry"));
  assert.deepEqual(created, ["sessions.jsonl"], "the read creates no store beside the corpus it read");
});

test("rollup: an unknown key is a refusal that names the vocabulary", () => {
  const { root } = project({ samples: CORPUS, ledger: false });
  const bad = run(["query", "--root", root, "--rollup", "cost"], root);
  assert.equal(bad.code, 2);
  assert.match(bad.stderr, /--rollup accepts unit, pr/);
});
