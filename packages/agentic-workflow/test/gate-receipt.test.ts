// test-obligation: protects=packages/agentic-workflow/src/gate-receipt/index.ts obligations=contract,failure-path

/**
 * gate-receipt.test.ts — the runner and the consumption judgment (issue #409,
 * unit docs/features/108-machine-gate-receipts/).
 *
 * The corpus was observed RED before `scripts/gate-receipt.mjs` existed. It
 * pins the failure states the contract exists for:
 *
 *  - a green gate writes an envelope plus the full log, and the envelope never
 *    inlines that log;
 *  - a red gate names the failing check with bounded fragments;
 *  - an unrecognized gate output writes a `degraded` receipt, never a silent
 *    pass;
 *  - freshness is the declared closure: an unrelated commit (a moved HEAD) and
 *    an unsigned new file leave the receipt `current`, one signed byte flips it
 *    to `stale` and names the path;
 *  - a missing or stale receipt is a `fail` for the `audit-pr` gate, routed to
 *    a re-run.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

import {
  GATE_LOG_PATH,
  GATE_RECEIPT_PATH,
  GATE_RESULT_SCHEMA,
  GATE_VERIFY_EXITS,
  gateArgv,
  assembleReceipt,
  boundedFragments,
  buildManifest,
  judgeGateReceipt,
} from "../src/gate-receipt/index.ts";

/** The crate's entry and the subcommand this suite judges (issue #858): the
 *  `scripts/` forwarder the suite used to spawn is retired. */
const SCRIPT = fileURLToPath(new URL("../bin/agentic-workflow.ts", import.meta.url));
const CRATE_COMMAND = "gate-receipt";
const tmpBase = process.env.TMPDIR || os.tmpdir();
const fixtures: string[] = [];

process.on("exit", () => {
  for (const dir of fixtures) fs.rmSync(dir, { recursive: true, force: true });
});

/** A throwaway project root with the files the closure signs and two it must not. */
const toyProject = (files: Record<string, string> = {}): string => {
  const dir = fs.mkdtempSync(path.join(tmpBase, "gate-receipt-"));
  fixtures.push(dir);
  const base = {
    "bun.lock": "lockfile\n",
    "package.json": '{"name":"toy"}\n',
    "scripts/local-gate.ts": "// gate\n",
    "skills/demo/SKILL.md": "# demo\n",
    "docs/ROADMAP.md": "# roadmap\n",
    "packages/demo/package.json": '{"name":"demo"}\n',
    "packages/demo/src/index.js": "export const x = 1;\n",
    "packages/demo/test/index.test.mjs": "// test\n",
    "packages/demo/dist/index.js": "// build output\n",
    "node_modules/left-pad/index.js": "// dependency\n",
    ".agentic-workflow/note.txt": "runtime state\n",
    ...files,
  };
  for (const [relative, body] of Object.entries(base)) {
    const target = path.join(dir, relative);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, body);
  }
  return dir;
};

/**
 * A gate script the runner can execute: it speaks the declared runner contract
 * (`--json <path>` → `local-gate-result@1`) and its output is driven by the
 * `steps` payload baked into the file.
 */
const writeGate = (root: string, steps: Array<{ id: string; status: string; stderr_lines?: string[] }>, { garbage = false, noise = "gate log line\n" }: { garbage?: boolean; noise?: string } = {}): string => {
  const gate = path.join(root, "fixture-gate.mjs");
  fs.writeFileSync(gate, garbage
    ? `#!/usr/bin/env node\nprocess.stdout.write("this gate speaks no result document\\n");\n`
    : `#!/usr/bin/env node
import fs from "node:fs";
const argv = process.argv.slice(2);
const at = argv.indexOf("--json");
const out = at === -1 ? null : argv[at + 1];
const steps = ${JSON.stringify(steps)};
for (const step of steps) {
  process.stdout.write(\`[gate] \${step.id}: \${step.status}\\n\`);
  for (const line of step.stderr_lines ?? []) process.stderr.write(\`\${line}\\n\`);
}
process.stdout.write(${JSON.stringify(noise)});
if (out) {
  const failed = steps.some((step) => step.status === "failed");
  fs.writeFileSync(out, JSON.stringify({
    schema: "${GATE_RESULT_SCHEMA}",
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
      stderr_tail: (step.stderr_lines ?? []).join("\\n") + ((step.stderr_lines ?? []).length ? "\\n" : ""),
    })),
  }));
}
process.exit(steps.some((step) => step.status === "failed") ? 1 : 0);
`);
  return gate;
};

