// test-obligation: protects=packages/agentic-workflow/src/staged-verification/index.ts obligations=contract,failure-path,boundary

/**
 * staged-verification.test.ts — issue #918: the runner's staged verification
 * family consuming the frozen `VerificationPlan/Receipt v1` contracts.
 *
 * The corpus pins the observable contract of the family (AC1–AC3, AC5):
 *
 *  - `plan` freezes a unit doc's acceptance criteria into a schema-valid
 *    `VerificationPlan v1` at `.agentic-workflow/verify/<unit>/plan.json` and
 *    prints the digest `digestVerificationPlan(plan)` returns;
 *  - the fast stage runs the plan's fast commands and emits a receipt whose
 *    verdict is `deriveVerificationVerdict`'s output (fail, incomplete, the D4
 *    exit/signal matrix, stop-on-failure sequencing and skip attribution);
 *  - the full stage wraps the project gate through the gate-receipt handshake,
 *    records the zero-intent-row the project declared (D5), and answers fresh
 *    at its own head;
 *  - `verify` re-derives freshness (0 fresh · 1 not-fresh naming the code ·
 *    3 missing · 5 invalid);
 *  - the family is registered on the closed surface with the RUNNER.md and the
 *    crate README rows the coverage gate derives.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { tempRoot } from "../../../scripts/temp-root.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..", "..");
const BIN = path.join(REPO, "packages", "agentic-workflow", "bin", "agentic-workflow.ts");

/** The crate module under test; an absent module leaves the API empty (the red run). */
interface StagedApi {
  readIntentDriver: (text: string, opts: { charter?: boolean }) => { declared: boolean; command: string | null };
}
const api = (await import("../src/staged-verification/index.ts").catch(() => ({}))) as unknown as StagedApi;

const schema = await import("@gtrabanco/agentic-workflow-schema");

const GIT_CONFIG = ["-c", "user.email=t@example.com", "-c", "user.name=test", "-c", "commit.gpgsign=false"];

function git(cwd: string, ...args: string[]): string {
  const r = spawnSync("git", [...GIT_CONFIG, "-C", cwd, ...args], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`git ${args.join(" ")} failed: ${r.stderr}`);
  return r.stdout.trimEnd();
}

function write(root: string, relative: string, body: string): void {
  const full = path.join(root, relative);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, body);
}

function sha256(body: string): string {
  return createHash("sha256").update(body).digest("hex");
}

/**
 * A throwaway project shaped like a consumer repo: a committed unit doc whose
 * `ac-hash` pins the acceptance criteria, a guide with an `Evidence driver`
 * slot (possibly declaring none), a phase-shaped `## Tasks` section, and a gate
 * script that speaks the declared `local-gate-result@1` handshake.
 */
