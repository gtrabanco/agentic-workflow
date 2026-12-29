#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/runner/unit-route.ts obligations=contract,failure-path

/**
 * fix/285 — the pre-execution lineage gate is satisfiable for lane-era units.
 *
 * Feature 61's P8b re-homed the planning ledgers into the unit doc and retired
 * the spec/plan receipt stages, but the plan-stage snapshot table still required
 * the retired `ACCEPTANCE.md` — so `pre-execution-snapshot.mjs` exited 1
 * (`required artifact(s) absent`) for every unit the lane-era pipeline
 * structurally never writes that file for (issue #285, reproduced on
 * `65-doc-toolchain` as PR #282 audit finding F54).
 *
 * This suite proves, black box over the CLI in a throwaway git repository:
 *   · a lane-era fix unit (SPEC.md only — no ACCEPTANCE.md, no progress.md)
 *     builds a plan-stage snapshot: digest, exit 0 (AC1);
 *   · a unit that does carry `ACCEPTANCE.md` still binds the `acceptance`
 *     artifact row — legacy behaviour preserved, not removed (AC2).
 * Plus content pins over the lane-era surfaces this fix aligns:
 *   · `audit-pr`'s closure gate reads the unit doc (triage-block currency +
 *     unit-doc obligations) and keeps the legacy verify path (AC3);
 *   · the producer exists: unit-doc templates carry the two ledger sections and
 *     `unit-lane`'s plan step instructs cutting them per LEDGERS.md (AC4).
 *
 * Cycle-4 fold (findings F9–F13) adds the machine surface those findings
 * demanded: `runner unit-lineage` is the runtime of `audit-pr` gate 1, and
 * the tests below drive it over fixture repos instead of pinning its prose:
 *   · a lane-era unit whose triage block re-derives and whose obligation ledger
 *     is closed passes (F12 — behavioral re-derivation, not substring pins);
 *   · a tampered `Steps:` line, an absent ledger, an empty ledger, and an open
 *     obligation row each answer BLOCKED (F11 — the prose rules gain a reader);
 *   · a planted `progress.md` cannot select a weaker gate: the discriminator is
 *     a verifying receipt, not file presence (F10);
 *   · a verifying plan receipt takes the legacy path, and a stale one falls
 *     through to the lane-era checks instead of deadlocking the gate.
 */
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import type { TestContext } from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const read = (rel: string): string => fs.readFileSync(path.join(repoRoot, rel), "utf8");
const BIN = path.join(repoRoot, "packages", "agentic-workflow", "bin", "agentic-workflow.ts");

const git = (cwd: string, ...args: string[]): string => execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", ...args], { cwd, encoding: "utf8" }).trim();

/** A fix unit doc with the lane-era mandatory sections (triage-parseable shape).
 *
 * The objective is four non-empty lines so `unit-route.mjs` re-derives a
 * `standard` scope from the doc's own facts — the pasted triage block below must
 * be truthful for the behavioral lineage assertions (a trivial scope would
 * re-derive different `Steps:` and the currency tests could not pass).
 *
 * `obligations` controls the `### Obligations` ledger subsection of `## Evidence`:
 * "verified" | "na" | "open" | "empty" | null (section absent — producer defect).
 */
type ObligationKind = "verified" | "na" | "open" | "planned" | "blank" | "bare-na" | "short-row" | "long-row" | "empty" | null;

const fixSpecText = ({ obligations = null }: { obligations?: ObligationKind } = {}): string => `# fix/2999-lane-era

> One-line: toy lane-era fix unit.

## Issue

\`#2999\` — fixture issue.

## Objective

Make the toy thing work again (four lines of objective,
so the lane-era fix pipeline re-derives a standard scope
from the doc's own facts, and the pasted triage block
is truthful for the behavioral lineage assertions below).

## Why

The toy broke when the contract moved to the unit doc.

## User outcome

Users observe the toy working.

## Acceptance criteria

1. The toy works (command-verified).
2. The toy does not regress (command-verified).
3. The toy's fix is auditable (lineage-verified).

## Impact

Nothing outside this fixture.

## Non-goals

- Not the other toy.

## Future cost

None.

## Applicable tests

- Unit tests.

## Known pre-existing issues

None.

## Tasks

P1 — Fix the toy (validator: \`node --test tests/toy.test.mjs\` exits 0).

## Evidence

| AC | What was run | Exit / digest | Output (≤2 lines) | Verified-by |
|---|---|---|---|---|
${obligationsBlock(obligations)}
## Triaged steps

\`\`\`text
TRIAGE — 2999-lane-era (fix)
Steps: plan, implement, tests, evidence, review, docs
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
\`\`\`

## Progress log

- 2026-10-05 12:00 — fixture created → evidence — next: implement

## Next

Ship it.

## References

#2999

## Branch

fix/2999-lane-era

## Depends on

None.

## Regression scope

n/a
`;

const OBLIGATION_HEADER = "| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |";

