# Baton — 1030-telemetry-durable-sample-capture

State: Active
Legs: 2 → 3
Phase: P3
Location: branch `feat/1030-telemetry-durable-sample-capture` @ 7db90e4dc
Progress: P1 complete — composition on every route, C2 lifecycle tail on the JSONL line
  (decisions D4/D5). P2 complete — the reconstructor reads the transcript's real
  fields (`pi-workflows:tool-timing` → `tool_ms` + `tools_by_name`, the session
  window from entry timestamps, executed `mcp__` names → `mcps`, abort classes and
  the separated `stall_ms` budget in the JSONL tail; the false absence claims
  corrected; decisions D6/D7). P3–P4 unexecuted.
Evidence: unit doc `docs/features/1030-telemetry-durable-sample-capture/SPEC.md` `## Log`
  E5–E13 (P1 red 41c2b37d6 / 63e3316b4, green 2ba2fc64b, shipped-path + tail case
  a6538f7cd, projection 134aba09a · P2 red 2ee6d7bb0, green 7a7cff528, real-store
  re-verification E12, gate E13) — never copied here.
Checks: `bun run --cwd packages/agentic-workflow test` 206/206 suites exit 0 ·
  `bun test packages/pi-agentic-workflow/test/*.test.ts` 1405/0 ·
  `bun test packages/agentic-workflow/test/telemetry-*.test.ts` 81/0 ·
  `bun run --cwd packages/agentic-workflow typecheck` exit 0 ·
  `bun scripts/local-gate.ts --jobs 4 --no-bail` → every step green except the
  pre-existing `tests/corpus-delta-check.test.ts` failure (fails on base `a2d810a7e`
  too, unrelated to this diff).
Gaps: P3 (pre-commit hook + install route + JSONL gitignore exception — D1 postures;
  `scripts/telemetry-precommit-hook.mjs` + suite + `hook-install` + SETUP.md row) ·
  P4 (verification sweep, AC1–AC10 evidence, gate receipt at the unit's own head,
  re-measure, O4 live-vs-reconstructed cross-check — E12/D7 found the live wiring
  writes no `tool-timing` emitter: an S3/AC4 gap to name or close there) ·
  coherence review pending · PR pending.
Review: pending (final review not started)
Blockers: none