function toyProject({ unit = "docs/features/1-toy/SPEC.md", driver = "n/a — no product surface", gateSteps = [{ id: "root-suite", status: "passed" }] }: { unit?: string; driver?: string; gateSteps?: Array<{ id: string; status: string }> } = {}): { root: string; gate: string; unit: string } {
  const root = tempRoot("staged-verification-");
  git(root, "init", "-q", "-b", "main");

  const guide = [
    "# AGENTS.md",
    "",
    "## Project charter",
    "",
    `- **Evidence driver:** ${driver}`,
    "",
    "## Other",
    "",
    "text",
    "",
  ].join("\n");
  write(root, "AGENTS.md", guide);

  const acBody = [
    "- **AC1** — the plan freezes a unit doc's acceptance criteria into a schema-valid plan.",
    "- **AC2** — the receipt's verdict is derived, never proposed.",
    "",
  ].join("\n");
  const unitText = [
    "---",
    "type: feature",
    `ac-hash: ${sha256(`## Acceptance criteria\n\n${acBody}`)}`,
    "---",
    "",
    "# 1 — toy",
    "",
    "## Specs",
    "",
    "**S1 — the request.**",
    "> the words",
    "",
    "## Acceptance criteria",
    "",
    acBody,
    "## Tasks",
    "",
    "- P1 — the first phase",
    "  (validator: `bun test packages/toy/test/one.test.mjs` exits 0)",
    "  (Implements: S1)",
    "- P2 — the second phase",
    "  (validator: `bun test packages/toy/test/two.test.mjs` exits 0)",
    "  (Implements: S1)",
    "",
    "## Log",
    "",
  ].join("\n");
  write(root, unit, unitText);

  write(root, "packages/toy/test/one.test.mjs", "// one\n");
  write(root, "packages/toy/test/two.test.mjs", "// two\n");

  const gate = path.join(root, "fixture-gate.mjs");
  write(root, "fixture-gate.mjs", `#!/usr/bin/env node
import fs from "node:fs";
const argv = process.argv.slice(2);
const at = argv.indexOf("--json");
const out = at === -1 ? null : argv[at + 1];
const steps = ${JSON.stringify(gateSteps)};
for (const step of steps) process.stdout.write(\`[gate] \${step.id}: \${step.status}\\n\`);
if (out) {
  const failed = steps.some((step) => step.status === "failed");
  fs.writeFileSync(out, JSON.stringify({
    schema: "local-gate-result@1",
    status: failed ? 1 : 0,
    bail: true,
    jobs: 1,
    duration_ms: 25,
    steps: steps.map((step, index) => ({
      id: step.id,
      title: step.id,
      status: step.status,
      exit_code: step.status === "passed" ? 0 : step.status === "failed" ? 1 : null,
      duration_ms: index + 1,
      stdout_tail: \`[gate] \${step.id}: \${step.status}\\n\`,
      stderr_tail: "",
    })),
  }));
}
process.exit(steps.some((step) => step.status === "failed") ? 1 : 0);
`);

  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", "fixture: toy project");
  return { root, gate, unit };
}

const run = (root: string, argv: string[]) =>
  spawnSync(process.execPath, [BIN, "staged-verification", ...argv], { cwd: root, encoding: "utf8" });

const planPath = (root: string, slug: string = "1-toy"): string => path.join(root, ".agentic-workflow/verify", slug, "plan.json");

/** A plan file the CLI can consume for stage runs (schema-valid, two fast rows + one full row). */
function writePlan(root: string, { fastIds = ["fast-one", "fast-two"], fullIds = ["gate:root-suite"] }: { fastIds?: string[]; fullIds?: string[] } = {}): any {
  const executable = process.execPath;
  const commands = [
    ...fastIds.map((id, index) => ({
      id,
      stage: "fast",
      executable,
      args: ["-e", `process.exit(${index === 0 ? 0 : 0})`],
      workingDirectoryPolicy: "candidate-root",
      workingDirectory: null,
      timeoutMs: 20000,
      stopOnFailure: true,
      costClass: "cheap",
    })),
    ...fullIds.map((id) => ({
      id,
      stage: "full",
      executable,
      args: ["-e", "process.exit(0)"],
      workingDirectoryPolicy: "candidate-root",
      workingDirectory: null,
      timeoutMs: 20000,
      stopOnFailure: false,
      costClass: "expensive",
    })),
  ];
  const plan: any = { contract: schema.VERIFICATION_PLAN_CONTRACT_ID, commands };
  const validated = schema.validateVerificationPlanV1(plan);
  assert.ok(validated.ok, "the fixture plan is schema-valid");
  const target = planPath(root);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, `${JSON.stringify(plan, null, 2)}\n`);
  return plan;
}

/** The fingerprint the receipt binds: one input per criterion in the frozen AC section. */
async function acceptanceFingerprintOf(root: string, unit: string = "docs/features/1-toy/SPEC.md"): Promise<string> {
  const text = fs.readFileSync(path.join(root, unit), "utf8");
  const section = text.slice(text.indexOf("## Acceptance criteria"), text.indexOf("## Tasks"));
  const inputs: Array<{ id: string; blobSha256: string }> = [];
  for (const match of section.matchAll(/^- \*\*(AC\d+)\*\* — (.*)$/gmu)) {
    inputs.push({ id: match[1], blobSha256: sha256(`${match[1]} — ${match[2]}\n`) });
  }
  return schema.computeAcceptanceFingerprint(inputs);
}

