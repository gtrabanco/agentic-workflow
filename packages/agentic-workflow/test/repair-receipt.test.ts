#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/repair-receipt/index.ts,packages/agentic-workflow/src/repair-receipt/index.ts obligations=contract,failure-path,boundary
/**
 * repair-receipt.test.ts — issue #698: the fold's REPAIR-RECEIPT becomes a
 * machine-consumable currency, and every failing condition fails closed.
 *
 * The prose block already promised the route vocabulary (`skills/fold-findings`);
 * no runtime consumed it. This suite proves the runtime: the typed marker, the
 * route derivation over the facts a consumer re-derives, and the end-to-end
 * judgement in a throwaway repository — including the fix-334 F2 delta (a gate
 * receipt staled only by ceremony bookkeeping stays gate currency).
 *
 * Cases (owner ids in the planning ledger):
 *   O5  the marker encodes the route and every piece of evidence it checked
 *   O6  a repaired, gate-green, acceptance-stable head is merge currency
 *   O7  an open blocker / a moved AC hash / a red gate / a source delta are no currency
 *   O8  a stale gate receipt staled only by ceremony bookkeeping stays gate currency
 *   O9  a ceremony-only repair derives RE-REVIEW-SKIPPED; docs-only derives OPTIONAL
 *   O12 emit refuses a head it cannot read and posts no commit
 *   AC4  emit posts one typed marker per verdict at the head
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import type { DeriveRouteInput, PathGuardFacts, RepairFacts } from "../src/repair-receipt/index.ts";
import {
  REPAIR_CLASSES,
  REPAIR_ROUTES,
  REPAIR_MARKER_RE,
  latestRepairReceipt,
  parseRepairReceipt,
  renderRepairBody,
  deriveRoute,
  judgeRepair,
  repairScopeDigest,
} from "../src/repair-receipt/index.ts";

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
/** The crate's entry and the subcommand this suite judges (issue #858). */
const SCRIPT = fileURLToPath(new URL("../bin/agentic-workflow.ts", import.meta.url));
const COMMAND = "repair-receipt";
const SHA_A = "a".repeat(40);
const SHA_B = "b".repeat(40);
const SHA_C = "c".repeat(40);
const DIGEST = "d".repeat(64);

function run(cwd: string, ...args: string[]): { code: number; stdout: string; stderr: string } {
  const result = spawnSync(process.execPath, [SCRIPT, COMMAND, ...args], { cwd, encoding: "utf8" });
  return { code: result.status ?? 1, stdout: result.stdout ?? "", stderr: result.stderr ?? "" };
}

interface FactsInput extends DeriveRouteInput {
  paths?: string[];
  gateStalePaths?: string[];
  pathGuard?: PathGuardFacts;
}

interface FactsInput extends DeriveRouteInput {
  paths?: string[];
  gateStalePaths?: string[];
  pathGuard?: PathGuardFacts;
}

interface ResolvedFacts {
  classKind: string | null;
  paths: string[];
  openBlocking: number;
  freeze: string | null;
  acMatch: boolean;
  gateOk: boolean;
  gateStalePaths: string[];
}

/** A facts object the judge consumes; each case overrides one fact. */
function facts(overrides: FactsInput = {}): ResolvedFacts {
  return {
    classKind: "ceremony",
    paths: ["docs/features/698-toy-unit/planning-obligations.md"],
    openBlocking: 0,
    freeze: null,
    acMatch: true,
    gateOk: true,
    gateStalePaths: [],
    ...overrides,
  } as ResolvedFacts;
}

function derivedOf(overrides: FactsInput = {}): RepairFacts {
  const base = facts(overrides);
  return {
    unit: "698-toy-unit",
    classKind: base.classKind,
    paths: base.paths,
    scope: repairScopeDigest({ reviewed: SHA_A, head: SHA_B, paths: base.paths }),
    acHash: DIGEST,
    gateDigest: DIGEST,
    openBlocking: base.openBlocking,
    freeze: base.freeze,
    pathGuard: overrides.pathGuard ?? { verdict: "n/a", reason: null, phase: null, freezeAfter: "n/a", freeze: false, offenders: [], checked: 0 },
    acMatch: base.acMatch,
    gateOk: base.gateOk,
    gateStalePaths: base.gateStalePaths,
    headSha: SHA_B,
  };
}

