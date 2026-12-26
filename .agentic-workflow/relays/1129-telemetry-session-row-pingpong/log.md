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

## Leg 2 (P2 · minimal guard)

- 2026-12-26 — Phase P2 complete. Implemented the freshness guard where the SPEC's Impact names it:
  - `packages/agentic-workflow/src/telemetry/ledger.ts` — `prepareLedgerAppend` now returns a plan `{ status, stale, apply }` (`appended` · `replaced` · `unchanged` · `stale`). A sample whose own `ended_at` ends strictly before the held row's is stale and plans nothing (ledger byte-identical); equal windows keep the same-source replacement; a row with no window keeps the whole-row guard. Exported `staleAgainstHeldRow` for the write path's receipt; `appendLedgerSample` returns the status; header/retirement comments rewritten (`rg -c 'later emission replaces'` → 0).
  - `packages/agentic-workflow/src/telemetry/reconstruct.ts` — `DestinationReceipt.stale?: string[]`; the `write` path names skipped-as-stale rows in `ledger.stale` (present only when non-empty).
- Two test-expectation corrections, recorded in the unit-doc Log P3: (1) the pre-existing `merge: write adds only the sessions…` second-run ledger receipt deepEqual now expects `stale: ["sess-full"]` (precedent: 948 added `filled: 0` to the same expectation); (2) P1's `#1129 receipt` case ended by asserting the ledger text includes `String(live.ended_at)`, unsatisfiable in the `@2` ledger the fixture writes (no `ended_at` column) — now asserts the ledger is byte-identical, which is stronger. No assertion was weakened.
- Checks: grammar 14/14 · reconstruct+library 48/48 · package suite exit 0 · typecheck exit 0 (452 files) · pi-agentic-workflow 1042 pass · pi-core 392 pass · hook 9 pass · session-close 30 pass · phase-lint PASS 6/6 · red-first PASS 0 findings.
- Commits: `59a07745e` fix(telemetry) freshness guard · `91a172bd9` docs(fix/1129) E7 + P3 + obligations verified.
- Live: the storm hit this leg too — the telemetry hook committed a `chore(telemetry)` row and the leg's commit lost the HEAD ref-lock; retried with `AGENTIC_WORKFLOW_SKIP_TELEMETRY_HOOK=1`.
- Decision: freshness is strict `<` on `ended_at` (a re-emission for the same window still replaces; a stale sample never does); when the ledger grammar carries no `ended_at` (`@2`) a differing record cannot prove freshness and is named stale in the receipt. Recorded in the unit-doc Log P3; decisions.md Q2 (provenance decides) stands.
- Handoff: dispatching leg 3 (P3, storm teardown) — hook re-entry refusal, session-close opt-out, hook comment, and the hook/session-close suite cases.

## Leg 3 (P3 · storm teardown)

- 2026-12-26 — Phase P3 complete. Storm teardown landed in the two surfaces the unit doc's Impact names:
  - `packages/agentic-workflow/src/telemetry/hook-install.ts` — the hook body refuses nested re-entry: an `<hook>.in-flight` marker beside the hook; a marker whose mtime is within the 300 s patience window answers the nested call with a stderr line (`reconstructor already running … nested re-entry refused`) and `exit 0` (no reconstruct); an older marker is a dead holder and the run clears it. `HOOK_INFLIGHT_SUFFIX` + `INFLIGHT_STALE_MS` exported; the hook's rules banner gains the re-entry bullet; the body comment updated.
  - `packages/agentic-workflow/src/session-close/index.ts` — `git()` sets `AGENTIC_WORKFLOW_SKIP_TELEMETRY_HOOK=1` for its own commits (the fragment and append-only closes share `mustGit`), matching `commitMachineLedgers`' env, so the hook+sweep composition that multiplied a commit per close attempt stops.
  - `packages/agentic-workflow/README.md` — the `telemetry hook-install` row carries the re-entry refusal (documentation currency).
- Red-first held: 4 new cases (2 in `tests/telemetry-precommit-hook.test.ts`: nested re-entry refusal, in-flight guard beside the hook + stale marker cleared; 2 in `packages/agentic-workflow/test/session-close.test.ts`: fragment + append-only close commits carry the skip hatch) landed in their own commit `c12201850` observed failing (E8), then the implementation `6c95b609e` turned them green.
- Checks (E9): hook+session-close 43 pass (11 + 32) · package agentic-workflow suite exit 0 · typecheck exit 0 (452 files) · pi-agentic-workflow 1042 pass · pi-core 392 pass · machine-ledger-commit 22 pass · phase-lint PASS 6/6 × 5 phases · unit-doc validate ok · `bun scripts/red-first.ts` PASS 0 findings.
- Commits: `c12201850` test(telemetry) red-first hook re-entry + close opt-out cases · `6c95b609e` fix(telemetry) hook nested re-entry refusal, session-close opts its commit out · `66dd60bf3` docs(fix/1129) E8/P4/E9 + OB-8 verified + OB-3 noted.
- Gotcha recorded for the successor: `tests/telemetry-precommit-hook.test.ts` must run with `AGENTIC_WORKFLOW_SKIP_TELEMETRY_HOOK` NOT exported — the hatch is inherited by the fixture commits and the hook no-ops; pass it per-commit instead.
- Decision: the in-flight guard is a file-existence/mtime check on the marker beside the hook (best-effort, per the hook's own contract), not a lock — a stale marker is a dead holder after the patience window (the #1129 marker semantics the unit doc's NFR calls for).
- Handoff: dispatching leg 4 (P4, concurrency gate rehearsal) — write the sibling-worktree rehearsal script, run `session-close close` under a live traffic loop, receipt in Evidence, no `cannot lock ref 'HEAD'`.
