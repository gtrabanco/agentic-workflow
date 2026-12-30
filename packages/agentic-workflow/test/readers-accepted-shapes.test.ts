#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/staged-verification/index.ts,packages/agentic-workflow/src/relay/Packet.ts,packages/agentic-workflow/src/runner/unit-route.ts,packages/agentic-workflow/src/runner/unit-doc-phases.ts obligations=contract,failure-path,boundary

/**
 * readers-accepted-shapes.test.ts — the contract readers accept the shapes the
 * templates themselves emit (issue #1161, S4).
 *
 * The defect this suite pins (audit 2026-12-29, family A + §1.7 + §2.1): five
 * readers were written against one carrier and refuse the shape the current
 * templates emit, so a lawful unit stops at its own tooling. Each block below
 * names the reader and the shape it must now read.
 *
 *   a. staged-verification resolves acceptance from `## Specs` when
 *      `## Acceptance criteria` is absent (spec-by-reference units, the current
 *      fix template) — the plan builds instead of refusing with "declares no
 *      acceptance criteria", and the ac-hash semantics are recorded for both
 *      shapes: the fingerprint recomputes from the section it read.
 *   b. the ac-hash window is defined by section boundaries — an adjacent
 *      template section (`### Obligations` inside `## Acceptance criteria`)
 *      no longer silently changes the digest's meaning while a lawful insert
 *      still round-trips.
 *   c. relay-check normalizes a wrapped `Review:` line: a receipt the source
 *      wrapped across two physical lines reads as current, never as a trailing
 *      space that refuses a legitimate `Complete`.
 *   d. the fix-index reader accepts the template's row shape — the issue key is
 *      located by the table's own header width, never by a fixed first cell.
 *   e. `relay budget` degrades to a named `manifest-missing` advisory carrying
 *      the seeded default instead of a hard refusal, and the handover ceiling
 *      is calibrated from a measured handover (recorded in the manifest).
 *
 * Written red-first (IR4): the `## Specs` acceptance fallback, the boundary
 * `ac-hash` window, the wrapped-receipt normalization, the header-width key
 * locator and the budget advisory do not exist when this suite lands.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";

import { readAcceptanceCriteria, acceptanceInputsOf, buildPlan } from "../src/staged-verification/index.ts";
import { reviewStateOf } from "../src/relay/Packet.ts";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..", "..");
const BIN = path.join(ROOT, "packages", "agentic-workflow", "bin", "agentic-workflow.ts");
const CORPUS = path.join(HERE, "fixtures", "relay-packet");
const CATALOG = path.join(ROOT, "packages", "agentic-workflow", "src", "runner", "catalog.json");
const BUDGETS = path.join(ROOT, "docs", "workflow", "SKILL_CONTEXT_BUDGETS.json");
const ROUTE_FIXTURE = path.join(ROOT, "scripts", "fixtures", "unit-route");

const UNIT = "20-relay-unit";
const PACKET = `.agentic-workflow/relays/${UNIT}`;
const SHA = "0123456789abcdef0123456789abcdef01234567";

let scratch: string;

before(() => {
  scratch = fs.mkdtempSync(path.join(os.tmpdir(), "readers-accepted-shapes-"));
});

after(() => {
  fs.rmSync(scratch, { recursive: true, force: true });
});

let copies = 0;
const tree = (): string => {
  const dir = path.join(scratch, `tree-${++copies}`);
  fs.cpSync(CORPUS, dir, { recursive: true });
  return dir;
};

const write = (root: string, relative: string, body: string): void => {
  const target = path.join(root, relative);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, body);
};

const runRelay = (args: string[], { root = CORPUS, budgets = BUDGETS }: { root?: string; budgets?: string } = {}) =>
  spawnSync(process.execPath, [BIN, "relay", ...args], {
    encoding: "utf8",
    cwd: ROOT,
    env: { ...process.env, RELAY_PACKET_REPO: root, RELAY_PACKET_CATALOG: CATALOG, RELAY_PACKET_BUDGETS: budgets },
  });

const lineOf = (stdout: string, name: string): string | null => new RegExp(`^${name}: (.+)$`, "m").exec(stdout)?.[1] ?? null;

/* --------------------------------------------------- a. `## Specs` acceptance */

