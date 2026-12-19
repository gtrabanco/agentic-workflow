#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/runner/sensors/pre-execution-contract.ts,skills/workflow-status/references/PRE_EXECUTION.md obligations=contract,failure-path

/**
 * Feature 28 / P11 + P16 (finding F38) — AC20 (obligation O20): a clean unit and a
 * never-reviewed unit must be two different facts.
 *
 *   1. a zero-finding review that carries its durable mark reports `review-ran`;
 *   2. a findings ledger with no mark does NOT — its presence proves nothing;
 *   3. a bound input moved after the mark → stale, never proof.
 *
 * All three are computed decisions over fixture state, exactly as AC20 words them
 * ("the two fixtures required by AC20 are computed decisions, not assertions that a
 * file exists"). The fixture state is not hand-written either: the mark row is built
 * from the shape `pre-execution-review`'s `LEDGERS.md` declares, and the state it is
 * decided over is a **real git repository under `os.tmpdir()`** whose revisions come
 * from commits this file makes — the same discipline `tests/pre-execution-sensor.test.mjs`
 * states for the digest sensor ("no test may commit into the repository it is
 * checking"). P16's fold (finding F38) is what moved the head here out of a constant:
 * a fixture that *injected* `headSha` could only ever exercise the branch where the
 * mark names the head, so it proved an unreachable state and stayed green while no
 * real review turn could ever produce that answer.
 *
 * The rule applied to that git state is not this file's either: `declareCurrencyRule`
 * reads the mechanical test out of `SENSOR_CORE.md` step 8 and applies what the
 * sensor actually orders. Run against the tree before the F38 fold
 * (`git archive <sha> | tar -x`, `WORKFLOW_STATUS_PRE_EXECUTION_REPO=<dir>`) the
 * document still keys currency on equality with the current head, so case 1 goes red
 * on the reachability of `mark-current` itself — which is the defect, not a paraphrase
 * of it. A regression of step 8 back to head-equality re-breaks this suite.
 *
 * Validators named: AC17 → tests/pre-execution-quality.test.mjs,
 * AC18 → tests/ledger-ownership.test.mjs, AC20 → this file.
 *
 * The repo root is re-pointable so the same suite can be run against a tree
 * extracted before this phase landed to prove it fails there. Point it with
 * WORKFLOW_STATUS_PRE_EXECUTION_REPO.
 */

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test, type TestContext } from "node:test";
import { fileURLToPath } from "node:url";
import { deriveReviewLoopCycles, parseReceipts } from "../src/runner/sensors/pre-execution-contract.ts";

const repoRoot = process.env.WORKFLOW_STATUS_PRE_EXECUTION_REPO
  ? path.resolve(process.env.WORKFLOW_STATUS_PRE_EXECUTION_REPO)
  : path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const read = (rel: string): string => fs.readFileSync(path.join(repoRoot, rel), "utf8");

const LEDGERS_REL = "skills/pre-execution-review/references/LEDGERS.md";
const SENSOR_CORE_REL = "skills/workflow-status/references/SENSOR_CORE.md";
const PRE_EXECUTION_REL = "skills/workflow-status/references/PRE_EXECUTION.md";
// Feature 61 P8: fix-template LEDGERS.md retired (unit doc carries evidence).
const TEMPLATE_RELS: string[] = [];

/** The fold ledger's fixed columns, owned by `review-change`'s PERSIST_AND_DECIDE.md. */
const FOLD_COLUMNS = ["id", "file:line", "axis", "severity", "class", "route", "folded"];
const COL: Record<string, number> = Object.fromEntries(FOLD_COLUMNS.map((c, i) => [c, i]));

const git = (cwd: string, ...args: string[]): string => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();

// --- the declared shape, read from the file that owns it ----------------------

const cellsOf = (line: string): string[] => line.split("|").map((cell: string) => cell.trim());

/** Read the durable review mark's declared row shape out of its owner document. */
interface MarkShape {
  columns: string[];
  values: string[];
  id: string;
  folded: string;
  shaColumn: string;
  shaIndex: number;
}

