/**
 * charter.test.ts — the `charter` file service (unit 556, feature/556-engineering-interview).
 *
 * `init-workspace` asks its engineering interview with prose, but the landing and
 * the bank's own check are deterministic: `charter state` reports what the project
 * already declares, `charter land` writes answers without ever overwriting a team
 * convention, and `charter check` refuses a bank question that cannot state its
 * bibliography source and the two behaviours its answers toggle.
 *
 * Every refusal case is a fixture over the same code path the shipped files run
 * through, and the shipped pin at the end is the real bank plus the real template
 * guide — a bank that stops landing its answers passes here rather than shipping.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import type { LandPayload } from "../src/charter/interview.ts";
import {
  BANK_CONTRACT_ID,
  BOUNDARY_SLOT,
  LAYERS,
  SLOT_STATES,
  CharterRefusal,
  checkBank,
  isNoDefault,
  landAnswers,
  namedSlots,
  parseLandPayload,
  readBank,
  readSlots,
  stateReport,
} from "../src/charter/interview.ts";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const BIN = fileURLToPath(new URL("../bin/agentic-workflow.ts", import.meta.url));
const BANK_REL = "skills/init-workspace/references/ENGINEERING_INTERVIEW.md";
const GUIDE_REL = "template/AGENTS.md";

const read = (rel: string): string => readFileSync(path.join(REPO, rel), "utf8");
const run = (...args: string[]): { status: number | null; stdout: string; stderr: string } => {
  const result = spawnSync(process.execPath, [BIN, ...args], { encoding: "utf8" });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
};

/** One scratch tree per case, removed by the case that made it. */
function scratch() {
  const root = mkdtempSync(path.join(tmpdir(), "charter-test-"));
  mkdirSync(path.join(root, "docs"), { recursive: true });
  return root;
}

/** A guide carrying the slots a bank row can land in. */
const guideFixture = (slots: Array<[string, string]>): string =>
  `# AGENTS\n\n## Project charter\n\nIntro prose that is not a slot.\n\n${slots
    .map(([key, value]) => `- **${key}:** ${value}`)
    .join("\n")}\n\n## Commands\n\n- gate: \`true\`\n`;

/** The cell contract plus the table a bank document carries. */
function bankFixture(rows: string[][], { cells, header }: { cells?: string[]; header?: string[] } = {}): string {
  const declared = cells ?? ["id", "layer", "question", "applies-when", "source", "toggles", "default", "lands-in"];
  const row = (cellsToJoin: string[]): string => `| ${cellsToJoin.join(" | ")} |`;
  const columns = header ?? declared;
  return [
    "## The bank",
    "",
    "```text",
    BANK_CONTRACT_ID,
    "cell | shape | what it orders",
    ...declared.map((cell: string) => `${cell} | <${cell}> | what ${cell} orders`),
    "```",
    "",
    row(columns),
    row(columns.map(() => "---")),
    ...rows.map(row),
    "",
  ].join("\n");
}

interface GoodRowOverrides {
  id?: string;
  layer?: string;
  question?: string;
  applies?: string;
  source?: string;
  toggles?: string;
  default?: string;
  lands?: string;
}

const goodRow = (overrides: GoodRowOverrides = {}): string[] => [
  overrides.id ?? "OBJ-01",
  overrides.layer ?? "objectives",
  overrides.question ?? "What is this repository for?",
  overrides.applies ?? "always",
  overrides.source ?? "Norman, The Design of Everyday Things (1988)",
  overrides.toggles ?? "a sharp purpose → a unit that cannot state its job is refused; an unclear one → the design step widens its scope",
  overrides.default ?? "one sentence naming the job",
  overrides.lands ?? "Repo purpose",
];

// ── 0. Reading the section and its slots ────────────────────────────────────

