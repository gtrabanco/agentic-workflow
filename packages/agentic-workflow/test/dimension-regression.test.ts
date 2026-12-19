#!/usr/bin/env node
// test-obligation: protects=packages/agentic-workflow/src/dimension-regression/index.ts obligations=contract,failure-path

/**
 * dimension-regression.test.ts — the evolution-regression gate's sibling suite
 * (issue #590 S4/S9).
 *
 * The rule: a unit that adds or changes a review dimension, a review skill or an
 * audit producer re-verifies that the dimensions present before it still pass.
 * Unconstrained self-evolution measurably degrades previously acquired
 * capabilities (arXiv 2605.09315), so the workflow-side analogue of the residue
 * sweeps' features-preserved-without-it check gets teeth:
 *
 *   1. a range that adds a dimension and records the re-verification run is clean
 *   2. the same range with no recorded run is refused
 *   3. a range that drops a prior dimension is refused unless a `D` line names it
 *   4. a range that touches no review surface is `not-applicable`, never a pass
 *   5. the live tree carries the frozen dimension set (adding one cannot drop one)
 *   6. the CLI reads a real push range: refused at the seeded head, clean once the
 *      evidence line is committed
 *
 * Run: `bun test tests/dimension-regression.test.mjs`
 * (fallback `node --test tests/dimension-regression.test.mjs`).
 */

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import {
  DIMENSION_SURFACES,
  EVOLUTION_GUARD,
  dimensionsOf,
  evaluateEvolution,
  isDimensionSurface,
  renderReport,
} from "../src/dimension-regression/index.ts";

/** The crate's entry and the subcommand this suite judges (issue #858): the
 *  `scripts/` forwarder the suite used to spawn is retired. */
const CRATE_CLI = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "packages", "agentic-workflow", "bin", "agentic-workflow.ts");
const CRATE_COMMAND = "dimension-regression";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const DIMENSIONS_REL = "skills/product-audit/references/AUDIT_DIMENSIONS.md";
const liveDimensions = () => fs.readFileSync(path.join(repoRoot, DIMENSIONS_REL), "utf8");
const cli = CRATE_CLI;

/** The dimension set this repository shipped before unit 590, in table order —
 *  the frozen list the gate re-verifies. Adding a dimension means extending it
 *  here in the same change; removing one needs a recorded owner decision. */
const FROZEN = [
  "Correctness & architecture",
  "Security & cybersecurity",
  "Performance",
  "Tests",
  "UX / UI",
  "Accessibility",
  "SEO",
  "Brand / voice",
  "Tech debt",
  "Residue — duplication",
  "Residue — unused code",
  "Residue — documentation",
  "Process & docs",
  "Workflow discipline",
  "Roadmap coherence",
  "Installed tooling",
  "Coverage gaps",
  "Journal signals",
  "Materialization-gap",
  "Retention debt",
  "Decision promotion",
  // issue #717: the distributable-surface sweep is the newest dimension, so it is
  // last — the order this pin asserts.
  "Distributable-surface scope",
];

const table = (ids: string[]): string => `# Dimensions\n\n| Dimension | What it sweeps |\n|---|---|\n${ids.map((id) => `| **${id}** | sweep |`).join("\n")}\n`;
const unitDoc = (...logLines: string[]): string => `# unit\n\n## Log\n\n${logLines.join("\n")}\n`;
const EVIDENCE = "- **G1** — 2026-01-01, `bun scripts/dimension-regression.mjs --base main` · exit 0 · clean";

test("the guard publishes its contract id and its closed surface set", () => {
  assert.equal(EVOLUTION_GUARD, "dimension-regression@1");
  assert.ok(DIMENSION_SURFACES.length > 0);
});

test("the closed surface set follows the producers into the crate (issue #553)", () => {
  // A producer that moved from `scripts/` into `src/<command>/` must stay a
  // surface: the gate's whole job is to refuse a review-dimension change that
  // records no run, and the code that decides a dimension now lives in the
  // package. A stale row is a surface that silently stopped gating.
  for (const dir of ["coverage-gap", "findings-corpus"]) {
    assert.ok(
      DIMENSION_SURFACES.some((entry) => entry.startsWith(`packages/agentic-workflow/src/${dir}/`)),
      `the ${dir} producer is a review surface`,
    );
  }
  assert.ok(
    DIMENSION_SURFACES.some((entry) => entry.startsWith("scripts/product-audit-")),
    "the seeded fixtures stay surfaces: they are the dimensions' evidence harness",
  );
  assert.ok(isDimensionSurface("skills/product-audit/references/AUDIT_DIMENSIONS.md"));
  assert.ok(isDimensionSurface("skills/review-code/SKILL.md"));
  // The producer moved into the crate (issue #553): the module directory is the
  // surface now, and the repository shim beside it is not one.
  assert.ok(isDimensionSurface("packages/agentic-workflow/src/findings-corpus/index.ts"));
  assert.equal(isDimensionSurface("scripts/findings-corpus.mjs"), false);
  assert.equal(isDimensionSurface("docs/LOGS.md"), false);
});

