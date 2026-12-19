#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/runner/sensors/pre-execution-snapshot.ts obligations=contract,failure-path

/**
 * Feature 28 — the snapshot sensor as a BLACK BOX (findings RS3(b), RS13, RS14).
 *
 * The `pre-execution-snapshot` runner subcommand resolves its repository from its own
 * location, so every test here copies the script into a throwaway git repository
 * under `os.tmpdir()` and runs it there. That is what makes the three behaviours
 * under test provable at all: RS3(b) is a statement about what a NEW COMMIT does
 * to a digest, and no test may commit into the repository it is checking.
 *
 * What each block owns:
 *   RS3(b) — `sourceRevision`/`artifactRevisionId` default to the newest commit
 *            that touched a BOUND path, so recording a receipt (a `progress.md`
 *            write) and every unrelated commit stop invalidating it, while an
 *            explicit `--source-revision`/`--artifact-revision` still overrides.
 *   RS13   — `verify` names the drifted dimension (a code from the published
 *            `PRE_EXECUTION_FRESHNESS_CODES`) and the bound paths that moved,
 *            and keeps `missing-receipt-snapshot` for "no receipt / no digest".
 *   RS14   — a feature `plan` snapshot without `--parent` fails with the remedy,
 *            and a FIX unit's plan snapshot binds no parent at all.
 */

import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test as nodeTest } from "node:test";
import type { TestContext } from "node:test";

import { loadSchemaRuntime } from "../../../scripts/schema-runtime.mjs";
import { ROADMAP_DOCUMENT } from "../src/index-document.ts";
import { fileURLToPath } from "node:url";

const test = nodeTest;

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const BIN = path.join(repoRoot, "packages", "agentic-workflow", "bin", "agentic-workflow.ts");
/** The module whose own source one case reads, installed from the crate. */
const SENSOR_MODULE = path.join(repoRoot, "packages", "agentic-workflow", "src", "runner", "sensors", "pre-execution-snapshot.ts");
// Built runtime, with an actionable error instead of ERR_MODULE_NOT_FOUND when
// the gitignored dist/ has not been produced yet (see scripts/schema-runtime.mjs).
const schema = await loadSchemaRuntime();
const { PRE_EXECUTION_FRESHNESS_CODES, buildPreExecutionArtifactSnapshot, digestPreExecutionArtifactSnapshot } = schema;

const git = (cwd: string, ...args: string[]): string => execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd, encoding: "utf8" }).trim();

/** A unit doc the `spec-product-v1` selector accepts (14-section, feature 61 + #305). */
const specText = (objective: string = "Ship the thing."): string => `# Toy unit

## Objective

${objective}

## Why

Because the customer needs it.

## User outcome

Users can do X.

## Acceptance criteria

- [x] S1 is done.

## Impact

Nothing outside this fixture.

## Non-goals

- Not S2.

## Future cost

None known.

## Applicable tests

- Unit tests.

## Known pre-existing issues

None.

## Tasks

- [x] Implement S1.

## Evidence

No external evidence.

## Progress log

- P1 done.

## Next

Ship it.

## References

[Link](https://example.com)
`;

const ACCEPTANCE = "# Acceptance\n\n- A1 the thing ships.\n";
const ROADMAP = "# Roadmap\n\n| 99 | 99-toy | planned |\n";
const GUIDE = "# Project guide\n\nRules.\n";
const UNIT_DIR = "docs/features/99-toy";

/**
 * One fresh repository: planning artifacts, the four bound context files, and one
 * deliberately UNBOUND path (`src/code.ts`) that every RS3(b) test edits.
 */
interface Fixture {
  root: string;
  write: (rel: string, text: string) => void;
  commit: (message: string) => string;
  run: (...args: string[]) => { status: number | null; stdout: string; stderr: string };
  build: (...args: string[]) => { digest: string; snapshot: any; result: { status: number | null; stdout: string; stderr: string } };
  unitKind: string;
  dir: string;
  unit: string;
}