function declareMark(ledgerText: string): MarkShape {
  const block = /```text\n(review-mark@1\n[\s\S]*?)\n```/.exec(ledgerText)?.[1];
  if (!block) {
    throw new Error(`${LEDGERS_REL} declares no review-mark@1 row shape — a clean review has nothing to write`);
  }
  const [, header, row] = block.split("\n");
  const columns: string[] = cellsOf(header);
  const values: string[] = cellsOf(row);
  if (columns.join("|") !== FOLD_COLUMNS.join("|")) {
    throw new Error(`${LEDGERS_REL} declares the mark outside the fold ledger's columns: ${columns.join(" | ")}`);
  }
  if (values.length !== columns.length) throw new Error(`${LEDGERS_REL}: the mark row does not fill every column`);
  const shaIndex = values.findIndex((v: string) => v.includes("<40-hex sha>"));
  if (shaIndex === -1) throw new Error(`${LEDGERS_REL}: the mark binds no revision, so it cannot go stale`);
  return { columns, values, id: values[COL.id], folded: values[COL.folded], shaColumn: columns[shaIndex], shaIndex };
}

let mark: MarkShape | null = null;
let shapeFault: unknown = null;
try {
  mark = declareMark(read(LEDGERS_REL));
} catch (error) {
  shapeFault = error;
}
/** Every fixture-built decision needs the shape; fail the test that lacks it. */
const requireShape = (): MarkShape => {
  if (shapeFault) throw shapeFault;
  return mark!;
};

// --- the sensor's currency rule, read out of the document that orders it ------

const STEP8 = /(8\. \*\*Pending quality gates\.\*\*[\s\S]*?)9\. \*\*Fix-now fold ledger/;

/**
 * Which mechanical test does step 8 order for "is this mark still current?"
 * Exactly two forms are legal, and each is applied to real git state below:
 * `head-equality` (the sha the mark names *is* HEAD) and `bound-input-ancestry`
 * (the sha is an ancestor of HEAD and no later commit touched a bound input).
 * A step 8 that names neither leaves the sensor with no test to run, which is a
 * failure of this suite, not a licence to invent one here.
 */
interface CurrencyRule {
  kind: "bound-input-ancestry" | "head-equality";
  text: string;
}

function declareCurrencyRule(sensorText: string): CurrencyRule {
  const step8 = STEP8.exec(sensorText)?.[1];
  if (!step8) throw new Error(`${SENSOR_CORE_REL}: step 8 is gone — nothing keys the review-run proof`);
  const flat = step8.replace(/\s+/g, " ");
  if (/ancestor/.test(flat) && /no commit after it touched a bound input/.test(flat)) {
    return { kind: "bound-input-ancestry", text: flat };
  }
  if (/is the unit's current\s+head|is the unit's current head/.test(flat)) {
    return { kind: "head-equality", text: flat };
  }
  throw new Error(`${SENSOR_CORE_REL} step 8 states no mechanical currency test the sensor can apply`);
}

const currencyRule = declareCurrencyRule(read(SENSOR_CORE_REL));

// --- fixture state: rows built from the declared shape ------------------------

/** The mark row for one reviewed revision, assembled from the declared cells. */
const markRow = (sha: string): string => {
  const shape = requireShape();
  return `| ${shape.values.map((cell: string, i: number) => (i === shape.shaIndex ? `HEAD ${sha}` : cell)).join(" | ")} |`;
};

/** A finding row, i.e. what a review that found something writes. */
const findingRow = (
  id: string,
  file: string,
  { folded = "no", axis = "code", severity = "high", cls = "fix-now", route = "fold" }: { folded?: string; axis?: string; severity?: string; cls?: string; route?: string } = {},
): string =>
  `| ${id} | ${file} | ${axis} | ${severity} | ${cls} | ${route} | ${folded} |`;

/** A unit's `review-findings.md` ledger as fixture state. */
const foldLedger = (rows: string[]): string => [
  `| ${FOLD_COLUMNS.join(" | ")} |`,
  `|${FOLD_COLUMNS.map(() => "---").join("|")}|`,
  ...rows,
].join("\n");

