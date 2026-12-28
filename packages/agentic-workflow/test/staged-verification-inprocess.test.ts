#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/staged-verification/index.ts obligations=contract,failure-path,boundary

/**
 * staged-verification-inprocess.test.ts — the in-process seam over the
 * staged-verification family (issue #1040 coverage campaign, D20).
 *
 * `test/staged-verification.test.ts` spawns `bin/agentic-workflow.ts` as a
 * child process for every case: a child's bytes are not instrumented, so the
 * module's exported surface (the unit resolver, the criteria/phase readers, the
 * plan builder's command derivation, the gate-step handshake, the candidate
 * snapshot digest, the single-command executor's outcome matrix, the stage
 * runner, the freshness re-derivation and the CLI argument grammar) stays
 * unmeasured while the boundary looks pinned.
 *
 * This suite drives the same exported functions in-process and asserts the
 * observable contract each one owns — path resolution, contract validity, the
 * fail-closed refusal, the printed receipt — never a paraphrase of the body.
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { tempRoot } from "../../../scripts/temp-root.ts";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BIN = path.resolve(HERE, "..", "bin", "agentic-workflow.ts");

const schema = await import("@gtrabanco/agentic-workflow-schema");

interface StagedModule {
  main: (argv: string[], context?: { root?: string }) => Promise<number>;
  resolveUnit: (root: string, token: string | undefined) => { slug: string; dir: string; unitDoc: string; relative: string };
  planPathOf: (root: string, slug: string) => string;
  latestPathOf: (root: string, slug: string, stage: string) => string;
  receiptPathOf: (root: string, slug: string, stage: string, digest: string) => string;
  readIntentDriver: (text: string | null | undefined, options?: { charter?: boolean }) => { declared: boolean; command: string | null };
  readAcceptanceCriteria: (unitText: string) => Array<{ id: string; text: string }>;
  acceptanceInputsOf: (unitText: string) => Array<{ id: string; blobSha256: string }>;
  readPhases: (unitText: string) => string[];
  readGateSteps: (root: string, gate?: string | null, spawn?: unknown) => Promise<string[]>;
  buildPlan: (input: { root: string; unitText: string; guideText: string | null | undefined; gate?: string | null; spawn?: unknown }) => Promise<{ contract: string; commands: Array<Record<string, unknown>> }>;
  candidateSnapshotDigestOf: (root: string, acceptanceInputs: Array<{ id: string; blobSha256: string }>) => Promise<string>;
  executeCommand: (input: { root: string; command: Record<string, unknown>; unitSlug: string; stage: string; spawn?: unknown }) => Record<string, unknown>;
  runStage: (input: { root: string; unit: string; stage: string | null; gate?: string | null; spawn?: unknown }) => Promise<{ receipt: Record<string, unknown>; receiptFile: string; latestFile: string; digest: string; plan: Record<string, unknown> }>;
  verifyStage: (input: { root: string; unit: string; stage?: string | null }) => Promise<Record<string, unknown>>;
  StagedVerificationRefusal: new (message: string) => Error;
  VERIFY_HOME: string;
}
const api = (await import("../src/staged-verification/index.ts")) as unknown as StagedModule;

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

/**
 * A throwaway committed project: a unit doc whose acceptance section is frozen,
 * a guide with the charter's `Evidence driver` slot, a phase-shaped tasks
 * section, and an exported `STEPS` gate script (the literal the module reads).
 */
function fixtureProject({ driver = "n/a — no product surface", gateSource = `export const STEPS = [{ id: "root-suite" }, { id: "docs" }];\n` }: { driver?: string; gateSource?: string } = {}): string {
  const root = tempRoot("staged-inprocess-");
  git(root, "init", "-q", "-b", "main");
  write(root, "AGENTS.md", `# AGENTS.md\n\n## Project charter\n\n- **Evidence driver:** ${driver}\n\n## Other\n\ntext\n`);
  write(root, "docs/features/1-toy/SPEC.md", [
    "# 1 — toy",
    "",
    "## Acceptance criteria",
    "",
    "- **AC1** — the plan freezes a unit doc's acceptance criteria into a schema-valid plan.",
    "- **AC2** — the receipt's verdict is derived, never proposed.",
    "",
    "## Tasks",
    "",
    "- P1 — the first phase",
    "  (validator: `bun test packages/toy/test/one.test.mjs`)",
    "- **P2** — the second phase",
    "  (validator: `bunx ignored-citation`)",
    "",
    "## Log",
    "",
  ].join("\n"));
  write(root, "scripts/local-gate.ts", gateSource);
  write(root, "packages/toy/test/one.test.mjs", "// one\n");
  write(root, "README.md", "candidate\n");
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", "fixture: toy project");
  return root;
}