function makeRepo(t: TestContext, { unitKind = "feature", dir = UNIT_DIR, unit = "99-toy" }: { unitKind?: string; dir?: string; unit?: string } = {}): Fixture {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "pre-exec-sensor-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const write = (rel: string, text: string) => {
    const abs = path.join(root, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, text);
  };
  // The sandbox is a consumer project: the sensor runs from the installed crate
  // and senses this repository through its working directory, so the fixture
  // copies no runner source in.
  write(`${dir}/SPEC.md`, specText());
  write(`${dir}/ACCEPTANCE.md`, ACCEPTANCE);
  write(`${dir}/PLAN.md`, "# Plan\n\nP1 ships it.\n");
  write(`${dir}/planning-evidence.md`, "# Evidence\n\n- PE-1 measured.\n");
  write(`${dir}/planning-obligations.md`, "# Obligations\n\n- OB-1.\n");
  write(ROADMAP_DOCUMENT, ROADMAP);
  write("AGENTS.md", GUIDE);
  write("src/code.ts", "export const a = 1;\n");
  git(root, "init", "-q", "-b", "main");
  // fix/162: the receipts these fixtures record carry a hardcoded reached finish
  // (2026-08-31). Every commit is dated BEFORE that finish so the new
  // impossible-timeline guard (which requires a finish after the recorded
  // revision's commit date) never mis-flags the fixture as back-dated — the
  // fixture's own assertion is that the commit predates the review it enables.
  const FIXTURE_DATE = "2026-08-30T00:00:00Z";
  const gitDate = (...args: string[]): string => execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", ...args], {
    cwd: root, encoding: "utf8",
    env: { ...process.env, GIT_COMMITTER_DATE: FIXTURE_DATE, GIT_AUTHOR_DATE: FIXTURE_DATE },
  }).trim();
  const commit = (message: string): string => {
    gitDate("add", "-A", "--", ".");
    gitDate("commit", "-qm", message);
    return gitDate("rev-parse", "HEAD");
  };
  commit("planning artifacts frozen");
  const run = (...args: string[]) =>
    spawnSync(process.execPath, [BIN, "pre-execution-snapshot", ...args], {
      cwd: root, encoding: "utf8", timeout: 120000,
    });
  /** `build` and parse the JSON snapshot the CLI printed (digest on line 1). */
  const build = (...args: string[]) => {
    const r = run("build", ...args);
    assert.equal(r.status, 0, `build failed: ${r.stderr}`);
    const [observedDigest, ...rest] = r.stdout.split("\n");
    return { digest: observedDigest.trim(), snapshot: JSON.parse(rest.join("\n")), result: r };
  };
  return { root, write, commit, run, build, unitKind, dir, unit };
}

/** The receipt block format `review-spec`/`review-plan` publish (OUTPUT.md). */
interface ReceiptBlockInput {
  stage: string;
  unit: string;
  unitKind: string;
  digest: string;
  sourceRevision: string;
  artifactRevision: string;
  parent: string;
  policy?: string;
  verdict: string;
}

function receiptBlock({ stage, unit, unitKind, digest, sourceRevision, artifactRevision, parent, policy = "v1", verdict }: ReceiptBlockInput): string {
  const parentLine = stage === "spec"
    ? `- Unit: ${unit} · Stage: ${stage} · Parent: null`
    : `- Unit: ${unit} · Stage: ${stage} · Unit kind: ${unitKind}\n- Parent SPEC snapshot: ${parent} · Parent Product receipt: rs-toy-001`;
  return `## Pre-execution review receipt v1 — ${stage}
- Review: rs-toy-001 · Snapshot: ${digest} · Verdict: ${verdict}
${parentLine}
- Source revision: ${sourceRevision} · Artifact revision: ${artifactRevision}
- Reviewer: reviewer-session · Session: s-1 · Role: reviewer · Author: author-team
- Author exclusion: not-enforceable · Context clean: true
- Model diversity: not-applicable · Policy: ${policy}
- Started/finished: 2026-08-31T00:00:00Z/2026-08-31T00:05:00Z · Findings: 0 (material open: 0)
`;
}

interface RecordReceiptOptions {
  stage?: string;
  unitKind?: string;
  policy?: string;
  parent?: string;
}

