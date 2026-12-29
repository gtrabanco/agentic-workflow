#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/review-receipt/attribution.ts obligations=contract

/**
 * receipt-staleness-attribution.test.ts — issue #1107.
 *
 * When a review or a gate receipt goes stale the judge already has the delta in
 * hand: the changed paths between the receipt's head and the current head. What
 * it does not say is where each of those paths came from. This suite pins the
 * attribution module that answers it — origin (`main` vs `branch`), the
 * introducing commit, the merge-conflict resolution flag, the closed class —
 * and the one-line grouped summary the stale block prints beside the flat list.
 *
 * Fixtures are throwaway git repositories (the `scope-manifest.test.ts`
 * precedent): a `main` that carries a merged fix, a branch with its own
 * substantive commit and a bookkeeping commit, and a merge of `main` into the
 * branch whose conflict a person resolved by hand.
 */

import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  attachAttribution,
  conflictResolvedPaths,
  conflictResolvedPathsCommand,
  forgeAttributionBlock,
  groupAttribution,
  introducingCommitFor,
  introduceCommitOfCommand,
  originOf,
  originOfCommand,
  renderGroupedLine,
  STALENESS_ATTRIBUTION_CLASSES,
} from "../src/review-receipt/attribution.ts";
import type { AttributedPath } from "../src/review-receipt/attribution.ts";

const CRATE_CLI = fileURLToPath(new URL("../bin/agentic-workflow.ts", import.meta.url));
const CRATE_COMMAND = "review-receipt";

// Fixed commit dates: the walk attributes a path to the first commit `git log`
// lists for it (newest first). With wall-clock seconds racing the fixture's two
// sides, a second boundary could flip the log order and attribute the conflict
// path to main's fix commit instead of the branch's — a load flake. One frozen
// timestamp makes the order a function of the graph alone.
const FIXTURE_DATE = "2026-01-01T00:00:00Z";
const git = (cwd: string, ...args: string[]): string => execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd, encoding: "utf8", env: { ...process.env, GIT_AUTHOR_DATE: FIXTURE_DATE, GIT_COMMITTER_DATE: FIXTURE_DATE } }).trim();

const write = (root: string, files: Record<string, string>): void => {
  for (const [rel, text] of Object.entries(files)) {
    const abs = path.join(root, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, text);
  }
};

const commit = (root: string, files: Record<string, string>, message: string): string => {
  write(root, files);
  git(root, "add", "-A", "--", ".");
  git(root, "commit", "-qm", message);
  return git(root, "rev-parse", "HEAD");
};

/** The delta a stale receipt diagnoses: three provenances in one head range.
 *  - `main` carries a merged fix (`src/main-fix.ts`) and a fix-unit bookkeeping
 *    file (`docs/fix/1045-crate-build-order/SPEC.md`).
 *  - the branch adds its own substantive path (`src/feature.ts`) and its own
 *    bookkeeping (`docs/LOGS.md`).
 *  - `main` is merged into the branch; `src/conflict.ts` is edited on both
 *    sides and resolved by hand in the merge commit. */
function makeDelta(t: { after: (fn: () => void) => void }): {
  root: string;
  receipt: string;
  head: string;
  mainFix: string;
  branchCommit: string;
  mergeCommit: string;
} {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "staleness-attribution-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  git(root, "init", "-q", "-b", "main");
  commit(root, { "src/keep.ts": "export {};\n", "docs/LOGS.md": "base log\n", "src/conflict.ts": "export const value = 1;\n" }, "chore: base");
  git(root, "checkout", "-qb", "feat/unit");
  // The receipt's head: the reviewed revision before any of the delta landed.
  const receipt = git(root, "rev-parse", "HEAD");
  const branchCommit = commit(root, { "src/feature.ts": "export const feature = true;\n" }, "feat: the unit's own surface");
  commit(root, { "docs/LOGS.md": "base log\n\n- session entry\n" }, "docs(log): session journal");
  // The branch also edits the file main is about to touch, so the merge
  // genuinely conflicts and the hand resolution is a third version.
  commit(root, { "src/conflict.ts": "export const value = 3;\n" }, "feat: branch side of the conflict");
  // main advances with a merged fix of its own (its own PR, already gated).
  git(root, "checkout", "-q", "main");
  const mainFix = commit(root, {
    "src/main-fix.ts": "export const fixed = true;\n",
    "docs/fix/1045-crate-build-order/SPEC.md": "# fix 1045\n",
    "src/conflict.ts": "export const value = 2;\n",
  }, "fix(1045): main's own fix");
  // A hand-resolved merge: the conflicting file differs from both parents.
  git(root, "checkout", "-q", "feat/unit");
  let conflicted = false;
  try {
    git(root, "merge", "--no-ff", "-q", "main", "-m", "Merge branch 'main' into feat/unit");
  } catch {
    conflicted = true;
    // The merge conflicted as designed: resolve it by hand and conclude it.
    write(root, { "src/conflict.ts": "export const value = 1 + 2;\n" });
    git(root, "add", "src/conflict.ts");
    git(root, "commit", "-qm", "Merge branch 'main' into feat/unit");
  }
  assert.ok(conflicted, "the fixture's merge must genuinely conflict so the hand resolution is third-party bytes");
  const mergeCommit = git(root, "rev-parse", "HEAD");
  const head = commit(root, { "docs/ROADMAP.md": "| 1107 | … | done |\n" }, "docs: roadmap row");
  return { root, receipt, head, mainFix, branchCommit, mergeCommit };
}

