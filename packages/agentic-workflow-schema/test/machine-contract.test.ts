import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import {
  compileWorkflowSnapshot,
  ROADMAP_DOCUMENT,
  parseTurn,
  renderOutputInstruction,
  validateEnvelopeV2Strict,
  validateSkillOutcomeV1,
  validateWorkflowSnapshotV1,
  WORKFLOW_SKILL_PROFILES,
} from "../dist/index.js";

const envelope = (overrides: Record<string, any> = {}): Record<string, any> => ({
  skill: "audit-pr",
  state: "BLOCKED",
  summary: "The audit found one blocking gate.",
  unit: { type: "feature", id: "12-skill-lockfile", issue: 134, branch: "fix/134-machine-contract" },
  phase: { current: "P1", total: 2, completed: 0 },
  pr: { number: 340, url: "https://github.com/example/repo/pull/340", state: "open", head_sha: "abc123", merge_ready: null, ci: "red" },
  gates: { verification: "red", review_pending: true, audit_pending: true },
  findings: { fix_now: [], issues_filed: [], untriaged: 0, decisions_recorded: 0 },
  blockers: [{ kind: "gate", id: "review-receipt", scope: "unit", detail: "The review receipt is stale." }],
  dependencies: { unmet: [], build_order: [] },
  recommendations: { product_audit: false, reason: null },
  needs_input: null,
  next: { recommended: "/review-change", alternatives: [], tier: "strong" },
  detail: null,
  ...overrides,
});

const fenced = (value: unknown): string => `report\n\n\`\`\`json\n${JSON.stringify(value)}\n\`\`\``;
const packageFile = (name: string): string => fileURLToPath(new URL(`../${name}`, import.meta.url));

/** Discriminated result reads: the ok=true arm carries `snapshot`, the ok=false arm `errors`. */
const snapshotOf = (result: any): any => result.snapshot;
const errorsOf = (result: any): string[] => result.errors;

test("strict v2 requires detail and rejects unknown top-level keys", () => {
  const { detail: _detail, ...missingDetail } = envelope();
  const missing = validateEnvelopeV2Strict(missingDetail);
  assert.equal(missing.ok, false);
  assert.ok(missing.errors.includes("missing required key: detail"));

  const extra = validateEnvelopeV2Strict(envelope({ unexpected: true }));
  assert.equal(extra.ok, false);
  assert.ok(extra.errors.includes("unexpected top-level key: unexpected"));
});

test("strict v2 rejects unknown nested keys at the same boundary as the JSON Schema", () => {
  const result = validateEnvelopeV2Strict(
    envelope({
      blockers: [
        {
          kind: "gate",
          id: "review-receipt",
          scope: "unit",
          detail: "The review receipt is stale.",
          severity: "high",
        },
      ],
    }),
  );

  assert.equal(result.ok, false);
  assert.ok(result.errors.includes("unexpected key: blockers[0].severity"));
});

test("parseTurn normalizes the reported audit-pr native envelope without inventing facts", () => {
  const nativeEnvelope = envelope({
    unit: { type: "feature", id: 12, issue: 134, branch: "fix/134-machine-contract" },
    findings: { fix_now: [], issues_filed: 0, untriaged: 0, decisions_recorded: 0 },
    blockers: [
      {
        gate: "review-receipt",
        evidence: "The review receipt is stale.",
        route: "/review-change",
        severity: "high",
      },
    ],
  });

  const result = parseTurn({
    skill: "audit-pr",
    text: fenced(nativeEnvelope),
    context: { unitId: "12-skill-lockfile" },
  });

  assert.equal(result.ok, true);
  assert.equal(result.source, "envelope-v2-compat");
  assert.equal(result.envelope!.unit.id, "12-skill-lockfile");
  assert.deepEqual(result.envelope!.findings.issues_filed, []);
  assert.deepEqual(result.envelope!.blockers, [
    {
      kind: "gate",
      id: "review-receipt",
      scope: "unit",
      detail: "The review receipt is stale.",
    },
  ]);
  assert.equal(result.outcome.status, "blocked");
  assert.equal(result.outcome.next.intent, "review-change");
  assert.ok(result.diagnostics.some((entry) => entry.code === "unit-id-from-context"));
});