/** The `### Obligations` ledger subsection, in the shape the templates carry. */
const obligationsBlock = (kind: ObligationKind): string => {
  if (kind === null) return "";
  if (kind === "empty") {
    return `\n### Obligations\n\n${OBLIGATION_HEADER}\n|---|---|---|---|---|---|---|---|---|---|\n`;
  }
  const row = kind === "open"
    ? `| O1 | AC1 | the toy works after the fix | P1 | P1 | unit-lane:implement | \`node --test tests/toy.test.mjs\` | gate output in Evidence | planned |`
    : kind === "planned"
      ? `| O1 | AC1 | the toy works after the fix | P1 | P1 | unit-lane:implement | \`node --test tests/toy.test.mjs\` | gate output in Evidence | planned |`
      : kind === "blank"
        ? `| O1 | AC1 | the toy works after the fix | P1 | P1 | unit-lane:implement | \`node --test tests/toy.test.mjs\` | gate output in Evidence | |`
        : kind === "bare-na"
          ? `| n/a | none | no normative behaviour in this fix | — | — | — | — | — | n/a |`
          : kind === "short-row"
            ? `| O1 | AC1 | the toy works after the fix | P1 | P1 | unit-lane:implement | \`node --test tests/toy.test.mjs\` |`
            : kind === "long-row"
              ? `| O1 | AC1 | the toy works after the fix | P1 | P1 | unit-lane:implement | \`node --test tests/toy.test.mjs\` | the gate line in \`## Log\` || verified |`
            : kind === "na"
              ? `| n/a | none | no normative behaviour in this fix | — | — | — | — | — | n/a: truly no obligations |`
              : `| O1 | AC1 | the toy works after the fix | P1 | P1 | unit-lane:implement | \`node --test tests/toy.test.mjs\` | gate output in Evidence | verified |`;
  return `\n### Obligations\n\n${OBLIGATION_HEADER}\n|---|---|---|---|---|---|---|---|---|---|\n${row}\n`;
};

const GUIDE = "# Project guide\n\nRules.\n";
const UNIT_DIR = "docs/fix/2999-lane-era";

interface SpawnOutcome {
  status: number | null;
  stdout: string;
  stderr: string;
}

function makeRepo(t: TestContext, { acceptance = false, obligations = null }: { acceptance?: boolean; obligations?: ObligationKind } = {}): { root: string; run: (...args: string[]) => SpawnOutcome } {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "lane-era-lineage-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const write = (rel: string, text: string): void => {
    const abs = path.join(root, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, text);
  };
  // The runner is installed, not copied: the sensor and the router run from the
  // crate's bin against this sandbox, and `packages/` is linked only so the one
  // repository script the sandbox still runs (the lineage gate) resolves the
  // crate's parsers it imports.
  fs.symlinkSync(path.join(repoRoot, "packages"), path.join(root, "packages"));
  write(`${UNIT_DIR}/SPEC.md`, fixSpecText({ obligations }));
  if (acceptance) write(`${UNIT_DIR}/ACCEPTANCE.md`, "# Acceptance\n\n- A1 the toy works.\n");
  write("AGENTS.md", GUIDE);
  // The runner the gate and the router live in is spawned from the checkout's
  // own bin (issue #858), so the sandbox carries no script copy at all.
  // phase-lint.mjs, unit-doc-phases.ts and relay-packet.mjs are the router's
  // import graph (#291 AC3: the shared parser serves both the linter and the
  // router; #294 adds the baton reader the relay hint shares with the checker).
  // ceremony/tier.ts, ceremony/lib.ts and risk-tiers.ts join the graph with
  // issue #434: the router reads the unit's recorded tier from the tier
  // module's single reader, so the sandbox mirrors that import too.
  // ceremony-profile.ts joins the graph with issue #436: the router reads the
  // charter's ceremony profile through it before emitting a hand-off.
  git(root, "init", "-q", "-b", "main");
  // every fixture commit predates the receipt's recorded finish (2026-08-31), so
  // the verifier's impossible-timeline guard never mis-flags a legacy receipt
  const datedEnv = { ...process.env, GIT_COMMITTER_DATE: "2026-08-30T00:00:00Z", GIT_AUTHOR_DATE: "2026-08-30T00:00:00Z" };
  execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", "add", "-A", "--", "."], { cwd: root, env: datedEnv });
  execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", "commit", "-qm", "fixture: lane-era fix unit"], { cwd: root, env: datedEnv });
  const run = (...args: string[]): SpawnOutcome => {
    const result = spawnSync(process.execPath, [BIN, "pre-execution-snapshot", ...args], {
      cwd: root, encoding: "utf8", timeout: 120000,
    });
    return { status: result.status, stdout: String(result.stdout), stderr: String(result.stderr) };
  };
  return { root, run };
}

