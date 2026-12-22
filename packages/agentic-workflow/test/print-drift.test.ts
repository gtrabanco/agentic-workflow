// test-obligation: protects=packages/agentic-workflow/src/runner/unit-doc-phases.ts obligations=contract

/**
 * print-drift.test.ts — the fixed blocks emit-don't-render obligation (fix #1002 S4).
 *
 * A fixed output block is printed by the machine, never hand-authored: the model
 * pastes the runner's emission. When a unit doc carries a pasted block that
 * drifted from the machine's own re-derivation (someone edited a line, retyped
 * it, or summarised it), `unit-lineage` answers `print-drift` per block naming
 * what differs — the machine half of the turn-contract print obligation.
 *
 * These cases pin the two block carriers the lane pastes:
 *   · `## Triaged steps` — the `TRIAGE — <n>` block, byte-compared against the
 *     unit-route re-derivation (the block's own header line included, not only
 *     its three parsed lines);
 *   · `open-questions@1` — a pasted block whose rows no longer match the unit's
 *     `decisions.md` is refused as drift, never read as current.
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

const UNIT_SLUG = "2999-print-drift";
const UNIT_DIR = `docs/fix/${UNIT_SLUG}`;

/** A lane-era fix doc whose triage block is truthful for its own facts. */
function doc({ triageHeader = "TRIAGE — 2999-print-drift (fix)", openQuestions = "", decisions = "" }: { triageHeader?: string; openQuestions?: string; decisions?: string } = {}): { spec: string; decisions: string } {
  const spec = `# fix/2999-print-drift

> One-line: toy lane-era fix unit.

## Issue

\`#1002\` — fixture issue.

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

- P1 — Fix the toy (validator: \`node --test tests/toy.test.mjs\` exits 0)

## Evidence

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | AC1 | the toy works after the fix | P1 | P1 | unit-lane:implement | \`node --test tests/toy.test.mjs\` | gate output in Evidence | verified |

## Triaged steps

\`\`\`text
${triageHeader}
Steps: plan, implement, tests, evidence, review, docs
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
\`\`\`
${openQuestions}
## Progress log

- 2026-10-05 12:00 — fixture created → evidence — next: implement

## Next

Ship it.

## References

#1002
`;
  return { spec, decisions };
}

function fixture(options: { triageHeader?: string; openQuestions?: string; decisions?: string } = {}): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "print-drift-"));
  const dir = path.join(root, UNIT_DIR);
  fs.mkdirSync(dir, { recursive: true });
  const { spec, decisions } = doc(options);
  fs.writeFileSync(path.join(dir, "SPEC.md"), spec);
  fs.writeFileSync(path.join(dir, "decisions.md"), decisions || "decisions.md — fixture\n");
  return root;
}

function lineage(root: string, args: string[]): { code: number; stdout: string; stderr: string } {
  const r = spawnSync(process.execPath, [BIN, "unit-lineage", "--root", root, ...args], { encoding: "utf8" });
  return { code: r.status ?? 1, stdout: r.stdout, stderr: r.stderr };
}

test("a triage block the machine re-derives passes without a print-drift finding (S4)", () => {
  const root = fixture();
  try {
    const r = lineage(root, ["--unit", UNIT_SLUG, "--stage", "plan"]);
    assert.match(r.stdout, /LINEAGE OK/, `${r.stdout}\n${r.stderr}`);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("a pasted triage block that drifted inside its header line is refused print-drift (S4)", () => {
  const root = fixture({ triageHeader: "TRIAGE — 2999-print-drift (fix)\n(pasted by hand)" });
  try {
    const r = lineage(root, ["--unit", UNIT_SLUG, "--stage", "plan"]);
    assert.notEqual(r.code, 0, "drift is a block, not a pass");
    assert.match(r.stdout, /print-drift/i, `${r.stdout}\n${r.stderr}`);
    assert.match(r.stdout, /Triaged steps/, "the block name is the finding");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("a pasted open-questions@1 block whose rows no longer match the ledger is refused print-drift (S4)", () => {
  const openQuestions = `
## Open questions

\`\`\`text
open-questions@1
Unit: 2999-print-drift
Open questions: 1
- Q1 · design · which scope?
  Blocks: nothing
  Searched: tree
  Options:
    - one
Route back: design
Continuation: no-decision-available
Decision: open
\`\`\`
`;
  const root = fixture({ openQuestions, decisions: "open-questions@1\n| id | date | kind | question | answer | source |\n|---|---|---|---|---|---|\n| Q1 | 2026-12-22 | open-question | which scope? | unknown | source |\n" });
  try {
    const r = lineage(root, ["--unit", UNIT_SLUG, "--stage", "plan"]);
    assert.notEqual(r.code, 0, "a stale pasted open-questions block is drift");
    assert.match(r.stdout, /print-drift/i);
    assert.match(r.stdout, /open-questions@1/);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
