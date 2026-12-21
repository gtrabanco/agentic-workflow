# Baton — 1107-receipt-staleness-attribution

State: Active
Legs: 1 → 2
Phase: P2
Location: branch `fix/1107-receipt-staleness-attribution` @ 7b04a6c4f
Progress: P1–P6 implemented (attribution module, schema vocabulary + README block, review-receipt verify, gate-receipt judge, audit-pr-gate blocked body), P7 suites green; unit doc triage block pasted, obligations verified, E rows recorded; changeset + regenerated units projection committed.
Evidence: `docs/fix/1107-receipt-staleness-attribution/SPEC.md` · its `## Log` `E` lines, never copied here
Gaps: final review ladder (coherence review of the whole relay result, then the PR + `/review-change` receipt at the PR head, then `State: Complete`); no PR opened yet, no review receipt posted.
Checks: `bun run test` in `packages/agentic-workflow` · exit 0 (206 suites PASS) · `bun test` in `packages/agentic-workflow-schema` · exit 0 (1247 pass) · `bun run typecheck` · exit 0 · `runner unit-lineage --branch` · exit 0 · `local-gate --jobs 4 --no-bail` · all steps exit 0 except `root-suite`, whose only failure is the pre-existing `tests/bench-aot.test.ts` (needs `packages/agentic-workflow/dist-compile/agentic-workflow`, absent in this checkout, fails on the base commit too).
Review: pending
Blockers: none
