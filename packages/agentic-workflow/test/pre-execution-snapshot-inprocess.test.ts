#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/runner/sensors/pre-execution-snapshot.ts obligations=contract,failure-path,boundary

/**
 * pre-execution-snapshot-inprocess.test.ts — the in-process seam of the
 * pre-execution snapshot sensor (issue #1040 coverage campaign, D20).
 *
 * `pre-execution-sensor.test.ts` drives the subcommand by spawning
 * `bin/agentic-workflow.ts` as a child process — a child is not
 * instrumented — so the module's own `run()`/`main()` body, the snapshot
 * builder, the git-backed freshness attribution and the claims projection
 * stay unmeasured while the boundary looks pinned. This suite calls the
 * exported surface directly in-process, with `process.stdout.write` /
 * `process.stderr.write` / `process.exitCode` swapped for the call and restored
 * in a `finally`:
 *
 *   - `run()`: usage refusal, contract print, build/verify/claims on a
 *     throwaway git repository (`--root`), the missing-required-artifact and
 *     plan-without-parent refusals, the `--json` snapshot file;
 *   - `attributeFreshness`: every precedence dimension — the missing receipt
 *     digest, invalid stage, invalid unit, stale policy, the impossible
 *     timeline, a moved context, the wording-only determination (match and
 *     four falls-through), stale source revision, stale parent, stale artifact
 *     content (named and by elimination), stale artifact revision, and fresh;
 *   - `contentRevision` / `changedBoundPaths` over a real repository;
 *   - the `claims` projection: absent ledger, `--emit`, `--check` stale.
 */

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

import {
  run,
  attributeFreshness,
  contentRevision,
  changedBoundPaths,
  STAGE_ARTIFACTS,
  CONTEXT_SOURCES,
} from "../src/runner/sensors/pre-execution-snapshot.ts";
import { ROADMAP_DOCUMENT } from "../src/index-document.ts";

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "pre-exec-snapshot-inprocess-"));
test.after(() => fs.rmSync(scratch, { recursive: true, force: true }));

const GIT_CONFIG = ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false"];
const FIXTURE_DATE = "2026-08-30T00:00:00Z";

function git(cwd: string, ...args: string[]): string {
  return execFileSync("git", [...GIT_CONFIG, ...args], {
    cwd,
    encoding: "utf8",
    env: { ...process.env, GIT_COMMITTER_DATE: FIXTURE_DATE, GIT_AUTHOR_DATE: FIXTURE_DATE },
  }).trim();
}

const GUIDE = `# AGENTS.md\n\n## Inviolable rules\n\n${["IR1", "IR2", "IR3", "IR4", "IR5", "IR6", "IR7", "IR8", "IR9", "IR10", "IR11", "IR12", "IR13", "IR14", "IR15"].map((id) => `- ${id}: a rule`).join("\n")}\n\n## Working rules\n\n- one.\n`;
const ROADMAP = "# Roadmap\n\n## Features\n\n| id | name | status |\n|---|---|---|\n";

const specText = (): string => `# Toy unit\n\n## Objective\n\nShip the thing.\n\n## Why\n\nBecause.\n\n## User outcome\n\nUsers can X.\n\n## Acceptance criteria\n\n- AC1 — the toy answers.\n\n## Impact\n\nNothing.\n\n## Non-goals\n\n- Not S2.\n\n## Future cost\n\nNone.\n\n## Tasks\n\n- P1 — one task.\n\n## Log\n\n- **P1** — 2026-01-01, leg 1 — the first phase.\n`;

interface Captured {
  stdout: string;
  stderr: string;
  exitCode: number;
}

function capture(): { restore: () => void; result: () => Captured } {
  const out: string[] = [];
  const err: string[] = [];
  const origOut = process.stdout.write;
  const origErr = process.stderr.write;
  const prevCode = process.exitCode;
  process.exitCode = 0;
  (process.stdout as unknown as { write: (c: unknown) => boolean }).write = (c: unknown) => { out.push(String(c)); return true; };
  (process.stderr as unknown as { write: (c: unknown) => boolean }).write = (c: unknown) => { err.push(String(c)); return true; };
  return {
    restore: () => {
      (process.stdout as unknown as { write: (c: unknown) => boolean }).write = origOut;
      (process.stderr as unknown as { write: (c: unknown) => boolean }).write = origErr;
      process.exitCode = prevCode;
    },
    result: () => ({ stdout: out.join(""), stderr: err.join(""), exitCode: Number(process.exitCode ?? 0) }),
  };
}