/** A spec-by-reference fix unit doc: `## Specs` numbered S1/S2, no `## Acceptance criteria`. */
const SPEC_BY_REFERENCE_DOC = [
  "---",
  "type: fix",
  "scope: small",
  "---",
  "",
  "# fix/99-toy-unit",
  "",
  "## Specs",
  "",
  "**S1 — the reader reads the specs section.**",
  "> the spec says S1 and S2 are the acceptance source",
  "",
  "**S2 — the plan builds.**",
  "> the plan is buildable from the spec-by-reference shape",
  "",
  "## Impact",
  "",
  "- callers: none",
  "",
  "## Tasks",
  "",
  "- P1 — the first phase",
  "  (validator: `bun test packages/toy/test/one.test.js` exits 0)",
  "  (Implements: S1)",
  "",
  "## Log",
  "",
].join("\n");

test("a. readAcceptanceCriteria falls back to `## Specs` when `## Acceptance criteria` is absent", () => {
  const criteria = readAcceptanceCriteria(SPEC_BY_REFERENCE_DOC);
  assert.deepEqual(criteria.map((row) => row.id), ["S1", "S2"], "the spec-by-reference shape's rows are the acceptance criteria");
  assert.match(criteria[0].text, /the reader reads the specs section/u);
});

test("a. a doc carrying `## Acceptance criteria` keeps the legacy read (dual-shape: never both)", () => {
  const legacy = [
    "# fix/99-toy-unit",
    "",
    "## Acceptance criteria",
    "",
    "- **AC1** — the frozen row",
    "",
    "## Specs",
    "",
    "**S1 — a requirement, never an acceptance criterion here.**",
    "> the spec quote",
    "",
  ].join("\n");
  const criteria = readAcceptanceCriteria(legacy);
  assert.deepEqual(criteria.map((row) => row.id), ["AC1"], "the legacy section owns the criteria when present");
});

test("a. acceptanceInputsOf keys the spec-by-reference rows and recomputes a stable fingerprint", () => {
  const inputs = acceptanceInputsOf(SPEC_BY_REFERENCE_DOC);
  assert.deepEqual(inputs.map((row) => row.id), ["S1", "S2"]);
  assert.match(inputs[0].blobSha256, /^[0-9a-f]{64}$/u);
  const again = acceptanceInputsOf(SPEC_BY_REFERENCE_DOC);
  assert.deepEqual(again, inputs, "the fingerprint input is deterministic");
});

test("a. buildPlan freezes a spec-by-reference unit instead of refusing with no acceptance criteria", async () => {
  const root = path.join(scratch, "spec-plan");
  write(root, "docs/fix/99-toy-unit/SPEC.md", SPEC_BY_REFERENCE_DOC);
  const plan = await buildPlan({ root, unitText: SPEC_BY_REFERENCE_DOC, guideText: null });
  assert.ok(plan.commands.length > 0, "the plan carries at least its intent command");
  assert.ok(
    plan.commands.some((command) => command.id === "phase:P1"),
    "the Tasks validator becomes the fast command",
  );
});

test("a. `staged-verification plan` on a spec-by-reference fix unit exits 0 and writes the plan", () => {
  const root = path.join(scratch, "spec-plan-cli");
  write(root, "docs/fix/99-toy-unit/SPEC.md", SPEC_BY_REFERENCE_DOC);
  const result = spawnSync(
    process.execPath,
    [BIN, "staged-verification", "plan", "99-toy-unit", "--root", root],
    { cwd: ROOT, encoding: "utf8" },
  );
  assert.equal(result.status, 0, `expected a built plan, got exit ${result.status}: ${result.stderr || result.stdout}`);
  assert.match(result.stdout, /plan frozen for 99-toy-unit/u);
});

