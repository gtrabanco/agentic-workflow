// test-obligation: protects=scripts/corpus-delta-check.ts obligations=contract,failure-path

/**
 * corpus-delta-check.test.ts — the declared-delta corpus pins (issue #799).
 *
 * The findings corpus used to be pinned by a frozen exact-equal block inside
 * `tests/findings-corpus.test.mjs`: every unit that persisted, folded or
 * reviewed findings re-pinned the same four numbers, so two units in flight
 * rewrote the same lines and conflicted. This unit replaces that pin with
 * declared data — one delta file per event, disjoint by filename — and a
 * computed expectation `base + Σ deltas`.
 *
 * What is pinned, and nothing else:
 *
 *   grammar     a delta file carries the closed field set, the closed event
 *               vocabulary (`persist`/`fold`/`review`), the closed counter set
 *               (`findings`/`reviewMarks`) and a rationale; anything else, or
 *               anything missing, refuses closed naming the file;
 *   arithmetic  the expectation is `base` plus every declared delta, summed per
 *               counter;
 *   verification every declared delta is reproduced by measuring the scanner at
 *               its own two commits (`before` → `after`): a declaration the
 *               measurement does not confirm is refused with both numbers;
 *   invariant   the expectation equals the measured tree state over the push
 *               range, so a counted corpus change with no declared delta is
 *               refused instead of absorbed.
 *
 * Fixture trees are throwaway git repositories under the OS temp dir, built
 * with the real scanner so the numbers are the reader's own. Their commits pass
 * identity per invocation (`-c user.name=… -c commit.gpgsign=false`), so no
 * fixture — and no checkout — has git config written to it.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  CARRIER,
  CORPUS_DELTA_CONTRACT,
  COUNTERS,
  EVENTS,
  checkCorpusDeltas,
  declaredSum,
  deltaNameFault,
  expectationFrom,
  measureAt,
  measureCommitAt,
  measureWorktree,
  measurementCachePath,
  ordinalFault,
  rangeFault,
  readCarrier,
  readMeasurements,
  scannerDigest,
  validateDelta,
  verifyDelta,
  writeMeasurements,
} from "../scripts/corpus-delta-check.ts";
import type { CorpusDelta, Counts, Measurer } from "../scripts/corpus-delta-check.ts";

const script = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "scripts", "corpus-delta-check.ts");
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const HUMAN = { name: "Fixture Human", email: "human@example.com" };
const cleanupDirs: string[] = [];

function tempTree(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "corpus-delta-"));
  cleanupDirs.push(dir);
  return dir;
}

test.after(() => {
  for (const dir of cleanupDirs) {
    try {
      fs.rmSync(dir, { recursive: true, force: true });
    } catch {
      // best effort
    }
  }
});

function write(root: string, rel: string, text: string): void {
  const file = path.join(root, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

function git(root: string, args: string[]): string {
  const result = spawnSync("git", ["-C", root, ...args], { encoding: "utf8" });
  assert.equal(result.status, 0, `git ${args.join(" ")} failed: ${result.stderr}`);
  return result.stdout.trim();
}

function commit(root: string, message: string): string {
  git(root, ["add", "-A"]);
  git(root, [
    "-c",
    `user.name=${HUMAN.name}`,
    "-c",
    `user.email=${HUMAN.email}`,
    "-c",
    "commit.gpgsign=false",
    "commit",
    "--quiet",
    "--no-gpg-sign",
    "-m",
    message,
  ]);
  return git(root, ["rev-parse", "HEAD"]);
}

/** A unit doc whose `## Findings` table holds `rows` open rows and whose Log
 *  holds `marks` review marks — the two counters the pin reads. */
function unitDoc({ unit, rows = 0, marks = 0 }: { unit: string; rows?: number; marks?: number }): string {
  const findings = ["| id | S# / file:line | axis | severity | impact | class | route |", "|---|---|---|---|---|---|---|"];
  for (let i = 1; i <= rows; i++) {
    findings.push(`| F${i} | S1 (x) | code | high | fix-now | fold | fix |`);
  }
  const log = [];
  for (let i = 1; i <= marks; i++) log.push(`- **R${i}** — 2026-12-03, review cycle ${i} · PASS.`);
  return `---\ntype: feature\n---\n\n# ${unit}\n\n## Findings\n\n${findings.join("\n")}\n\n## Log\n\n${log.join("\n")}\n`;
}

/** The shared shape of every delta fixture: one unit, one event, two counters. */
interface DeltaInput {
  unit?: string;
  event?: string;
  before?: string;
  after?: string;
  findings?: number;
  reviewMarks?: number;
  rationale?: string;
}

function delta({
  unit = "801-fixture",
  event = "persist",
  before,
  after,
  findings = 0,
  reviewMarks = 1,
  rationale = "fixture rationale",
}: DeltaInput = {}): CorpusDelta {
  return {
    contract: CORPUS_DELTA_CONTRACT,
    unit,
    event,
    before: before as string,
    after: after as string,
    counts: { findings, reviewMarks },
    rowDigests: [],
    rationale,
  } as CorpusDelta;
}

function writeDelta(root: string, name: string, payload: unknown): void {
  write(root, path.join(CARRIER, "deltas", name), `${JSON.stringify(payload, null, 2)}\n`);
}

function writeBase(root: string, counts: Counts, sha: string): void {
  write(root, path.join(CARRIER, "base.json"), `${JSON.stringify({ contract: CORPUS_DELTA_CONTRACT, sha, counts }, null, 2)}\n`);
}

/** A repository with one unit doc, an empty carrier, and its base commit. */
function fixture(): string {
  const root = tempTree();
  git(root, ["init", "--quiet", "--initial-branch=main"]);
  write(root, "docs/features/801-fixture/SPEC.md", unitDoc({ unit: "801-fixture", rows: 2, marks: 1 }));
  const first = commit(root, "feat: the unit doc");
  writeBase(root, { findings: 2, reviewMarks: 1 }, first);
  fs.mkdirSync(path.join(root, CARRIER, "deltas"), { recursive: true });
  commit(root, "chore: the base");
  return root;
}

/** A fixture whose range carries one declared corpus event, so a sweep has two
 *  corpora to measure instead of one: `base → event → declaration`. Returns the
 *  root and the event's `before` commit (the carrier's base stays the fixture's
 *  own first commit, as `writeBase` froze it). */
function movingFixture(): { root: string; base: string; event: string } {
  const root = fixture();
  const base = git(root, ["rev-parse", "HEAD"]);
  write(root, "docs/features/801-fixture/SPEC.md", unitDoc({ unit: "801-fixture", rows: 3, marks: 2 }));
  const event = commit(root, "feat: the corpus moves");
  writeDelta(root, "20261209-801-fixture-persist-1.json", delta({ unit: "801-fixture", before: base, after: event, findings: 1, reviewMarks: 1 }));
  commit(root, "chore: declare the event");
  return { root, base, event };
}

