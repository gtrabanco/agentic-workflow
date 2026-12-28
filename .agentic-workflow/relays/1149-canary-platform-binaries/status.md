# Baton — 1149-canary-platform-binaries

State: Active
Legs: 3 → 4
Phase: done
Location: branch `fix/1149-canary-platform-binaries` (leg 3 work: compaction `29918002e`, P7 record `e805355e6`, packet `bcfd96b65`..`170cc4948`)
Progress:
- P1/P3/P4 done at leg 1 (AOT-cross probe, per-row payload mode, launcher platform-JS step).
- P2 done — `scripts/bench-aot.ts` js arm (`Mode` gains `js`, `modeArgvs().js` = node over
  the emitted CLI, three-arm `interleaveOrder`, `beatsJsVerdict`, document `bench-aot@2`
  with `jsMs`/`jsRatio`/`beatsJs`/`jsSamples`; `--js-cli`/`--mode` flags). Red `ba265d0a4` →
  green `668c5b48d`; table red `082e4a4f2` → green `023a1601e`.
- P5 done — `publish.yml` stable matrix branches per payload mode (`MODE: matrix.row.mode`;
  compile + binary smoke + binary stage gated `env.MODE != 'js'`; js rows bundle the payload
  via `bundle-js` and stage it via the new `stage-js`). Red `f19f97727` → green `605180de9`.
- P6 done — README + release-binary contract header (`3dd43b3d6`); disposable-clone e2e at
  that sha: `publish-plan` 13 rows (8 platform + 5 train, 6.0.0-canary.20261228.1) ·
  `publish-stage` 13 package.json + 1 runner pin + 40 skill frontmatters + 1 projection hash ·
  `stage-js` → `bin/cli.mjs` · restore → tracked-dirty 0.
- Payload correctness fix (P6 e2e exposed it): the js payload was unrunnable as first staged
  (no-bundle transpile's sibling imports unresolvable in a platform `bin/`; node bundle failed
  on a top-level `bun:sqlite`). Red `d6973930d` → green `24db9b76a`: `bundleJsPayload` +
  `stagePlatformJs` stages the bundle; `sqlite.ts` imports `bun:sqlite` lazily; pack-bin js
  case installs a REAL platform pkg dir with the bundled payload. decisions D5/D6.
- P7 CLOSED at leg 3 — the corpus-delta carrier's compaction triggers both fired on this
  branch (26 deltas > 24 threshold; the 2299-commit sweep at 5 m 52 s outran its 180 s
  real-tree bound). `--refreeze --root .` at HEAD `1e153dc` (all 26 delta commits are
  ancestors of HEAD; scanner-measured findings 1161 · reviewMarks 266), 26 deltas absorbed
  and deleted; commit `29918002e`. Check PASS 1.8 s (`swept: 2 commit(s) 1e153dc..2991800`);
  `tests/corpus-delta-check.test.ts` 43/43 (35 s); `findings-corpus.test.ts` 18/18.
  `bun scripts/local-gate.ts --skip-network --jobs 2 --no-bail` → **PASS, 17 step(s) in
  920 s** (root-suite + crate-suite-bun green). E13 + D7 recorded (`e805355e6`).
Evidence: docs/fix/1149-canary-platform-binaries/SPEC.md `## Log` E3–E13 · decisions D1–D7 ·
ledger OB-1..OB-9 verified, OB-10 planned (the review/close ladder).
Checks (leg 3): corpus-delta-check `--check` PASS (1.8 s) · `tests/corpus-delta-check.test.ts`
43/43 · `packages/agentic-workflow/test/findings-corpus.test.ts` 18/18 · `docs-generate
--check` PASS · `unit-doc validate` ok · `phase-lint` PASS 7/7 · `unit-lineage --branch
--stage plan` OK · `local-gate --skip-network --jobs 2 --no-bail` PASS 17/17 (920 s, wall
note names the slowest suites, never a red).
Gaps:
- Final review is owed: a fresh-context coherence review of the whole relay result against
  the charter + unit doc (review-change receipt), then the delivery ladder — push the
  branch, open the PR with `Closes #1149` and the unit doc as verification record, post the
  `/review-change` receipt at the PR head, record `Review: receipt current at <40-hex>[ · pr
  <url>]` in this baton, and run `runner relay check 1149-canary-platform-binaries` to PASS.
- `main` advanced 44 commits since this branch's merge-base (`2afaca33b`); the branch has
  not integrated it. A sibling branch `feat/1138-decision-profile-seam` compacted its own
  copy of the carrier at `907ce843e` (not merged to main); its base sha is not reachable
  from this branch, so this branch carries its own compaction (`29918002e`). A merge of
  main will re-measure the range from `1e153dc` — expected cost: the commits main lands
  after the merge base, and a re-freeze if the threshold re-fires.
Review: pending — the fresh-context coherence review leg (leg 4).
Blockers: none.
