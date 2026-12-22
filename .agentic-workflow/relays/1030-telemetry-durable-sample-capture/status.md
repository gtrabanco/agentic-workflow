# Baton — 1030-telemetry-durable-sample-capture

State: Active
Legs: 3 → 4
Phase: P4
Location: branch `feat/1030-telemetry-durable-sample-capture` @ c9668d6db
Progress: P1 complete — composition on every route, C2 lifecycle tail on the JSONL line
  (decisions D4/D5). P2 complete — the reconstructor reads the transcript's real
  fields (`pi-workflows:tool-timing` → `tool_ms` + `tools_by_name`, the session
  window, executed `mcp__` names → `mcps`, abort classes, separated `stall_ms`
  budget; D6/D7). P3 complete — the pre-commit capture net: hook body (in-process
  `telemetry reconstruct write` → stage only `docs/workflow/TIER_COST.md` +
  `.pi/.telemetry/sessions.jsonl` → silent no-op when current → stderr report and
  exit 0 on failure), the install route `runner telemetry hook-install`
  (`packages/agentic-workflow/src/telemetry/hook-install.ts`, `HOOK_MARKER`
  discipline, `--force`, idempotent) plus the checkout-local door
  `scripts/telemetry-precommit-hook.ts --install-hook`, the narrow `.gitignore`
  exception (`.pi/.telemetry/*` + `!.pi/.telemetry/sessions.jsonl`; D8), the
  SETUP.md install row and the README command row; P2's TELEMETRY.md budget
  overrun corrected (80 lines / 1106 est, inside 83/1106). P4 unexecuted.
Evidence: unit doc `docs/features/1030-telemetry-durable-sample-capture/SPEC.md`
  `## Log` E5–E21 (P3: red 63222f784, cases be38f1e3a, green 2ce5039ed, end-to-end
  9-case 7058f1e05, docs 3cc542c23, evidence fc8e01e2c, fixture-identity fix
  d41756fc4, gate E21 c9668d6db) — never copied here.
Checks: `bun test tests/telemetry-precommit-hook.test.ts` 9/0 exit 0 ·
  `bun run --cwd packages/agentic-workflow test` 206/206 exit 0 ·
  `bun test packages/pi-agentic-workflow/test/*.test.ts` 1405/0 ·
  `bun run --cwd packages/agentic-workflow typecheck` exit 0 ·
  `bun scripts/structural-sibling-pins.ts` exit 0 ·
  `bun scripts/red-first.ts` 48 pairs · 0 findings · PASS ·
  `bun scripts/local-gate.ts --jobs 4 --no-bail` → every step green except the
  pre-existing `tests/corpus-delta-check.test.ts` failure (fails on base
  `a2d810a7e` too, unrelated to this diff).
Gaps: P4 — the AC1–AC10 verification sweep, gate receipt at the unit's own head,
  `runner ceremony-re-measure` recheck on the fresh stores, the O4 live-vs-
  reconstructed cross-check (E12/D7: this repo's live wiring writes no
  `pi-workflows:tool-timing` emitter, so `tool_ms` is reconstructed-only until an
  S3 listener closes it — name or close it there) · coherence review pending ·
  PR pending (unit doc `## Next` has the same list).
Review: pending (final review not started)
Blockers: none
