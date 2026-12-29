#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/bin/agentic-workflow.ts,packages/agentic-workflow/src/runner/unit-route.ts,packages/agentic-workflow/src/runner/ceremony/review.ts,packages/agentic-workflow/src/runner/sensors/ledger-provenance.ts,packages/agentic-workflow/src/test-impact/index.ts,packages/agentic-workflow/src/runner/sensors/quality-metrics.ts,packages/agentic-workflow/src/runner/lib.ts obligations=contract,failure-path,boundary

/**
 * runner-dispatch-inprocess.test.ts — the in-process CLI seam over the runner
 * family (issue #1040 coverage campaign, D20).
 *
 * Every existing suite for these subcommands spawns `bin/agentic-workflow.ts`
 * as a child process: a child's bytes are not instrumented, so `main()`/
 * `run()`'s own body (argument validation, dispatch, the printed receipt,
 * the refusal exit code) stays unmeasured while the boundary looks pinned.
 * This suite drives the exact same CLI boundary through the exported
 * `run(argv, io)` seam in-process — same argv grammar, same exit code, same
 * stdout/stderr bytes — so the seam itself is asserted, never a paraphrase of
 * it:
 *
 *   - unit-route: the routed block on a fixture tree, the `--triage` path,
 *     help, and the fail-closed usage/unknown-unit exits;
 *   - ceremony review: `read-summary` on a unit doc, the unknown-op refusal
 *     and the missing-slug usage refusal;
 *   - ledger-provenance: the `--json` receipt, the missing-target usage exit
 *     and the outside-the-checkout refusal;
 *   - test-impact: the `empty` verdict block, the `--help` path and the
 *     unreadable `--references` refusal;
 *   - quality-metrics: `--help` and the argument refusals;
 *   - the shared `parseFlags` grammar in `runner/lib.ts` via the ceremony
 *     seam.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { run } from "../bin/agentic-workflow.ts";
import { tempRoot } from "../../../scripts/temp-root.ts";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const FIXTURE = path.join(repoRoot, "scripts", "fixtures", "unit-route");

import { execFileSync } from "node:child_process";

/** Initialise a throwaway git repository at `root` and return it (the recount needs a real one). */
function gitInit(root: string): string {
  const git = (...args: string[]): string => execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd: root, encoding: "utf8" }).trim();
  git("init", "-q", "-b", "main");
  git("add", "-A", "--", ".");
  git("commit", "-qm", "fixture ledger");
  return root;
}

interface Sink {
  out: () => string;
  err: () => string;
  io: { stdout: { write: (chunk: unknown) => boolean }; stderr: { write: (chunk: unknown) => boolean } };
}

function capture(): Sink {
  const out: string[] = [];
  const err: string[] = [];
  return {
    io: {
      stdout: { write: (chunk: unknown) => { out.push(String(chunk)); return true; } },
      stderr: { write: (chunk: unknown) => { err.push(String(chunk)); return true; } },
    },
    out: () => out.join(""),
    err: () => err.join(""),
  };
}

/** Run one argv vector in-process with a captured sink and the fixture repo. */
async function runSeam(argv: string[], io: Record<string, unknown> = {}): Promise<{ code: number; stdout: string; stderr: string }> {
  const sink = capture();
  const code = await run(argv, { stdout: sink.io.stdout, stderr: sink.io.stderr, ...io } as never);
  return { code, stdout: sink.out(), stderr: sink.err() };
}

/** Fill a throwaway repo with the files a fixture tree needs. */
function tree(files: Record<string, string>): string {
  const root = tempRoot("dispatch-inprocess-");
  for (const [rel, body] of Object.entries(files)) {
    const full = path.join(root, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, body);
  }
  return root;
}

// ---------------------------------------------------------------------------
// unit-route — the routed block, the triage path, help and the fail-closed exits
// ---------------------------------------------------------------------------

const routeLine = (stdout: string): string | null => /^route: (\S+)$/m.exec(stdout)?.[1] ?? null;