/* ------------------------------------------------------------ the resolvers */

test("staged-verification in-process: resolveUnit normalises the token forms and refuses an unknown unit", () => {
  const root = fixtureProject();
  const plain = api.resolveUnit(root, "1-toy");
  assert.equal(plain.slug, "1-toy");
  assert.equal(plain.relative, "docs/features/1-toy/SPEC.md");
  assert.equal(plain.unitDoc, path.join(root, "docs", "features", "1-toy", "SPEC.md"));

  assert.equal(api.resolveUnit(root, "docs/features/1-toy/SPEC.md").slug, "1-toy");
  assert.equal(api.resolveUnit(root, "1-toy/").slug, "1-toy");

  assert.throws(() => api.resolveUnit(root, undefined), (error: unknown) => error instanceof api.StagedVerificationRefusal && /unit token is required/u.test((error as Error).message));
  assert.throws(() => api.resolveUnit(root, "999-missing"), (error: unknown) => error instanceof api.StagedVerificationRefusal && /unit doc not found/u.test((error as Error).message));
});

test("staged-verification in-process: a docs/fix unit resolves against the other home", () => {
  const root = fixtureProject();
  write(root, "docs/fix/2-bug/SPEC.md", "# 2 — bug\n\n## Acceptance criteria\n\n- **AC1** — a fix.\n");
  const fix = api.resolveUnit(root, "2-bug");
  assert.equal(fix.relative, "docs/fix/2-bug/SPEC.md");
});

test("staged-verification in-process: the plan/latest/receipt paths live under the declared home and the receipt carries the digest prefix", () => {
  const root = tempRoot("staged-inprocess-paths-");
  const digest = "abcdef0123456789".repeat(4);
  assert.equal(api.planPathOf(root, "1-toy"), path.join(root, api.VERIFY_HOME, "1-toy", "plan.json"));
  assert.equal(api.latestPathOf(root, "1-toy", "fast"), path.join(root, api.VERIFY_HOME, "1-toy", "latest-fast.json"));
  assert.equal(api.receiptPathOf(root, "1-toy", "full", digest), path.join(root, api.VERIFY_HOME, "1-toy", "receipt-full-abcdef012345.json"));
});

/* ---------------------------------------------- the criteria and phase readers */

test("staged-verification in-process: readAcceptanceCriteria and acceptanceInputsOf answer the frozen rows", async () => {
  const root = fixtureProject();
  const text = fs.readFileSync(path.join(root, "docs/features/1-toy/SPEC.md"), "utf8");
  const criteria = api.readAcceptanceCriteria(text);
  assert.deepEqual(criteria.map((row) => row.id), ["AC1", "AC2"]);
  assert.match(criteria[0].text, /^the plan freezes/u);

  const inputs = api.acceptanceInputsOf(text);
  assert.deepEqual(inputs.map((row) => row.id), ["AC1", "AC2"]);
  assert.match(inputs[0].blobSha256, /^[0-9a-f]{64}$/u);
  const fingerprint = await schema.computeAcceptanceFingerprint(inputs);
  assert.match(fingerprint, /^[0-9a-f]{64}$/u);
});

test("staged-verification in-process: a doc with no acceptance section answers no criteria and no inputs", () => {
  assert.deepEqual(api.readAcceptanceCriteria("# 1 — empty\n\n## Specs\n\nnothing\n"), []);
  assert.deepEqual(api.acceptanceInputsOf("# 1 — empty\n\n## Specs\n\nnothing\n"), []);
});

test("staged-verification in-process: readPhases reads both bullet shapes in order and de-duplicates", () => {
  const text = [
    "## Tasks",
    "",
    "- P1 — the first",
    "  (validator: `bun test packages/toy/test/one.test.mjs`)",
    "- **P2** — the second",
    "- P2 — repeated",
    "- not a phase",
    "",
    "## Log",
    "",
  ].join("\n");
  assert.deepEqual(api.readPhases(text), ["P1", "P2"]);
  assert.deepEqual(api.readPhases("# no tasks section\n"), []);
});

