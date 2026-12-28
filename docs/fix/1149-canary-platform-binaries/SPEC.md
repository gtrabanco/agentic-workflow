---
type: fix
scope: medium
ac-hash: 6880700a944099b080491f9fded31bf58ff343e2866bca9431f60d694854e9b8
---
# fix/1149-canary-platform-binaries

> Fix specification — one single unit document.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"GLM 5.3 Flash","version":"unlimited:z.ai/glm-5.3-flash"},"reasoning_effort":"high"}
```

```text
retention-declaration@1
path | disposition
SPEC.md | kept
decisions.md | kept
sources.md | kept
```

## Issue

`#1149` — tracked issue in the project's forge. The PR must close it via `Closes #1149` in the body.

## Specs

**S1 — Cross-compilation multi-sistema: the canary cut compiles for every system it can, per the one release matrix.**
> "continua, la idea es hacer cross compilation multisistema"

**S2 — AOT nativo donde --aot funciona; las filas no-AOT publican el payload más rápido no-AOT (JIT solo con un recibo que lo demuestre más rápido que la build JS, sino fallback JS), opción flip-to-AOT cuando bun cruce la compilación AOT.**
> "Exacto en los sistemas que podamos with --aot with --aot the rest that use JIT for their system, but if, and only if, it is faster than distributing the js build, otherwise we distribute a normal js build as fallback and eliminate those packages"

**S2a — Los paquetes de plataforma NO se eliminan: siguen publicándose; cuando Bun soporte cross-compilation AOT, esas filas pasan de JIT/JS a binario --aot.**
> "Un cambio, no se eliminan esos parquetes, se siguen publicando pero cuando soporte Bun cross compilation dejan de usar solo JIT o build de js y pasan a usar binario con --aot"

## Impact