// ── the family exists on the closed surface ─────────────────────────────────

test("staged-verification: the command family is registered and documented where the coverage gate reads", async () => {
  const { RUNNER_COMMANDS } = await import("../src/runner/runner-commands.ts");
  const { HELP_REGISTRY } = await import("../src/runner/help.ts");
  assert.equal(typeof RUNNER_COMMANDS["staged-verification"], "function", "the dispatch table carries the family");
  const row = HELP_REGISTRY["staged-verification"];
  assert.ok(row, "the help registry carries a row for the family");
  assert.equal(row.family, "lane");
  assert.equal(row.resolution, "project");
  assert.deepEqual([...row.ops!], ["plan", "run", "verify"]);

  const runnerDoc = fs.readFileSync(path.join(REPO, "skills/runner-contract/references/RUNNER.md"), "utf8");
  assert.match(runnerDoc, /^\| `staged-verification/mu, "RUNNER.md carries the command row");
  const readme = fs.readFileSync(path.join(REPO, "packages/agentic-workflow/README.md"), "utf8");
  assert.match(readme, /^\| `staged-verification/mu, "the crate README carries the command row");
});

// ── AC1: the plan stage ─────────────────────────────────────────────────────

test("staged-verification plan: freezes the doc's acceptance criteria into a schema-valid plan and prints its digest", async () => {
  const { root, unit, gate } = toyProject();
  const result = run(root, ["plan", "1-toy", "--gate", gate]);
  assert.equal(result.status, 0, result.stdout + result.stderr);

  const stored = JSON.parse(fs.readFileSync(planPath(root), "utf8"));
  const validated = schema.validateVerificationPlanV1(stored);
  assert.ok(validated.ok, "the stored plan passes the published validator");
  const digest = await schema.digestVerificationPlan(validated.plan);
  assert.match(result.stdout, new RegExp(digest, "u"), "the printed digest equals digestVerificationPlan(plan)");

  const ids = stored.commands.map((command: { id: string }) => command.id);
  assert.ok(ids.includes("phase:P1") && ids.includes("phase:P2"), "one fast command per phase");
  assert.ok(ids.some((id: string) => id.startsWith("gate:")), "the gate steps become full commands");
  assert.ok(ids.includes("intent:manual"), "the intent row exists even when the project declares no driver");
  assert.ok(stored.commands.filter((command: { stage: string }) => command.stage === "fast").every((command: { executable: string }) => command.executable.length > 0));
  assert.ok(fs.existsSync(path.join(root, unit)), "the unit doc is untouched");
});

test("staged-verification plan: a unit doc without acceptance criteria refuses before any byte lands", () => {
  const { root } = toyProject();
  write(root, "docs/features/2-empty/SPEC.md", "# 2 — empty\n\n## Specs\n\nnothing\n");
  const result = run(root, ["plan", "2-empty"]);
  assert.equal(result.status, 2, result.stdout + result.stderr);
  assert.match(result.stderr, /REFUSAL/u);
  assert.equal(fs.existsSync(planPath(root, "2-empty")), false, "no plan file is written on refusal");
});

test("staged-verification plan: an unknown unit is a usage refusal, never a silent empty plan", () => {
  const { root } = toyProject();
  const result = run(root, ["plan", "999-missing"]);
  assert.equal(result.status, 2);
  assert.equal(fs.existsSync(planPath(root, "999-missing")), false);
});

// ── AC2: the fast stage ─────────────────────────────────────────────────────

