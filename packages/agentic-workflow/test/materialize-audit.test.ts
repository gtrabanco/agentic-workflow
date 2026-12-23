#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/materialize-audit/index.ts,packages/agentic-workflow/src/runner/runner-commands.ts,packages/agentic-workflow/src/runner/help.ts obligations=contract,failure-path,boundary

/**
 * materialize-audit.test.ts — the on-demand materialization-gap sweep's sibling
 * suite (issue #1050 S1–S7; contract `materialization-receipt@1`).
 *
 * The sweep is the on-demand, read-only half of the #746 dimension: it reads a
 * target's OWN declarations (its guide's documentation map, its charter's
 * architectural-boundaries slot, its working rules) and never hardcodes a
 * target path or a carrier destination. The cases below assert obligations,
 * not implementation:
 *
 *   1. an undeclaring target answers the honest `n/a` receipt — never a guessed
 *      sweep (Non-negotiable 1, D6)
 *   2. a declared target sweeps: each candidate carries a rung from the
 *      published `MATERIALIZATION_RUNGS` and, when admitted, two independent
 *      evidence pointers
 *   3. exact-or-skip admission: a candidate without two pointers is a counted
 *      `skipped` row with its reason, never silently dropped (S3, #746)
 *   4. rung ordering: cheapest sufficient mechanism first (R1 → R2 → R3 → R4)
 *   5. the `Enforced by:` back-pointer cell is read from the target's prose and
 *      emitted beside the candidate it binds (S5)
 *   6. the shrinking-only baseline: an entry that no longer violates its rule
 *      is the sweep's own failing state, named in the receipt (S6, D7)
 *   7. IR12: progress goes to stderr, stdout stays the machine receipt
 *   8. determinism: the same tree renders the same bytes; the sweep writes
 *      nothing
 *
 * Run: `bun test packages/agentic-workflow/test/materialize-audit.test.ts`
 * (fallback `node --test packages/agentic-workflow/test/materialize-audit.test.ts`).
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { MATERIALIZATION_RUNGS } from "@gtrabanco/agentic-workflow-schema";

import {
  CONTRACT,
  buildMaterializeAudit,
  renderReceipt,
} from "../src/materialize-audit/index.ts";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CRATE_CLI = path.resolve(HERE, "..", "bin", "agentic-workflow.ts");
test("a `materializable: #<n>` state cell is a filed unit, never a published-vocabulary carrier (S3)", () => {
  // `materializable: #<issue>` names a filed unit (the carrier is a future
  // unit), so it is not a published-vocabulary carrier and must never be
  // classified as one; the issue target is not a gate that verifies anything.
  const root = toyRepo({
    "AGENTS.md": `# AGENTS.md

## Documentation map

| Task | Required docs |
|---|---|
| Any change | docs/workflow/SKILL_AUTHORING.md |

## Inviolable rules

- \`IR10-x | a fact is asked, never guessed | skills/DESIGN.md#block:ask@1 | materializable: #644\`
- \`IR1-y | a closed vocabulary has one owner | AGENTS.md | materialized: published-vocabulary-parity\`
`,
    "docs/workflow/SKILL_AUTHORING.md": "# Skill authoring\n\nOne PR per unit of work.\n",
  });
  try {
    const result = buildMaterializeAudit(root);
    const issueTarget = result.candidates.filter((c) => c.enforcedBy === "#644");
    assert.equal(issueTarget.length, 0, "a `#<n>` issue target is never a carrier cell");
    assert.ok(
      result.candidates.some((c) => c.enforcedBy === "published-vocabulary-parity" && c.rung === "existing-gate"),
      "a real materialized: gate still classifies at existing-gate",
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

const COMMAND = "materialize-audit";

/** One throwaway target tree per case, cleaned by its own `try/finally`. */
function toyRepo(files: Record<string, string>): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "aw1050-sweep-"));
  for (const [rel, body] of Object.entries(files)) {
    const full = path.join(dir, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, body, "utf8");
  }
  return dir;
}

const sweep = (args: string[]) =>
  spawnSync(process.execPath, [CRATE_CLI, COMMAND, ...args], { encoding: "utf8" });

/* ── the declared target: a guide that names its prose sources and carriers ── */