/** Record the current bytes as a PASS receipt for `stage` and commit that write. */
function recordReceipt(f: Fixture, { stage = "spec", unitKind = "feature", policy = "v1", parent }: RecordReceiptOptions = {}): { digest: string; snapshot: any; result: any; commit: string } {
  const args = ["--stage", stage, "--dir", f.dir, "--unit", f.unit, "--unit-kind", unitKind];
  if (parent) args.push("--parent", parent);
  const built = f.build(...args);
  const progressPath = `${f.dir}/progress.md`;
  const previous = fs.existsSync(path.join(f.root, progressPath))
    ? fs.readFileSync(path.join(f.root, progressPath), "utf8") : "";
  f.write(progressPath, `${previous}${receiptBlock({
    stage, unit: f.unit, unitKind, digest: built.digest,
    sourceRevision: built.snapshot.sourceRevision, artifactRevision: built.snapshot.artifactRevisionId,
    parent: built.snapshot.parentSpecSnapshotDigest ?? "null", policy,
    verdict: stage === "spec" ? "spec-review-pass" : "plan-review-pass",
  })}\n`);
  const commit = f.commit(`docs(99): record ${stage} review receipt`);
  return { ...built, commit };
}

const verify = (f: Fixture, stage: string, extra: string[] = []) => f.run("verify", "--stage", stage, "--dir", f.dir, "--unit", f.unit, ...extra);
const report = (result: { stdout: string }): any => JSON.parse(result.stdout);

// ---------------------------------------------------------------------------
// RS3(b) — HEAD-defaulted identity must not decide whether a receipt is current
// ---------------------------------------------------------------------------

test("RS3b: the identity fields default to the newest commit that touched a bound path, not HEAD", (t) => {
  const f = makeRepo(t);
  f.write("src/code.ts", "export const a = 2;\n");
  const unbound = f.commit("chore: unrelated implementation commit");
  assert.notEqual(unbound, git(f.root, "rev-parse", "HEAD~1"), "the unbound commit is now HEAD");
  const { snapshot } = f.build("--stage", "spec", "--dir", f.dir, "--unit", f.unit);
  // ROADMAP.md is deliberately NOT a bound path (shared lifecycle ledger): the
  // identity covers the unit's artifacts plus the governing authorities only.
  const bound = git(f.root, "log", "-1", "--format=%H", "--", `${f.dir}/SPEC.md`, "AGENTS.md");
  assert.equal(snapshot.sourceRevision, bound,
    "sourceRevision is the revision the bound bytes were actually read at");
  assert.equal(snapshot.artifactRevisionId, bound,
    "artifactRevisionId defaults to the same content-derived revision when the author pins none");
  assert.notEqual(snapshot.sourceRevision, unbound,
    "an unbound commit must NOT rotate the identity a receipt is bound to");
});

test("RS3b: an unbound commit leaves the snapshot digest byte-identical", (t) => {
  const f = makeRepo(t);
  const before = f.build("--stage", "spec", "--dir", f.dir, "--unit", f.unit);
  f.write("src/code.ts", "export const a = 3;\n");
  f.write("README.md", "implementation notes\n");
  f.commit("chore: unrelated work with no bound bytes");
  const after = f.build("--stage", "spec", "--dir", f.dir, "--unit", f.unit);
  assert.equal(after.digest, before.digest,
    "a commit that touches nothing bound stale-ifies every receipt (RS3b)");
  assert.equal(after.snapshot.sourceRevision, before.snapshot.sourceRevision);
});

test("RS3b: recording a receipt does not invalidate it", (t) => {
  const f = makeRepo(t);
  const recorded = recordReceipt(f, { stage: "spec" });
  // The only write between the review and the check is `progress.md`, which is
  // deliberately NOT bound: `execute-phase` must still find the receipt current.
  const result = verify(f, "spec");
  const r = report(result);
  assert.equal(r.digestMatches, true, `recording the receipt rotated its own digest: ${r.observedDigest} != ${recorded.digest}`);
  assert.equal(result.status, 0, `a freshly recorded receipt must admit the consumer, got exit ${result.status}: ${result.stdout}`);
  assert.equal(r.current, true);
});

test("RS3b: a bound edit invalidates the receipt exactly once", (t) => {
  const f = makeRepo(t);
  recordReceipt(f, { stage: "spec" });
  f.write(`${f.dir}/SPEC.md`, specText("Ship the other thing."));
  f.commit("docs(99): repair the Goal");
  const first = report(verify(f, "spec"));
  assert.equal(first.digestMatches, false, "a bound Product edit must stale the receipt");
  const second = report(verify(f, "spec"));
  assert.equal(second.observedDigest, first.observedDigest,
    "re-running the sensor on an unchanged tree must not move the digest again");
});

