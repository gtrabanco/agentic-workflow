# Baton — 1030-telemetry-durable-sample-capture

State: Active
Legs: 1 → 2
Phase: P2
Location: branch `feat/1030-telemetry-durable-sample-capture` @ 59fff755d
Progress: P1 complete — composition on every route, C2 lifecycle tail on the JSONL line
  (decisions D4/D5). P2–P4 unexecuted.
Evidence: unit doc `docs/features/1030-telemetry-durable-sample-capture/SPEC.md` `## Log`
  E5–E9 (red 41c2b37d6 / 63e3316b4; green 2ba2fc64b; shipped-path + JSONL tail case a6538f7cd;
  docs projection 134aba09a) — never copied here.
Checks: `bun test packages/pi-agentic-workflow/test/*.test.{mjs,ts}` 1405/0 ·
  `packages/agentic-workflow/test/telemetry-*.test.ts` 74/0 · `agentic-workflow-schema/test/telemetry.test.ts` 17/0 ·
  `bun scripts/local-gate.ts --jobs 4 --no-bail` → every step green except the pre-existing
  `tests/corpus-delta-check.test.ts` failure (fails on base `a2d810a7e` too, unrelated to this diff).
Gaps: P2 (reconstructor reads transcript fields: tool-timing, window, executed mcps, abort classes,
  stall gaps, docstring correction) · P3 (pre-commit hook + install + gitignore exception) ·
  P4 (verification sweep + gate receipt + re-measure) · coherence review pending · PR pending.
Review: pending (final review not started)
Blockers: none
