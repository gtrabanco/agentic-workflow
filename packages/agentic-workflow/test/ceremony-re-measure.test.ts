#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/ceremony-re-measure/index.ts,packages/agentic-workflow/src/runner/ceremony-re-measure.mjs obligations=contract,failure-path,boundary

/**
 * ceremony-re-measure.test.mjs — the ceremony re-measure report's sibling suite
 * (issue #812 S1, decision D1).
 *
 * S1 asks for one owner-facing verdict candidate per ceremony piece (keep /
 * retune / drop) derived from the telemetry this repo already records, re-run
 * per model generation instead of the one-shot re-confirm the ceremony profile
 * shipped with. The report joins three existing stores:
 *
 *   telemetry rows   the session samples the sink already writes
 *                    (`docs/workflow/TIER_COST.md`, or the JSONL store)
 *   gate receipts    `gate-receipt@1` documents the machine gate wrote
 *   profile costs    the `ceremony-profile@1` block's per-piece declarations
 *
 * The refusals and the honesty rules, one case each:
 *
 *   pieces            every published ceremony piece answers one verdict cell —
 *                     a candidate (`keep` / `retune` / `drop`), else the literal
 *                     `not-measured`; no piece is ever omitted
 *   not-measured      a piece without a measured cost answer reports
 *                     `not-measured` — never a guessed verdict, never a silent
 *                     zero
 *   cadence           the cadence key is the model-generation change: the
 *                     report names the model generation it measured and the one
 *                     the previous run recorded, and says `due` when they differ
 *   advisory-only     the report decides no verdict; it emits candidates and
 *                     the owner verdicts are dated decisions elsewhere
 *   no-source         a project with no telemetry store and no receipts is
 *                     refused by name (exit 2), never answered with an empty
 *                     report that reads as "no cost"
 *   json              `--json` prints the `ceremony-re-measure@1` envelope
 *
 * The corpus is a throwaway project (`mktemp -d`) holding a ledger, a receipt
 * tree and a guide — never the repository's own telemetry, so a case answers
 * the same on the next session.
 *
 * Red-first: the module this suite imports does not exist until P10 lands.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { CEREMONY_PROFILE_PIECES } from "@gtrabanco/agentic-workflow-schema";

import { tempRoot } from "../../../scripts/temp-root.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BIN = path.join(HERE, "..", "bin", "agentic-workflow.ts");
const COMMAND = "ceremony-re-measure";

let report: typeof import("../src/ceremony-re-measure/index.ts");
try {
  report = await import("../src/ceremony-re-measure/index.ts");
} catch (error) {
  assert.fail(`the report module must exist at packages/agentic-workflow/src/ceremony-re-measure/index.ts (${(error as Error).message})`);
}
const { CONTRACT, VERDICT_CANDIDATES, run } = report;

/** One published telemetry sample, every field named, with overrides per case. */
function sample(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    unit: "812-review-system-fold",
    phase: "execute-phase",
    version: "5.0.3",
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
    observed: "2026-12-17",
    source: "pi:session=abc",
    provider: "nan",
    pr: 812,
    issue: 812,
    title: "ceremony re-measure",
    started_at: "2026-12-17T09:00:00Z",
    ended_at: "2026-12-17T10:00:00Z",
    duration_ms: 3_600_000,
    subcommands: "execute-phase",
    skills: "execute-phase",
    tools: "bash,edit",
    mcps: "serena",
    ...overrides,
  };
}

/** A `ceremony-profile@1` block inside a guide's `## Project charter` section. */
function guideWithProfile(profileLines: string[]): string {
  return [
    "# Guide",
    "",
    "## Project charter",
    "",
    "```text",
    "ceremony-profile@1",
    ...profileLines,
    "```",
    "",
  ].join("\n");
}

/** A minimal `tier-cost@3` ledger carrying one sample row. */
function ledgerWith(rows: Record<string, unknown>[]): string {
  const columns = ["unit", "phase", "version", "model", "changed_paths", "tokens", "turns", "input_tokens", "output_tokens", "cache_read_tokens", "cache_write_tokens", "reasoning_tokens", "model_ms", "tool_ms", "observed", "source", "provider", "pr", "issue", "title", "started_at", "ended_at", "duration_ms", "subcommands", "skills", "tools", "mcps"];
  const header = `| ${columns.join(" | ")} |`;
  const divider = `|${columns.map(() => "---").join("|")}|`;
  const body = rows.map((row) => `| ${columns.map((column) => (row[column] === null ? "null" : String(row[column]))).join(" | ")} |`);
  return [
    "# TIER_COST — fixture",
    "",
    "```text",
    "tier-cost@3",
    "column | shape | what it holds",
    ...columns.map((column) => `${column} | \`<cell>\` | ${column}`),
    "```",
    "",
    header,
    divider,
    ...body,
    "",
  ].join("\n");
}

