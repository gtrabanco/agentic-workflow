# Baton — 865-batch-cohesion-lanes

State: Complete
Legs: 6 → done (relay closed; no leg 7)
Phase: complete — review attempt 2 of at most 3 approved
Location: branch `feat/865-batch-cohesion-lanes` @ HEAD `0c184a4b6` (+ this leg's record commit)
Progress: **P1–P6 landed, B1 corrected, review attempt 2 APPROVED — the finish line is met.**
- **Leg 6 — post-correction coherence review (attempt 2 of at most 3) at `0c184a4b6`: APPROVED.**
  - B1 re-checked independently: `bun test packages/agentic-workflow-schema/test/batch-scheduler.test.mjs` **120 pass · 0 fail** (X5 hub-less disjoint split, X6 colliding pair serializes in one sub-group lane + disjoint member alone — both green). Direct module repros: four hub-less disjoint `docs` → `docs#1`…`docs#4` (no finding); hub-less 3-member (colliding pair + disjoint) → `docs#1[50,51] docs#2[52]`; hub-less 2-member disjoint stays whole (`surface-conflict`, #449/S5 intact); a member colliding mid-bucket lands in the bucket it collides with; hub + free colliding with a claimant stays whole; reversed input order → identical lanes.
  - Live plan at the tip via the repo CLI: `validateBatchPlan` `{ok:true,errors:[]}`, two runs byte-identical, 4 batches / 22 batched, batch-1 widest lane 5 vs pre-pass `51e77ff53` 14 (re-measured with the pre-pass module), **0 `file-overlap` findings**, the only finding `prose-native-mismatch` #613 (pre-existing). 74 `cohesion-split` rows; sub-group keys contiguous; every `#` lane row `cohesion-split` with `lane === row.lane`; hub sub-group names `docs/workflow/GATE_INVENTORY.md` (3 body claimants #972/#1012/#1013 gate it; untokenizable #838/#891 join it by design).
  - Checks at the tip: batch-scheduler suite 120 pass · 0 fail · schema package 1233 pass · 0 fail · `agentic-workflow` package 192 suites pass (exit 0) · `bun scripts/red-first.mjs` PASS (0 findings) · `bun scripts/local-gate.mjs --jobs 2` **PASS 23 steps in 346s** · `unit-doc validate` `ok:true` · `phase-lint` PASS 6/6 (fingerprint 46fe51d5…) · `tests/tier-cost.test.mjs` 22 pass.
  - Test immutability checked: no test line removed across the unit diff; the one modified assertion is the `BATCH_REASON_KINDS` deep-equal gaining the additive `cohesion-split`. AC1–AC6 checked against the tree (`scripts/cohesion-probe.mjs` absent — the probe stayed ungraduated; #837 comment present; CANONICAL fixture carries the `cohesion-split` lane).
Evidence: `docs/features/865-batch-cohesion-lanes/SPEC.md` `## Log` E11–E23 · `decisions.md` § Review coercion (attempts 1–2) · `docs/workflow/TIER_COST.md` § Measured evidence · the suites `packages/agentic-workflow-schema/test/batch-scheduler.test.mjs` (X1–X6) and `batch-plan.test.mjs` (#865 admission case)
Checks: gate PASS at `0c184a4b6` (346s, 23 steps) · batch-scheduler suite 120 pass · schema package 1233 pass · agentic-workflow package 192 suites pass · red-first PASS · tier-cost 22 pass
Known pre-existing (not this unit): `prose-native-mismatch` #613 on the live plan · `runner memory probe` session-ambiguity degraded (E2) · `runner setup-env --check` bun 1.5.0/serena-local drift (E3).
Gaps: none — no required work remains.
Review: attempt 2 of at most 3 — **APPROVED** at `0c184a4b6`. Attempt 1 blocked on B1 at `ff1e97129`; correction landed `2ea1cb460`/`196445e03`; budget 2 of 3 used.
Blockers: none.