test("contract: the carrier, the event vocabulary and the counter set are the closed ones", () => {
  assert.equal(CARRIER, ".agentic-workflow/corpus-deltas");
  assert.equal(CORPUS_DELTA_CONTRACT, "corpus-delta@1");
  assert.deepEqual([...EVENTS].sort(), ["fold", "persist", "review"]);
  assert.deepEqual([...COUNTERS].sort(), ["findings", "reviewMarks"]);
});

test("grammar: a well-formed delta validates and carries every closed field back", () => {
  const before = "f".repeat(40);
  const after = "a".repeat(40);
  const verdict = validateDelta(delta({ before, after }), { file: "20261203-801-fixture-persist-1.json" });
  assert.equal(verdict.ok, true, JSON.stringify(verdict));
  assert.ok(verdict.delta);
  assert.equal(verdict.delta.unit, "801-fixture");
  assert.equal(verdict.delta.event, "persist");
  assert.deepEqual(verdict.delta.counts, { findings: 0, reviewMarks: 1 });
});

test("grammar: a missing closed field refuses closed and names the file and the field", () => {
  const before = "f".repeat(40);
  const after = "a".repeat(40);
  for (const field of ["unit", "event", "before", "after", "counts", "rationale"]) {
    const payload = delta({ before, after }) as unknown as Record<string, unknown>;
    delete payload[field];
    const verdict = validateDelta(payload, { file: `${field}.json` });
    assert.equal(verdict.ok, false, `${field} must not validate when absent`);
    assert.match(verdict.reason ?? "", new RegExp(`${field}\\.json`), `the refusal names the file (${field})`);
    assert.match(verdict.reason ?? "", new RegExp(field), `the refusal names the field (${field})`);
  }
});

test("grammar: an unknown event, counter key or field refuses closed", () => {
  const payload = delta({ before: "f".repeat(40), after: "a".repeat(40) }) as unknown as Record<string, unknown>;
  assert.equal(validateDelta({ ...payload, event: "archive" } as unknown as CorpusDelta, { file: "bad-event.json" }).ok, false, "an unknown event refuses");
  assert.match(validateDelta({ ...payload, event: "archive" } as unknown as CorpusDelta, { file: "bad-event.json" }).reason ?? "", /archive/);
  assert.equal(validateDelta({ ...payload, counts: { findings: 0, reviewMarks: 1, legacyLedgers: 2 } } as unknown as CorpusDelta, { file: "bad-counter.json" }).ok, false, "an unpinned counter refuses");
  assert.match(validateDelta({ ...payload, counts: { findings: 0, reviewMarks: 1, legacyLedgers: 2 } } as unknown as CorpusDelta, { file: "bad-counter.json" }).reason ?? "", /legacyLedgers/);
  assert.equal(validateDelta({ ...payload, extra: true } as unknown as CorpusDelta, { file: "bad-field.json" }).ok, false, "an unknown field refuses");
  assert.match(validateDelta({ ...payload, extra: true } as unknown as CorpusDelta, { file: "bad-field.json" }).reason ?? "", /extra/);
});

test("grammar: the delta name owns the unit's namespace — disjoint by construction", () => {
  assert.equal(deltaNameFault("20261203-801-fixture-persist-1.json", { unit: "801-fixture", event: "persist", ordinal: 1 }), null);
  assert.match(deltaNameFault("20261203-802-other-persist-1.json", { unit: "801-fixture", event: "persist", ordinal: 1 }) ?? "", /unit/);
  assert.match(deltaNameFault("20261203-801-fixture-review-1.json", { unit: "801-fixture", event: "persist", ordinal: 1 }) ?? "", /event/);
  assert.match(deltaNameFault("not-a-delta.json", { unit: "801-fixture", event: "persist", ordinal: 1 }) ?? "", /name/);
});

test("arithmetic: a fold's signed counts sum into the expectation", () => {
  const base = { findings: 10, reviewMarks: 4 };
  const deltas: CorpusDelta[] = [
    { counts: { findings: 3, reviewMarks: 0 } },
    { counts: { findings: -2, reviewMarks: 0 } },
  ] as unknown as CorpusDelta[];
  assert.deepEqual(declaredSum(deltas), { findings: 1, reviewMarks: 0 }, "a fold removes the rows it closed");
  assert.deepEqual(expectationFrom(base, deltas), { findings: 11, reviewMarks: 4 });
});

test("grammar: the fold event's counters are signed — a delta may declare the counter the fold removes", () => {
  const root = fixture();
  // The event: one of the fixture's two rows leaves the carrier's table — the
  // fold this grammar exists to declare, and the movement the scanner reads.
  const before = git(root, ["rev-parse", "HEAD"]);
  write(root, "docs/features/801-fixture/SPEC.md", unitDoc({ unit: "801-fixture", rows: 1, marks: 1 }));
  const after = commit(root, "docs: the fold — one row leaves the carrier");

  const measured = measureAt(root, before, after);
  assert.deepEqual(measured.declared, { findings: -1, reviewMarks: 0 }, "the scanner reads the fold backwards");

  const verdict = validateDelta(delta({ event: "fold", before, after, findings: -1, reviewMarks: 0 }), {
    file: "20261204-801-fixture-fold-1.json",
  });
  assert.equal(verdict.ok, true, JSON.stringify(verdict));
  assert.ok(verdict.delta);
  assert.deepEqual(verdict.delta.counts, { findings: -1, reviewMarks: 0 }, "the signed counter is carried back, never zeroed");
  assert.equal(verifyDelta(root, verdict.delta, { file: "20261204-801-fixture-fold-1.json" }).ok, true, "the declared fold is the measurement");
});

test("grammar: the base's own counts stay non-negative — a signed counter is a delta's movement, never a base", () => {
  const root = fixture();
  writeBase(root, { findings: -1, reviewMarks: 1 }, git(root, ["rev-parse", "HEAD"]));
  const carrier = readCarrier(root);
  assert.equal(carrier.base, null);
  assert.ok(carrier.failures.some((line) => /non-negative/.test(line)), carrier.failures.join("\n"));
});

test("arithmetic: the expectation is the base plus every declared delta, summed per counter", () => {
  const base = { findings: 10, reviewMarks: 4 };
  const deltas: CorpusDelta[] = [
    { counts: { findings: 3, reviewMarks: 0 } },
    { counts: { findings: 0, reviewMarks: 2 } },
    { counts: { findings: 1, reviewMarks: 1 } },
  ] as unknown as CorpusDelta[];
  assert.deepEqual(declaredSum(deltas), { findings: 4, reviewMarks: 3 });
  assert.deepEqual(expectationFrom(base, deltas), { findings: 14, reviewMarks: 7 });
});