test("the marker encodes the route and every piece of evidence it checked", () => {
  const body = renderRepairBody({
    sha: SHA_B,
    unit: "698-toy-unit",
    reviewed: SHA_A,
    scope: DIGEST,
    classKind: "ceremony",
    route: "RE-REVIEW-SKIPPED",
    ac: DIGEST,
    gate: DIGEST,
    open: 0,
  });
  const parsed = parseRepairReceipt(body)!;
  assert.equal(parsed.sha, SHA_B);
  assert.equal(parsed.unit, "698-toy-unit");
  assert.equal(parsed.reviewed, SHA_A);
  assert.equal(parsed.scope, DIGEST);
  assert.equal(parsed.classKind, "ceremony");
  assert.equal(parsed.route, "RE-REVIEW-SKIPPED");
  assert.equal(parsed.ac, DIGEST);
  assert.equal(parsed.gate, DIGEST);
  assert.equal(parsed.open, 0);

  // Every attribute is a closed shape: a 39-hex sha, an off-vocabulary class,
  // an off-vocabulary route or a non-hex digest satisfies no reader.
  for (const broken of [
    body.replace(`sha=${SHA_B}`, `sha=${SHA_B.slice(1)}`),
    body.replace(`class=ceremony`, `class=workflow`),
    body.replace(`route=RE-REVIEW-SKIPPED`, `route=SKIPPED`),
    body.replace(`scope=${DIGEST}`, `scope=${DIGEST.slice(1)}`),
  ]) {
    assert.equal(parseRepairReceipt(broken), null);
  }
  assert.deepEqual([...REPAIR_CLASSES], ["ceremony", "docs-only"]);
  assert.deepEqual([...REPAIR_ROUTES], ["RE-REVIEW-SKIPPED", "RE-REVIEW-OPTIONAL", "RE-REVIEW-REQUIRED", "REPLAN-ROUTE", "PRODUCT-ROUTE", "PATH-PROTECTION-ROUTE"]);
  assert.match(body, REPAIR_MARKER_RE);
});

test("a ceremony-only repair derives RE-REVIEW-SKIPPED; docs-only derives OPTIONAL", () => {
  assert.equal(deriveRoute(facts()), "RE-REVIEW-SKIPPED");
  assert.equal(deriveRoute(facts({ classKind: "docs-only", paths: ["docs/ROADMAP.md"] })), "RE-REVIEW-OPTIONAL");
  assert.equal(deriveRoute(facts({ freeze: "replan" })), "REPLAN-ROUTE");
  assert.equal(deriveRoute(facts({ freeze: "product" })), "PRODUCT-ROUTE");
});

test("a repaired, gate-green, acceptance-stable head is merge currency", () => {
  const derived = derivedOf();
  const body = renderRepairBody({
    sha: SHA_B, unit: "698-toy-unit", reviewed: SHA_A, scope: derived.scope,
    classKind: derived.classKind!, route: "RE-REVIEW-SKIPPED", ac: derived.acHash, gate: derived.gateDigest, open: 0,
  });
  const judged = judgeRepair({ marker: parseRepairReceipt(body), headSha: SHA_B, derived });
  assert.equal(judged.current, true);
  assert.equal(judged.currency, true);
  assert.equal(judged.route, "RE-REVIEW-SKIPPED");
  // OPTIONAL is currency too (the fold's advisory branch), never a fresh review.
  const optionalFacts = derivedOf({ classKind: "docs-only", paths: ["docs/ROADMAP.md"] });
  const optionalBody = renderRepairBody({
    sha: SHA_B, unit: "698-toy-unit", reviewed: SHA_A, scope: optionalFacts.scope,
    classKind: "docs-only", route: "RE-REVIEW-OPTIONAL", ac: optionalFacts.acHash, gate: optionalFacts.gateDigest, open: 0,
  });
  const optional = judgeRepair({ marker: parseRepairReceipt(optionalBody), headSha: SHA_B, derived: optionalFacts });
  assert.equal(optional.currency, true);
});