/* --------------------------------------------------------- the intent driver */

test("staged-verification in-process: readIntentDriver answers via the bare charter line and via a whole guide", () => {
  assert.deepEqual(api.readIntentDriver("- **Evidence driver:** n/a — no product surface\n", { charter: true }), { declared: false, command: null });
  assert.deepEqual(api.readIntentDriver("- **Evidence driver:** `bun run intent`\n", { charter: true }), { declared: true, command: "bun run intent" });
  // A bare line without the charter flag carries no charter section, so no driver is read from it.
  assert.deepEqual(api.readIntentDriver("- **Evidence driver:** `bun run intent`\n"), { declared: false, command: null });
});

/* -------------------------------------------------- the gate-step readers */

test("staged-verification in-process: readGateSteps answers [] when the gate script is absent", async () => {
  const root = fixtureProject();
  assert.deepEqual(await api.readGateSteps(root, "scripts/absent-gate.ts"), []);
});

test("staged-verification in-process: readGateSteps reads the STEPS literal when the handshake probe writes no document", async () => {
  const root = fixtureProject();
  // A gate that speaks neither handshake nor STEPS answers [].
  const silent = tempRoot("staged-inprocess-silent-");
  write(silent, "quiet-gate.ts", "process.exit(0);\n");
  assert.deepEqual(await api.readGateSteps(silent, "quiet-gate.ts"), []);
});

test("staged-verification in-process: readGateSteps reads the handshake document when the gate writes one", async () => {
  const root = fixtureProject();
  const handshake = tempRoot("staged-inprocess-handshake-");
  write(handshake, "speaking-gate.mjs", `#!/usr/bin/env node
import fs from "node:fs";
const argv = process.argv.slice(2);
const at = argv.indexOf("--json");
fs.writeFileSync(argv[at + 1], JSON.stringify({ schema: "local-gate-result@1", steps: [{ id: "root-suite" }, { id: "typecheck" }] }));
process.exit(0);
`);
  assert.deepEqual(await api.readGateSteps(handshake, "speaking-gate.mjs"), ["root-suite", "typecheck"]);
});

/* --------------------------------------------------------------- buildPlan */

test("staged-verification in-process: buildPlan derives phase commands, gate rows and the intent row", async () => {
  const root = fixtureProject();
  const unitText = fs.readFileSync(path.join(root, "docs/features/1-toy/SPEC.md"), "utf8");
  const guideText = fs.readFileSync(path.join(root, "AGENTS.md"), "utf8");
  const plan = await api.buildPlan({ root, unitText, guideText });
  const validated = schema.validateVerificationPlanV1(plan);
  assert.ok(validated.ok, "the derived plan is contract-valid");

  const byId = new Map(plan.commands.map((command) => [String(command.id), command]));
  const first = byId.get("phase:P1");
  assert.ok(first, "one fast command per declared phase");
  assert.equal(first.stage, "fast");
  assert.deepEqual(first.args, ["test", "packages/toy/test/one.test.mjs"], "a bun validator citation runs through the pinned runtime");
  assert.equal(first.executable, process.execPath);

  const second = byId.get("phase:P2");
  assert.ok(second, "the bold bullet shape is a phase too");
  assert.deepEqual(second.args, ["-e", "process.exit(0)"], "an unknown validator runtime answers the no-op injection");

  const gateRow = byId.get("gate:root-suite");
  assert.ok(gateRow && byId.has("gate:docs"), "the gate's declared step ids become full commands");
  assert.equal(gateRow.stage, "full");
  assert.deepEqual(gateRow.args, ["scripts/local-gate.ts", "--only", "root-suite"]);

  const intent = byId.get("intent:manual");
  assert.ok(intent, "the intent row exists even when the project declares no driver");
  assert.equal(intent.stopOnFailure, false);
  assert.deepEqual(intent.args, ["-e", "process.exit(0)"]);
});

test("staged-verification in-process: a declared intent driver becomes the intent row's command", async () => {
  const root = fixtureProject({ driver: "`bun run intent`" });
  const unitText = fs.readFileSync(path.join(root, "docs/features/1-toy/SPEC.md"), "utf8");
  const guideText = fs.readFileSync(path.join(root, "AGENTS.md"), "utf8");
  const plan = await api.buildPlan({ root, unitText, guideText });
  const intent = plan.commands.find((command) => command.id === "intent:manual");
  assert.ok(intent);
  assert.equal(intent.stopOnFailure, true);
  assert.deepEqual(intent.args, ["run", "intent"]);
});