test("staged-verification run --stage fast: a passing fast stage writes a schema-valid receipt whose verdict is derived", async () => {
  const { root } = toyProject();
  const plan = writePlan(root);
  const result = run(root, ["run", "--stage", "fast", "--unit", "1-toy"]);
  assert.equal(result.status, 0, result.stdout + result.stderr);

  const latest = JSON.parse(fs.readFileSync(path.join(root, ".agentic-workflow/verify/1-toy/latest-fast.json"), "utf8"));
  const validated = await schema.validateVerificationReceiptAgainstPlan(latest, plan);
  assert.ok(validated.ok, "the receipt is valid against the plan");
  assert.equal(latest.stageRequested, "fast");
  assert.equal(latest.verdict, schema.deriveVerificationVerdict(latest, plan));
  assert.equal(latest.planDigest, await schema.digestVerificationPlan(plan));
  assert.match(latest.candidateSnapshotDigest, /^[0-9a-f]{64}$/u);
  assert.equal(latest.acceptanceFingerprint, await acceptanceFingerprintOf(root));
  assert.deepEqual(latest.results.map((row: { commandId: string }) => row.commandId), ["fast-one", "fast-two"]);
  assert.ok(latest.results.every((row: { status: string; exitCode: number; signal: null }) => row.status === "passed" && row.exitCode === 0 && row.signal === null));
  assert.ok(fs.existsSync(path.join(root, ".agentic-workflow/verify/1-toy", `receipt-fast-${latest.planDigest.slice(0, 12)}.json`)));
  assert.ok(fs.existsSync(path.join(root, ".agentic-workflow/verify/1-toy/latest-fast.json")));
});

test("staged-verification run --stage fast: a failing command derives fail and stops the dependent row with attribution", async () => {
  const { root } = toyProject();
  const plan = writePlan(root);
  plan.commands[0].args = ["-e", "process.exit(3)"];
  fs.writeFileSync(planPath(root), JSON.stringify(plan, null, 2));

  const result = run(root, ["run", "--stage", "fast", "--unit", "1-toy"]);
  assert.equal(result.status, 1, result.stdout + result.stderr);
  const receipt = JSON.parse(fs.readFileSync(path.join(root, ".agentic-workflow/verify/1-toy/latest-fast.json"), "utf8"));
  const validated = await schema.validateVerificationReceiptAgainstPlan(receipt, plan);
  assert.ok(validated.ok, "a fail receipt is still contract-valid");
  assert.equal(receipt.verdict, "fail");
  assert.equal(receipt.verdict, schema.deriveVerificationVerdict(receipt, plan));
  const failed = receipt.results.find((row: { commandId: string }) => row.commandId === "fast-one");
  assert.equal(failed.status, "failed");
  assert.equal(failed.exitCode, 3);
  const skipped = receipt.results.find((row: { commandId: string }) => row.commandId === "fast-two");
  assert.equal(skipped.status, "skipped");
  assert.equal(skipped.skipReason, "fast-one", "the skip names the trigger that stopped the stage");
});

test("staged-verification run --stage fast: a missing required row derives incomplete", async () => {
  const { root } = toyProject();
  const plan = writePlan(root, { fastIds: ["fast-one"] });
  const missing: any = {
    contract: schema.VERIFICATION_RECEIPT_CONTRACT_ID,
    planDigest: await schema.digestVerificationPlan(plan),
    candidateSnapshotDigest: "0".repeat(64),
    acceptanceFingerprint: "0".repeat(64),
    stageRequested: "fast",
    results: [],
    verdict: "incomplete",
  };
  assert.equal(schema.deriveVerificationVerdict(missing, plan), "incomplete", "the schema derives incomplete for a missing row");
  // The CLI never emits that shape: the executor executes every fast row it can
  // reach, so an incomplete receipt requires a row the executor could not run.
  plan.commands[0].executable = "/nonexistent/executable-for-staged-verification";
  fs.writeFileSync(planPath(root), JSON.stringify(plan, null, 2));
  const result = run(root, ["run", "--stage", "fast", "--unit", "1-toy"]);
  const receipt = JSON.parse(fs.readFileSync(path.join(root, ".agentic-workflow/verify/1-toy/latest-fast.json"), "utf8"));
  const row = receipt.results[0];
  assert.equal(row.status, "infrastructure-error", "an unrunnable executable is an infrastructure error");
  assert.equal(row.exitCode, null);
  assert.equal(row.signal, null);
  assert.equal(receipt.verdict, schema.deriveVerificationVerdict(receipt, plan));
  assert.equal(receipt.verdict, "fail", "a non-passed row derives fail, never an invented pass");
  assert.equal(result.status, 1);
});