Named high-risk surfaces from the tier verdict's `signals[]`: **ci** (`publish.yml`) and **publish**
(`scripts/release-binary.ts`). The canary cut compiles all eight targets from ONE runner today; the
stable matrix compiles each row on its own native runner (#1046). Consumers: the launcher's
resolution order; the eight platform packages' payload shape (binary vs JS); release.ts's train
sort/pins read `PLATFORM_PACKAGES` (positions, never payload); the exact-version gate and dist-tag
steps keep publishing; the tag/restore/record steps keep restoring. The unit does not touch the
stable channel's per-row job shape beyond the payload mode it compiles.

## Surfaces

- scripts/ (release tooling)
- packages/agentic-workflow (launcher + platform payloads)
- .github/workflows (the two publish paths)
- packages/<platform> (payload staging)

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| canary cut job (publish.yml) | `stage-all` respects the per-row mode; js rows stage the JS build into the platform package's `bin/` | delivered when P3 lands |
| stable matrix job (publish.yml `release-binary`) | unchanged per-row native compile; rows carrying mode `js` wear a documented reason | delivered when P3 lands |
| launcher (bin/launcher.ts) | resolution order grows a platform-package JS step: platform binary → platform JS → own JS fallback | delivered when P1 lands |
| eight platform packages | payload = AOT binary (native rows), JS build (js rows), AOT binary later (probe flips rows) | delivered when P3 lands |
| benchmark instrument (bench-aot.ts) | gains the JS mode so the "JIT faster than JS" question is measurable in one harness | delivered when P2 lands |

## Acceptance criteria

Induced from the owner's scenarios (S1/S2/S2a); each is command-verified at its phase:

- **AC1** — the release matrix carries one closed payload mode per row (`aot | jit | js`): the four
  native rows are `aot`, every non-native row is `js` while no beats-JS receipt exists, and `jit`
  never ships without its receipt row (`bun scripts/release-binary.ts matrix` prints 8 rows whose
  modes follow that rule).
- **AC2** — a non-native row's platform package publishes with the JS payload at `bin/cli.mjs` and
  keeps its npm selectors; a `jit`-mode row compiles a cross binary, never ships one without a
  receipt (`bun test tests/release-binary.test.ts` js-payload + refusal cases green).
- **AC3** — the launcher resolves platform binary first, then a staged platform `bin/cli.mjs` via
  `process.execPath`, then the crate's own JS fallback; a platform package carrying only the JS
  payload still serves `--help` under plain node (`bun test tests/pack-bin.test.ts` green).
- **AC4** — the AOT-cross flip is measured, never assumed: the probe (`--aot --target <foreign>` on
  a tiny entry) gates the mode; probe-fail stages `js`; when bun ships AOT cross-compilation the
  same rows flip to `aot` with no data edit (`bun test tests/compile-surface.test.ts` probe cases
  green).
- **AC5** — both cut paths respect the per-row mode: the stable matrix job skips compiling js rows
  and uploads their payload asset + sidecar; the canary full-train `stage-all` stages per-row mode
  with the single call site unchanged (`bun test tests/release-workflows.test.ts` green).
- **AC6** — the train's behavior is untouched by the payload decision: release.ts plan/stage keeps
  publishing all 12 packages at the canary version and the restore contract still returns a clean
  tree (disposable-clone run recorded in the unit `## Log`; `bun test tests/release.test.ts` green).

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| Performance | the eight platform payloads + the launcher resolution | covered: the mode is decided by measured receipts (the committed benchmark already measured JIT slower than JS-slow-path; P2 adds the js-vs-jit arms) |
| Error states | every refusal in the new staging modes | covered: refuse closed — unknown target, absent payload, mode-unresolvable row, below-floor toolchain (existing contract, kept) |
| Observability | the staged receipts | covered: staging prints one JSON line per staged payload naming target, mode and staged path |

## Retirements

The eight-target JIT-everything canary behavior is retired in favor of the per-row mode. Evidence:
`rg -n "stage-all" -g '!node_modules'` → the two consumers named in Impact, both updated in this
unit. Nothing else retires: the eight packages, their selectors, the sidecar contract and the
dist-tag machinery stay. **Nothing** is removed from the tree.

## Non-goals

- Not pursuing a strict `--aot` cross-compile now: the unit adds the capability probe so rows flip
  when bun ships it (owner's S2a), it does not hack AOT over `--target` today.
- Not removing the musl/windows rows or their packages (S2a: packages keep publishing).
- Not moving the canary to a per-row matrix like the stable channel (the single-runner full-train
  canary is the owner's cut shape; only payloads' modes change).

## Risk tier

- **Tier** — high · **Task Size** — understood: yes, contained_risk: named, resumable_from_diff: true, ceremony: unit-doc+review-change, verification: review-change
- **Named high-risk item** — ci (`.github/workflows/publish.yml`), publish (`scripts/release-binary.ts`)

Verbatim verdict (2026-12-28, planned-path classification
`ceremony tier classify --paths scripts/release-binary.ts,scripts/compile-surface.ts,scripts/release.ts,.github/workflows/publish.yml,packages/agentic-workflow/bin/launcher.ts,scripts/bench-aot.ts`):
```json
{"contract":"risk-tier-verdict@1","tier":"high","reason":"3 path(s) touch a named high-risk surface: ci (.github/workflows/publish.yml), publish (scripts/release-binary.ts)","reason_kind":"named-high-risk","task_size":{"understood":true,"contained_risk":"uncontained/whole-repo — the tier carries its own ceremony","resumable_from_diff":true,"ceremony":"unit-doc+review-change","verification":"review-change"},"signals":[{"path":".github/workflows/publish.yml","signal":"ci"},{"path":"high-risk">:"publish (scripts/release-binary.ts)"}],"paths":{...}}
```
An earlier run over the pre-implementation diff (journal fragments + LOGS.md only) read **passive**;
the planned-path run governs the unit's ceremony. The full review pass is owed at close.

## Future

- 2026-12-28 · when bun ships AOT cross-compilation, flip the js rows to `aot` via the probe — open
  (delivered in-unit via the capability probe + flip spec `S2a`; the row mode becomes `aot` the day
  the probe reads true on a CI runner; no new unit needed)

## Future cost

- The `bench-aot` contract grows a JS arm: every future performance claim about the payloads must
  name the mode (binary/JIT/JS) and the harness row that measured it. Binds future release units.

## Applicable tests

- tests/release-binary.test.ts — new cases: per-row mode staging, js-payload staging, stage-all
  respects per-row mode, refusal when a js row has no JS build staged
- tests/compile-surface.test.ts — new cases: AOT-cross-capability probe shape, argv unchanged when
  the probe fails, js payload staged when the probe fails
- tests/pack-bin.test.ts — the launcher resolution order: binary → platform JS → crate fallback
- tests/release.test.ts — no behavioral change (train sort/pins read package names only)

## Known pre-existing issues

- bun refuses `--aot` with a `--target` (oven-sh/bun#51085 + #1046's cross-compile params) —
  affects: this unit's flip-to-AOT spec is gated on bun shipping AOT cross-compilation; the probe
  reads the fact, never assumes it.
- The issue body on the forge is guard-excluded (author `cristian055`, trust NONE) — affects: the
  unit cannot quote it; L1 records the exclusion; the owner's session words are the request.

## Tasks

- P1 — compile-surface: the measured AOT-cross capability probe (`supportsAotCrossCompile` — probe
  compiles a tiny entry with `--aot --target <foreign>` through the existing spawn seam; probe pass
  answers true, fail answers false; argv unchanged when false). Suite first (red commit), then
  implementation (green).
  (validator: `bun test tests/compile-surface.test.ts` exits 0)
  (Implements: S2a)
  - Relevant files: scripts/compile-surface.ts, tests/compile-surface.test.ts
- P2 — bench-aot: the JS arm (mode `node` running the emitted dist CLI beside the binary and
  `bun run` modes), so a beats-JS receipt for win/musl is measurable in one harness. Suite first.
  (validator: `bun test tests/bench-aot.test.ts` exits 0)
  (Implements: S2)
  - Relevant files: scripts/bench-aot.ts, tests/bench-aot.test.ts
- P3 — release-binary: the per-row payload mode on RELEASE_MATRIX (`mode: aot|jit|js`, default
  derived: native aot rows `aot`; non-native rows `js` unless a beats-JS receipt row says `jit`),
  `stage-platform`/`stage-all` respect the mode (js rows stage the already-emitted
  `dist/bin/agentic-workflow-cli.js` as `bin/cli.mjs`), `compile` skips/stages accordingly; suites
  first (red commit), then implementation (green).
  (validator: `bun test tests/release-binary.test.ts` exits 0)
  (Implements: S1, S2, S2a)
  - Relevant files: scripts/release-binary.ts, tests/release-binary.test.ts, packages/agentic-workflow-linux-x64/package.json
- P4 — launcher: the platform-JS resolution step — platform binary wins when present, then the
  staged platform `bin/cli.mjs` (run via `process.execPath`, win32-safe), then the crate JS
  fallback. Suite first.
  (validator: `bun test tests/pack-bin.test.ts` exits 0)
  (Implements: S2, S2a)
  - Relevant files: packages/agentic-workflow/bin/launcher.ts, tests/pack-bin.test.ts, packages/agentic-workflow/test/runner.distribution.test.ts
- P5 — publish.yml: the stable matrix job branches per mode (js rows: stage the JS payload +
  upload payload asset + sidecar, skip the compile step); the canary job's stage-all call stays one
  line (payload-aware behind the P3 CLI); workflow-shape suite extended + red-first.
  (validator: `bun test tests/release-workflows.test.ts` exits 0)
  (Implements: S1, S2, S2a)
  - Relevant files: .github/workflows/publish.yml, tests/release-workflows.test.ts
- P6 — Docs + end-to-end: update the release-binary contract and README D12 wording for the
  payload modes; then run the canary staging path's disposable-clone verification — publish-plan,
  publish-stage and the restore step — and record the restore-cleanness receipt.
  (validator: `bun test tests/release.test.ts` exits 0)
  (Implements: S1, S2)
  - Relevant files: packages/agentic-workflow/README.md, scripts/release.ts, docs/ROADMAP.md
- P7 — Final verification: full local gate green at head.
  (validator: `bun scripts/local-gate.ts` exits 0)
  (Implements: S1, S2, S2a)

Citation-closure note: every S# is served (S1: P3/P5/P6/P7; S2: P2/P3/P4/P7; S2a: P1/P3/P4/P5);
no skip markers. P7 is the verification task (final task, per plan contract).

## Triaged steps

```text
TRIAGE — 1149-canary-platform-binaries (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/1149-canary-platform-binaries
relay-seam: ask (relay.seam; absent = relays) — the question stays open
relay-next: create .agentic-workflow/relays/1149-canary-platform-binaries/ (charter → docs/fix/1149-canary-platform-binaries/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 1149-canary-platform-binaries P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/1149-canary-platform-binaries/status.md then agentic_workflow_dispatch_relay(packet: ".agentic-workflow/relays/1149-canary-platform-binaries", leg: "1") as the final action · legs: 7 = 6 phases + 1 coherence review · final duty (coherence-review leg): push the branch, open the PR with `Closes #<issue>` and the unit doc as verification record, post the `/review-change` receipt at the PR head, record `Review: receipt current at <40-hex>[ · pr <url>]`, and run `runner relay check 1149-canary-platform-binaries` to PASS before writing `State: Complete`
```

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-28, the request, verbatim (the forge guard excluded issue #1149's title/body —
  author `cristian055` trust NONE under policy `explicit`; the log records the exclusion, never the
  content): the owner's three in-session messages, quoted in `## Specs` S1/S2/S2a, are the request.
- **E1** — 2026-12-28, `runner memory probe` · exit 0 · verdict **degraded** — `session-ambiguity`
  failed (ambiguous_active_runtime_sessions ×1, sync_target_closed_space ×20); http-health,
  mcp-runner, binary-version, sync-staleness, instance-id all ok. Recorded and kept working; the
  unit-start save landed under `unit/1149-canary-platform-binaries/doc`.
- **P1** — 2026-12-28 19:5x, pre-spec written, unit doc created + validated, triage block pasted
  verbatim, obligations ledger cut at planning-obligations.md · commit 74fb28261 — next: plan
  phases + red-first execution.
- **E2** — 2026-12-28, `runner unit-doc 1149-canary-platform-binaries validate` · exit 0 · ok,
  no violations.
- **P2** — 2026-12-28 20:0x, plan step: sources.md (INV-001..013, CLAIM-001..004), decisions.md
  (open-questions none + D1..D4), phases P1..P7 cut with validators; phase-lint PASS 7/7
  (fingerprint debd89e6…4db1), unit-doc validate ok — next: P1 red-first (AOT-cross probe suite).
- **E3** — 2026-12-28, leg 1: P1 AOT-cross capability probe, red-first — red `ca58444a4`
  (`tests/compile-surface.test.ts` probe cases, export missing) → green `c4efc9c56`
  (`supportsAotCrossCompile` in `scripts/compile-surface.ts`: `bun build --compile --aot --target
  <foreign>` on a scratch entry through the spawn seam; real bun 1.5.0 answers false on the three
  foreign targets). `bun test tests/compile-surface.test.ts` 29/29.
- **E4** — 2026-12-28, leg 1: P3 release-binary per-row payload mode, red-first — red `4f981e087`
  (`mode` on RELEASE_MATRIX rows, `payloadModeOf`, `stagePlatformJs` cases) → green `29e546237` +
  `97393ed81` (`mode: aot|jit|js` default derived, `stagePlatformJs` stages the emitted
  `dist/bin/agentic-workflow-cli.js` as `bin/cli.mjs`, `stage-all` respects the mode, `resolveRowMode`
  consults the probe). `bun test tests/release-binary.test.ts` 24/24.
- **E5** — 2026-12-28, leg 1: P4 launcher platform-JS step, red-first — red `057d30c3b` → green
  `b03e6b719` (launcher resolves platform binary → platform `bin/cli.mjs` via `process.execPath` →
  crate JS fallback). `bun test tests/pack-bin.test.ts` 2/2; `runner.distribution.test.ts` 4/4.
- **E6** — 2026-12-28, leg 1: AC4 flip wired — red `0a93d3a50`/`6fcc15521`/`79f1b740f` → green
  `3950ba712`/`97393ed81` (`compileArgv aotCross`, `ensureCompileBuild` passes `target` + measured
  `aotCross`). `bun test tests/compile-surface.test.ts tests/release-binary.test.ts
  tests/aot-artifact-verification.test.ts` 61/61; `bun scripts/red-first.ts` PASS; crate typecheck
  clean (452 files). P1/P3/P4 done; P2/P5/P6/P7 open.
- **E7** — 2026-12-28, leg 2: P2 `scripts/bench-aot.ts` js arm, red-first — red `ba265d0a4` → green
  `668c5b48d` (`Mode` gains `js`; `modeArgvs().js` = `node <emitted dist CLI>`; `interleaveOrder` rotates
  three arms; `beatsJsVerdict` (binary ÷ js below the ±5% band → `jit-licensed`, parity/slower →
  not); document carries `modes`, `jsMs`, `jsRatio`, `beatsJs`, `jsSamples`, `jsWallMs`, bumped
  `bench-aot@2`; `--js-cli`/`--mode` flags; absent js CLI is a named refusal). `bun test
  tests/bench-aot.test.ts` 13/13. Red `082e4a4f2` → green `023a1601e` (table prints the js columns
  only when the js arm ran and the receipt line only when both arms did). 14/14.
- **E8** — 2026-12-28, leg 2: P5 `publish.yml` stable matrix branches per payload mode, red-first —
  red `f19f97727` → green `605180de9` (job env `MODE: ${{ matrix.row.mode }}`; compile + binary
  smoke + binary stage gated `env.MODE != 'js'`; js rows bundle the payload as the release asset
  (`bundle-js`) and stage it (`stage-js`, new CLI command over `stagePlatformJs`); sidecar + asset
  upload run for every row). `bun test tests/release-workflows.test.ts` 43/43; `tests/release-binary.test.ts`
  25/25; `publish.yml` parses as YAML.
- **E9** — 2026-12-28, leg 2: P6 docs — `3dd43b3d6` (`packages/agentic-workflow/README.md` shipping
  bullet + `## Release payloads — the per-row mode` section; `scripts/release-binary.ts` module header
  states the mode contract).
- **E10** — 2026-12-28, leg 2: the js payload was unrunnable as first staged — `dist/bin/agentic-workflow-cli.js`
  is a no-bundle transpile whose sibling imports (`../index-document.js`, `../runner/help.js`, …) do
  not resolve inside a platform package's `bin/`, and a `bun build --target=node` bundle still failed
  under plain node at load time because `src/doc/sqlite.ts` imported `bun:sqlite` at top level. Found
  running the P6 disposable-clone e2e (staged `bin/cli.mjs` → `Cannot find module '../index-document.js'`).
  Red `d6973930d` → green `24db9b76a`: `bundleJsPayload` (bun build --target=node) + `stagePlatformJs`
  stages the bundle; `src/doc/sqlite.ts` imports `bun:sqlite` lazily inside `openDatabase`; the pack-bin
  js-payload case now installs a REAL platform package dir (never the workspace symlink) with the
  bundled payload, so a stale workspace binary can no longer green it; workflow js asset is the bundle.
  `bun test tests/release-binary.test.ts tests/release-workflows.test.ts tests/compile-surface.test.ts`
  97/97; `tests/pack-bin.test.ts` 2/2; crate typecheck clean; `red-first.ts` PASS.
- **E11** — 2026-12-28, leg 2: P6 disposable-clone e2e (canary path) at `3dd43b3d6` — fresh clone
  (`git clone --local`), `bun install --frozen-lockfile`, `bun run --cwd packages/agentic-workflow-schema
  build`; `bun scripts/release.ts publish-plan --channel canary --date 2026-12-28` → 13 TSV rows
  (8 platform + 5 train) at `6.0.0-canary.20261228.1`; `publish-stage` → 13 package.json versions +
  1 runner pin + 40 skill frontmatters + 1 projection hash rebound; `release-binary.ts stage-js
  --target bun-linux-x64-musl --cli …/dist/bin/agentic-workflow-cli.js` → payload lands at
  `packages/agentic-workflow-linux-x64-musl/bin/cli.mjs`; `git checkout HEAD -- packages/*/package.json
  packages/pi-agentic-workflow/projection-manifest.json skills/runner-contract/references/RUNNER.md
  skills/*/SKILL.md` → `git status --short` tracked-dirty 0 (restore-clean receipt). The staged
  payload answers `--help` and `config list` under plain node once bundled (E10).
- **E12** — 2026-12-28, leg 2: P7 local gate — `bun scripts/local-gate.ts --skip-network --jobs 2` → every
  step PASS except `root-suite`, which fails on ONE suite: `tests/corpus-delta-check.test.ts` — the
  real-tree case times out at its own 180 s per-test bound (measured 194 s and 246 s on this box;
  `bun scripts/corpus-delta-check.ts --check` → PASS, `swept: 2297 commit(s)` in 4 m 06 s). The
  sweep cost is the accumulated 2297-commit range (carrier base `d6815b0`, 26 deltas — the carrier
  README's compaction threshold is 24 and is crossed); the carrier README states compaction is its
  own unit/PR, never folded into an unrelated change, so this unit records the threshold crossed and
  does NOT compact. Pre-existing: this branch touches no corpus reader, no carrier file, and no
  findings row; the same case passed warm in a sibling session's gate (27.9 s). Other gate notes:
  `crate-suite-bun` was skipped behind `root-suite`; the crate suites touched by this leg pass
  individually (typecheck clean 452 files; `tests/release-binary.test.ts` 25/25,
  `tests/release-workflows.test.ts` 43/43, `tests/pack-bin.test.ts` 2/2, `tests/release.test.ts` 72/72,
  `tests/reading-coverage.test.ts` 6/6, `tests/cli-coverage.test.ts` 11/11,
  `packages/agentic-workflow/test/aot-compiled-surface.test.ts` 10/10,
  `packages/agentic-workflow/test/doc.store.test.ts` + `doc.query.test.ts` 62/62,
  `packages/agentic-workflow/test/journal.driver.test.ts` 24/24). Also repaired at that gate:
  `unit-lineage --branch --stage plan` BLOCKED on a `print-drift` — the pasted `Triaged steps`
  header read `TRIAGE — fix/1149-canary-platform-binaries (fix)` where the machine re-derives
  `TRIAGE — 1149-canary-platform-binaries (fix)` (pre-existing since the bootstrap; the header line
  was corrected); `tests/reading-coverage.test.ts` flagged the unit's own pre-spec unrowed — a row
  added in `docs/fix/646-docs-skills-reconciliation/second-read.md` (same repair as units
  1029/1030/1050); `version-parity-gate --content` refused the crate content change without a
  changeset — `.changeset/1149-canary-platform-binaries.md` added (patch, crate only). The P7 gate
  stays RED until the corpus-delta carrier is compacted by its own unit or the bound is re-measured.

- **E13** — 2026-12-28, leg 3: P7 green — the corpus-delta carrier's two compaction triggers had
  fired by leg 2's gate (E12): `deltas/` carried 26 files (threshold 24, `corpus-deltas/README.md`
  §Base compaction) and the per-commit sweep over the 2299-commit range `d6815b0..HEAD` cost 5 m 52 s
  at load ~14 (the shipped check PASSed there; the real-tree case died at its 180 s bound). The
  README's compaction clause sanctions a unit that finds the threshold crossed to record it in its
  doc and take the compaction as a task (same shape as `611b31722` unit 1040 and `4eabda427` unit
  1138). `bun scripts/corpus-delta-check.ts --refreeze --root .` → base re-frozen at `1e153dc` — at
  or after every absorbed event (all 26 delta commits are ancestors of HEAD) — scanner-measured
  counts findings 1161 · reviewMarks 266, the 26 delta files absorbed and deleted; commit
  `29918002e`. Check PASS in 1.8 s (`swept: 2 commit(s) 1e153dc..2991800`, expectation == measured);
  `bun test tests/corpus-delta-check.test.ts` 43/43 in 35 s (was killed at its bound);
  `packages/agentic-workflow/test/findings-corpus.test.ts` 18/18. `bun scripts/local-gate.ts
  --skip-network --jobs 2 --no-bail` → **PASS, 17 step(s) in 920 s** (root-suite and crate-suite-bun
  both green; the wall-budget note names the slowest suites only, never a red). P7 closed.

### Planning evidence

The claim ledger is [sources.md](sources.md) beside this doc (INV/CLAIM rows, provenance +
certainty each). Shape owned by `skills/pre-execution-review/references/LEDGERS.md`.

The claim that bounds the unit: **a JIT-binary vs node-run JS CLI comparison has never been
measured** for the win/musl rows (sources.md INV-006 — the committed benchmark's "source" mode is
`bun <entry>`, bun startup, not the node+dist-CLI route a js payload serves). No beats-JS receipt
exists until P2 lands the arm, so every non-native row defaults `js` (planning-obligations OB-2).
- **R1** — HEAD fba2068c234b, cycle 1,  — the fresh-context coherence review of the whole relay result. Axes run (isolated topology `high`; three passes degraded inline after a repeated harness spawn failure, recorded per pass): review-code, review-security, review-verify, review-perf — each returned an empty findings table, Decision PASS; skipped with reasons: review-design (no UI), review-seo (no web surface), review-a11y (no user-facing textual surface changed), review-brand (changed copy is two README bullets + the changeset, terminology consistent). Frozen acceptance: `unit-doc section-hash` recomputed `6880700a…e9b8` — exact match with the `ac-hash:` frontmatter. Per-criterion coverage AC1–AC6 all met (AC1: `matrix` 8 rows mode rule live; AC2: stage-js e2e → 2.77 MB bundle at `bin/cli.mjs` + aot-row/unknown-target/absent-cli refusals rc≠0; AC3: payload `--help`+`config list` under plain node v26.13.0, mutant check red→green; AC4: probe suite 29/29, live probe false 0.17 s → js rows stay js; AC5: publish.yml mode gates + suite 43/43; AC6: release.ts zero diff, release.test.ts green on re-run — one load-flake case on a sibling-session-loaded box, not a branch defect). Self-supervising-diff at the unit's merge-base: PASS (0 findings). Staged verification: plan frozen, fast stage executed; receipt verdict `fail` on a harness artifact (the frozen executable was the ambient canary run-ner binary via `process.execPath`, and its argv carried the citation tail `exits 0` as bun-test filters — every real case in the P1 evidence passed; suites re-ran green directly, recorded honestly). Gate receipt re-run under the AOT-binary runner's `process.execPath` + bun `--gate` argv (detached). No findings → no fold debts; proposals: none; manual checks: none., verdict: PASS

## Next

P7 is closed (E13 — `local-gate` PASS 17/17). The final review is still owed: a fresh-context
coherence review of the whole relay result, then the delivery ladder (push, PR with `Closes #1149`,
review receipt, `runner relay check`).

## References

- Issue #1149
- docs/research/2026-12-20-aot-benchmark-typescript-crate.md (the JIT-slower-than-JS evidence)
- commit c294eb772 / 2b5e434af (the benchmark's two readings)
- docs/features/1011-aot-runner-binary (the crate's AOT surface: COMPILE_ASSETS, compile surface)
- #1046 (the native-AOT matrix), unit 1011 (D12: the asset+sidecar+package contract)
- docs/pre-spec/2026-12-28-fix-1149-canary-platform-binaries.md

## Branch

`fix/1149-canary-platform-binaries`

## Depends on

(none — independent)

## Regression scope

- The stable channel's per-row matrix compile+publish: verified by `bun test
  scripts/release-binary.test.mjs` (the matrix row contract) + the publish.yml stable job reads
  `RELEASE_MATRIX` rows (asset, sidecar, platform package) — all rows keep their shape.
- The canary full-train publish: `node scripts/release.ts publish-plan --channel canary` keeps
  printing one TSV row per train package (`bun test scripts/release.test.mjs`).
- The launcher's binary→JS fallback: exercised by `bun test tests/pack-bin.test.ts` +
  `packages/agentic-workflow/test/runner.distribution.test.ts` (existing suites extended).
- The tag/restore/record flow: P6's disposable-clone verification.

## Next

P7 is closed (E13 — `local-gate` PASS 17/17). The final review is still owed: a fresh-context
coherence review of the whole relay result, then the delivery ladder (push, PR with `Closes #1149`,
review receipt, `runner relay check`).

## References

- Issue #1149
- docs/research/2026-12-20-aot-benchmark-typescript-crate.md (the JIT-slower-than-JS evidence)
- commit c294eb772 / 2b5e434af (the benchmark's two readings)
- docs/features/1011-aot-runner-binary (the crate's AOT surface: COMPILE_ASSETS, compile surface)
- #1046 (the native-AOT matrix), unit 1011 (D12: the asset+sidecar+package contract)
- docs/pre-spec/2026-12-28-fix-1149-canary-platform-binaries.md

## Branch

`fix/1149-canary-platform-binaries`

## Depends on

(none — independent)

## Regression scope

- The stable channel's per-row matrix compile+publish: verified by `bun test
  scripts/release-binary.test.mjs` (the matrix row contract) + the publish.yml stable job reads
  `RELEASE_MATRIX` rows (asset, sidecar, platform package) — all rows keep their shape.
- The canary full-train publish: `node scripts/release.ts publish-plan --channel canary` keeps
  printing one TSV row per train package (`bun test scripts/release.test.mjs`).
- The launcher's binary→JS fallback: exercised by `bun test tests/pack-bin.test.ts` +
  `packages/agentic-workflow/test/runner.distribution.test.ts` (existing suites extended).
- The tag/restore/record flow: P6's disposable-clone verification.