test("a slot is a `- **Key:** value` bullet inside `## Project charter`, and nothing outside it counts", () => {
  const guide = guideFixture([["Project kind", "`<web app | library>`"], ["Repo purpose", "a job"]]);
  const slots = readSlots(guide);
  assert.deepEqual(slots.map((slot) => slot.key), ["Project kind", "Repo purpose"]);
  const states = stateReport(guide);
  assert.equal(states.find((row) => row.key === "Project kind")!.state, "placeholder");
  assert.equal(states.find((row) => row.key === "Repo purpose")!.state, "filled");
});

test("the charter section is the one the crate already reads by heading, and its absence is not a guess", () => {
  assert.match(guideFixture([["Repo purpose", "a job"]]), /## Project charter/);
  const noSection = "# AGENTS\n\n## Commands\n\n- **Repo purpose:** something\n";
  assert.deepEqual(readSlots(noSection), []);
  assert.throws(() => landAnswers({ guideText: noSection, payload: { date: "2026-11-16", answers: { "Repo purpose": "x" }, defaults: {} } }), CharterRefusal);
});

// ── 1. The bank's own check (S8) ────────────────────────────────────────────

test("the shipped bank passes the check against the shipped guide", () => {
  const result = checkBank({ guideText: read(GUIDE_REL), bankText: read(BANK_REL) });
  assert.deepEqual(result.findings, [], `the shipped bank must pass its own check: ${JSON.stringify(result.findings, null, 2)}`);
});

test("a question with no bibliography source is refused", () => {
  const bankText = bankFixture([goodRow({ source: "" })]);
  const findings = checkBank({ guideText: guideFixture([["Repo purpose", "`<job>`"]]), bankText }).findings;
  assert.ok(findings.some((finding) => finding.code === "row-source-missing"), JSON.stringify(findings));
});

test("a question whose answers toggle one behaviour is refused — two answers or no question", () => {
  const bankText = bankFixture([goodRow({ toggles: "a sharp purpose → a narrower scope" })]);
  const findings = checkBank({ guideText: guideFixture([["Repo purpose", "`<job>`"]]), bankText }).findings;
  assert.ok(findings.some((finding) => finding.code === "row-toggles-single"), JSON.stringify(findings));
});

test("a question with no ask condition is refused — no universal questionnaire", () => {
  const bankText = bankFixture([goodRow({ applies: "" })]);
  const findings = checkBank({ guideText: guideFixture([["Repo purpose", "`<job>`"]]), bankText }).findings;
  assert.ok(findings.some((finding) => finding.code === "row-applies-when-missing"), JSON.stringify(findings));
});

test("a row landing in a slot the guide does not carry is refused", () => {
  const bankText = bankFixture([goodRow({ lands: "Nonexistent slot" })]);
  const findings = checkBank({ guideText: guideFixture([["Repo purpose", "`<job>`"]]), bankText }).findings;
  assert.ok(findings.some((finding) => finding.code === "slot-missing"), JSON.stringify(findings));
});

test("an unknown layer is refused; the two layers are the closed set", () => {
  const bankText = bankFixture([goodRow({ layer: "engineering" })]);
  const findings = checkBank({ guideText: guideFixture([["Repo purpose", "`<job>`"]]), bankText }).findings;
  assert.ok(findings.some((finding) => finding.code === "row-layer" && finding.detail.includes(LAYERS.join("/"))), JSON.stringify(findings));
});

test("the table header must equal the cells the block declares — one owner, no silent drift", () => {
  const bankText = bankFixture([goodRow()], { header: ["id", "layer", "question", "when", "source", "toggles", "default", "lands-in"] });
  const findings = checkBank({ guideText: guideFixture([["Repo purpose", "`<job>`"]]), bankText }).findings;
  assert.ok(findings.some((finding) => finding.code === "bank-header-drift"), JSON.stringify(findings));
});

test("a bank without its contract block or its table is refused, never read as empty", () => {
  const noBlock = "## The bank\n\n| id | layer |\n|---|---|\n";
  assert.ok(checkBank({ guideText: guideFixture([["Repo purpose", "x"]]), bankText: noBlock }).findings.some((finding) => finding.code === "bank-block-missing"));
  const noTable = "```text\n" + BANK_CONTRACT_ID + "\ncell | shape | what it orders\nid | <x> | y\n```\n";
  assert.ok(checkBank({ guideText: guideFixture([["Repo purpose", "x"]]), bankText: noTable }).findings.some((finding) => finding.code === "bank-table-missing"));
});

test("a key that appears twice in the charter is refused — one answer, one home", () => {
  const guide = guideFixture([
    ["Dependency policy", "`<selection criteria>`"],
    ["Architectural boundaries", "`<one entry per boundary>`"],
    ["Dependency policy", "`<pinning posture>`"],
  ]);
  const findings = checkBank({ guideText: guide, bankText: bankFixture([goodRow({ lands: "Dependency policy" })]) }).findings;
  assert.ok(findings.some((finding) => finding.code === "slot-duplicate" && finding.detail.includes("Dependency policy")), JSON.stringify(findings));
});

test("the shipped template carries no duplicated charter key", () => {
  const keys = readSlots(read(GUIDE_REL)).map((slot) => slot.key);
  assert.equal(new Set(keys).size, keys.length, `duplicated keys: ${keys.filter((key, index) => keys.indexOf(key) !== index).join(", ")}`);
});

// ── 2. Boundary enforcement (S10) ───────────────────────────────────────────

test("the enforcement answer has two legal shapes and a filled slot outside them is refused", () => {
  const guide = guideFixture([["Architectural boundaries", "`api → machine: a lint rule` · `ui → prose-only`"]]);
  assert.deepEqual(checkBank({ guideText: guide, bankText: bankFixture([goodRow({ lands: "Architectural boundaries" })]) }).findings.filter((finding) => finding.code.startsWith("boundary")), []);
  const bad = guideFixture([["Architectural boundaries", "`api is important` · `ui → maybe`"]]);
  const findings = checkBank({ guideText: bad, bankText: bankFixture([goodRow({ lands: "Architectural boundaries" })]) }).findings;
  assert.ok(findings.some((finding) => finding.code === "boundary-entry-shape"), JSON.stringify(findings));
});

test("a guide with no boundary slot cannot carry the materialization step's answer", () => {
  const findings = checkBank({ guideText: guideFixture([["Repo purpose", "`<job>`"]]), bankText: bankFixture([goodRow()]) }).findings;
  assert.ok(findings.some((finding) => finding.code === "boundary-slot-missing" && finding.detail.includes(BOUNDARY_SLOT)), JSON.stringify(findings));
});

// ── 3. Landing answers (S6, S7, S9) ─────────────────────────────────────────

test("a pre-seeded team convention survives the landing pass while the placeholder beside it receives the answer", () => {
  const guideText = guideFixture([
    ["Testing strategy", "`unit plus integration, with a characterization test before any refactor`"],
    ["Team shape", "`<solo | small | large>`"],
  ]);
  const payload: LandPayload = { date: "2026-11-16", answers: { "Testing strategy": "system-first", "Team shape": "small" }, defaults: {} };
  const result = landAnswers({ guideText, payload });
  assert.equal(result.rows.find((row) => row.key === "Testing strategy")!.status, "kept");
  assert.equal(result.rows.find((row) => row.key === "Team shape")!.status, "written");
  assert.match(result.text, /\*\*Testing strategy:\*\* `unit plus integration, with a characterization test before any refactor`/);
  assert.match(result.text, /\*\*Team shape:\*\* small/);
  // Every byte that is not the written value is the guide's own.
  assert.equal(result.text.replace(/\*\*Team shape:\*\* small/, ""), guideText.replace(/\*\*Team shape:\*\* `<solo \| small \| large>`/, ""));
});

test("an unanswered slot with a bank default lands as a dated assumption, and a default with no date is refused", () => {
  const guideText = guideFixture([["Team shape", "`<solo | small | large>`"], ["Repo purpose", "`<job>`"]]);
  const result = landAnswers({ guideText, payload: { date: "2026-11-16", answers: { "Repo purpose": "a job" }, defaults: { "Team shape": "small" } } });
  assert.equal(result.rows.find((row) => row.key === "Team shape")!.status, "assumed");
  assert.match(result.text, /\*\*Team shape:\*\* assumed 2026-11-16 — small/);
  assert.equal(result.rows.find((row) => row.key === "Repo purpose")!.status, "written");
  assert.throws(
    () => landAnswers({ guideText, payload: { answers: {}, defaults: { "Team shape": "small" } } }),
    (error) => error instanceof CharterRefusal && /date/.test(error.message),
  );
});

test("a slot nobody answered and no default covers is reported unanswered, never invented", () => {
  const guideText = guideFixture([["Team shape", "`<solo | small | large>`"]]);
  const result = landAnswers({ guideText, payload: { date: "2026-11-16", answers: {}, defaults: {} } });
  assert.equal(result.rows[0].status, "unanswered");
  assert.equal(result.text, guideText);
});

test("an unknown slot key, and a malformed payload, are refused before any byte moves", () => {
  const guideText = guideFixture([["Repo purpose", "`<job>`"]]);
  assert.throws(() => landAnswers({ guideText, payload: { date: "2026-11-16", answers: { Nope: "x" }, defaults: {} } }), (error) => error instanceof CharterRefusal && /slot/.test(error.message));
  assert.throws(() => parseLandPayload("{ not json"), CharterRefusal);
  assert.throws(() => parseLandPayload('{"date":"2026-11-16","answers":[]}'), CharterRefusal);
  assert.throws(() => parseLandPayload('{"date":"16-11-2026","answers":{}}'), CharterRefusal);
});

test("the landing is deterministic: two runs over the same payload produce the same bytes", () => {
  const guideText = guideFixture([["Repo purpose", "`<job>`"]]);
  const payload: LandPayload = { date: "2026-11-16", answers: { "Repo purpose": "a job" }, defaults: {} };
  assert.equal(landAnswers({ guideText, payload }).text, landAnswers({ guideText, payload }).text);
});

// ── 4. The shipped pin: the real bank, the real guide ──────────────────────

test("the shipped bank declares the cell contract and twenty-one rows over the two layers", () => {
  const bank = readBank(read(BANK_REL));
  assert.deepEqual(bank.cells, ["id", "layer", "question", "applies-when", "source", "toggles", "default", "lands-in"]);
  // The count follows the shipped bank (unit 556's sixteen + unit 557's VER-03,
  // the artifact-capture driver question + unit 600's CFG-01, the config
  // materialization consent + issue #743's OBJ-06/OBJ-07, the active objective
  // and the standing requirements + issue #812 slice 10's CAP-01, the
  // capability-keyed ceremony profile question); the property this case pins —
  // the eight declared cells, one row per question, both layers present — is
  // unchanged.
  assert.equal(bank.rows.length, 21);
  assert.deepEqual([...new Set(bank.rows.map((row) => row.layer))].sort(), [...LAYERS].sort());
});

test("the bank covers each technical area the interview asks about", () => {
  const rows = readBank(read(BANK_REL)).rows;
  const area = (prefix: string): number => rows.filter((row) => row.id.startsWith(prefix)).length;
  // 7, not 5: issue #743 added OBJ-06 (the active objective) and OBJ-07 (the
  // standing requirements) to the objectives layer.
  assert.equal(area("OBJ-"), 7);
  assert.equal(area("TST-"), 3);
  assert.equal(area("ARC-"), 2);
  assert.equal(area("CFG-"), 1);
  // The capability-keyed ceremony profile question (issue #812 slice 10) adds
  // its own CAP- area.
  assert.equal(area("CAP-"), 1);
  // 7, not 6: unit 557 added VER-03 (the artifact-capture driver), so the four
  // remaining areas carry 2 + 3 + 1 + 1 rows.
  assert.equal(area("DEP-") + area("VER-") + area("DEC-") + area("API-"), 7);
  assert.equal(rows.filter((row) => row.layer === "objectives").length, 7);
});

test("the two project-level slots are questions with no default, and their answers are never stamped", () => {
  const rows = readBank(read(BANK_REL)).rows;
  const objective = rows.find((row) => row.id === "OBJ-06");
  const standing = rows.find((row) => row.id === "OBJ-07");
  assert.ok(objective !== undefined && standing !== undefined, "OBJ-06 and OBJ-07 ship in the bank");
  assert.equal(objective["lands-in"], "Active objective");
  assert.equal(standing["lands-in"], "Standing requirements");
  for (const row of [objective, standing]) {
    assert.equal(row.layer, "objectives");
    assert.match(row.default, /^none — \S/u, `${row.id} declares no default, with its reason`);
    assert.match(row["applies-when"], /always/u, `${row.id} is asked on every bootstrap`);
  }
  // S2's re-ask rule lives in the ask condition, where the check reads it.
  assert.match(objective["applies-when"], /ships or retires/u);
});

test("the shipped guide carries every slot the bank lands in, so no answer has nowhere to go", () => {
  const bank = readBank(read(BANK_REL));
  const slots = new Set(readSlots(read(GUIDE_REL)).map((slot) => slot.key));
  for (const row of bank.rows) {
    assert.ok(slots.has(row["lands-in"]), `${row.id} lands in "${row["lands-in"]}", which the template guide does not carry`);
  }
});

// ── 5. The CLI boundary ────────────────────────────────────────────────────

test("`charter check` answers PASS on the shipped pair and BLOCKED on a refused bank", () => {
  const pass = run("charter", "check", "--guide", path.join(REPO, GUIDE_REL), "--bank", path.join(REPO, BANK_REL));
  assert.equal(pass.status, 0, pass.stderr);
  assert.match(pass.stdout, /CHARTER CHECK PASS/);

  const root = scratch();
  try {
    const bankPath = path.join(root, "bank.md");
    writeFileSync(bankPath, bankFixture([goodRow({ source: "" })]));
    writeFileSync(path.join(root, "AGENTS.md"), guideFixture([["Repo purpose", "`<job>`"], ["Architectural boundaries", "`api → prose-only`"]]));
    const blocked = run("charter", "check", "--guide", path.join(root, "AGENTS.md"), "--bank", bankPath);
    assert.equal(blocked.status, 1, blocked.stderr);
    assert.match(blocked.stdout, /CHARTER CHECK BLOCKED/);
    assert.match(blocked.stdout, /row-source-missing/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("`charter state` reports slots without writing, and `charter land` writes only the placeholder", () => {
  const root = scratch();
  try {
    const guidePath = path.join(root, "AGENTS.md");
    const original = guideFixture([
      ["Testing strategy", "`unit plus integration`"],
      ["Team shape", "`<solo | small | large>`"],
    ]);
    writeFileSync(guidePath, original);
    const state = run("charter", "state", "--guide", guidePath);
    assert.equal(state.status, 0, state.stderr);
    assert.match(state.stdout, /CHARTER STATE/);
    assert.match(state.stdout, /Testing strategy: filled/);
    assert.equal(readFileSync(guidePath, "utf8"), original, "state writes nothing");

    const payloadPath = path.join(root, "answers.json");
    writeFileSync(payloadPath, JSON.stringify({ date: "2026-11-16", answers: { "Team shape": "small", "Testing strategy": "system-first" } }));
    const land = run("charter", "land", "--guide", guidePath, "--answers", payloadPath);
    assert.equal(land.status, 0, land.stderr);
    assert.match(land.stdout, /CHARTER LAND/);
    assert.match(land.stdout, /Testing strategy: kept/);
    assert.match(readFileSync(guidePath, "utf8"), /\*\*Team shape:\*\* small/);

    const bad = run("charter", "land", "--guide", guidePath, "--answers", path.join(root, "missing.json"));
    assert.equal(bad.status, 2);
    assert.match(bad.stderr, /EDIT REFUSAL/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// ── 6. The flag contract — external verify 2026-11-16, blocker B1 ──────────

test("an operation-foreign flag is refused before any byte moves", () => {
  const root = scratch();
  try {
    const guidePath = path.join(root, "AGENTS.md");
    const original = guideFixture([["Repo purpose", "`<job>`"]]);
    writeFileSync(guidePath, original);
    const payloadPath = path.join(root, "answers.json");
    writeFileSync(payloadPath, JSON.stringify({ date: "2026-11-16", answers: { "Repo purpose": "the job" } }));

    // `state` takes no --answers: even a path that does not exist must be refused.
    const state = run("charter", "state", "--guide", guidePath, "--answers", path.join(root, "missing.json"));
    assert.equal(state.status, 2, state.stdout);
    assert.match(state.stderr, /EDIT REFUSAL/);
    assert.match(state.stderr, /--answers/, "the refusal names the offending flag");

    // `check` takes no --answers.
    const check = run("charter", "check", "--guide", guidePath, "--bank", path.join(REPO, BANK_REL), "--answers", payloadPath);
    assert.equal(check.status, 2, check.stdout);
    assert.match(check.stderr, /EDIT REFUSAL/);

    // `land` takes no --bank: the payload must not land beside an ignored flag.
    const land = run("charter", "land", "--guide", guidePath, "--answers", payloadPath, "--bank", path.join(root, "missing.md"));
    assert.equal(land.status, 2, land.stdout);
    assert.match(land.stderr, /EDIT REFUSAL/);
    assert.equal(readFileSync(guidePath, "utf8"), original, "a refused land writes nothing");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// ── 7. The named-slot read — `slot absent` is a state, never an omission ────
//    Issue #743 S8: a lane reads the project-level slots and the read degrades
//    explicitly when the project never answered. `state` used to list only the
//    slots a guide carried, so a slot the guide never carried vanished from the
//    answer — the silent skip AC3 forbids.

test("a named-slot read answers in the requested order and reports an absent key as `slot absent`", () => {
  const guide = guideFixture([["Repo purpose", "the job"], ["Team shape", "`<solo | small | large>`"]]);
  const slots = namedSlots(guide, ["Team shape", "Standing requirements", "Repo purpose"]);
  assert.deepEqual(slots.map((slot) => slot.key), ["Team shape", "Standing requirements", "Repo purpose"], "the request's order, not the guide's");
  assert.deepEqual(slots.map((slot) => slot.state), ["placeholder", "slot absent", "filled"]);
  assert.equal(slots[1].value, null, "an absent slot carries no value to record");
  assert.equal(slots[2].value, "the job");
  assert.deepEqual([...SLOT_STATES].sort(), ["filled", "placeholder", "slot absent"], "the three states are the closed set");
  // A key repeated in the request is one answer, not two rows.
  assert.equal(namedSlots(guide, ["Repo purpose", "Repo purpose"]).length, 1);
  assert.throws(() => namedSlots(guide, ["  "]), CharterRefusal);
});

test("a guide with no charter section answers `slot absent` for every requested key, never an empty list", () => {
  const slots = namedSlots("# AGENTS\n\n## Commands\n\n- gate: `true`\n", ["Active objective"]);
  assert.deepEqual(slots, [{ key: "Active objective", value: null, state: "slot absent" }]);
});

test("`charter state --slots` prints the three states and exits 1 when the read is degraded", () => {
  const root = scratch();
  try {
    const guidePath = path.join(root, "AGENTS.md");
    writeFileSync(guidePath, guideFixture([["Team shape", "small"], ["Active objective", "`<the objective, dated>`"]]));
    const degraded = run("charter", "state", "--guide", guidePath, "--slots", "Active objective,Standing requirements");
    assert.equal(degraded.status, 1, degraded.stderr);
    assert.match(degraded.stdout, /- Active objective: placeholder · /);
    assert.match(degraded.stdout, /- Standing requirements: slot absent/);
    assert.match(degraded.stdout, /absent 1/);

    const filled = run("charter", "state", "--guide", guidePath, "--slots", "Team shape");
    assert.equal(filled.status, 0, filled.stderr);
    assert.match(filled.stdout, /- Team shape: filled · small/);

    const json = run("charter", "state", "--guide", guidePath, "--slots", "Standing requirements", "--json");
    assert.equal(json.status, 1, json.stderr);
    const payload = JSON.parse(json.stdout);
    assert.equal(payload.ok, false);
    assert.equal(payload.degraded, true);
    assert.deepEqual(payload.slots.map((slot: { state: string }) => slot.state), ["slot absent"]);

    // The unnarrowed read keeps its own block byte for byte and never fails: it
    // reports what the guide carries, and `--slots` is the read that can be absent.
    const full = run("charter", "state", "--guide", guidePath);
    assert.equal(full.status, 0, full.stderr);
    assert.match(full.stdout, /- Team shape: filled\n/);
    assert.equal(/slot absent/.test(full.stdout), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("`charter state --slots` refuses an empty request instead of reporting nothing", () => {
  const root = scratch();
  try {
    const guidePath = path.join(root, "AGENTS.md");
    writeFileSync(guidePath, guideFixture([["Team shape", "small"]]));
    const empty = run("charter", "state", "--guide", guidePath, "--slots", ",");
    assert.equal(empty.status, 2, empty.stdout);
    assert.match(empty.stderr, /EDIT REFUSAL/);
    assert.match(empty.stderr, /--slots/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

// ── 8. Land: `none — <why>` is not an answer, and `replace` is the only overwrite ──

test("a `none — <why>` default is never stamped as an assumption — the slot stays unanswered", () => {
  const guideText = guideFixture([["Active objective", "`<the objective, dated>`"], ["Team shape", "`<solo | small | large>`"]]);
  const result = landAnswers({
    guideText,
    payload: { date: "2026-11-28", answers: {}, defaults: { "Active objective": "none — asking", "Team shape": "small" } },
  });
  assert.equal(result.rows.find((row) => row.key === "Active objective")!.status, "unanswered");
  assert.equal(result.rows.find((row) => row.key === "Team shape")!.status, "assumed");
  assert.equal(/none — asking/.test(result.text), false, "the guide never records `none — asking` as a value");
  assert.match(result.text, /\*\*Active objective:\*\* `<the objective, dated>`/, "the placeholder is left byte-identical");
});

test("a payload whose every default is `none — <why>` needs no date, because nothing is assumed", () => {
  const payload = parseLandPayload('{"defaults":{"Active objective":"none — asking"}}');
  assert.equal(payload.date, null);
  assert.throws(() => parseLandPayload('{"defaults":{"Team shape":"small"}}'), (error) => error instanceof CharterRefusal && /date/.test(error.message));
  assert.equal(isNoDefault("none — asking"), true);
  assert.equal(isNoDefault("none"), false, "a bare `none` names no reason, so it is not the shape");
  assert.equal(isNoDefault("small"), false);
});

test("a filled slot is overwritten only when the payload lists it in `replace`", () => {
  const guideText = guideFixture([["Active objective", "2026-11-01 — ship the runner"], ["Team shape", "solo"]]);
  const kept = landAnswers({ guideText, payload: { date: "2026-11-28", answers: { "Active objective": "2026-11-28 — ship the server" }, defaults: {} } });
  assert.equal(kept.rows.find((row) => row.key === "Active objective")!.status, "kept");
  assert.equal(kept.text, guideText, "an unlisted answer never rewrites a filled slot");

  const replaced = landAnswers({
    guideText,
    payload: { date: "2026-11-28", answers: { "Active objective": "2026-11-28 — ship the server" }, defaults: {}, replace: ["Active objective"] },
  });
  assert.equal(replaced.rows.find((row) => row.key === "Active objective")!.status, "replaced");
  assert.match(replaced.text, /\*\*Active objective:\*\* 2026-11-28 — ship the server/);
  assert.equal(replaced.rows.find((row) => row.key === "Team shape")!.status, "kept", "every other filled slot stays kept");
});

test("a `replace` entry with no matching answer, or one the guide does not carry, is refused", () => {
  const guideText = guideFixture([["Active objective", "2026-11-01 — ship the runner"]]);
  assert.throws(
    () => landAnswers({ guideText, payload: { date: "2026-11-28", answers: {}, defaults: {}, replace: ["Active objective"] } }),
    (error) => error instanceof CharterRefusal && /replace/.test(error.message) && /answers/.test(error.message),
  );
  assert.throws(
    () => landAnswers({ guideText, payload: { date: "2026-11-28", answers: { Nope: "x" }, defaults: {}, replace: ["Nope"] } }),
    (error) => error instanceof CharterRefusal && /slot/.test(error.message),
  );
  assert.throws(() => parseLandPayload('{"answers":{},"replace":"Active objective"}'), (error) => error instanceof CharterRefusal && /replace/.test(error.message));
  assert.throws(() => parseLandPayload('{"answers":{"a":"b"},"replace":["a","a"]}'), (error) => error instanceof CharterRefusal && /replace/.test(error.message));
});

// ── 9. The bank's check: `default` is a value or an explicit `none — <why>` ──

test("a row whose default is a bare `none` is refused — the reason is the shape", () => {
  const guide = guideFixture([["Repo purpose", "`<job>`"]]);
  const bare = checkBank({ guideText: guide, bankText: bankFixture([goodRow({ default: "none" })]) }).findings;
  assert.ok(bare.some((finding) => finding.code === "row-default-no-reason"), JSON.stringify(bare));
  const explained = checkBank({ guideText: guide, bankText: bankFixture([goodRow({ default: "none — asking, because an inherited answer is worse" })]) }).findings;
  assert.equal(explained.some((finding) => finding.code === "row-default-no-reason"), false, JSON.stringify(explained));
});

test("the shipped pair answers 21 rows and the two project-level slots are placeholders in the template", () => {
  const check = run("charter", "check", "--guide", path.join(REPO, GUIDE_REL), "--bank", path.join(REPO, BANK_REL));
  assert.equal(check.status, 0, check.stderr);
  assert.match(check.stdout, /21 row\(s\)/);
  const state = run("charter", "state", "--guide", path.join(REPO, GUIDE_REL), "--slots", "Active objective,Standing requirements");
  assert.equal(state.status, 1, "the template has not answered them, and the read says so");
  assert.match(state.stdout, /- Active objective: placeholder/);
  assert.match(state.stdout, /- Standing requirements: placeholder/);
});

test("this repository's own guide reports both project-level slots as `slot absent`", () => {
  // S8's degradation on the real tree: the owner has not declared an objective or
  // a standing list here, and IR10 keeps the lane from inventing either.
  const state = run("charter", "state", "--guide", path.join(REPO, "AGENTS.md"), "--slots", "Active objective,Standing requirements");
  assert.equal(state.status, 1, state.stderr);
  assert.match(state.stdout, /- Active objective: slot absent/);
  assert.match(state.stdout, /- Standing requirements: slot absent/);
});
