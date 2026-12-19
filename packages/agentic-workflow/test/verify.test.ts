/**
 * verify.test.mjs — issue #260 AC6: the document verifier (`agentic-workflow
 * verify`), the non-negotiable #2 tool that is distinct from the `edit`
 * writer CLI and fails closed on a unit doc that does not satisfy the frozen
 * schemas.
 *
 * The suite carries the two frozen-failure reproducers of the unit (PE-012):
 * the 2026-09-24 fabricated receipt (a REVIEW-RAN mark produced as plausible
 * text — future-dated, or naming a commit that does not exist, or carrying a
 * truncated sha) and the fix-258 unclosed-obligations class. Written
 * red-first: the module did not exist when this landed.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync, readFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import { verifyUnitDoc, VERIFY_CONTRACT_ID } from "../src/verify/Verify.ts";

const BIN = fileURLToPath(new URL("../bin/agentic-workflow.ts", import.meta.url));

// A minimal spec-by-reference unit doc that satisfies the shape: every
// required section present, a closed Log, no obligations table.
const BASE_DOC = [
  "# fix/999-example",
  "",
  "## Issue",
  "`#999` — example.",
  "",
  "## Specs",
  "**S1 — example.**",
  "> example words",
  "",
  "## Impact",
  "none",
  "",
  "## Non-goals",
  "none",
  "",
  "## Future cost",
  "none",
  "",
  "## Applicable tests",
  "n/a",
  "",
  "## Known pre-existing issues",
  "none",
  "",
  "## Tasks",
  "- P1 — do the thing (validator: `true` exits 0)",
  "  (Implements: S1)",
  "",
  "## Findings",
  "",
  "## Log",
  "- **L1** — 2026-11-08, the request, verbatim:",
  "  ```",
  "  example",
  "  ```",
  "",
  "## Next",
  "done.",
  "",
  "## References",
  "none",
  "",
].join("\n");

// Real HEAD from the repo the tests run in: receipt marks naming it are real
// marks, not fabrications.
const realSha = spawnSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).stdout.trim();

function writeDoc(body: string, extraFiles: Record<string, string> = {}): { dir: string; path: string; cleanup: () => void } {
  const dir = mkdtempSync(join(tmpdir(), "aw-verify-"));
  const path = join(dir, "SPEC.md");
  writeFileSync(path, body);
  for (const [name, content] of Object.entries(extraFiles)) {
    writeFileSync(join(dir, name), content);
  }
  return { dir, path, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

test("verifyUnitDoc passes a minimal spec-by-reference unit doc", () => {
  const { path, cleanup } = writeDoc(BASE_DOC);
  try {
    const result = verifyUnitDoc({ text: readFileSync(path, "utf8"), path, headExists: () => true, now: "2026-11-08" });
    assert.equal(result.ok, true, JSON.stringify(result.violations));
    assert.equal(result.contract, VERIFY_CONTRACT_ID);
    assert.equal(result.shape, "spec-by-reference");
  } finally {
    cleanup();
  }
});

test("verify refuses a doc missing a required section", () => {
  const body = BASE_DOC.replace("## Non-goals\nnone\n\n", "");
  const { path, cleanup } = writeDoc(body);
  try {
    const result = verifyUnitDoc({ text: readFileSync(path, "utf8"), path, headExists: () => true, now: "2026-11-08" });
    assert.equal(result.ok, false);
    assert.ok(
      result.violations.some((v) => v.code === "section-missing" && v.message.includes("Non-goals")),
      JSON.stringify(result.violations),
    );
  } finally {
    cleanup();
  }
});

test("verify refuses a legacy doc whose Evidence table drops a required column", () => {
  // A legacy-shape doc: Evidence table present but missing the Verified-by column.
  const body = [
    "# fix/998-legacy",
    "",
    "## Objective",
    "example",
    "",
    "## Why",
    "example",
    "",
    "## User outcome",
    "example",
    "",
    "## Acceptance criteria",
    "- [ ] AC1 — example",
    "",
    "## Impact",
    "none",
    "",
    "## Non-goals",
    "none",
    "",
    "## Future cost",
    "none",
    "",
    "## Applicable tests",
    "n/a",
    "",
    "## Known pre-existing issues",
    "none",
    "",
    "## Tasks",
    "- P1 — do the thing",
    "",
    "## Evidence",
    "",
    "| AC | What was run | Exit / digest | Output (≤2 lines) |",
    "|---|---|---|---|",
    "| AC1 | `true` | exit 0 | — |",
    "",
    "## Progress log",
    "",
    "## Next",
    "done.",
    "",
    "## References",
    "none",
    "",
  ].join("\n");
  const { path, cleanup } = writeDoc(body);
  try {
    const result = verifyUnitDoc({ text: readFileSync(path, "utf8"), path, headExists: () => true, now: "2026-11-08" });
    assert.equal(result.ok, false);
    assert.ok(
      result.violations.some((v) => v.code === "evidence-columns"),
      JSON.stringify(result.violations),
    );
  } finally {
    cleanup();
  }
});

test("verify refuses an unclosed obligations row (the fix-258 failure class)", () => {
  const obligations = [
    "### Obligations",
    "",
    "| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |",
    "|---|---|---|---|---|---|---|---|---|",
    "| O1 | S1 | example invariant | P2 | P2 | execute-phase | `true` exits 0 | suite row | verified |",
    "| O2 | S2 | another invariant | P3 | P3 | execute-phase | `true` exits 0 | suite row | planned |",
    "",
  ].join("\n");
  const { path, cleanup } = writeDoc(BASE_DOC.replace("## Findings\n", `## Findings\n${obligations}`));
  try {
    const result = verifyUnitDoc({ text: readFileSync(path, "utf8"), path, headExists: () => true, now: "2026-11-08" });
    assert.equal(result.ok, false);
    assert.ok(
      result.violations.some((v) => v.code === "obligations-open" && v.message.includes("O2")),
      JSON.stringify(result.violations),
    );
  } finally {
    cleanup();
  }
});

test("verify passes when every obligations row is verified or an evidenced n/a", () => {
  const obligations = [
    "### Obligations",
    "",
    "| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |",
    "|---|---|---|---|---|---|---|---|---|",
    "| O1 | S1 | example invariant | P2 | P2 | execute-phase | `true` exits 0 | suite row | verified |",
    "| O2 | S2 | another invariant | P3 | P3 | execute-phase | n/a: no behaviour | row | n/a: no behaviour |",
    "",
  ].join("\n");
  const { path, cleanup } = writeDoc(BASE_DOC.replace("## Findings\n", `## Findings\n${obligations}`));
  try {
    const result = verifyUnitDoc({ text: readFileSync(path, "utf8"), path, headExists: () => true, now: "2026-11-08" });
    assert.equal(result.ok, true, JSON.stringify(result.violations));
  } finally {
    cleanup();
  }
});

test("verify also reads a sibling planning-obligations.md (the M/L ledger home)", () => {
  const sibling = [
    "| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |",
    "|---|---|---|---|---|---|---|---|---|",
    "| O1 | S1 | example | P2 | P2 | execute-phase | `true` exits 0 | row | verified |",
    "| O2 | S2 | example | P3 | P3 | execute-phase | `true` exits 0 | row | in-progress |",
    "",
  ].join("\n");
  const { path, cleanup } = writeDoc(BASE_DOC, { "planning-obligations.md": sibling });
  try {
    const dir = path.slice(0, path.lastIndexOf("/"));
    const result = verifyUnitDoc({
      text: readFileSync(path, "utf8"),
      path,
      siblingDir: dir,
      headExists: () => true,
      now: "2026-11-08",
    });
    assert.equal(result.ok, false);
    assert.ok(
      result.violations.some((v) => v.code === "obligations-open" && v.message.includes("O2")),
      JSON.stringify(result.violations),
    );
  } finally {
    cleanup();
  }
});

test("verify refuses a fabricated receipt mark: sha absent from the repo (2026-09-24 reproducer)", () => {
  const fabricated = BASE_DOC.replace(
    "## Log\n",
    "## Log\n- **R1** — 2026-11-08, review of HEAD a009aafb00000000000000000000000000000000, verdict PASS\n",
  );
  const { path, cleanup } = writeDoc(fabricated);
  try {
    const result = verifyUnitDoc({
      text: readFileSync(path, "utf8"),
      path,
      headExists: (sha) => sha === realSha,
      now: "2026-11-08",
    });
    assert.equal(result.ok, false);
    assert.ok(
      result.violations.some((v) => v.code === "receipt-unknown-head" && v.message.includes("a009aafb")),
      JSON.stringify(result.violations),
    );
  } finally {
    cleanup();
  }
});

test("verify refuses a fabricated receipt mark: future-dated or truncated sha", () => {
  const future = BASE_DOC.replace(
    "## Log\n",
    "## Log\n- **R1** — 2027-01-01, review of the change, verdict PASS\n",
  );
  const truncated = BASE_DOC.replace(
    "## Log\n",
    "## Log\n- **G1** — 2026-11-08, gate run, head a009aafb…, exit 0\n",
  );
  const cases = [
    { body: future, code: "receipt-future-date" },
    { body: truncated, code: "receipt-malformed-head" },
  ];
  for (const { body, code } of cases) {
    const { path, cleanup } = writeDoc(body);
    try {
      const result = verifyUnitDoc({ text: readFileSync(path, "utf8"), path, headExists: () => true, now: "2026-11-08" });
      assert.equal(result.ok, false, code);
      assert.ok(result.violations.some((v) => v.code === code), JSON.stringify(result.violations));
    } finally {
      cleanup();
    }
  }
});

test("verify accepts a real receipt mark: the repo's HEAD sha and a past date", () => {
  const real = BASE_DOC.replace(
    "## Log\n",
    `## Log\n- **R1** — 2026-11-08, review of HEAD ${realSha}, verdict PASS\n- **G1** — 2026-11-08, gate run, HEAD ${realSha} | true | exit 0\n`,
  );
  const { path, cleanup } = writeDoc(real);
  try {
    const result = verifyUnitDoc({
      text: readFileSync(path, "utf8"),
      path,
      headExists: (sha) => sha === realSha,
      now: "2026-11-08",
    });
    assert.equal(result.ok, true, JSON.stringify(result.violations));
  } finally {
    cleanup();
  }
});

// The #892 S3 finding: a `## Log` entry is an entry, not a physical line — the
// rule the dimension-regression reader already implements. The receipt checks
// below pin the same entry read for the `R`/`G` head-sha checks.
test("verify resolves a receipt whose HEAD sha wraps onto a continuation line", () => {
  const wrapped = BASE_DOC.replace(
    "## Log\n",
    `## Log\n- **G1** — 2026-11-08, the offline gate at HEAD\n  ${realSha} · \`bun scripts/local-gate.mjs\` · exit 0 · PASS\n`,
  );
  const { path, cleanup } = writeDoc(wrapped);
  try {
    const result = verifyUnitDoc({
      text: readFileSync(path, "utf8"),
      path,
      headExists: (sha) => sha === realSha,
      now: "2026-11-08",
    });
    assert.equal(result.ok, true, JSON.stringify(result.violations));
  } finally {
    cleanup();
  }
});

test("verify refuses a truncated receipt sha without the ellipsis, on either line", () => {
  // The 2026-09-24 rule's exact hole: `HEAD 9addb0bc9` (9 hex, no `…`) never
  // matched the 40-hex collector, and because `HEAD` was present the
  // without-HEAD refusal never fired either — the sha passed unverified. The
  // entry read closes it on the head line and on a continuation alike.
  for (const receipt of [
    `- **G1** — 2026-11-08, GATE-RAN | HEAD 9addb0bc9 | \`bun scripts/local-gate.mjs\` | exit 0\n`,
    `- **G1** — 2026-11-08, the gate at HEAD\n  9addb0bc9 · \`bun scripts/local-gate.mjs\` · exit 0\n`,
  ]) {
    const doc = BASE_DOC.replace("## Log\n", `## Log\n${receipt}`);
    const { path, cleanup } = writeDoc(doc);
    try {
      const result = verifyUnitDoc({ text: readFileSync(path, "utf8"), path, headExists: () => true, now: "2026-11-08" });
      assert.equal(result.ok, false, JSON.stringify(result.violations));
      assert.ok(
        result.violations.some((v) => v.code === "receipt-malformed-head"),
        JSON.stringify(result.violations),
      );
    } finally {
      cleanup();
    }
  }
});

test("verify keeps the entry boundary: a later entry's sha is never this receipt's", () => {
  // The same guard the dimension-regression reader pins (O3): an entry that
  // records no sha does not borrow the next entry's — the sha check reads the
  // entry's own text, not whatever prose follows the bullet.
  const doc = BASE_DOC.replace(
    "## Log\n",
    `## Log\n- **G1** — 2026-11-08, the gate ran with no head recorded\n- **G2** — 2026-11-08, the next gate at HEAD ${realSha} | exit 0\n`,
  );
  const { path, cleanup } = writeDoc(doc);
  try {
    const result = verifyUnitDoc({
      text: readFileSync(path, "utf8"),
      path,
      headExists: (sha) => sha === realSha,
      now: "2026-11-08",
    });
    assert.equal(result.ok, false, JSON.stringify(result.violations));
    assert.ok(
      result.violations.filter((v) => v.code === "receipt-malformed-head").length >= 1,
      JSON.stringify(result.violations),
    );
  } finally {
    cleanup();
  }
});

test("verify refuses an unknown Log kind token", () => {
  const bad = BASE_DOC.replace("## Log\n", "## Log\n- **X1** — 2026-11-08, something that never happened\n");
  const { path, cleanup } = writeDoc(bad);
  try {
    const result = verifyUnitDoc({ text: readFileSync(path, "utf8"), path, headExists: () => true, now: "2026-11-08" });
    assert.equal(result.ok, false);
    assert.ok(
      result.violations.some((v) => v.code === "log-kind" && v.message.includes("X1")),
      JSON.stringify(result.violations),
    );
  } finally {
    cleanup();
  }
});

test("CLI: verify exits 0 with a receipt block on a clean doc, 2 with VERIFY REFUSAL on a violation", () => {
  const { path, cleanup } = writeDoc(BASE_DOC);
  try {
    const ok = spawnSync("bun", [BIN, "verify", path], { encoding: "utf8" });
    assert.equal(ok.status, 0, ok.stdout + ok.stderr);
    assert.match(ok.stdout, /VERIFY PASS/u);

    const bad = BASE_DOC.replace("## Non-goals\nnone\n\n", "");
    const badPath = join(path.slice(0, path.lastIndexOf("/")), "BAD.md");
    writeFileSync(badPath, bad);
    const refusal = spawnSync("bun", [BIN, "verify", badPath], { encoding: "utf8" });
    assert.equal(refusal.status, 2);
    assert.match(refusal.stderr, /VERIFY REFUSAL —/u);
    assert.match(refusal.stderr, /Non-goals/u);
    rmSync(badPath, { force: true });
  } finally {
    cleanup();
  }
});

// ── Tree cross-checks (issue #227's 2026-11-03 re-scope residual) ──────────

// The frozen-failure corpus of unit 227: a doc whose citations drift from the
// tree used to pass verification. `pathExists`/`rootHasDir`/`gateKnown` are
// injected exactly like `headExists`; `null` (no repo context, `--no-git`)
// skips the check it feeds instead of passing silently on a stale claim.

const CITATION_DOC = BASE_DOC.replace(
  "## References\nnone\n",
  "## References\n- `packages/agentic-workflow/src/verify/Verify.ts:305` — the receipt checker\n",
);

const TREE = new Set([
  "docs",
  "docs/fix",
  "docs/fix/201-operator-approved-pass-routing",
  "docs/fix/201-operator-approved-pass-routing/SPEC.md",
  "packages",
  "packages/agentic-workflow",
  "packages/agentic-workflow/src",
  "packages/agentic-workflow/src/verify",
  "packages/agentic-workflow/src/verify/Verify.ts",
  "scripts",
  "scripts/audit-pr-gate.mjs",
  "skills",
  "skills/unit-lane",
  "skills/unit-lane/SKILL.md",
]);
const treeContext = {
  pathExists: (p: string) => TREE.has(p),
  rootHasDir: (seg: string) => TREE.has(seg),
  gateKnown: (id: string) =>
    TREE.has(`skills/${id}/SKILL.md`) || id === "phase-lint-rules" || id === "branch-pushed",
};

test("verify refuses a root-relative path citation the tree does not hold (unit 227 corpus)", () => {
  const stale = CITATION_DOC.replace("packages/agentic-workflow/src/verify/Verify.ts:305", "scripts/retracted-gate.mjs:12");
  const { path, cleanup } = writeDoc(stale);
  try {
    const result = verifyUnitDoc({ text: readFileSync(path, "utf8"), path, headExists: () => true, now: "2026-11-08", ...treeContext });
    assert.equal(result.ok, false);
    assert.ok(
      result.violations.some((v) => v.code === "cited-path-missing" && v.message.includes("scripts/retracted-gate.mjs")),
      JSON.stringify(result.violations),
    );
  } finally {
    cleanup();
  }
});

test("verify keeps a resolvable :line citation and refuses only the missing file", () => {
  const { path, cleanup } = writeDoc(CITATION_DOC);
  try {
    const ok = verifyUnitDoc({ text: readFileSync(path, "utf8"), path, headExists: () => true, now: "2026-11-08", ...treeContext });
    assert.equal(ok.ok, true, JSON.stringify(ok.violations));
  } finally {
    cleanup();
  }
});

test("verify does not treat context-relative shorthand, brace expansion or commands as path claims", () => {
  const shapes = [
    "- `src/passes/` shorthand without an extension",
    "- `references/ADVERSARIAL_SETUP.md` context-relative (no root `references/` dir)",
    "- `packages/pi-agentic-workflow/src/config/{types,schema}.ts` brace expansion",
    "- `bun test packages/agentic-workflow/test/verify.test.mjs` a command, not a path",
    "- `feat/227-deterministic-artifact-emitters` a branch name (no root dir, no extension)",
  ];
  const body = CITATION_DOC.replace("## References\n- `packages/agentic-workflow/src/verify/Verify.ts:305` — the receipt checker\n", `## References\n${shapes.join("\n")}\n`);
  const { path, cleanup } = writeDoc(body);
  try {
    const result = verifyUnitDoc({ text: readFileSync(path, "utf8"), path, headExists: () => true, now: "2026-11-08", ...treeContext });
    assert.equal(result.ok, true, JSON.stringify(result.violations));
  } finally {
    cleanup();
  }
});

test("verify refuses a gate citation nothing publishes (unit 227 corpus)", () => {
  const cited = CITATION_DOC.replace(
    "## References\n- `packages/agentic-workflow/src/verify/Verify.ts:305` — the receipt checker\n",
    "## References\nThe `retracted-gate` gate was never published.\n",
  );
  const { path, cleanup } = writeDoc(cited);
  try {
    const result = verifyUnitDoc({ text: readFileSync(path, "utf8"), path, headExists: () => true, now: "2026-11-08", ...treeContext });
    assert.equal(result.ok, false);
    assert.ok(
      result.violations.some((v) => v.code === "cited-gate-unknown" && v.message.includes("retracted-gate")),
      JSON.stringify(result.violations),
    );
  } finally {
    cleanup();
  }
});

test("verify accepts gate citations that resolve to published sources", () => {
  const cited = CITATION_DOC.replace(
    "## References\n- `packages/agentic-workflow/src/verify/Verify.ts:305` — the receipt checker\n",
    "## References\nThe `unit-lane` gate, the `phase-lint-rules` gate and the `branch-pushed` gate are published.\n",
  );
  const { path, cleanup } = writeDoc(cited);
  try {
    const result = verifyUnitDoc({ text: readFileSync(path, "utf8"), path, headExists: () => true, now: "2026-11-08", ...treeContext });
    assert.equal(result.ok, true, JSON.stringify(result.violations));
  } finally {
    cleanup();
  }
});

test("verify skips the cross-checks when the repo context is absent (null deps, --no-git)", () => {
  const stale = CITATION_DOC.replace("packages/agentic-workflow/src/verify/Verify.ts:305", "scripts/retracted-gate.mjs:12")
    + "\nThe `retracted-gate` gate, too.\n";
  const { path, cleanup } = writeDoc(stale);
  try {
    const result = verifyUnitDoc({ text: readFileSync(path, "utf8"), path, headExists: null, now: "2026-11-08", pathExists: null, rootHasDir: null, gateKnown: null });
    assert.equal(result.ok, true, JSON.stringify(result.violations));
    assert.ok(!result.checks.includes("cited-paths") && !result.checks.includes("cited-gates"), result.checks.join(","));
  } finally {
    cleanup();
  }
});

test("verify does not scan fenced blocks for citation claims", () => {
  const fenced = CITATION_DOC.replace(
    "## References\n- `packages/agentic-workflow/src/verify/Verify.ts:305` — the receipt checker\n",
    "## References\nVerbatim quotes stay verbatim:\n```\nThe `retracted-gate` gate and `scripts/retracted-gate.mjs:12` live in the quote only.\n```\n",
  );
  const { path, cleanup } = writeDoc(fenced);
  try {
    const result = verifyUnitDoc({ text: readFileSync(path, "utf8"), path, headExists: () => true, now: "2026-11-08", ...treeContext });
    assert.equal(result.ok, true, JSON.stringify(result.violations));
  } finally {
    cleanup();
  }
});

test("CLI: the verify cross-checks wire to the containing repo, and --no-git skips them", () => {
  const dir = mkdtempSync(join(tmpdir(), "aw-verify-cli-"));
  try {
    // Outside a repo the root falls back to the doc's directory, so a cited
    // path resolves against it: `sub/real.mjs` exists, `sub/missing.mjs` does not.
    mkdirSync(join(dir, "sub"));
    writeFileSync(join(dir, "sub", "real.mjs"), "// tree member\n");
    const okDoc = join(dir, "SPEC.md");
    writeFileSync(okDoc, CITATION_DOC.replace("packages/agentic-workflow/src/verify/Verify.ts:305", "sub/real.mjs"));
    const ok = spawnSync("bun", [BIN, "verify", okDoc], { encoding: "utf8" });
    assert.equal(ok.status, 0, ok.stdout + ok.stderr);
    assert.match(ok.stdout, /cited-paths/u);

    const staleDoc = join(dir, "STALE.md");
    writeFileSync(staleDoc, CITATION_DOC.replace("packages/agentic-workflow/src/verify/Verify.ts:305", "sub/missing.mjs"));
    const stale = spawnSync("bun", [BIN, "verify", staleDoc], { encoding: "utf8" });
    assert.equal(stale.status, 2);
    assert.match(stale.stderr, /cited-path-missing/u);

    const skipped = spawnSync("bun", [BIN, "verify", staleDoc, "--no-git"], { encoding: "utf8" });
    assert.equal(skipped.status, 0, skipped.stdout + skipped.stderr);
    assert.doesNotMatch(skipped.stdout, /cited-paths/u);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("CLI: gate citations resolve against the inventory's prose block, never the header cell (unit 227 corpus)", () => {
  const dir = mkdtempSync(join(tmpdir(), "aw-verify-inventory-"));
  try {
    mkdirSync(join(dir, "docs", "workflow"), { recursive: true });
    // The live inventory's rows are `id | …` lines inside the
    // `prose-gate-inventory@1` text block; only its legend and migration notes
    // are markdown. A resolver reading markdown pipes publishes nothing, so
    // every real inventory id is refused as unknown.
    writeFileSync(
      join(dir, "docs", "workflow", "GATE_INVENTORY.md"),
      [
        "# Gate inventory",
        "",
        "| Carrier | What it means |",
        "|---|---|",
        "| `script` | a root suite re-runs it |",
        "",
        "```text",
        "prose-gate-inventory@1",
        "# gate-suites: scripts/*-discipline.test.mjs",
        "gate-id | statement | carrier | file | section | token | surfaces | safety | recurrence | checkability | tier | stay-reason | rederive",
        "model-memory-provenance | a journaled claim's provenance | prose | skills/unit-lane/references/DESIGN.md | Provenance | never `confirmed` | - | 2 | 3 | 2 | prose | judgment-needed | skills/unit-lane/references/DESIGN.md#Provenance",
        "```",
        "",
      ].join("\n"),
    );
    const path = join(dir, "SPEC.md");

    const cited = BASE_DOC.replace("## References\nnone\n", "## References\nThe `model-memory-provenance` gate is an inventory row.\n");
    writeFileSync(path, cited);
    const ok = spawnSync("bun", [BIN, "verify", path], { encoding: "utf8" });
    assert.equal(ok.status, 0, ok.stdout + ok.stderr);
    assert.match(ok.stdout, /cited-gates/u);

    // The header cell is a column name, not a published gate.
    writeFileSync(path, BASE_DOC.replace("## References\nnone\n", "## References\nThe `gate-id` gate is cited.\n"));
    const header = spawnSync("bun", [BIN, "verify", path], { encoding: "utf8" });
    assert.equal(header.status, 2, header.stdout + header.stderr);
    assert.match(header.stderr, /cited-gate-unknown: .*gate-id/u);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// ── CLI wiring ──────────────────────────────────────────────────────────────

test("CLI: verify on the published 201 unit doc exits 0", () => {
  const published = fileURLToPath(
    new URL("../../../docs/fix/201-operator-approved-pass-routing/SPEC.md", import.meta.url),
  );
  const run = spawnSync("bun", [BIN, "verify", published], { encoding: "utf8" });
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /VERIFY PASS/u);
});

// ── consumed fences (issue #917) ────────────────────────────────────────────
//
// A fenced block whose first content line is a contract id is a **record**: a
// grammar a command consumes, never prose. The readers that consumed one paired
// its fences by toggling on any line that starts with a fence run, so a second
// opener inside a record closed it early and a corrupt ledger read as
// `violations: []` (issue #917's field data: a `residual-promise@1` block
// survived two relay legs that way). These cases pin the strict pairing: the two
// appended codes, the location in the message, and the carve-out that keeps a
// code sample or a highlight out of the refusal.

/** Append a fenced body to the doc's last section, so the record sits in prose. */
const withBlock = (...lines: string[]) => BASE_DOC.replace("## References\nnone\n", `## References\n\n${[...lines, ""].join("\n")}`);