test("an open blocker is no currency", () => {
  const derived = derivedOf({ openBlocking: 1, classKind: "docs-only" });
  const body = renderRepairBody({ sha: SHA_B, unit: "698-toy-unit", reviewed: SHA_A, scope: derived.scope, classKind: "ceremony", route: "RE-REVIEW-SKIPPED", ac: DIGEST, gate: DIGEST, open: 0 });
  const judged = judgeRepair({ marker: parseRepairReceipt(body), headSha: SHA_B, derived });
  assert.equal(judged.currency, false);
  assert.equal(judged.route, "RE-REVIEW-REQUIRED");
});

test("a moved acceptance hash is no currency", () => {
  const derived = derivedOf({ acMatch: false });
  const body = renderRepairBody({ sha: SHA_B, unit: "698-toy-unit", reviewed: SHA_A, scope: derived.scope, classKind: "ceremony", route: "RE-REVIEW-SKIPPED", ac: DIGEST, gate: DIGEST, open: 0 });
  assert.equal(judgeRepair({ marker: parseRepairReceipt(body), headSha: SHA_B, derived }).currency, false);
});

test("a red gate is no currency", () => {
  const derived = derivedOf({ gateOk: false });
  const body = renderRepairBody({ sha: SHA_B, unit: "698-toy-unit", reviewed: SHA_A, scope: derived.scope, classKind: "ceremony", route: "RE-REVIEW-SKIPPED", ac: DIGEST, gate: DIGEST, open: 0 });
  assert.equal(judgeRepair({ marker: parseRepairReceipt(body), headSha: SHA_B, derived }).currency, false);
});

test("a source-bearing delta is no currency", () => {
  const derived = derivedOf({ classKind: null, paths: ["packages/agentic-workflow/src/core.mjs"] });
  const body = renderRepairBody({ sha: SHA_B, unit: "698-toy-unit", reviewed: SHA_A, scope: derived.scope, classKind: "ceremony", route: "RE-REVIEW-SKIPPED", ac: DIGEST, gate: DIGEST, open: 0 });
  assert.equal(judgeRepair({ marker: parseRepairReceipt(body), headSha: SHA_B, derived }).currency, false);
});

test("a stale gate receipt staled only by ceremony bookkeeping stays gate currency", () => {
  const derived = derivedOf({ gateOk: true, gateStalePaths: ["docs/features/698-toy-unit/review-findings.md", "docs/LOGS.md"] });
  const body = renderRepairBody({ sha: SHA_B, unit: "698-toy-unit", reviewed: SHA_A, scope: derived.scope, classKind: "ceremony", route: "RE-REVIEW-SKIPPED", ac: DIGEST, gate: DIGEST, open: 0 });
  const judged = judgeRepair({ marker: parseRepairReceipt(body), headSha: SHA_B, derived });
  assert.equal(judged.currency, true, "a gate that ran green before bookkeeping moved is still gate evidence");
  assert.equal(derived.gateOk, true);
  // A docs-only path in a stale gate delta is not gated evidence: no currency.
  const notGated = derivedOf({ gateStalePaths: ["docs/workflow/SETUP.md"], gateOk: false });
  assert.equal(judgeRepair({ marker: parseRepairReceipt(body), headSha: SHA_B, derived: { ...notGated, scope: derived.scope } }).currency, false);
});

