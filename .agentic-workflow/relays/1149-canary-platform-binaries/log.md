# Relay log — 1149-canary-platform-binaries

## Bootstrap (2026-12-28, conductor session — fix/1149-canary-platform-binaries)

- Pre-spec `docs/pre-spec/2026-12-28-fix-1149-canary-platform-binaries.md` — the
  owner's three in-session messages are the request of record (the forge guard
  excluded issue #1149's title/body: author `cristian055`, trust NONE, policy
  explicit). `questions: none`.
- Unit doc + planning ledgers cut: commits `74fb28261`, `8ccf34094`; triage run —
  steps plan, implement, tests, evidence, review, docs; tier **high** (ci +
  publish signals); obligations OB-1..OB-10 planned.
- AC1–AC6 induced from the owner's scenarios; `ac-hash: 6880700a…b8` pinned
  (commit `be5f1c75d`); phase-lint PASS 7/7; `unit-doc validate` ok.
- Owner policy sealed in decisions D1–D4: payload modes close as
  `aot | jit | js`; `jit` requires a recorded beats-JS receipt (none exists —
  the committed benchmark measured JIT 1.43–1.52× slower than bun-run source;
  a JIT-vs-node-CLI measurement has never been taken, INV-006, so non-native
  rows default `js`); packages never removed (S2a); the AOT-cross flip is a
  measured probe (never a bun version pin); js rows stage the crate's emitted
  `dist/bin/agentic-workflow-cli.js` as `bin/cli.mjs`.
- Execution route: owner chose **relay legs** at the seam question
  (`relay-seam: ask`). Baton seeded at Phase P1, leg 1 next.
- transport: pi-web (auto: bridge present) — dispatch via
  `agentic_workflow_dispatch_relay`.
- Handoff: dispatch leg 1 (P1 — AOT-cross capability probe, red-first).

## Leg 0 — bootstrap (conductor, 2026-12-28)

- Lane prep only: pre-spec, unit doc + AC1–AC6 (`ac-hash:` pinned), sources.md,
  decisions D1–D4, obligations OB-1..OB-10, triage pasted, phases P1–P7 cut
  (phase-lint PASS 7/7). Commits `74fb28261`, `8ccf34094`, `be5f1c75d`.
- Packet seeded (charter pointer → docs/fix/1149-canary-platform-binaries/SPEC.md,
  baton Active at Phase P1, this log); relay tiers resolved with
  `--global /home/agent/.pi/agent/pi-agentic-workflow.json`: execute = cheap →
  `qdiv0/subscription:deepseek/deepseek-v4.1-flash-1214` (thinking off),
  coherence-review = strong → `qdiv0/unlimited:z.ai/glm-5.3-flash` (thinking
  high); transport pi-web (auto: bridge present); relay budget PASS
  (581/1200 est, 40/120 lines).
- Handoff: dispatch leg 1 (P1 — the AOT-cross capability probe, red-first) as
  the session's final operational action.

## Leg 1 — execution (2026-12-28, relay leg 1)

- Chose slice: P1 (AOT-cross probe), then P3 (release-binary payload mode), P4 (launcher
  platform-JS step), and the AC4 flip wiring — a coherent increment of the AOT/JS payload
  policy end to end (probe → mode → staging → launcher), all red-first (IR4).
- P1: `supportsAotCrossCompile` in `scripts/compile-surface.ts` — measures `bun build
  --compile --aot --target <foreign>` on a scratch entry via the spawn seam; real bun 1.5.0
  answers false on the foreign targets. Red `ca58444a4` → green `c4efc9c56`.
- P3: `RELEASE_MATRIX` `mode: aot|jit|js` (aot native ×4, js non-native ×4), `payloadModeOf`
  (jit only with a beatsJs receipt), `stagePlatformJs` (stages the emitted
  `dist/bin/agentic-workflow-cli.js` as `bin/cli.mjs`), `stage-all` per-row mode,
  `resolveRowMode` consults the probe. Red `4f981e087` → green `29e546237`/`97393ed81`.
- P4: launcher platform-JS resolution step (platform binary → platform `bin/cli.mjs` via
  `process.execPath` → crate fallback). Red `057d30c3b` → green `b03e6b719`. Note: the first
  run of the new pack-bin case passed falsely on a stale gitignored workspace binary in
  `packages/agentic-workflow-linux-x64/bin/` (staged by an earlier compile test); cleaned the
  build output and re-confirmed red before implementing.
- AC4 flip: `compileArgv aotCross` + `ensureCompileBuild` passes `target` + measured
  `aotCross`. Red `0a93d3a50`/`6fcc15521`/`79f1b740f` → green `3950ba712`/`97393ed81`.
- Checks: compile-surface 29/29 · release-binary 24/24 · aot-artifact-verification +
  compile-surface + release-binary 61/61 · pack-bin 2/2 · runner.distribution 4/4 ·
  release-workflows green · red-first PASS · typecheck clean · obligation-tags PASS ·
  phase-lint PASS 7/7 · unit-doc validate ok.
- Record: unit-doc `## Log` E3–E6 (commit `c58fc075e`); ledger OB-1/3/4/5 verified.
- Handoff: dispatch leg 2. Gaps P2 (bench-aot js arm; pre-existing `--smoke` absent-binary
  failure), P5 (publish.yml mode branching), P6 (docs + e2e), P7 (local gate), then the
  coherence-review leg and delivery ladder.

## Leg 2 — execution (2026-12-28, relay leg 2)

- Chose slice: P2 (bench-aot js arm), P5 (publish.yml mode branching), P6 docs + the
  disposable-clone e2e — plus the payload correctness fix the e2e exposed.
