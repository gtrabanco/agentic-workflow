# Log — 1045-typescript-crate-conversion

## Bootstrap (2026-12-18)

Packet created after the fused design+plan landed (commits 1fdf9880c, 34df509b6) and the owner answered the seam question: **relay legs** (ask a4654ea0). Baton seeded at `Draft — awaiting approval`, `Legs: none → 1`, `Phase: P1`. Leg 1 runs P1 (baseline + roadmap repair) at `Phase: P1` cursor; per Decision D6 the unit's phase tiers come from the catalog (`implement: cheap`), coherence review legs run `strong`.
## Leg 0 (bootstrap — 2026-12-18)

Packet bootstrapped by the lane session after the owner's seam answer (relay legs, ask a4654ea0). No work: the packet's creation record itself. Charter points at the unit doc; baton drafts `Legs: none → 1`, `Phase: P1`; checks at bootstrap: phase-lint PASS 21/21, unit-doc validate ok, relay budget PASS (422/1200 est). Handoff: dispatch leg 1 (P1) once the baton reads Active.

## Leg 1 (P1 — baseline + roadmap repair — 2026-12-18)

Ran P1 (the router's cursor P1, tier cheap).

- **Frontier census re-run** (all `.mjs`/`.js`/`.cjs` in the tree, node_modules/dist/dist-compile/.worktrees excluded, non-blank LOC): crate src 204/66 824, crate bin 5/2 567, crate test 206/69 889, scripts 57/17 681, tests 82/25 297, pi/test 117/24 533, pi/scripts 4/963, schema/test 75/22 866, schema/scripts 8/1 267, pi-nan/test 11/2 456, strays 15/3 083 → **784 files / 237 426 LOC**; 30 `.d.mts` all under `packages/agentic-workflow/src`; three sibling packages carry `tsconfig.json` (schema strict pattern read).
- **D1 roadmap repair**: removed the duplicate row `| 1045 | typescript-conversion-js-frontier |` from `docs/ROADMAP.md` (the `typescript-crate-conversion` row remains; `rg -c "typescript-conversion-js-frontier" docs/ROADMAP.md` → exit 1).
- **Projection regenerated**: `docs/generated/units.md` was stale (the new feature folder had no generated row); `runner docs-generate` wrote 1 file; `runner docs-generate --check` exit 0 PASS.
- **Record repair found en route**: the planning intake had put D2–D7, E1–E7 and the P1 log line under `## Next` instead of `## Log`, so the router read `loggedPhases` as empty and kept routing to P1. Moved the D/E/P lines into `## Log`, merged the executed-P1 record into the single `- **P1**` line, set `## Next` to the one next action. `unit-route` now answers `next: /execute-phase 1045-typescript-crate-conversion P2 (tier: cheap)`.
- **Commits**: `2b5e434af` (census evidence + roadmap row + regenerated projection), `dba4b9e4b` (log section relocation + P1 execution record).
- **Checks**: `runner docs-generate --check` exit 0 · `runner roadmap-settle --root .` PASS (390 unit docs, 0 violations) · `bun test tests/roadmap-moved.test.mjs tests/workflow-docs-index.test.mjs` 12 pass / 0 fail · `bun test packages/agentic-workflow/test/docs-generate.test.mjs` 37 pass / 0 fail · `bun test packages/agentic-workflow/test/phase-lint.test.mjs` 169 pass / 0 fail · `runner unit-doc 1045-typescript-crate-conversion validate` exit 0 · `runner phase-lint` PASS 21/21 (fingerprint 72ca31…cda8) · `runner diff-guard --base HEAD` PASS (3 lines / 3 files) — evidence line E8 in the unit doc.
- **Not done in this leg**: P1's "record the 1011-harness as the committed baseline via P2's harness first run (before-numbers on the untyped tree)" — the harness (`scripts/bench-aot.mjs`) itself is P2's deliverable; the 1011 relay-log before-numbers (+70–105 ms user-CPU vs `bun run`, #51085) stay recorded as the inherited baseline until P2's suite + harness land.
- **Handoff**: leg 2 → P2 (`scripts/bench-aot.mjs` + `tests/bench-aot.test.mjs` red-first). Pointer: unit doc `## Tasks` P2 + `docs/features/1045-typescript-crate-conversion/SPEC.md` E8; relay packet baton updated.

## Leg 2 (P2 — benchmark harness red-first — 2026-12-18)

Ran P2 (the router's cursor P2, tier cheap).

- **Red-first pair**: `tests/bench-aot.test.mjs` landed alone as the red commit (`603f09156`) — observed failing on the absent module (7 fail of 8 under `bun test`) — then `scripts/bench-aot.mjs` as the green commit (`e9730a7fd`), 8/8 pass.
- **Harness design** (D5, the 1011 methodology made reproducible): interleaved binary/source run order (strict alternation per step, each rep once per mode); per-child **user-CPU** read through bash's `time` builtin (`TIMEFORMAT='%U %S'`) with wall-clock carried beside it; rows = measured command (defaults `--help`, `config list`, `resolve-passes`, `resources detect`; `--smoke` = one command, 3 reps × 1 sample); medians, delta, ratio, and a ±5% noise band verdict (`within-noise` / `binary-slower` / `binary-faster`); `--json` emits `bench-aot@1`. Absent binary → exit 1 naming the path; unknown flag → exit 2 with usage; never a silent zero reading and never a gate step (asserted against `scripts/local-gate.mjs`).
- **First readings**: `--smoke --json` exit 0, ~1.2 s; host-local untyped-tree smoke (binary vs source, user-CPU medians): `--help` ≈ 189 vs 131 ms, `config list` 260 vs 153 ms — same +50–110 ms direction as 1011's recorded INV-007. The committed baseline's full default run (4 commands × 10 reps × 3 samples) stays the P18/P20 measurement.
- **Record**: unit doc `## Log` E9 (evidence) + `- **P2**` line, `## Next` = P3, `docs/generated/code.md` regenerated (new script row), `phase-lint` PASS 21/21 (fingerprint unchanged), `unit-doc validate` ok, `unit-route` next `/execute-phase 1045-typescript-crate-conversion P3 (tier: cheap)`.
- **Checks**: `bun test tests/bench-aot.test.mjs` 8 pass · `bun scripts/red-first.mjs` PASS (47 pairs, 32 after cutoff, 0 findings) · `bun scripts/run-root-suite.mjs tests/bench-aot.test.mjs tests/structural-sibling-pins.test.mjs tests/red-first.test.mjs` all PASS · `bun test --timeout=30000 tests/structural-sibling-pins.test.mjs tests/temp-hygiene.test.mjs tests/red-first.test.mjs` 38 pass · `bun scripts/perf-benchmarks.mjs --check` PASS under bun, `node scripts/perf-benchmarks.mjs` refused by its pre-existing `bun:sqlite` import (unrelated).
- **Commits**: `603f09156` (suite red), `e9730a7fd` (harness green), `9e1a65522` (unit doc record + projection).
- **Next**: cursor P3 (crate tsc substrate — `packages/agentic-workflow/tsconfig.json` + `tsconfig.build.json`, typecheck gate wiring, "no build step" claim rewrites per S3/D2). Pointer: unit doc `## Tasks` P3 + `## Log` E9.