const ledgerRows = (text: string): string[][] =>
  text
    .split("\n")
    .map((line: string) => line.trim())
    .filter((line: string) => /^\|/.test(line) && !/^\|[\s|:-]*\|?$/.test(line) && !/^\|\s*id\s*\|/.test(line))
    .map((line: string) => cellsOf(line.replace(/^\||\|\s*$/g, "")));

// --- a real repository: the revisions are commits, and this file makes them ---

const unitDir = (unit: string): string => `docs/features/${unit}`;
const LEDGER_REL = (unit: string): string => `${unitDir(unit)}/review-findings.md`;
const SPEC_REL = (unit: string): string => `${unitDir(unit)}/SPEC.md`;

/**
 * The paths a plan-stage review binds. Not written here: `SNAPSHOT.md` names this set
 * in prose and `scripts/pre-execution-contract.mjs` implements it as `STAGE_ARTIFACTS`,
 * so the file names are read out of that table — a stage gaining an artifact moves this
 * fixture with it instead of letting the fixture quietly test a smaller set. The table
 * is read as text, not imported: the contract module is dependency-free (its sole
 * consumers are the verifier and the sensor), and a red-first run against
 * `git archive <sha>` may have no built schema to load.
 */
function boundInputsFor(unit: string, snapshotSource: string): string[] {
  const plan = /plan:\s*\[([\s\S]*?)\n\s*\],/.exec(snapshotSource)?.[1];
  if (!plan) throw new Error("pre-execution-snapshot.mjs declares no plan-stage artifact table");
  const files = [...plan.matchAll(/file:\s*"([^"]+)"/g)].map((m) => m[1]);
  if (!files.length) throw new Error("the plan-stage artifact table names no file");
  return files.map((file: string) => `${unitDir(unit)}/${file}`);
}

const SNAPSHOT_BUILDER_REL = "packages/agentic-workflow/src/runner/sensors/pre-execution-contract.ts";
const boundTable = () => read(SNAPSHOT_BUILDER_REL);

/**
 * A toy repository holding one review unit: the artifacts a review binds, plus the
 * fold ledger the durable mark lives in. Every revision below is a commit this file
 * makes — the states under test are reachable ones.
 */
interface ReviewRepo {
  dir: string;
  unit: string;
  ledger: () => string;
  head: () => string;
  commitLedger: (rows: string[], message?: string) => string;
  commitBoundChange: (message?: string) => string;
  boundInputs: string[];
  first: string;
}

function makeReviewRepo(t: TestContext, unit = "99-toy"): ReviewRepo {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "workflow-status-mark-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  git(dir, "-c", "user.name=fixture", "-c", "user.email=fixture@example.invalid", "init", "-q", "-b", "main");
  const write = (rel: string, text: string): void => {
    const abs = path.join(dir, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, text);
  };
  const commit = (message: string): string => {
    git(dir, "add", "-A");
    git(dir, "-c", "user.name=fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", "commit", "-q", "-m", message);
    return git(dir, "rev-parse", "HEAD");
  };

  write(SPEC_REL(unit), `# ${unit}\n\n## Goal\n\nShip the thing.\n`);
  write(`${unitDir(unit)}/ACCEPTANCE.md`, "# Acceptance\n\n- A1 the thing ships.\n");
  write(`${unitDir(unit)}/TASKS.md`, `## P1 \u2014 Implementation\n\n- [x] Ship it.\n`);
  const first = commit(`docs(${unit}): the planning artifacts a review binds`);

  return {
    dir,
    unit,
    ledger: () => fs.readFileSync(path.join(dir, LEDGER_REL(unit)), "utf8"),
    head: () => git(dir, "rev-parse", "HEAD"),
    /** The review turn's terminal act: write the rows, commit them, return the new head. */
    commitLedger: (rows: string[], message = "docs(review): record the review"): string => {
      write(LEDGER_REL(unit), foldLedger(rows));
      return commit(message);
    },
    /** A commit that moves a bound input — the only kind of commit that ages a mark. */
    commitBoundChange: (message = "docs(spec): a bound input moved"): string => {
      write(SPEC_REL(unit), `# ${unit}\n\n## Goal\n\nShip the thing, and its export.\n`);
      return commit(message);
    },
    /** What a mark's currency is tested against: the artifact set the review bound. */
    boundInputs: boundInputsFor(unit, boundTable()),
    first,
  };
}

