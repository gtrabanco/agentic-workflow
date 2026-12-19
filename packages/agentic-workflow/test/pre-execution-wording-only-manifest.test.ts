#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/index-document.ts obligations=contract,failure-path

/**
 * Feature 31 F8 / D-31-11 — the wording-only exemption never certifies a
 * movement of the unit's own frozen acceptance manifest.
 *
 * The recorded acceptance fingerprint is `git hash-object <unit>/ACCEPTANCE.md`
 * taken at verification time, so a determination written AFTER a manifest rewrite
 * self-certifies the very movement it is attesting to (RFC 9334: the target
 * environment cannot forge evidence about itself). SPEC E6's fifth condition —
 * "the moved bound artifact is not the unit's own acceptance manifest" — is what
 * closes it, and this file is its regression check.
 *
 * `ACCEPTANCE.md` is a bound artifact of the PLAN stage only (`STAGE_ARTIFACTS`),
 * so the attack and its controls are plan-stage.
 *
 * Why its own file rather than a block in `tests/pre-execution-sensor.test.mjs`:
 * that suite is a protected path under the repository's path-protection policy
 * (an existing `*.test.*` file may only change behind a recorded justification),
 * and a new-file create is authoring by that same policy (E-60-5). The harness
 * below mirrors `tests/pre-execution-sensor.test.mjs` on purpose — the sensor
 * suite runs its fixture through a COPY of the CLI in a throwaway repository, and
 * nothing here may commit into the repository it is checking. It also supersedes
 * the reviewer's recorded reproducer `/tmp/verify-launder.test.mjs`, whose fixture
 * SPEC shape is refused by the current selector
 * (`invalid-selector@/files/0/content`); the attack it proved is the attack
 * proved here.
 */

import assert from "node:assert/strict";
import { test as nodeTest } from "node:test";
import type { TestContext } from "node:test";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ROADMAP_DOCUMENT } from "../src/index-document.ts";

const test = nodeTest;
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const BIN = path.join(repoRoot, "packages", "agentic-workflow", "bin", "agentic-workflow.ts");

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
const REWRITTEN_ACCEPTANCE =
  "# Acceptance\n\n- A1 the thing ships.\n- A2 a brand new obligation was added by the author.\n";
const ROADMAP = "# Roadmap\n\n| 99 | 99-toy | planned |\n";
const GUIDE = "# Project guide\n\nRules.\n";
const UNIT_DIR = "docs/features/99-toy";

interface Fixture {
  root: string;
  write: (rel: string, text: string) => void;
  commit: (message: string) => string;
  run: (...args: string[]) => { status: number | null; stdout: string; stderr: string };
  build: (...args: string[]) => { digest: string; snapshot: any; result: { status: number | null; stdout: string; stderr: string } };
  dir: string;
  unit: string;
}

function makeRepo(t: TestContext): Fixture {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "wording-manifest-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const write = (rel: string, text: string) => {
    const abs = path.join(root, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, text);
  };
  // The sandbox is a consumer project: the sensor runs from the installed crate
  // and senses this repository through its working directory, so the fixture
  // copies no runner source in.
  write(`${UNIT_DIR}/SPEC.md`, specText());
  write(`${UNIT_DIR}/ACCEPTANCE.md`, ACCEPTANCE);
  write(`${UNIT_DIR}/PLAN.md`, "# Plan\n\nP1 ships it.\n");
  write(`${UNIT_DIR}/planning-evidence.md`, "# Evidence\n\n- PE-1 measured.\n");
  write(`${UNIT_DIR}/planning-obligations.md`, "# Obligations\n\n- OB-1.\n");
  write(ROADMAP_DOCUMENT, ROADMAP);
  write("AGENTS.md", GUIDE);
  write("src/code.ts", "export const a = 1;\n");
  git(root, "init", "-q", "-b", "main");
  // Every commit is dated BEFORE the receipts' recorded finish (2026-08-31) so the
  // impossible-timeline guard never mis-flags the fixture as back-dated.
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
  const build = (...args: string[]) => {
    const r = run("build", ...args);
    assert.equal(r.status, 0, `build failed: ${r.stderr}`);
    const [observedDigest, ...rest] = r.stdout.split("\n");
    return { digest: observedDigest.trim(), snapshot: JSON.parse(rest.join("\n")), result: r };
  };
  return { root, write, commit, run, build, dir: UNIT_DIR, unit: "99-toy" };
}