test("RS3b: explicit --source-revision/--artifact-revision still override the default", (t) => {
  const f = makeRepo(t);
  const pinnedRevision = git(f.root, "rev-parse", "HEAD");
  const built = f.build("--stage", "spec", "--dir", f.dir, "--unit", f.unit,
    "--source-revision", pinnedRevision, "--artifact-revision", "99-spec-repair-toy");
  assert.equal(built.snapshot.sourceRevision, pinnedRevision);
  assert.equal(built.snapshot.artifactRevisionId, "99-spec-repair-toy",
    "an authoring-event id stays a free-form id when the author supplies one");
  // The receipt recorded under that id re-verifies when the same id is passed.
  f.write(`${f.dir}/progress.md`, receiptBlock({
    stage: "spec", unit: f.unit, unitKind: "feature", digest: built.digest,
    sourceRevision: pinnedRevision, artifactRevision: "99-spec-repair-toy", parent: "null",
    verdict: "spec-review-pass",
  }));
  f.commit("docs(99): record pinned receipt");
  const pinned = report(verify(f, "spec", ["--source-revision", pinnedRevision, "--artifact-revision", "99-spec-repair-toy"]));
  assert.equal(pinned.digestMatches, true, "an explicit pin must be reproducible by the consumer");
  const unpinned = report(verify(f, "spec"));
  assert.equal(unpinned.digestMatches, false,
    "and a sensor that silently derived a different identity says so instead of pretending");
});

// ---------------------------------------------------------------------------
// RS13 — verify must name the dimension that drifted
// ---------------------------------------------------------------------------

test("RS13: a committed bound edit reports a specific dimension with the changed path", (t) => {
  const f = makeRepo(t);
  recordReceipt(f, { stage: "spec" });
  f.write(`${f.dir}/SPEC.md`, specText("Ship the other thing."));
  f.commit("docs(99): repair the Goal");
  const result = verify(f, "spec");
  const r = report(result);
  assert.equal(result.status, 4, "a stale receipt exits 4");
  assert.equal(r.structural.fresh, false);
  assert.notEqual(r.structural.reasonCode, "missing-receipt-snapshot",
    "the receipt DOES bind a snapshot — the sensor must say what moved, not that nothing is bound");
  assert.ok(PRE_EXECUTION_FRESHNESS_CODES.includes(r.structural.reasonCode),
    `reason code ${r.structural.reasonCode} is outside the published vocabulary`);
  assert.ok(Array.isArray(r.structural.changedPaths), "the report must name the bound paths");
  assert.ok(r.structural.changedPaths.includes(`${f.dir}/SPEC.md`),
    `SPEC.md moved and is not named: ${JSON.stringify(r.structural)}`);
  assert.match(typeof r.structural.detail === "string" ? r.structural.detail : "", /./,
    "one line of prose has to say which dimension differs");
});

test("RS13: an uncommitted bound edit is attributed to artifact content", (t) => {
  const f = makeRepo(t);
  recordReceipt(f, { stage: "spec" });
  f.write(`${f.dir}/SPEC.md`, specText("Ship the other thing."));
  const r = report(verify(f, "spec"));
  assert.equal(r.structural.reasonCode, "stale-artifact-content", JSON.stringify(r.structural));
  assert.deepEqual(r.structural.changedPaths, [`${f.dir}/SPEC.md`]);
});

test("RS13: a moved authority outranks artifact content (contract precedence)", (t) => {
  const f = makeRepo(t);
  recordReceipt(f, { stage: "spec" });
  f.write(`${f.dir}/SPEC.md`, specText("Ship the other thing."));
  f.write("AGENTS.md", "# Project guide\n\nRules that the reviewer never read.\n");
  const r = report(verify(f, "spec"));
  assert.equal(r.structural.reasonCode, "stale-context",
    "the schema comparator answers stale-context before content; the CLI must not drift from it");
  assert.ok(r.structural.changedPaths.includes("AGENTS.md"));
});

test("RS13: a moved policy is its own dimension", (t) => {
  const f = makeRepo(t);
  recordReceipt(f, { stage: "spec" });
  const r = report(verify(f, "spec", ["--policy", "v2"]));
  assert.equal(r.structural.reasonCode, "stale-policy", JSON.stringify(r.structural));
});