// --- the sensor's own decisions, computed over that state ---------------------

/** step 8's currency test, applied as the sensor's document orders it. */
function markIsCurrent(repo: ReviewRepo, markSha: string): boolean {
  const head = repo.head();
  if (currencyRule.kind === "head-equality") return markSha === head;
  let named: string;
  try {
    named = git(repo.dir, "rev-parse", "--verify", "--quiet", `${markSha}^{commit}`);
  } catch {
    return false; // a mark naming a revision outside this history binds nothing
  }
  return git(repo.dir, "log", "--format=%H", `${named}..${head}`, "--", ...repo.boundInputs).trim() === "";
}

/** step 8: does this unit carry a review mark for the state it is in now? */
interface ReviewState {
  ran: boolean;
  reason: string;
  marks?: number;
}

function reviewState(ledgerText: string, repo: ReviewRepo): ReviewState {
  const shape = requireShape();
  const marks = ledgerRows(ledgerText).filter((row: string[]) => row[COL.id] === shape.id);
  if (marks.length === 0) return { ran: false, reason: "no-mark" };
  const bound = /HEAD ([0-9a-f]{40})\b/.exec(marks[marks.length - 1][COL[shape.shaColumn]]);
  if (!bound) return { ran: false, reason: "malformed-mark" };
  return markIsCurrent(repo, bound[1])
    ? { ran: true, reason: "mark-current", marks: marks.length }
    : { ran: false, reason: "stale-mark", marks: marks.length };
}

/** step 9: the fix-now projection, unchanged — a mark is not a finding. */
const fixNowItems = (ledgerText: string): string[] =>
  ledgerRows(ledgerText)
    .filter((row: string[]) => /^F\d+$/.test(row[COL.id]) && row[COL.class] === "fix-now" && row[COL.folded] === "no")
    .map((row: string[]) => row[COL.id]);

/** the three per-unit flags step 8 derives, with the PR audit marker it also reads */
function qualityGates({
  ledgerText,
  repo,
  auditSha = null,
  prHeadSha = null,
}: {
  ledgerText: string;
  repo: ReviewRepo;
  auditSha?: string | null;
  prHeadSha?: string | null;
}): { review_pending: boolean; audit_pending: boolean; merge_ready: boolean; reason: string } {
  const review = reviewState(ledgerText, repo);
  const auditBound = Boolean(auditSha && auditSha === prHeadSha);
  return {
    review_pending: !review.ran,
    audit_pending: !auditBound,
    merge_ready: review.ran && auditBound,
    reason: review.reason,
  };
}

// --- the three AC20 states, plus the control that keeps the mark honest ------

const REVIEWED: string[] = [
  findingRow("F1", "skills/foo/SKILL.md:10", { folded: "yes" }),
  findingRow("F2", "skills/foo/SKILL.md:22"),
];

test("AC20 fixture 1 — the mark a real review turn leaves is current at the head that carries it", (t: TestContext) => {
  const shape = requireShape();
  const repo = makeReviewRepo(t);
  // The review runs at `repo.first`; its terminal act writes the mark and commits
  // it, which is how POLICY.md §8 orders the act. So the sha the mark names is
  // HEAD's parent by construction, and only step 8's rule decides the answer.
  const markCommit = repo.commitLedger([markRow(repo.first)]);
  assert.notEqual(markCommit, repo.first, "marking is a commit, so the head moved: this is what a real review leaves");

  const state = reviewState(repo.ledger(), repo);
  assert.equal(
    state.reason,
    "mark-current",
    `step 8 keys currency on "${currencyRule.kind}", which no real review turn can satisfy: the commit that carries ` +
      `the mark moves the head the mark is compared against, so ${SENSOR_CORE_REL} can never report review-ran for a ` +
      `unit reviewed at the revision it names, and AC20's mark-present fixture is unreachable.`,
  );
  assert.equal(state.ran, true, "the mark is the review-ran proof");
  assert.equal(qualityGates({ ledgerText: repo.ledger(), repo }).review_pending, false);
  assert.deepEqual(fixNowItems(repo.ledger()), [], "a mark is not a finding — nothing enters fix_now[]");
  assert.match(shape.id, /^[A-Z][A-Z0-9-]+$/, "the mark id is a fixed sentinel, never a finding id");
});