interface ReceiptBlockInput {
  stage: string;
  unit: string;
  unitKind: string;
  digest: string;
  sourceRevision: string;
  artifactRevision: string;
  parent: string;
  verdict: string;
}

function receiptBlock({ stage, unit, unitKind, digest, sourceRevision, artifactRevision, parent, verdict }: ReceiptBlockInput): string {
  const parentLine = stage === "spec"
    ? `- Unit: ${unit} · Stage: ${stage} · Parent: null`
    : `- Unit: ${unit} · Stage: ${stage} · Unit kind: ${unitKind}\n- Parent SPEC snapshot: ${parent} · Parent Product receipt: rs-toy-001`;
  return `## Pre-execution review receipt v1 — ${stage}
- Review: rs-toy-001 · Snapshot: ${digest} · Verdict: ${verdict}
${parentLine}
- Source revision: ${sourceRevision} · Artifact revision: ${artifactRevision}
- Reviewer: reviewer-session · Session: s-1 · Role: reviewer · Author: author-team
- Author exclusion: not-enforceable · Context clean: true
- Model diversity: not-applicable · Policy: v1
- Started/finished: 2026-08-31T00:00:00Z/2026-08-31T00:05:00Z · Findings: 0 (material open: 0)
`;
}

/** Record the current bytes as a PASS receipt for `stage` and commit that write. */
function recordReceipt(f: Fixture, { stage, unitKind = "feature", parent }: { stage: string; unitKind?: string; parent?: string } = { stage: "spec" }): { digest: string; snapshot: any; result: any; commit: string } {
  const args = ["--stage", stage, "--dir", f.dir, "--unit", f.unit, "--unit-kind", unitKind];
  if (parent) args.push("--parent", parent);
  const built = f.build(...args);
  const progressPath = `${f.dir}/progress.md`;
  const previous = fs.existsSync(path.join(f.root, progressPath))
    ? fs.readFileSync(path.join(f.root, progressPath), "utf8") : "";
  f.write(progressPath, `${previous}${receiptBlock({
    stage, unit: f.unit, unitKind, digest: built.digest,
    sourceRevision: built.snapshot.sourceRevision, artifactRevision: built.snapshot.artifactRevisionId,
    parent: built.snapshot.parentSpecSnapshotDigest ?? "null",
    verdict: stage === "spec" ? "spec-review-pass" : "plan-review-pass",
  })}\n`);
  const commit = f.commit(`docs(99): record ${stage} review receipt`);
  return { ...built, commit };
}

interface DeterminationInput {
  stage: string;
  id: string;
  revision: string;
  fingerprint: string;
}

function determinationBlock({ stage, id, revision, fingerprint }: DeterminationInput): string {
  return `## Wording-only determination v1 — ${stage}
- Determination: ${id}
- Artifact revision: ${revision}
- Acceptance fingerprint: ${fingerprint}
- Intent and authority unchanged: yes
`;
}

const recordDetermination = (f: Fixture, { stage, id, revision, fingerprint }: DeterminationInput): string => {
  const progressPath = `${f.dir}/progress.md`;
  const previous = fs.existsSync(path.join(f.root, progressPath))
    ? fs.readFileSync(path.join(f.root, progressPath), "utf8") : "";
  f.write(progressPath, `${previous}${determinationBlock({ stage, id, revision, fingerprint })}\n`);
  return f.commit("docs(99): record the wording-only determination");
};

const verify = (f: Fixture, stage: string, extra: string[] = []) =>
  f.run("verify", "--stage", stage, "--dir", f.dir, "--unit", f.unit, ...extra);

