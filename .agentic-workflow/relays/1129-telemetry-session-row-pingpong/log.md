# Log — 1129-telemetry-session-row-pingpong

## Leg 0 (bootstrap · conductor)

- 2026-12-26 — packet sealed and approved: unit doc cut from the issue with 5 phase-lint-PASS tasks and planning ledgers; owner approved **relay legs** at the `relay-seam: ask` bootstrap (the recorded answer for this unit — goal and boundaries = the unit doc, approved by answering the bootstrap question). Baton seeded Active, `Legs: none → 1`, `Phase: P1`. Expected chain: 6 legs = phases P1–P5 + 1 coherence review; the review leg carries the final duty (push, PR, receipt, `relay check` PASS, `State: Complete`).
- Tier routes resolved (`relay tiers`): execute legs `cheap → nan/deepseek-v4-flash (thinking off)`, coherence-review `strong → qdiv0/unlimited:z.ai/glm-5.3-flash (thinking high)` — recorded so a restart's dispatch check reads the reference from here without re-deriving it.
- bootstrap transport: pi-web (auto: bridge present)
- Handoff: dispatching leg 1 (P1, red-first suites) — the leg runs exactly one phase under `execute-phase`'s contract, then commits, records evidence + progress in the unit doc, refreshes the baton, appends its `## Leg 1` entry and dispatches `leg: "2"` as its final operational action.
- 2026-12-26 — Leg 1 dispatched on transport: pi-web (auto: bridge present)

## Leg 1 (P1 · red-first suites)

- 2026-12-26 — Phase P1 complete. Wrote the red-first no-ping-pong cases before any guard:
  - `packages/agentic-workflow/test/telemetry-grammar.test.ts` — 4 library-level cases on `prepareLedgerAppend`: a stale row never rewrites a fresher one (byte-identical, one row, fresher keeps its numbers), a fresher emission replaces the stale one, two successive differing emissions leave one stable row, and a window-less row still replaces via the same-source guard.
  - `packages/agentic-workflow/test/telemetry-reconstruct.test.ts` — 3 CLI/merge cases: stale reconstruction leaves the ledger byte-identical; fresher emission replaces the stale row keeping one row; the `reconstruct write` receipt names a skipped-as-stale row in `ledger.stale`.
- Red run (E6): `bun test packages/agentic-workflow/test/telemetry-reconstruct.test.ts packages/agentic-workflow/test/telemetry-library.test.ts` → exit 1 red (1 failed: `ledger.stale` undefined); `bun test packages/agentic-workflow/test/telemetry-grammar.test.ts` → exit 1 red (2 failed: stale sample replaced the fresher row). Red-first held: the cases land before the guard.
- Commits: `df665ce8a` test(telemetry) red-first no-ping-pong freshness cases · `48e2f0d87` docs(fix/1129) E6 + P2 progress + OB-1 verified · `phase-lint` PASS 5/5 · `red-first` PASS 0 findings.
- Live observation: a telemetry hook commit (0c36ce1fb) landed and my own P1 commit lost the HEAD ref-lock on the first attempt — the exact #1129 storm reproduced in this checkout; retried with the hook's recorded escape hatch (`AGENTIC_WORKFLOW_SKIP_TELEMETRY_HOOK=1`), which P3 will wire into `session-close`'s own commit.
- Decision recorded (decisions.md Q2 already): provenance/freshness decides ownership — a row whose own window ends at or before the row the ledger already holds is stale and must not rewrite it; a fresher emission replaces; no window (both instants null) falls back to the same-source whole-row guard. Freshness compares the sample's own `ended_at` column against the existing row's `ended_at` column (no file mtime).
- Handoff: dispatching leg 2 (P2, minimal guard) — implement freshness + provenance in `prepareLedgerAppend`, add the `ledger.stale` receipt field, correct the unconditional-replacement comment in ledger.ts; both P1 suite validators must turn green.
