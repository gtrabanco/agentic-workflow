// test-obligation: protects=packages/agentic-workflow/src/runner/ceremony/delta.ts obligations=contract,failure-path

/**
 * ceremony-delta-emit.test.ts — the deterministic audit delta-emitter (fix #1002 S2).
 *
 * The product-audit T4 scene: a prior audit of equivalent scope supplies
 * addressable findings (`<prior-id> F<j>`) and the current sweep supplies its
 * own. The mapping skeleton between the two is the emitter's work — the model
 * only fills the evidence pointers. So this suite pins:
 *
 *   · the emitted skeleton carries one row per prior finding, the prior id, the
 *     current findings, and every pointer explicitly unset (`null`, never a
 *     guessed value, never `verified`);
 *   · a prior audit file with a malformed or absent findings block is a
 *     fail-closed refusal naming the file — the emitter never invents rows;
 *   · a unit whose findings carrier carries no finding is a refusal naming the
 *     unit, never an empty-but-green mapping;
 *   · the op is registered and the delta family keeps its closed world.
 */

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BIN = path.join(HERE, "..", "bin", "agentic-workflow.ts");

const UNIT_SLUG = "2999-delta-emit";
const UNIT_DIR = `docs/fix/${UNIT_SLUG}`;

const PRIOR_AUDIT = `# Audit 3 — whole product — 2026-06-30

Scope: whole product.

## Findings

- **F1** — the CLI help text still lists the retired \`import\` flags.
- **F2** — release notes missing for the last two releases.
- **F3** — the README's test-count example is stale.
`;

const SPEC_TEXT = `# fix/${UNIT_SLUG}

## Issue

#1002 — emitter fixture.

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|
| F1 | code | correctness | WARNING | report-only | fix-now | triage-issue |
| F2 | docs | docs | MINOR | report-only | proposal | proposal |

## Log

- **E1** — 2026-12-22, fixture.
`;

function fixture(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "delta-emit-"));
  const unitDir = path.join(root, UNIT_DIR);
  fs.mkdirSync(path.join(unitDir, "planning"), { recursive: true });
  fs.writeFileSync(path.join(unitDir, "SPEC.md"), SPEC_TEXT);
  const audits = path.join(root, "docs", "audits");
  fs.mkdirSync(audits, { recursive: true });
  fs.writeFileSync(path.join(audits, "3-2026-06-30.md"), PRIOR_AUDIT);
  return root;
}

function run(root: string, args: string[]): { code: number; stdout: string; stderr: string; json: Record<string, unknown> | null } {
  const r = spawnSync(process.execPath, [BIN, "ceremony", "delta", ...args], { cwd: root, encoding: "utf8" });
  let json: Record<string, unknown> | null = null;
  try { json = JSON.parse(r.stdout) as Record<string, unknown>; } catch { /* non-JSON */ }
  return { code: r.status ?? 1, stdout: r.stdout, stderr: r.stderr, json };
}

/** The emitter op reads the prior audit and the unit, computes the skeleton. */
test("delta emit computes the prior-audit × findings mapping skeleton (S2)", () => {
  const root = fixture();
  try {
    const r = run(root, ["emit", "--audit", "docs/audits/3-2026-06-30.md", "--slug", UNIT_SLUG]);
    assert.equal(r.code, 0, `${r.stdout}\n${r.stderr}`);
    assert.ok(r.json, "emit prints JSON on stdout");

    const skeleton = r.json as {
      "prior-id": string;
      priors: Array<{ "prior-id": string; finding: string; text: string; "mapped-to": unknown; evidence: unknown }>;
      findings: string[];
      "unmapped-priors": string[];
      verified: boolean;
    };

    assert.equal(skeleton["prior-id"], "3");
    assert.deepEqual(skeleton.findings, ["F1", "F2"], "current findings come from the unit's carrier");
    assert.equal(skeleton.priors.length, 3, "one row per prior finding");
    assert.deepEqual(skeleton.priors.map((p) => p.finding), ["F1", "F2", "F3"]);
    assert.deepEqual(skeleton["unmapped-priors"], ["3 F1", "3 F2", "3 F3"], "every prior starts unmapped");
    for (const row of skeleton.priors) {
      assert.equal(row["mapped-to"], null, "the model fills mapped-to; the emitter never guesses");
      assert.equal(row.evidence, null, "evidence pointers are unset for the model");
    }
    assert.equal(skeleton.verified, false, "a writer that verifies itself is not a verifier");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("delta emit refuses a prior audit with no addressable findings block (S2)", () => {
  const root = fixture();
  try {
    fs.writeFileSync(path.join(root, "docs/audits/4-empty.md"), "# Audit 4 — whole product — 2026-07-01\n\nScope: whole product.\n");
    const r = run(root, ["emit", "--audit", "docs/audits/4-empty.md", "--slug", UNIT_SLUG]);
    assert.equal(r.code, 1, "a prior with no findings is refused");
    assert.equal((r.json as Record<string, unknown>)?.error, "no-findings");
    assert.match(String(r.json?.file ?? r.stdout), /4-empty\.md/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("delta emit refuses a unit whose findings carrier carries no row (S2)", () => {
  const root = fixture();
  try {
    const spec = path.join(root, UNIT_DIR, "SPEC.md");
    fs.writeFileSync(spec, "# fix/2999-delta-emit\n\n## Findings\n\n| id | axis | severity |\n|---|---|---|\n");
    const r = run(root, ["emit", "--audit", "docs/audits/3-2026-06-30.md", "--slug", UNIT_SLUG]);
    assert.equal(r.code, 1);
    assert.match(`${r.stdout}\n${r.stderr}`, /"error": "no-findings"/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("delta emit refuses an absent audit file rather than answering empty (S2)", () => {
  const root = fixture();
  try {
    const r = run(root, ["emit", "--audit", "docs/audits/absent.md", "--slug", UNIT_SLUG]);
    assert.equal(r.code, 1);
    assert.match(`${r.stdout}\n${r.stderr}`, /absent\.md/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("delta emit is a declared op of the closed delta family (S2)", () => {
  const root = fixture();
  try {
    const r = run(root, ["teleport"]);
    assert.equal(r.code, 1);
    const ops = (r.json as Record<string, unknown>)?.ops as string[] | undefined;
    assert.ok(Array.isArray(ops) && ops.includes("emit"), `the unknown-op answer names emit: ${r.stdout}`);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