/** The record shape every unit doc carries, one row. */
const RECORD = (rows = "SPEC.md | kept") => ["```text", "retention-declaration@1", "path | disposition", rows, "```"];

test("verify refuses a consumed block whose opener never closes", () => {
  const body = withBlock(
    "`residual-promise@1` example follows:",
    "",
    "```text",
    "residual-promise@1",
    "surface | consumer | date | owner",
    "`theThing` | unit:docs/fix/999-example | 2026-12-01 | owner",
  );
  const { path, cleanup } = writeDoc(body);
  try {
    const openerLine = body.split("\n").findIndex((line) => line === "```text") + 1;
    const result = verifyUnitDoc({ text: body, path, headExists: () => true, now: "2026-12-01" });
    const fences = result.violations.filter((v) => v.code === "unbalanced-fence");
    assert.equal(fences.length, 1, JSON.stringify(result.violations));
    assert.equal(result.ok, false);
    assert.match(fences[0].message, new RegExp(`unbalanced-fence|residual-promise@1`, "u"));
    assert.ok(fences[0].message.includes(`${path}:${openerLine}`), `the message names the file and opener line: ${fences[0].message}`);
    assert.ok(fences[0].message.includes("residual-promise@1"), `the message names the record: ${fences[0].message}`);
  } finally {
    cleanup();
  }
});