test("unit-route in-process: a replan fixture answers its routed block and exits 0", async () => {
  const result = await runSeam(["unit-route", "10-replan-unit"], { env: { ...process.env, UNIT_ROUTE_REPO: FIXTURE } });
  assert.equal(result.code, 0, result.stderr);
  assert.equal(routeLine(result.stdout), "replan");
  assert.match(result.stdout, /^unit: /m, "the block opens with the resolved unit");
  assert.match(result.stdout, /^status: /m, "the block carries the unit's status field");
  assert.match(result.stdout, /^next: /m, "the block carries the next command");
  assert.match(result.stdout, /^rows: /m, "the block lists the open rows");
  assert.match(result.stdout, /^read-set \(\d+\):/m, "the block prints the bounded read set");
  assert.match(result.stdout, /^fingerprint: /m, "the block ends with its fingerprint");
  assert.equal(result.stderr, "", "diagnostics never touch stderr on a clean route");
});

test("unit-route in-process: a done unit routes close-out and its next command is the merge gate", async () => {
  const result = await runSeam(["unit-route", "15-done-unit"], { env: { ...process.env, UNIT_ROUTE_REPO: FIXTURE } });
  assert.equal(result.code, 0, result.stderr);
  assert.equal(routeLine(result.stdout), "close-out");
  assert.match(result.stdout, /^next: \/audit-pr/m);
});

test("unit-route in-process: --triage prints the fixed triage block and exits 0", async () => {
  const result = await runSeam(["unit-route", "--triage", "50-specbyref-many"], { env: { ...process.env, UNIT_ROUTE_REPO: FIXTURE } });
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout, /^TRIAGE — 50-specbyref-many \(feature\)$/m);
  assert.match(result.stdout, /^Steps: /m);
  assert.match(result.stdout, /^Tiers: /m);
  assert.match(result.stdout, /^Skipped: /m);
  assert.match(result.stdout, /^Budget: /m);
});

test("unit-route in-process: --triage --json answers the machine record", async () => {
  const result = await runSeam(["unit-route", "--triage", "50-specbyref-many", "--json"], { env: { ...process.env, UNIT_ROUTE_REPO: FIXTURE } });
  assert.equal(result.code, 0, result.stderr);
  const record = JSON.parse(result.stdout) as { unit: string; type: string; steps: string[]; tiers: Record<string, string> };
  assert.equal(record.unit, "50-specbyref-many");
  assert.equal(record.type, "feature");
  assert.ok(Array.isArray(record.steps) && record.steps.length > 0, "the triage step list is emitted");
  for (const step of record.steps) assert.ok(typeof record.tiers[step] === "string", `every step carries a tier (${step})`);
});

test("unit-route in-process: --help prints the usage block and exits 0", async () => {
  const result = await runSeam(["unit-route", "--help"], { env: { ...process.env, UNIT_ROUTE_REPO: FIXTURE } });
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout, /usage: agentic-workflow unit-route/);
  assert.match(result.stdout, /--triage/, "the help names the triage flag");
});

test("unit-route in-process: an unknown unit fails closed with exit 1 and prints no route", async () => {
  const result = await runSeam(["unit-route", "9999-does-not-exist"], { env: { ...process.env, UNIT_ROUTE_REPO: FIXTURE } });
  assert.equal(result.code, 1, "an unknown unit exits 1");
  assert.equal(routeLine(result.stdout), null, "no route is printed on a refusal");
  assert.match(result.stderr, /^UNIT ROUTE — error/um);
  assert.match(result.stderr, /unknown unit: 9999-does-not-exist/u);
});

test("unit-route in-process: an ambiguous token exits 2 with the overmatch refusal", async () => {
  const result = await runSeam(["unit-route", "30"], { env: { ...process.env, UNIT_ROUTE_REPO: FIXTURE } });
  assert.equal(result.code, 2, "an ambiguous unit exits 2");
  assert.equal(routeLine(result.stdout), null);
  assert.match(result.stderr, /ambiguous unit: 30 matches/u);
});

test("unit-route in-process: no argument is a usage refusal with exit 1", async () => {
  const result = await runSeam(["unit-route"], { env: { ...process.env, UNIT_ROUTE_REPO: FIXTURE } });
  assert.equal(result.code, 1);
  assert.match(result.stderr, /usage: agentic-workflow unit-route <unit\|issue>/u);
});

test("unit-route in-process: two arguments are a usage refusal with exit 1", async () => {
  const result = await runSeam(["unit-route", "10-replan-unit", "extra"], { env: { ...process.env, UNIT_ROUTE_REPO: FIXTURE } });
  assert.equal(result.code, 1);
  assert.match(result.stderr, /expected exactly one argument, got 2/u);
});