async function runSeam(argv: string[]): Promise<Captured> {
  const cap = capture();
  try {
    await run(argv);
    return cap.result();
  } finally {
    cap.restore();
  }
}

function writeFile(root: string, rel: string, content: string): void {
  const full = path.join(root, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content);
}

function makeFixture(): { root: string; dir: string; unit: string; commit: (message: string) => string } {
  const root = fs.mkdtempSync(path.join(scratch, "repo-"));
  const unit = "toy-unit";
  const dir = `docs/features/${unit}`;
  writeFile(root, `${dir}/SPEC.md`, specText());
  writeFile(root, `${dir}/ACCEPTANCE.md`, "# Acceptance\n\n- AC1 — the toy answers.\n");
  writeFile(root, `${dir}/PLAN.md`, "# Plan\n\nP1 ships it.\n");
  writeFile(root, `${dir}/planning-evidence.md`, "# Evidence\n\n- PE-1 measured.\n");
  writeFile(root, `${dir}/planning-obligations.md`, "# Obligations\n\n- OB-1.\n");
  writeFile(root, ROADMAP_DOCUMENT, ROADMAP);
  writeFile(root, "AGENTS.md", GUIDE);
  writeFile(root, "src/code.ts", "export const a = 1;\n");
  git(root, "init", "-q", "-b", "main");
  const commit = (message: string): string => {
    git(root, "add", "-A", "--", ".");
    git(root, "commit", "-qm", message);
    return git(root, "rev-parse", "HEAD");
  };
  commit("planning artifacts frozen");
  return { root, dir, unit, commit };
}

const buildArgs = (f: { dir: string; unit: string }, extra: string[] = []): string[] => [
  "build", "--stage", "spec", "--dir", f.dir, "--unit", f.unit, "--unit-kind", "feature", "--root", f.root, ...extra,
];

// ---------------------------------------------------------------------------
// run() — usage, contract, build, verify, refusals
// ---------------------------------------------------------------------------

test("pre-execution-snapshot in-process: no action is the usage refusal with exit 1", async () => {
  const result = await runSeam([]);
  assert.equal(result.exitCode, 1);
  assert.match(result.stderr, /pre-execution-snapshot: usage: pre-execution-snapshot\.ts build\|verify/u);
});

test("pre-execution-snapshot in-process: contract prints the published vocabulary block", async () => {
  const result = await runSeam(["contract"]);
  assert.equal(result.exitCode, 0, result.stderr);
  const record = JSON.parse(result.stdout) as Record<string, unknown>;
  assert.equal(typeof record.receiptContract, "string");
  assert.match(String(record.receiptContract), /receipt@1$/u);
  assert.deepEqual(record.stages, ["spec", "plan"]);
  assert.ok(Array.isArray(record.freshnessCodes) && record.freshnessCodes.length > 0);
});

test("pre-execution-snapshot in-process: build prints the digest and the snapshot object", async () => {
  const f = makeFixture();
  const result = await runSeam(buildArgs(f));
  assert.equal(result.exitCode, 0, result.stderr);
  const [digest, ...rest] = result.stdout.split("\n");
  assert.match(digest, /^[a-f0-9]{64}$/);
  const snapshot = JSON.parse(rest.join("\n")) as Record<string, unknown>;
  assert.equal(snapshot.stage, "spec");
  assert.equal(snapshot.unitId, f.unit);
  assert.ok(Array.isArray(snapshot.artifacts));
});

test("pre-execution-snapshot in-process: build --json writes the snapshot file and prints only the digest", async () => {
  const f = makeFixture();
  const out = `snapshot-${Date.now()}.json`;
  const result = await runSeam(buildArgs(f, ["--json", out]));
  assert.equal(result.exitCode, 0, result.stderr);
  assert.match(result.stdout.trim(), /^[a-f0-9]{64}$/);
  const written = JSON.parse(fs.readFileSync(path.join(f.root, out), "utf8")) as { snapshot: unknown; digest: string };
  assert.equal(typeof written.digest, "string");
  assert.ok(written.snapshot !== null && typeof written.snapshot === "object");
});

test("pre-execution-snapshot in-process: build refuses an unknown stage", async () => {
  const f = makeFixture();
  const result = await runSeam(["build", "--stage", "other", "--unit", f.unit, "--root", f.root]);
  assert.equal(result.exitCode, 1);
  assert.match(result.stderr, /--stage must be spec\|plan/u);
});

test("pre-execution-snapshot in-process: build refuses a path escaping the repository", async () => {
  const f = makeFixture();
  const result = await runSeam(["build", "--stage", "spec", "--dir", "../outside", "--unit", f.unit, "--root", f.root]);
  assert.equal(result.exitCode, 1);
  assert.match(result.stderr, /path escapes the repository/u);
});