test("the reference reader keeps the dimension table's own ids", () => {
  assert.deepEqual(dimensionsOf(table(["One", "Two"])), ["One", "Two"]);
});

test("a range touching no review surface is not-applicable, never a pass", () => {
  const result = evaluateEvolution({
    baseDimensions: ["A", "B"],
    headDimensions: ["A", "B"],
    changedPaths: ["docs/LOGS.md", "README.md"],
    unitDocs: [],
  });
  assert.equal(result.verdict, "not-applicable");
  assert.deepEqual(result.findings, []);
});

test("adding a dimension with the recorded run is clean", () => {
  const result = evaluateEvolution({
    baseDimensions: ["A"],
    headDimensions: ["A", "B"],
    changedPaths: [DIMENSIONS_REL],
    unitDocs: [{ path: "docs/features/001-x/SPEC.md", text: unitDoc(EVIDENCE) }],
  });
  assert.equal(result.verdict, "clean");
  assert.deepEqual(result.findings, []);
});

test("adding a dimension without the recorded run is refused", () => {
  const result = evaluateEvolution({
    baseDimensions: ["A"],
    headDimensions: ["A", "B"],
    changedPaths: [DIMENSIONS_REL],
    unitDocs: [{ path: "docs/features/001-x/SPEC.md", text: unitDoc("- **P1** — wrote rows") }],
  });
  assert.equal(result.verdict, "refused");
  assert.deepEqual(result.findings.map((row) => row.code), ["missing-reverification-evidence"]);
  assert.match(result.findings[0].detail, /runner dimension-regression/);
});

test("dropping a prior dimension is refused unless a D line names it", () => {
  const refused = evaluateEvolution({
    baseDimensions: ["A", "B"],
    headDimensions: ["A", "C"],
    changedPaths: [DIMENSIONS_REL],
    unitDocs: [{ path: "docs/features/001-x/SPEC.md", text: unitDoc(EVIDENCE) }],
  });
  assert.equal(refused.verdict, "refused");
  assert.deepEqual(refused.findings.map((row) => row.code), ["dimension-dropped"]);
  assert.match(refused.findings[0].detail, /B/);

  const decided = evaluateEvolution({
    baseDimensions: ["A", "B"],
    headDimensions: ["A", "C"],
    changedPaths: [DIMENSIONS_REL],
    unitDocs: [
      { path: "docs/features/001-x/SPEC.md", text: unitDoc(EVIDENCE, "- **D1** — 2026-01-01, the owner retires B (merged into A)") },
    ],
  });
  assert.equal(decided.verdict, "clean");
});

test("the live tree carries the frozen set plus the coverage-gap dimension", () => {
  const live = dimensionsOf(liveDimensions());
  assert.deepEqual(live, FROZEN, "every prior dimension is present, in table order, and the new row is last");
});

// ── issue #886: the two states an operator can be in are different answers ──
//
// `text` is the working tree and `committedText` the published one; a fixture
// that passes only `text` is a doc whose two sides agree, which is what a
// committed range is. The verdict judges the published side, so an unpublished
// receipt is named as such instead of collapsing into "no receipt at all".

test("no evidence line names the commit-first requirement", () => {
  const result = evaluateEvolution({
    baseDimensions: ["A"],
    headDimensions: ["A", "B"],
    changedPaths: [DIMENSIONS_REL],
    unitDocs: [{ path: "docs/features/001-x/SPEC.md", text: unitDoc("- **P1** — wrote rows") }],
  });
  assert.equal(result.verdict, "refused");
  assert.equal(result.evidenceState, "none");
  assert.deepEqual(result.findings.map((row) => row.code), ["missing-reverification-evidence"]);
  assert.match(result.findings[0].detail, /runner dimension-regression/);
  assert.match(result.findings[0].detail, /commit/, "the refusal names the step that clears it");
  assert.match(result.findings[0].detail, /committed tree/);
});