test("arithmetic: a declared delta the scanner does not confirm refuses naming both numbers and the file", () => {
  const root = fixture();
  const before = git(root, ["rev-parse", "HEAD"]);
  // The event: one more open row and one more review mark.
  write(root, "docs/features/801-fixture/SPEC.md", unitDoc({ unit: "801-fixture", rows: 3, marks: 2 }));
  const after = commit(root, "feat: the event the delta declares");

  const measured = measureAt(root, before, after);
  assert.deepEqual(measured.declared, { findings: 1, reviewMarks: 1 }, "the scanner measures the event exactly");

  const honest = validateDelta(delta({ before, after, findings: 1, reviewMarks: 1 }), { file: "honest.json" });
  assert.ok(honest.delta);
  assert.equal(verifyDelta(root, honest.delta, { file: "honest.json" }).ok, true);

  const inflated = validateDelta(delta({ before, after, findings: 3, reviewMarks: 1 }), { file: "20261203-801-fixture-persist-1.json" });
  assert.ok(inflated.delta);
  const verdict = verifyDelta(root, inflated.delta, { file: "20261203-801-fixture-persist-1.json" });
  assert.equal(verdict.ok, false);
  assert.match(verdict.reason ?? "", /20261203-801-fixture-persist-1\.json/, "the refusal names the delta file");
  assert.match(verdict.reason ?? "", /findings/, "the refusal names the counter");
  assert.match(verdict.reason ?? "", /declares 3/, "the refusal names the declared number");
  assert.match(verdict.reason ?? "", /measures 1/, "the refusal names the measured number");
});

test("failure-path: a delta citing an unresolvable commit refuses closed", () => {
  const root = fixture();
  const head = git(root, ["rev-parse", "HEAD"]);
  const missing = validateDelta(delta({ before: "0".repeat(40), after: head }), { file: "unresolvable.json" });
  assert.ok(missing.delta);
  const verdict = verifyDelta(root, missing.delta, { file: "unresolvable.json" });
  assert.equal(verdict.ok, false);
  assert.match(verdict.reason ?? "", /unresolvable|does not resolve/i);
  assert.match(verdict.reason ?? "", /unresolvable\.json/);
});

test("failure-path: digests that do not match the named carrier rows refuse closed", () => {
  const root = fixture();
  const before = git(root, ["rev-parse", "HEAD"]);
  write(root, "docs/features/801-fixture/SPEC.md", unitDoc({ unit: "801-fixture", rows: 3, marks: 2 }));
  const after = commit(root, "feat: the event");
  const payload = delta({ before, after, findings: 1, reviewMarks: 1 });
  payload.rowDigests = [{ file: "docs/features/801-fixture/SPEC.md", digest: "0000000000aa" }];
  const verdict = verifyDelta(root, payload, { file: "bad-digests.json" });
  assert.equal(verdict.ok, false);
  assert.match(verdict.reason ?? "", /digest/i);
  assert.match(verdict.reason ?? "", /docs\/features\/801-fixture\/SPEC\.md/);
});

test("failure-path: a counted corpus change with no declared delta refuses (the sum is not the measurement)", () => {
  const root = fixture();
  // A corpus change nobody declared: a second row and a second mark, no delta file.
  write(root, "docs/features/801-fixture/SPEC.md", unitDoc({ unit: "801-fixture", rows: 3, marks: 2 }));
  commit(root, "feat: an undeclared event");
  const carrier = readCarrier(root);
  assert.equal(carrier.deltas.length, 0);
  assert.ok(carrier.base);
  const measured = measureAt(root, carrier.base.sha, "HEAD");
  const expectation = expectationFrom(carrier.base.counts, carrier.deltas);
  assert.notDeepEqual(expectation, measured.now, "the closed sum and the measurement disagree");
  assert.equal(measured.now.findings, 3);
  assert.equal(measured.now.reviewMarks, 2);
});

test("validation: one scan per run — each distinct commit is measured once, the working tree once", async () => {
  const root = fixture();
  const before = git(root, ["rev-parse", "HEAD"]);
  write(root, "docs/features/801-fixture/SPEC.md", unitDoc({ unit: "801-fixture", rows: 3, marks: 2 }));
  const after = commit(root, "feat: the event");
  writeDelta(root, "20261203-801-fixture-persist-1.json", delta({ before, after, findings: 1, reviewMarks: 1 }));
  commit(root, "chore: declare the delta");

  const scan = counting(root);
  const outcome = await checkCorpusDeltas({ root, base: before, measure: scan });
  assert.equal(outcome.ok, true, JSON.stringify(outcome.failures));
  // The sweeps' range, the delta's endpoints and the working tree — each commit
  // is asked for once, never once per leg: the scan the check repeats on every
  // push is the cost the compaction threshold is set against.
  assert.equal(new Set(scan.scans).size, scan.scans.length, "no commit is measured twice");
  assert.equal(scan.scans.length, outcome.swept!.commits, "the sweep asks for each commit of the range exactly once");
  assert.equal(scan.worktreeScans, 1, "the working tree is read once per run");
});

test("validation: the sweep memoizes by docs tree — an unchanged tree costs no second archive", async () => {
  const root = fixture();
  const start = git(root, ["rev-parse", "HEAD"]);
  // Three commits that move the tree without moving the documentation it holds:
  // the scanner reads `docs/**` only, so one archive answers for all three.
  for (const leaf of ["a", "b", "c"]) {
    write(root, `notes-${leaf}.txt`, `${leaf}\n`);
    commit(root, `chore: note ${leaf}`);
  }
  const outcome = await checkCorpusDeltas({ root, base: start });
  assert.equal(outcome.ok, true, JSON.stringify(outcome.failures));
  assert.equal(outcome.swept!.commits, 4, "every commit of the range is compared, the base state included");
  assert.equal(outcome.scans.length, 1, "four commits, one documentation tree, one archive");
});

test("validation: the measurement's identity is the two trees the reader walks — a docs file it never opens costs no second scan", async () => {
  const root = fixture();
  const start = git(root, ["rev-parse", "HEAD"]);
  // The reader opens a unit's `SPEC.md` and `review-findings.md` under
  // `docs/features` and `docs/fix`, and nothing else — `isCorpusPath` owns that
  // shape. A commit that moves the roadmap, the generated projection or a
  // research note cannot move the corpus, so the sweep must not pay a second
  // measurement for it: the cost the compaction threshold is set against is the
  // number of distinct corpora a range holds, never the number of files.
  for (const [leaf, text] of [
    ["docs/ROADMAP.md", "# Roadmap\n\n## Features\n\n| NN | Slug | Status | Dependencies | Summary |\n|---|---|---|---|---|\n| 801 | `fixture` | done | — | x |\n\n## Fixes\n\n| Issue | Topic | Status |\n|---|---|---|\n"],
    ["docs/generated/units.md", "# units\n"],
    ["docs/research/note.md", "a note\n"],
  ]) {
    write(root, leaf, text);
    commit(root, `docs: ${leaf}`);
  }
  const outcome = await checkCorpusDeltas({ root, base: start });
  assert.equal(outcome.ok, true, JSON.stringify(outcome.failures));
  assert.equal(outcome.swept!.commits, 4, "every commit of the range is compared, the base state included");
  assert.equal(outcome.scans.length, 1, "four commits, one corpus the reader can read, one measurement");
});

