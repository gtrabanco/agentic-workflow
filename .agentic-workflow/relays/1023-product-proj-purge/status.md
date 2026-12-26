# Baton — 1023-product-proj-purge

State: Active
Legs: 8 → 9
Phase: done
Location: branch `fix/1023-product-proj-purge` at 0335e64d3, pushed and level with origin; PR #1128 open — https://github.com/gtrabanco/agentic-workflow/pull/1128 . Read `git rev-parse HEAD` for the live tip.
Progress: legs 1–8 delivered the unit (P1–P6 + cycle-2 coherence review PASS, delivery closed; detail in `log.md`, evidence in `docs/fix/1023-product-proj-purge/SPEC.md`). Owner asked for the merge gate on PR #1128 (2026-12-26): leg 9 runs `/audit-pr` — the goal is the charter's audit addendum.
For the audit leg:
- The review receipt verifies current at the PR head (`runner review-receipt verify --pr 1128` → status current); the gate receipt is current · pass at 0335e64d3 (21/21).
- The machine verdict path is `runner audit-pr-gate evaluate --pr 1128`; the leg posts the SHA-bound verdict with `runner audit-pr-gate comment` (MERGE-READY or BLOCKED + ranked evidenced blockers), edits nothing, merges nothing.
- Known state before the leg: `runner review-receipt verify --pr 1128` → `stale` — the machine telemetry commit `0335e64d3` rewrote one `docs/workflow/TIER_COST.md` row (sink later-emission), and the closed scope vocabulary classifies that path affecting, so the scope judge reads `the head delta touches the reviewed surface: docs/workflow/TIER_COST.md`. `runner audit-pr-gate evaluate --pr 1128` answers BLOCKED, route `/review-change`, gatesEvaluated false. The reviewed product bytes are unchanged between 13522494e and the head (delta = packet files + telemetry rows only).
- The PR body carries an `| AC | demonstration (command / capture) | observed |` table under "Technical layer"; the acceptance-coverage gate reads it.
- Fix-governed PR: closure integrity is `n/a` by design; invariants result is in the receipt.
Blockers: none — finish line met. Remaining: audit verdict on PR #1128 (leg 9), then the owner merges.
Note: commit with `AGENTIC_WORKFLOW_SKIP_TELEMETRY_HOOK=1`; `docs/workflow/TIER_COST.md` and `.pi/.telemetry/sessions.jsonl` are machinery-owned (machine-ledger-commit@1, exempt). Corpus rule: a commit that changes a `## Findings` row count or a review mark needs a delta under `.agentic-workflow/corpus-deltas/deltas/`.