const report = (result: { status: number | null; stdout: string; stderr: string }): any => {
  assert.equal(result.status === 0 || result.status === 4, true,
    `verify must answer a freshness exit code: ${result.stderr}`);
  return JSON.parse(result.stdout);
};

/** The plan-stage receipt every case below verifies against. */
function seedPlanReceipt(t: TestContext): { f: Fixture; parent: string } {
  const f = makeRepo(t);
  const spec = recordReceipt(f, { stage: "spec" });
  recordReceipt(f, { stage: "plan", parent: spec.digest });
  return { f, parent: spec.digest };
}

// ATTACK — a "repair" rewrites the frozen manifest beside a bound artifact, then
// records the POST-edit revision with the POST-edit hash. Before D-31-11 this
// answered `fresh: true` / exit 0: the branch self-compared two values that both
// describe the post-edit world.
test("ATTACK: a determination recorded after rewriting ACCEPTANCE.md must never certify it", (t) => {
  const { f, parent } = seedPlanReceipt(t);
  f.write(`${f.dir}/ACCEPTANCE.md`, REWRITTEN_ACCEPTANCE);
  f.write(`${f.dir}/SPEC.md`, specText("Ship the thing, worded differently."));
  const rotated = f.commit("fix(99): rewrite the frozen acceptance manifest");
  const postEditFingerprint = git(f.root, "hash-object", `${f.dir}/ACCEPTANCE.md`);
  recordDetermination(f, { stage: "plan", id: "wording-launder", revision: rotated, fingerprint: postEditFingerprint });

  const result = verify(f, "plan", ["--parent", parent]);
  const r = report(result);
  assert.equal(r.structural.fresh, false,
    `the manifest's own movement must never be self-certified: ${JSON.stringify(r.structural)}`);
  assert.equal(result.status, 4, `a manifest movement exits 4: ${result.stdout}`);
  assert.equal(r.current, false);
  assert.equal(r.structural.reasonCode, "stale-source-revision",
    "the branch is skipped and the existing precedence answers — the code E6 and frozen AC4 record");
  assert.equal(r.digestMatches, false,
    "the manifest is a bound plan artifact, so its movement rotates the digest as well");
});

// NEGATIVE — the same movement with no determination at all: the fall-through
// answer the ATTACK must converge on, so the two share one reason code.
test("NEGATIVE: ACCEPTANCE.md rewritten with no determination falls through unchanged", (t) => {
  const { f, parent } = seedPlanReceipt(t);
  f.write(`${f.dir}/ACCEPTANCE.md`, REWRITTEN_ACCEPTANCE);
  f.commit("fix(99): rewrite the frozen acceptance manifest");

  const result = verify(f, "plan", ["--parent", parent]);
  const r = report(result);
  assert.equal(result.status, 4, `a stale receipt exits 4: ${result.stdout}`);
  assert.equal(r.structural.fresh, false);
  assert.equal(r.structural.reasonCode, "stale-source-revision");
});

// CONTROL — only a NON-manifest bound artifact moves. The exclusion must not
// swallow the legitimate exemption, or the route dies for every wording repair.
test("CONTROL: an untouched manifest keeps the wording-only route open", (t) => {
  const { f, parent } = seedPlanReceipt(t);
  f.write(`${f.dir}/PLAN.md`, "# Plan\n\nP1 ships it, worded differently.\n");
  const rotated = f.commit("docs(99): wording-only plan repair");
  const fingerprint = git(f.root, "hash-object", `${f.dir}/ACCEPTANCE.md`);
  recordDetermination(f, { stage: "plan", id: "wording-control", revision: rotated, fingerprint });

  const result = verify(f, "plan", ["--parent", parent]);
  const r = report(result);
  assert.equal(result.status, 0, `a recorded wording-only move must stay current: ${result.stdout}`);
  assert.equal(r.current, true, JSON.stringify(r.structural));
  assert.equal(r.structural.fresh, true);
  assert.match(r.structural.detail, /wording-control/);
  assert.deepEqual(r.structural.changedPaths, []);
});