test("plan snapshot builds for a lane-era fix unit with no ACCEPTANCE.md and no progress.md (AC1)", (t) => {
  const { root, run } = makeRepo(t, { acceptance: false });
  const r = run("build", "--stage", "plan", "--unit", "fix-2999-lane-era", "--root", root);
  assert.equal(r.status, 0, `build must exit 0, got ${r.status}: ${r.stderr}`);
  const digest = r.stdout.split("\n")[0].trim();
  assert.match(digest, /^[a-f0-9]{64}$/, `stdout must open with a 64-hex digest, got: ${digest}`);
  // the bound artifacts are exactly the lane-era surface: the unit doc, no retired file
  const snapshot = JSON.parse(r.stdout.split("\n").slice(1).join("\n"));
  const boundKinds = snapshot.artifacts.map((row: { kind: string }) => row.kind);
  assert.ok(boundKinds.includes("spec"), "the unit doc (kind spec) is bound");
  assert.ok(!boundKinds.includes("acceptance"), "no acceptance manifest exists in a lane-era unit, none may be bound");
});

test("legacy acceptance manifest still binds when present (AC2)", (t) => {
  const { root, run } = makeRepo(t, { acceptance: true });
  const r = run("build", "--stage", "plan", "--unit", "fix-2999-lane-era", "--root", root);
  assert.equal(r.status, 0, `build must exit 0, got ${r.status}: ${r.stderr}`);
  const snapshot = JSON.parse(r.stdout.split("\n").slice(1).join("\n"));
  const acceptanceRow = snapshot.artifacts.find((row: { kind: string }) => row.kind === "acceptance");
  assert.ok(acceptanceRow, "a present ACCEPTANCE.md must still bind as the acceptance artifact");
  assert.equal(acceptanceRow.path, `${UNIT_DIR}/ACCEPTANCE.md`);
});

test("audit-pr's closure gate reads the lane-era surfaces (AC3)", () => {
  const gates = read("skills/audit-pr/references/02_CLOSURE_AND_SCOPE_GATES.md");
  // lane-era lineage: triage-block currency re-derived from the doc's own facts
  assert.match(gates, /unit-route --triage/, "the lane-era currency check must name the triage re-derivation");
  // obligations are read from the unit doc (embedded shape) or the separate ledger file
  assert.match(gates, /`### Obligations`/, "the unit-doc embedded obligations ledger must be named");
  assert.match(gates, /planning-obligations\.md/, "the separate-file obligations ledger must be named");
  // the legacy verify path stays for units that carry progress.md receipts
  assert.match(gates, /pre-execution-snapshot verify --stage/, "the legacy verify recipe must remain named");
  // never a git blob id where a snapshot digest is meant (F1 fold regression)
  assert.ok(!/git hash-object/.test(gates), "the gate must not instruct git hash-object for snapshot digests");
});