/* -------------------------------------------------------- b. ac-hash window */

test("b. the ac-hash window tolerates an adjacent template section (the obligations table)", async () => {
  // The design step hashes the acceptance block; a lawful insert of a sibling
  // template section after it must leave the window that section bounds the
  // same on both sides of the insert.
  const before = SPEC_BY_REFERENCE_DOC;
  const after = SPEC_BY_REFERENCE_DOC.replace(
    "\n## Impact\n",
    [
      "",
      "### Obligations",
      "",
      "| obligation-id | authority-source |",
      "|---|---|",
      "| OB1 | issue #1161 |",
      "",
      "## Impact",
      "",
    ].join("\n"),
  );
  const withObligations = readAcceptanceCriteria(after);
  assert.deepEqual(withObligations.map((row) => row.id), ["S1", "S2"], "a sibling section never truncates the specs window");
  const beforeIds = readAcceptanceCriteria(before).map((row) => row.id);
  assert.deepEqual(withObligations.map((row) => row.id), beforeIds, "the rows read are the same across the lawful insert");
});

/* ------------------------------------------- c. wrapped `Review:` line */

const completeTree = (reviewLine: string | null): string => {
  const root = tree();
  const baton = path.join(root, PACKET, "status.md");
  const lines = fs.readFileSync(baton, "utf8").split("\n").map((entry) => (entry.startsWith("State: ") ? "State: Complete" : entry));
  const kept = lines.filter((entry) => !entry.startsWith("Review:"));
  kept.splice(kept.length - 1, 0, ...(reviewLine === null ? [] : [`Review: ${reviewLine}`]));
  fs.writeFileSync(baton, kept.join("\n"));
  return root;
};

test("c. reviewStateOf normalizes a receipt wrapped across two physical lines to current", () => {
  const wrapped = [
    "# Baton",
    "",
    "State: Complete",
    "Legs: 1 → 2",
    "Phase: P2",
    `Review: receipt current at ${SHA} · pr`,
    "  https://github.com/o/r/pull/33",
    "",
  ].join("\n");
  const state = reviewStateOf(wrapped);
  assert.equal(state.state, "current", `a wrapped receipt reads current, got ${state.state} (${state.cell})`);
  assert.equal(state.sha, SHA);
  assert.equal(state.pr, "https://github.com/o/r/pull/33");
});

test("c. relay check passes a Complete baton whose receipt the source wrapped", () => {
  const root = completeTree(`receipt current at ${SHA} · pr\n  https://github.com/o/r/pull/33`);
  const result = runRelay(["check", UNIT], { root });
  assert.equal(result.status, 0, result.stdout);
  assert.equal(lineOf(result.stdout, "verdict"), "PASS");
});

/* ------------------------------------------- d. fix-index template row shape */

/**
 * A scratch route root with a features table (so the issue bridge reads only
 * the fix table) and one fix row in the given column order. The row carries
 * issue #770, which no other table references — the fix index is the only way
 * to resolve it, which isolates the reader under test.
 */
const routeRoot = (fixTable: string): string => {
  const dir = path.join(scratch, `route-${++copies}`);
  fs.cpSync(ROUTE_FIXTURE, dir, { recursive: true });
  write(dir, "docs/ROADMAP.md", [
    "# Roadmap",
    "",
    "## Features",
    "",
    "| NN | Slug | Status | Depends on | Summary |",
    "|----|------|--------|------------|---------|",
    "| 10 | `replan-unit` | in-progress | — | mixed ledger |",
    "",
    "## Fixes",
    "",
    ...fixTable.split("\n"),
    "",
    "## Status legend",
    "",
  ].join("\n"));
  return dir;
};

const runRoute = (args: string[], root: string) =>
  spawnSync(process.execPath, [BIN, "unit-route", ...args], {
    cwd: ROOT,
    encoding: "utf8",
    env: { ...process.env, UNIT_ROUTE_REPO: root },
  });

