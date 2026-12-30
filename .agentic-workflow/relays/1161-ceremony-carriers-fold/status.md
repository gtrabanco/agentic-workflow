# Baton — 1161-ceremony-carriers-fold

State: Active
Legs: 1 → 2
Phase: P2
Location: branch `fix/1161-ceremony-carriers-fold` @ cd7c17185
Progress: P1 (S1 relay cursor) landed — the dispatched cursor span, typed re-dispatch refusal + force override, the reality probe line, the single-writer rule in RELAY.md; red-first suite green.
Evidence: `docs/fix/1161-ceremony-carriers-fold/SPEC.md` · its `## Log` E4/E5/P1 rows, never copied here
Gaps: P2–P7 unexecuted (S2 journal git-base, S3 session-close idempotency, S4a readers + S4b budget, S5 checkout lease, docs, verification); then coherence-review leg; then Complete through the receipt boundary
Checks: `bun test packages/agentic-workflow/test/relay-cursor-dispatch.test.ts` · exit 0 (10 pass) · `bun packages/agentic-workflow/bin/agentic-workflow.ts phase-lint docs/fix/1161-ceremony-carriers-fold/SPEC.md` · exit 0 (PASS 7/7) · crate `typecheck` exit 0
Review: pending
Blockers: none