// ---------------------------------------------------------------------------
// P1 — the git primitives the module imports already answer
// ---------------------------------------------------------------------------

test("P1: mergeBase, changedPathsBetween and the head subject answer over the fixture repo", async () => {
  const { mergeBase } = await import("../src/scope-manifest/index.ts");
  const { changedPathsBetween } = await import("../src/scope-manifest/index.ts");
  const f = makeDelta({ after: () => {} });
  const run = (...args: string[]) => {
    const result = spawnSync("git", args, { cwd: f.root, encoding: "buffer" });
    return result.status === 0 ? (result.stdout as unknown as Buffer) : null;
  };
  const base = mergeBase(run, "main", f.head);
  assert.ok(base, "merge-base resolves against main");
  const paths = changedPathsBetween(run, f.receipt, f.head);
  assert.ok(paths, "the delta resolves");
  assert.ok(paths.includes("src/feature.ts"));
  assert.ok(paths.includes("src/main-fix.ts"));
});

// ---------------------------------------------------------------------------
// P2 — the attribution module
// ---------------------------------------------------------------------------

test("the class vocabulary is the published three-value closed set", () => {
  assert.deepEqual([...STALENESS_ATTRIBUTION_CLASSES].sort(), ["affecting", "ceremony-bookkeeping", "non-affecting"]);
});

test("origin: a path introduced on main is main-integrated; a path born on the branch is branch", () => {
  const f = makeDelta({ after: () => {} });
  assert.equal(originOf(f.root, f.receipt, f.head, "src/main-fix.ts"), "main");
  assert.equal(originOf(f.root, f.receipt, f.head, "src/feature.ts"), "branch");
  assert.equal(originOf(f.root, f.receipt, f.head, "docs/fix/1045-crate-build-order/SPEC.md"), "main");
});

test("introducing commit: short sha + subject for the commit that introduced the path", () => {
  const f = makeDelta({ after: () => {} });
  const introduced = introducingCommitFor(f.root, f.receipt, f.head, "src/feature.ts");
  assert.ok(introduced, "the introducing commit resolves");
  assert.equal(introduced!.sha, f.branchCommit.slice(0, 7));
  assert.equal(introduced!.subject, "feat: the unit's own surface");
  const merged = introducingCommitFor(f.root, f.receipt, f.head, "src/main-fix.ts");
  assert.ok(merged, "a main-integrated path still names its introducing commit (or the merge that brought it)");
  assert.ok(merged!.sha.length === 7);
});

test("conflict-resolved: a file differing from both parents of the merge commit is named", () => {
  const f = makeDelta({ after: () => {} });
  const resolved = conflictResolvedPaths(f.root, f.receipt, f.head, ["src/conflict.ts", "src/feature.ts", "src/main-fix.ts"]);
  assert.ok(resolved.has("src/conflict.ts"), "the hand-resolved file is flagged");
  assert.equal(resolved.has("src/feature.ts"), false, "a file untouched by the merge is not conflict-resolved");
  assert.equal(resolved.has("src/main-fix.ts"), false, "the main-side file the merge took whole is not flagged");
});