/** The gate receipt home, relative to a project root (the producer's own path). */
const GATE_RECEIPT_HOME = ".agentic-workflow/gate/gate-receipt.json";

/** A valid `gate-receipt@1` document, written where the gate receipt reader looks. */
function gateReceipt(root: string, name: string, overrides: Record<string, unknown> = {}): string {
  const document = {
    contract: "agentic-workflow/gate-receipt",
    version: 1,
    schema: "gate-receipt@1",
    verdict: "pass",
    degraded: [],
    provenance: { head_sha: "a".repeat(40), generated_at: "2026-12-17T10:00:00Z", gate_command: ["bun", "scripts/local-gate.mjs"] },
    manifest: { digest: "b".repeat(64), entries: [] },
    gate: { exit_code: 0, duration_ms: 1234, log_ref: "docs/workflow/gate.log" },
    checks: [{ id: "root-suite", status: "passed", exit_code: 0, duration_ms: 1234, fragments: [] }],
    ...overrides,
  };
  const file = name === "" ? path.join(root, GATE_RECEIPT_HOME) : path.join(root, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(document, null, 2)}\n`);
  return file;
}

/** Build a throwaway project tree: a guide, a ledger, an optional receipt tree. */
function project({
  guide,
  ledger,
  receipts = [],
}: { guide?: string; ledger?: string; receipts?: { name?: string; overrides?: Record<string, unknown> }[] } = {}): string {
  const root = tempRoot("re-measure");
  if (guide !== undefined) fs.writeFileSync(path.join(root, "AGENTS.md"), guide);
  if (ledger !== undefined) {
    fs.mkdirSync(path.join(root, "docs", "workflow"), { recursive: true });
    fs.writeFileSync(path.join(root, "docs", "workflow", "TIER_COST.md"), ledger);
  }
  for (const receipt of receipts) gateReceipt(root, receipt.name ?? "", receipt.overrides ?? {});
  return root;
}

const runCli = (args: string[], root: string) => spawnSync(process.execPath, [BIN, COMMAND, ...args, "--root", root], { encoding: "utf8" });

// ---------------------------------------------------------------------------
// Contract
// ---------------------------------------------------------------------------

test("the report publishes its contract and the three verdict candidates", () => {
  assert.equal(CONTRACT, "ceremony-re-measure@1");
  assert.deepEqual([...VERDICT_CANDIDATES].sort(), ["drop", "keep", "retune"]);
  assert.deepEqual(typeof run, "function");
});

test("every published ceremony piece answers one verdict cell — a candidate or not-measured, never omitted", () => {
  const root = project({
    guide: guideWithProfile(["docs-step: paid", "captures: discarded", "review-passes: code, verify", "publish-gate: paid", "test-policy: paid"]),
    ledger: ledgerWith([sample()]),
    receipts: [{ name: "" }],
  });
  try {
    const answer = run({ root });
    assert.ok(Array.isArray(answer.pieces), "the answer carries a pieces table");
    const named = answer.pieces.map((piece) => piece.piece);
    assert.deepEqual([...named].sort(), [...CEREMONY_PROFILE_PIECES].sort(), "every published piece answers exactly one cell");
    for (const piece of answer.pieces) {
      assert.ok(
        [...VERDICT_CANDIDATES, "not-measured"].includes(piece.verdict),
        `${piece.piece} answers a published candidate or not-measured (got ${JSON.stringify(piece.verdict)})`,
      );
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("a piece whose cost the telemetry cannot measure is reported not-measured, never guessed", () => {
  // A telemetry row whose phase is not a ceremony piece's own: no piece answers
  // from it, and there is no receipt, so every piece is unmeasurable.
  const root = project({
    guide: guideWithProfile(["docs-step: paid", "captures: discarded", "review-passes: code", "publish-gate: paid", "test-policy: paid"]),
    ledger: ledgerWith([sample({ phase: "unit-lane" })]),
  });
  try {
    const answer = run({ root });
    for (const piece of answer.pieces) {
      assert.equal(piece.verdict, "not-measured", `${piece.piece} has no measured cost and must answer not-measured`);
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("an absent ceremony profile reports full ceremony and every piece reflects the default", () => {
  const root = project({ guide: "# Guide\n\n## Project charter\n\nno profile here\n", ledger: ledgerWith([sample()]) });
  try {
    const answer = run({ root });
    assert.equal(answer.profile.declared, false, "an absent block reads as no profile declared");
    assert.equal(answer.pieces.length, CEREMONY_PROFILE_PIECES.length);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------------------
// Cadence
// ---------------------------------------------------------------------------

test("the cadence key is the model generation it measured, not wall time", () => {
  const root = project({ guide: guideWithProfile(["docs-step: paid"]), ledger: ledgerWith([sample({ model: "glm5.3-flash" })]) });
  try {
    const answer = run({ root });
    assert.equal(answer.cadence.key, "glm5.3-flash");
    assert.equal(answer.cadence.kind, "model-generation");
    assert.ok(["due", "current"].includes(answer.cadence.status));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("a model-generation change since the recorded previous run reads due, the same generation current", () => {
  const root = project({ guide: guideWithProfile(["docs-step: paid"]), ledger: ledgerWith([sample({ model: "new-model" })]) });
  try {
    const due = run({ root, previous: { cadence: { key: "old-model" } } });
    assert.equal(due.cadence.status, "due", "a different model generation re-runs the report");
    const same = run({ root, previous: { cadence: { key: "new-model" } } });
    assert.equal(same.cadence.status, "current", "the same generation is already measured");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------------------
// Advisory-only
// ---------------------------------------------------------------------------

test("the report decides nothing: candidates are advisory, owner verdicts are dated elsewhere", () => {
  const root = project({
    guide: guideWithProfile(["docs-step: paid", "review-passes: code"]),
    ledger: ledgerWith([sample()]),
    receipts: [{ name: "" }],
  });
  try {
    const answer = run({ root });
    assert.equal(answer.advisory_only, true, "the envelope states the report is advisory only");
    assert.equal(typeof (answer as unknown as Record<string, unknown>).owner_verdict, "undefined", "a report never owns a verdict");
    assert.equal(answer.pieces.some((piece) => "owner_verdict" in piece), false, "no piece carries an owner verdict");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------------------
// Failure paths
// ---------------------------------------------------------------------------

test("a project with no telemetry store and no receipts is refused by name (exit 2), never answered empty", () => {
  const root = project({ guide: guideWithProfile(["docs-step: paid"]) });
  try {
    const result = runCli([], root);
    assert.equal(result.status, 2, "no measurable source is a refusal, not a vacuous pass");
    assert.match(result.stderr, /no-source/, "the refusal names what is missing");
    assert.doesNotMatch(result.stdout, /verdict: keep/, "no candidate is invented for a refused project");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("a missing guide is refused by name (exit 2), never answered with a guessed profile", () => {
  const root = project({ ledger: ledgerWith([sample()]) });
  try {
    const result = runCli([], root);
    assert.equal(result.status, 2);
    assert.match(result.stderr, /guide|AGENTS\.md/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------------------
// CLI surface
// ---------------------------------------------------------------------------

test("--json prints the ceremony-re-measure@1 envelope with the same pieces", () => {
  const root = project({
    guide: guideWithProfile(["docs-step: paid", "review-passes: code"]),
    ledger: ledgerWith([sample()]),
    receipts: [{ name: "" }],
  });
  try {
    const result = runCli(["--json"], root);
    assert.equal(result.status, 0, result.stderr);
    const payload = JSON.parse(result.stdout) as Record<string, unknown>;
    assert.equal(payload.contract, CONTRACT);
    assert.equal(payload.measured, true, "telemetry rows are present, so the envelope says something was measured");
    assert.ok(Array.isArray(payload.pieces) && payload.pieces.length === CEREMONY_PROFILE_PIECES.length);
    const cadence = payload.cadence as { kind?: string } | undefined;
    assert.ok(cadence && cadence.kind === "model-generation");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("the fixed block prints every piece with its verdict cell", () => {
  const root = project({
    guide: guideWithProfile(["docs-step: paid", "review-passes: code"]),
    ledger: ledgerWith([sample()]),
    receipts: [{ name: "" }],
  });
  try {
    const result = runCli([], root);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /^ceremony-re-measure — /);
    for (const piece of CEREMONY_PROFILE_PIECES) {
      assert.match(result.stdout, new RegExp(`${piece}.*(keep|retune|drop|not-measured)`), `the block names ${piece} with its verdict cell`);
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
