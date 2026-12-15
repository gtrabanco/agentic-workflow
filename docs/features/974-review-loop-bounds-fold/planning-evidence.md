# Planning evidence — 974-review-loop-bounds-fold

One row per Engineering claim the SPEC's Engineering half (the `## Impact`
section plus the requirement quotes S1–S3) makes. Shape owner:
`skills/pre-execution-review/references/LEDGERS.md`; the design stage's own
claims (the `INV-*`/`CLAIM-*` rows) live in the unit folder's `sources.md` —
this ledger journals the execution half's claims and names where each one
reproduces.

| id | claim | source | provenance | certainty |
|---|---|---|---|---|
| PE-001 | The review-attempt count is already durable in the unit doc's `## Log` `R<n>` entries, parsed by `reviewsOf` and surviving sessions and Relay legs (the count carrier D1 reads) | sources.md INV-003; decisions.md D1 | repository | confirmed |
| PE-002 | `ceremony review` is a closed op registry over the `review` object with a uniform exit contract; a new cap op is appended to that object, never a new top-level family | sources.md INV-004; `packages/agentic-workflow/src/runner/ceremony/index.mjs` | repository | confirmed |
| PE-003 | The correction budget (`correction-budget@1`, `MAX_BUDGET = 3`) is a fold-round budget over `findings-corpus`; the cap composes with it rather than duplicating it | sources.md INV-005; `src/correction-budget/index.mjs` | repository | confirmed |
| PE-004 | The two-cycle prose cap (`REVIEW_PROCESS.md` §Two-cycle cap) is prose today — no machine owns the count; the pre-execution review policy's `stop-review-loop-cap` is a separate cap | sources.md INV-006, INV-007, INV-008; `skills/review-change/references/REVIEW_PROCESS.md:177-200` | repository | confirmed |
| PE-005 | `budget_threshold` is the standard tier's boundary-accounting due ground today; its two readers are the executor's task-boundary computation and the workflow-status sensor's `detail.review_due` | sources.md INV-010, INV-011, CLAIM-002 | repository | confirmed |
| PE-006 | Retiring `budget_threshold` is a schema vocabulary edit (`REVIEW_DUE_REASONS`) + package version bump + `.changeset/` + the AGENTS.md `normative-surfaces@1` row if the export changes | sources.md CLAIM-003; AGENTS.md §Normative surfaces | repository | confirmed |
| PE-007 | `reviewTopology` maps tiers to review session topology (`standard` = fused-inline, `high` = isolated, `passive` = none); it is read only by `ceremony review topology` | sources.md INV-013; `catalog.json` `reviewTopology` | repository | confirmed |
| PE-008 | `audit-pr-gate` names a closed `GATE_NAMES` set that fails closed; a missing gate fails like a failed one; `audit-pr`'s prose checks sit in its merge-readiness table and 8-step process | sources.md INV-015, INV-016 | repository | confirmed |
| PE-009 | The audit-pr session's re-tiering (S3) leaves the machine gate's strictness untouched; the enumerated mechanical checks are mechanized into the gate, the judgement-only steps marked `prose-only` (owner D3) | sources.md INV-015, INV-016; decisions.md D3 | repository | confirmed |
| PE-010 | Closing slice 829 releases issue #891's native blocker; the forge relationship update is the owner's act | sources.md INV-017 | repository | confirmed |
| PE-011 | The superseded 753 D2 progressive-by-default cadence is retired in the same change that re-couples the cadence to high-only (IR6) | sources.md INV-012, INV-018; `docs/features/753-review-on-slices/decisions.md` D2 | repository | confirmed |
| PE-012 | The `RE-REVIEW-OPTIONAL` continuation (#698 S9 lineage, #822) is out of scope for this unit and left untouched | sources.md CLAIM-005; decisions.md D3 | repository | confirmed |
| PE-013 | The unit's recorded tier is `standard`, so the fused design+plan pass shape applies (`activity-fusion@1`); the design and plan decision points share one investigate→orient→ask→decide loop | sources.md INV-019 | repository | confirmed |
