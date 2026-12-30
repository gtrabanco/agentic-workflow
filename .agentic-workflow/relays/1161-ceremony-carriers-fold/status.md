# Baton — 1161-ceremony-carriers-fold

State: Active
Legs: 3 → 4
Phase: P4
Location: branch `fix/1161-ceremony-carriers-fold` @ 84d361696
Progress: P1 (S1) + P2 (S2) + P3 (S3) landed — P3 made `session-close close` idempotent (a repeat close on an already-committed session exits 0 with a `dedupe` field, log hash or fragment name, no second commit and no stub), refused filler bookkeeping as nothing appended, typed the `index.lock` stall (named lock + repair, never removed), and kept staging pathspec-scoped; existing session-close fixtures followed the S3 contract; red-first suite green (12 pass).
Evidence: `docs/fix/1161-ceremony-carriers-fold/SPEC.md` · its `## Log` E8/E9/P3 rows, never copied here
Gaps: P4–P7 unexecuted (S4a readers + S4b budget, S5 checkout lease, docs, verification); then coherence-review leg; then Complete through the receipt boundary
Checks: `bun test packages/agentic-workflow/test/session-close-idempotency.test.ts` · exit 0 (12 pass) · session-close.test.ts 32 pass · journal family 125 pass · crate full suite 4531 pass with 9 pre-existing failures (index-document duplicate Fixes-row issue 1156, unit-route fixtures ×6, envelope row, extensions-off row) reproduced on base · `phase-lint docs/fix/1161-ceremony-carriers-fold/SPEC.md` PASS 7/7 · crate `typecheck` exit 0 (472 files)
Review: pending
Blockers: none