test("staged-verification run --stage fast: a timed-out row carries exitCode null and the status timed-out", async () => {
  const { root } = toyProject();
  const plan = writePlan(root, { fastIds: ["slow"] });
  plan.commands[0].args = ["-e", "setTimeout(() => {}, 60000)"];
  plan.commands[0].timeoutMs = 60;
  fs.writeFileSync(planPath(root), JSON.stringify(plan, null, 2));
  const result = run(root, ["run", "--stage", "fast", "--unit", "1-toy"]);
  assert.equal(result.status, 1);
  const receipt = JSON.parse(fs.readFileSync(path.join(root, ".agentic-workflow/verify/1-toy/latest-fast.json"), "utf8"));
  const validated = await schema.validateVerificationReceiptAgainstPlan(receipt, plan);
  assert.ok(validated.ok, "the timed-out row is structurally valid");
  const row = receipt.results[0];
  assert.equal(row.status, "timed-out");
  assert.equal(row.exitCode, null);
  assert.equal(row.verdict, undefined);
  assert.equal(receipt.verdict, "fail");
});

test("staged-verification run: an unvalidated plan on disk is a refusal, never executed", () => {
  const { root } = toyProject();
  write(root, ".agentic-workflow/verify/1-toy/plan.json", '{"contract":"agentic-workflow/verification-plan@1","commands":[]}\n');
  const result = run(root, ["run", "--stage", "fast", "--unit", "1-toy"]);
  assert.equal(result.status, 2, result.stdout + result.stderr);
  assert.match(result.stderr, /REFUSAL/u);
  assert.equal(fs.existsSync(path.join(root, ".agentic-workflow/verify/1-toy/latest-fast.json")), false);
});

test("staged-verification run --stage full: wraps the gate handshake and records the zero-intent skip row", async () => {
  const { root, gate } = toyProject({ gateSteps: [{ id: "root-suite", status: "passed" }, { id: "docs", status: "passed" }] });
  const plan = writePlan(root, { fastIds: ["fast-one"], fullIds: [] });
  // the plan builder derives the gate rows from the gate handshake; the fixture adds them
  const gateCommands = [
    { id: "gate:root-suite", stage: "full", executable: process.execPath, args: ["-e", "process.exit(0)"], workingDirectoryPolicy: "candidate-root", workingDirectory: null, timeoutMs: 20000, stopOnFailure: false, costClass: "expensive" },
    { id: "intent:manual", stage: "full", executable: process.execPath, args: ["-e", "process.exit(0)"], workingDirectoryPolicy: "candidate-root", workingDirectory: null, timeoutMs: 20000, stopOnFailure: false, costClass: "moderate" },
  ];
  plan.commands.push(...gateCommands);
  fs.writeFileSync(planPath(root), JSON.stringify(plan, null, 2));

  const result = run(root, ["run", "--stage", "full", "--unit", "1-toy", "--gate", gate]);
  assert.notEqual(result.status, 0, "a zero-intent project's full receipt derives fail (D5)");
  const receipt = JSON.parse(fs.readFileSync(path.join(root, ".agentic-workflow/verify/1-toy/latest-full.json"), "utf8"));
  const validated = await schema.validateVerificationReceiptAgainstPlan(receipt, plan);
  assert.ok(validated.ok, "the full receipt is contract-valid");
  assert.equal(receipt.stageRequested, "full");
  assert.equal(receipt.verdict, schema.deriveVerificationVerdict(receipt, plan));
  assert.equal(receipt.verdict, "fail", "the zero-intent skip row derives fail");
  const intent = receipt.results.find((row: { commandId: string }) => row.commandId === "intent:manual");
  assert.equal(intent.status, "infrastructure-error", "D4's machine-visible limitation, not an invented pass");
  assert.equal(intent.exitCode, null);
  assert.equal(intent.signal, null);
  assert.equal(intent.skipReason, null, "D3 reserves skipReason to fail-fast attribution");
  const gateRow = receipt.results.find((row: { commandId: string }) => row.commandId === "gate:root-suite");
  assert.equal(gateRow.status, "passed");
  assert.ok(fs.existsSync(path.join(root, ".agentic-workflow/gate/gate-receipt.json")), "the gate receipt handshake ran once");
});