test("RS13: a rotated authoring revision with identical bytes is its own dimension", (t) => {
  const f = makeRepo(t);
  recordReceipt(f, { stage: "spec" });
  const r = report(verify(f, "spec", ["--artifact-revision", "99-rotated-after-a-revert"]));
  assert.equal(r.structural.reasonCode, "stale-artifact-revision", JSON.stringify(r.structural));
  assert.deepEqual(r.structural.changedPaths, [], "no bound byte moved, so none may be named");
});

test("RS13: a plan receipt whose Product lineage moved is attributed to the parent", (t) => {
  const f = makeRepo(t);
  const spec = recordReceipt(f, { stage: "spec" });
  const plan = recordReceipt(f, { stage: "plan", parent: spec.digest });
  assert.equal(plan.result.status, 0);
  assert.equal(verify(f, "plan", ["--parent", spec.digest]).status, 0,
    JSON.stringify(report(verify(f, "plan", ["--parent", spec.digest]))));
  // An UNCOMMITTED Product edit moves the parent digest without moving any revision,
  // which is what makes this dimension separable from content and source.
  f.write(`${f.dir}/SPEC.md`, specText("Ship the other thing."));
  const movedParent = f.build("--stage", "spec", "--dir", f.dir, "--unit", f.unit).digest;
  assert.notEqual(movedParent, spec.digest);
  const lineage = report(verify(f, "plan", ["--parent", movedParent]));
  assert.equal(lineage.structural.reasonCode, "stale-parent", JSON.stringify(lineage.structural));
  assert.equal(lineage.structural.changedPaths.length, 0,
    "the parent moved, not a plan-bound byte: naming a path here would be a lie");
  const bytes = report(verify(f, "plan", ["--parent", spec.digest]));
  assert.equal(bytes.structural.reasonCode, "stale-artifact-content",
    "with the lineage held constant, the same edit is content drift");
});

test("RS13: missing-receipt-snapshot keeps its true meaning", (t) => {
  const f = makeRepo(t);
  const none = verify(f, "spec");
  assert.equal(none.status, 3, "no receipt block for the stage");
  assert.equal(report(none).code, "missing-receipt-snapshot");
  // A block whose Snapshot line is prose binds no digest: still precedence 1.
  f.write(`${f.dir}/progress.md`, receiptBlock({
    stage: "spec", unit: f.unit, unitKind: "feature", digest: "not-a-digest-yet",
    sourceRevision: git(f.root, "rev-parse", "HEAD"), artifactRevision: "rev-1", parent: "null",
    verdict: "spec-review-pass",
  }));
  f.commit("docs(99): record a block that binds nothing");
  const prose = verify(f, "spec");
  assert.equal(report(prose).structural.reasonCode, "missing-receipt-snapshot",
    "a receipt with no parsable digest is exactly what this code means");
  assert.equal(prose.status, 4, "a receipt exists but is not current");
});

test("RS13: the report keeps every key the consumers already read", (t) => {
  const f = makeRepo(t);
  recordReceipt(f, { stage: "spec" });
  const r = report(verify(f, "spec"));
  for (const key of ["current", "stage", "unit", "receipt", "observedDigest", "digestMatches", "verdictIsPass", "structural"]) {
    assert.ok(key in r, `report loses the ${key} key`);
  }
  assert.equal(typeof r.structural.fresh, "boolean");
});

// ---------------------------------------------------------------------------
// Feature 31 — the recorded wording-only route
// ---------------------------------------------------------------------------

interface DeterminationBlockInput {
  stage: string;
  id: string;
  revision: string;
  fingerprint: string;
  unchanged?: string;
}

/** The determination block the repair turn records in the unbound `progress.md`. */
function determinationBlock({ stage, id, revision, fingerprint, unchanged = "yes" }: DeterminationBlockInput): string {
  return `## Wording-only determination v1 — ${stage}
- Determination: ${id}
- Artifact revision: ${revision}
- Acceptance fingerprint: ${fingerprint}
- Intent and authority unchanged: ${unchanged}
`;
}

/** Append a wording-only determination to the unit's unbound progress ledger. */
const recordDetermination = (f: Fixture, { stage, id, revision, fingerprint, unchanged }: DeterminationBlockInput): string => {
  const progressPath = `${f.dir}/progress.md`;
  const previous = fs.existsSync(path.join(f.root, progressPath))
    ? fs.readFileSync(path.join(f.root, progressPath), "utf8") : "";
  f.write(progressPath, `${previous}${determinationBlock({ stage, id, revision, fingerprint, unchanged })}\n`);
  return f.commit("docs(99): record the wording-only determination");
};