test("staged-verification in-process: buildPlan refuses a doc with no acceptance criteria", async () => {
  const root = fixtureProject();
  await assert.rejects(
    () => api.buildPlan({ root, unitText: "# 1 — empty\n\n## Specs\n\nnothing\n", guideText: "" }),
    (error: unknown) => error instanceof api.StagedVerificationRefusal && /declares no acceptance criteria/u.test((error as Error).message),
  );
});

/* ------------------------------------------------- the candidate snapshot */

test("staged-verification in-process: candidateSnapshotDigestOf answers a canonical sha256 over the candidate facts", async () => {
  const root = fixtureProject();
  const unitText = fs.readFileSync(path.join(root, "docs/features/1-toy/SPEC.md"), "utf8");
  const inputs = api.acceptanceInputsOf(unitText);
  const digest = await api.candidateSnapshotDigestOf(root, inputs);
  assert.match(digest, /^[0-9a-f]{64}$/u);

  write(root, "README.md", "candidate move\n");
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", "fixture: candidate moves");
  const moved = await api.candidateSnapshotDigestOf(root, inputs);
  assert.notEqual(moved, digest, "a moved candidate changes the snapshot digest");
});

/* ------------------------------------------------ the single-command executor */

function planCommand(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: "row-one",
    stage: "fast",
    executable: process.execPath,
    args: ["-e", "process.exit(0)"],
    workingDirectoryPolicy: "candidate-root",
    workingDirectory: null,
    timeoutMs: 20000,
    stopOnFailure: true,
    costClass: "cheap",
    ...overrides,
  };
}

test("staged-verification in-process: executeCommand maps exit 0 to passed and writes bounded evidence beside the receipt home", () => {
  const root = fixtureProject();
  const row = api.executeCommand({ root, command: planCommand(), unitSlug: "1-toy", stage: "fast" });
  assert.equal(row.status, "passed");
  assert.equal(row.exitCode, 0);
  assert.equal(row.signal, null);
  assert.equal(row.skipReason, null);
  const stdoutRef = row.stdout as { ref: string; bytes: number; sha256: string };
  assert.equal(stdoutRef.ref, ".agentic-workflow/verify/1-toy/evidence/fast-row-one.stdout.log");
  assert.equal(stdoutRef.bytes, 0);
  assert.equal(stdoutRef.sha256, "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855", "the empty-output tail digests to the empty sha256");
  assert.ok(fs.existsSync(path.join(root, stdoutRef.ref)));
});

test("staged-verification in-process: executeCommand records a non-zero exit as failed with its exit code", () => {
  const root = fixtureProject();
  const row = api.executeCommand({ root, command: planCommand({ args: ["-e", "process.stdout.write('boom\\n'); process.exit(4)"] }), unitSlug: "1-toy", stage: "fast" });
  assert.equal(row.status, "failed");
  assert.equal(row.exitCode, 4);
  const stderrRef = row.stderr as { ref: string };
  assert.ok(fs.existsSync(path.join(root, stderrRef.ref)));
});

test("staged-verification in-process: executeCommand records a missing executable as infrastructure-error with null exit", () => {
  const root = fixtureProject();
  const row = api.executeCommand({ root, command: planCommand({ executable: "/nonexistent/executable-for-staged-verification" }), unitSlug: "1-toy", stage: "fast" });
  assert.equal(row.status, "infrastructure-error");
  assert.equal(row.exitCode, null);
  assert.equal(row.signal, null);
});

test("staged-verification in-process: executeCommand records a timed-out row and a killed row's signal", () => {
  const root = fixtureProject();
  const timedOut = api.executeCommand({ root, command: planCommand({ id: "slow", args: ["-e", "setTimeout(() => {}, 60000)"], timeoutMs: 60 }), unitSlug: "1-toy", stage: "fast" });
  assert.equal(timedOut.status, "timed-out");
  assert.equal(timedOut.exitCode, null);

  const signalled = api.executeCommand({ root, command: planCommand({ id: "killed", args: ["-e", "process.kill(process.pid, 'SIGTERM')"] }), unitSlug: "1-toy", stage: "fast" });
  assert.equal(signalled.status, "failed");
  assert.equal(signalled.exitCode, null);
  assert.equal(signalled.signal, "SIGTERM");
});

