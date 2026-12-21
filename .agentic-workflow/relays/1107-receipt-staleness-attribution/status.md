# Baton — 1107-receipt-staleness-attribution

State: Active
Legs: 2 → 3
Phase: P7 (review ladder)
Location: branch `fix/1107-receipt-staleness-attribution` @ d44525f18
Progress: P1–P6 implemented (attribution module, schema vocabulary + README block, review-receipt verify, gate-receipt judge, audit-pr-gate blocked body), P7 suites green; unit doc triage block pasted, obligations verified, E rows recorded; changeset + regenerated units projection committed. Leg 2 recorded the coherence review of the whole relay result as `R1` in the unit doc's `## Log` — clean, no finding; S1/S2 and O1–O6 all verified.
Evidence: `docs/fix/1107-receipt-staleness-attribution/SPEC.md` · its `## Log` `E` lines and `R1`, never copied here
Gaps: the PR is not opened yet (branch is 14 commits ahead of `origin/main`, unpushed, no PR); the `/review-change` receipt at the PR head is not posted. Both are what remains before `State: Complete`.
Checks: `bun run test` in `packages/agentic-workflow` · exit 0 · `bun test` in `packages/agentic-workflow-schema` · exit 0 · `bun run typecheck` · exit 0 · `unit-lineage --branch --stage plan` · LINEAGE OK · `local-gate --only root-suite` · exit 0 after `bun run --cwd packages/agentic-workflow build:compile` rebuilt the gitignored AOT binary (`tests/bench-aot.test.ts` passes; the earlier failure was the absent binary, not a branch defect) · `local-gate` over the offline steps · PASS.
Review: coherence review done (R1, leg 2, clean). The PR-head `/review-change` receipt is still owed.
Blockers: none
Notes: the compiled binary lives gitignored at `packages/agentic-workflow/dist-compile/`; the schema `dist/` is also gitignored build output. Neither enters the delivery.