const routeOf = (result: ReturnType<typeof runRoute>): string | null => /^route: (\S+)$/m.exec(result.stdout)?.[1] ?? null;

const TEMPLATE_HEADER = "| Issue | Topic | Status | Notes |\n|---|---|---|---|";
const TEMPLATE_ROW = "| [#770](https://example.invalid/issues/770) | template-topic | `pending` | tracked issue, no unit folder |";

test("d. the fix-index reader resolves the template's row shape through the header-named Issue column", () => {
  const root = routeRoot(`${TEMPLATE_HEADER}\n${TEMPLATE_ROW}`);
  const result = runRoute(["770"], root);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(routeOf(result), "plan-from-issue", result.stdout);
  assert.match(result.stdout, /^next: \/unit-lane --fix 770$/m, "the fix table routes to the fix lane");
});

test("d. the fix-index reader locates the issue key by header width when the column is reordered (template row shape)", () => {
  // The reader used to read the issue key out of the first cell only. A table
  // whose header names an Issue column elsewhere still resolves its issue.
  const reordered = ``
    + "| Topic | Issue | Status | Notes |\n"
    + "|---|---|---|---|\n"
    + "| template-topic | [#770](https://example.invalid/issues/770) | `pending` | tracked issue, no unit folder |";
  const root = routeRoot(reordered);
  const result = runRoute(["770"], root);
  assert.equal(result.status, 0, `expected a route, got exit ${result.status}: ${result.stderr}`);
  assert.equal(routeOf(result), "plan-from-issue", result.stdout);
});

test("d. the fix-index reader widens for the template's 5-column row shape (width follows the header)", () => {
  const widened = ``
    + "| Issue | Topic | Status | Depends on | Notes |\n"
    + "|---|---|---|---|---|\n"
    + "| [#770](https://example.invalid/issues/770) | template-topic | `pending` | — | tracked issue, no unit folder |";
  const root = routeRoot(widened);
  const result = runRoute(["770"], root);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(routeOf(result), "plan-from-issue", result.stdout);
});

/* ---------------------------------------------- e. budget advisory + calibration */

test("e. relay budget on a manifest-less workspace prints the advisory, never a hard refusal", () => {
  const root = tree();
  const missing = path.join(scratch, "absent-budgets.json");
  const result = runRelay(["budget", UNIT], { root, budgets: missing });
  assert.equal(result.status, 0, `the advisory must not refuse: ${result.stderr || result.stdout}`);
  assert.equal(lineOf(result.stdout, "verdict"), "PASS");
  assert.match(result.stdout, /^advisory: manifest-missing/mu, result.stdout);
  const advisory = /^advisory: (.+)$/mu.exec(result.stdout)?.[1] ?? "";
  assert.match(advisory, /seeded default/u, "the advisory names the seeded default ceiling");
});

test("e. the advisory ceiling is the seeded default the manifest would have declared", () => {
  const root = tree();
  const missing = path.join(scratch, "absent-budgets.json");
  const result = runRelay(["budget", UNIT], { root, budgets: missing });
  const ceiling = Number(lineOf(result.stdout, "ceiling")?.replace(" est", ""));
  assert.equal(ceiling, 1200, `the seeded default ceiling is 1200 est, got ${ceiling}`);
});

test("e. the manifest's legHandoverEstimateMax is calibrated from the measured rqe corpus (not left at 1200)", () => {
  const manifest = JSON.parse(fs.readFileSync(BUDGETS, "utf8")) as { relays?: { legHandoverEstimateMax?: number } };
  const ceiling = manifest.relays?.legHandoverEstimateMax;
  assert.ok(Number.isFinite(ceiling), "the manifest declares relays.legHandoverEstimateMax");
  assert.ok((ceiling as number) >= 1408, `the ceiling is calibrated at or above the measured rqe handover (1408 est), got ${ceiling}`);
});
