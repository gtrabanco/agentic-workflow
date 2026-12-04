# 819-fold-ledger-lines-recompute — sources (plan-stage delta provenance)

The plan's delta claims — everything the design pass did not journal (the
design step is feature-only for a fix, so every claim here is a delta row —
one claim, one row). `INV-*` rows: none (no design stage wrote them, and the
acceptance criteria + non-goals cite themselves in the unit doc).

| id | claim | source | provenance | certainty |
|---|---|---|---|---|
| CLAIM-001 | The promise-coherence engine keeps a closed claim-kind set with per-kind reason codes and re-runs allowlisted reader/pipeline claims and committed report validators; fold claims enter the same engine as new kinds | `packages/agentic-workflow/src/promise-coherence/index.mjs:110-145` (CLAIM_KINDS, REASON_CODES), `:770` (`sweepFiles`), `:865` (`sweepClaims`) | repository | confirmed |
| CLAIM-002 | The engine's own header names the change class: "adding one is a SPEC change in the owning reference, never a new branch here" — so the new kinds' grammar statements land in their owning reference(s), not in a second copy | `packages/agentic-workflow/src/promise-coherence/index.mjs:44-45` | repository | confirmed |
| CLAIM-003 | The fold side already runs this pass at every fold (`runner promise-coherence` → verdict PASS is a checklist box), so the extended recompute rides the existing invocation | `skills/execute-phase/references/FOLDING.md` (fold checklist, promise-coherence box) | repository | confirmed |
| CLAIM-004 | The F-line shape ("a `## Log` `F` line naming the fold commit") and the `· fold <sha>` / `· ticked <sha>` markers are owned by the ledger layer (`ledger-ownership@1`, consumed by `ledger-provenance.mjs`) — distinct concern from diff-containment recompute, which is new | `skills/pre-execution-review/references/LEDGERS.md:184` (review-findings ownership row), `packages/agentic-workflow/src/runner/sensors/ledger-provenance.mjs` | repository | confirmed |
| CLAIM-005 | The schema package's `SWEEP_CLAIM_KINDS` pins the sweep *declaration's* claim kind (unit 84), not the engine's claim-kind catalogue — extending the engine's kinds does not extend that const nor owe a schema-package version bump | `packages/agentic-workflow-schema/src/vocabularies.ts:53-61` | repository | confirmed |
| CLAIM-006 | The execution route is relay legs, the mechanism is the promise-coherence extension | owner answers Q0 and Q1 in `decisions.md` (2026-12-04) | owner answer | confirmed |