test("parseTurn refuses a non-zero issue count because issue identities are not recoverable", () => {
  const result = parseTurn({
    skill: "audit-pr",
    text: fenced(envelope({ findings: { fix_now: [], issues_filed: 2, untriaged: 0, decisions_recorded: 0 } })),
    context: { unitId: "12-skill-lockfile" },
  });

  assert.equal(result.ok, false);
  assert.ok(result.errors.some((entry) => entry.includes("issues_filed count 2 cannot be normalized")));
});

test("parseTurn moves the documented legacy design_candidates extension into detail", () => {
  const result = parseTurn({
    skill: "workflow-status",
    text: fenced(envelope({
      skill: "workflow-status",
      design_candidates: ["13-machine-contract"],
      detail: undefined,
    })),
  });

  assert.equal(result.ok, true);
  assert.equal(result.source, "envelope-v2-compat");
  assert.deepEqual(result.envelope!.detail, { design_candidates: ["13-machine-contract"] });
  assert.ok(result.diagnostics.some((entry) => entry.code === "design-candidates-moved"));
});

test("parseTurn accepts the compact model-owned SkillOutcome v1", () => {
  const outcome = {
    contract: "agentic-workflow/skill-outcome",
    version: 1,
    skill: "review-change",
    status: "continue",
    summary: "Two findings remain open on the current branch.",
    next: { intent: "review-change", targets: ["12-skill-lockfile"] },
    blockers: [],
    questions: [],
    discoveries: [],
    evidence_refs: ["docs/features/12-skill-lockfile/review-findings.md"],
  };

  const result = parseTurn({ skill: "review-change", text: fenced(outcome) });
  assert.equal(result.ok, true);
  assert.equal(result.source, "skill-outcome-v1");
  assert.deepEqual(result.outcome, outcome);
});

test("public validators reject undeclared model outcomes and malformed snapshots", () => {
  const outcome = validateSkillOutcomeV1({
    contract: "agentic-workflow/skill-outcome",
    version: 1,
    skill: "review-change",
    status: "completed",
    summary: "The change is ready.",
    next: { intent: "none", targets: [] },
    blockers: [],
    questions: [],
    discoveries: [],
    evidence_refs: [],
    invented_routing_field: true,
  });
  assert.equal(outcome.ok, false);
  assert.ok(outcome.errors.includes("unexpected top-level key: invented_routing_field"));

  const snapshot = validateWorkflowSnapshotV1({
    contract: "agentic-workflow/workflow-snapshot",
    version: 1,
    sourceRevision: "0123456789abcdef",
    repository: { branch: "main", headSha: "abcdef012345", dirty: false },
    repositoryState: "frozen",
    unit: null,
    phase: { current: null, total: null, completed: null, names: [] },
    provenance: [],
    contradictions: [],
    unknowns: [{ field: "unit", reason: 42 }],
  });
  assert.equal(snapshot.ok, false);
  assert.ok(snapshot.errors.includes("unknowns[0].reason must be a string"));
});



test("parseTurn recognizes the complete audit-pr native verdict without requiring a duplicate envelope", () => {
  const blocked = parseTurn({
    skill: "audit-pr",
    text:
      "PR #142 — Add CSV export\nURL: https://github.com/example/repo/pull/142\nBase: main ← Head: fix/142-csv-export @ abc123   CI: green\n\nVERDICT: BLOCKED (1 blocker)\n\nBlockers (ranked):\n  1. [Tests] Export handler has no test — acceptance criterion is unverified\n     → fix: add an integration test (fold into the current phase)\n\n→ Next:\n  · BLOCKED → clear the top blocker, then re-run /audit-pr",
  });

  assert.equal(blocked.ok, true);
  assert.equal(blocked.source, "native");
  assert.equal(blocked.outcome.status, "blocked");
  assert.equal(blocked.outcome.next.intent, "audit-pr");
  assert.deepEqual(blocked.outcome.blockers, [
    { kind: "gate", id: "Tests", scope: "unit", detail: "Export handler has no test — acceptance criterion is unverified" },
  ]);

  const mergeReady = parseTurn({
    skill: "audit-pr",
    text:
      "PR #142 — Add CSV export\nURL: https://github.com/example/repo/pull/142\nBase: main ← Head: fix/142-csv-export @ abc123   CI: green\n\nVERDICT: MERGE-READY\n\nNothing blocks merge.\n\n→ Next:\n  · MERGE-READY → you merge https://github.com/example/repo/pull/142, then /plan-feature --next",
  });
  assert.equal(mergeReady.ok, true);
  assert.equal(mergeReady.outcome.next.intent, "merge");

  const malformed = parseTurn({
    skill: "audit-pr",
    text: "unrelated prose\nVERDICT: MERGE-READY\n→ Next:",
  });
  assert.equal(malformed.ok, false);
});