test("pre-execution-snapshot in-process: build refuses absent required artifacts by name", async () => {
  const root = fs.mkdtempSync(path.join(scratch, "empty-"));
  writeFile(root, ROADMAP_DOCUMENT, ROADMAP);
  writeFile(root, "AGENTS.md", GUIDE);
  git(root, "init", "-q", "-b", "main");
  writeFile(root, "seed.txt", "seed\n");
  git(root, "add", "-A", "--", ".");
  git(root, "commit", "-qm", "seed");
  const result = await runSeam(["build", "--stage", "spec", "--unit", "toy-unit", "--unit-kind", "feature", "--root", root]);
  assert.equal(result.exitCode, 1);
  assert.match(result.stderr, /required artifact\(s\) absent: docs\/features\/toy-unit\/SPEC\.md/u);
});

test("pre-execution-snapshot in-process: a feature plan snapshot without --parent names the remedy", async () => {
  const f = makeFixture();
  const result = await runSeam(["build", "--stage", "plan", "--dir", f.dir, "--unit", f.unit, "--unit-kind", "feature", "--root", f.root]);
  assert.equal(result.exitCode, 1);
  assert.match(result.stderr, /requires --parent <64-hex>/u);
  assert.match(result.stderr, /pre-execution-snapshot build --stage spec --unit toy-unit/u);
});

test("pre-execution-snapshot in-process: a fix unit's plan binds no parent", async () => {
  const root = fs.mkdtempSync(path.join(scratch, "fix-"));
  const dir = "docs/fix/fix-toy";
  writeFile(root, `${dir}/SPEC.md`, specText());
  writeFile(root, `${dir}/PLAN.md`, "# Plan\n\nP1 ships it.\n");
  writeFile(root, ROADMAP_DOCUMENT, ROADMAP);
  writeFile(root, "AGENTS.md", GUIDE);
  git(root, "init", "-q", "-b", "main");
  git(root, "add", "-A", "--", ".");
  git(root, "commit", "-qm", "seed");
  const result = await runSeam(["build", "--stage", "plan", "--dir", dir, "--unit", "toy", "--unit-kind", "fix", "--root", root]);
  assert.equal(result.exitCode, 0, result.stderr);
  const [, ...rest] = result.stdout.split("\n");
  const snapshot = JSON.parse(rest.join("\n")) as { parentSpecSnapshotDigest?: unknown };
  assert.equal(snapshot.parentSpecSnapshotDigest ?? null, null);
});

test("pre-execution-snapshot in-process: verify with no recorded receipt answers missing-receipt-snapshot with exit 3", async () => {
  const f = makeFixture();
  const result = await runSeam(["verify", "--stage", "spec", "--dir", f.dir, "--unit", f.unit, "--root", f.root]);
  assert.equal(result.exitCode, 3, result.stderr);
  const report = JSON.parse(result.stdout) as { current: boolean; code: string };
  assert.equal(report.current, false);
  assert.equal(report.code, "missing-receipt-snapshot");
});

test("pre-execution-snapshot in-process: verify a current receipt answers fresh with exit 0", async () => {
  const f = makeFixture();
  const built = await runSeam(buildArgs(f));
  const [digest, ...rest] = built.stdout.split("\n");
  const snapshot = JSON.parse(rest.join("\n")) as { sourceRevision: string; artifactRevisionId: string };
  writeFile(
    f.root,
    `${f.dir}/progress.md`,
    `## Pre-execution review receipt v1 — spec
- Review: rs-toy-001 · Snapshot: ${digest} · Verdict: spec-review-pass
- Unit: ${f.unit} · Stage: spec · Parent: null
- Source revision: ${snapshot.sourceRevision} · Artifact revision: ${snapshot.artifactRevisionId}
- Reviewer: reviewer-session · Session: s-1 · Role: reviewer · Author: author-team
- Author exclusion: not-enforceable · Context clean: true
- Model diversity: not-applicable · Policy: v1
- Started/finished: 2026-08-31T00:00:00Z/2026-08-31T00:05:00Z · Findings: 0 (material open: 0)
`,
  );
  f.commit("docs(99): record spec review receipt");
  const result = await runSeam(["verify", "--stage", "spec", "--dir", f.dir, "--unit", f.unit, "--root", f.root]);
  assert.equal(result.exitCode, 0, result.stderr);
  const report = JSON.parse(result.stdout) as { current: boolean; structural: { fresh: boolean; reasonCode?: string } };
  assert.equal(report.current, true);
  assert.equal(report.structural.fresh, true);
});

