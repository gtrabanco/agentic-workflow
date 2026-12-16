# Baton — 865-batch-cohesion-lanes

State: Active
Legs: 1 → 2
Phase: P2
Location: branch `feat/865-batch-cohesion-lanes` @ a386d8934
Progress: P1 landed — the red-first cohesion suite is committed alone at 4b103b539 and observed failing on the four new cases; E11/E12 recorded in the unit doc's `## Log` (bb6b25b76)
Evidence: `docs/features/865-batch-cohesion-lanes/SPEC.md` `## Log` E11/E12 · the suite `packages/agentic-workflow-schema/test/batch-scheduler.test.mjs` (X1–X4) · path-protection record in `docs/features/865-batch-cohesion-lanes/decisions.md`
Gaps: P2–P6 unrun — the `cohesion-split` vocabulary entry + CANONICAL fixture file-token surface (P2), the planner pass that makes X1–X4 green + probe graduation (P3), the measured TIER_COST row (P4), the #837 comment + status row (P5), the green gate (P6), then the coherence-review leg
Checks: `bun test packages/agentic-workflow-schema/test/batch-scheduler.test.mjs` → 114 pass · 4 fail (the four new cohesion cases, red by design) · `bun run test` in the schema package → 1226 pass · 4 fail (same 4) · `scripts/red-first.mjs` → PASS · `runner unit-doc validate` → ok · `runner phase-lint` → PASS 6/6
Review: pending
Blockers: none