test("machine profiles cover exactly the skills AWL can invoke", () => {
  assert.deepEqual(
    WORKFLOW_SKILL_PROFILES.map((profile) => profile.skill),
    [
      "init-workspace",
      "workflow-status",
      "discover-repository-state",
      "resolve-repository-state",
      "design-feature",
      "review-spec",
      "plan-feature",
      "review-plan",
      "plan-fix",
      "triage-issue",
      "execute-phase",
      "review-change",
      "audit-pr",
    ],
  );
  assert.equal(WORKFLOW_SKILL_PROFILES.find((profile) => profile.skill === "workflow-status")!.output, "envelope-v2");
  assert.equal(WORKFLOW_SKILL_PROFILES.find((profile) => profile.skill === "audit-pr")!.output, "skill-outcome-v1");
});

test("profiles fail closed when a sensor receives the wrong result contract or a skill is unknown", () => {
  const sensorOutcome = parseTurn({
    skill: "workflow-status",
    text: fenced({
      contract: "agentic-workflow/skill-outcome",
      version: 1,
      skill: "workflow-status",
      status: "completed",
      summary: "A compact result is not the sensor contract.",
      next: { intent: "none", targets: [] },
      blockers: [],
      questions: [],
      discoveries: [],
      evidence_refs: [],
    }),
  });
  assert.equal(sensorOutcome.ok, false);
  assert.ok(sensorOutcome.errors.includes("workflow-status requires an envelope-v2 result"));
  assert.throws(() => renderOutputInstruction("unregistered-skill"), /unknown workflow skill/i);
});

test("renderOutputInstruction keeps workflow-status on v2 and asks other skills for the compact outcome", () => {
  const statusInstruction = renderOutputInstruction("workflow-status");
  assert.match(statusInstruction, /machine envelope/i);
  assert.match(statusInstruction, /unit\.id.*string or null/i);
  assert.match(statusInstruction, /findings\.issues_filed.*array of integers/i);
  assert.match(statusInstruction, /blockers\[\].*kind.*id.*scope.*detail/i);
  const instruction = renderOutputInstruction("audit-pr");
  assert.match(instruction, /agentic-workflow\/skill-outcome/);
  assert.match(instruction, /blockers.*kind.*id.*scope.*detail/i);
  assert.match(instruction, /questions.*id.*question.*options/i);
  assert.match(instruction, /discoveries.*evidence_refs.*proposed_intent/i);
  assert.doesNotMatch(instruction, /"phase"/);
});

