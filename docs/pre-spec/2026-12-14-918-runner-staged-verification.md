# Pre-spec 2026-12-14-918-runner-staged-verification

```text
pre-spec@1
id: 2026-12-14-918-runner-staged-verification
request: "NEW FEATURE: runner consumes staged VerificationPlan/Receipt v1 — fast stage per phase, full stage at merge, and a project-declared intent-stage slot (issue #918, body read verbatim from the forge)"
shape: feature
elicitor: glm
implementer: glm
same-family: solo authoring session — one family ran the whole lane, no second family available (recorded degradation, per the cross-family rule)
questions: none — every checklist row below is answered by the request, the tree or the docs; the remaining shape decisions (plan source-of-truth, receipt location, candidate-snapshot derivation, intent-field spelling, consumer wiring) are design-tier and belong to DESIGN.md's batched ask, not here
```

| field | value | provenance | receipt |
|---|---|---|---|
| user-scenario | The executing agent (per-phase fast evidence, recorded in the unit doc's Evidence rows), the reviewer (`review-verify` consuming a current full receipt instead of re-deriving commands from prose), and the merge gate (`audit-pr` accepting the same receipt as evidence); observed by the owner through the receipts the runner prints and stores | request | issue #918 §What items 1–3 |
| non-goals | bounded: no LLM verification inside the runner; no change to the frozen `VerificationPlan/Receipt v1` schemas (a found gap files a schema delta, never a fork); not a second gate inventory — the full stage cites the same `local-gate` steps and wraps them in a receipt | request | issue #918 §Non-goals |
| observation | the runner prints a SHA-bound receipt (the `VerificationReceipt v1` envelope) and stores it under the unit folder; consumers accept it by freshness, per the schema's `compareVerificationReceiptToCurrent` | request | issue #918 §What item 2 + §Interfaces |
| lane-collision | one surface conflict, declared: this unit shares the `packages/agentic-workflow-schema` lane with the open PR #962 (branch `feat/937-secret-scan-basic-level`, worktree active); the batch scheduler serializes after #866/#962 — the schema surface stays untouched until the collision clears, or lands in the same later window | repository | `runner batch-scheduler --json-only` → batch 1, lane `packages/agentic-workflow-schema`, reason `surface-conflict … serializes after #866` (2026-12-14) |
| reversibility | yes — the unit lands on its own branch; reverting its own diff removes the new runner subcommand family and its consumers' acceptance branch without touching the frozen schema contracts (the schema is a read-only dependency of this unit) | repository | this unit's planned touch set (SPEC §Tasks) + the issue's non-goal on schema changes |

## Verify-before-designing receipts (the issue's IR10 items)

- Schema surface confirmed live: `packages/agentic-workflow-schema/src/index.ts`
  exports `validateVerificationPlanV1` (:3435), `validateVerificationReceiptAgainstPlan`
  (:3586), `deriveVerificationVerdict` (:3774), `canonicalizeVerificationPlan/Receipt`
  (:3827/:3843), `digestVerificationPlan/Receipt` (:3855/:3860),
  `compareVerificationReceiptToCurrent` (freshness D1), plus
  `digestCandidateSnapshot` (:3141) and `computeAcceptanceFingerprint` (:3159)
  from feature 25 (#138) — every primitive the issue names exists; the runner
  adds no schema code.
- The intent-stage slot's owner exists: the charter's `Evidence driver` slot
  (this repo's `AGENTS.md` § Project charter — "The one command a capture
  criterion invokes"); the issue extends it with the intent command beside it,
  project-declared, never inferred (IR10).
- Blocked-by graph confirmed by forge read + memory: #918 blocks #825 (gate
  citation), #828, #829 (tier reductions whose safety substrate is the full
  stage) — this unit lands first; their bodies cite it.
- Naming is a triage-owned decision: the roadmap row 918 records
  `runner-staged-verification`; the issue proposes `runner verify` as the
  family name ("naming at triage").
- The zero-intent-command case is explicit in the request: product-free repos
  keep the intent criterion `manual:` and fail closed at review, exactly like
  today's `artifact: screenshot` without a driver; the slot can grow later as a
  normal unit, never a config migration.