test("validation: the sweep measures the state the carrier accounts for at every commit of the range", async () => {
  const root = fixture();
  const carrier = readCarrier(root);
  const start = git(root, ["rev-parse", "HEAD"]);
  write(root, "docs/features/801-fixture/SPEC.md", unitDoc({ unit: "801-fixture", rows: 3, marks: 2 }));
  const after = commit(root, "feat: the declared event");
  writeDelta(root, "20261203-801-fixture-persist-1.json", delta({ before: start, after, findings: 1, reviewMarks: 1 }));
  const declared = commit(root, "chore: declare the delta");

  const outcome = await checkCorpusDeltas({ root, base: start });
  assert.equal(outcome.ok, true, JSON.stringify(outcome.failures));
  assert.equal(outcome.swept!.from, start, "the sweep starts at the range's base, the later of the two");
  assert.equal(outcome.swept!.to, declared, "the sweep ends at the range's head");
  assert.equal(outcome.swept!.commits, 3, "the base state and the three commits it spans are all compared");
});

test("failure-path: a net-zero undeclared pair between the endpoints is refused, naming the commit", async () => {
  const root = fixture();
  const start = git(root, ["rev-parse", "HEAD"]);
  // The field shape of issue #818, on a fixture: the persist commit rewrites the
  // section and drops the open row, the fold commit re-lands it.
  write(root, "docs/features/801-fixture/SPEC.md", unitDoc({ unit: "801-fixture", rows: 1, marks: 1 }));
  const persist = commit(root, "docs: persist — the rewrite drops an open row");
  write(root, "docs/features/801-fixture/SPEC.md", unitDoc({ unit: "801-fixture", rows: 2, marks: 1 }));
  const fold = commit(root, "docs: fold — the row is re-landed");

  const outcome = await checkCorpusDeltas({ root, base: start });
  const text = outcome.failures.join("\n");
  assert.equal(outcome.ok, false, "a −1 and a +1 that cancel are not a zero movement");
  assert.match(text, new RegExp(persist.slice(0, 7)), "the refusal names the commit that dipped");
  assert.match(text, /measures findings 1/, "the refusal names what the scanner measures there");
  assert.match(text, /accounts for findings 2/, "the refusal names what the carrier accounts for");
  assert.match(text, /no delta declared/, "the refusal names the missing declaration");
  assert.doesNotMatch(text, new RegExp(fold.slice(0, 7)), "the re-landing commit is back at the accounted state, so it is never named");
});

test("failure-path: a Findings table that grows at one commit with no declared delta is refused, naming the commit and the file", async () => {
  const root = fixture();
  const start = git(root, ["rev-parse", "HEAD"]);
  // The shape of unit 870 (issue #884): the unit doc's Findings table grows by
  // three rows in one commit and no delta file declares it. The sweep must
  // refuse the growth at the commit that made it — and name the authoring path,
  // the carrier file and the rows it gained, so the refusal points at the table
  // that owes the declaration instead of leaving the unit to guess which edit it
  // was. This is the issue's AC2 second option: the sweep already refuses; this
  // names where the refusal came from.
  write(root, "docs/features/801-fixture/SPEC.md", unitDoc({ unit: "801-fixture", rows: 5, marks: 1 }));
  const grown = commit(root, "docs: persist three finding rows, no delta declared");
  const outcome = await checkCorpusDeltas({ root, base: start });
  const text = outcome.failures.join("\n");
  assert.equal(outcome.ok, false, "an undeclared growth is refused");
  assert.match(text, new RegExp(grown.slice(0, 7)), "the refusal names the commit that grew the table");
  assert.match(text, /no delta declared/, "the refusal names the missing declaration");
  assert.match(text, /docs\/features\/801-fixture\/SPEC\.md/, "the refusal names the authoring path — the file that grew");
  assert.match(text, /\+3/, "the refusal names how many finding rows the file gained");
});

test("validation: the same net-zero pair declared by two deltas passes, and the re-landing commit is never named", async () => {
  const root = fixture();
  const start = git(root, ["rev-parse", "HEAD"]);
  write(root, "docs/features/801-fixture/SPEC.md", unitDoc({ unit: "801-fixture", rows: 1, marks: 1 }));
  const persist = commit(root, "docs: persist — the rewrite drops an open row");
  write(root, "docs/features/801-fixture/SPEC.md", unitDoc({ unit: "801-fixture", rows: 2, marks: 1 }));
  const fold = commit(root, "docs: fold — the row is re-landed");
  writeDelta(root, "20261203-801-fixture-persist-1.json", delta({ event: "persist", before: start, after: persist, findings: -1, reviewMarks: 0 }));
  writeDelta(root, "20261204-801-fixture-fold-1.json", delta({ event: "fold", before: persist, after: fold, findings: 1, reviewMarks: 0 }));
  commit(root, "chore: declare both movements");

  const outcome = await checkCorpusDeltas({ root, base: start });
  assert.equal(outcome.ok, true, JSON.stringify(outcome.failures));
  assert.deepEqual(outcome.failures, [], "each movement is accounted for at the commit it happened in");
});

test("failure-path: a base whose counts are not the measurement at its own sha refuses", async () => {
  const root = fixture();
  const stale = readCarrier(root).base!.sha;
  // The shape the compaction of 2026-12-05 left behind (issue #818's field data):
  // an undeclared rise, then a base frozen at the OLD sha carrying the NEW counts.
  write(root, "docs/features/801-fixture/SPEC.md", unitDoc({ unit: "801-fixture", rows: 3, marks: 2 }));
  commit(root, "feat: an undeclared rise");
  writeBase(root, { findings: 3, reviewMarks: 2 }, stale);
  commit(root, "chore: the base freezes a forward count at a backward sha");

  const outcome = await checkCorpusDeltas({ root });
  const text = outcome.failures.join("\n");
  assert.equal(outcome.ok, false, "a base that does not measure at its own sha has no frozen starting point");
  assert.match(text, new RegExp(stale.slice(0, 7)), "the refusal names the base commit");
  assert.match(text, /measures findings 2/, "the scanner's measurement at the base sha");
  assert.match(text, /accounts for findings 3/, "the counts the base claims");
  // The head leg alone passes: the sum equals the working tree, which is exactly
  // how the endpoint-only check let this shape through.
  assert.deepEqual(expectationFrom({ findings: 3, reviewMarks: 2 }, []), measureWorktree(root));
});