test("compileWorkflowSnapshot reports deterministic phase state and provenance", () => {
  const result = compileWorkflowSnapshot({
    sourceRevision: "0123456789abcdef",
    repository: { branch: "fix/134-machine-contract", headSha: "abcdef012345", dirty: false },
    documents: [
      {
        path: "docs/workflow/REPOSITORY_STATE.md",
        content: "# Repository state\n\nStatus: frozen\n",
      },
      {
        path: ROADMAP_DOCUMENT,
        content:
          "| # | Slug | Status | Depends on | Title |\n| - | - | - | - | - |\n| 12 | skill-lockfile | in-progress | — | Machine contract |\n",
      },
      {
        path: "docs/features/12-skill-lockfile/SPEC.md",
        content:
          "# 12 — skill-lockfile\n\n### P1 — Contract parser\n\n### P2 — Compatibility fixtures\n",
      },
      {
        path: "docs/features/12-skill-lockfile/progress.md",
        content: "# Progress\n\n- Done: P1 — Contract parser\n- Remains: P2 — Compatibility fixtures\n",
      },
    ],
  });

  assert.equal(result.ok, true);
  assert.deepEqual(result.snapshot.unit, {
    kind: "feature",
    id: "12-skill-lockfile",
    status: "in-progress",
  });
  assert.deepEqual(result.snapshot.phase, {
    current: "P2",
    total: 2,
    completed: 1,
    names: ["P1 — Contract parser", "P2 — Compatibility fixtures"],
  });
  assert.equal(result.snapshot.repository.headSha, "abcdef012345");
  assert.ok(result.snapshot.provenance.some((entry) => entry.field === "phase.current"));
  assert.deepEqual(result.snapshot.unknowns, []);
});

test("compileWorkflowSnapshot refuses to infer a phase from ambiguous progress", () => {
  const result = compileWorkflowSnapshot({
    sourceRevision: "0123456789abcdef",
    repository: { branch: "main", headSha: "abcdef012345", dirty: false },
    documents: [
      { path: "docs/workflow/REPOSITORY_STATE.md", content: "Status: frozen\n" },
      {
        path: ROADMAP_DOCUMENT,
        content: "| 12 | skill-lockfile | in-progress | — | Machine contract |\n",
      },
      {
        path: "docs/features/12-skill-lockfile/SPEC.md",
        content: "### P1 — Contract parser\n### P2 — Compatibility fixtures\n",
      },
      { path: "docs/features/12-skill-lockfile/progress.md", content: "No phase receipt was recorded.\n" },
    ],
  });

  assert.equal(result.ok, true);
  assert.equal(result.snapshot.phase.current, null);
  assert.ok(result.snapshot.unknowns.some((entry) => entry.field === "phase.current"));
});

test("compileWorkflowSnapshot records missing phase documents for the active unit", () => {
  const result = compileWorkflowSnapshot({
    sourceRevision: "0123456789abcdef",
    repository: { branch: "main", headSha: "abcdef012345", dirty: false },
    documents: [
      { path: "docs/workflow/REPOSITORY_STATE.md", content: "Status: frozen\n" },
      {
        path: ROADMAP_DOCUMENT,
        content: "| 22 | `machine-contract` | in-progress · [#134](https://example.test/pr/134) | — | Machine contract |\n",
      },
    ],
  });

  assert.equal(result.ok, true);
  assert.deepEqual(result.snapshot.unit, {
    kind: "feature",
    id: "22-machine-contract",
    status: "in-progress · [#134](https://example.test/pr/134)",
  });
  assert.deepEqual(result.snapshot.phase, { current: null, total: null, completed: null, names: [] });
  for (const field of ["phase.names", "phase.total", "phase.current", "phase.completed"]) {
    assert.ok(result.snapshot.unknowns.some((entry) => entry.field === field));
  }
});

test("compileWorkflowSnapshot preserves contradictory repository state as a fact", () => {
  const result = compileWorkflowSnapshot({
    sourceRevision: "0123456789abcdef",
    repository: { branch: "main", headSha: "abcdef012345", dirty: false },
    documents: [{ path: "docs/workflow/REPOSITORY_STATE.md", content: "Status: contradicted\n" }],
  });

  assert.equal(result.ok, true);
  assert.equal(result.snapshot.repositoryState, "contradicted");
  assert.deepEqual(result.snapshot.contradictions, [
    {
      field: "repositoryState",
      source: "docs/workflow/REPOSITORY_STATE.md",
      line: 1,
      detail: "REPOSITORY_STATE.md declares the repository state contradicted.",
    },
  ]);
});

test("compileWorkflowSnapshot fails closed when caller facts cannot form a v1 snapshot", () => {
  const result = compileWorkflowSnapshot({
    sourceRevision: "",
    repository: { branch: "main", headSha: "abcdef012345", dirty: false },
    documents: [],
  });

  assert.equal(result.ok, false);
  assert.ok(result.errors.includes("sourceRevision must be a non-empty string"));
});

