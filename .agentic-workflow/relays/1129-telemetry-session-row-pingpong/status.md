# Baton — 1129-telemetry-session-row-pingpong

State: Active
Legs: 1 → 2
Phase: P1 done → P2
Location: branch `fix/1129-telemetry-session-row-pingpong` @ 48e2f0d87
Progress: P1 (red-first no-ping-pong suites) complete — 4 new red-first cases landed across the reconstruct + grammar suites; `bun test packages/agentic-workflow/test/telemetry-reconstruct.test.ts packages/agentic-workflow/test/telemetry-library.test.ts` exits 1 red (receipt `ledger.stale` undefined); `telemetry-grammar.test.ts` exits 1 red on both stale-guard cases. Red commit `df665ce8a`; unit-doc progress commit `48e2f0d87` (E6 red run + P2 progress + OB-1 verified); phase-lint PASS 5/5.
Evidence: `docs/fix/1129-telemetry-session-row-pingpong/SPEC.md` · its `## Log` `E`/`P` lines, never copied here
Gaps: P2 minimal guard (`prepareLedgerAppend` freshness + provenance; receipt `ledger.stale`; ledger.ts unconditional-replacement comment corrected) — makes the red cases green; P3 storm teardown (hook re-entry marker + session-close `AGENTIC_WORKFLOW_SKIP_TELEMETRY_HOOK=1` hatch + hook comment); P4 concurrency rehearsal (`docs/fix/1129-…/fixtures/rehearse-close-under-storm.sh`); P5 full affected suites + `bun scripts/local-gate.ts`; then the coherence-review leg owes the final duty — push, PR `Closes #1129` with the unit doc as verification record, post the /review-change receipt at the PR head, record `Review: receipt current at <40-hex>[ · pr <url>]`, `runner relay check` PASS before `State: Complete`
Checks: `bun test packages/agentic-workflow/test/telemetry-reconstruct.test.ts packages/agentic-workflow/test/telemetry-library.test.ts` → exit 1 red (expected, P1) · `bun test packages/agentic-workflow/test/telemetry-grammar.test.ts` → exit 1 red (expected, P1) · phase-lint PASS 5/5 · `bun scripts/red-first.ts` PASS 0 findings
Review: pending (final review owed after implementation)
Blockers: none