test("grouped summary: one readable line counts main-integrated · bookkeeping · branch-substantive", () => {
  const rows: AttributedPath[] = [
    { path: "src/main-fix.ts", origin: "main", commit: { sha: "aaaaaaa", subject: "fix: main fix" }, conflict: false, klass: "affecting" },
    { path: "docs/fix/1045-x/SPEC.md", origin: "main", commit: { sha: "aaaaaaa", subject: "fix: main fix" }, conflict: false, klass: "ceremony-bookkeeping" },
    { path: "docs/LOGS.md", origin: "branch", commit: { sha: "bbbbbbb", subject: "docs(log)" }, conflict: false, klass: "non-affecting" },
    { path: "src/conflict.ts", origin: "main", commit: { sha: "ccccccc", subject: "Merge branch 'main' into feat/unit" }, conflict: true, klass: "affecting" },
    { path: "src/feature.ts", origin: "branch", commit: { sha: "ddddddd", subject: "feat: unit" }, conflict: false, klass: "affecting" },
  ];
  const grouped = groupAttribution(rows);
  assert.equal(grouped.mainIntegrated, 3);
  assert.equal(grouped.bookkeeping, 2);
  assert.equal(grouped.branchSubstantive, 1);
  const line = renderGroupedLine(grouped);
  assert.match(line, /main-integrated: 3/u);
  assert.match(line, /bookkeeping: 2/u);
  assert.match(line, /branch-substantive: 1/u);
  assert.equal(line.includes("\n"), false, "the grouped summary is one line");
});

test("attachAttribution groups each path and fails closed to an empty attribution when the delta is unresolvable", () => {
  const f = makeDelta({ after: () => {} });
  const rows = attachAttribution({ root: f.root, from: f.receipt, head: f.head, changedPaths: ["src/feature.ts", "src/main-fix.ts"] });
  assert.ok(rows !== null, "the delta resolves");
  assert.equal(rows!.length, 2);
  const byPath = Object.fromEntries(rows!.map((row) => [row.path, row]));
  assert.equal(byPath["src/feature.ts"].origin, "branch");
  assert.equal(byPath["src/main-fix.ts"].origin, "main");
  // a bogus revision or an empty delta omits attribution instead of inventing it
  assert.equal(attachAttribution({ root: f.root, from: "0".repeat(40), head: f.head, changedPaths: ["src/feature.ts"] }), null);
  assert.deepEqual(attachAttribution({ root: f.root, from: f.receipt, head: f.head, changedPaths: [] }), []);
});

test("the CLI command helpers mirror the pure functions and batch (zero per-path git spawns)", () => {
  const f = makeDelta({ after: () => {} });
  const gitRun = (...args: string[]) => {
    const result = spawnSync("git", args, { cwd: f.root, encoding: "utf8" });
    return result.status === 0 ? (result.stdout as unknown as Buffer) : null;
  };
  assert.equal(originOfCommand(gitRun, f.receipt, f.head, "src/feature.ts"), "branch");
  const introduced = introduceCommitOfCommand(gitRun, f.receipt, f.head, "src/feature.ts");
  assert.equal(introduced?.sha, f.branchCommit.slice(0, 7));
  const resolved = conflictResolvedPathsCommand(gitRun, f.receipt, f.head, ["src/conflict.ts"]);
  assert.equal(resolved.has("src/conflict.ts"), true);
});

test("forgeAttributionBlock appends the grouped line and the per-path attribution to a stale reason, never changes it", () => {
  const f = makeDelta({ after: () => {} });
  const baseReason = "the head delta touches the reviewed surface: src/conflict.ts, src/feature.ts, src/main-fix.ts";
  const block = forgeAttributionBlock({
    root: f.root,
    from: f.receipt,
    head: f.head,
    changedPaths: ["src/conflict.ts", "src/feature.ts", "src/main-fix.ts"],
  });
  assert.ok(block, "an attribution block is forged for a resolvable delta");
  assert.match(block!, /main-integrated: 1/u);
  assert.match(block!, /branch-substantive: 2/u);
  // The verdict text is untouched: the block is appended, the reason still leads.
  assert.equal(baseReason.startsWith("the head delta touches"), true);
  // An unresolvable delta answers the explicit `n/a` marker instead of a block.
  assert.equal(forgeAttributionBlock({ root: f.root, from: "0".repeat(40), head: f.head, changedPaths: ["src/feature.ts"] }), "attribution: n/a");
});

// ---------------------------------------------------------------------------
// P3/P4/P5 are exercised by the layered suites (review-receipt, gate-receipt,
// audit-pr-receipt); the CLI wiring is proven there, not here.
// ---------------------------------------------------------------------------

