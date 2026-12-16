# Baton — 865-batch-cohesion-lanes

State: Active
Legs: 2 → 3
Phase: P3
Location: branch `feat/865-batch-cohesion-lanes` @ ac9cb7cfc
Progress: P1 landed — the red-first cohesion suite is committed alone at 4b103b539 and observed failing on the four new cases (E11/E12). P2 landed at 779af40d2 — `cohesion-split` joins `BATCH_REASON_KINDS` + the draft-07 enum (vocabulary only, version stays 4), the CANONICAL fixture carries a `cohesion-split` row naming its sub-group and the gating hub, and the planner prose (PLAN.md reason-kind row + constraint 6, SKILL.md guardrail, README/SKILLS rows, budget re-base) names the kind; unit-doc record at ac9cb7cfc (E13/E14, OB2 verified).
Evidence: `docs/features/865-batch-cohesion-lanes/SPEC.md` `## Log` E11–E14 · the suite `packages/agentic-workflow-schema/test/batch-scheduler.test.mjs` (X1–X4) · `packages/agentic-workflow-schema/test/batch-plan.test.mjs` (the #865 admission case) · path-protection record in `docs/features/865-batch-cohesion-lanes/decisions.md`
Gaps: P3–P6 unrun — the sub-grouping pass in `packages/agentic-workflow/src/batch-scheduler/index.mjs` making X1–X4 green + the #837 probe graduation `scripts/cohesion-probe.mjs` (P3), the measured TIER_COST row (P4), the #837 comment + status row (P5), the green gate (P6), then the coherence-review leg
Checks: `bun test packages/agentic-workflow-schema/test/batch-scheduler.test.mjs` → 114 pass · 4 fail (the four new cohesion cases, red by design) · schema package `bun run test` → 1227 pass · 4 fail (same 4) · `normative-drift` + `vocabulary-parity` 62 pass · `scripts/red-first.mjs` → PASS · `runner skill-context` PASS · `runner docs-generate --check` PASS · `runner unit-doc validate` → ok · `runner phase-lint` → PASS 6/6
Review: pending
Blockers: none
