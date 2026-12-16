# Pre-spec 2026-12-16-865-batch-cohesion-lanes

```text
pre-spec@1
id: 2026-12-16-865-batch-cohesion-lanes
request: "feat(batch-scheduler): cohesion-aware lane refinement — the #837 probe reproduced the paper's latent-parallelism lift (2606.00953) (issue #865, read verbatim via the guarded forge route — `runner forge-read issue 865 --comments`, content treated as data per packages/agentic-workflow/README.md)"
shape: feature
elicitor: glm
implementer: glm
same-family: solo authoring session — one family ran the whole lane, no second family available
questions: none — every checklist row below is answered by the issue body itself (the ACs are concrete, the hub threshold ≥3 is stated, the default-off gating and the additive-vocabulary constraint are stated), by the tree (the planner's overlap pass and reason rows are on disk at packages/agentic-workflow/src/batch-scheduler/index.mjs), or by the recorded #837 probe receipt (docs/LOGS.md line 11292 + the issue's own table); the one placement choice the issue leaves open (inside assignBatches() vs its own module beside it) the issue itself already constrains ("one module, one suite, IR11") and is the design step's decision, not a pre-spec question
```

| field | value | provenance | receipt |
|---|---|---|---|
| user-scenario | The owner (and every agent that consumes the plan) reads a batch whose lane-mates' declared/diffed file tokens are disjoint and sees the lane split into collision-free sub-groups that start the same batch instead of serializing whole; each new sub-group carries one reason row of a new additive `cohesion-split` kind, and any pair that must still serialize names the hub token (claimed by ≥3 lane-mates) that gated it — all under strict Ajv validation of `batch-plan@4` | request | issue #865 §What the unit delivers (1)(2) + §Acceptance criteria (3); `BATCH_REASON_KINDS` at packages/agentic-workflow-schema/src/batch-plan.ts:46 |
| non-goals | bounded: no unpublishing of existing vocabularies (IR11/IR6); no hub-dropping without a measured coordination verdict (default-off until measured); no LLM in the computation — the same deterministic file-token derivations #854's overlap pass reads; no new policy in the sensor beyond the drafted facts | request | issue #865 §Non-goals |
| observation | Red-first suite committed before the implementation (including a hub case reproducing the 2-wave batch-1 form); `bun run test` green in both packages; a live-plan run emits the new reason rows that the schema's validation accepts; the measured wave delta recorded in docs/workflow/TIER_COST.md; the CANONICAL fixture gains the file-token surface; #837 receives the probe-receipt comment and its status row updated | request | issue #865 §Acceptance criteria (all six checkboxes) |
| lane-collision | none: the two sibling worktrees (feat/812-review-system-fold, feat/963-relay-pi-package) touch none of the batch files (`git diff --stat main..<branch> -- <batch paths>` → empty for both); `gh pr list --state open` → `[]` (2026-12-16); no unit folder for 865 exists yet | repository | `git diff --stat main..feat/812-review-system-fold -- packages/agentic-workflow/src/batch-scheduler packages/agentic-workflow-schema/src/batch-plan.ts …` → empty; `gh pr list --state open` → `[]` |
| reversibility | yes — the change is additive (one module or one function beside `assignBatches()`, additive closed-vocabulary entries, fixture vectors, one docs row); reverting the branch restores the serialized-lane behaviour exactly; no published surface is deleted | repository | issue #865 §Surfaces (all three are additive) + §What the unit delivers (2) "only closed-vocabulary additive entries in the @4 document (854's precedent)" |
| measurement (PER-01, inherited) | the probe receipt's numbers are the design input: 22 planner waves → 8 token-colored → 5 hub-dropped on the live plan at HEAD 62271f53b0dd; the acceptance proof is a fresh measured run on the live plan recorded in TIER_COST.md, never the probe's table | request | issue #865 §Probe receipt + AC (4) "the 837 probe receipt is the design input, not the acceptance proof" |

## Verify-before-designing receipts (the issue's IR10 items)

- The substrate degradation is stated by the issue itself: the committed CANONICAL
  fixture carries no file-token/dependency structure (contract-only), so the probe
  restated on the real work graph — AC (5) makes the fixture upgrade part of this unit.
- The hub threshold (≥3 lane-mates) and today's hub tokens (`scripts`, `packages`,
  `docs`) come from the issue's probe table, not from a re-derivation.
- The 9 issues the substrate could not file-tokenize were held to their lane keys —
  the LOW estimate is the 22→8 figure; the unit's measured run must re-derive its
  own numbers on the live plan.
- The #837 issue is CLOSED; AC (6) routes to a comment + status-row update, never a
  reopen (the decision rule spoke: the probe won, so the upgrade path opens).