test("#319: the migration window is closed — a pre-move document path is not the index", () => {
  // The pre-319 path is assembled rather than spelled: the single-occurrence
  // rule covers this tree, so no test restates it.
  const preMovePath = ["docs", "features", "ROADMAP.md"].join("/");
  const compile = (path: string, content: string) => compileWorkflowSnapshot({
    sourceRevision: "0123456789abcdef",
    repository: { branch: "fix/134-machine-contract", headSha: "abcdef012345", dirty: false },
    documents: [{ path, content }],
  });

  const preMove = compile(preMovePath, "| NN | Slug | Status | Depends on | Summary |\n|---|---|---|---|---|\n| 12 | `skill-lockfile` | in-progress | — | Machine contract |\n");
  assert.equal(preMove.ok, true);
  assert.equal(snapshotOf(preMove).unit, null, "a document at the pre-move path yields no unit");
  assert.ok(
    snapshotOf(preMove).unknowns.some((entry: any) => entry.field === "unit"),
    "the absence is reported as an unknown, never as an empty unit",
  );

  const canonical = compile(ROADMAP_DOCUMENT, "| NN | Slug | Status | Depends on | Summary |\n|---|---|---|---|---|\n| 12 | `skill-lockfile` | in-progress | — | Machine contract |\n");
  assert.equal(snapshotOf(canonical).unit?.id, "12-skill-lockfile", "the published path is still read");
});

test("#319 F3: an escaped pipe stays one cell, as it does in the crate", () => {
  // The crate splits table rows only on unescaped pipes (`tableCells`); this
  // package parsed the same rows with `split("|")`, so an escaped `\\|` in the
  // topic cell shifted every later column: the status read as the escaped
  // fragment's successor, and the row resolved to the wrong lifecycle state.
  const content = [
    "## Features",
    "",
    "| NN | Slug | Status | Depends on | Summary |",
    "|---|---|---|---|---|",
    "| 12 | `skill-lockfile` | done | — | a finished feature |",
    "",
    "## Fixes",
    "",
    "| Issue | Topic | Status | Notes |",
    "|---|---|---|---|",
    "| `12-skill-lockfile` | topic \\| subtopic | in-progress | x |",
    "",
  ].join("\n");
  const result = compileWorkflowSnapshot({
    sourceRevision: "0123456789abcdef",
    repository: { branch: "main", headSha: "abcdef012345", dirty: false },
    documents: [{ path: ROADMAP_DOCUMENT, content }],
  });
  assert.equal(result.ok, true);
  assert.equal(result.snapshot.unit?.id, "12-skill-lockfile", "the fix row is the in-progress one");
  assert.equal(result.snapshot.unit?.status, "in-progress", "the status cell is not the escaped fragment's successor");
});

test("compileWorkflowSnapshot falls back to the active fix index when no feature is in progress", () => {
  const result = compileWorkflowSnapshot({
    sourceRevision: "0123456789abcdef",
    repository: { branch: "fix/134-machine-contract", headSha: "abcdef012345", dirty: false },
    documents: [
      { path: "docs/workflow/REPOSITORY_STATE.md", content: "Status: frozen\n" },
      { path: ROADMAP_DOCUMENT, content: "| 12 | skill-lockfile | done | — | Machine contract |\n" },
      {
        path: "docs/fix/README.md",
        content:
          "| Folder | Topic | Status | Depends on | Issue |\n| `134-machine-contract` | Deterministic machine contract | in-progress | — | #134 |\n",
      },
      {
        path: "docs/fix/134-machine-contract/SPEC.md",
        content: "### P1 — Strict parser\n\n### P2 — Contract fixtures\n",
      },
      {
        path: "docs/fix/134-machine-contract/progress.md",
        content: "- Done: P1 — Strict parser\n- Remains: P2 — Contract fixtures\n",
      },
    ],
  });

  assert.equal(result.ok, true);
  assert.deepEqual(result.snapshot.unit, {
    kind: "fix",
    id: "134-machine-contract",
    status: "in-progress",
  });
  assert.equal(result.snapshot.phase.current, "P2");
});