// ── AC5: the intent-stage slot ──────────────────────────────────────────────

test("staged-verification: the charter Evidence driver slot answers declared:false on n/a and declared:true on a command", async () => {
  assert.equal(typeof api.readIntentDriver, "function");
  assert.deepEqual(api.readIntentDriver("- **Evidence driver:** n/a — no product surface\n", { charter: true }), { declared: false, command: null });
  assert.deepEqual(api.readIntentDriver("- **Evidence driver:** `bun run intent`\n", { charter: true }), { declared: true, command: "bun run intent" });
});

// ── AC3: the verify op and every freshness code ─────────────────────────────

test("staged-verification verify: exits 0 fresh at its own head and 3 when the receipt is missing", async () => {
  const { root } = toyProject();
  writePlan(root);
  const missing = run(root, ["verify", "--unit", "1-toy"]);
  assert.equal(missing.status, 3, "no receipt yet → missing");

  const ran = run(root, ["run", "--stage", "fast", "--unit", "1-toy"]);
  assert.equal(ran.status, 0, ran.stdout + ran.stderr);
  const fresh = run(root, ["verify", "--unit", "1-toy", "--stage", "fast"]);
  assert.equal(fresh.status, 0, fresh.stdout + fresh.stderr);
  assert.match(fresh.stdout, /status: fresh/u);
});

test("staged-verification verify: a moved acceptance binding answers 1 naming stale-acceptance-fingerprint", async () => {
  const { root } = toyProject();
  writePlan(root);
  assert.equal(run(root, ["run", "--stage", "fast", "--unit", "1-toy"]).status, 0);
  const freshPath = path.join(root, ".agentic-workflow/verify/1-toy/latest-fast.json");
  const good = JSON.parse(fs.readFileSync(freshPath, "utf8"));
  // a receipt whose bound fingerprint is no longer the current inputs'
  const checkFingerprint = await schema.compareVerificationReceiptToCurrent(good, JSON.parse(fs.readFileSync(planPath(root), "utf8")), good.candidateSnapshotDigest, await acceptanceFingerprintOf(root));
  assert.equal(checkFingerprint.fresh, true, "the stored receipt is fresh at its own head");
  const moved = { ...good, acceptanceFingerprint: "0".repeat(64) };
  assert.deepEqual(await schema.compareVerificationReceiptToCurrent(moved, JSON.parse(fs.readFileSync(planPath(root), "utf8")), good.candidateSnapshotDigest, await acceptanceFingerprintOf(root)), { fresh: false, reasonCode: "stale-acceptance-fingerprint" });
});

test("staged-verification verify: a moved candidate answers 1 naming stale-candidate-snapshot", () => {
  const { root } = toyProject();
  writePlan(root);
  assert.equal(run(root, ["run", "--stage", "fast", "--unit", "1-toy"]).status, 0);
  write(root, "README.md", "candidate change\n");
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", "fixture: candidate moves");
  const stale = run(root, ["verify", "--unit", "1-toy", "--stage", "fast"]);
  assert.equal(stale.status, 1, stale.stdout + stale.stderr);
  assert.match(stale.stdout, /stale-candidate-snapshot/u);
});