test("AC20's three states are three computed answers, each created by a commit this fixture makes", (t: TestContext) => {
  const repo = makeReviewRepo(t);
  // (a) markless — a findings ledger with rows, committed, no mark anywhere.
  repo.commitLedger(REVIEWED, "docs(review): the findings this review filed");
  const reviewedAt = repo.head();
  const markless = reviewState(repo.ledger(), repo);
  assert.equal(markless.reason, "no-mark");
  assert.equal(markless.ran, false, "ledger presence proves nothing about any review");
  // Everything the ledger does prove stays proven: the open finding still folds.
  assert.deepEqual(fixNowItems(repo.ledger()), ["F2"]);
  // and a never-reviewed unit reads identically — the sensor reports the missing
  // mark, never a verdict about history.
  assert.deepEqual(reviewState(foldLedger([]), repo), markless);

  // (b) current-mark — the same ledger marked at the revision it now holds.
  repo.commitLedger([...REVIEWED, markRow(reviewedAt)], "docs(review): mark the review that ran");
  const current = reviewState(repo.ledger(), repo);
  assert.equal(current.reason, "mark-current", `the rule step 8 states (${currencyRule.kind}) does not survive the commit that carries its own mark`);
  assert.equal(current.ran, true);

  // (c) stale-mark — a bound input moves afterwards: the reviewed bytes changed.
  repo.commitBoundChange();
  const stale = reviewState(repo.ledger(), repo);
  assert.equal(stale.reason, "stale-mark");
  assert.equal(stale.ran, false);
  assert.equal(qualityGates({ ledgerText: repo.ledger(), repo }).review_pending, true);
  assert.equal(qualityGates({ ledgerText: repo.ledger(), repo }).merge_ready, false);

  assert.deepEqual(
    [markless.reason, current.reason, stale.reason],
    ["no-mark", "mark-current", "stale-mark"],
    "AC20 needs three distinguishable states, and the sensor's own rule must reach all three",
  );
});

test("a mark survives its own commit because the fold ledger is not a bound input", (t: TestContext) => {
  const repo = makeReviewRepo(t);
  assert.ok(
    !repo.boundInputs.includes(LEDGER_REL(repo.unit)),
    "the fold ledger must not be a bound input: the mark's own commit would age the mark on arrival",
  );
  assert.ok(
    repo.boundInputs.includes(SPEC_REL(repo.unit)) && repo.boundInputs.includes(`${unitDir(repo.unit)}/TASKS.md`),
    "the bound set is not the snapshot's artifact set, so this case no longer tests the sensor's rule",
  );
  assert.equal(new Set(repo.boundInputs).size, repo.boundInputs.length, "the bound set carries a duplicate");
  const markCommit = repo.commitLedger([markRow(repo.first)]);
  assert.equal(
    git(repo.dir, "log", "--format=%H", `${repo.first}..${markCommit}`, "--", ...repo.boundInputs).trim(),
    "",
    "the mark's commit touched a bound input, so this fixture no longer isolates the rule",
  );
  assert.equal(markIsCurrent(repo, repo.first), true, `under step 8's "${currencyRule.kind}" rule a freshly committed mark must be current`);
});