test("validation: a commit that carries no docs tree reads as the empty corpus", async () => {
  const root = tempTree();
  git(root, ["init", "--quiet", "--initial-branch=main"]);
  write(root, "README.md", "# fixture\n");
  const empty = commit(root, "chore: no documentation yet");
  writeBase(root, { findings: 0, reviewMarks: 0 }, empty);
  fs.mkdirSync(path.join(root, CARRIER, "deltas"), { recursive: true });
  write(root, path.join(CARRIER, "deltas", ".gitkeep"), "");
  commit(root, "chore: the base");

  assert.deepEqual(measureCommitAt(root, empty), { findings: 0, reviewMarks: 0 }, "no docs tree is the empty corpus, never an archive failure");
  // The carrier's base is the doc-less commit, so the sweep starts there and
  // crosses into the first state that carries rows: an undeclared movement is
  // refused, and the doc-less base is measured instead of throwing.
  write(root, "docs/fix/801-fixture/SPEC.md", unitDoc({ unit: "801-fixture", rows: 2, marks: 1 }));
  commit(root, "docs: the first corpus state");
  const outcome = await checkCorpusDeltas({ root });
  assert.equal(outcome.ok, false, "the movement from zero rows is undeclared");
  assert.match(outcome.failures.join("\n"), /measures findings 2/);
});

test("validation: the sweep starts at the carrier's base — an absorbed event before it is never re-judged", async () => {
  const root = tempTree();
  git(root, ["init", "--quiet", "--initial-branch=main"]);
  write(root, "docs/fix/801-fixture/SPEC.md", unitDoc({ unit: "801-fixture", rows: 2, marks: 1 }));
  const first = commit(root, "docs: the first state");
  // An undeclared movement the carrier's base later absorbs: a compaction's own
  // subject, and the sweep may never ask a later push to declare it again.
  write(root, "docs/fix/801-fixture/SPEC.md", unitDoc({ unit: "801-fixture", rows: 1, marks: 1 }));
  commit(root, "docs: an absorbed movement");
  const anchor = git(root, ["rev-parse", "HEAD"]);
  writeBase(root, { findings: 1, reviewMarks: 1 }, anchor);
  fs.mkdirSync(path.join(root, CARRIER, "deltas"), { recursive: true });
  write(root, path.join(CARRIER, "deltas", ".gitkeep"), "");
  commit(root, "chore: the base re-freezes after the movement");

  const outcome = await checkCorpusDeltas({ root, base: first });
  assert.equal(outcome.ok, true, JSON.stringify(outcome.failures));
  assert.equal(outcome.swept!.from, anchor, "the sweep starts at the carrier's base, never before it");
});

test("validation: an off-range delta is refused by both legs of the range rule", () => {
  const root = fixture();
  const base = git(root, ["rev-parse", "HEAD"]);
  write(root, "docs/features/801-fixture/SPEC.md", unitDoc({ unit: "801-fixture", rows: 3, marks: 2 }));
  const declared = commit(root, "feat: the event and its declaration");
  const event = git(root, ["rev-parse", "HEAD"]);

  // base — before — after is the shape of every honest delta.
  assert.equal(rangeFault(root, base, event, base, declared), null);
  // The declaration is a separate commit on top of the event: also honest.
  assert.equal(rangeFault(root, base, event, base, undefined), null);
  // A delta whose whole range sits on a branch this push does not carry: both
  // endpoints are unreachable, which is the shape the rule refuses.
  const published = git(root, ["rev-parse", "HEAD"]);
  git(root, ["checkout", "--quiet", "-b", "side"]);
  write(root, "docs/features/801-fixture/SPEC.md", unitDoc({ unit: "801-fixture", rows: 4, marks: 2 }));
  const sideBefore = commit(root, "feat: a side-branch event start");
  write(root, "docs/features/801-fixture/SPEC.md", unitDoc({ unit: "801-fixture", rows: 5, marks: 2 }));
  const sideAfter = commit(root, "feat: the side-branch event");
  git(root, ["checkout", "--quiet", "main"]);
  assert.match(rangeFault(root, sideBefore, sideAfter, base, published) ?? "", /off your branch/);
});

test("validation: a published delta still verifies on an update push — the carrier's own base decides the shim refusal, never the push range", async () => {
  const root = fixture();
  const before = git(root, ["rev-parse", "HEAD"]);
  write(root, "docs/features/801-fixture/SPEC.md", unitDoc({ unit: "801-fixture", rows: 3, marks: 2 }));
  const after = commit(root, "feat: the event");
  writeDelta(root, "20261203-801-fixture-persist-1.json", delta({ before, after, findings: 1, reviewMarks: 1 }));
  commit(root, "chore: declare the delta");
  // The update push: the branch was already published at `after` — the hook's
  // push base is the remote tip, which every declared delta predates.
  const published = after;
  const outcome = await checkCorpusDeltas({ root, base: published });
  assert.equal(outcome.ok, true, JSON.stringify(outcome.failures));
});

test("validation: a delta that starts before its own base refuses, naming the file", async () => {
  const root = fixture();
  const before = git(root, ["rev-parse", "HEAD"]);
  write(root, "docs/features/801-fixture/SPEC.md", unitDoc({ unit: "801-fixture", rows: 3, marks: 2 }));
  const after = commit(root, "feat: the event");
  writeDelta(root, "20261203-801-fixture-persist-1.json", delta({ before, after, findings: 1, reviewMarks: 1 }));
  commit(root, "chore: declare the delta");

  // `after` as the range's base: the delta starts before the base, so the event
  // it declares is already counted — a shim the sum would otherwise absorb, and
  // this leg names the file first.
  const verdict = verifyDelta(root, delta({ before, after, findings: 1, reviewMarks: 1 }), {
    file: "20261203-801-fixture-persist-1.json",
    before: after,
    after: "HEAD",
  });
  assert.equal(verdict.ok, false);
  assert.match(verdict.reason ?? "", /20261203-801-fixture-persist-1\.json/);
  assert.match(verdict.reason ?? "", /already inside the integrated base/);
});

test("grammar: a delta named outside its own unit-and-event ordinal namespace refuses closed", () => {
  const at = (unit: string, event: string, ordinal: number) => ({ unit, event, ordinal });
  // The ordinal is the position within the unit's own event kind, so a second
  // unit's first event never renumbers this one.
  assert.equal(ordinalFault([at("801-fixture", "persist", 1), at("802-other", "persist", 1)]), null);
  assert.equal(ordinalFault([at("801-fixture", "persist", 1), at("801-fixture", "persist", 2)]), null);
  assert.match(ordinalFault([at("801-fixture", "persist", 2)]) ?? "", /missing the ordinal 1/);
  assert.match(ordinalFault([at("801-fixture", "persist", 1), at("801-fixture", "persist", 3)]) ?? "", /missing the ordinal 2/);
  assert.match(ordinalFault([at("801-fixture", "persist", 1), at("801-fixture", "persist", 1)]) ?? "", /duplicate/);
});