/**
 * A gate whose pin predates the gate service: the lookup refuses
 * `EDIT REFUSAL — Unknown service: <path>` and the gate never starts, so no
 * handshake document is written. This is the transit the compiled/AOT launcher
 * legs hit — reproduced here as the child's own refusal (issue #1188).
 */
const writeUnknownServiceGate = (root: string, exitCode = 2): string => {
  const gate = path.join(root, "unknown-service-gate.mjs");
  fs.writeFileSync(gate, `#!/usr/bin/env node
process.stderr.write("EDIT REFUSAL — Unknown service: ${path.join(root, "scripts/local-gate.ts")} — this install predates the gate service\\n");
process.exit(${exitCode});
`);
  return gate;
};

const run = (root: string, argv: string[]) =>
  spawnSync(process.execPath, [SCRIPT, CRATE_COMMAND, ...argv], { cwd: root, encoding: "utf8" });

const receiptOf = (root: string) => JSON.parse(fs.readFileSync(path.join(root, GATE_RECEIPT_PATH), "utf8"));

test("gate-receipt: the manifest closure signs gate inputs and never signs build output or dependencies", async () => {
  const root = toyProject();
  const entries = await buildManifest(root);
  const paths = entries.map((entry) => entry.path);
  for (const required of ["bun.lock", "package.json", "scripts/local-gate.ts", "skills/demo/SKILL.md", "docs/ROADMAP.md", "packages/demo/src/index.js", "packages/demo/test/index.test.mjs"]) {
    assert.ok(paths.includes(required), `closure signs ${required}`);
  }
  for (const excluded of ["packages/demo/dist/index.js", "node_modules/left-pad/index.js", ".agentic-workflow/note.txt"]) {
    assert.ok(!paths.includes(excluded), `closure does not sign ${excluded}`);
  }
  assert.deepEqual(paths, [...paths].sort(), "entries are path-ordered");
  for (const entry of entries) assert.match(entry.sha256, /^[0-9a-f]{64}$/u);
});