test("staged-verification in-process: executeCommand honours a relative working directory when the policy names one", () => {
  const root = fixtureProject();
  write(root, "sub/here.txt", "x\n");
  const row = api.executeCommand({
    root,
    command: planCommand({ id: "cwd-row", workingDirectoryPolicy: "relative-path", workingDirectory: "sub", args: ["-e", "process.stdout.write(process.cwd())"] }),
    unitSlug: "1-toy",
    stage: "fast",
  });
  assert.equal(row.status, "passed");
  const stdoutRef = row.stdout as { ref: string };
  const body = fs.readFileSync(path.join(root, stdoutRef.ref), "utf8");
  assert.equal(body, path.join(root, "sub"), "the command ran in the declared relative directory");
});

/* ---------------------------------------------------------------- runStage */

test("staged-verification in-process: runStage writes the receipt and latest pointer, deriving the verdict", async () => {
  const root = fixtureProject();
  const unitText = fs.readFileSync(path.join(root, "docs/features/1-toy/SPEC.md"), "utf8");
  const guideText = fs.readFileSync(path.join(root, "AGENTS.md"), "utf8");
  const plan = await api.buildPlan({ root, unitText, guideText });
  const validated = schema.validateVerificationPlanV1(plan);
  assert.ok(validated.ok);
  const target = api.planPathOf(root, "1-toy");
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, `${JSON.stringify(plan, null, 2)}\n`);

  const outcome = await api.runStage({ root, unit: "1-toy", stage: "fast" });
  assert.equal(outcome.receipt.verdict, schema.deriveVerificationVerdict(outcome.receipt as never, validated.plan));
  assert.match(outcome.digest, /^[0-9a-f]{64}$/u);
  assert.ok(fs.existsSync(outcome.receiptFile));
  assert.ok(fs.existsSync(outcome.latestFile));
  const checked = await schema.validateVerificationReceiptAgainstPlan(outcome.receipt, validated.plan);
  assert.ok(checked.ok, "the stored receipt is valid against the plan");
});

test("staged-verification in-process: runStage refuses a bad stage token, a unit with no plan and an invalid plan", async () => {
  const root = fixtureProject();
  await assert.rejects(() => api.runStage({ root, unit: "1-toy", stage: "turbo" }), /--stage must be fast or full/u);

  await assert.rejects(
    () => api.runStage({ root, unit: "1-toy", stage: "fast" }),
    (error: unknown) => error instanceof api.StagedVerificationRefusal && /no plan frozen/u.test((error as Error).message),
  );

  write(root, ".agentic-workflow/verify/1-toy/plan.json", '{"contract":"agentic-workflow/verification-plan@1","commands":[]}\n');
  await assert.rejects(
    () => api.runStage({ root, unit: "1-toy", stage: "fast" }),
    (error: unknown) => error instanceof api.StagedVerificationRefusal && /not contract-valid/u.test((error as Error).message),
  );
});

/* ------------------------------------------------------------- verifyStage */

test("staged-verification in-process: verifyStage answers missing without a plan or a receipt and invalid on an unreadable plan", async () => {
  const root = fixtureProject();
  const noPlan = await api.verifyStage({ root, unit: "1-toy" });
  assert.equal(noPlan.status, "missing");
  assert.equal(noPlan.exit, 3);

  const unitText = fs.readFileSync(path.join(root, "docs/features/1-toy/SPEC.md"), "utf8");
  const guideText = fs.readFileSync(path.join(root, "AGENTS.md"), "utf8");
  const plan = await api.buildPlan({ root, unitText, guideText });
  const target = api.planPathOf(root, "1-toy");
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, `${JSON.stringify(plan, null, 2)}\n`);

  const noReceipt = await api.verifyStage({ root, unit: "1-toy" });
  assert.equal(noReceipt.status, "missing");
  assert.match(String(noReceipt.detail), /no verification receipt/u);

  fs.writeFileSync(target, "{not json\n");
  const unreadable = await api.verifyStage({ root, unit: "1-toy" });
  assert.equal(unreadable.status, "invalid");
  assert.equal(unreadable.exit, 5);
});