test("verify refuses a second opener inside a consumed block", () => {
  const body = withBlock(
    "```text",
    "residual-promise@1",
    "surface | consumer | date | owner",
    "`theThing` | unit:docs/fix/999-example | 2026-12-01 | owner",
    "",
    "### Assumptions",
    "",
    "- this prose and its opener are nested inside the record",
    "",
    "```text",
    "`other` | row:999 | 2026-12-01 | owner",
    "```",
  );
  const { path, cleanup } = writeDoc(body);
  try {
    const lines = body.split("\n");
    const recordLine = lines.findIndex((line) => line === "residual-promise@1") + 1;
    const nestedLine = lines.findIndex((line, index) => index > recordLine && line === "```text") + 1;
    const result = verifyUnitDoc({ text: body, path, headExists: () => true, now: "2026-12-01" });
    const nested = result.violations.filter((v) => v.code === "nested-opener");
    assert.equal(nested.length, 1, JSON.stringify(result.violations));
    assert.equal(result.ok, false);
    assert.ok(nested[0].message.includes(`${path}:${nestedLine}`), `the message names the nested opener: ${nested[0].message}`);
    assert.ok(nested[0].message.includes("residual-promise@1"), `the message names the record it sits in: ${nested[0].message}`);
    assert.ok(result.checks.includes("consumed-fences"), JSON.stringify(result.checks));
  } finally {
    cleanup();
  }
});