// Issue #753 task P4 (Q6/D2): the review-due projection joins the envelope's
// declared detail keys, and its `{kind, reasons}` shape validates as typed
// members of the same sets it publishes — the strict detail boundary refuses
// a phantom kind/reason, an extra key, and a second spelling of the field.
test("strict v2 declares detail.review_due and refuses a verdict outside its closed sets", () => {
  const { detail: _detail, ...base } = envelope();
  const withField = (reviewDue: unknown) => validateEnvelopeV2Strict({ ...base, detail: { review_due: reviewDue } });

  const ok = withField({ kind: "due", reasons: ["escalation_line"] });
  assert.equal(ok.ok, true, `a published verdict passes: ${JSON.stringify(errorsOf(ok))}`);

  const phantomKind = withField({ kind: "ghost", reasons: [] });
  assert.equal(phantomKind.ok, false);
  assert.ok(errorsOf(phantomKind).some((line: string) => line.includes("detail.review_due.kind")), JSON.stringify(errorsOf(phantomKind)));

  const phantomReason = withField({ kind: "not_due", reasons: ["ghost_reason"] });
  assert.equal(phantomReason.ok, false);
  assert.ok(errorsOf(phantomReason).some((line: string) => line.includes("detail.review_due.reasons")), JSON.stringify(errorsOf(phantomReason)));

  const extraKey = withField({ kind: "not_due", reasons: ["assessment_missing"], extra: 1 });
  assert.equal(extraKey.ok, false);
  assert.ok(errorsOf(extraKey).some((line: string) => line.includes("detail.review_due.extra")), JSON.stringify(errorsOf(extraKey)));

  const absent = validateEnvelopeV2Strict({ ...base, detail: {} });
  assert.equal(absent.ok, true, JSON.stringify(errorsOf(absent)));
});

test("published JSON Schemas match the strict v2, outcome, and snapshot contracts", async () => {
  const [envelopeSchema, outcomeSchema, snapshotSchema] = await Promise.all(
    ["envelope.schema.json", "skill-outcome.schema.json", "workflow-snapshot.schema.json"].map(async (file) =>
      JSON.parse(await readFile(packageFile(file), "utf8")),
    ),
  );

  assert.equal(envelopeSchema.additionalProperties, false);
  assert.ok(envelopeSchema.required.includes("detail"));
  assert.equal(envelopeSchema.properties.unit.additionalProperties, false);

  assert.equal(outcomeSchema.properties.contract.const, "agentic-workflow/skill-outcome");
  assert.deepEqual(outcomeSchema.required, [
    "contract",
    "version",
    "skill",
    "status",
    "summary",
    "next",
    "blockers",
    "questions",
    "discoveries",
    "evidence_refs",
  ]);
  assert.equal(outcomeSchema.additionalProperties, false);

  assert.equal(snapshotSchema.properties.contract.const, "agentic-workflow/workflow-snapshot");
  assert.ok(snapshotSchema.required.includes("provenance"));
  assert.ok(snapshotSchema.required.includes("contradictions"));
  assert.ok(snapshotSchema.required.includes("unknowns"));
});