test("unit-route in-process: --triage with an extra flag is a usage refusal", async () => {
  const result = await runSeam(["unit-route", "--triage", "13-execute-unit", "--bogus"], { env: { ...process.env, UNIT_ROUTE_REPO: FIXTURE } });
  assert.equal(result.code, 1);
  assert.match(result.stderr, /usage: agentic-workflow unit-route --triage <unit> \[--json\]/u);
});

test("unit-route in-process: --triage of an unknown unit refuses with exit 2", async () => {
  const result = await runSeam(["unit-route", "--triage", "9999-nope"], { env: { ...process.env, UNIT_ROUTE_REPO: FIXTURE } });
  assert.equal(result.code, 2);
  assert.match(result.stderr, /unit not found: 9999-nope/u);
});

test("unit-route in-process: --triage of an ambiguous token refuses with the overmatch exit", async () => {
  const result = await runSeam(["unit-route", "--triage", "99"], { env: { ...process.env, UNIT_ROUTE_REPO: FIXTURE } });
  assert.equal(result.code, 2);
  assert.match(result.stderr, /ambiguous unit: 99 matches/u);
});

test("unit-route in-process: an untracked numeric token fails closed with exit 1", async () => {
  const result = await runSeam(["unit-route", "999"], { env: { ...process.env, UNIT_ROUTE_REPO: FIXTURE } });
  assert.equal(result.code, 1);
  assert.equal(routeLine(result.stdout), null, "no route is printed for an untracked number");
  assert.match(result.stderr, /unknown unit: 999/u);
});

// ---------------------------------------------------------------------------
// ceremony review — the in-process JSON seam
// ---------------------------------------------------------------------------

const unitDoc = (slug: string): string => `# Unit ${slug}

## Objective

Ship the thing.

## Why

Because.

## User outcome

Users can X.

## Acceptance criteria

- [ ] S1 is done.

## Impact

Nothing.

## Non-goals

- Not S2.

## Future cost

None.

## Tasks

- P1 — one task

## Log

- **P1** — 2026-01-01, leg 1 (execute) — the first phase.
`;

function ceremonyUnit(slug: string): string {
  const root = tempRoot("ceremony-inprocess-");
  const dir = path.join(root, "docs", "features", slug);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, "SPEC.md"), unitDoc(slug));
  return root;
}

test("ceremony review in-process: read-summary answers the receipt record for a unit with no review yet", async () => {
  const slug = "77-ceremony-fixture";
  const root = ceremonyUnit(slug);
  const result = await runSeam(["ceremony", "review", "read-summary", "--slug", slug], { cwd: root });
  assert.equal(result.code, 0, result.stderr);
  const record = JSON.parse(result.stdout) as Record<string, unknown>;
  assert.equal(record.verdict, null, "no review yet answers a null verdict");
  assert.equal(record.cycle, 0);
  assert.equal(record["finding-count"], 0);
  assert.equal(record["axis-count"], 0);
});

test("ceremony review in-process: an unknown op fails closed with exit 1 and names the closed op set", async () => {
  const slug = "77-ceremony-fixture";
  const root = ceremonyUnit(slug);
  const result = await runSeam(["ceremony", "review", "bogus-op"], { cwd: root });
  assert.equal(result.code, 1, "unknown op is a usage error");
  const record = JSON.parse(result.stdout) as { error: string; ops: string[] };
  assert.equal(record.error, "unknown-op");
  assert.ok(record.ops.includes("read-summary"), "the refusal names the closed op set");
  assert.ok(record.ops.includes("append-axis"), "the refusal names every op");
});

test("ceremony review in-process: read without --slug is a usage refusal (parseFlags required flag)", async () => {
  const slug = "77-ceremony-fixture";
  const root = ceremonyUnit(slug);
  const result = await runSeam(["ceremony", "review", "read"], { cwd: root });
  assert.equal(result.code, 1, "a missing required flag exits 1");
  const record = JSON.parse(result.stdout) as { error: string };
  assert.equal(record.error, "missing-flag");
});