/** A minimal guide declaring a documentation map (prose sources) and a
 *  charter `Architectural boundaries` slot (where carriers land). `prose`
 *  rows carry a rule statement the sweep may classify. */
const DECLARED_GUIDE = `# AGENTS.md

## Documentation map

| Task | Required docs |
|---|---|
| Any change | docs/workflow/SKILL_AUTHORING.md |

## Inviolable rules

- \`IR1-vocabulary-residency | a closed vocabulary has one owner and every consumer imports it | docs/architecture/ARCHITECTURAL_INVARIANTS.md | materialized: published-vocabulary-parity\`

## Working rules

- Every command reports progress on stderr only, the machine receipt on stdout.
`;

/** A target with no documentation-map row and no boundaries slot: the honest
 *  `n/a` — the sweep must not invent a source list. */
const UNDECLARED_GUIDE = `# AGENTS.md

## Purpose

This project declares nothing about where its prose lives or where carriers land.
`;

test("an undeclaring target answers the honest n/a receipt, never a guessed sweep (O1)", () => {
  const root = toyRepo({ "AGENTS.md": UNDECLARED_GUIDE });
  try {
    const result = buildMaterializeAudit(root);
    assert.equal(result.contract, CONTRACT, "the receipt carries its own contract id");
    assert.equal(result.verdict, "n/a", "no declared sources → the honest n/a verdict");
    assert.equal(result.candidates.length, 0, "no candidate is invented for an undeclaring target");
    assert.ok(
      result.absences.some((a) => /declaration|documentation map|boundaries/iu.test(a)),
      "the n/a names what was absent",
    );
    const rendered = renderReceipt(result);
    assert.match(rendered, /^materialization-receipt@1/mu, "the block opens with its marker");
    assert.match(rendered, /\| verdict \| n\/a \|/mu, "the verdict cell is n/a");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("a declared target sweeps: each candidate carries a published rung (S3/S4)", () => {
  const root = toyRepo({
    "AGENTS.md": DECLARED_GUIDE,
    "docs/workflow/SKILL_AUTHORING.md": "# Skill authoring\n\nOne PR per unit of work.\n",
  });
  try {
    const result = buildMaterializeAudit(root);
    assert.equal(result.verdict, "PASS", "a declared target sweeps to a verdict");
    assert.ok(result.candidates.length > 0, "the sweep reports at least one candidate");
    for (const candidate of result.candidates) {
      if (candidate.kind === "skipped") {
        assert.equal(candidate.rung, null, "a skipped row carries no rung (admission precedes classification)");
      } else {
        assert.ok(
          (MATERIALIZATION_RUNGS as readonly string[]).includes(candidate.rung ?? ""),
          `rung ${candidate.rung} is one of the published MATERIALIZATION_RUNGS`,
        );
      }
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("exact-or-skip admission: a candidate with one pointer is a counted skip (S3, O4)", () => {
  // A guide carrying a statement with NO carrier anywhere in the target: the
  // sweep cannot bound two independent evidence pointers, so the row is
  // `skipped` with its reason and the tally counts it.
  const root = toyRepo({
    "AGENTS.md": `# AGENTS.md

## Documentation map

| Task | Required docs |
|---|---|
| Any change | docs/workflow/SKILL_AUTHORING.md |

## Inviolable rules

- \`IR9-english-only | every committed artifact is English, permanently\`
`,
    "docs/workflow/SKILL_AUTHORING.md": "# Skill authoring\n\nWrite the guide once.\n",
  });
  try {
    const result = buildMaterializeAudit(root);
    const skipped = result.candidates.filter((c) => c.kind === "skipped");
    assert.ok(skipped.length > 0, "an unpointered statement is a skipped row");
    for (const row of skipped) {
      assert.ok(row.reason && row.reason.length > 0, "a skipped row states the pointer it could not bound");
    }
    assert.ok(result.tally.skipped >= skipped.length, "skips are counted, never silently dropped");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("rung ordering is cheapest-sufficient first: the ladder is the published order (S3)", () => {
  assert.deepEqual(
    [...MATERIALIZATION_RUNGS],
    ["existing-gate", "new-suite-gate", "published-vocabulary", "soft-by-design-prose"],
    "the published rung order is the ladder's cheapest-sufficient sequence",
  );
  // A statement bound to an existing gate in the guide's own declaration gets
  // the cheapest rung (`existing-gate`), never a more expensive one.
  const root = toyRepo({
    "AGENTS.md": `# AGENTS.md

## Documentation map

| Task | Required docs |
|---|---|
| Any change | docs/workflow/SKILL_AUTHORING.md |

## Inviolable rules

- \`IR9-english-only | every committed artifact is English | AGENTS.md | materialized: docs-language\`
`,
    "docs/workflow/SKILL_AUTHORING.md": "# Skill authoring\n\nWrite the guide once.\n",
  });
  try {
    const result = buildMaterializeAudit(root);
    const enforced = result.candidates.filter((c) => c.rung === "existing-gate");
    assert.ok(enforced.length > 0, "a statement an existing gate verifies classifies at the cheapest rung");
    for (const row of enforced) {
      assert.ok(
        row.enforcedBy && row.enforcedBy.length > 0,
        "the receipt carries the Enforced by: back-pointer cell for the carrier",
      );
    }
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("the Enforced by: back-pointer cell is read from the target's prose (S5)", () => {
  const root = toyRepo({
    "AGENTS.md": `# AGENTS.md

## Documentation map

| Task | Required docs |
|---|---|
| Any change | docs/workflow/SKILL_AUTHORING.md |

## Inviolable rules

- \`IR1-x | a statute | docs/architecture/ARCHITECTURAL_INVARIANTS.md | soft-by-design: no offline check can decide it\`
`,
    "docs/workflow/SKILL_AUTHORING.md": "# Skill authoring\n\nEnforced by: \`docs-language\` — the check that refuses a translated sibling.\n",
  });
  try {
    const result = buildMaterializeAudit(root);
    const withPointer = result.candidates.filter((c) => c.enforcedBy && c.enforcedBy.length > 0);
    assert.ok(withPointer.length > 0, "an `Enforced by:` pointer in the prose is carried into the receipt");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("the shrinking-only baseline fails when a baseline entry no longer violates (S6, O7)", () => {
  // A baseline row names a candidate that the sweep no longer sees as a
  // violation; the sweep reports the failing state itself, never a second gate.
  const root = toyRepo({
    "AGENTS.md": DECLARED_GUIDE,
    "docs/workflow/SKILL_AUTHORING.md": "# Skill authoring\n\nOne PR per unit of work.\n",
    ".agentic-workflow/materialize-baseline.txt": "# a baseline entry that no longer violates\nunmaterialized-convention | a statement that is already carried\n",
  });
  try {
    const result = buildMaterializeAudit(root, { baseline: ".agentic-workflow/materialize-baseline.txt" });
    assert.equal(result.baselineStale.length > 0, true, "a baseline entry that stopped violating is reported");
    assert.ok(
      result.baselineStale.every((row) => row.reason && row.reason.length > 0),
      "the stale baseline row names why it no longer violates",
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("IR12: progress goes to stderr while stdout stays the machine receipt", () => {
  const root = toyRepo({
    "AGENTS.md": DECLARED_GUIDE,
    "docs/workflow/SKILL_AUTHORING.md": "# Skill authoring\n\nOne PR per unit of work.\n",
  });
  try {
    const result = sweep([root, "--debug"]);
    assert.equal(result.status, 0, `the sweep exits 0 for a declared target (stderr: ${result.stderr})`);
    assert.match(result.stdout, /^materialization-receipt@1/mu, "stdout carries the receipt marker");
    assert.ok(result.stderr.length > 0, "--debug surfaces progress on stderr only");
    assert.doesNotMatch(result.stdout, /^progress/mu, "no progress byte lands on stdout");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("the same tree renders the same bytes and the sweep writes nothing", () => {
  const root = toyRepo({
    "AGENTS.md": DECLARED_GUIDE,
    "docs/workflow/SKILL_AUTHORING.md": "# Skill authoring\n\nOne PR per unit of work.\n",
  });
  try {
    const before = fs.readdirSync(root).sort();
    const first = buildMaterializeAudit(root);
    const second = buildMaterializeAudit(root);
    assert.equal(renderReceipt(first), renderReceipt(second), "two runs over the same tree are byte-identical");
    assert.deepEqual(fs.readdirSync(root).sort(), before, "the sweep creates no file in the target");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("a placeholder soft-by-design marker is a placeholder, not a declaration (S3/S7)", () => {
  // A statement whose `soft-by-design:` cell is the grammar's own placeholder
  // (`<reason>`) or a bare marker with no reason has declared nothing: it must
  // never classify onto the rung ladder as if it carried a real reason.
  const root = toyRepo({
    "AGENTS.md": `# AGENTS.md

## Documentation map

| Task | Required docs |
|---|---|
| Any change | docs/workflow/SKILL_AUTHORING.md |

## Inviolable rules

- \`IR1-x | a rule with no real reason | AGENTS.md | soft-by-design: <reason>\`
- \`IR2-y | a rule with no reason at all | AGENTS.md | soft-by-design:\`
`,
    "docs/workflow/SKILL_AUTHORING.md": "# Skill authoring\n\nOne PR per unit of work.\n",
  });
  try {
    const result = buildMaterializeAudit(root);
    const placeholder = result.candidates.filter((c) => c.rung === "soft-by-design-prose");
    assert.equal(placeholder.length, 0, "a placeholder reason is never a soft-by-design declaration");
    assert.ok(
      result.candidates.every((c) => c.kind === "skipped"),
      "a statement with no real reason is a counted skip, never a classified row",
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("narrative carriers named by the documentation map never flood the candidate table (S2, S7)", () => {
  // The documentation map is a prose-source declaration, but a narrative
  // carrier — a log, a journal, a roadmap, a changelog — is history, not a
  // rule statement: its bullets are log entries, never convertible conventions.
  const root = toyRepo({
    "AGENTS.md": `# AGENTS.md

## Documentation map

| Task | Required docs |
|---|---|
| Picking up work | docs/ROADMAP.md, docs/LOGS.md, docs/workflow/SKILL_AUTHORING.md |

## Working rules

- Every command reports progress on stderr only.
`,
    "docs/ROADMAP.md": "# Roadmap\n\n- IR9-english-only | a roadmap note that only talks about the law\n",
    "docs/LOGS.md": "# Logs\n\n- IR1-x | a session record mentioning a rule id\n- materialized: docs-language\n",
    "docs/workflow/SKILL_AUTHORING.md": "# Skill authoring\n\n- \`IR9-english-only | every committed artifact is English | AGENTS.md | materialized: docs-language\`\n",
  });
  try {
    const result = buildMaterializeAudit(root);
    assert.ok(
      result.candidates.every((c) => c.source !== "docs/ROADMAP.md" && c.source !== "docs/LOGS.md"),
      "a narrative carrier's bullets are never candidates",
    );
    assert.ok(
      result.candidates.some((c) => c.source === "docs/workflow/SKILL_AUTHORING.md" && c.rung === "existing-gate"),
      "the rule-bearing source still classifies",
    );
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("a usage error names the legal arguments and exits 2 (fail-closed)", () => {
  const result = sweep(["--invented-flag"]);
  assert.equal(result.status, 2, "an unknown flag is a usage error");
  assert.match(result.stderr, /usage:/u, "the usage error names the legal form");
});

test("--guide is refused by name, never absorbed with success (review attempt 1 correction)", () => {
  // The guide is fixed to the target's own contract (AGENTS.md, D6); a caller
  // passing an explicit alternate guide path must be refused by name with exit
  // 2 — an option consumed and discarded with success is a silent ignore (the
  // delta review's one blocker: `--guide docs/OTHER.md` once returned exit 0
  // with a sweep over AGENTS.md anyway).
  const result = sweep([toyRepo({}), "--guide", "docs/OTHER.md"]);
  assert.equal(result.status, 2, "an explicit option the sweep does not honor is a usage refusal");
  assert.match(result.stderr, /--guide is not supported/u, "the refusal names the flag");
  assert.match(result.stderr, /AGENTS\.md/u, "the refusal names the fixed guide");
  assert.doesNotMatch(result.stdout, /materialization-receipt/u, "no receipt is printed for a refused flag");
});