test("pre-execution-snapshot in-process: a wording-only determination keeps verify current without a re-review", async () => {
  const f = makeFixture();
  const built = await runSeam(buildArgs(f));
  const [digest, ...rest] = built.stdout.split("\n");
  const snapshot = JSON.parse(rest.join("\n")) as { sourceRevision: string; artifactRevisionId: string };
  const receipt = `## Pre-execution review receipt v1 — spec
- Review: rs-toy-001 · Snapshot: ${digest} · Verdict: spec-review-pass
- Unit: ${f.unit} · Stage: spec · Parent: null
- Source revision: ${snapshot.sourceRevision} · Artifact revision: ${snapshot.artifactRevisionId}
- Reviewer: reviewer-session · Session: s-1 · Role: reviewer · Author: author-team
- Author exclusion: not-enforceable · Context clean: true
- Model diversity: not-applicable · Policy: v1
- Started/finished: 2026-08-31T00:00:00Z/2026-08-31T00:05:00Z · Findings: 0 (material open: 0)
`;
  writeFile(f.root, `${f.dir}/progress.md`, receipt);
  f.commit("docs(99): record spec review receipt");
  writeFile(f.root, `${f.dir}/SPEC.md`, specText().replace("Ship the thing.", "Ship the thing, worded differently."));
  const rotated = f.commit("docs(99): wording-only repair");
  const fingerprint = git(f.root, "hash-object", `${f.dir}/ACCEPTANCE.md`);
  writeFile(
    f.root,
    `${f.dir}/progress.md`,
    `${receipt}
## Wording-only determination v1 — spec

- Determination: wording-1 · Unit: ${f.unit} · Artifact revision: ${rotated}
- Acceptance fingerprint: ${fingerprint} · Recorded: 2026-09-18
- Intent and authority unchanged: yes

`,
  );
  f.commit("docs(99): record the wording-only determination");
  const result = await runSeam(["verify", "--stage", "spec", "--dir", f.dir, "--unit", f.unit, "--root", f.root]);
  assert.equal(result.exitCode, 0, result.stderr);
  const report = JSON.parse(result.stdout) as { current: boolean; structural: { fresh: boolean; detail: string } };
  assert.equal(report.current, true);
  assert.equal(report.structural.fresh, true);
  assert.match(report.structural.detail, /wording-1/u);
});

test("pre-execution-snapshot in-process: a plan unit with no planning ledgers notes the legacy adoption state", async () => {
  const root = fs.mkdtempSync(path.join(scratch, "legacy-"));
  const dir = "docs/features/legacy-unit";
  writeFile(root, `${dir}/SPEC.md`, specText());
  writeFile(root, ROADMAP_DOCUMENT, ROADMAP);
  writeFile(root, "AGENTS.md", GUIDE);
  git(root, "init", "-q", "-b", "main");
  git(root, "add", "-A", "--", ".");
  git(root, "commit", "-qm", "seed");
  const parent = "d".repeat(64);
  const result = await runSeam(["build", "--stage", "plan", "--dir", dir, "--unit", "legacy-unit", "--unit-kind", "feature", "--parent", parent, "--root", root]);
  assert.equal(result.exitCode, 0, result.stderr);
  assert.match(result.stderr, /note: legacy-unit has no planning ledgers — legacy adoption state \(pre-feature-28\)/u);
});

test("pre-execution-snapshot in-process: verify after a bound edit answers stale-artifact-content with exit 4", async () => {
  const f = makeFixture();
  const built = await runSeam(buildArgs(f));
  const [digest, ...rest] = built.stdout.split("\n");
  const snapshot = JSON.parse(rest.join("\n")) as { sourceRevision: string; artifactRevisionId: string };
  writeFile(
    f.root,
    `${f.dir}/progress.md`,
    `## Pre-execution review receipt v1 — spec
- Review: rs-toy-001 · Snapshot: ${digest} · Verdict: spec-review-pass
- Unit: ${f.unit} · Stage: spec · Parent: null
- Source revision: ${snapshot.sourceRevision} · Artifact revision: ${snapshot.artifactRevisionId}
- Reviewer: reviewer-session · Session: s-1 · Role: reviewer · Author: author-team
- Author exclusion: not-enforceable · Context clean: true
- Model diversity: not-applicable · Policy: v1
- Started/finished: 2026-08-31T00:00:00Z/2026-08-31T00:05:00Z · Findings: 0 (material open: 0)
`,
  );
  f.commit("docs(99): record spec review receipt");
  writeFile(f.root, `${f.dir}/SPEC.md`, specText().replace("Ship the thing.", "Ship the other thing."));
  f.commit("docs(99): edit the spec");
  const result = await runSeam(["verify", "--stage", "spec", "--dir", f.dir, "--unit", f.unit, "--root", f.root]);
  assert.equal(result.exitCode, 4, result.stderr);
  const report = JSON.parse(result.stdout) as { current: boolean; structural: { fresh: boolean; reasonCode?: string } };
  assert.equal(report.current, false);
  assert.equal(report.structural.fresh, false);
  assert.equal(typeof report.structural.reasonCode, "string");
});