test("negative control — a mark naming a revision outside this history is stale, never review-ran", (t: TestContext) => {
  const repo = makeReviewRepo(t);
  const foreign = "b4c9d8e7f6a5b4c3d2e1f0a9b8c7d6e5f4a3b2c1";
  const ledgerText = foldLedger([...REVIEWED, markRow(foreign)]);
  repo.commitLedger([...REVIEWED, markRow(foreign)]);
  const state = reviewState(ledgerText, repo);
  assert.equal(state.ran, false);
  assert.equal(state.reason, "stale-mark");
  assert.equal(qualityGates({ ledgerText, repo, auditSha: foreign, prHeadSha: repo.head() }).review_pending, true);
  // The same ledger read at the revision its mark names does report review-ran:
  // the mark is state-bound, not unit-bound.
  repo.commitLedger([...REVIEWED, markRow(repo.first)], "docs(review): mark the reviewed revision");
  assert.equal(reviewState(repo.ledger(), repo).ran, true);
  // Marks append: the older one stays as history, the newest one is what is read.
  const rerun = foldLedger([markRow(foreign), markRow(repo.head())]);
  assert.equal(reviewState(rerun, repo).ran, true);
  assert.equal(reviewState(rerun, repo).marks, 2);
});

test("the mark's shape has one owner, and the map plus both projections name its writer", () => {
  const shape = requireShape();
  const ledgers = read(LEDGERS_REL);
  assert.match(ledgers, /\u00a78 owns/, "LEDGERS.md cites POLICY.md \u00a78 for when an act marks");
  assert.doesNotMatch(ledgers, /\bsame act\b|are one act|MARK REPLAY/, "\u00a78 stays the only owner of the write rule");
  assert.notEqual(shape.folded, "no", "a mark never enters a `folded: no` read");
  assert.doesNotMatch(shape.id, /^F\d+$/, "the annotator's F<n> row pattern must not match a mark");

  // The shape is stated once. A citation of the grammar id elsewhere is allowed —
  // one-line pointers are the convention — so the scan looks for a second
  // *declaration*: the marker together with its column header and its row.
  const definition = "review-mark@1\nid | file:line | axis | severity | class | route | folded\nREVIEW-RAN";
  const stated: string[] = [];
  for (const dir of ["skills", "docs"]) {
    const entries: string[] = fs.readdirSync(path.join(repoRoot, dir), { recursive: true }) as string[];
    for (const entry of entries) {
      const rel = path.join(dir, entry).toString();
      if (!entry.toString().endsWith(".md") || !fs.statSync(path.join(repoRoot, rel)).isFile()) continue;
      if (read(rel).replace(/[ \t]+/g, " ").includes(definition)) stated.push(rel);
    }
  }
  assert.deepEqual(stated, [LEDGERS_REL], `the mark shape is defined in more than one file: ${stated.join(", ")}`);

  // The writer the map declares for it, in the authority and both copies.
  const ownerCells = [LEDGERS_REL, ...TEMPLATE_RELS].map((rel: string) => {
    const row = read(rel)
      .split("\n")
      .find((line: string) => /review-findings\.md/.test(line) && line.includes("review-change:"))!;
    const ownerIndex = row.trim().startsWith("review-findings") ? 2 : 1;
    return cellsOf(row)[ownerIndex].replace(/\s+/g, " ").trim();
  });
  assert.ok(ownerCells[0].includes("review-change:review-mark"), "the map declares no writer for the mark");
  assert.deepEqual([...new Set(ownerCells)].length, 1, `map and projections disagree: ${ownerCells.join(" / ")}`);
});