test("wording-only: a recorded determination keeps verify current without a re-review", (t) => {
  const f = makeRepo(t);
  recordReceipt(f, { stage: "spec" });
  // A cosmetic bound edit rotates the revision: the newest commit touching a bound path.
  f.write(`${f.dir}/SPEC.md`, specText("Ship the thing, worded differently."));
  const rotated = f.commit("docs(99): wording-only repair");
  const built = f.build("--stage", "spec", "--dir", f.dir, "--unit", f.unit);
  assert.equal(built.snapshot.artifactRevisionId, rotated, "the repair rotated the artifact revision");
  const fingerprint = git(f.root, "hash-object", `${f.dir}/ACCEPTANCE.md`);
  recordDetermination(f, { stage: "spec", id: "wording-1", revision: rotated, fingerprint });
  const result = verify(f, "spec");
  const r = report(result);
  assert.equal(result.status, 0, `a recorded wording-only move must stay current: ${result.stdout}`);
  assert.equal(r.current, true);
  assert.equal(r.structural.fresh, true);
  assert.match(r.structural.detail, /wording-1/, "the determination id is named in detail");
});

test("wording-only: a movement with no determination falls through unchanged (never fresh)", (t) => {
  const f = makeRepo(t);
  recordReceipt(f, { stage: "spec" });
  f.write(`${f.dir}/SPEC.md`, specText("Ship the other thing."));
  f.commit("docs(99): material edit with no determination");
  const result = verify(f, "spec");
  const r = report(result);
  assert.equal(result.status, 4, "a stale receipt exits 4");
  assert.equal(r.current, false);
  assert.equal(r.structural.fresh, false);
  assert.equal(r.structural.reasonCode, "stale-source-revision",
    "the branch is skipped and the existing precedence answers");
  assert.ok(PRE_EXECUTION_FRESHNESS_CODES.includes(r.structural.reasonCode));
});

test("wording-only: a determination from another revision is no match", (t) => {
  const f = makeRepo(t);
  recordReceipt(f, { stage: "spec" });
  f.write(`${f.dir}/SPEC.md`, specText("Ship the other thing."));
  const rotated = f.commit("docs(99): material edit");
  const fingerprint = git(f.root, "hash-object", `${f.dir}/ACCEPTANCE.md`);
  // An exemption that names some other revision must not launder this movement.
  recordDetermination(f, { stage: "spec", id: "wording-stale", revision: "a".repeat(40), fingerprint });
  const r = report(verify(f, "spec"));
  assert.notEqual(rotated, "a".repeat(40));
  assert.equal(r.current, false);
  assert.equal(r.structural.fresh, false);
});

test("wording-only: the route is unavailable without a frozen acceptance manifest", (t) => {
  const f = makeRepo(t);
  recordReceipt(f, { stage: "spec" });
  f.write(`${f.dir}/SPEC.md`, specText("Ship the thing, worded differently."));
  const rotated = f.commit("docs(99): wording-only repair");
  const fingerprint = git(f.root, "hash-object", `${f.dir}/ACCEPTANCE.md`);
  recordDetermination(f, { stage: "spec", id: "wording-2", revision: rotated, fingerprint });
  fs.rmSync(path.join(f.root, `${f.dir}/ACCEPTANCE.md`));
  const r = report(verify(f, "spec"));
  assert.equal(r.current, false, "no manifest means the wording-only route fails closed");
  assert.equal(r.structural.fresh, false);
});

test("wording-only: the frozen SPEC E5 ` · `-separated block shape is read", (t) => {
  const f = makeRepo(t);
  recordReceipt(f, { stage: "spec" });
  f.write(`${f.dir}/SPEC.md`, specText("Ship the thing, worded differently."));
  const rotated = f.commit("docs(99): wording-only repair");
  const fingerprint = git(f.root, "hash-object", `${f.dir}/ACCEPTANCE.md`);
  const progressPath = `${f.dir}/progress.md`;
  const previous = fs.existsSync(path.join(f.root, progressPath))
    ? fs.readFileSync(path.join(f.root, progressPath), "utf8") : "";
  const e5 = [
    "## Wording-only determination v1 — spec",
    "",
    `- Determination: wording-e5 · Unit: ${f.unit} · Artifact revision: ${rotated}`,
    `- Acceptance fingerprint: ${fingerprint} · Recorded: 2026-09-18`,
    "- Intent and authority unchanged: yes",
    "",
  ].join("\n");
  f.write(progressPath, `${previous}${e5}\n`);
  f.commit("docs(99): record the wording-only determination (SPEC E5 shape)");
  const result = verify(f, "spec");
  const r = report(result);
  assert.equal(result.status, 0, `an E5-shaped determination must stay current: ${result.stdout}`);
  assert.equal(r.structural.fresh, true);
  assert.match(r.structural.detail, /wording-e5/);
});