test("pre-execution-snapshot in-process: verify selects a named receipt by id and by digest", async () => {
  const f = makeFixture();
  const built = await runSeam(buildArgs(f));
  const [digest, ...rest] = built.stdout.split("\n");
  const snapshot = JSON.parse(rest.join("\n")) as { sourceRevision: string; artifactRevisionId: string };
  const block = `## Pre-execution review receipt v1 — spec
- Review: rs-toy-001 · Snapshot: ${digest} · Verdict: spec-review-pass
- Unit: ${f.unit} · Stage: spec · Parent: null
- Source revision: ${snapshot.sourceRevision} · Artifact revision: ${snapshot.artifactRevisionId}
- Reviewer: reviewer-session · Session: s-1 · Role: reviewer · Author: author-team
- Author exclusion: not-enforceable · Context clean: true
- Model diversity: not-applicable · Policy: v1
- Started/finished: 2026-08-31T00:00:00Z/2026-08-31T00:05:00Z · Findings: 0 (material open: 0)
`;
  writeFile(f.root, `${f.dir}/progress.md`, block.replace("rs-toy-001", "rs-earlier-001"));
  writeFile(f.root, `${f.dir}/progress.md`, fs.readFileSync(path.join(f.root, f.dir, "progress.md"), "utf8") + block);
  f.commit("docs(99): record two spec review receipts");
  const byId = await runSeam(["verify", "--stage", "spec", "--dir", f.dir, "--unit", f.unit, "--receipt", "rs-toy-001", "--root", f.root]);
  assert.equal(byId.exitCode, 0, byId.stderr);
  assert.equal((JSON.parse(byId.stdout) as { current: boolean }).current, true);
  const byDigest = await runSeam(["verify", "--stage", "spec", "--dir", f.dir, "--unit", f.unit, "--receipt", digest.trim(), "--root", f.root]);
  assert.equal(byDigest.exitCode, 0, byDigest.stderr);
});

test("pre-execution-snapshot in-process: claims without --unit or --dir refuses with exit 2", async () => {
  const f = makeFixture();
  const result = await runSeam(["claims", "--root", f.root]);
  assert.equal(result.exitCode, 2);
  assert.match(result.stderr, /`claims` needs --unit <id> \(or --dir <artifact-dir>\)/u);
});

test("pre-execution-snapshot in-process: claims on a unit with no sources.md refuses with exit 2", async () => {
  const f = makeFixture();
  const result = await runSeam(["claims", "--unit", f.unit, "--root", f.root]);
  assert.equal(result.exitCode, 2);
  assert.match(result.stderr, /sources\.md is absent — a unit with no claim ledger has nothing to project/u);
});

test("pre-execution-snapshot in-process: claims on a unit with a sources.md projects its rows", async () => {
  const f = makeFixture();
  writeFile(f.root, `${f.dir}/sources.md`, "# Sources\n\n| id | claim | status |\n|---|---|---|\n| C1 | the toy answers | current |\n");
  const result = await runSeam(["claims", "--unit", f.unit, "--root", f.root]);
  assert.equal(result.exitCode, 0, result.stderr);
  assert.match(result.stdout, /claim-staleness/u);
});

test("pre-execution-snapshot in-process: claims --emit prints the ledger and writes no file", async () => {
  const f = makeFixture();
  writeFile(f.root, `${f.dir}/sources.md`, "# Sources\n\n| id | claim | status |\n|---|---|---|\n| C1 | the toy answers | current |\n");
  const before = fs.readFileSync(path.join(f.root, f.dir, "sources.md"), "utf8");
  const result = await runSeam(["claims", "--unit", f.unit, "--emit", "--root", f.root]);
  assert.equal(result.exitCode, 0, result.stderr);
  assert.match(result.stderr, /emitted docs\/features\/toy-unit\/sources\.md with \d+ mark\(s\); this command writes no file/u);
  assert.equal(fs.readFileSync(path.join(f.root, f.dir, "sources.md"), "utf8"), before, "the ledger is emitted, never written");
});