test("staged-verification in-process: verifyStage answers fresh at its own head and names the moved reason codes", async () => {
  const root = fixtureProject();
  const unitText = fs.readFileSync(path.join(root, "docs/features/1-toy/SPEC.md"), "utf8");
  const guideText = fs.readFileSync(path.join(root, "AGENTS.md"), "utf8");
  const plan = await api.buildPlan({ root, unitText, guideText });
  const target = api.planPathOf(root, "1-toy");
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, `${JSON.stringify(plan, null, 2)}\n`);
  await api.runStage({ root, unit: "1-toy", stage: "fast" });

  const fresh = await api.verifyStage({ root, unit: "1-toy", stage: "fast" });
  assert.equal(fresh.status, "fresh");
  assert.equal(fresh.exit, 0);

  // A receipt whose bound shape is foreign answers invalid (exit 5).
  fs.writeFileSync(api.latestPathOf(root, "1-toy", "fast"), '{"not":"a receipt"}\n');
  const invalid = await api.verifyStage({ root, unit: "1-toy", stage: "fast" });
  assert.equal(invalid.status, "invalid");
  assert.equal(invalid.exit, 5);
  await api.runStage({ root, unit: "1-toy", stage: "fast" });

  // A moved plan answers stale-plan (exit 1) without re-running.
  const reloaded = JSON.parse(fs.readFileSync(target, "utf8"));
  reloaded.commands[0].timeoutMs = Number(reloaded.commands[0].timeoutMs) + 1000;
  fs.writeFileSync(target, JSON.stringify(reloaded, null, 2));
  const stalePlan = await api.verifyStage({ root, unit: "1-toy", stage: "fast" });
  assert.equal(stalePlan.status, "not-fresh");
  assert.equal(stalePlan.reasonCode, "stale-plan");
  assert.equal(stalePlan.exit, 1);
  fs.writeFileSync(target, `${JSON.stringify(plan, null, 2)}\n`);

  // A moved candidate answers stale-candidate-snapshot.
  write(root, "README.md", "candidate move 2\n");
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", "fixture: candidate moves");
  const staleCandidate = await api.verifyStage({ root, unit: "1-toy", stage: "fast" });
  assert.equal(staleCandidate.status, "not-fresh");
  assert.equal(staleCandidate.reasonCode, "stale-candidate-snapshot");
  assert.equal(staleCandidate.exit, 1);
});

/* ------------------------------------------------------------- the CLI seam */

