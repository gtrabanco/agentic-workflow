#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/runner/ceremony/review.ts,packages/agentic-workflow/src/runner/catalog.json obligations=contract,failure-path,boundary

/**
 * review.topology.test.mjs — the machine half of unit 823: the review's session
 * topology is a function of the unit's recorded risk tier, declared in
 * `catalog.json` and answered by one reader.
 *
 * The pins, in acceptance-criteria order:
 *
 *   - AC-S2/3 — a `standard`-tier unit answers `mode: fused-inline`, the
 *     applicable finder axes share ONE session, and the synthesized table's
 *     shape is untouched (the receipt says nothing about the table, because the
 *     fusion is session composition and only that).
 *   - AC-S4 — a `high`-tier unit answers `mode: isolated`, exactly as before
 *     this unit, and `--adversarial N` is isolated at every tier; the receipt
 *     carries that as its own field, so no reader infers it.
 *   - AC-S10 — the `verify` axis is the one the fused session leaves out
 *     (owner answer 2026-12-08), named in `isolated_axes` rather than assumed.
 *   - AC-S9 — the mapping is machine config with exactly one reader; a
 *     present-but-malformed declaration fails closed, a missing one keeps
 *     today's topology instead of inventing a fused default.
 *   - AC-S7/O4 — a unit with no recorded tier is byte-identical to the base
 *     behaviour (isolated), so nothing widened silently for a legacy unit.
 *
 * Every case runs the shipped bin against a throwaway repository, because that
 * is how a target project runs it; the catalog cases re-point
 * `REVIEW_TOPOLOGY_CATALOG` at a copy so the tracked bytes are never mutated.
 */

import { test } from "node:test";
import type { TestContext } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const BIN = fileURLToPath(new URL("../bin/agentic-workflow.ts", import.meta.url));
const TRACKED_CATALOG = fileURLToPath(new URL("../src/runner/catalog.json", import.meta.url));

/** The contract id the receipt answers, and the modes the catalog may declare. */
const CONTRACT = "review-topology@1";
const MODES = Object.freeze(["none", "fused-inline", "isolated"]);

/**
 * A throwaway project carrying one fix unit whose `## Risk tier` block carries
 * `tier` (or no block at all when `tier` is `null`).
 */
interface MakeRepoOptions { rawTierBlock?: string }