test("#319 F7: the consolidated ## Fixes table wins over a stale standalone fix index", () => {
  // Issue #319 F7: every other consumer pins the consolidated table first
  // (`packages/agentic-workflow/test/roadmap-check.test.mjs` — "keeps preferring
  // the consolidated ## Fixes table once the tree is migrated"). The snapshot
  // read the standalone document first and could never see the consolidated
  // table on a migrated tree, where `docs/fix/README.md` always exists as a stub.
  const separator = "|---|---|---|---|";
  const consolidated = [
    "# Roadmap",
    "",
    "## Features",
    "",
    "| Issue | Topic | Status | Notes |",
    separator,
    "",
    "## Fixes",
    "",
    "| Issue | Topic | Status | Notes |",
    separator,
    "| `42-slug` | consolidated-topic | in-progress | x |",
    "",
  ].join("\n");
  const standalone = ["# Fixes", "", "| Issue | Topic | Status | Notes |", separator, "| `42-slug` | standalone-topic | in-progress | y |", ""].join("\n");
  const base = { sourceRevision: "0123456789abcdef", repository: { branch: "main", headSha: "abcdef012345", dirty: false } };

  const both = compileWorkflowSnapshot({
    ...base,
    documents: [
      { path: ROADMAP_DOCUMENT, content: consolidated },
      { path: "docs/fix/README.md", content: standalone },
    ],
  });
  assert.equal(both.ok, true);
  assert.deepEqual(both.snapshot.unit, { kind: "fix", id: "42-slug", status: "in-progress" });
  assert.deepEqual(
    both.snapshot.provenance.filter((entry) => entry.field === "unit").map((entry) => entry.source),
    [ROADMAP_DOCUMENT],
  );

  const onlyConsolidated = compileWorkflowSnapshot({ ...base, documents: [{ path: ROADMAP_DOCUMENT, content: consolidated }] });
  assert.equal(onlyConsolidated.ok, true);
  assert.deepEqual(onlyConsolidated.snapshot.unit, { kind: "fix", id: "42-slug", status: "in-progress" });

  const onlyStandalone = compileWorkflowSnapshot({
    ...base,
    documents: [{ path: "docs/fix/README.md", content: standalone }],
  });
  assert.equal(onlyStandalone.ok, true);
  assert.deepEqual(onlyStandalone.snapshot.unit, { kind: "fix", id: "42-slug", status: "in-progress" });
  assert.deepEqual(
    onlyStandalone.snapshot.provenance.filter((entry) => entry.field === "unit").map((entry) => entry.source),
    ["docs/fix/README.md"],
  );
});

test("#319 F9: a consolidated ## Fixes table owns the fix rows even when the row is absent", () => {
  // Issue #319 F9: F7 fixed the document *order* but kept conflating "the
  // consolidated index has no `## Fixes` table" (a half-migrated tree — the
  // fallback is promised) with "the table exists and has no row for this unit"
  // (a migrated tree — the stale standalone index must be ignored, exactly as
  // the crate pins at `packages/agentic-workflow/test/roadmap-check.test.mjs`,
  // "A stale standalone index that would disagree: it must be ignored").
  // Reading the stale row here resolves a unit the consolidated index does not
  // declare, so the two published sides disagree on the same tree.
  const separator = "|---|---|---|---|";
  const migratedWithoutTheRow = [
    "# Roadmap",
    "",
    "## Features",
    "",
    "| NN | Slug | Status | Depends on | Summary |",
    separator,
    "",
    "## Fixes",
    "",
    "| Issue | Topic | Status | Notes |",
    separator,
    "| [#77](https://example.invalid/issues/77) | `other-fix` | in-progress | x |",
    "",
  ].join("\n");
  const staleStandalone = ["# Active fixes", "", "| Issue | Topic | Status | Notes |", separator, "| `42-slug` | stale-topic | in-progress | y |", ""].join("\n");
  const base = { sourceRevision: "0123456789abcdef", repository: { branch: "main", headSha: "abcdef012345", dirty: false } };

  const migrated = compileWorkflowSnapshot({
    ...base,
    documents: [
      { path: ROADMAP_DOCUMENT, content: migratedWithoutTheRow },
      { path: "docs/fix/README.md", content: staleStandalone },
    ],
  });
  assert.equal(migrated.ok, true);
  assert.equal(migrated.snapshot.unit, null, "a migrated tree never resolves a fix row its own ## Fixes table does not declare");

  // The half-migrated tree keeps the promised fallback: no `## Fixes` heading at
  // all, which is the state `MIGRATION.md` and `init-workspace`'s upgrade step
  // document as still readable.
  const halfMigrated = ["# Roadmap", "", "## Features", "", "| NN | Slug | Status | Depends on | Summary |", separator, "", ""].join("\n");
  const half = compileWorkflowSnapshot({
    ...base,
    documents: [
      { path: ROADMAP_DOCUMENT, content: halfMigrated },
      { path: "docs/fix/README.md", content: staleStandalone },
    ],
  });
  assert.equal(half.ok, true);
  assert.deepEqual(half.snapshot.unit, { kind: "fix", id: "42-slug", status: "in-progress" });
  assert.deepEqual(
    half.snapshot.provenance.filter((entry) => entry.field === "unit").map((entry) => entry.source),
    ["docs/fix/README.md"],
  );
});