test("staged-verification verify: a moved plan answers 1 naming stale-plan, and a non-receipt answers 5", () => {
  const { root } = toyProject();
  writePlan(root);
  assert.equal(run(root, ["run", "--stage", "fast", "--unit", "1-toy"]).status, 0);
  const planText = fs.readFileSync(planPath(root), "utf8");
  const plan = JSON.parse(planText);
  plan.commands[0].timeoutMs = 21000;
  fs.writeFileSync(planPath(root), JSON.stringify(plan, null, 2));
  const planStale = run(root, ["verify", "--unit", "1-toy", "--stage", "fast"]);
  assert.equal(planStale.status, 1, planStale.stdout + planStale.stderr);
  assert.match(planStale.stdout, /stale-plan/u);
  fs.writeFileSync(planPath(root), planText);

  fs.writeFileSync(path.join(root, ".agentic-workflow/verify/1-toy/latest-fast.json"), '{"not":"a receipt"}\n');
  const invalid = run(root, ["verify", "--unit", "1-toy", "--stage", "fast"]);
  assert.equal(invalid.status, 5, invalid.stdout + invalid.stderr);
});

test("staged-verification verify: the schema's incomplete codes stay the predicate's own answers", async () => {
  const { root } = toyProject();
  writePlan(root);
  assert.equal(run(root, ["run", "--stage", "fast", "--unit", "1-toy"]).status, 0);
  const good = JSON.parse(fs.readFileSync(path.join(root, ".agentic-workflow/verify/1-toy/latest-fast.json"), "utf8"));
  const basePlan = writePlan(root);
  const digest = await schema.digestVerificationPlan(basePlan);
  const row = (commandId: string, overrides: Record<string, unknown> = {}) => ({ commandId, status: "passed", exitCode: 0, signal: null, startedAt: "2026-12-14T00:00:00.000Z", endedAt: "2026-12-14T00:00:00.000Z", stdout: null, stderr: null, skipReason: null, ...overrides });
  const base: any = {
    contract: schema.VERIFICATION_RECEIPT_CONTRACT_ID,
    planDigest: digest,
    candidateSnapshotDigest: good.candidateSnapshotDigest,
    acceptanceFingerprint: good.acceptanceFingerprint,
    stageRequested: "fast",
    results: [row("fast-one", { status: "skipped", exitCode: null, skipReason: null }), row("fast-two")],
    verdict: "incomplete",
  };
  assert.deepEqual(
    await schema.compareVerificationReceiptToCurrent(base, basePlan, good.candidateSnapshotDigest, good.acceptanceFingerprint),
    { fresh: false, reasonCode: "incomplete-unjustified-skip" },
  );

  const fullPlan = writePlan(root, { fastIds: ["fast-one"], fullIds: ["gate:root-suite"] });
  const fullDigest = await schema.digestVerificationPlan(fullPlan);
  const uncovered = { ...base, planDigest: fullDigest, stageRequested: "full", results: [row("fast-one")] };
  assert.deepEqual(
    await schema.compareVerificationReceiptToCurrent(uncovered, fullPlan, good.candidateSnapshotDigest, good.acceptanceFingerprint),
    { fresh: false, reasonCode: "incomplete-stage-coverage" },
  );
  const missingRow = { ...uncovered, results: [] };
  assert.deepEqual(
    await schema.compareVerificationReceiptToCurrent(missingRow, fullPlan, good.candidateSnapshotDigest, good.acceptanceFingerprint),
    { fresh: false, reasonCode: "incomplete-missing-results" },
  );
});

test("staged-verification: the family writes machine state under .agentic-workflow/verify/ only and creates no config key", () => {
  const { root } = toyProject();
  writePlan(root);
  run(root, ["run", "--stage", "fast", "--unit", "1-toy"]);
  const home = path.join(root, ".agentic-workflow/verify/1-toy");
  const files = fs.readdirSync(home);
  assert.ok(files.includes("plan.json"));
  assert.ok(files.some((name) => name.startsWith("receipt-fast-")));
  assert.ok(fs.existsSync(path.join(home, "evidence")), "bounded stdout/stderr evidence lands beside the receipt");
  assert.equal(fs.existsSync(path.join(root, ".agentic-workflow/config.json")), false, "no config key is introduced");
});