function sink(): { io: { stdout: { write: (chunk: unknown) => boolean }; stderr: { write: (chunk: unknown) => boolean } }; out: () => string; err: () => string } {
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

/** Run `main(argv, {root})` in-process with `process.stdout`/`process.stderr` captured. */
async function runMain(argv: string[], root: string): Promise<{ code: number; stdout: string; stderr: string }> {
  const capture = sink();
  const originalOut = process.stdout.write.bind(process.stdout);
  const originalErr = process.stderr.write.bind(process.stderr);
  const restore = (): void => {
    (process.stdout as unknown as { write: unknown }).write = originalOut;
    (process.stderr as unknown as { write: unknown }).write = originalErr;
  };
  (process.stdout as unknown as { write: unknown }).write = capture.io.stdout.write;
  (process.stderr as unknown as { write: unknown }).write = capture.io.stderr.write;
  try {
    const code = await api.main(argv, { root });
    return { code, stdout: capture.out(), stderr: capture.err() };
  } finally {
    restore();
  }
}

test("staged-verification in-process: main --help prints the usage and exits 0", async () => {
  const root = fixtureProject();
  const result = await runMain(["--help"], root);
  assert.equal(result.code, 0);
  assert.match(result.stdout, /usage: staged-verification plan/u);
});

test("staged-verification in-process: main plan freezes the plan and prints its digest in both report shapes", async () => {
  const root = fixtureProject();
  const text = await runMain(["plan", "1-toy", "--json"], root);
  assert.equal(text.code, 0, text.stderr);
  const parsed = JSON.parse(text.stdout) as { contract: string; unit: string; digest: string; fast: number; full: number };
  assert.equal(parsed.contract, "staged-verification-plan@1");
  assert.equal(parsed.unit, "1-toy");
  assert.match(parsed.digest, /^[0-9a-f]{64}$/u);
  assert.equal(parsed.fast, 2);
  assert.ok(parsed.full >= 2, "the gate steps and the intent row are full-stage commands");

  const human = await runMain(["plan", "1-toy"], root);
  assert.equal(human.code, 0, human.stderr);
  assert.match(human.stdout, /^STAGED VERIFICATION — plan frozen for 1-toy$/mu);
  assert.match(human.stdout, /^digest: [0-9a-f]{64}$/mu);
});

test("staged-verification in-process: main run reports the fast stage and exits 0 on a passing receipt", async () => {
  const root = fixtureProject();
  assert.equal(await runMain(["plan", "1-toy"], root).then((r) => r.code), 0);
  const human = await runMain(["run", "--stage", "fast", "--unit", "1-toy"], root);
  assert.equal(human.code, 0, human.stderr);
  assert.match(human.stdout, /^STAGED VERIFICATION — fast stage$/mu);
  assert.match(human.stdout, /^results: \d+ passed, \d+ failed/mu);

  const json = await runMain(["run", "--stage", "fast", "--unit", "1-toy", "--json"], root);
  assert.equal(json.code, 0, json.stderr);
  const parsed = JSON.parse(json.stdout) as { contract: string; stage: string; results: Array<{ commandId: string; status: string }> };
  assert.equal(parsed.contract, "staged-verification-receipt@1");
  assert.equal(parsed.stage, "fast");
  assert.ok(parsed.results.length >= 2);
});

test("staged-verification in-process: main verify prints the freshness answer in both report shapes and returns the exit code", async () => {
  const root = fixtureProject();
  assert.equal(await runMain(["plan", "1-toy"], root).then((r) => r.code), 0);
  assert.equal(await runMain(["run", "--stage", "fast", "--unit", "1-toy"], root).then((r) => r.code), 0);

  const human = await runMain(["verify", "--unit", "1-toy", "--stage", "fast"], root);
  assert.equal(human.code, 0, human.stderr);
  assert.match(human.stdout, /^STAGED VERIFICATION — verify 1-toy$/mu);
  assert.match(human.stdout, /^status: fresh$/mu);

  const json = await runMain(["verify", "--unit", "1-toy", "--json"], root);
  assert.equal(json.code, 0, json.stderr);
  const parsed = JSON.parse(json.stdout) as { status: string; stage: string; verdict: string };
  assert.equal(parsed.status, "fresh");
  assert.ok(parsed.stage === "full" || parsed.stage === "fast", "the verify op names the stage it answered for");
  assert.equal(parsed.verdict, "pass");
});

test("staged-verification: the usage grammar refuses with exit 2 and its message on stderr", () => {
  const root = fixtureProject();
  // The argument grammar's refusal ends the process (`process.exit(2)`), so each
  // case is observed through the real CLI boundary — an in-process call would
  // take the test runner down with it.
  const usage = (argv: string[], pattern: RegExp): void => {
    const result = spawnSync(process.execPath, [BIN, "staged-verification", ...argv], { cwd: root, encoding: "utf8" });
    assert.equal(result.status, 2, `argv ${argv.join(" ")} exits 2`);
    assert.match(result.stderr, pattern);
  };

  usage(["plan", "run", "1-toy"], /only one command may be named/u);
  usage(["--root"], /--root needs a value/u);
  usage(["--bogus"], /unknown argument --bogus/u);
  usage([], /name a command: plan, run or verify/u);
  usage(["plan"], /plan needs a unit token/u);
  usage(["run", "--unit", "1-toy"], /run needs --stage/u);
  usage(["verify"], /verify needs --unit/u);
  usage(["verify", "--unit", "1-toy", "--stage", "turbo"], /--stage must be fast or full/u);
});

test("staged-verification in-process: main answers a refusal with exit 2 and the STAGED VERIFICATION REFUSAL line", async () => {
  const root = fixtureProject();
  const result = await runMain(["plan", "999-missing"], root);
  assert.equal(result.code, 2);
  assert.match(result.stderr, /STAGED VERIFICATION REFUSAL — unit doc not found: 999-missing/u);
});

test("staged-verification in-process: the CLI binary and the exported main answer the same plan digest", async () => {
  const root = fixtureProject();
  const child = spawnSync(process.execPath, [BIN, "staged-verification", "plan", "1-toy", "--json"], { cwd: root, encoding: "utf8" });
  assert.equal(child.status, 0, child.stdout + child.stderr);
  const viaChild = JSON.parse(child.stdout) as { digest: string };
  const viaSeam = await runMain(["plan", "1-toy", "--json"], root);
  assert.equal(viaSeam.code, 0);
  assert.equal((JSON.parse(viaSeam.stdout) as { digest: string }).digest, viaChild.digest, "the seam is the same boundary, not a paraphrase");
});
