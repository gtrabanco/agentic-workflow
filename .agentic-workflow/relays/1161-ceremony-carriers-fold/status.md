# Baton — 1161-ceremony-carriers-fold

State: Active
Legs: 2 → 3
Phase: P3
Location: branch `fix/1161-ceremony-carriers-fold` @ 0ff226e76
Progress: P1 (S1) + P2 (S2) landed — P2 added the base-resolution chain (upstream → default branch → explicit --base, never origin/main first), the orphan-main degrade in readSessionFacts, the placeholder-summary refusal (field + supplied-content paths), and commitlintSubject for a commitlint-safe close subject; red-first suite green.
Evidence: `docs/fix/1161-ceremony-carriers-fold/SPEC.md` · its `## Log` E4–E7/P1/P2 rows, never copied here
Gaps: P3–P7 unexecuted (S3 session-close idempotency, S4a readers + S4b budget, S5 checkout lease, docs, verification); then coherence-review leg; then Complete through the receipt boundary
Checks: `bun test packages/agentic-workflow/test/journal-git-base.test.ts` · exit 0 (9 pass) · journal family + session-close 216 pass · `tests/log-immutability` + relay-cursor + staged-verification 53 pass · phase-lint PASS 7/7 · crate `typecheck` exit 0 (471 files)
Review: pending
Blockers: none
