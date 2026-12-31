#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/runner/sensors/workflow-status.ts obligations=contract,failure-path,routing

/**
 * workflow-status-fix-debt.test.ts — the sensor's standing-red `fix-debt`
 * finding (unit 1162 S6 / P10).
 *
 * The fourth leak family's consumer half: `gate-receipt run` counts identical
 * failed test ids across runs; past N, `workflow-status` emits a typed
 * `fix-debt` finding routed to triage, so the red can no longer be furniture.
 *
 * The envelope is the schema-validated document the sensor prints; the fixture
 * is a real git repository under `os.tmpdir()` with the `gh` shim on PATH.
 */

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const SCRIPT = path.join(repoRoot, "packages", "agentic-workflow", "bin", "agentic-workflow.ts");

let seamRun: ((...args: any[]) => any) | null = null;
const loadSeam = async () => { seamRun ??= (await import(SCRIPT)).run; return seamRun; };

const { loadSchemaRuntime } = await import("../../../scripts/schema-runtime.ts");
const { validateEnvelope } = await loadSchemaRuntime();

const FIXTURE_DIRS = new Set<string>();
const mkTmp = (prefix: string): string => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  FIXTURE_DIRS.add(dir);
  return dir;
};
after(() => {
  for (const dir of FIXTURE_DIRS) fs.rmSync(dir, { recursive: true, force: true });
});

const DEBT_PATH = ".agentic-workflow/gate/gate-debt.json";

interface FixtureOptions {
  roadmapRows?: string[];
  debt?: { counts: Record<string, number>; contract: string };
}

async function makeFixture({ roadmapRows = [], debt }: FixtureOptions = {}) {
  const dir = mkTmp("workflow-status-fix-debt-");
  const binDir = path.join(dir, "bin");
  fs.mkdirSync(binDir, { recursive: true });

  const write = (rel: string, content: string): void => {
    const abs = path.join(dir, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, content);
  };

  write("docs/ROADMAP.md", [
    "# Roadmap",
    "",
    "## Features",
    "",
    "| NN | Slug | Status | Depends on | Summary |",
    "|----|------|--------|------------|---------|",
    ...roadmapRows,
    "",
    "## Fixes",
    "",
    "| Issue | Topic | Status | Notes |",
    "|---|---|---|---|",
    "",
  ].join("\n"));
  write("docs/workflow/REPOSITORY_STATE.md", "# Normalized repository state\n\nStatus: frozen\n\nSnapshot: fix-1\n");
  if (debt) write(DEBT_PATH, JSON.stringify(debt));

  // The `gh` shim: an empty forge, no network.
  write("bin/gh", `#!/usr/bin/env node
const args = process.argv.slice(2).join(" ");
const out = (value) => { process.stdout.write(JSON.stringify(value)); process.exit(0); };
if (args.includes("pr list")) out([]);
if (args.includes("issue list")) out([]);
if (args.includes("api --paginate")) { process.stdout.write(""); process.exit(0); }
process.stderr.write("unexpected gh call: " + args + "\\n");
process.exit(1);
`);
  fs.chmodSync(path.join(binDir, "gh"), 0o755);

  execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.com", "-c", "commit.gpgsign=false", "init", "-q", "-b", "main"], { cwd: dir });
  execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.com", "-c", "commit.gpgsign=false", "add", "-A"], { cwd: dir });
  execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.com", "-c", "commit.gpgsign=false", "commit", "-q", "-m", "fixture"], { cwd: dir });

  const run = (args: string[] = []) => {
    const out: string[] = [];
    const err: string[] = [];
    return loadSeam()
      .then((runCli) => runCli!(
        ["workflow-status", ...args],
        {
          cwd: dir,
          stdout: { write: (chunk: unknown) => { out.push(String(chunk)); return true; } },
          stderr: { write: (chunk: unknown) => { err.push(String(chunk)); return true; } },
          env: { ...process.env, PATH: `${binDir}:${process.env.PATH}` },
        },
      ))
      .then((status: number) => ({ status, stdout: out.join(""), stderr: err.join("") }));
  };

  return { dir, run, write };
}

test("S6: a standing red past N emits the typed fix-debt finding routed to triage", async () => {
  const fixture = await makeFixture({
    roadmapRows: ["| 90 | `alpha` | planned | — | a unit |"],
    debt: {
      contract: "gate-debt@1",
      counts: { "not ok 1 - CSV-BOM assertion": 3 },
    },
  });
  const result = await fixture.run();
  assert.equal(result.status, 0, `the sensor still answers its envelope: ${result.stderr}`);
  const envelope = JSON.parse(result.stdout);
  const validated = validateEnvelope(envelope);
  assert.ok(validated.ok, `the envelope validates: ${JSON.stringify(validated.ok ? [] : validated.errors)}`);

  const findings = envelope.findings.fix_now.filter((row: any) => row.class === "fix-debt");
  assert.equal(findings.length, 1, `one fix-debt finding: ${JSON.stringify(envelope.findings.fix_now)}`);
  assert.equal(findings[0].id, "fix-debt:not ok 1 - CSV-BOM assertion");
  assert.equal(findings[0].axis, "gate");
  assert.equal(findings[0].route, "triage");
});

test("S6: a red below N or an absent ledger emits no fix-debt finding", async () => {
  const below = await makeFixture({
    roadmapRows: ["| 90 | `alpha` | planned | — | a unit |"],
    debt: { contract: "gate-debt@1", counts: { "not ok 1 - CSV-BOM assertion": 2 } },
  });
  const belowEnvelope = JSON.parse((await below.run()).stdout);
  assert.deepEqual(belowEnvelope.findings.fix_now.filter((row: any) => row.class === "fix-debt"), [], "a red below N is no debt");

  const none = await makeFixture({ roadmapRows: ["| 90 | `alpha` | planned | — | a unit |"] });
  const noneEnvelope = JSON.parse((await none.run()).stdout);
  assert.deepEqual(noneEnvelope.findings.fix_now.filter((row: any) => row.class === "fix-debt"), [], "no ledger, no fabricated debt");
});