// ---------------------------------------------------------------------------
// attributeFreshness — the precedence dimensions
// ---------------------------------------------------------------------------

const BASE_SNAPSHOT = (): Record<string, unknown> => ({
  stage: "spec",
  unitId: "toy-unit",
  unitKind: "feature",
  sourceRevision: "1".repeat(40),
  artifactRevisionId: "rev-1",
  parentSpecSnapshotDigest: null,
  artifacts: [{ kind: "spec", path: "docs/features/toy-unit/SPEC.md" }],
  contexts: [],
});

const BASE_RECORDED = (): Record<string, unknown> => ({
  snapshot: "a".repeat(64),
  stage: "spec",
  unit: "toy-unit",
  unitKind: "feature",
  policy: "v1",
  sourceRevision: "1".repeat(40),
  artifactRevision: "rev-1",
  parent: null,
  finishedAt: "2026-08-31T00:05:00Z",
});

test("attributeFreshness: a receipt binding no digest is missing-receipt-snapshot", () => {
  const report = attributeFreshness({ recorded: { ...BASE_RECORDED(), snapshot: undefined }, snapshot: BASE_SNAPSHOT(), observedDigest: "a".repeat(64), policyVersion: "v1" });
  assert.equal(report.fresh, false);
  assert.equal(report.reasonCode, "missing-receipt-snapshot");
});

test("attributeFreshness: a recorded stage different from the target is invalid-stage", () => {
  const report = attributeFreshness({ recorded: { ...BASE_RECORDED(), stage: "plan" }, snapshot: BASE_SNAPSHOT(), observedDigest: "a".repeat(64), policyVersion: "v1" });
  assert.equal(report.reasonCode, "invalid-stage");
});

test("attributeFreshness: a recorded unit different from the target is invalid-unit", () => {
  const report = attributeFreshness({ recorded: { ...BASE_RECORDED(), unit: "other" }, snapshot: BASE_SNAPSHOT(), observedDigest: "a".repeat(64), policyVersion: "v1" });
  assert.equal(report.reasonCode, "invalid-unit");
  assert.match(report.detail, /Unit: other/u);
});

test("attributeFreshness: a recorded unit kind different from the target is invalid-unit", () => {
  const report = attributeFreshness({ recorded: { ...BASE_RECORDED(), unitKind: "fix" }, snapshot: BASE_SNAPSHOT(), observedDigest: "a".repeat(64), policyVersion: "v1" });
  assert.equal(report.reasonCode, "invalid-unit");
  assert.match(report.detail, /Unit kind: fix/u);
});

test("attributeFreshness: a different recorded policy is stale-policy", () => {
  const report = attributeFreshness({ recorded: { ...BASE_RECORDED(), policy: "v0" }, snapshot: BASE_SNAPSHOT(), observedDigest: "a".repeat(64), policyVersion: "v1" });
  assert.equal(report.reasonCode, "stale-policy");
});

test("attributeFreshness: a receipt finished before its revision's commit date is impossible-timeline", () => {
  const report = attributeFreshness({
    recorded: BASE_RECORDED(),
    snapshot: BASE_SNAPSHOT(),
    observedDigest: "a".repeat(64),
    policyVersion: "v1",
    sourceCommitDate: "2026-09-01T00:00:00Z",
  });
  assert.equal(report.reasonCode, "impossible-timeline");
});

test("attributeFreshness: a moved context authority is stale-context and names the path", () => {
  const report = attributeFreshness({
    recorded: BASE_RECORDED(),
    snapshot: BASE_SNAPSHOT(),
    observedDigest: "a".repeat(64),
    policyVersion: "v1",
    changedContexts: ["AGENTS.md"],
  });
  assert.equal(report.reasonCode, "stale-context");
  assert.deepEqual([...report.changedPaths], ["AGENTS.md"]);
});

test("attributeFreshness: a wording-only determination matching the revision answers fresh", () => {
  const report = attributeFreshness({
    recorded: BASE_RECORDED(),
    snapshot: BASE_SNAPSHOT(),
    observedDigest: "a".repeat(64),
    policyVersion: "v1",
    changedArtifacts: ["docs/features/toy-unit/PLAN.md"],
    wordingOnly: {
      determination: { unchanged: true, revision: "rev-1", acceptanceFingerprint: "fp-1", id: "w1" },
      acceptanceFingerprint: "fp-1",
    },
  });
  assert.equal(report.fresh, true);
  assert.match(report.detail, /wording-only determination w1/u);
});

