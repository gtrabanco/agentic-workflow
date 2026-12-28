# Baton — 1149-canary-platform-binaries

State: Active
Legs: 2 → 3
Phase: P7
Location: branch `fix/1149-canary-platform-binaries` @ 9f2f0ea9e
Progress:
- P1/P3/P4 done at leg 1 (AOT-cross probe, per-row payload mode, launcher platform-JS step).
- P2 done — `scripts/bench-aot.ts` js arm (`Mode` gains `js`, `modeArgvs().js` = node over
  the emitted CLI, three-arm `interleaveOrder`, `beatsJsVerdict`, document bumped to
  `bench-aot@2` with `jsMs`/`jsRatio`/`beatsJs`/`jsSamples`; `--js-cli`/`--mode` flags).
  Red `ba265d0a4` → green `668c5b48d`; table red `082e4a4f2` → green `023a1601e`.
  `bun test tests/bench-aot.test.ts` 14/14.
- P5 done — `publish.yml` stable matrix branches per payload mode (job env `MODE:
  matrix.row.mode`; compile + binary smoke + binary stage gated `env.MODE != 'js'`; js
  rows bundle the payload as the release asset via `bundle-js` and stage it via the new
  `stage-js` CLI command). Red `f19f97727` → green `605180de9`. `tests/release-workflows.test.ts`
  43/43.
- P6 done — README shipping bullet + `## Release payloads` section, release-binary module
  contract header (`3dd43b3d6`); disposable-clone e2e at that sha: `publish-plan` 13 rows
  (8 platform + 5 train, 6.0.0-canary.20261228.1) · `publish-stage` 13 package.json + 1 runner
  pin + 40 skill frontmatters + 1 projection hash · `stage-js` → `bin/cli.mjs` · restore →
  `git status` tracked-dirty 0.
- Payload correctness fix (found in the P6 e2e) — the js payload was unrunnable as first
  staged: `dist/bin/agentic-workflow-cli.js` is a no-bundle transpile whose sibling imports do
  not resolve inside a platform package's `bin/`, and a node bundle still failed at load
  because `src/doc/sqlite.ts` imported `bun:sqlite` at top level. Red `d6973930d` → green
  `24db9b76a`: `bundleJsPayload` + `stagePlatformJs` stages the bundle; `sqlite.ts` imports
  `bun:sqlite` lazily inside `openDatabase`; the pack-bin js case installs a REAL platform
  package dir (never the workspace symlink) with the bundled payload; the workflow js asset is
  the bundle. Decisions D5/D6 in the unit's decisions.md.
- Gate repairs (`8387541e4`, `6d8de70f9`, `9f2f0ea9e`) — `Triaged steps` header re-derived
  (`unit-lineage --branch --stage plan` OK), pre-spec reading-coverage row added
  (`tests/reading-coverage.test.ts` 6/6), changeset `.changeset/1149-canary-platform-binaries.md`
  added (`version-parity-gate --content` PASS).
Evidence: docs/fix/1149-canary-platform-binaries/SPEC.md `## Log` E7–E12 · ledger OB-2/6/7/8/9
verified.
Gaps:
- P7 (local gate) — RED on ONE suite only: `tests/corpus-delta-check.test.ts`'s real-tree case
  times out at its own 180 s per-test bound (measured 194 s and 246 s here; the shipped
  `corpus-delta-check --check` PASSes, `swept: 2297 commit(s)` in 4 m 06 s). The carrier base
  `d6815b0` holds 26 deltas — the carrier README's compaction threshold (24) is crossed, and its
  README says compaction is its own unit/PR, never folded into an unrelated change. Pre-existing
  (this branch touches no corpus reader/carrier/findings row; a sibling session's warm run
  passed at 27.9 s). All other gate steps PASS; `crate-suite-bun` was skipped behind root-suite.
- Then the fresh-context coherence review leg and the delivery ladder (push, PR with
  `Closes #1149`, review receipt, `runner relay check` PASS).
Checks (leg 2): `tests/bench-aot.test.ts` 14/14 · `tests/release-binary.test.ts` 25/25 ·
`tests/release-workflows.test.ts` 43/43 · `tests/compile-surface.test.ts` (with release-binary)
97/97 · `tests/pack-bin.test.ts` 2/2 · `tests/release.test.ts` 72/72 ·
`tests/reading-coverage.test.ts` 6/6 · `tests/cli-coverage.test.ts` 11/11 ·
`packages/agentic-workflow/test/aot-compiled-surface.test.ts` 10/10 ·
`doc.store.test.ts` + `doc.query.test.ts` 62/62 · `journal.driver.test.ts` 24/24 ·
crate typecheck clean (452 files) · `bun scripts/red-first.ts` PASS · `unit-lineage --branch
--stage plan` OK · `unit-doc validate` ok · `phase-lint` PASS 7/7 · `docs-generate --check` PASS ·
`version-parity-gate --content` PASS · `local-gate --skip-network --jobs 2 --no-bail` → all
steps PASS except `root-suite` (the one corpus-delta case above).
Review: pending (final review still owed — the coherence-review leg)
Blockers: none for the unit; the gate's corpus-delta red is a pre-existing carrier-compaction
matter that belongs to its own unit.