test("failure-path: a carrier the walk cannot read refuses closed instead of escaping", () => {
  const root = fixture();
  write(root, path.join(CARRIER, "base.json"), "{ not json");
  const brokenBase = readCarrier(root);
  assert.equal(brokenBase.base, null);
  assert.ok(brokenBase.failures.some((line) => /base\.json: not JSON/.test(line)), brokenBase.failures.join("\n"));

  const second = fixture();
  write(second, path.join(CARRIER, "deltas", "20261203-801-fixture-persist-1.json"), "{ not json");
  const brokenDelta = readCarrier(second);
  assert.deepEqual(brokenDelta.deltas, []);
  assert.match(brokenDelta.failures.join("\n"), /20261203-801-fixture-persist-1\.json: not JSON/);

  const run = spawnSync(process.execPath, [script, "--check"], { cwd: root, encoding: "utf8" });
  assert.equal(run.status, 1, "a malformed base fails the check closed");
  assert.match(run.stdout, /CORPUS DELTA REJECTION — /);
  assert.equal(run.stderr, "", "the refusal is a verdict line on stdout, never a stack trace");
});

test("contract: a delta directory out of tree is refused, never silently satisfied", async () => {
  const root = fixture();
  const before = git(root, ["rev-parse", "HEAD"]);
  write(root, "docs/features/801-fixture/SPEC.md", unitDoc({ unit: "801-fixture", rows: 3, marks: 2 }));
  const after = commit(root, "feat: the event");
  const outside = tempTree();
  write(outside, "20261203-801-fixture-persist-1.json", JSON.stringify(delta({ before, after, findings: 1, reviewMarks: 1 })));
  const deltasDir = path.join(root, CARRIER, "deltas");
  fs.rmdirSync(deltasDir);
  fs.symlinkSync(outside, deltasDir);
  commit(root, "chore: link a delta dir outside the tree");

  const outcome = await checkCorpusDeltas({ root, base: before });
  assert.equal(outcome.ok, false, "a symlinked carrier never satisfies the pin");
  assert.match(outcome.failures.join("\n"), /symbolic link|outside the tree|is not the carrier/);
});

test("contract: a binary file dropped in the carrier is refused, never read", () => {
  const root = fixture();
  fs.writeFileSync(path.join(root, CARRIER, "deltas", "20261203-801-fixture-persist-1.json"), Buffer.from([0x7b, 0x00, 0x7d]));
  const carrier = readCarrier(root);
  assert.match(carrier.failures.join("\n"), /20261203-801-fixture-persist-1\.json/);
});

test("contract: the gate's pushBase shape parses — the hook passes --root, --base and --remote to a range-bound step", () => {
  // The pre-push hook hands every `pushBase: true` step the same three flags
  // (runStepAsync appends `--root <root> --base <rev> --remote <name>`), so the
  // corpus step parses the shape its registry row declares or the push gate
  // fails on a usage error instead of the pin.
  const root = fixture();
  const base = git(root, ["rev-parse", "HEAD"]);
  const run = spawnSync(process.execPath, [script, "--check", "--root", root, "--base", base, "--remote", "origin"], {
    encoding: "utf8",
  });
  assert.notEqual(run.status, 2, `the pushBase shape is a usage error: ${run.stderr}`);
});

test("check: a declared delta that the tree confirms passes, and the same tree without it fails", () => {
  const root = fixture();
  const before = git(root, ["rev-parse", "HEAD"]);
  write(root, "docs/features/801-fixture/SPEC.md", unitDoc({ unit: "801-fixture", rows: 3, marks: 2 }));
  const after = commit(root, "feat: the declared event");
  const clean = run(root, ["--check", "--base", before]);
  assert.equal(clean.status, 1, "an undeclared change fails the check");
  assert.match(clean.stdout, /CORPUS DELTA REJECTION —/);
  assert.match(clean.stdout, /no declared delta/);

  writeDelta(root, "20261203-801-fixture-persist-1.json", delta({ before, after, findings: 1, reviewMarks: 1 }));
  commit(root, "chore: declare the delta");
  const declared = run(root, ["--check", "--base", before]);
  assert.equal(declared.status, 0, declared.stdout + declared.stderr);
  assert.match(declared.stdout, /verdict: PASS/);
});

test("check: the real tree passes at HEAD and its carrier is the declared one", { timeout: 180_000 }, async () => {
  const carrier = readCarrier(ROOT);
  assert.deepEqual(carrier.failures, [], "the committed carrier validates");
  assert.ok(carrier.base);
  assert.equal(carrier.base.contract, CORPUS_DELTA_CONTRACT);
  // One check, one scan: the assertion reads the check's own measurement instead
  // of re-deriving it through a second subprocess, so a green tree cannot die on
  // the clock (the case measured 5011-5020ms against bun's 5s default before).
  // Since the per-commit sweep (issue #818) the case also sweeps every commit of
  // the verification range — one corpus measurement per distinct `docs` tree, so
  // the range is every landed unit — and it declares the same budget
  // scripts/test-timeout-allowlist.json carries for it: the bound is re-measured
  // with the row, never widened to taste, and the row's `measured` cell records
  // the conditions (bun 1.4.6 honors the option, node 26.13.0 accepts the shape).
  // Issue #882: the measurement is now one file per clone, namespaced by the
  // reader's own source digest and claimed by one session at a time, so the
  // sibling worktrees of a clone no longer measure the same history beside each
  // other. Re-measured on this 6-CPU box: 2.0-2.6s cold beside five CPU hogs, and
  // 8.8-9.4s in the worst condition the issue records (six concurrent suite runs
  // of this file); the declared 30s is 3x that, and the sweep's cost still falls
  // to a compaction when the carrier README's trigger fires.
  const result = await checkCorpusDeltas({ root: ROOT, base: carrier.base!.sha });
  assert.deepEqual(result.failures, [], "the real tree verifies: every delta reproduces and the sum matches");
  assert.deepEqual(result.counts.expectations, expectationFrom(carrier.base!.counts, carrier.deltas), "base + Σ deltas is the expectation the check derives");
  assert.deepEqual(result.counts.expectations, result.counts.measured, "base + Σ deltas equals the measurement");
  assert.equal(result.ok, true, "the check's own verdict, not a re-implementation of it");
});

test("contract: a measurement made in one worktree answers the repository's sibling checkout", { timeout: 120000 }, async () => {
  // Issue #882's cost: the documented failing host runs two to five other gates
  // from sibling worktrees, and each of them re-measured the same history. The
  // measurement is a function of the corpus alone (PE-004), so one worktree's
  // answer is every worktree's answer — asserted through the measurer's own tally
  // (`scans`), never through the cache file, which may legitimately be absent.
  const { root, base } = movingFixture();
  const checkout = path.join(tempTree(), "worktree");
  git(root, ["worktree", "add", "--quiet", checkout, "-b", "sibling"]);

  const sibling = await checkCorpusDeltas({ root: checkout, base });
  assert.deepEqual(sibling.failures, [], "the shipped check passes in the sibling worktree");
  assert.ok(sibling.scans.length > 0, "the sibling worktree measured the corpora it swept (cold cache)");

  const own = await checkCorpusDeltas({ root, base });
  assert.deepEqual(own.failures, [], "the shipped check passes in the repository's own checkout");
  assert.deepEqual(own.scans, [], "the sibling's measurements answer this checkout — no corpus is measured twice for one clone");
});