test("wording-only: a determination missing its revision falls through, never borrowing a later block", (t) => {
  const f = makeRepo(t);
  recordReceipt(f, { stage: "spec" });
  f.write(`${f.dir}/SPEC.md`, specText("Ship the thing, worded differently."));
  const rotated = f.commit("docs(99): wording-only repair");
  const fingerprint = git(f.root, "hash-object", `${f.dir}/ACCEPTANCE.md`);
  const progressPath = `${f.dir}/progress.md`;
  const previous = fs.existsSync(path.join(f.root, progressPath))
    ? fs.readFileSync(path.join(f.root, progressPath), "utf8") : "";
  // The determination omits its own `- Artifact revision:` while a later record
  // block in the same chunk carries one. E6 must fall through on the absent field,
  // never borrow the later block's value and answer `fresh`.
  const malformed = [
    "## Wording-only determination v1 — spec",
    "",
    `- Determination: wording-missing · Unit: ${f.unit}`,
    `- Acceptance fingerprint: ${fingerprint} · Recorded: 2026-09-18`,
    "- Intent and authority unchanged: yes",
    "",
    "## Pre-execution review receipt v1 — plan",
    `- Review: rs-plan-999 · Snapshot: ${"a".repeat(64)} · Verdict: plan-review-pass`,
    `- Unit: ${f.unit} · Stage: plan · Unit kind: feature`,
    `- Source revision: ${rotated} · Artifact revision: ${rotated}`,
    "",
  ].join("\n");
  f.write(progressPath, `${previous}${malformed}\n`);
  f.commit("docs(99): record a malformed determination followed by a plan receipt");
  const result = verify(f, "spec");
  const r = report(result);
  assert.equal(r.structural.fresh, false,
    `a determination with no revision must fall through, never borrow a later block: ${result.stdout}`);
  assert.equal(r.structural.reasonCode, "stale-source-revision");
});

// ---------------------------------------------------------------------------
// RS14 — the documented recipe must be reachable
// ---------------------------------------------------------------------------

test("RS14: a feature plan snapshot without --parent names the remedy", (t) => {
  const f = makeRepo(t);
  const r = f.run("build", "--stage", "plan", "--dir", f.dir, "--unit", f.unit);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /parent/i, `the refusal must name the missing parent, got: ${r.stderr}`);
  assert.match(r.stderr, /--parent/);
  assert.match(r.stderr, /--stage spec/, "and point at the command that produces the digest");
  const v = f.run("verify", "--stage", "plan", "--dir", f.dir, "--unit", f.unit);
  assert.equal(v.status, 1);
  assert.match(v.stderr, /--parent/, "verify shares the builder and must explain the same thing");
});

test("RS14: a fix unit binds no parent and reaches the no-receipt path", (t) => {
  const f = makeRepo(t, { dir: "docs/fix/99-toy-fix", unit: "fix-99" });
  f.write("docs/fix/99-toy-fix/SPEC.md", [
    "# Fix 99 — the sensor", "## Objective", "", "Stop stale-ifying receipts.",
    "## Why", "", "No Product half to bind.",
    "## User outcome", "", "Clean plan receipts.",
    "## Acceptance criteria", "", "- A1",
    "## Non-goals", "", "- S2.",
    "## Future cost", "", "None.",
    "## Applicable tests", "", "n/a — no tests step for this unit",
    "## Known pre-existing issues", "", "None.",
    "## Tasks", "", "- P1 do it.",
    "## Evidence", "", "- PE-1 verified.",
    "## Progress log", "", "- P1 done.",
    "## Next", "", "Merge.",
    "## References", "", "none",
  ].join("\n"));
  f.commit("docs(fix-99): the fix SPEC has no Product half");
  const built = f.build("--stage", "plan", "--dir", "docs/fix/99-toy-fix", "--unit", "fix-99", "--unit-kind", "fix");
  assert.equal(built.snapshot.unitKind, "fix");
  assert.equal(built.snapshot.parentSpecSnapshotDigest, null,
    "a fix unit has no Product snapshot to bind (D6, RS14)");
  const v = f.run("verify", "--stage", "plan", "--dir", "docs/fix/99-toy-fix", "--unit", "fix-99", "--unit-kind", "fix");
  assert.equal(v.status, 3, `a fix unit with no receipt must reach exit 3, got ${v.status}: ${v.stderr}`);
  assert.equal(report(v).code, "missing-receipt-snapshot");
});