- P2: `scripts/bench-aot.ts` gains the `js` arm (node over the emitted dist CLI), a
  three-arm `interleaveOrder`, `beatsJsVerdict` (binary ÷ js below the ±5 % band →
  `jit-licensed`), document `bench-aot@2` with `jsMs`/`jsRatio`/`beatsJs`/`jsSamples`;
  `--js-cli`/`--mode` flags; the table prints the js columns only when that arm ran and
  the receipt line only when both arms did. Red `ba265d0a4` → green `668c5b48d`; table
  red `082e4a4f2` → green `023a1601e`. Suite 14/14.
- P5: stable matrix job carries `MODE: ${{ matrix.row.mode }}`; compile, binary smoke and
  binary stage gated `env.MODE != 'js'`; js rows bundle the payload as the release asset
  (`release-binary.ts bundle-js`) and stage it (`stage-js`); sidecar + upload run for
  every row. Red `f19f97727` → green `605180de9`. Suite 43/43.
- P6: README + release-binary contract header (`3dd43b3d6`); disposable-clone e2e run in
  a fresh `git clone --local` at that sha — plan 13 rows, stage 13 package.json + 1 pin +
  40 skills + 1 projection hash, stage-js → `bin/cli.mjs`, restore → 0 tracked dirty.
- Defect found by the e2e: the staged js payload could not load (`../index-document.js`
  unresolvable inside the platform package's `bin/`; a node bundle also failed at load on
  a top-level `bun:sqlite`). Fixed red-first (`d6973930d` → `24db9b76a`): `bundleJsPayload`
  + `stagePlatformJs` stages the bundle, `src/doc/sqlite.ts` imports `bun:sqlite` lazily,
  the pack-bin js case installs a REAL platform package dir (never the workspace symlink)
  with the bundled payload, the workflow js asset is the bundle. decisions D5/D6.
- Gate repairs: triage header re-derived (`unit-lineage` OK), pre-spec reading-coverage
  row, changeset for the crate content change (`version-parity-gate --content` PASS).
- Checks: bench-aot 14/14 · release-binary 25/25 · release-workflows 43/43 ·
  compile-surface+release-binary 97/97 · pack-bin 2/2 · release 72/72 ·
  reading-coverage 6/6 · cli-coverage 11/11 · crate typecheck clean (452 files) ·
  red-first PASS · unit-doc validate ok · phase-lint PASS 7/7 · docs-generate --check PASS.
- P7: `local-gate --skip-network --jobs 2 --no-bail` → every step PASS except `root-suite`,
  red on ONE pre-existing case: `tests/corpus-delta-check.test.ts` real-tree timeout at its
  180 s bound (sweep 2297 commits, 4 m 06 s; carrier base `d6815b0` holds 26 deltas, the
  README's compaction threshold is 24 — its own unit's work, not folded here).
- Record: unit-doc `## Log` E7–E12 (commits `8387541e4`, `9f2f0ea9e`); ledger OB-2/6/7/8/9
  verified.
- Handoff: dispatch leg 3. Remaining: P7 green (the corpus-delta carrier compaction or a
  re-measured bound, its own unit), then the coherence-review leg and the delivery ladder.

## Leg 3 — execution + P7 close (2026-12-28, relay leg 3)

- Chose slice: close P7. The only gate red was the pre-existing corpus-delta carrier cost —
  leg 2 recorded 26 deltas > the README's 24 threshold and a 2299-commit sweep at 4–5 m. Leg 3
  re-measured it: the shipped check PASSed at 5 m 52 s at load ~14, the suite's real-tree case
  killed at its 180 s bound solo (exit 143/137) — the trigger is live on this branch, not a
  warm-cache accident.
- Compaction (the carrier's own sanctioned clause, D7): `--refreeze --root .` at HEAD `1e153dc`
  (all 26 absorbed delta commits verified ancestors of HEAD — the base sits at-or-after every
  event it absorbs), scanner-measured counts findings 1161 · reviewMarks 266, the 26 delta
  files absorbed and deleted; commit `29918002e`. Check PASS in 1.8 s (`swept: 2 commit(s)
  1e153dc..2991800`); `tests/corpus-delta-check.test.ts` 43/43 in 35 s (was killed at bound);
  `findings-corpus.test.ts` 18/18. No test or script changed, so no red-first commit is owed.
- Gate: `bun scripts/local-gate.ts --skip-network --jobs 2 --no-bail` → **PASS, 17 step(s) in
  920 s** — root-suite and crate-suite-bun both green; the wall-budget note names the slowest
  suites only. P7 closed.
- Record: unit-doc `## Log` E13 + `## Next` refreshed; decisions D7; ledger OB-10 stays
  planned (the review/close ladder is still owed). Commits `29918002e`, `e805355e6`.
- Note for the successor: `main` is 44 commits ahead of this branch's merge-base
  (`2afaca33b`) and has not been integrated. A sibling branch `feat/1138-decision-profile-seam`
  compacted its own carrier copy at `907ce843e`, unmerged and not reachable from this branch's
  history — this branch carries its own base at `1e153dc`. A main merge re-measures from that
  base and may re-freeze if the threshold re-fires.
- Handoff: dispatch leg 4 — the fresh-context coherence review of the whole relay result, then
  the delivery ladder (push, PR with `Closes #1149`, `/review-change` receipt, `runner relay
  check` PASS, `State: Complete`).
- 2026-12-28 — Leg 4 dispatched on transport: pi-web (auto: bridge present)