test("uncommitted evidence is refused naming the commit step", () => {
  const result = evaluateEvolution({
    baseDimensions: ["A", "B"],
    headDimensions: ["A", "B"],
    changedPaths: [DIMENSIONS_REL],
    unitDocs: [
      { path: "docs/features/001-x/SPEC.md", text: unitDoc("- **P1** — cut", EVIDENCE), committedText: unitDoc("- **P1** — cut") },
    ],
  });
  assert.equal(result.verdict, "refused", "an unpublished receipt never earns a clean verdict");
  assert.equal(result.evidenceState, "uncommitted");
  assert.equal(result.evidence, null);
  assert.equal(result.uncommittedEvidence, "docs/features/001-x/SPEC.md");
  assert.deepEqual(result.findings.map((row) => row.code), ["missing-reverification-evidence"]);
  assert.match(result.findings[0].detail, /commit the `## Log` line, then re-run/);
});

test("the report names the evidence state", () => {
  const base = { baseDimensions: 2, headDimensions: 2, surfaces: [DIMENSIONS_REL], findings: [], carrierPresent: true };
  const doc = "docs/features/001-x/SPEC.md";
  assert.match(
    renderReport({ ...base, verdict: "clean", evidence: doc, evidenceState: "committed" }, "abcdef1"),
    /^evidence \| docs\/features\/001-x\/SPEC\.md$/m,
  );
  assert.match(
    renderReport({ ...base, verdict: "refused", evidence: null, evidenceState: "uncommitted", uncommittedEvidence: doc }, "abcdef1"),
    /^evidence \| uncommitted · docs\/features\/001-x\/SPEC\.md$/m,
  );
  assert.match(
    renderReport({ ...base, verdict: "refused", evidence: null, evidenceState: "none" }, "abcdef1"),
    /^evidence \| none$/m,
  );
});

// ── issue #892: a `## Log` entry is an entry, not a physical line ───────────
//
// The log reader joined every line that matched `- **<id>**` on its own, so an
// entry whose receipt wrapped carried the id on one line and the mention on the
// next and neither predicate could see it. The grammar already declares
// multi-line entries (the unit-doc template's own `L1` quote), and this corpus
// carries them: the fixture shapes below are the two an operator writes.

/** The issue's reproducer (S1, reproduction steps 1–2): the receipt split after
 *  its date, the command on the continuation line. */
const WRAPPED_RECEIPT = ["- **E1** — 2026-12-08,", "  `runner dimension-regression --base x` · exit 0 · clean"].join("\n");
/** The same item written as a loose list: a blank line, then the indented
 *  continuation — markdown keeps it in the item, so the reader must too. */
const LOOSE_RECEIPT = "- **E1** — 2026-12-08,\n\n  `runner dimension-regression --base x` · exit 0 · clean";
/** The shape this repository's own corpus carries
 *  (`docs/fix/596-test-relevance-sweep/SPEC.md` E16): the command itself wraps
 *  mid-token, and the `scripts/` spelling rides the second line. */
const CORPUS_RECEIPT = [
  "- **E16** — 2026-11-19, `bun scripts/prose-gate-inventory.mjs` · PASS with the",
  "  new row resolved; `bun scripts/dimension-regression.mjs --base 176ab984b` ·",
  "  `verdict | clean`; `bun scripts/test-obligation-tags.mjs` · PASS",
].join("\n");

const wrapsAs = (...entries: string[]) => evaluateEvolution({
  baseDimensions: ["A"],
  headDimensions: ["A", "B"],
  changedPaths: [DIMENSIONS_REL],
  unitDocs: [{ path: "docs/fix/z-evidence/SPEC.md", text: unitDoc(...entries) }],
});

test("a wrapped receipt is read once committed", () => {
  for (const [shape, entry] of [
    ["the reported two-line shape", WRAPPED_RECEIPT],
    ["the loose-list shape", LOOSE_RECEIPT],
  ]) {
    const result = wrapsAs(entry);
    assert.equal(result.verdict, "clean", `${shape} is a recorded run`);
    assert.equal(result.evidence, "docs/fix/z-evidence/SPEC.md", shape);
    assert.equal(result.evidenceState, "committed", shape);
    assert.deepEqual(result.findings, [], shape);
  }
});