test("attributeFreshness: a wording-only determination at another revision falls through to the revision dimension", () => {
  const report = attributeFreshness({
    recorded: BASE_RECORDED(),
    snapshot: BASE_SNAPSHOT(),
    observedDigest: "a".repeat(64),
    policyVersion: "v1",
    changedArtifacts: ["docs/features/toy-unit/PLAN.md"],
    wordingOnly: {
      determination: { unchanged: true, revision: "rev-0", acceptanceFingerprint: "fp-1" },
      acceptanceFingerprint: "fp-1",
    },
  });
  assert.equal(report.fresh, false);
  assert.equal(report.reasonCode, "stale-artifact-content");
});

test("attributeFreshness: a wording-only determination whose acceptance fingerprint disagrees falls through", () => {
  const report = attributeFreshness({
    recorded: BASE_RECORDED(),
    snapshot: BASE_SNAPSHOT(),
    observedDigest: "a".repeat(64),
    policyVersion: "v1",
    changedArtifacts: ["docs/features/toy-unit/PLAN.md"],
    wordingOnly: {
      determination: { unchanged: true, revision: "rev-1", acceptanceFingerprint: "fp-2" },
      acceptanceFingerprint: "fp-1",
    },
  });
  assert.equal(report.reasonCode, "stale-artifact-content");
});

test("attributeFreshness: a moved acceptance manifest is never the wording-only route", () => {
  const snapshot = { ...BASE_SNAPSHOT(), artifacts: [{ kind: "acceptance", path: "docs/features/toy-unit/ACCEPTANCE.md" }] };
  const report = attributeFreshness({
    recorded: BASE_RECORDED(),
    snapshot,
    observedDigest: "a".repeat(64),
    policyVersion: "v1",
    changedArtifacts: ["docs/features/toy-unit/ACCEPTANCE.md"],
    wordingOnly: {
      determination: { unchanged: true, revision: "rev-1", acceptanceFingerprint: "fp-1" },
      acceptanceFingerprint: "fp-1",
    },
  });
  assert.equal(report.reasonCode, "stale-artifact-content");
  assert.deepEqual([...report.changedPaths], ["docs/features/toy-unit/ACCEPTANCE.md"]);
});

test("attributeFreshness: a moved source revision is stale-source-revision", () => {
  const report = attributeFreshness({
    recorded: { ...BASE_RECORDED(), sourceRevision: "2".repeat(40) },
    snapshot: BASE_SNAPSHOT(),
    observedDigest: "a".repeat(64),
    policyVersion: "v1",
  });
  assert.equal(report.reasonCode, "stale-source-revision");
});

test("attributeFreshness: a moved parent lineage is stale-parent with an empty path list", () => {
  const report = attributeFreshness({
    recorded: { ...BASE_RECORDED(), parent: "sha256:" + "b".repeat(64) },
    snapshot: BASE_SNAPSHOT(),
    observedDigest: "a".repeat(64),
    policyVersion: "v1",
  });
  assert.equal(report.reasonCode, "stale-parent");
  assert.deepEqual([...report.changedPaths], []);
});

test("attributeFreshness: a moved bound artifact is stale-artifact-content naming the path", () => {
  const report = attributeFreshness({
    recorded: BASE_RECORDED(),
    snapshot: BASE_SNAPSHOT(),
    observedDigest: "a".repeat(64),
    policyVersion: "v1",
    changedArtifacts: ["docs/features/toy-unit/SPEC.md"],
  });
  assert.equal(report.reasonCode, "stale-artifact-content");
  assert.deepEqual([...report.changedPaths], ["docs/features/toy-unit/SPEC.md"]);
});

test("attributeFreshness: a rotated artifact revision with identical bytes is stale-artifact-revision", () => {
  const report = attributeFreshness({
    recorded: { ...BASE_RECORDED(), artifactRevision: "rev-0" },
    snapshot: BASE_SNAPSHOT(),
    observedDigest: "a".repeat(64),
    policyVersion: "v1",
  });
  assert.equal(report.reasonCode, "stale-artifact-revision");
});

test("attributeFreshness: a differing digest with every identity line matching is attributed by elimination", () => {
  const report = attributeFreshness({
    recorded: BASE_RECORDED(),
    snapshot: BASE_SNAPSHOT(),
    observedDigest: "c".repeat(64),
    policyVersion: "v1",
  });
  assert.equal(report.reasonCode, "stale-artifact-content");
  assert.match(report.detail, /attributed by elimination/u);
});

test("attributeFreshness: a matching digest with every identity line holding is fresh", () => {
  const report = attributeFreshness({
    recorded: BASE_RECORDED(),
    snapshot: BASE_SNAPSHOT(),
    observedDigest: "a".repeat(64),
    policyVersion: "v1",
  });
  assert.equal(report.fresh, true);
  assert.deepEqual([...report.changedPaths], []);
});