test("a path-guard fail freezes the batch and the receipt quotes the verdict", () => {
  // Issue #880: the fold's checkpoint is a gate the facts carry, so a batch that
  // touches a protected path without its records derives the freeze route — the
  // fold never hand-picks it, and a marker that claims currency is not current.
  const pathGuard: PathGuardFacts = { verdict: "fail", reason: "approval-required", phase: "P7", freezeAfter: "P4", freeze: true, offenders: [], checked: 0 };
  const derived = derivedOf({ freeze: "path-guard", pathGuard });
  assert.equal(deriveRoute(derived), "PATH-PROTECTION-ROUTE");

  const body = renderRepairBody({
    sha: SHA_B, unit: "698-toy-unit", reviewed: SHA_A, scope: derived.scope,
    classKind: derived.classKind!, route: "PATH-PROTECTION-ROUTE", ac: derived.acHash,
    gate: derived.gateDigest, open: 0, pathGuard,
  });
  assert.match(body, /^- Path guard: `PATH-GUARD fail — approval-required` at `P7` · freeze-after `P4`$/m);
  const judged = judgeRepair({ marker: parseRepairReceipt(body), headSha: SHA_B, derived });
  assert.equal(judged.current, true, judged.reason);
  assert.equal(judged.currency, false, "a path-protection freeze grants nothing");
  assert.equal(judged.route, "PATH-PROTECTION-ROUTE");

  // Fail-closed in the other direction: a marker claiming merge currency over a
  // batch the facts freeze is not current, and the reason names the route.
  const currencyBody = renderRepairBody({
    sha: SHA_B, unit: "698-toy-unit", reviewed: SHA_A, scope: derived.scope,
    classKind: derived.classKind!, route: "RE-REVIEW-SKIPPED", ac: derived.acHash,
    gate: derived.gateDigest, open: 0, pathGuard,
  });
  const lying = judgeRepair({ marker: parseRepairReceipt(currencyBody), headSha: SHA_B, derived });
  assert.equal(lying.current, false);
  assert.match(lying.reason, /PATH-PROTECTION-ROUTE/);
});

test("a degraded checkpoint is quoted and never freezes", () => {
  // A unit with no `path-protection-plan@1` to enforce: the fold cannot author a
  // declaration a freeze would need, so the verdict is quoted and the batch
  // keeps its own route.
  const pathGuard: PathGuardFacts = { verdict: "fail", reason: "malformed-declaration", phase: "P1", freezeAfter: "n/a", freeze: false, offenders: [], checked: 0 };
  const derived = derivedOf({ pathGuard });
  assert.equal(deriveRoute(derived), "RE-REVIEW-SKIPPED");
  const body = renderRepairBody({
    sha: SHA_B, unit: "698-toy-unit", reviewed: SHA_A, scope: derived.scope,
    classKind: derived.classKind!, route: "RE-REVIEW-SKIPPED", ac: derived.acHash,
    gate: derived.gateDigest, open: 0, pathGuard,
  });
  assert.match(body, /^- Path guard: `PATH-GUARD fail — malformed-declaration` at `P1` · freeze-after `n\/a`$/m);
  assert.equal(judgeRepair({ marker: parseRepairReceipt(body), headSha: SHA_B, derived }).currency, true);
});

test("an unchecked checkpoint is stated as n/a, never as a silent pass", () => {
  const derived = derivedOf({ pathGuard: { verdict: "n/a", reason: null, phase: null, freezeAfter: "n/a", freeze: false, offenders: [], checked: 0 } });
  const body = renderRepairBody({
    sha: SHA_B, unit: "698-toy-unit", reviewed: SHA_A, scope: derived.scope,
    classKind: derived.classKind!, route: "RE-REVIEW-SKIPPED", ac: derived.acHash,
    gate: derived.gateDigest, open: 0, pathGuard: derived.pathGuard,
  });
  assert.match(body, /^- Path guard: n\/a — .+$/m);
  assert.equal(judgeRepair({ marker: parseRepairReceipt(body), headSha: SHA_B, derived }).currency, true);
});

test("the newest marker wins and an absent one judges nothing", () => {
  const one = renderRepairBody({ sha: SHA_A, unit: "698-toy-unit", reviewed: SHA_A, scope: DIGEST, classKind: "ceremony", route: "RE-REVIEW-SKIPPED", ac: DIGEST, gate: DIGEST, open: 0 });
  const two = one.replace(`sha=${SHA_A}`, `sha=${SHA_B}`);
  assert.equal(latestRepairReceipt([{ body: one }, { body: two }])!.sha, SHA_B);
  assert.equal(latestRepairReceipt([{ body: "no marker here" }]), null);
});