test("a wrapped command split mid-token is read too", () => {
  const result = wrapsAs(CORPUS_RECEIPT);
  assert.equal(result.verdict, "clean");
  assert.equal(result.evidence, "docs/fix/z-evidence/SPEC.md");
});

test("a wrapped entry never borrows the next entry's mention", () => {
  // The entry boundary is the next entry, not the next line: an `E` line that
  // records nothing keeps its meaning even when the following `P` line names
  // the gate — otherwise one entry could answer for another.
  const result = wrapsAs(
    ["- **E1** — 2026-12-08, `bun scripts/run-root-suite.mjs` · exit 0", "  1300 tests, 0 failures"].join("\n"),
    "- **P1** — 2026-12-08, the gate run · `runner dimension-regression --base x`",
  );
  assert.equal(result.verdict, "refused");
  assert.equal(result.evidenceState, "none");
  assert.deepEqual(result.findings.map((row) => row.code), ["missing-reverification-evidence"]);
});

test("a receipt quoted inside a fenced block is not a receipt", () => {
  // An `L` entry quotes the request verbatim, and a request that reports this
  // very defect carries an entry-shaped sample of it. A sample is not a run: the
  // fence is where a quote lives, so nothing inside one opens an entry — the
  // rule the repository's other log reader already applies (`parseLog` skips
  // fenced content).
  const quoted = [
    "- **L1** — 2026-12-08, the issue, verbatim:",
    "  ````md",
    "  ```md",
    "  - **E1** — 2026-12-08,",
    "    `runner dimension-regression --base x` · exit 0 · clean",
    "  ```",
    "  ````",
  ].join("\n");
  const result = wrapsAs(quoted);
  assert.equal(result.verdict, "refused", "a quoted sample never earns a clean verdict");
  assert.equal(result.evidenceState, "none");
});

test("a fenced sample never opens an entry and never borrows its fence's neighbor", () => {
  // The narrow shape the corpus carries: a real receipt above, a quoted sample
  // below. The quote must neither become a second entry nor extend the first.
  const doc = [
    "- **E1** — 2026-12-08, `bun scripts/run-root-suite.mjs` · exit 0",
    "- **L2** — the operator, verbatim:",
    "  ```",
    "  runner dimension-regression --base x · exit 0",
    "  ```",
  ].join("\n");
  const result = wrapsAs(doc);
  assert.equal(result.verdict, "refused");
  assert.equal(result.evidenceState, "none");
});

test("a wrapped decision still names the retirement", () => {
  // Both predicates read the same entry, so the decision leg sees the wrapped
  // shape for free — a reader that fixed only the evidence leg would leave the
  // two legs disagreeing about what one entry says.
  const result = evaluateEvolution({
    baseDimensions: ["A", "B"],
    headDimensions: ["A"],
    changedPaths: [DIMENSIONS_REL],
    unitDocs: [
      {
        path: "docs/fix/z-evidence/SPEC.md",
        text: unitDoc(EVIDENCE, ["- **D1** — 2026-12-08, the owner retires", "  B, merged into A — see Decision D1."].join("\n")),
      },
    ],
  });
  assert.equal(result.verdict, "clean", "the published decision is read from its whole entry");
  assert.deepEqual(result.findings, []);
});

// ── the CLI on a real push range ────────────────────────────────────────────

const scratch = () => fs.mkdtempSync(path.join(os.tmpdir(), "dimension-regression-"));
const git = (dir: string, args: string[]) =>
  spawnSync("git", ["-C", dir, "-c", "user.name=fixture", "-c", "user.email=fixture@example.test", "-c", "commit.gpgsign=false", "-c", "init.defaultBranch=main", ...args], { encoding: "utf8" });

const makeRange = () => {
  const dir = scratch();
  const write = (rel: string, content: string) => {
    const absolute = path.join(dir, rel);
    fs.mkdirSync(path.dirname(absolute), { recursive: true });
    fs.writeFileSync(absolute, content);
  };
  git(dir, ["init", "-q"]);
  write(DIMENSIONS_REL, table(["A", "B"]));
  write("docs/features/001-x/SPEC.md", unitDoc("- **P1** — cut"));
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-q", "-m", "base"]);
  const base = git(dir, ["rev-parse", "HEAD"]).stdout.trim();

  write(DIMENSIONS_REL, table(["A", "B", "C"]));
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-q", "-m", "add a dimension"]);
  return { dir, base, write };
};