test("verify tolerates an unbalanced prose fence", () => {
  // A code sample is not a record: an unclosed highlight in the document's tail
  // is the shape a quoted snippet leaves behind, and it is never a refusal.
  const body = withBlock("```js", "const sample = 1; // no closing fence, deliberately");
  const { path, cleanup } = writeDoc(body);
  try {
    const result = verifyUnitDoc({ text: body, path, headExists: () => true, now: "2026-12-01" });
    assert.equal(result.ok, true, JSON.stringify(result.violations));
    assert.equal(result.violations.filter((v) => v.code === "unbalanced-fence" || v.code === "nested-opener").length, 0);
  } finally {
    cleanup();
  }
});

test("verify refuses a record opener swallowed by a tolerated fence", () => {
  // The carve-out is not a hole: a prose fence that swallows a record is exactly
  // the corruption the field report names (a stray opener above the record), and
  // the record is named rather than excused as prose.
  const body = withBlock(
    "```js",
    "// a sample that quotes a record",
    "```text",
    "residual-promise@1",
    "surface | consumer | date | owner",
    "`theThing` | unit:docs/fix/999-example | 2026-12-01 | owner",
    "```",
  );
  const { path, cleanup } = writeDoc(body);
  try {
    const lines = body.split("\n");
    const swallowedLine = lines.findIndex((line) => line.startsWith("// a sample")) + 2;
    const result = verifyUnitDoc({ text: body, path, headExists: () => true, now: "2026-12-01" });
    const nested = result.violations.filter((v) => v.code === "nested-opener");
    assert.equal(nested.length, 1, JSON.stringify(result.violations));
    assert.ok(nested[0].message.includes(`${path}:${swallowedLine}`), `the message names the swallowed opener: ${nested[0].message}`);
    assert.ok(nested[0].message.includes("residual-promise@1"), `the message names the record: ${nested[0].message}`);
  } finally {
    cleanup();
  }
});