test("ceremony in-process: an unknown object fails closed naming the closed object set", async () => {
  const slug = "77-ceremony-fixture";
  const root = ceremonyUnit(slug);
  const result = await runSeam(["ceremony", "not-an-object", "read"], { cwd: root });
  assert.equal(result.code, 1);
  const record = JSON.parse(result.stdout) as { error: string; objects: string[] };
  assert.equal(record.error, "unknown-object");
  assert.ok(record.objects.includes("review"), "the refusal enumerates the registry objects");
});

test("ceremony in-process: no object at all prints the usage record with exit 1", async () => {
  const result = await runSeam(["ceremony"], { cwd: repoRoot });
  assert.equal(result.code, 1);
  const record = JSON.parse(result.stdout) as { error: string; usage: string; objects: string[] };
  assert.equal(record.error, "usage");
  assert.match(record.usage, /agentic-workflow ceremony <object> <subcommand>/);
  assert.ok(record.objects.includes("plan"), "the usage record carries the object list");
});

// ---------------------------------------------------------------------------
// ledger-provenance — the in-process recount seam
// ---------------------------------------------------------------------------

test("ledger-provenance in-process: no target is a usage exit 2", async () => {
  const result = await runSeam(["ledger-provenance"], { cwd: repoRoot });
  assert.equal(result.code, 2, "a missing target exits 2");
  assert.match(result.stderr, /usage: agentic-workflow ledger-provenance <review-findings\.md>/u);
});

test("ledger-provenance in-process: a target outside the checkout is refused before any read", async () => {
  const outside = tempRoot("ledger-outside-");
  const ledger = path.join(outside, "review-findings.md");
  fs.writeFileSync(ledger, "| id | file:line | axis | severity | class | route | folded |\n|---|---|---|---|---|---|---|\n");
  const result = await runSeam(["ledger-provenance", ledger, "--check"], { cwd: repoRoot });
  assert.equal(result.code, 2, "an outside ledger is refused");
  assert.match(result.stderr, /REFUSED:/u);
  assert.match(result.stderr, /never writes outside the repository/u);
});

test("ledger-provenance in-process: a missing ledger inside the checkout is read-failed", async () => {
  let thrown: unknown = null;
  try {
    await runSeam(["ledger-provenance", "docs/features/nope/review-findings.md", "--check"], { cwd: repoRoot });
  } catch (error) {
    thrown = error;
  }
  assert.ok(thrown instanceof Error, "an unreadable ledger throws from the seam, never answers a pass");
  assert.match((thrown as Error).message, /ENOENT|no such file/iu);
});

test("ledger-provenance in-process: a non-markdown target is refused by the extension guard", async () => {
  const result = await runSeam(["ledger-provenance", "package.json", "--check"], { cwd: repoRoot });
  assert.equal(result.code, 2);
  assert.match(result.stderr, /is not a Markdown ledger inside the checkout/u);
});

test("ledger-provenance in-process: a JSON corpus reports the row buckets (stderr separation)", async () => {
  const root = tempRoot("ledger-inprocess-");
  const ledger = path.join(root, "docs", "features", "unit", "review-findings.md");
  fs.mkdirSync(path.dirname(ledger), { recursive: true });
  fs.writeFileSync(
    ledger,
    "| id | file:line | axis | severity | class | route | folded |\n| --- | --- | --- | --- | --- | --- | --- |\n| F1 | src/a.ts | code | high | fix-now | fold | no |\n",
  );
  const repo = gitInit(root);
  const result = await runSeam(["ledger-provenance", ledger, "--json"], { cwd: repo });
  assert.equal(result.code, 0, result.stderr);
  const record = JSON.parse(result.stdout) as Array<{ id: string; folded: string; status: string }>;
  assert.ok(Array.isArray(record), "the JSON receipt is a row array");
  assert.equal(record.length, 1);
  assert.equal(record[0].id, "F1");
  assert.equal(record[0].status, "open", "a folded:no row is open and needs no proof");
});

// ---------------------------------------------------------------------------
// test-impact — the in-process block seam
// ---------------------------------------------------------------------------

test("test-impact in-process: --help prints the usage block and exits 0", async () => {
  const result = await runSeam(["test-impact", "--help"], { cwd: repoRoot });
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout, /agentic-workflow test-impact — the set of tests a change can affect/u);
  assert.match(result.stdout, /--paths/u, "the help names the flag grammar");
});