const runCli = (dir: string, extra: string[]) => spawnSync(process.execPath, [cli, CRATE_COMMAND, "--root", dir, ...extra], { encoding: "utf8" });

test("the CLI refuses a pushed range that adds a dimension without the run", () => {
  const { dir, base } = makeRange();
  try {
    const result = runCli(dir, ["--base", base]);
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stdout, /^verdict \| refused$/m);
    assert.match(result.stdout, /finding — missing-reverification-evidence ·/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("the CLI is clean once the unit records the re-verification run", () => {
  const { dir, base, write } = makeRange();
  try {
    write("docs/features/001-x/SPEC.md", unitDoc("- **P1** — cut", EVIDENCE));
    git(dir, ["add", "-A"]);
    git(dir, ["commit", "-q", "-m", "record the run"]);
    // the local gate passes both flags: a pushBase step that refused --remote
    // would redden every push
    const result = runCli(dir, ["--base", base, "--remote", "origin"]);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /^verdict \| clean$/m);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// Issue #892, the field reproducer end to end: steps 1–3 of the issue — commit a
// unit doc whose `## Log` carries the receipt split across two physical lines,
// then run the gate over the range. Before this unit the wrapped receipt was
// invisible and the range refused with `evidence | none`.
test("the CLI finds a committed receipt that wraps", () => {
  const { dir, base, write } = makeRange();
  try {
    write("docs/fix/z-evidence/SPEC.md", unitDoc("- **P1** — cut", WRAPPED_RECEIPT));
    git(dir, ["add", "-A"]);
    git(dir, ["commit", "-q", "-m", "record the wrapped run"]);
    const result = runCli(dir, ["--base", base]);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /^evidence \| docs\/fix\/z-evidence\/SPEC\.md$/m);
    assert.match(result.stdout, /^verdict \| clean$/m);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// Issue #886, the field reproducer. The unit doc is NOT part of the committed
// range (its last commit predates the base), so the range's path set names only
// the review surface — while the operator's fresh `## Log` line sits in the
// working tree. Before this unit the gate answered `evidence | none`; the honest
// answer is that the receipt exists and is unpublished.
test("the #874 reproducer reports uncommitted, not none", () => {
  const { dir, base, write } = makeRange();
  try {
    write("docs/features/001-x/SPEC.md", unitDoc("- **P1** — cut", EVIDENCE));
    const result = runCli(dir, ["--base", base]);
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stdout, /^evidence \| uncommitted · docs\/features\/001-x\/SPEC\.md$/m);
    assert.match(result.stdout, /^verdict \| refused$/m);
    assert.match(result.stdout, /commit the `## Log` line, then re-run/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// The same state with the unit doc INSIDE the committed range: the receipt the
// gate finds in the working tree belongs to the range's own unit doc, and it is
// still unpublished — so the verdict never counts it.
test("the CLI refuses an uncommitted evidence line", () => {
  const { dir, base, write } = makeRange();
  try {
    write("docs/features/001-x/SPEC.md", unitDoc("- **P1** — cut", "- **P2** — step"));
    git(dir, ["add", "-A"]);
    git(dir, ["commit", "-q", "-m", "unit doc step"]);
    write("docs/features/001-x/SPEC.md", unitDoc("- **P1** — cut", "- **P2** — step", EVIDENCE));
    const result = runCli(dir, ["--base", base]);
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stdout, /^evidence \| uncommitted · docs\/features\/001-x\/SPEC\.md$/m);
    assert.match(result.stdout, /^verdict \| refused$/m);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// ── the 2026-12-08 correction batch: the published side judges every decision ──
//
// The evidence leg already judges `publishedText`; the D-decision leg judged
// `doc.text`, and the enumeration widening (the unit's own fix) fed it unit
// docs outside the committed range — so an owner decision written and not
// committed could clear `dimension-dropped` and render `clean` (external-verify
// B2, PE-007). The rule S6 states for this leg is "it judges what the push
// publishes", and D1's modality (diagnosed, never counted) applies to it too.
test("an uncommitted decision line never clears a dropped dimension", () => {
  const result = evaluateEvolution({
    baseDimensions: ["A", "B"],
    headDimensions: ["A"],
    changedPaths: [DIMENSIONS_REL],
    unitDocs: [
      {
        path: "docs/features/001-x/SPEC.md",
        text: unitDoc(EVIDENCE, "- **D1** — 2026-01-01, the owner retires B"),
        committedText: unitDoc(EVIDENCE),
      },
    ],
  });
  assert.equal(result.verdict, "refused", "a decision the push does not publish never earns a clean verdict");
  assert.deepEqual(result.findings.map((row) => row.code), ["dimension-dropped"]);
});

// The same rule end to end: the range drops a dimension and records the run
// (committed) in its own unit doc; the owner's `D` line sits uncommitted in a
// unit doc the range does not name — refused, and clean only once committed.
test("the CLI refuses a decision cleared only by an uncommitted line", () => {
  const dir = scratch();
  const write = (rel: string, content: string) => {
    const absolute = path.join(dir, rel);
    fs.mkdirSync(path.dirname(absolute), { recursive: true });
    fs.writeFileSync(absolute, content);
  };
  try {
    git(dir, ["init", "-q"]);
    write(DIMENSIONS_REL, table(["A", "B"]));
    write("docs/fix/y-decision/SPEC.md", unitDoc("- **P1** — cut"));
    write("docs/fix/z-evidence/SPEC.md", unitDoc("- **P1** — cut"));
    git(dir, ["add", "-A"]);
    git(dir, ["commit", "-q", "-m", "base"]);
    const base = git(dir, ["rev-parse", "HEAD"]).stdout.trim();

    write(DIMENSIONS_REL, table(["A"]));
    write("docs/fix/z-evidence/SPEC.md", unitDoc("- **P1** — cut", EVIDENCE));
    git(dir, ["add", "-A"]);
    git(dir, ["commit", "-q", "-m", "drop B, record the run in z"]);

    write("docs/fix/y-decision/SPEC.md", unitDoc("- **P1** — cut", "- **D1** — 2026-01-01, the owner retires B"));
    const refused = runCli(dir, ["--base", base]);
    assert.equal(refused.status, 1, refused.stderr);
    assert.match(refused.stdout, /^finding — dimension-dropped ·/m);
    assert.match(refused.stdout, /^verdict \| refused$/m);

    git(dir, ["add", "-A"]);
    git(dir, ["commit", "-q", "-m", "record the decision"]);
    const clean = runCli(dir, ["--base", base]);
    assert.equal(clean.status, 0, clean.stderr);
    assert.match(clean.stdout, /^verdict \| clean$/m, "the published decision still ends the documented order clean");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// External-verify A4 (PE-008): `git status --porcelain` collapses a wholly
// untracked unit directory to `?? docs/fix/x/`, which the `UNIT_DOC` pattern
// missed — the receipt existed in the working tree and the report still said
// `none`, the exact two-states-collapsed defect this unit exists to remove.
test("an untracked unit dir receipt reports uncommitted, not none", () => {
  const { dir, base, write } = makeRange();
  try {
    write("docs/fix/777-z/SPEC.md", unitDoc("- **P1** — cut", EVIDENCE));
    const result = runCli(dir, ["--base", base]);
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stdout, /^evidence \| uncommitted · docs\/fix\/777-z\/SPEC\.md$/m);
    assert.match(result.stdout, /^verdict \| refused$/m);
    assert.match(result.stdout, /commit the `## Log` line, then re-run/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("the CLI without a base is not-applicable, never a pass", () => {
  const { dir } = makeRange();
  try {
    const result = runCli(dir, []);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /^verdict \| not-applicable$/m);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// Issue #717 (S7). The dimension vocabulary is this product's own invariant, so
// the carrier's scope restriction is legitimate — but on a tree that does not
// carry it the guard used to compare two empty dimension sets and answer as if
// it had measured something. The carrier is now named in the report, and a
// range that touches a review surface without it is refused by name.
test("S7: an absent carrier is named instead of compared", () => {
  const dir = scratch();
  const write = (rel: string, content: string) => {
    const absolute = path.join(dir, rel);
    fs.mkdirSync(path.dirname(absolute), { recursive: true });
    fs.writeFileSync(absolute, content);
  };
  try {
    git(dir, ["init", "-q"]);
    write("skills/review-x/SKILL.md", "# review-x\n");
    git(dir, ["add", "-A"]);
    git(dir, ["commit", "-q", "-m", "base"]);
    const base = git(dir, ["rev-parse", "HEAD"]).stdout.trim();
    write("skills/review-x/SKILL.md", "# review-x\n\nA changed review surface.\n");
    git(dir, ["add", "-A"]);
    git(dir, ["commit", "-q", "-m", "touch a review surface"]);

    const result = runCli(dir, ["--base", base]);
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stdout, /^carrier \| skills\/product-audit\/references\/AUDIT_DIMENSIONS\.md absent$/m);
    assert.match(result.stdout, /^finding — carrier-missing · /m);
    assert.match(result.stdout, /^verdict \| refused$/m);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

// ── issue #893: the head side is the committed head, not the working tree ────
//
// `inspectRange` read the head-side dimension table from the filesystem while
// the base side came from `git show <rev>:…`, so an uncommitted edit of the
// carrier moved the measured head set: a range whose commits publish a drop
// answered `clean` when the working tree restored the row, and a range that
// publishes no drop refused when the working tree removed one. The push range is
// the subject, in both directions — and the carrier's presence describes the
// same tree the table does, or the report contradicts itself.

const SEEDED_DOC = "docs/fix/900-x/SPEC.md";
const REVIEW_SURFACE = "skills/review-x/SKILL.md";

/** A committed fixture: carrier `A,B`, a unit doc, and a review surface. */
const seededRepo = () => {
  const dir = scratch();
  const write = (rel: string, content: string) => {
    const absolute = path.join(dir, rel);
    fs.mkdirSync(path.dirname(absolute), { recursive: true });
    fs.writeFileSync(absolute, content);
  };
  git(dir, ["init", "-q"]);
  write(DIMENSIONS_REL, table(["A", "B"]));
  write(SEEDED_DOC, unitDoc("- **P1** — cut"));
  write(REVIEW_SURFACE, "# review-x\n");
  git(dir, ["add", "-A"]);
  git(dir, ["commit", "-q", "-m", "base"]);
  const base = git(dir, ["rev-parse", "HEAD"]).stdout.trim();
  const commit = (message: string) => {
    git(dir, ["add", "-A"]);
    git(dir, ["commit", "-q", "-m", message]);
  };
  return { dir, base, write, commit };
};

test("a published drop is not hidden by an uncommitted restore (issue #893)", () => {
  const { dir, base, write, commit } = seededRepo();
  try {
    write(DIMENSIONS_REL, table(["A"]));
    write(SEEDED_DOC, unitDoc("- **P1** — cut", EVIDENCE));
    commit("drop B and record the run");
    // The operator's editor restores the row and never commits it: the push
    // still publishes the drop, so the verdict must see one dimension.
    write(DIMENSIONS_REL, table(["A", "B"]));
    const result = runCli(dir, ["--base", base]);
    assert.equal(result.status, 1, result.stderr);
    assert.match(result.stdout, /^head \| 1 dimensions/m);
    assert.match(result.stdout, /^finding — dimension-dropped · B is gone/m);
    assert.match(result.stdout, /^verdict \| refused$/m);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("an unpublished removal is no finding (issue #893, the mirror)", () => {
  const { dir, base, write, commit } = seededRepo();
  try {
    write(REVIEW_SURFACE, "# review-x\n\nA changed review surface.\n");
    write(SEEDED_DOC, unitDoc("- **P1** — cut", EVIDENCE));
    commit("touch a review surface and record the run");
    write(DIMENSIONS_REL, table(["A"]));
    const result = runCli(dir, ["--base", base]);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /^head \| 2 dimensions/m);
    assert.doesNotMatch(result.stdout, /dimension-dropped/);
    assert.match(result.stdout, /^verdict \| clean$/m);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("the carrier's presence is judged on the committed head too (issue #893)", () => {
  const { dir, base, write, commit } = seededRepo();
  try {
    write(REVIEW_SURFACE, "# review-x\n\nA changed review surface.\n");
    write(SEEDED_DOC, unitDoc("- **P1** — cut", EVIDENCE));
    commit("touch a review surface and record the run");
    // A working tree that deleted the carrier it publishes describes no tree at
    // all: the report would claim it absent while the head count came from it.
    fs.rmSync(path.join(dir, DIMENSIONS_REL));
    const result = runCli(dir, ["--base", base]);
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, new RegExp(`^carrier \\| ${DIMENSIONS_REL} present$`, "m"));
    assert.match(result.stdout, /^head \| 2 dimensions/m);
    assert.doesNotMatch(result.stdout, /carrier-missing/);
    assert.match(result.stdout, /^verdict \| clean$/m);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