test("verify keeps a balanced document green and never renames an existing code", () => {
  // The regression control: every record the templates ship is balanced, and the
  // appended codes sit beside the closed set rather than substituting for it.
  const body = withBlock(...RECORD());
  const { path, cleanup } = writeDoc(body);
  try {
    const result = verifyUnitDoc({ text: body, path, headExists: () => true, now: "2026-12-01" });
    assert.equal(result.ok, true, JSON.stringify(result.violations));
    assert.ok(result.checks.includes("consumed-fences"));
    const source = readFileSync(fileURLToPath(new URL("../src/verify/Verify.ts", import.meta.url)), "utf8");
    for (const code of [
      "empty-document", "section-missing", "section-duplicate", "section-misordered", "section-shape",
      "obligations-open", "provenance-invalid", "provenance-unpublished", "provenance-newer-than-reader",
      "provenance-format-mismatch", "provenance-grammar-mismatch", "receipt-malformed-head",
      "receipt-unknown-head", "receipt-future-date", "evidence-columns", "progress-entry", "log-kind",
      "cited-path-missing", "cited-gate-unknown",
    ]) {
      assert.ok(source.includes(`"${code}"`), `the pre-existing code ${code} keeps its name`);
    }
  } finally {
    cleanup();
  }
});

test("CLI: verify sweeps the unit folder's sibling records, naming the corrupt ledger", () => {
  const dir = mkdtempSync(join(tmpdir(), "aw-verify-fences-"));
  try {
    const path = join(dir, "SPEC.md");
    writeFileSync(path, BASE_DOC);
    // The issue's corruption, in the ledger the field report names.
    writeFileSync(
      join(dir, "decisions.md"),
      [
        "# decisions",
        "",
        "```text",
        "residual-promise@1",
        "surface | consumer | date | owner",
        "`theThing` | unit:docs/fix/999-example | 2026-12-01 | owner",
        "",
        "### Assumptions",
        "",
        "```text",
        "`other` | row:999 | 2026-12-01 | owner",
        "```",
        "",
      ].join("\n"),
    );
    const run = spawnSync("bun", [BIN, "verify", path], { encoding: "utf8" });
    assert.equal(run.status, 2, run.stdout + run.stderr);
    assert.match(run.stderr, /nested-opener: /u);
    assert.match(run.stderr, /decisions\.md:\d+/u);
    assert.match(run.stdout + run.stderr, /residual-promise@1/u);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