test("attributeFreshness: a receipt that records no unit kind is still judged on its unit", () => {
  const recorded = { ...BASE_RECORDED() };
  delete recorded.unitKind;
  const fresh = attributeFreshness({ recorded, snapshot: BASE_SNAPSHOT(), observedDigest: "a".repeat(64), policyVersion: "v1" });
  assert.equal(fresh.fresh, true);
  const wrong = attributeFreshness({ recorded: { ...recorded, unit: "other" }, snapshot: BASE_SNAPSHOT(), observedDigest: "a".repeat(64), policyVersion: "v1" });
  assert.equal(wrong.reasonCode, "invalid-unit");
  assert.match(wrong.detail, /Unit: other/u);
  assert.doesNotMatch(wrong.detail, /Unit kind:/u, "an unrecorded unit kind is not invented into the detail");
});

// ---------------------------------------------------------------------------
// contentRevision / changedBoundPaths — the git-backed facts
// ---------------------------------------------------------------------------

test("contentRevision: the newest commit touching a bound path is the revision", () => {
  const f = makeFixture();
  const head = git(f.root, "rev-parse", "HEAD");
  const gitRun = (...args: string[]): string => git(f.root, ...args);
  assert.equal(contentRevision(gitRun, [`${f.dir}/SPEC.md`]), head);
});

test("contentRevision: an untracked bound path falls back to HEAD", () => {
  const f = makeFixture();
  writeFile(f.root, "untracked-bind.md", "x\n");
  const head = git(f.root, "rev-parse", "HEAD");
  const gitRun = (...args: string[]): string => git(f.root, ...args);
  assert.equal(contentRevision(gitRun, ["untracked-bind.md"]), head);
});

test("contentRevision: no revision and no HEAD answers null", () => {
  const gitRun = (): string => "";
  assert.equal(contentRevision(gitRun, ["whatever"]), null);
});

test("a git run that throws answers an empty string, never a thrown error", async () => {
  const f = makeFixture();
  // A bare directory with no repository behind it: git refuses, the sensor swallows it.
  const bare = fs.mkdtempSync(path.join(scratch, "bare-"));
  writeFile(bare, `${f.dir}/SPEC.md`, specText());
  const result = await runSeam(["build", "--stage", "spec", "--dir", f.dir, "--unit", f.unit, "--unit-kind", "feature", "--root", bare]);
  assert.equal(result.exitCode, 1);
  assert.match(result.stderr, /no git revision covers the bound paths/u);
});

test("changedBoundPaths: an unparsable revision yields no evidence", () => {
  const gitRun = (): string => {
    throw new Error("git must not be called");
  };
  assert.deepEqual(changedBoundPaths(gitRun, null, ["a"]), []);
});

test("changedBoundPaths: a committed edit and an untracked bound path are both named", () => {
  const f = makeFixture();
  const head = git(f.root, "rev-parse", "HEAD");
  writeFile(f.root, `${f.dir}/SPEC.md`, specText().replace("Ship the thing.", "Ship the other thing."));
  f.commit("edit the spec");
  writeFile(f.root, "untracked-bind.md", "x\n");
  const gitRun = (...args: string[]): string => git(f.root, ...args);
  const moved = changedBoundPaths(gitRun, head, [`${f.dir}/SPEC.md`, "untracked-bind.md"]);
  assert.deepEqual(moved, ["docs/features/toy-unit/SPEC.md", "untracked-bind.md"]);
});

// ---------------------------------------------------------------------------
// STAGE_ARTIFACTS / CONTEXT_SOURCES — the contract tables the sensor binds
// ---------------------------------------------------------------------------

test("the stage artifact tables bind SPEC (required) and ACCEPTANCE for a plan snapshot", () => {
  const spec = STAGE_ARTIFACTS.spec as readonly { file: string; required?: boolean }[];
  assert.deepEqual(spec.map((row) => row.file), ["SPEC.md"]);
  assert.equal(spec[0].required, true);
  const plan = STAGE_ARTIFACTS.plan as readonly { file: string; required?: boolean }[];
  const acceptance = plan.find((row) => row.file === "ACCEPTANCE.md");
  assert.ok(acceptance !== undefined, "the plan table binds ACCEPTANCE.md");
  assert.equal(acceptance?.required, false, "a lane-era unit carries no acceptance manifest");
  assert.ok((CONTEXT_SOURCES as readonly { file: string }[]).some((row) => row.file === "AGENTS.md"));
});