test("contract: measurements from another reader digest are discarded, never trusted", () => {
  // The cache is shared by every worktree of a clone, including worktrees of a
  // branch that moves the reader itself. A number another reader produced is not
  // evidence about this reader's grammar, so it is kept on disk for its own runs
  // and never read here (S4: nothing is confirmed from numbers nobody re-derived).
  const root = fixture();
  const file = measurementCachePath(root);
  assert.equal(path.dirname(file), path.join(path.resolve(root), ".agentic-workflow", "cache"), "a repository's own checkout holds the cache its worktrees share");
  const other = "a".repeat(64);
  writeMeasurements(file, new Map([["dirs:aa:bb", { findings: 9, reviewMarks: 9 }]]), other);
  assert.equal(readMeasurements(file, scannerDigest()).size, 0, "another reader's numbers are not this reader's");
  assert.deepEqual(readMeasurements(file, other).get("dirs:aa:bb"), { findings: 9, reviewMarks: 9 }, "the writer's own namespace still answers it");

  writeMeasurements(file, new Map([["dirs:cc:dd", { findings: 1, reviewMarks: 2 }]]));
  assert.equal(readMeasurements(file, other).size, 1, "a write from this reader leaves the sibling namespace intact");
  assert.deepEqual(readMeasurements(file).get("dirs:cc:dd"), { findings: 1, reviewMarks: 2 }, "this reader reads back what it wrote");
  assert.match(scannerDigest(), /^[0-9a-f]{64}$/, "the reader's digest is a full sha-256");
});

test("failure-path: a rev-parse that answers nothing for a present commit never reads as absent", { timeout: 60000 }, () => {
  // Issue #882's secondary symptom, reproduced exactly: the object is present,
  // `git cat-file -t` answers `commit` on demand, and `git rev-parse --verify
  // --quiet <sha>^{commit}` answers nothing because a concurrent session is
  // rewriting the shared object store. The sweep must not report that commit
  // absent — a transient read is not evidence of absence.
  const { root, base } = movingFixture();
  const head = git(root, ["rev-parse", "HEAD"]);
  assert.equal(git(root, ["cat-file", "-t", head]), "commit", "the object the shim hides is present");
  const shim = tempTree();
  const gitBinary = spawnSync("sh", ["-c", "command -v git"], { encoding: "utf8" }).stdout.trim();
  fs.writeFileSync(
    path.join(shim, "git"),
    [
      "#!/bin/sh",
      "# Issue #882's secondary symptom: one object read answers nothing for an object that is present.",
      'case " $* " in',
      '  *" rev-parse "*" $SHIM_FAIL^{commit} "*) exit 1 ;;',
      "esac",
      'exec "$SHIM_REAL_GIT" "$@"',
      "",
    ].join("\n"),
    { mode: 0o755 },
  );
  const run = spawnSync(process.execPath, [script, "--check", "--root", root, "--base", base], {
    encoding: "utf8",
    env: { ...process.env, PATH: `${shim}${path.delimiter}${process.env.PATH}`, SHIM_REAL_GIT: gitBinary, SHIM_FAIL: head },
  });
  assert.equal(run.status, 0, `a present commit is never reported absent: ${run.stdout}${run.stderr}`);
  assert.match(run.stdout, /verdict: PASS/);
  assert.doesNotMatch(run.stdout, /does not resolve to a commit/);
});

test("failure-path: a claim entry the filesystem refuses never stalls the sweep", { timeout: 30000 }, () => {
  // External verify A2 (2026-12-09) on issue #882: the claim is coordination,
  // and the measurer's own contract says a claim the filesystem refuses is no
  // claim at all, so the caller measures — never a gate failure. A claim path
  // that exists, is stale and cannot be removed (a file where the code wants a
  // directory) made `claim()` recurse without a bound: the run hung under bun
  // and overflowed the stack under node, so the push behind it never answered.
  const root = fixture();
  const base = readCarrier(root).base!.sha;
  const claim = `${measurementCachePath(root)}.claim`;
  fs.mkdirSync(path.dirname(claim), { recursive: true });
  fs.writeFileSync(claim, "");
  const past = new Date(Date.now() - 10 * 60 * 1000);
  fs.utimesSync(claim, past, past);
  const run = spawnSync(process.execPath, [script, "--check", "--root", root, "--base", base], {
    encoding: "utf8",
    timeout: 20000,
  });
  assert.equal(run.status, 0, `an un-removable claim never stalls the sweep: ${run.stdout}${run.stderr}`);
  assert.match(run.stdout, /verdict: PASS/);
  assert.doesNotMatch(run.stdout, /Maximum call stack size exceeded/);
});

test("contract: the budget row's reason cell names the measurement the check performs", () => {
  // External verify A1 (2026-12-09): the row's `reason` cell narrated the
  // retired `git archive | tar` mechanism while the shipped check reads the
  // two directory trees straight out of git — a sibling surface asserting the
  // old truth beside this unit's own README, which says the opposite.
  const rows = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts", "test-timeout-allowlist.json"), "utf8"));
  const row = rows.find((entry: { path: string; reason: string }) => entry.path === "tests/corpus-delta-check.test.ts");
  assert.ok(row, "the suite's own allowlist row exists");
  assert.doesNotMatch(row.reason, /git archive/, "the reason cell describes the measurement the shipped check performs");
});

interface CliResult {
  status: number | null;
  stdout: string;
  stderr: string;
}

function run(root: string, args: string[]): CliResult {
  return spawnSync(process.execPath, [script, ...args], { cwd: root, encoding: "utf8" }) as unknown as CliResult;
}

/** A measurement seam that records what the check asked for, so the scan count
 *  is asserted instead of inferred from wall-clock time. It memoizes like the
 *  shipped measurer does — a commit asked for twice is one scan, which is the
 *  cost the check repeats on every push. */
function counting(root: string) {
  const scans: string[] = [];
  const memo = new Map<string, Counts>();
  let worktree = 0;
  return {
    scans,
    get worktreeScans() {
      return worktree;
    },
    commit(sha: string): Counts {
      if (!memo.has(sha)) {
        scans.push(sha);
        memo.set(sha, measureCommitAt(root, sha));
      }
      return memo.get(sha) as Counts;
    },
    worktree() {
      worktree++;
      return measureWorktree(root);
    },
    findingsByFile(_rev: string): Map<string, number> {
      return new Map<string, number>();
    },
  };
}