test("RS14: a fix plan receipt recorded with a null parent verifies current", (t) => {
  const f = makeRepo(t, { dir: "docs/fix/99-toy-fix", unit: "fix-99" });
  const recorded = recordReceipt(f, { stage: "plan", unitKind: "fix" });
  assert.equal(recorded.snapshot.parentSpecSnapshotDigest, null);
  const v = f.run("verify", "--stage", "plan", "--dir", f.dir, "--unit", f.unit, "--unit-kind", "fix");
  assert.equal(v.status, 0, `fix receipt must survive its own recording commit: ${v.stdout}`);
});

// ---------------------------------------------------------------------------
// Roadmap scoping — the shared ROADMAP.md is lifecycle state, not bound authority
// ---------------------------------------------------------------------------

test("roadmap: an unrelated unit's row does not stale a recorded receipt", (t) => {
  const f = makeRepo(t);
  recordReceipt(f, { stage: "spec" });
  f.write(ROADMAP_DOCUMENT, "# Roadmap\n\n| 99 | 99-toy | planned |\n| 100 | 100-other | planned |\n");
  const uncommitted = report(verify(f, "spec"));
  assert.equal(uncommitted.digestMatches, true, "an uncommitted roadmap edit binds none of this unit's bytes");
  assert.equal(uncommitted.current, true);
  f.commit("docs(roadmap): schedule another feature");
  const committed = report(verify(f, "spec"));
  assert.equal(committed.digestMatches, true, JSON.stringify(committed.structural));
  assert.equal(committed.current, true,
    "another unit's roadmap row never invalidates this unit's receipt");
});

test("roadmap: the unit's own sanctioned status transition does not stale its receipts", (t) => {
  const f = makeRepo(t);
  const spec = recordReceipt(f, { stage: "spec" });
  recordReceipt(f, { stage: "plan", parent: spec.digest });
  // execute-phase P1's mandated write: row → in-progress.
  f.write(ROADMAP_DOCUMENT, "# Roadmap\n\n| 99 | 99-toy | in-progress |\n");
  f.commit("docs(roadmap): 99-toy in-progress (P1)");
  const v = verify(f, "plan", ["--parent", spec.digest]);
  const r = report(v);
  assert.equal(v.status, 0, `the status machine's own write must not force a re-review: ${JSON.stringify(r.structural)}`);
  assert.equal(r.current, true);
});

// ---------------------------------------------------------------------------
// The package contract the sensor prints must stay the sensor's only vocabulary
// ---------------------------------------------------------------------------

test("the sensor prints only published codes and refuses to invent a snapshot", async () => {
  // A guard on the framing of RS13: the CLI may not synthesize a fake "reviewed"
  // snapshot object to feed the comparator, because that is what produced the
  // always-firing precedence-1 answer.
  const source = fs.readFileSync(SENSOR_MODULE, "utf8");
  assert.doesNotMatch(source, /comparePreExecutionReceiptToSnapshot\([\s\S]{0,400}?snapshot,\s*snapshot,\s*opts\.policy/,
    "the CLI may only compare a receipt to the snapshot it genuinely reviewed (the digest-matched case)");
  assert.ok(/PRE_EXECUTION_FRESHNESS_CODES/.test(source), "the CLI must keep importing the published vocabulary");
  const reviewedOnly = await buildPreExecutionArtifactSnapshot({
    stage: "spec", unitKind: "feature", unitId: "toy", sourceRevision: "0".repeat(40),
    artifactRevisionId: "rev-1", files: [{ kind: "spec", path: "docs/toy/SPEC.md", content: specText() }],
  });
  assert.equal(reviewedOnly.ok, true);
  const digest = await digestPreExecutionArtifactSnapshot(reviewedOnly.snapshot!);
  assert.match(digest, /^[a-f0-9]{64}$/);
});