function makeRepo(t: TestContext, tier: string | null = "standard", { rawTierBlock }: MakeRepoOptions = {}): string {
  const root = mkdtempSync(join(tmpdir(), "review-topology-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "docs/fix/77-toy"), { recursive: true });
  const tierBlock = tier === null
    ? []
    : [rawTierBlock ?? `## Risk tier\n\n- **Tier** — \`${tier}\`\n- **Task Size** — Understood + contained risk + resumable-from-diff\n`];
  writeFileSync(join(root, "docs/fix/77-toy/SPEC.md"), [
    "# fix/77-toy",
    "",
    "## Acceptance criteria",
    "",
    "- AC1 — the toy answers.",
    "",
    ...tierBlock,
  ].join("\n"));
  return root;
}

/** A throwaway copy of the tracked catalog, mutated by `mutate`, with its path. */
function catalogCopy(t: TestContext, mutate: (value: any) => void): string {
  const root = mkdtempSync(join(tmpdir(), "review-topology-catalog-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const catalog = JSON.parse(readFileSync(TRACKED_CATALOG, "utf8"));
  mutate(catalog);
  const copy = join(root, "catalog.json");
  writeFileSync(copy, JSON.stringify(catalog, null, 2));
  return copy;
}

/** Run one ceremony operation in `root`; returns { code, json, stdout, stderr }. */
interface CeremonyResult { code: number; stdout: string; json: any; stderr: string }

function ceremony(root: string, ...args: string[]): CeremonyResult {
  try {
    const stdout = execFileSync(process.execPath, [BIN, "ceremony", ...args], { cwd: root, encoding: "utf8" });
    return { code: 0, stdout, json: safe(stdout), stderr: "" };
  } catch (error) {
    const e = error as { status?: number; stdout?: string; stderr?: string };
    return { code: e.status ?? 1, stdout: e.stdout ?? "", json: safe(e.stdout ?? ""), stderr: e.stderr ?? "" };
  }
}

/** The same run with the catalog re-pointed at a copy. */
function ceremonyWithCatalog(root: string, catalogPath: string, ...args: string[]): CeremonyResult {
  try {
    const stdout = execFileSync(process.execPath, [BIN, "ceremony", ...args], {
      cwd: root,
      encoding: "utf8",
      env: { ...process.env, REVIEW_TOPOLOGY_CATALOG: catalogPath },
    });
    return { code: 0, stdout, json: safe(stdout), stderr: "" };
  } catch (error) {
    const e = error as { status?: number; stdout?: string; stderr?: string };
    return { code: e.status ?? 1, stdout: e.stdout ?? "", json: safe(e.stdout ?? ""), stderr: e.stderr ?? "" };
  }
}

const safe = (text: string): any => { try { return JSON.parse(text); } catch { return null; } };

/** Every receipt answers the contract and a published mode, whatever the tier. */
function assertReceipt(receipt: any): void {
  assert.equal(receipt.contract, CONTRACT, "the receipt names its contract");
  assert.ok(MODES.includes(receipt.mode), `mode ${receipt.mode} is one of ${MODES.join(" | ")}`);
  assert.equal(typeof receipt.reason, "string");
  assert.ok(receipt.reason.length > 0, "a topology always says why it answered what it answered");
  assert.equal(receipt.adversarial_mode, "isolated", "the adversarial route is isolated at every tier");
  assert.ok(Array.isArray(receipt.isolated_axes), "isolated_axes is always a list, never absent");
}

// ===========================================================================
// The catalog's declaration (tracked bytes)
// ===========================================================================

test("declaration: catalog.json declares the review topology beside the fusion graph", () => {
  // justifies: contract — the per-tier session topology is machine config a
  // reader resolves offline, never a sentence a model interprets per run.
  const catalog = JSON.parse(readFileSync(TRACKED_CATALOG, "utf8"));
  const topology = catalog.reviewTopology;
  assert.ok(topology, "catalog must declare reviewTopology");
  assert.equal(topology.schemaVersion, 1);
  assert.equal(topology.contract, CONTRACT);
  assert.equal(topology.adversarial, "isolated", "the adversarial route is declared, never inferred");

  const tiers = Object.keys(topology.tiers).sort();
  assert.deepEqual(tiers, ["high", "passive", "standard"], "one row per published risk tier");

  for (const [tier, entry] of Object.entries(topology.tiers)) {
    const row = entry as { mode?: unknown; fused_session?: unknown; isolated_axes?: unknown };
    assert.ok(MODES.includes(row.mode as string), `${tier}: mode ${String(row.mode)} is published`);
    assert.equal(typeof row.fused_session, "boolean", `${tier}: fused_session is a boolean`);
    assert.ok(Array.isArray(row.isolated_axes), `${tier}: isolated_axes is a list`);
  }

  assert.equal(topology.tiers.standard.mode, "fused-inline", "standard is the fused default");
  assert.equal(topology.tiers.standard.fused_session, true);
  assert.deepEqual(topology.tiers.standard.isolated_axes, ["review-verify"], "the verify pass keeps its own session (owner answer 2026-12-08)");
  assert.equal(topology.tiers.high.mode, "isolated", "high keeps today's isolated passes");
  assert.equal(topology.tiers.high.fused_session, false);
  assert.equal(topology.tiers.passive.mode, "none", "passive owes no review at all");

  // The catalog's earlier keys did not move: the declaration is appended, and
  // the closed step order the other consumers read is untouched.
  assert.deepEqual(catalog.steps, ["research", "design", "plan", "implement", "tests", "evidence", "review", "docs", "release"]);
  assert.deepEqual(catalog.activityFusion.steps, ["design", "plan"], "the design/plan fusion is unchanged");
});

// ===========================================================================
// The receipt, per tier
// ===========================================================================

test("standard: one fused finder session, and the verify axis outside it (AC-S2/3, AC-S10)", (t) => {
  // justifies: contract — a standard-tier unit's review pays one finder session
  // plus one verify session instead of one session per applicable axis.
  const receipt = ceremony(makeRepo(t, "standard"), "review", "topology", "77-toy");
  assert.equal(receipt.code, 0, receipt.stderr);
  assertReceipt(receipt.json);
  assert.equal(receipt.json.tier, "standard");
  assert.equal(receipt.json.mode, "fused-inline");
  assert.equal(receipt.json.fused_session, true);
  assert.deepEqual(receipt.json.isolated_axes, ["review-verify"], "review-verify is the one pass the fused session leaves out");
  assert.equal(receipt.json.unit, "77-toy");
});

test("high: the isolated passes stand, exactly as before the fusion (AC-S4)", (t) => {
  // justifies: contract — a high-tier unit keeps one context-clean run per
  // applicable pass; the fusion never reaches the tier that owes the full review.
  const receipt = ceremony(makeRepo(t, "high"), "review", "topology", "77-toy");
  assert.equal(receipt.code, 0, receipt.stderr);
  assertReceipt(receipt.json);
  assert.equal(receipt.json.tier, "high");
  assert.equal(receipt.json.mode, "isolated");
  assert.equal(receipt.json.fused_session, false);
  assert.deepEqual(receipt.json.isolated_axes, [], "every axis is isolated already, so none is named apart");
});

test("passive: a passive tier owes no review session at all (AC-S4)", (t) => {
  // justifies: boundary — the tier that owes no review must not answer a fused
  // session either, or the cheapest tier would start paying for one.
  const receipt = ceremony(makeRepo(t, "passive"), "review", "topology", "77-toy");
  assert.equal(receipt.code, 0, receipt.stderr);
  assertReceipt(receipt.json);
  assert.equal(receipt.json.tier, "passive");
  assert.equal(receipt.json.mode, "none");
  assert.equal(receipt.json.fused_session, false);
});

// ===========================================================================
// The compatibility invariants (base behaviour preserved)
// ===========================================================================

test("no recorded tier: today's isolated topology, with the missing assessment named (AC-S7, O4)", (t) => {
  // justifies: failure-path — a unit drafted before the tier was recorded must
  // not silently gain (or lose) a fusion; the receipt says the input was missing.
  const receipt = ceremony(makeRepo(t, null), "review", "topology", "77-toy");
  assert.equal(receipt.code, 0, receipt.stderr);
  assertReceipt(receipt.json);
  assert.equal(receipt.json.tier, null);
  assert.equal(receipt.json.mode, "isolated");
  assert.deepEqual(receipt.json.assessment, { input: "risk-tier", state: "missing" });
});

test("an unparseable tier block answers isolated and reports the failed assessment (AC-S7, O4)", (t) => {
  // justifies: failure-path — a `## Risk tier` section whose block does not
  // parse is a reported degrade, never a fused default inferred from a heading.
  const repo = makeRepo(t, "x", { rawTierBlock: "## Risk tier\n\nnothing usable here\n" });
  const receipt = ceremony(repo, "review", "topology", "77-toy");
  assert.equal(receipt.code, 0, receipt.stderr);
  assertReceipt(receipt.json);
  assert.equal(receipt.json.mode, "isolated");
  assert.deepEqual(receipt.json.assessment, { input: "risk-tier", state: "failed" });
});

test("a catalog with no reviewTopology keeps today's isolated topology (AC-S9, O4)", (t) => {
  // justifies: failure-path — an older catalog re-pointed into a project must
  // not fuse: the absent declaration means today's behaviour, never a default.
  const catalog = catalogCopy(t, (value) => { delete value.reviewTopology; });
  const receipt = ceremonyWithCatalog(makeRepo(t, "standard"), catalog, "review", "topology", "77-toy");
  assert.equal(receipt.code, 0, receipt.stderr);
  assertReceipt(receipt.json);
  assert.equal(receipt.json.tier, "standard");
  assert.equal(receipt.json.mode, "isolated", "no declaration, no fusion");
  assert.match(receipt.json.reason, /reviewTopology/u, "the receipt names the absent declaration");
});

test("a malformed reviewTopology fails closed with a named receipt (AC-S9)", (t) => {
  // justifies: failure-path — a declared-but-wrong mapping is a defect the gate
  // must surface, never a silently ignored key that degrades to a guess.
  for (const mutate of [
    (value: any) => { value.reviewTopology.schemaVersion = 2; },
    (value: any) => { value.reviewTopology.tiers.standard.mode = "fused"; },
    (value: any) => { value.reviewTopology.tiers.standard.isolated_axes = "review-verify"; },
    (value: any) => { delete value.reviewTopology.tiers.high; },
    (value: any) => { value.reviewTopology.adversarial = "fused"; },
  ]) {
    const catalog = catalogCopy(t, mutate);
    const receipt = ceremonyWithCatalog(makeRepo(t, "standard"), catalog, "review", "topology", "77-toy");
    assert.equal(receipt.code, 2, `expected a ceremonial block, got ${receipt.code}: ${receipt.stdout}`);
    assert.equal(receipt.json.blocked, true);
    assert.equal(receipt.json.error, "review-topology-catalog-malformed");
  }
});

// ===========================================================================
// The op's own contract
// ===========================================================================

test("the op joins the review object's closed op set, and the usage class is unchanged (AC-S9)", (t) => {
  // justifies: boundary — the closed-world receipt is what stops a caller from
  // inventing a flag or a subcommand the shipped surface does not answer.
  const root = makeRepo(t, "standard");

  const unknownOp = ceremony(root, "review", "teleport");
  assert.equal(unknownOp.code, 1);
  assert.equal(unknownOp.json.error, "unknown-op");
  assert.ok(unknownOp.json.ops.includes("topology"), "the closed-world receipt names the new op");
  assert.ok(unknownOp.json.ops.includes("due"), "and keeps the ops it already carried");

  const noUnit = ceremony(root, "review", "topology");
  assert.equal(noUnit.code, 1);
  assert.equal(noUnit.json.error, "missing-unit");

  const unknownSlug = ceremony(root, "review", "topology", "99-absent");
  assert.equal(unknownSlug.code, 1);
  assert.equal(unknownSlug.json.error, "unknown-slug");

  const unknownFlag = ceremony(root, "review", "topology", "77-toy", "--ghost");
  assert.equal(unknownFlag.code, 1);
  assert.equal(unknownFlag.json.error, "unknown-flag");
});

test("the receipt is byte-stable across runs (AC-S9)", (t) => {
  // justifies: contract — a receipt a report quotes must not move between two
  // identical reads, or every consumer has to re-run it to be sure.
  const root = makeRepo(t, "standard");
  const first = ceremony(root, "review", "topology", "77-toy");
  const second = ceremony(root, "review", "topology", "77-toy");
  assert.equal(first.code, 0, first.stderr);
  assert.equal(first.stdout, second.stdout);
});

test("the topology and the due verdict read the tier through one reader (PE-002)", (t) => {
  // justifies: contract — two ops answering two questions about the same unit
  // must agree about its tier, or one of them owns a second parser.
  for (const tier of ["passive", "standard", "high"]) {
    const root = makeRepo(t, tier);
    const topology = ceremony(root, "review", "topology", "77-toy");
    const due = ceremony(root, "review", "due", "77-toy");
    assert.equal(topology.code, 0, topology.stderr);
    assert.equal(due.code, 0, due.stderr);
    assert.equal(topology.json.tier, due.json.tier, `both ops agree on the recorded \`${tier}\` tier`);
  }
});