test("the producer writes the ledgers: templates and unit-lane plan step (AC4)", () => {
  for (const template of ["docs/features/_TEMPLATE/SPEC.md", "docs/fix/_TEMPLATE/SPEC.md"]) {
    const text = read(template);
    assert.match(text, /### Planning evidence/, `${template} must carry the planning-evidence section`);
    assert.match(text, /### Obligations/, `${template} must carry the obligations section`);
  }
  const plan = read("skills/unit-lane/references/PLAN.md");
  assert.match(plan, /Planning evidence/, "unit-lane's plan step must instruct cutting the planning-evidence ledger");
  assert.match(plan, /Obligations/, "unit-lane's plan step must instruct cutting the obligations ledger");
  assert.match(plan, /LEDGERS\.md/, "the sizing rule (embedded XS/S, separate files M/L) stays owned by LEDGERS.md");
});

// #318 S2/S6/S8 — the closure rule lives with the step that executes it.
//
// The three-direction closure, the two gates and the retirement declaration were
// first written into the conductor's own §3. But the conductor's §4 sends a model
// running `design` to references/DESIGN.md and a model running `plan` to
// references/PLAN.md — a rule that only exists in the conductor is a rule the
// step never reads, and this repo has already paid for that class (F49→F51).
// These pins hold the rule at the step, and hold the conductor to a pointer.
test("#318 S8: the design step carries the closure and the retirement declaration", () => {
  const design = read("skills/unit-lane/references/DESIGN.md");
  assert.match(design, /### Three-direction closure/, "the design step states the closure itself");
  assert.match(design, /Backward/, "backward closure (the constraints in force)");
  assert.match(design, /Sideways/, "sideways closure (callers and consumers of what changes)");
  assert.match(design, /Forward/, "forward closure (the promises this unit coins)");
  assert.match(design, /ask-don't-infer/, "the ask-don't-infer gate");
  assert.match(design, /document-or-don't-coin/, "the document-or-don't-coin gate");
  assert.match(design, /Retirements/, "the retirement declaration");
  assert.match(design, /why nothing can be removed/,
    "an empty retirement answer is a stated reason, not an omission");
  assert.match(design, /Retirements stated/,
    "the pass-only-if checklist asks it, so the step cannot pass without answering");
});

test("#318 S8: the plan step turns each retirement into a task with its evidence", () => {
  const planStep = read("skills/unit-lane/references/PLAN.md");
  assert.match(planStep, /retirement[\s\S]{0,200}its own task/i,
    "each declared retirement becomes its own task");
  assert.match(planStep, /negative-capability pin/, "the pin is the task's validator");
  assert.match(planStep, /sweep grep/, "the sweep grep names the command to re-run");
  assert.match(planStep, /surviving-reference count/, "the count makes the deletion measured");
  assert.match(planStep, /retirement the design declared[\s\S]*?its own task/i,
    "the plan checklist requires every declared retirement to land as a task");
});

test("#318 the conductor points at the step instead of keeping a second copy", () => {
  const conductor = read("skills/unit-lane/SKILL.md");
  // One owner per rule: the conductor says where it lives, the step says what it is.
  assert.match(conductor, /references\/DESIGN\.md/);
  assert.match(conductor, /references\/PLAN\.md/);
  assert.doesNotMatch(conductor, /\*\*Retirements \(S8\)\.\*\*/,
    "the retirement text has one home — the design step — never a stale conductor copy");
});

test("the repository caller resolves this checkout's root from anywhere (issue #553)", () => {
  // The script used to derive the repository from its own location. It forwards
  // to the crate command now, so the caller must pass that root explicitly —
  // otherwise a run from a subdirectory searches the subdirectory and answers
  // `unit not found` for a unit that is right there.
  const here = path.join(repoRoot, "docs");
  const result = spawnSync(
    process.execPath,
    [BIN, "unit-lineage", "--unit", "553-universal-cli-coverage", "--root", repoRoot],
    { cwd: here, encoding: "utf8", timeout: 120_000 },
  );
  // The contract is resolution, not the verdict: a BLOCKED unit is the gate
  // doing its job, a missing unit from a subdirectory is the bug this pins.
  assert.match(result.stdout, /LINEAGE OK|LINEAGE BLOCKED/u, "it answers a lineage verdict, never `unit not found`");
  assert.doesNotMatch(`${result.stdout}${result.stderr}`, /unit not found/u, "the checkout root is resolved, not the cwd");
  assert.ok(result.status === 0 || result.status === 1, `a verdict exits 0 or 1, got ${result.status}`);
});

// ── unit-lineage: the machine surface of audit-pr gate 1 (fold F9–F13) ──────

/** Run the lineage check over a fixture repo. */
const lineage = (root: string, ...args: string[]) => spawnSync(process.execPath, [BIN, "unit-lineage", "--unit", "2999-lane-era", "--root", root, ...args], {
  cwd: root, encoding: "utf8", timeout: 120000,
});

/** A commit whose date precedes the fixture receipt's recorded finish (2026-08-31). */
const FIXTURE_DATE = "2026-08-30T00:00:00Z";
const datedCommit = (root: string, message: string): string => {
  const env = { ...process.env, GIT_COMMITTER_DATE: FIXTURE_DATE, GIT_AUTHOR_DATE: FIXTURE_DATE };
  execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", "add", "-A", "--", "."], { cwd: root, env });
  execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", "commit", "-qm", message], { cwd: root, env });
  return execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.invalid", "-c", "commit.gpgsign=false", "rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
};

/** The receipt block format `review-plan` publishes (OUTPUT.md) for a fix unit. */
const planReceiptBlock = ({ digest, sourceRevision, artifactRevision, policy = "v1" }: { digest: string; sourceRevision: string; artifactRevision: string; policy?: string }): string => `## Pre-execution review receipt v1 — plan
- Review: rs-2999-001 · Snapshot: sha256:${digest} · Verdict: plan-review-pass
- Unit: fix-2999-lane-era · Stage: plan · Unit kind: fix
- Parent SPEC snapshot: null · Parent Product receipt: rs-none
- Source revision: ${sourceRevision} · Artifact revision: ${artifactRevision}
- Reviewer: reviewer-session · Session: s-1 · Role: reviewer · Author: author-team
- Author exclusion: not-enforceable · Context clean: true
- Model diversity: not-applicable · Policy: ${policy}
- Started/finished: 2026-08-31T00:00:00Z/2026-08-31T00:05:00Z · Findings: 0 (material open: 0)
`;

/** Build the plan snapshot and record its PASS receipt in `progress.md`, committed. */
const recordPlanReceipt = (root: string): string => {
  const build = spawnSync(process.execPath, [BIN, "pre-execution-snapshot", "build", "--stage", "plan", "--unit", "fix-2999-lane-era", "--root", root], { cwd: root, encoding: "utf8", timeout: 120000 });
  assert.equal(build.status, 0, `receipt build failed: ${build.stderr}`);
  const digest = build.stdout.split("\n")[0].trim();
  const snapshot = JSON.parse(build.stdout.split("\n").slice(1).join("\n"));
  fs.writeFileSync(path.join(root, UNIT_DIR, "progress.md"), planReceiptBlock({
    digest, sourceRevision: snapshot.sourceRevision, artifactRevision: snapshot.artifactRevisionId,
  }));
  datedCommit(root, "fixture: record plan review receipt");
  return digest;
};

test("unit-lineage: lane-era unit with a current triage block and closed obligations passes (F12 behavioral)", (t) => {
  const { root } = makeRepo(t, { obligations: "verified" });
  const r = lineage(root);
  assert.equal(r.status, 0, `must pass, got ${r.status}: ${r.stdout}${r.stderr}`);
  assert.match(r.stdout, /LINEAGE OK — lane-era/, "the verdict names the path that applied");
  assert.match(r.stdout, /obligations closed \(1\)/, "the verdict counts the closed obligation rows");
});

test("unit-lineage: a tampered Steps line is BLOCKED — behavioral re-derivation, not substring pins (F12)", (t) => {
  const { root } = makeRepo(t, { obligations: "verified" });
  const specPath = path.join(root, UNIT_DIR, "SPEC.md");
  fs.writeFileSync(specPath, fs.readFileSync(specPath, "utf8").replace("Steps: plan, implement, tests, evidence, review, docs", "Steps: implement, evidence"));
  const r = lineage(root);
  assert.equal(r.status, 1, `must BLOCK, got ${r.status}: ${r.stdout}`);
  assert.match(r.stdout, /LINEAGE BLOCKED/);
  assert.match(r.stdout, /Steps:/, "the verdict names the differing line");
  assert.match(r.stdout, /--retriage/, "the route back is the lane's re-triage");
});

test("unit-lineage: tampering the doc's own facts (Applicable tests) breaks currency the same way (F12)", (t) => {
  const { root } = makeRepo(t, { obligations: "verified" });
  const specPath = path.join(root, UNIT_DIR, "SPEC.md");
  fs.writeFileSync(specPath, fs.readFileSync(specPath, "utf8").replace(/^- Unit tests\.$/m, "n/a — no tests for this fixture"));
  const r = lineage(root);
  assert.equal(r.status, 1, `tampering the facts must change the re-derived block: ${r.stdout}`);
  assert.match(r.stdout, /LINEAGE BLOCKED/);
});

test("unit-lineage: a missing triage block is BLOCKED with the retriage route", (t) => {
  const { root } = makeRepo(t, { obligations: "verified" });
  const specPath = path.join(root, UNIT_DIR, "SPEC.md");
  fs.writeFileSync(specPath, fs.readFileSync(specPath, "utf8").replace(/[\s\S]*?## Triaged steps/, "## Triaged steps"));
  const r = lineage(root);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /LINEAGE BLOCKED/);
  assert.match(r.stdout, /--retriage/);
});

test("unit-lineage: an absent obligations ledger is BLOCKED (F11)", (t) => {
  const { root } = makeRepo(t, { obligations: null });
  const r = lineage(root);
  assert.equal(r.status, 1, `must BLOCK, got ${r.status}: ${r.stdout}`);
  assert.match(r.stdout, /LINEAGE BLOCKED/);
  assert.match(r.stdout, /obligation/i);
});

test("unit-lineage: an empty obligations table is BLOCKED (F11)", (t) => {
  const { root } = makeRepo(t, { obligations: "empty" });
  const r = lineage(root);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /LINEAGE BLOCKED/);
  assert.match(r.stdout, /empty/i);
});

test("unit-lineage: an open obligation row is BLOCKED, naming the id", (t) => {
  const { root } = makeRepo(t, { obligations: "open" });
  const r = lineage(root);
  assert.equal(r.status, 1);
  assert.match(r.stdout, /LINEAGE BLOCKED/);
  assert.match(r.stdout, /O1/, "the verdict names the open obligation id");
});

// The ledger's section ends at the nearest `##`/`###` heading. Preferring a
// `###` found anywhere sliced through the following `##` sections, so the ledger
// parsed the Findings table as its own rows and reported those ids as open
// obligations — every unit doc carrying a findings table failed lineage.
test("unit-lineage: a later `###` heading never leaks the Findings table into the ledger", (t) => {
  const { root } = makeRepo(t, { obligations: "verified" });
  const specPath = path.join(root, UNIT_DIR, "SPEC.md");
  const spec = fs.readFileSync(specPath, "utf8");
  const findings =
    "\n## Findings\n\n| id | S# / file:line | axis | severity | impact | class | route |\n" +
    "|---|---|---|---|---|---|---|\n" +
    "| F7 | S4 · x.mjs:1 | mergeability | high | blocking | source | fold — an open repair |\n" +
    "\n## Review verdict\n\n### Cycle 1 — 2026-10-27\n\n```\nREVIEW-VERDICT: FAIL\n```\n";
  fs.writeFileSync(specPath, spec + findings);
  const r = lineage(root);
  assert.equal(r.status, 0, `must pass, got ${r.status}: ${r.stdout}${r.stderr}`);
  assert.match(r.stdout, /obligations closed \(1\)/, "only the ledger's own row counts");
});

test("unit-lineage: an explicit n/a obligations row passes", (t) => {
  const { root } = makeRepo(t, { obligations: "na" });
  const r = lineage(root);
  assert.equal(r.status, 0, `must pass, got ${r.status}: ${r.stdout}${r.stderr}`);
  assert.match(r.stdout, /LINEAGE OK — lane-era/);
});

// F14 — `n/a` in the obligation-id column must not close a `planned` row
// (only the status column determines closure per LEDGERS.md)
test("unit-lineage: n/a in obligation-id column + planned status is BLOCKED (F14)", (t) => {
  const { root } = makeRepo(t, { obligations: "na" });
  // replace the n/a row with an n/a-id + planned row
  const specPath = path.join(root, UNIT_DIR, "SPEC.md");
  const spec = fs.readFileSync(specPath, "utf8");
  const replaced = spec.replace(
    `| n/a | none | no normative behaviour in this fix | — | — | — | — | — | n/a: truly no obligations |`,
    `| n/a: not applicable | AC1 | fallback use | P1 | task | unit-lane | cmd | evidence | planned |`
  );
  fs.writeFileSync(specPath, replaced);
  const r = lineage(root);
  assert.equal(r.status, 1, `n/a-id + planned must BLOCK: ${r.stdout}`);
  assert.match(r.stdout, /LINEAGE BLOCKED/);
  assert.match(r.stdout, /n\/a: not applicable/, "the verdict names the open obligation id");
});

// F15 — "never both" enforced: embedded closed ledger + separate open file = BLOCKED
test("unit-lineage: embedded+separate-file ledgers (never both) is BLOCKED (F15)", (t) => {
  const { root } = makeRepo(t, { obligations: "verified" });
  // add a separate-file ledger with an open row
  fs.writeFileSync(path.join(root, UNIT_DIR, "planning-obligations.md"),
    `| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |\n|---|---|---|---|---|---|---|---|---|---|\n| O2 | AC2 | secondary | P2 | task | unit-lane | cmd | evidence | planned |\n`);
  const r = lineage(root);
  assert.equal(r.status, 1, `never both must BLOCK: ${r.stdout}`);
  assert.match(r.stdout, /LINEAGE BLOCKED/);
  assert.match(r.stdout, /never both/i, "the reason cites the never-both rule");
});

test("unit-lineage: a planted progress.md cannot select a weaker gate (F10)", (t) => {
  const { root } = makeRepo(t, { obligations: "open" });
  // an author-planted receipt that does not re-derive (no bound digest at all):
  // the legacy path must not open, and the lane-era checks must still apply
  fs.writeFileSync(path.join(root, UNIT_DIR, "progress.md"), "## Pre-execution review receipt v1 — plan\n- Review: forged · Verdict: plan-review-pass\n");
  datedCommit(root, "fixture: plant a receipt");
  const r = lineage(root);
  assert.equal(r.status, 1, `the planted receipt must not dodge the obligations check: ${r.stdout}`);
  assert.match(r.stdout, /LINEAGE BLOCKED/);
  assert.match(r.stdout, /O1/, "the lane-era obligations check still ran and names the open id");
});

test("unit-lineage: a verifying plan receipt takes the legacy path", (t) => {
  const { root } = makeRepo(t, { acceptance: true, obligations: "verified" });
  recordPlanReceipt(root);
  const r = lineage(root);
  assert.equal(r.status, 0, `must pass, got ${r.status}: ${r.stdout}${r.stderr}`);
  assert.match(r.stdout, /LINEAGE OK — legacy/, "a re-deriving receipt is the legacy path");
});

test("unit-lineage: a stale legacy receipt falls through to the lane-era checks, never deadlocks", (t) => {
  const { root } = makeRepo(t, { acceptance: true, obligations: "verified" });
  recordPlanReceipt(root);
  // move a bound artifact after the receipt: the receipt no longer re-derives
  fs.writeFileSync(path.join(root, UNIT_DIR, "ACCEPTANCE.md"), "# Acceptance\n\n- A1 the toy works.\n- A2 tampered after the receipt.\n");
  datedCommit(root, "fixture: tamper a bound artifact");
  const r = lineage(root);
  assert.equal(r.status, 0, `a genuinely lane-era-valid surface must not deadlock: ${r.stdout}${r.stderr}`);
  assert.match(r.stdout, /LINEAGE OK — lane-era/, "the fall-through re-judges the unit on its own surface");
});

test("unit-lineage: a stale legacy receipt on a doc without lane-era surface stays BLOCKED", (t) => {
  const { root } = makeRepo(t, { acceptance: true, obligations: "verified" });
  recordPlanReceipt(root);
  const specPath = path.join(root, UNIT_DIR, "SPEC.md");
  fs.writeFileSync(specPath, fs.readFileSync(specPath, "utf8").replace(/[\s\S]*?## Triaged steps/, "## Triaged steps"));
  fs.writeFileSync(path.join(root, UNIT_DIR, "ACCEPTANCE.md"), "# Acceptance\n\n- A1 tampered.\n");
  datedCommit(root, "fixture: tamper bound artifact and strip triage block");
  const r = lineage(root);
  assert.equal(r.status, 1, `the receipt no longer re-derives and no lane-era surface remains: ${r.stdout}`);
  assert.match(r.stdout, /LINEAGE BLOCKED/);
});

test("audit-pr gate 1 routes through the machine surface and retracts the phantom digest (F9)", () => {
  const gates = read("skills/audit-pr/references/02_CLOSURE_AND_SCOPE_GATES.md");
  assert.match(gates, /bunx -y @gtrabanco\/agentic-workflow@[^\n]* unit-lineage/, "gate 1 must name its machine surface");
  assert.match(gates, /LINEAGE OK/, "the fixed verdict vocabulary the gate reads must be named");
  assert.ok(!/digest of the triage block/.test(gates), "F9: the paragraph claiming a triage digest is retracted");
  assert.match(gates, /pre-execution-snapshot verify --stage/, "the legacy verify recipe stays named (F1-fold regression pin)");
});

// ── stages, the one reader's evidence rule, and the branch resolver ────────
//
// Issue #842: the coded verdict had exactly one invocation point (`audit-pr`),
// so a lane could finish its plan step with zero ledgers and pay for it as a
// late audit blocker. These cases pin the two stages the fix adds (`plan` — the
// ledger exists and re-derives, the rows may still be `planned`; `close` — today's
// semantics, unchanged), the evidence rule the one reader now applies to an
// `n/a` row, the fail-closed row shape the relay reader used to own alone, and
// the branch resolver the push-time gate step runs.

/** The lineage verdict for the fixture's branch, resolved from `HEAD`. */
const lineageBranch = (root: string, ...args: string[]) => spawnSync(process.execPath, [BIN, "unit-lineage", "--branch", "--root", root, ...args], {
  cwd: root, encoding: "utf8", timeout: 120000,
});

/** Check the fixture repo out on `branch`. */
const onBranch = (root: string, branch: string): string => git(root, "checkout", "-q", "-b", branch);

test("stage plan: a declared-but-unrun ledger passes — the due piece is the ledger, not the closure", (t) => {
  const { root } = makeRepo(t, { obligations: "planned" });
  const r = lineage(root, "--stage", "plan");
  assert.equal(r.status, 0, `plan stage must pass a planned row: ${r.stdout}${r.stderr}`);
  assert.match(r.stdout, /LINEAGE OK/, "the verdict is the ordinary OK line");
  assert.match(r.stdout, /stage plan/, "the verdict names the stage it judged");
});

test("stage plan: an evidenced n/a row is a full pass (the issue's `n/a: <reason>` answer)", (t) => {
  const { root } = makeRepo(t, { obligations: "na" });
  const r = lineage(root, "--stage", "plan");
  assert.equal(r.status, 0, `plan stage must pass an evidenced n/a row: ${r.stdout}${r.stderr}`);
  assert.match(r.stdout, /stage plan/);
});

test("stage plan: a blank status is refused — an unpriced row is not a declaration", (t) => {
  const { root } = makeRepo(t, { obligations: "blank" });
  const r = lineage(root, "--stage", "plan");
  assert.equal(r.status, 1, `a blank status must be refused: ${r.stdout}`);
  assert.match(r.stdout, /LINEAGE BLOCKED/);
  assert.match(r.stdout, /O1/, "the verdict names the row");
});

test("stage plan: an absent ledger is refused, exactly as at close", (t) => {
  const { root } = makeRepo(t, { obligations: null });
  const r = lineage(root, "--stage", "plan");
  assert.equal(r.status, 1);
  assert.match(r.stdout, /no obligation ledger found/);
});

test("stage plan: a zero-row ledger is refused, exactly as at close", (t) => {
  const { root } = makeRepo(t, { obligations: "empty" });
  const r = lineage(root, "--stage", "plan");
  assert.equal(r.status, 1);
  assert.match(r.stdout, /empty/);
});

test("stage close is the default: a planned row still blocks, and the verdict names close", (t) => {
  const { root } = makeRepo(t, { obligations: "planned" });
  const implicit = lineage(root);
  assert.equal(implicit.status, 1, "no --stage is the close stage");
  assert.match(implicit.stdout, /O1/);
  const explicit = lineage(root, "--stage", "close");
  assert.equal(explicit.status, 1);
  assert.match(explicit.stdout, /stage close/);
});

test("an n/a row with no evidence is open at close — LEDGERS.md §2's own rule", (t) => {
  const { root } = makeRepo(t, { obligations: "bare-na" });
  const r = lineage(root, "--stage", "close");
  assert.equal(r.status, 1, `a bare n/a must not close a row: ${r.stdout}`);
  assert.match(r.stdout, /LINEAGE BLOCKED/);
  assert.match(r.stdout, /n\/a/, "the reason names the evidence the row is missing");
});

test("an n/a row whose reason is inline still closes the row (no regression on the shipped fixtures)", (t) => {
  const { root } = makeRepo(t, { obligations: "na" });
  const r = lineage(root, "--stage", "close");
  assert.equal(r.status, 0, `an inline reason is evidence: ${r.stdout}${r.stderr}`);
});

test("a row carrying fewer cells than the header is refused by name, never dropped", (t) => {
  const { root } = makeRepo(t, { obligations: "short-row" });
  const r = lineage(root);
  assert.equal(r.status, 1, `a malformed row must refuse, got ${r.status}: ${r.stdout}`);
  assert.match(r.stdout, /cells/, "the reason names the cell count");
});

test("a row carrying more cells than the header is refused by name too — one rule, both directions", (t) => {
  const { root } = makeRepo(t, { obligations: "long-row" });
  const r = lineage(root);
  assert.equal(r.status, 1, `a doubled pipe must refuse: ${r.stdout}`);
  assert.match(r.stdout, /carries 10 cells/);
  assert.match(r.stdout, /header declares 9/);
});

test("stage: an unknown value is a usage error, never a silent default", (t) => {
  const { root } = makeRepo(t, { obligations: "verified" });
  const r = lineage(root, "--stage", "whenever");
  assert.equal(r.status, 2, `an unknown stage must be refused: ${r.stdout}`);
  assert.match(r.stderr, /--stage/);
});

test("--branch resolves the unit the branch names, and verifies it", (t) => {
  const { root } = makeRepo(t, { obligations: "planned" });
  onBranch(root, "fix/2999-lane-era");
  const r = lineageBranch(root, "--stage", "plan");
  assert.equal(r.status, 0, `the branch's unit must pass at plan stage: ${r.stdout}${r.stderr}`);
  assert.match(r.stdout, /2999-lane-era/, "the verdict names the unit it judged");
});

test("--branch answers n/a and exits 0 when the branch names no unit", (t) => {
  const { root } = makeRepo(t, { obligations: "planned" });
  onBranch(root, "chore/bump-the-tools");
  const r = lineageBranch(root);
  assert.equal(r.status, 0, `no unit is not a failure: ${r.stdout}${r.stderr}`);
  assert.match(r.stdout, /no unit/i, "the verdict says why it judged nothing");
});

test("--branch on a detached head answers n/a and exits 0", (t) => {
  const { root } = makeRepo(t, { obligations: "planned" });
  git(root, "checkout", "-q", "--detach");
  const r = lineageBranch(root);
  assert.equal(r.status, 0, `a detached head resolves no branch: ${r.stdout}${r.stderr}`);
  assert.match(r.stdout, /no unit/i);
});

test("--unit and --branch are mutually exclusive — both is a usage refusal", (t) => {
  // The usage line declares `(--unit <slug> | --branch)`; silently preferring
  // one selector discards the other with no stderr (correction batch, EXTERNAL
  // VERIFY F3), so the pair is refused before either resolves.
  const { root } = makeRepo(t, { obligations: "planned" });
  onBranch(root, "fix/2999-lane-era");
  const r = lineageBranch(root, "--stage", "plan", "--unit", "2999-lane-era");
  assert.equal(r.status, 2, `both selectors must be refused as usage: ${r.stdout}${r.stderr}`);
  assert.match(r.stderr, /not both/, "the refusal names the conflict");
});

test("audit-pr's gate keeps the close default — it passes no --stage", () => {
  const gates = read("skills/audit-pr/references/02_CLOSURE_AND_SCOPE_GATES.md");
  assert.match(gates, /bunx -y @gtrabanco\/agentic-workflow@[^\n]* unit-lineage/, "gate 1 still names its machine surface");
  assert.ok(!/unit-lineage[^\n]*--stage/.test(gates), "the merge gate reads the close stage by leaving --stage off");
});

// The pi package's `planLedger` guard imports this module (issue #842 S4), so
// the tsc build emits a declaration for it — the `tool-choice/policy` convention.
// The declaration is compared against the module, never trusted: a runtime export
// with no declaration (or the reverse) is the drift this case exists to catch.
test("the emitted declaration declares exactly the module's exports (issue #842)", async () => {
  const source = read("packages/agentic-workflow/dist/unit-lineage/index.d.ts");
  const declared = [...source.matchAll(/export declare (?:const|function|interface|class) (\w+)/g)].map((match) => match[1]);
  const module = await import("../src/unit-lineage/index.ts");
  const runtime = Object.keys(module).filter((key) => key !== "default");
  assert.deepEqual(declared.sort(), runtime.sort(), "index.d.ts and index.ts export different names");
});

test("the planLedger guard reads this module instead of a second obligations reader (issue #842 IR1)", () => {
  const guard = read("packages/pi-core/src/guards/plan-ledger.ts");
  assert.match(guard, /"@gtrabanco\/agentic-workflow\/unit-lineage"/, "the one implementation is imported");
  assert.match(guard, /obligationsVerdict/, "the verdict function is what it calls");
  assert.match(guard, /planOutputsPresent/, "the due-condition is the module's too");
  assert.ok(!/obligation-id\s*\|/.test(guard), "no second copy of the ledger grammar survives in the guard");
});