test("emit refuses a head it cannot read and posts no commit", () => {
  const cwd = mkdtempSync(join(tmpdir(), "repair-emit-"));
  try {
    const git = (...args: string[]) => spawnSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.test", ...args], { cwd, encoding: "utf8" });
    git("init", "-q");
    mkdirSync(join(cwd, "docs", "features", "698-toy-unit"), { recursive: true });
    writeFileSync(join(cwd, "docs", "features", "698-toy-unit", "SPEC.md"), "# 698 — toy\n");
    git("add", "-A");
    git("commit", "-qm", "base");
    const head = git("rev-parse", "HEAD").stdout.trim();
    const refusal = run(cwd, "emit", "--unit", "698-toy-unit", "--reviewed", "0".repeat(40), "--dry-run");
    assert.equal(refusal.code, 1);
    assert.match(refusal.stderr, /reviewed|ancestor|sha/i);
    const untouched = git("rev-parse", "HEAD").stdout.trim();
    assert.equal(untouched, head);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

test("emit posts one typed marker per verdict at the head", () => {
  // Issue #698 AC4: every route verdict carries exactly one typed marker, and
  // the marker is bound to the head the command derives — never a hand-pinned
  // sha. The pure loop covers the closed verdict set; the command leg proves
  // emit itself prints one marker at the repository's real HEAD.
  const cwd = mkdtempSync(join(tmpdir(), "repair-emit-verdict-"));
  try {
    const git = (...args: string[]) => spawnSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.test", "-c", "commit.gpgsign=false", ...args], { cwd, encoding: "utf8" });
    const commit = (message: string): string => {
      git("add", "-A", "--", ".");
      const done = git("commit", "-qm", message);
      assert.equal(done.status, 0, done.stderr);
      return git("rev-parse", "HEAD").stdout.trim();
    };
    git("init", "-q", "-b", "main");
    mkdirSync(join(cwd, "docs", "features", "698-toy-unit"), { recursive: true });
    const specPath = join(cwd, "docs", "features", "698-toy-unit", "SPEC.md");
    writeFileSync(specPath, [
      "# 698 — toy",
      "",
      "## Findings",
      "",
      "| id | S# / file:line | axis | severity | impact | class | route |",
      "|---|---|---|---|---|---|---|",
      "",
      "## Log",
      "",
    ].join("\n"));
    const reviewedSha = commit("docs: cut the toy unit");
    writeFileSync(specPath, readFileSync(specPath, "utf8").replace("## Log\n", "## Log\n\n- **F1** — 2026-11-25, folded the ceremony row.\n"));
    const headSha = commit("docs: fold bookkeeping");

    for (const route of REPAIR_ROUTES) {
      const body = renderRepairBody({
        sha: headSha, unit: "698-toy-unit", reviewed: reviewedSha, scope: DIGEST,
        classKind: "ceremony", route, ac: DIGEST, gate: DIGEST, open: 0,
      });
      const markers = body.match(/<!-- fold-findings:repair /gu) ?? [];
      assert.equal(markers.length, 1, `${route}: exactly one marker`);
      const parsed = parseRepairReceipt(body)!;
      assert.equal(parsed.sha, headSha, route);
      assert.equal(parsed.route, route, route);
    }

    const emitted = run(cwd, "emit", "--unit", "698-toy-unit", "--reviewed", reviewedSha, "--dry-run");
    assert.equal(emitted.code, 0, emitted.stderr);
    const markers = emitted.stdout.match(/<!-- fold-findings:repair [^>]*-->/gu) ?? [];
    assert.equal(markers.length, 1, `emit printed ${markers.length} markers`);
    const parsed = parseRepairReceipt(markers[0])!;
    assert.equal(parsed.sha, headSha, "the marker binds to the command's HEAD");
    assert.equal(parsed.unit, "698-toy-unit");
    assert.equal(parsed.reviewed, reviewedSha);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

test("the facts re-derive end to end: ceremony repair is currency, a source delta is not", async () => {
  const { sectionText } = await import("../src/runner/unit-doc-phases.ts");
  const { buildManifest, assembleReceipt, GATE_RECEIPT_PATH } = await import("../src/gate-receipt/index.ts");
  const { collectRepairFacts } = await import("../src/repair-receipt/index.ts");
  const crypto = await import("node:crypto");

  const cwd = mkdtempSync(join(tmpdir(), "repair-facts-"));
  try {
    const git = (...args: string[]) => spawnSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.test", "-c", "commit.gpgsign=false", ...args], { cwd, encoding: "utf8" });
    const commit = (message: string): string => {
      git("add", "-A", "--", ".");
      const done = git("commit", "-qm", message);
      assert.equal(done.status, 0, done.stderr);
      return git("rev-parse", "HEAD").stdout.trim();
    };
    git("init", "-q", "-b", "main");
    mkdirSync(join(cwd, "docs/features/698-toy-unit"), { recursive: true });
    const specPath = join(cwd, "docs/features/698-toy-unit/SPEC.md");
    writeFileSync(specPath, [
      "---",
      "ac-hash: placeholder",
      "---",
      "",
      "# 698 — toy",
      "",
      "## Acceptance criteria",
      "",
      "1. the toy answers.",
      "",
      "## Findings",
      "",
      "| id | S# / file:line | axis | severity | impact | class | route |",
      "|---|---|---|---|---|---|---|",
      "",
      "## Log",
      "",
    ].join("\n"));
    const acceptanceHash = crypto.createHash("sha256").update(sectionText(readFileSync(specPath, "utf8"), "Acceptance criteria")!).digest("hex");
    writeFileSync(specPath, readFileSync(specPath, "utf8").replace("ac-hash: placeholder", `ac-hash: ${acceptanceHash}`));
    const base = commit("base");

    // The project gate ran green at the reviewed head and left its receipt.
    mkdirSync(join(cwd, ".agentic-workflow/gate"), { recursive: true });
    const receipt = await assembleReceipt({
      root: cwd,
      entries: await buildManifest(cwd),
      argv: ["toy-gate"],
      headSha: base,
      now: "2026-11-24T00:00:00.000Z",
      logRef: ".agentic-workflow/gate/gate-receipt.log",
      exitCode: 0,
      durationMs: 1,
      result: { schema: "local-gate-result@1", steps: [{ id: "toy", status: "passed", exit_code: 0, duration_ms: 1 }] },
    });
    writeFileSync(join(cwd, GATE_RECEIPT_PATH), JSON.stringify(receipt));

    // The fold's bookkeeping: the unit doc's log gains a line, nothing else.
    writeFileSync(specPath, readFileSync(specPath, "utf8").replace("## Log\n", "## Log\n\n- **F1** — 2026-11-24, folded the ceremony row.\n"));
    const head = commit("docs: fold bookkeeping");
    const facts = await collectRepairFacts({ root: cwd, unit: "698-toy-unit", reviewed: base, head });
    assert.equal(facts.derived.classKind, "ceremony");
    assert.equal(facts.derived.acMatch, true);
    assert.equal(facts.derived.openBlocking, 0);
    assert.equal(facts.gate.status, "stale", "the gate receipt predates the bookkeeping commit");
    assert.equal(facts.derived.gateOk, true, "stale only over ceremony bookkeeping is still gate evidence");
    const route = deriveRoute(facts.derived);
    assert.equal(route, "RE-REVIEW-SKIPPED");
    const body = renderRepairBody({
      sha: head, unit: "698-toy-unit", reviewed: base, scope: facts.derived.scope,
      classKind: facts.derived.classKind, route, ac: facts.derived.acHash, gate: facts.derived.gateDigest, open: 0,
    });
    const judged = judgeRepair({ marker: parseRepairReceipt(body), headSha: head, derived: facts.derived });
    assert.equal(judged.currency, true, judged.reason);

    // A source-bearing commit is not provably ceremony, so it grants nothing.
    mkdirSync(join(cwd, "src"), { recursive: true });
    writeFileSync(join(cwd, "src", "core.mjs"), "export const toy = 1;\n");
    const sourceHead = commit("feat: a real change");
    const sourceFacts = await collectRepairFacts({ root: cwd, unit: "698-toy-unit", reviewed: base, head: sourceHead });
    assert.equal(sourceFacts.derived.classKind, null);
    assert.equal(deriveRoute(sourceFacts.derived), "RE-REVIEW-REQUIRED");
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

test("the facts derive the path checkpoint at the unit's last declared phase (issue #880)", async () => {
  const { collectRepairFacts } = await import("../src/repair-receipt/index.ts");
  const { sectionText } = await import("../src/runner/unit-doc-phases.ts");
  const { buildManifest, assembleReceipt, GATE_RECEIPT_PATH } = await import("../src/gate-receipt/index.ts");
  const crypto = await import("node:crypto");

  const cwd = mkdtempSync(join(tmpdir(), "repair-guard-"));
  try {
    const git = (...args: string[]) => spawnSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.test", "-c", "commit.gpgsign=false", ...args], { cwd, encoding: "utf8" });
    const commit = (message: string): string => {
      git("add", "-A", "--", ".");
      const done = git("commit", "-qm", message);
      assert.equal(done.status, 0, done.stderr);
      return git("rev-parse", "HEAD").stdout.trim();
    };
    git("init", "-q", "-b", "main");
    mkdirSync(join(cwd, "docs/fix/880-toy-unit"), { recursive: true });
    const specPath = join(cwd, "docs/fix/880-toy-unit/SPEC.md");
    writeFileSync(specPath, [
      "---",
      "ac-hash: placeholder",
      "---",
      "",
      "# 880 — toy",
      "",
      "## Acceptance criteria",
      "",
      "1. the toy answers.",
      "",
      "## Tasks",
      "",
      "- P1 — one step",
      "  (Implements: S1)",
      "- P7 — the last step",
      "  (Implements: S1)",
      "",
      "```text",
      "path-protection-plan@1",
      "freeze-after: P4",
      "kind | path | justification",
      "created | packages/toy/test/*.test.mjs | the unit's own suite",
      "```",
      "",
      "## Findings",
      "",
      "| id | S# / file:line | axis | severity | impact | class | route |",
      "|---|---|---|---|---|---|---|",
      "",
      "## Log",
      "",
    ].join("\n"));
    const acceptanceHash = crypto.createHash("sha256").update(sectionText(readFileSync(specPath, "utf8"), "Acceptance criteria")!).digest("hex");
    writeFileSync(specPath, readFileSync(specPath, "utf8").replace("ac-hash: placeholder", `ac-hash: ${acceptanceHash}`));
    mkdirSync(join(cwd, "packages/toy/test"), { recursive: true });
    writeFileSync(join(cwd, "packages/toy/test/case.test.mjs"), "test('a', () => {});\n");
    const reviewed = commit("cut the toy unit");

    // The group's repair touches the protected suite, and the fold commits it.
    writeFileSync(join(cwd, "packages/toy/test/case.test.mjs"), "test('a', () => { assert; });\n");
    const head = commit("test: fold the review's assertion");

    const facts = await collectRepairFacts({ root: cwd, unit: "880-toy-unit", reviewed, head });
    assert.equal(facts.derived.pathGuard.phase, "P7", "the guard runs at the unit doc's last declared phase");
    assert.equal(facts.derived.pathGuard.verdict, "fail");
    assert.equal(facts.derived.pathGuard.reason, "protected-modification", "neither the fold's row nor the owner's exists yet");
    assert.equal(facts.derived.pathGuard.freeze, true);
    assert.equal(facts.derived.freeze, "path-guard");
    assert.equal(deriveRoute(facts.derived), "PATH-PROTECTION-ROUTE");

    // The fold's own justification row lifts it to the owner's decision, and only
    // the owner's `approval` row passes — the fold never authored one.
    writeFileSync(join(cwd, "docs/fix/880-toy-unit/decisions.md"), [
      "```text",
      "path-protection-records@1",
      "kind | paths | phase | date | authority | justification",
      "justification | packages/toy/test/case.test.mjs | P7 | 2026-12-08 | execute-phase | the review's assertion is repaired in place",
      "approval | packages/toy/test/case.test.mjs | P7 | 2026-12-08 | human-owner | owner's answer to ask deadbeef: approve the fold",
      "```",
      "",
    ].join("\n"));
    const approvedHead = commit("docs: record the batch's protected edit");
    const approved = await collectRepairFacts({ root: cwd, unit: "880-toy-unit", reviewed, head: approvedHead });
    assert.equal(approved.derived.pathGuard.verdict, "pass");
    assert.equal(approved.derived.pathGuard.reason, "approved");
    assert.equal(approved.derived.pathGuard.freeze, false);
    assert.equal(approved.derived.freeze, null);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