/** A repository whose range carries a merge from a branch cut **before** the
 *  frozen base — the shape issue #910 reports. The side branch is cut at `cut`
 *  and never sees the review mark the base counts, so its commits measure a
 *  corpus the freeze never saw. `mode` says what the side branch does to the
 *  corpus: `none` touches nothing under `docs/`, `move` lands one new row that
 *  survives the merge, `dip` drops a row and re-lands it (net zero). */
function mergedFixture(mode: string) {
  const root = tempTree();
  git(root, ["init", "--quiet", "--initial-branch=main"]);
  write(root, "docs/features/801-fixture/SPEC.md", unitDoc({ unit: "801-fixture", rows: 1, marks: 0 }));
  write(root, "docs/features/802-side/SPEC.md", unitDoc({ unit: "802-side", rows: 1, marks: 0 }));
  const cut = commit(root, "feat: two unit docs, cut before the freeze");
  write(root, "docs/features/801-fixture/SPEC.md", unitDoc({ unit: "801-fixture", rows: 1, marks: 1 }));
  const marked = commit(root, "review: a mark lands on main");
  writeBase(root, { findings: 2, reviewMarks: 1 }, marked);
  fs.mkdirSync(path.join(root, CARRIER, "deltas"), { recursive: true });
  commit(root, "chore: the base");

  git(root, ["checkout", "--quiet", "-b", "side", cut]);
  let sideTip = null;
  if (mode === "none" || mode === "graft") {
    write(root, "notes/SIDE.md", mode === "graft" ? "no corpus movement here, severed\n" : "no corpus movement here\n");
    sideTip = commit(root, "docs: the side branch, no corpus movement");
  } else if (mode === "move") {
    write(root, "docs/features/803-side/SPEC.md", unitDoc({ unit: "803-side", rows: 1, marks: 0 }));
    sideTip = commit(root, "feat: the side branch lands a row");
  } else {
    fs.rmSync(path.join(root, "docs/features/802-side/SPEC.md"));
    commit(root, "feat: the side branch drops a row");
    write(root, "docs/features/802-side/SPEC.md", unitDoc({ unit: "802-side", rows: 1, marks: 0 }));
    sideTip = commit(root, "feat: the side branch re-lands it");
  }
  git(root, ["checkout", "--quiet", "main"]);
  git(root, ["merge", "--quiet", "--no-ff", "side", "-m", "merge: the side branch into main"]);
  if (mode === "graft") {
    // The severance: the side tip loses its parent, so the commit the side
    // branch carried shares no ancestor with main — `git merge-base <base>
    // <side-sha>` answers nothing for it. Real git honors `.git/info/grafts`;
    // the check's `merge-base` probes hit the same objects.
    fs.mkdirSync(path.join(root, ".git", "info"), { recursive: true });
    fs.writeFileSync(path.join(root, ".git", "info", "grafts"), `${sideTip}\n`);
  }
  return { root, base: marked, cut };
}

test("lineage: a branch merged in from a cut older than the base is reported, never refused", async () => {
  const { root, base } = mergedFixture("none");
  const outcome = await checkCorpusDeltas({ root, base });
  const text = outcome.failures.join("\n");
  assert.equal(outcome.ok, true, `a branch that moved no corpus must not refuse: ${text}`);
  assert.doesNotMatch(text, /no delta declared/, "the false cause is not printed for an off-lineage commit");
  assert.ok(outcome.swept!.offLineage >= 1, "the off-lineage commits are counted, never silently dropped");
});

test("lineage: a net movement on the merged branch still refuses, naming the divergence point", async () => {
  const { root, base } = mergedFixture("move");
  const outcome = await checkCorpusDeltas({ root, base });
  const text = outcome.failures.join("\n");
  assert.equal(outcome.ok, false, "a row the merge carries with no declared delta is a real movement");
  assert.match(text, /the branch's divergence point/, "the refusal names the expectation the branch owed");
  assert.match(text, /accounts for findings 2/, "the branch's own baseline is its divergence point, not the frozen base");
});

test("lineage: a −1/+1 pair inside the merged branch still refuses at the dip", async () => {
  const { root, base } = mergedFixture("dip");
  const outcome = await checkCorpusDeltas({ root, base });
  const text = outcome.failures.join("\n");
  assert.equal(outcome.ok, false, "the cancelling pair is #818's case and must not be traded for the lineage rule");
  assert.match(text, /measures findings 1/, "the dip is named by what the scanner measures there");
  assert.match(text, /the branch's divergence point/, "and by the baseline that branch owed");
  assert.match(text, /no delta declared/, "the cause is the missing declaration, not the lineage");
});

test("lineage: a delta realized on main before the divergence point never joins an off-lineage branch's expectation (issue #930)", async () => {
  const { root, base, cut } = mergedFixture("none");
  // One review mark lands on main AFTER the base freeze (a +1 delta declared on
  // main's lineage); the side branch cut before it lands one no-op commit. The
  // branch is off-lineage and its expectation must stay its own divergence
  // baseline: the main lineage's delta belongs to main, never phantom-added to
  // the side branch's debt (the #930 count).
  write(root, "docs/features/801-fixture/SPEC.md", unitDoc({ unit: "801-fixture", rows: 1, marks: 2 }));
  const event = commit(root, "review: a second mark lands on main");
  writeDelta(root, "20261209-801-fixture-review-1.json", delta({ unit: "801-fixture", event: "review", before: base, after: event, findings: 0, reviewMarks: 1 }));
  commit(root, "chore: the declared delta");
  git(root, ["checkout", "--quiet", "-b", "late-side", cut]);
  write(root, "notes/LATE.md", "no corpus movement here either\n");
  commit(root, "docs: the late side branch, still no corpus movement");
  git(root, ["checkout", "--quiet", "main"]);
  git(root, ["merge", "--quiet", "--no-ff", "late-side", "-m", "merge: the late side branch into main"]);
  // Push shape: range base newer than the side branch's cut.
  const outcome = await checkCorpusDeltas({ root, base: event });
  const text = outcome.failures.join("\n");
  assert.equal(outcome.ok, true, `a branch that moved no corpus must not refuse even with a base lineage delta: ${text}`);
  assert.doesNotMatch(text, /no delta declared/, "the phantom expectation never prints");
  assert.ok(outcome.swept!.offLineage >= 1, "the off-lineage commits stay counted");
});

test("lineage: a merge-base that answers nothing is skipped and counted, never judged against a guess", async () => {
  // — justifies: the sweep's error-state claim — an unresolvable divergence probe reports instead of refusing (O8) — the branch the fix shipped but no fixture ever drove.
  const { root, base } = mergedFixture("graft");
  const outcome = await checkCorpusDeltas({ root, base });
  const text = outcome.failures.join("\n");
  assert.equal(outcome.ok, true, `a severed lineage carries no judgment the branch could owe: ${text}`);
  assert.doesNotMatch(text, /no delta declared/, "the unresolvable probe never refuses on a guess");
  assert.ok(outcome.swept!.offLineage >= 1, "the severed commits stay counted, never silently dropped");
});