test("gate-receipt: fragment bounding is deterministic, ANSI-free and capped", () => {
  const noisy = [
    "\u001b[31mnot ok 1 - imports the module\u001b[0m",
    "",
    "  Error: cannot find module './missing.mjs'",
    "      at file:///tmp/x.mjs:1:1",
    "not ok 2 - second",
  ].join("\n");
  const fragments = boundedFragments(noisy);
  assert.ok(fragments.length > 0 && fragments.length <= 8);
  for (const fragment of fragments) {
    assert.ok(fragment.length <= 240, "fragment fits the declared ceiling");
    assert.doesNotMatch(fragment, /\u001b\[/u, "ANSI is stripped");
    assert.ok(fragment.trim().length > 0, "no empty fragment");
  }
  assert.ok(fragments[0].includes("imports the module"), "the check name survives");
  assert.equal(boundedFragments("   \n\n  ").length, 0);
});

test("gate-receipt: assembleReceipt marks duration and timestamp as provenance and keeps the log out", async () => {
  const root = toyProject();
  const entries = await buildManifest(root);
  const receipt = await assembleReceipt({
    root,
    entries,
    argv: ["node", "gate.mjs"],
    headSha: "a".repeat(40),
    now: "2026-11-09T12:00:00Z",
    logRef: GATE_LOG_PATH,
    exitCode: 0,
    durationMs: 10,
    result: {
      schema: GATE_RESULT_SCHEMA,
      steps: [{ id: "root-suite", status: "passed", exit_code: 0, duration_ms: 5, stdout_tail: "", stderr_tail: "" }],
    },
  });
  assert.equal(receipt.verdict, "pass");
  assert.equal(receipt.provenance.generated_at, "2026-11-09T12:00:00Z");
  assert.equal(receipt.provenance.head_sha, "a".repeat(40));
  assert.equal(receipt.gate.log_ref, GATE_LOG_PATH);
  assert.equal(receipt.checks[0].id, "root-suite");
  assert.doesNotMatch(JSON.stringify(receipt), /node_modules/u, "no file body is inlined");
});

test("gate-receipt: a green run writes the envelope and the full log", () => {
  const root = toyProject();
  const gate = writeGate(root, [{ id: "root-suite", status: "passed" }, { id: "docs", status: "passed" }]);
  const result = run(root, ["run", "--gate", gate, "--root", root]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /GATE RECEIPT — wrote/u);

  const receipt = receiptOf(root);
  assert.equal(receipt.verdict, "pass");
  assert.deepEqual(receipt.checks.map((check: { status: string }) => check.status), ["passed", "passed"]);
  assert.ok(fs.existsSync(path.join(root, GATE_LOG_PATH)), "the full log is on disk");
  assert.match(fs.readFileSync(path.join(root, GATE_LOG_PATH), "utf8"), /this gate speaks no result document|gate log line/u);
  assert.doesNotMatch(JSON.stringify(receipt), /gate log line/u, "the log is referenced, never inlined");
});

// A full gate run takes tens of minutes, and the handshake document used to be
// written under the OS temp root (`/tmp/gate-result-*`): a host temp sweeper
// removing that dir mid-run lost the only written verdict — the ENOENT that
// degraded a 22-step all-green gate run (issue #1040 F8). The handshake lives
// beside the receipt it feeds, inside the gitignored `.agentic-workflow/gate/`.
test("gate-receipt: the handshake document lives under the checkout's gate dir, never the OS temp root", () => {
  const root = toyProject();
  const seen = path.join(root, "seen.json");
  const gate = path.join(root, "recording-gate.mjs");
  fs.writeFileSync(gate, `#!/usr/bin/env node
import fs from "node:fs";
const argv = process.argv.slice(2);
const at = argv.indexOf("--json");
const out = at === -1 ? null : argv[at + 1];
fs.writeFileSync(${JSON.stringify(seen)}, JSON.stringify({ out }));
if (out) fs.writeFileSync(out, JSON.stringify({
  schema: "${GATE_RESULT_SCHEMA}", status: 0, bail: true, jobs: 1, duration_ms: 1,
  steps: [{ id: "root-suite", title: "root-suite", status: "passed", exit_code: 0, duration_ms: 1, stdout_tail: "", stderr_tail: "" }],
}));
process.exit(0);
`);
  const result = run(root, ["run", "--gate", gate, "--root", root]);
  assert.equal(result.status, 0, result.stderr);
  const { out } = JSON.parse(fs.readFileSync(seen, "utf8"));
  assert.ok(typeof out === "string" && out.length > 0, "the gate script received its handshake path");
  assert.ok(
    path.dirname(out).startsWith(path.join(root, ".agentic-workflow", "gate")),
    `the handshake stays under the checkout's gate dir, never the OS temp root (got ${out})`,
  );
});

test("gate-receipt: a red run names the failing check with bounded fragments", () => {
  const root = toyProject();
  const stderrLines = Array.from({ length: 30 }, (_, index) => `not ok ${index} - case ${index}: expected 1, got 2`);
  const gate = writeGate(root, [
    { id: "root-suite", status: "failed", stderr_lines: stderrLines },
    { id: "docs", status: "passed" },
  ]);
  const result = run(root, ["run", "--gate", gate, "--root", root]);
  assert.equal(result.status, 1);

  const receipt = receiptOf(root);
  assert.equal(receipt.verdict, "fail");
  const failed = receipt.checks.find((check: { status: string }) => check.status === "failed");
  assert.equal(failed.id, "root-suite");
  assert.ok(failed.fragments.length <= 8);
  assert.ok(failed.fragments.length > 0);
  for (const fragment of failed.fragments) assert.ok(fragment.length <= 240);
});

test("gate-receipt: an unrecognized gate output is degraded, never a silent pass", () => {
  const root = toyProject();
  const gate = writeGate(root, [], { garbage: true });
  const result = run(root, ["run", "--gate", gate, "--root", root]);
  assert.notEqual(result.status, 0);

  const receipt = receiptOf(root);
  assert.equal(receipt.verdict, "degraded");
  assert.deepEqual(receipt.degraded, ["unrecognized-gate-output"]);
  assert.equal(receipt.checks.length, 1);
  assert.equal(receipt.checks[0].id, "unrecognized-gate-output");
  assert.equal(receipt.checks[0].status, "skipped");
  assert.ok(receipt.checks[0].fragments.length > 0, "the bounded raw tail is recorded");
});

test("gate-receipt: a filtered run is degraded, never a pass", () => {
  const root = toyProject();
  const gate = writeGate(root, [{ id: "root-suite", status: "passed" }]);
  const result = run(root, ["run", "--gate", gate, "--root", root, "--", "--only", "root-suite"]);
  assert.equal(result.status, 1, "a degraded envelope never exits 0");
  const receipt = receiptOf(root);
  assert.equal(receipt.verdict, "degraded");
  assert.deepEqual(receipt.degraded, ["partial-gate-selection"]);
  assert.equal(receipt.checks[0].status, "passed", "what ran is still recorded");
});

test("gate-receipt: freshness ignores the HEAD sha and unsigned files, and flips on a signed byte", () => {
  const root = toyProject();
  const gate = writeGate(root, [{ id: "root-suite", status: "passed" }]);
  assert.equal(run(root, ["run", "--gate", gate, "--root", root]).status, 0);

  assert.equal(run(root, ["verify", "--root", root]).status, GATE_VERIFY_EXITS.currentPass);

  // An unrelated commit: the provenance moves, the signed bytes do not.
  const receiptPath = path.join(root, GATE_RECEIPT_PATH);
  const receipt = JSON.parse(fs.readFileSync(receiptPath, "utf8"));
  receipt.provenance.head_sha = "f".repeat(40);
  fs.writeFileSync(receiptPath, JSON.stringify(receipt, null, 2));
  assert.equal(run(root, ["verify", "--root", root]).status, GATE_VERIFY_EXITS.currentPass);

  // A new file outside the declared closure is not part of the claim.
  fs.writeFileSync(path.join(root, ".agentic-workflow/note.txt"), "changed\n");
  assert.equal(run(root, ["verify", "--root", root]).status, GATE_VERIFY_EXITS.currentPass);

  // One signed byte changes: stale, and the path is named.
  fs.writeFileSync(path.join(root, "skills/demo/SKILL.md"), "# demo, edited\n");
  const stale = run(root, ["verify", "--root", root]);
  assert.equal(stale.status, GATE_VERIFY_EXITS.stale);
  assert.match(stale.stdout, /status: stale/u);
  assert.match(stale.stdout, /skills\/demo\/SKILL\.md/u);
  assert.match(stale.stdout, /route: re-run/u);
});

test("gate-receipt: a missing or invalid receipt is a blocker, not an assumption", async () => {
  const root = toyProject();
  const missing = run(root, ["verify", "--root", root]);
  assert.equal(missing.status, GATE_VERIFY_EXITS.missing);
  assert.match(missing.stdout, /status: missing/u);

  const judgement = await judgeGateReceipt({ root });
  assert.equal(judgement.status, "missing");
  assert.equal(judgement.consumed, false);
  assert.equal(judgement.verdict, "fail");
  assert.ok(judgement.blockers.length > 0);
  assert.match(judgement.route ?? "", /runner gate-receipt run/u);

  fs.mkdirSync(path.join(root, path.dirname(GATE_RECEIPT_PATH)), { recursive: true });
  fs.writeFileSync(path.join(root, GATE_RECEIPT_PATH), '{"contract":"nope"}\n');
  const invalid = run(root, ["verify", "--root", root]);
  assert.equal(invalid.status, GATE_VERIFY_EXITS.invalid);
  assert.equal((await judgeGateReceipt({ root })).status, "invalid");
});

// Issue #1188 — the producer's unknown-service transit. The lookup refusal is
// right for the service lookup, but the write ran on anyway: a zero-check
// degraded receipt landed on disk and the exit code was nondeterministic.
// The seam is that a receipt never leaves the disk over a gate that never ran.
test("gate-receipt: an unknown gate service is refused before any receipt is written", () => {
  const root = toyProject();
  const gate = writeUnknownServiceGate(root);
  const result = run(root, ["run", "--gate", gate, "--root", root]);

  assert.notEqual(result.status, 0, "the run refuses nonzero, never a green exit");
  assert.match(result.stderr, /EDIT REFUSAL — Unknown service: /u, "the refusal names the service");
  assert.ok(
    !fs.existsSync(path.join(root, GATE_RECEIPT_PATH)),
    "no receipt is left on disk over a gate that never ran",
  );
  assert.doesNotMatch(result.stdout, /GATE RECEIPT — wrote/u, "the mint banner never prints for a refused transit");
});

test("gate-receipt: the unknown-service refusal exit is deterministic run-to-run", () => {
  const root = toyProject();
  const gate = writeUnknownServiceGate(root);
  const first = run(root, ["run", "--gate", gate, "--root", root]);
  const second = run(root, ["run", "--gate", gate, "--root", root]);

  assert.notEqual(first.status, 0, "the refusal is a nonzero exit");
  assert.equal(first.status, second.status, "the same unknown-service state answers one exit value, never a disagreement");
  assert.equal(first.status, 2, "the refusal's own exit is the one answering value");
  assert.ok(
    !fs.existsSync(path.join(root, GATE_RECEIPT_PATH)),
    "the refusal leaves no receipt on disk — repeated runs never mint one either",
  );
});

// Issue #1188 S4 — the consumers keep their existing failure faces. A refused
// transit leaves no receipt on disk, and absence is exactly what a consumer
// already reads as `missing`/`fail`, byte-stable: never a pass, never a
// fabricated degraded receipt a caller could read as evidence.
test("gate-receipt: the consumers read a refused transit's absence as missing, never a pass", async () => {
  const root = toyProject();
  const gate = writeUnknownServiceGate(root);
  assert.notEqual(run(root, ["run", "--gate", gate, "--root", root]).status, 0);

  const verify = run(root, ["verify", "--root", root]);
  assert.equal(verify.status, GATE_VERIFY_EXITS.missing, "a refused transit leaves nothing for verify to consume");
  assert.match(verify.stdout, /status: missing/u);
  assert.match(verify.stdout, /verdict: fail/u);

  const judgement = await judgeGateReceipt({ root });
  assert.equal(judgement.status, "missing");
  assert.equal(judgement.consumed, false);
  assert.equal(judgement.verdict, "fail");

  const { gateReceiptGate } = await import("../src/audit-pr-gate/index.ts");
  assert.deepEqual(gateReceiptGate({ root, receipt: null }), { outcome: "fail", reason: "missing" });
});

test("gateArgv never re-enters the compiled binary — the gate runs under the project runtime (F8 root cause)", () => {
  // F8 (fix 1157 2026-12-30): under the compiled install, process.execPath IS
  // the binary, so the old argv spawned <binary> <gate> and the binary read the
  // gate path as a subcommand (EDIT REFUSAL — Unknown service). The resolver
  // must name the runtime explicitly, never this process's own executable.
  const root = "/project";
  const embedded = gateArgv({ command: "run", root, gate: null, receipt: null, log: null, json: false, passthrough: [] }, { execPath: "/opt/aw/agentic-workflow" });
  assert.notEqual(embedded[0], "/opt/aw/agentic-workflow", "the compiled binary is never the gate's argv head");
  assert.equal(path.basename(embedded[0]), "bun", "the runtime is bun, the repo's preferred runner");
  assert.equal(embedded[1], path.join(root, "scripts/local-gate.ts"));

  const source = gateArgv({ command: "run", root, gate: "mygate.ts", receipt: null, log: null, json: false, passthrough: [] }, { execPath: path.join(root, "bin/agentic-workflow.ts") });
  assert.deepEqual(source, [process.execPath, path.resolve(root, "mygate.ts")], "source mode keeps the executable that launched it");

  // AGENTIC_WORKFLOW_RUNTIME overrides the resolution — the repo's own convention.
  const pinned = gateArgv({ command: "run", root, gate: null, receipt: null, log: null, json: false, passthrough: [] }, { execPath: "/opt/aw/agentic-workflow", env: { AGENTIC_WORKFLOW_RUNTIME: "node" } });
  assert.equal(path.basename(pinned[0]), "node", "the recorded runtime override is honored");
});

test("gate-receipt: the audit-pr gate blocks on a missing or stale receipt", async () => {
  const { GATE_NAMES, auditVerdict, gateReceiptGate } = await import("../src/audit-pr-gate/index.ts");
  const { renderReceiptBody } = await import("../src/review-receipt/index.ts");
  assert.ok(GATE_NAMES.includes("gate-receipt"), "the gate joins the closed audit set");

  const root = toyProject();
  const missing = await judgeGateReceipt({ root });
  assert.equal(missing.verdict, "fail");

  // The CLI helper reads the envelope and fails closed on the missing file —
  // naming the judge's own freshness status, never a generic failure (#702).
  assert.deepEqual(gateReceiptGate({ root, receipt: null }), { outcome: "fail", reason: "missing" });

  const sha = "a".repeat(40);
  const receipt = renderReceiptBody({ sha, scope: "s", axes: "a", coverage: "c", invariants: "pass", proposals: "0", manual: "none" });
  const allPass = Object.fromEntries(GATE_NAMES.map((name) => [name, "pass"]));
  const blocked = auditVerdict({
    comments: [{ body: receipt }],
    headSha: sha,
    gates: { ...allPass, "gate-receipt": missing.verdict },
  });
  assert.equal(blocked.verdict, "BLOCKED");
  assert.ok(blocked.blockers.some((blocker) => blocker.includes("gate-receipt")));

  // And a current, passing envelope is what lets the same gate pass.
  const root2 = toyProject();
  const gate = writeGate(root2, [{ id: "root-suite", status: "passed" }]);
  assert.equal(run(root2, ["run", "--gate", gate, "--root", root2]).status, 0);
  assert.deepEqual(gateReceiptGate({ root: root2 }), { outcome: "pass" });
});