test("test-impact in-process: a prose-only path answers the empty verdict block in-process", async () => {
  const result = await runSeam(["test-impact", "--paths", "README.md"], { cwd: repoRoot });
  assert.equal(result.code, 0, result.stderr);
  const match = /^verdict: (\S+)$/m.exec(result.stdout);
  assert.ok(match, "the printed block carries a verdict line");
  assert.equal(match && match[1], "empty", "a prose path is never executable");
  assert.match(result.stdout, /^tier: /m);
  assert.match(result.stdout, /^changed: \d+$/m);
  assert.match(result.stdout, /^executable: 0$/m);
});

test("test-impact in-process: --paths of a missing entry refuses fail-closed on stderr", async () => {
  const result = await runSeam(["test-impact", "--paths", "does/not/exist.ts"], { cwd: repoRoot });
  assert.equal(result.code, 1);
  assert.match(result.stderr, /TEST IMPACT — error/u);
  assert.match(result.stderr, /does not exist: does\/not\/exist\.ts/u);
});

test("test-impact in-process: --references naming an unreadable file refuses fail-closed", async () => {
  const result = await runSeam(["test-impact", "--references", "no/such/references.txt"], { cwd: repoRoot });
  assert.equal(result.code, 1);
  assert.match(result.stderr, /--references is unreadable/u);
});

test("test-impact in-process: --paths naming a directory refuses fail-closed", async () => {
  const result = await runSeam(["test-impact", "--paths", "packages/agentic-workflow/src"], { cwd: repoRoot });
  assert.equal(result.code, 1);
  assert.match(result.stderr, /--paths entry is a directory: packages\/agentic-workflow\/src/u);
});

test("test-impact in-process: an executable path answers a block without a usage refusal", async () => {
  const result = await runSeam(["test-impact", "--paths", "packages/agentic-workflow/src/runner/lib.ts"], { cwd: repoRoot });
  assert.equal(result.code, 0, result.stderr);
  const verdict = /^verdict: (\S+)$/m.exec(result.stdout)?.[1];
  assert.ok(verdict === "targeted" || verdict === "empty", `verdict is a closed value (${verdict})`);
  assert.match(result.stdout, /^tier: /m);
  assert.match(result.stdout, /^executable: 1$/m, "one executable path is counted");
});

// ---------------------------------------------------------------------------
// quality-metrics — help and argument refusals
// ---------------------------------------------------------------------------

test("quality-metrics in-process: --help prints usage and exits 0", async () => {
  const result = await runSeam(["quality-metrics", "--help"], { cwd: repoRoot });
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout, /quality-metrics/u);
});

test("quality-metrics in-process: --window outside the bounded range refuses with the refusal exit", async () => {
  const result = await runSeam(["quality-metrics", "--window", "0"], { cwd: repoRoot });
  assert.equal(result.code, 2, "the quality-metrics refusal exit is 2");
  assert.equal(result.stdout, "", "a refusal writes no receipt to stdout");
  assert.match(result.stderr, /^QUALITY REFUSAL — /m);
  assert.match(result.stderr, /--window needs an integer day count in /u);
});

test("quality-metrics in-process: an unknown flag refuses fail-closed on stderr", async () => {
  const result = await runSeam(["quality-metrics", "--not-a-flag"], { cwd: repoRoot });
  assert.equal(result.code, 2);
  assert.equal(result.stdout, "", "a refusal writes no receipt to stdout");
  assert.match(result.stderr, /QUALITY REFUSAL — unknown flag: --not-a-flag/u);
});

test("quality-metrics in-process: --version prints a version token and exits 0", async () => {
  const result = await runSeam(["quality-metrics", "--version"], { cwd: repoRoot });
  assert.equal(result.code, 0, result.stderr);
  assert.match(result.stdout.trim(), /^\d+\.\d+\.\d+/u);
});

// ---------------------------------------------------------------------------
// runner/lib parseFlags through the ceremony seam
// ---------------------------------------------------------------------------

test("runner/lib parseFlags in-process: a missing required flag is named by the refusal", async () => {
  const root = ceremonyUnit("78-flag-fixture");
  const result = await runSeam(["ceremony", "review", "read", "--bogus"], { cwd: root });
  assert.equal(result.code, 1);
  const record = JSON.parse(result.stdout) as { error: string };
  assert.ok(["unknown-flag", "missing-flag", "unknown-op"].includes(record.error), `the refusal is a closed named error (${record.error})`);
});