test("SENSOR_CORE keys step 8 on the mark and states a currency a real review survives", () => {
  requireShape();
  const sensor = read(SENSOR_CORE_REL);
  const step8 = STEP8.exec(sensor)?.[1];
  assert.ok(step8, "step 8 is gone from the sensor core");
  assert.match(step8, /durable review mark/);
  assert.match(step8, new RegExp(mark!.id), "step 8 does not name the mark row it reads");
  assert.match(step8, /LEDGERS\.md/, "step 8 does not cite the file that owns the mark's shape");
  // F38: the keying must be the ordering rule, its mechanical form named, and the
  // bound set cited to its owner rather than restated here.
  assert.equal(currencyRule.kind, "bound-input-ancestry", "step 8 keys the mark on equality with the head that carries it");
  assert.match(step8, /git log\s*`?<mark-sha>\.\.HEAD\s*--\s*<bound paths>`?/, "step 8 names no mechanical currency test");
  assert.match(step8, /SNAPSHOT\.md/, "step 8 does not cite the owner of the bound paths");
  assert.doesNotMatch(step8, /is the unit's\s+current\s+head/, "step 8 restored head-equality, which no review turn satisfies");
  assert.doesNotMatch(step8, /rows at all|IS that artifact|presence, with/, "step 8 still reads ledger presence as proof");
  assert.match(step8, /presence is never that proof/);
  // Everything else step 8 owned is still owned: the audit marker and the flags.
  assert.match(step8, /comment marker on the PR/);
  assert.match(step8, /`review_pending`[\s\S]*`audit_pending`[\s\S]*`merge_ready`/);
  assert.doesNotMatch(sensor, /review-mark@1/, "the sensor restates the mark's row shape instead of citing its owner");
  // step 9's projection is untouched by the new row kind.
  assert.match(sensor, /read only its\s+`folded: no` rows/);
});

test("PRE_EXECUTION cites step 8's currency and reports a missing mark as a gate", () => {
  requireShape();
  const doc = read(PRE_EXECUTION_REL);
  assert.match(doc, /durable review mark/);
  assert.match(doc, new RegExp(mark!.id));
  assert.match(doc, /LEDGERS\.md/, "no citation of the file that owns the shape");
  // One owner per rule: the projection cites step 8's currency rule instead of
  // restating a keying, so the head-equality wording must be gone from here too.
  assert.match(doc, /step 8's currency rule/, "PRE_EXECUTION states no pointer to the rule it applies");
  assert.doesNotMatch(doc, /is the unit's current head/, "PRE_EXECUTION restates a second currency rule");
  assert.match(doc, /no\s+mark leaves the unit\s+review-pending/);
  assert.doesNotMatch(doc, /review-mark@1/, "PRE_EXECUTION restates the mark's row shape");
  assert.doesNotMatch(doc, /presence of .*ledger.*proves/, "PRE_EXECUTION reads ledger presence as proof");
  // The step-6a sensing this file owns is unchanged: labels and legacy route.
  assert.match(doc, /\| `current` \| stage PASS verdict/);
  assert.match(doc, /### Legacy units/);
});

// ===========================================================================
// Feature 31 — the review-loop cap count the decider's refusal consumes
// ===========================================================================

const capReceipt = (stage: string, verdict: string, id: string): string => [
  `## Pre-execution review receipt v1 — ${stage}`,
  `- Review: ${id} · Snapshot: ${"b".repeat(64)} · Verdict: ${verdict}`,
  "",
].join("\n");

test("31: two consecutive unconverged receipts emit the count that stops a third invocation", () => {
  const progress = [
    capReceipt("spec", "spec-review-fail", "s1"),
    capReceipt("spec", "spec-review-fail", "s2"),
    capReceipt("plan", "plan-review-fail", "p1"),
    capReceipt("plan", "plan-review-fail", "p2"),
    capReceipt("plan", "plan-review-fail", "p3"),
  ].join("\n");
  assert.deepEqual(deriveReviewLoopCycles(parseReceipts(progress)), { spec: 2, plan: 3 });
});

test("31: a PASS resets the stage count to zero", () => {
  const progress = [
    capReceipt("plan", "plan-review-fail", "p1"),
    capReceipt("plan", "plan-review-fail", "p2"),
    capReceipt("plan", "plan-review-pass", "p3"),
  ].join("\n");
  assert.deepEqual(deriveReviewLoopCycles(parseReceipts(progress)), { spec: 0, plan: 0 });
});

test("31: no receipt for a stage reads zero", () => {
  assert.deepEqual(deriveReviewLoopCycles(parseReceipts("# Progress\n")), { spec: 0, plan: 0 });
});