test("#319 F16: an escaped pipe never collapses the unit's provenance line", () => {
  // Issue #319 F16: the fold that unified the mirror passed a re-joined row
  // (`cells.join(" | ")`) into the provenance lookup. An escaped `\|` renders
  // differently from its source, so the lookup missed and the provenance line
  // fell back to the sentinel 1 — the unit cited the wrong line silently.
  const row = "| 12 | topic \\| subtopic | in-progress | — | x |";
  const content = ["# Roadmap", "", "## Features", "", "| NN | Slug | Status | Depends on | Summary |", "|---|---|---|---|---|", "| 13 | other | done | — | y |", row, ""].join("\n");
  const result = compileWorkflowSnapshot({
    sourceRevision: "0123456789abcdef",
    repository: { branch: "main", headSha: "abcdef012345", dirty: false },
    documents: [{ path: ROADMAP_DOCUMENT, content }],
  });
  assert.equal(result.ok, true);
  const unitLine = result.snapshot.provenance.find((entry) => entry.field === "unit")?.line;
  assert.equal(unitLine, 8, "the provenance line is the row's own line, not the 1 sentinel");
});

test("#319 F14: a fenced example row is never a unit, on either published side", () => {
  // Issue #319 F14: the index teaches its own row format, so a writer copying a
  // row into a fence is normal authoring. That example is content, not data.
  // The crate's `roadmapTableRows` and this mirror's `tableRowCells` share one
  // fence grammar; before the fix the schema resolved a unit out of the fence.
  const separator = "|---|---|---|---|";
  const withFencedExamples = [
    "# Roadmap",
    "",
    "## Features",
    "",
    "| NN | Slug | Status | Depends on | Summary |",
    "|---|---|---|---|---|",
    "| 01 | `real` | in-progress | — | a live feature row |",
    "",
    "```markdown",
    "| 02 | `fenced` | in-progress | — | an example, not a unit |",
    "```",
    "",
    "## Fixes",
    "",
    "| Unit | Topic | Status |",
    "|---|---|---|",
    "~~~",
    "| 99-fenced-fix | fenced-topic | in-progress |",
    "~~~",
    "| 77-real-fix | real-topic | in-progress |",
    "",
  ].join("\n");

  const snapshot = compileWorkflowSnapshot({
    sourceRevision: "0123456789abcdef",
    repository: { branch: "main", headSha: "abcdef012345", dirty: false },
    documents: [{ path: ROADMAP_DOCUMENT, content: withFencedExamples }],
  });
  assert.equal(snapshot.ok, true);
  assert.deepEqual(
    snapshot.snapshot.unit,
    { kind: "feature", id: "01-real", status: "in-progress" },
    "the fenced feature example never competes with the live row",
  );

  // Fix-only tree: the fenced fix example must not become the unit either.
  const fixesOnly = [
    "# Roadmap",
    "",
    "## Fixes",
    "",
    "| Unit | Topic | Status |",
    "|---|---|---|",
    "```",
    "| 99-fenced-fix | fenced-topic | in-progress |",
    "```",
    "| 77-real-fix | real-topic | in-progress |",
    "",
  ].join("\n");
  const fixSnapshot = compileWorkflowSnapshot({
    sourceRevision: "0123456789abcdef",
    repository: { branch: "main", headSha: "abcdef012345", dirty: false },
    documents: [{ path: ROADMAP_DOCUMENT, content: fixesOnly }],
  });
  assert.equal(fixSnapshot.ok, true);
  assert.deepEqual(fixSnapshot.snapshot.unit, { kind: "fix", id: "77-real-fix", status: "in-progress" });
});