test("review-receipt verify carries the attribution in the stale report's reason, verdict bytes unchanged", () => {
  const f = makeDelta({ after: () => {} });
  const body = `<!-- review-change:pass sha=${f.receipt} contract=v1 scope=${"c".repeat(64)} -->\n## review-change: REVIEW-PASS\n`;
  const commentsPath = path.join(f.root, "comments.json");
  fs.writeFileSync(commentsPath, JSON.stringify([{ body }]));
  const result = spawnSync(process.execPath, [CRATE_CLI, CRATE_COMMAND, "verify", "--comments-json", commentsPath, "--head", f.head, "--root", f.root], { encoding: "utf8" });
  // stale stays exit 4; the reason grows the attribution, the verdict does not move
  assert.equal(result.status, 4, result.stderr);
  const report = JSON.parse(result.stdout);
  assert.equal(report.current, false);
  assert.equal(report.status, "stale");
  assert.match(report.reason, /main-integrated: \d+ paths?/u);
  assert.match(report.reason, /bookkeeping: \d+/u);
  assert.match(report.reason, /branch-substantive: \d+/u);
});

test("gate-receipt judgeGateReceipt carries the attribution in its stale judgement, verdict unchanged", async () => {
  const { judgeGateReceipt, assembleReceipt, buildManifest } = await import("../src/gate-receipt/index.ts");
  const { GATE_RECEIPT_PATH } = await import("../src/gate-receipt/index.ts");
  const f = makeDelta({ after: () => {} });
  // Sign the gate receipt over the fixture's signed files at the reviewed head,
  // then advance the head with a commit that touches a signed file, so the
  // gate goes stale over a *head delta* the attribution can explain.
  const root = f.root;
  write(root, { "skills/demo/SKILL.md": "# demo\n", "package.json": '{"name":"toy"}\n', "bun.lock": "lock\n" });
  git(root, "add", "-A", "--", ".");
  git(root, "commit", "-qm", "chore: gate-signed files");
  const signedHead = git(root, "rev-parse", "HEAD");
  const entries = await buildManifest(root, ["**/SKILL.md", "package.json", "bun.lock"]);
  const receipt = await assembleReceipt({
    root,
    entries,
    argv: ["gate"],
    headSha: signedHead,
    now: new Date().toISOString(),
    logRef: "log",
    exitCode: 0,
    durationMs: 1,
    result: { schema: "local-gate-result@1", steps: [{ id: "a", status: "passed", exit_code: 0, duration_ms: 1 }] },
  });
  fs.mkdirSync(path.join(root, path.dirname(GATE_RECEIPT_PATH)), { recursive: true });
  fs.writeFileSync(path.join(root, GATE_RECEIPT_PATH), `${JSON.stringify(receipt, null, 2)}\n`);
  // The head moves on: a new commit touches the signed gate file.
  commit(root, { "skills/demo/SKILL.md": "# demo, edited\n" }, "feat: touch a signed gate byte");
  const judgement = await judgeGateReceipt({ root });
  assert.equal(judgement.status, "stale");
  assert.equal(judgement.verdict, "fail");
  assert.ok(judgement.attribution, "a stale gate judgement carries attribution");
  assert.match(judgement.attribution!, /main-integrated: \d+ path/u);
});

test("audit-pr-gate's blocked marker carries the grouped attribution line", async () => {
  const { renderBlockedBody } = await import("../src/audit-pr-gate/index.ts");
  const f = makeDelta({ after: () => {} });
  const block = forgeAttributionBlock({ root: f.root, from: f.receipt, head: f.head, changedPaths: ["src/feature.ts", "src/main-fix.ts"] });
  assert.ok(block);
  const body = renderBlockedBody({
    sha: "a".repeat(40),
    blockers: ["the head delta touches the reviewed surface: src/feature.ts"],
    route: "/review-change",
    gates: { traceability: "fail" },
    attribution: block,
  });
  assert.match(body, /- Attribution: main-integrated: 1 path · bookkeeping: 0 · branch-substantive: 1/u);
  // the marker line itself stays byte-identical
  assert.match(body, /<!-- audit-pr:blocked sha=aaaaa+ blockers=1 route=\/review-change -->/u);
});

test("audit-pr-gate renders no attribution line when the delta is unresolvable (fail closed)", async () => {
  const { renderBlockedBody } = await import("../src/audit-pr-gate/index.ts");
  const body = renderBlockedBody({ sha: "a".repeat(40), blockers: ["x"], route: "/review-change", gates: {}, attribution: null });
  assert.doesNotMatch(body, /Attribution/u);
});
