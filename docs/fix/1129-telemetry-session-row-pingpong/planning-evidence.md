# Planning evidence — fix/1129-telemetry-session-row-pingpong

Column order and vocabularies owned by
`skills/pre-execution-review/references/LEDGERS.md`. One row per Engineering claim.

| id | claim | tier | evidence | receipt | phase | status |
|---|---|---|---|---|---|---|
| EC-1 | `sessionKeyOf` collapses both producer prefixes onto the bare session id, so the live sink and the reconstructor share one ledger key | 0 | library probe E1: `sessionKeyOf(pi:session=S1) == S1 == sessionKeyOf(pi:reconstruct=S1)` | ledger.ts:278-285 | P1 | verified |
| EC-2 | A differing sample for a known session key REPLACES the row; an identical sample is a no-op | 0 | E1/E2: grown tokens 100→4100 rewrote the same single row; identical rerun byte-identical with `added:0` | ledger.ts:369-381, /tmp/ping4 fixture runs | P1 | verified |
| EC-3 | `mergeIntoJsonl`/`write` build a `known` set for the JSONL store but the ledger append path re-reads the ledger with no such exclusion, so merge-level dedup cannot Authorize a skip there | 0 | code read: reconstruct.ts:1268-1274 (`jsonlKnown` used to filter records) vs 1278-1281 (`ledgerKnown` used only for `ledgerAdded` … which equals the unfiltered set when a row differs — replace-path entry) | reconstruct.ts:1268-1294 | P2 | verified |
| EC-4 | The hook runs the reconstructor inside every commit and stages the two carriers | 0 | hook body read + fixture E3: `telemetry pre-commit: staged the telemetry carriers into this commit` on the instrumented commit | hook-install.ts:101-175 | P3 | verified |
| EC-5 | `session-close`'s fragment commit does not opt out of the hook, while `commitMachineLedgers`' own `git()` does | 0 | code read E3: session-close/index.ts:176-183 `git()`→`spawnSync` with no env override; machine-ledger/index.ts:350-356 sets `AGENTIC_WORKFLOW_SKIP_TELEMETRY_HOOK=1` | session-close/index.ts:398-405 | P3 | verified |
| EC-6 | Identical-rerun dedup already holds (the literal link-1 claim does not reproduce); the reproducing defect is replacement-of-differing-row without freshness | 0 | E2 run2 vs run3 | /tmp/ping4 fixture runs | P1 | verified |
| EC-7 | Tier: standard, ceremony unit-doc, verification gates, unnamed signals | 0 | runner ceremony tier classify --paths (E4) | runner output pasted in SPEC Log | plan | verified |
| EC-8 | The per-settle path never commits (cadence 2026-12-23); teardown commits once per written row | 1 | telemetry-wiring.ts:501-510 comment + ledger-commit.ts:60-75 | code read | plan | verified |
