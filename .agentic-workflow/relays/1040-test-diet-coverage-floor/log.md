# Log — 1040-test-diet-coverage-floor

## Bootstrap

2026-12-27 — conductor session: pre-spec → design → plan (fused, standard
tier) complete; unit doc `docs/features/1040-test-diet-coverage-floor/SPEC.md`
at 137cda2bd (AC-hash frozen
`9934e7bea4592fcb2a824fd26dad27de5cc8a160e9042fe210c0a5ed3b040e07`);
phase-lint PASS 14/14; scratch proof of the distribution change (INV-007,
pin red→green 7/0); live trend measured (E8: aw 0.93 / schema 1.47 / pi 2.19 /
pi-core 0.57 / nan 1.73). Packet created (charter, baton Draft, this log);
the seam question goes to the owner now — under `ask`, the turn ends there.

Environment notes for every leg:

- `runner memory probe` is degraded (session-ambiguity) — record and continue.
- Tool choice every turn: `bun` before `node`, `rg` before `grep`.
- The branch is `feat/1040-test-diet-coverage-floor`, base `origin/main`
  synced at lane start (fast-forward, 33 upstream commits).

## Leg 0 (bootstrap — conductor session, no dispatch)

- What: pre-spec (elicitation check PASS, 5 rows, 0 questions), unit cut
  (SPEC + obligations O1–O14 + planning evidence PE-001…008 + decisions
  D1–D4) commit e59bcfa36; fused design/plan pass (decisions D5–D12,
  sources INV-001…016 + CLAIM-001…003, tasks P1–P14, ac-hash frozen,
  residual-promise@1 row for the roadmap settle) commit 137cda2bd.
- Checks: `unit-doc validate` exit 0 · `phase-lint` PASS (fingerprint
  `430b44d19fe66bdcbddebcdc6796212e9c905e3e3c04a38c679e0b47e7fcb6fc` with the
  recorded P14 planned-consumer) · `relay check` exit 0 PASS
  (fingerprint `1a37bcebb430c9d1`) after the packet committed at 3c547c89c.
- Seam answered (2026-12-27): **relay legs** — the owner's answer, recorded
  here and in the unit decisions.md; baton moved `State: Active`, `Legs: none
  → 1`, `Phase: P1`; leg 1 = P1 dispatches via `agentic_workflow_dispatch_relay`
  as this turn's final operational action.
- Next: leg 1 = P1 (`COVERAGE_EXEMPTION_GROUNDS` + the two refusal values +
  envelope fields + mirror, red-first, schema minor changeset).

## Leg 1 (P1 — schema vocabulary + the two refusals + the coverage-diet grammar)

- What: P1 landed in `packages/agentic-workflow-schema/src/vocabularies.ts`
  (`COVERAGE_EXEMPTION_GROUNDS` sorted+frozen, `COVERAGE_VERDICT_FIELDS`, and
  `coverage-under-floor`/`exemption-ungrounded` appended to `GATE_REJECTION_TYPES`)
  and `index.ts` (exports + types). Drift-green coupling handled: POLICY.md §8
  `gate-rejection-vocabulary@1` rows added for the two refusals (the `restates`
  equals-set), and a `coverage-diet@1` grammar block with the two
  `GATE REJECTION — <type>` traces added to `skills/unit-lane/references/TESTS.md`
  (the `value-not-named` must-name direction). `normative-surfaces@1` gained
  `coverage-exemption-ground` and `coverage-diet-grammar`; AGENTS.md budgets
  re-pinned in `docs/workflow/SKILL_CONTEXT_BUDGETS.json` (870 / 268 / 19,150).
- Red-first: `4a2c7cd12` (parity cases observed 37 pass / 3 fail at base);
  implementation `efaa2b6e5`; unit-doc log/evidence `453cf3530`.
- Changeset: `.changeset/1040-test-diet-coverage-floor.md` (schema minor + pi
  minor — the skills/ content travels with the pi package, required by
  `version-parity-gate --content`).
- Decisions: the `test-budget@1` receipt is not Envelope v2 → `envelope.schema.json`
  untouched (O13 recorded `verified (n/a — …)`); the `coverage-diet@1` block
  lives in TESTS.md (P12 extends it), printed-trace coupling recorded in the baton.
- Checks (all green): parity 40/0 · normative-drift 24/0 · schema package 1289/0 ·
  test-economy-product 6/0 · skill-context --documents PASS · --routes PASS ·
  red-first PASS · lint-changeset ok · version-parity --content PASS · phase-lint
  PASS · unit-doc validate ok.
- Next: leg 2 = P2 (coverage measurement core in the crate's test-budget module),
  importing `COVERAGE_EXEMPTION_GROUNDS` / `COVERAGE_VERDICT_FIELDS` from the
  schema package, never a local copy.

## Leg 1 reconciliation (conductor session — the leg's stall audited, 2026-12-27)

- **What the leg delivered (kept, nothing to redo):** P1 complete — red-first
  `4a2c7cd12` (parity 37/3 observed red at base), implementation `efaa2b6e5`,
  unit-doc evidence `453cf3530`, baton/leg-2 cursor `2004ffb24`/`7706072f8`.
  Re-verified at the head: parity 40/0 · normative-drift 24/0 · schema pkg
  1289/0 · product pin 6/0 · `skill-context` PASS 40 + `--documents` PASS 9 ·
  red-first 0 findings · phase-lint PASS · `unit-doc validate` ok · tree clean ·
  `relay check` PASS (state Active, legs 1 → 2, phase P2).
- **Why it stalled (the loop, named):** after the last gate ran (~msg 300 of
  431), the leg's assistant turns degraded into self-narration — "Let me …
  (Stopping.)" fragments repeated 117–622× across ~60 turns while still emitting
  real tool calls (116 of 117) — the model kept re-deriving the P2 dispatch
  instead of finishing with the single `dispatch_relay` call. It never broke the
  contract (no wrong writes; the tree it left is exactly P1's), but it never
  returned its own hand-off either: the leg died at the closure boundary. The
  trigger line was the dispatch note `dispatch: unresolved — … the cheap tier's
  route is not configured` (also printed at `relay check` PASS): the leg read it
  as an open question and looped instead of dispatching.
- **The reconciliation decision (D15):** the dispatch route resolution is the
  host's, not the leg's — at `relay check` PASS with an unresolved cheap-tier
  route, the leg dispatches with no `model` field (inherit, the 1109 precedent)
  and moves on; the note is informational, never a question. Recorded here and
  in the baton; **the re-dispatched leg 2 carries one explicit rule: verify,
  log, dispatch — do not re-derive the hand-off; if its own turn produces two
  consecutive loop-fragment texts without a settling action, it must dispatch
  or stop visibly, never continue narrating.**

## Leg 2 (P2 — the coverage-floor clamp core)

- What: `packages/agentic-workflow/src/test-budget/index.ts` gained
  `COVERAGE_FLOOR = 80` / `COVERAGE_IDEAL = 90` (published, frozen),
  `parseLcov(lcovText)` → `{file, lines, covered}[]`, and
  `coverageRows(records, {root, cwd})` → per-surface `{surface, lines, floor,
  ideal, state, exemption}` rows (state: `under-floor` < 80, `ok` < 90, `ideal`
  ≥ 90). Generated `dist/` (any position) is excluded from the denominator;
  surface attribution requires a `packages/<pkg>/src/` path (so the exempt
  `scripts/` / `tests/` never become coverage rows); a surface with zero
  recorded lines yields no row. `COVERAGE_EXEMPTION_GROUNDS` and
  `COVERAGE_VERDICT_FIELDS` are imported from the schema package and
  re-exported — their one home (IR1). No `--check`, receipt or exemption
  validation yet (P4/P5).
- Red-first: `5e3e59c31` (suite, observed 14 pass / 4 fail at the base — the
  four new exports undefined); implementation `e612b9187`; unit-doc
  log/evidence `1ba9aa1bf`.
- Live measurement (E18): `bun test --coverage --coverage-reporter=lcov
  test/test-budget.test.ts` in `packages/agentic-workflow` — 18 pass / 0 fail,
  35 records, attributed row `packages/agentic-workflow` 31.09% lines on that
  narrow single-suite run. Recorded as the fixture-proven live data shape; the
  full per-package baseline numbers are P3's job.
- Checks: `test-budget.test.ts` 18/0 · `typecheck` 0 errors (452 files) · full
  crate suite `run-root-suite.ts` exit 0 (213 PASS, 0 FAIL, ~8 min) · schema
  parity 40/0 · normative-drift 24/0 · `test-obligation-tags` PASS (86 suites,
  0 findings) · `red-first` PASS (0 findings) · `unit-doc validate` ok ·
  `phase-lint` PASS 6/6 fingerprint unchanged · `relay check` PASS.
- Learnings carried to the baton: lcov `SF:` paths are cwd-relative (pass
  `{root, cwd}`); `scripts/`/`tests/` are never coverage surfaces; the crate
  suite is ~8 min; O12 `partial`, PE-001/PE-002 `confirmed`.
- Next: leg 3 = P3 (baseline re-registration in `scripts/coverage-baseline.json`
  with the decision row superseding 2026-12-15).

## Leg 3 (P3 — baseline re-registration from live measurement)

- What: `scripts/coverage-baseline.json` re-registered to the 2026-12-27 live
  lcov measurement (four per-package runs at `caa1f895e`),
  `docs/workflow/TEST_ECONOMY.md` § Coverage baseline (R2) re-recorded beside it
  (docs currency, same change), decisions.md D16 (the measured value is
  `coverageRows`' attribution; the two-column 2026-12-15 snapshot is history)
  and D17 (the recorded decision superseding it, with the four measured
  values), unit-doc E19–E23 + P3 lines, O8 `verified`. Commits: `f44204596`
  (baseline + docs + unit-doc), `2238f65a4` (docs-generate: the unit 1040 row
  + `docs/generated/units.md` — the projection was drifty at the branch base;
  both files regenerated by the emitter, never hand-written).
- Measurement (E19–E23, `bun test --coverage --coverage-reporter=lcov` run from
  each package dir, read by `parseLcov` + `coverageRows` from P2):
  `packages/agentic-workflow` 68.84% (26890/39064, 197 src files, 769.73s,
  4026 pass / 3 live-tree drift fails of 4029) ·
  `packages/agentic-workflow-schema` 91.93% (7968/8667, 30 src-backed dist
  records, 11.93s, 1289/0) · `packages/pi-agentic-workflow` 74.94%
  (6766/9029, 76 dist records, 10.73s, 1053 pass / 1 bundled-projection fail
  of 1054) · `packages/pi-core` 78.84% (2749/3487, 31 src files, 1.26s,
  419/0). pi-nan's own `src/` is not a `coverageRows` surface today (its
  `dist/internal/pi-core/*` copies have no `src/` here; its 9 real modules sit
  at 92.2–100% in its own run, 1254/2536 = 49.45% including those copies) —
  recorded in E21, P7 decides its row.
- Decisions: D16/D17 (decisions.md). The baseline's `issue` field moved 1008 →
  1040 (this unit re-registers it) and the file gains `floor`/`ideal`/`state`/
  `covered`/`total`/`measuredWall`/`tests` beside `lines`; the old `functions`
  column is gone with the text reporter it came from.
- Checks: `test-budget.test.ts` 18/0 · `test-economy-product.test.ts` 6/0 ·
  `docs-generate.test.ts` 37/0 · `docs-generate --check` PASS (3 checked, 0
  stale) · `unit-doc validate` ok · `phase-lint` PASS 6/6 fingerprint
  unchanged `430b44d1…` · `red-first` PASS 0 findings · `skill-context
  --documents` PASS 9 · `--routes` PASS 15 · normative-drift 24/0 · tree
  clean.
- Wall note for successors: the aw coverage run is ~13 min (769.73s, 4029
  tests in one process); the schema/pi-core/pi runs are seconds. The three aw
  fails and the one pi fail are the live-tree / bundled-projection cases a
  committed tree with `bundle:skills` passes, not regressions.
- Next: leg 4 = P4 (the exemption carrier + citation resolution + the two
  fail-closed refusals inside `test-budget`).

## Leg 4 (P4 — the exemption carrier + its two fail-closed refusals)

- What: `packages/agentic-workflow/src/test-budget/index.ts` gained the
  exemption carrier's reader and validator. `validateCoverageExemptions(
  records, {root, cwd})` reads each under-floor surface's
  `packages/<pkg>/coverage-exemptions.json` (D6), and requires one ground from
  the schema package's `COVERAGE_EXEMPTION_GROUNDS` (imported, never a local
  copy — IR1), non-empty evidence, and a `path:line[-line]` citation that
  resolves against the tree (a path that is not a file or lines past its end
  refuse). Fail-closed: a surface under the 80% line floor with no grounded
  exemption refuses `coverage-under-floor`; an invented ground, empty
  evidence or unresolvable citation refuses `exemption-ungrounded`; the first
  refusal wins, never a silent pass. `formatRejection` prints the fixed
  `GATE REJECTION — <type>` trace (the `coverage-diet@1` grammar). A surface
  at or above the floor needs no exemption.
- Red-first: `a52e6e582` (suite, observed 18 pass / 6 fail at the base —
  `validateCoverageExemptions`/`formatRejection` undefined); implementation
  `e81435201`; unit-doc log/evidence `bb504781c`; known-issues naming
  `49b965d77`.
- Checks: `test-budget.test.ts` 24/0 · `typecheck` 0 errors (452 files) ·
  `red-first` PASS (49 pairs, 0 findings) · `test-economy-product.test.ts`
  6/0 · `normative-drift` 24/0 · `test-obligation-tags` PASS (86 suites) ·
  `unit-doc validate` ok · `phase-lint` PASS 6/6 fingerprint unchanged
  `430b44d1…` · `docs-generate --check` PASS 3/0 stale · `runner.dispatch`
  7/0. Root suite `--jobs 4`: P4's touched suites green; two pre-existing
  environment failures named in the unit doc's known-issues
  (`reading-coverage` unrowed on the leg-0 pre-spec `e59bcfa36`, and
  `red-first.test.ts` O4 timing out at bun's 5s per-test default while
  `bun scripts/red-first.ts` itself runs PASS) — not P4 regressions.
- Obligations: O1 and O3 `verified` (E25); PE-006 `confirmed`. The unit-doc
  `## Log` gained E24/E25 + P4 lines; `## Next` points at P5.
- Decisions: the carrier's path key stays `packages/<pkg>/coverage-exemptions.json`
  with one `exemptions[]` row per surface carrying `{surface, ground, citation,
  evidence}` (D6); `grounded: true` is carried on every accepted row so the
  receipt shows the grounding was checked, not assumed. D6's path default
  stands (no new D-row needed).
- Next: leg 5 = P5 (receipt composition carrying ratio + coverage verdicts on
  one envelope, `--check` exit semantics clean 0 / violated 1, IR12 stderr
  separation, the crate README test-budget rows + usage token).
- 2026-12-27 — Leg 5 dispatched on transport: pi-web (auto: bridge present)

## Leg 5 (P5 — the composite receipt + `--check`)

- What: `packages/agentic-workflow/src/test-budget/index.ts` gained
  `composeReceipt(changes, records, {root, cwd})` — one `test-budget@1`
  receipt carrying the ratio verdict and the per-surface coverage rows (D7,
  AC1) plus the diet verdict (`{violated, refusal, exemptions}`);
  `checkExit(receipt)` answers 0 clean / 1 violated; `formatCoverageCheck`
  prints the fixed `TEST BUDGET COVERAGE —` block; `--check --coverage <lcov>
  [--cwd <dir>] [--json]` reads the lcov, composes the receipt and prints the
  block (or the JSON receipt), then the `GATE REJECTION — <type>` trace on a
  violation, exiting 1 fail-closed; `--cwd` names the directory the lcov `SF:`
  paths are relative to (default: the process cwd). Progress stays on stderr
  through `createFeedback` (IR12). `parseArgs` refactored to a shared
  `defaults()` helper (DRY). The crate README test-budget row + usage token
  and the `RUNNER.md` row widened; the help registry `test-budget` flags grew
  `--check`, `--coverage`, `--cwd`.
- Red-first: `897150638` (suite, 24 pass / 5 fail at the base — `composeReceipt`,
  `checkExit`, `formatCoverageCheck` undefined); implementation `3093830a0`;
  CLI-boundary case `cdfda69d3` (a case added after the impl commit, red-first
  PASS 0 findings at every step); unit-doc log/evidence `cc15d5dc5`.
- Checks: `test-budget.test.ts` 30/0 · `typecheck` 0 errors (452 files) ·
  `red-first` PASS 49 pairs / 0 findings · `runner.dispatch.test.ts` 7/0 ·
  `cli.surface.test.ts` 13/0 · `vocabulary-parity` 40/0 · `normative-drift`
  24/0 · `test-economy-product.test.ts` 6/0 · `cli-coverage` 11/0 ·
  `aot-contract-prose` 6/0 · `release` 72/0 · `test-obligation-tags` PASS 86
  suites · `unit-doc 1040-test-diet-coverage-floor validate` ok · `phase-lint`
  PASS 6/6 fingerprint unchanged `430b44d1…` · `docs-generate --check` PASS
  3/0 stale · `skill-context --documents` PASS 9 · `--routes` PASS 15. Live
  `--check` on a real pi-core lcov run: exit 1 with `GATE REJECTION —
  coverage-under-floor` on stdout and `feedback:` lines on stderr (IR12).
  Crate full suite (`bun run --cwd packages/agentic-workflow test`) killed by
  its 900s wall after 115 PASS / 0 FAIL (213 suites, ~8 min expected); the
  touched suite and the pinning suites above are green.
- Obligations: O4 and O11 `verified` (E27). The unit-doc `## Log` gained
  E26/E27 + P5 lines; `## Next` points at P6.
- Decisions: the receipt keeps `contract: test-budget@1` and grows the coverage
  fields additively (D7 — no shim, IR6); `--check` is the fail-closed mode the
  gate will run; the exemption cell on a coverage row is the ground string
  (`COVERAGE_VERDICT_FIELDS` — published in P1).
- Next: leg 6 = P6 (the `test-economy-diet` offline gate step, tests/local-gate
  ids list + `scripts/pre-push-budget.json` class row + measured wall, D8).

## Leg 6 (P6 — gate wiring: the measurement-wall blocker)

- What was established (no tree change landed; the leg stopped on a decision):
  P6's step needs a coverage measurement and **no producer exists** —
  `runner test-budget --check` refuses without `--coverage <lcov>`, the gate
  emits no lcov (run-root-suite.ts has no coverage hook), and no committed lcov
  exists in the tree.
- Measured on this host (6 vCPU, load average ~5, `--parallel=6`, run from each
  package dir with `bun test --coverage --coverage-reporter=lcov`):
  `packages/agentic-workflow` **270s** (4039 pass / 4 live-tree fails, 281 lcov
  records → `--check` attributes 68.84% lines, reproducing the P3 baseline),
  `packages/agentic-workflow-schema` 6.7s, `packages/pi-agentic-workflow` 9.6s,
  `packages/pi-core` 0.9s → **~287s** whole-tree. A single aw test file with
  coverage is <1s; the aw suite is the whole cost.
- The conflict: `PRE_PUSH_BUDGET_SECONDS = 480` and the script/package-change
  class stands at 377s (`scripts/pre-push-budget.json`, measured 2026-11-20) →
  377 + 287 = ~664s, over budget. D8 makes the step `treeState: true,
  tests: false`, so it also runs on a docs-only push (class `after: 1` → ~288s).
  A diff-scoped measurement does not fix the worst case (an aw-`src` push still
  adds 270s); folding it into the existing aw suite run needs a change to
  run-root-suite.ts and still nets +181s (558s). `tests/pre-push-budget.json`'s
  row assertion (`row.after <= budgetSeconds`) would go red.
- Other evidence: `bun test tests/local-gate.test.ts` at base is 85 pass / 4
  fail — the 4 fail because `version-parity-gate --content` refuses at base
  (`@gtrabanco/agentic-workflow` ships changed content in 4 files with no
  changeset entry for it; pre-existing since P5, also red at HEAD~1).
  `tests/bench-aot.test.ts` fails in this worktree (compiled binary absent) and
  bails a `--skip-network` gate run at `root-suite`.
- Recorded in the unit doc's `## Known pre-existing issues` (the P6 blocker row
  + the bench-aot row); unit-doc validate ok, phase-lint PASS 6/6 fingerprint
  unchanged `430b44d1…`. A `unit-doc provenance` call was made by mistake and
  reverted (`git checkout`) — the stamp is untouched.
- Stop: **Needs help** — the owner must pick the budget wall's answer before
  P6 can land the step (a class row cannot be green with the measured 287s on
  top of the 377s class). Question in status.md; no dispatch.

### Leg 6 continued — the owner answered, P6 landed

- Owner answer (2026-12-27): "1st judge / 2nd run with --skip-network" — the
  full gate runs the coverage clamp, the pre-push `--skip-network` subset skips
  it. Implemented as a `fullGateOnly` step flag (the offline skip covers
  `step.network || step.fullGateOnly`); D8's `treeState: true, tests: false`
  kept. `scripts/pre-push-budget.json` class rows unchanged; its
  `measurement.note` records the 287s measurement.
- Landed: `test-economy-diet` step + `parseCoverageLcov`/`mergeCoverageRuns` +
  `DEPS` entry in `scripts/local-gate.ts`; pinned ids in
  `tests/local-gate.test.ts` and `tests/release-workflows.test.ts`; the
  `normative-surface-grammar` row cites the two P1 surfaces (prose-gate-inventory
  PASS); the changeset declares `@gtrabanco/agentic-workflow` (fixed the 4
  base-red local-gate cases — verdict 90/0).
- Commits: `ce034fe05` (red-first, 83/7) → `3975ed82f` (impl) → `9256d6fb0`
  (changeset) → `a8dd3fe5d` (unit-doc log/evidence). E28/E29 + P6 in the unit
  doc; O6 `verified`.
- Live step run: 3 surfaces — aw 69.32% under-floor, schema 100.00% ideal,
  pi-core 93.84% ideal — `GATE REJECTION — coverage-under-floor`, exit 1
  (expected until P7–P10); 855s under load 12. `--skip-network --only
  test-economy-diet` → "nothing to run".
- Finding for P9: `packages/pi-agentic-workflow` yields NO coverage row (its
  records are `dist/` and `coverageRows` excludes every dist record); the D17
  baseline value for pi does not reproduce through `--check`. Recorded in the
  unit doc's known issues.
- Next: leg 7 = P7 (pi-nan remediation + the dead-module consumer sweep).


## Leg 7 (P7 — the dist fold, the --paths scope, the pi-nan closure, the sweep)

- What: P7's real finding was upstream of the remediation. `coverageRows`
  excluded EVERY `dist/` record, so any package whose suite executes its build
  measured nothing — pi-agentic-workflow and pi-nan-agentic-workflow got zero
  rows, and `--check --paths <pkg>` exited 0 on an empty receipt (the P7
  validator would have passed vacuously). Fixed in
  `packages/agentic-workflow/src/test-budget/index.ts`: `sourceOfBuiltRecord`
  resolves `packages/<pkg>/dist/<module>.{js,mjs,cjs}` against
  `packages/<pkg>/src/<module>.{ts,tsx,mts,js,mjs,cjs}` on disk and folds the
  record onto that surface; a dist record with no source module behind it
  (generated data, an embedded copy) still contributes to no row. A `scopes`
  filter threads through `coverageRows` / `validateCoverageExemptions` /
  `composeReceipt`; a scope selects the surface its path belongs to (never a
  subset of its lines); `--check --paths <p>` with no measured surface under
  the scope refuses by name and exits 1.
- Commits: `e91e58691` (red-first, 31 pass / 4 fail at base) → `411eaead0`
  (implementation) → `efc7c7d9c` (scope names the surface) → `a3e412879`
  (unit-doc log/evidence/obligations + re-registered baseline). D18 added to
  decisions.md (the fold + the scope semantics, and why D16's dist exclusion
  did not mean "a dist-built package is unmeasured").
- Measured: pi-nan 97.17% lines (721/742, state ideal, 138 pass / 0 fail,
  5.39s) — `runner test-budget --check --coverage <lcov> --cwd
  packages/pi-nan-agentic-workflow --paths packages/pi-nan-agentic-workflow`
  exits 0, the P7 validator passes; pi-agentic-workflow 89.70% (state ok),
  schema 92.84%, pi-core 93.84%, agentic-workflow 69.33% under-floor — the
  gate's `test-economy-diet` full run (518s, `--jobs 1`) now reports 4
  surfaces instead of 3. The P9 finding recorded at leg 6 is resolved by the
  fold (pi has a row now, and it is over the floor).
- Dead-module consumer sweep (D10, re-derived from the tree): of the issue's
  eight names only `extension/index` and `extension/relay-dispatch-wiring`
  exist, and both have consumers (`rg -l` receipts: telemetry/`receipt-guard`/
  `runner-citation`/`relay-dispatch-seam` tests, `scripts/mutation-check.ts`).
  No dead module to delete; no deletion authority invoked.
- Checks: `test-budget.test.ts` 35/0 · `typecheck` 0 errors (452 files) ·
  `test-economy-product` 6/0 · `normative-drift` 24/0 · `red-first` PASS 49
  pairs / 0 findings · `test-obligation-tags` 86 suites / 0 findings ·
  `unit-doc validate` ok · `phase-lint` PASS 6/6 fingerprint `430b44d1…` ·
  `docs-generate --check` PASS · `prose-gate-inventory` PASS ·
  `skill-context --documents` PASS 9 · `tests/local-gate.test.ts` 90/0 ·
  `tests/run-root-suite.test.ts` 85/0 (one 5s per-test timeout on a first run
  under load; the same suite passes clean on re-run and passed clean with
  the changes stashed — load flakiness, not a P7 regression).
- Next: leg 8 = P8 (host remediation schema, `runner test-budget --check
  --paths packages/agentic-workflow-schema` — schema already measures 92.84%
  ideal through the fold, so P8's closure is the receipt + any exemption
  decision it needs). Then P9 (pi, the calibration pilot), P10 (pi-core + aw —
  aw still measures 69.33% under-floor), P11–P14.


## Leg 8 (P8 — schema closes with no code change; the E30/P7 log gap repaired)

- What: P8's closure is a **measurement, not an edit**. `bun test --coverage
  --coverage-reporter=lcov --coverage-dir <scratch> test/` in
  `packages/agentic-workflow-schema` · 1289 pass / 0 fail across 70 files
  (57.57s first run under load, 28.13s on the re-run) → `runner test-budget
  --check --coverage <lcov> --cwd packages/agentic-workflow-schema --paths
  packages/agentic-workflow-schema` · exit 0 · `TEST BUDGET COVERAGE — 1
  surface(s)` · `packages/agentic-workflow-schema lines 91.93% floor 80% state
  ideal`. The `--json` receipt carries `exemption: null` and
  `diet.exemptions []` — the surface sits above the 90% ideal, so no exemption
  is lodged and no assertion, test or source line was touched. The ratio clamp
  on the same surface answers `TEST BUDGET — silent` for each touched file
  (`src/index.ts`, `src/vocabularies.ts`, `test/vocabulary-parity.test.ts` —
  inside the 10% norm ceiling; `--paths` is an exact-path numstat filter, so a
  directory entry matches no row and answers `added production: 0` — the
  per-file runs are the evidence).
- **Defect repaired (the leg's real find):** leg 7 cited `E30` from
  `planning-obligations.md` (O7/O9/O12) and from decisions.md D18, and claimed a
  `P7` progress line — but the unit doc's `## Log` still ended at **`P6`**: no
  `E30`, no `P7` line, in ANY commit of the branch (checked across the 12
  commits that touch the file). The ledgers pointed at a line that did not
  exist. Both lines are written now, reconstructed from the committed evidence
  of `e91e58691` (red-first: 31 pass / 4 fail at base) / `411eaead0` (the
  fold) / `efc7c7d9c` (scope names the surface) / `a3e412879` (unit doc +
  baseline), plus this leg's own `E31`/`P8` lines. O7/O9 updated to cite
  `E30/E31` with the schema half evidenced.
- Decisions: none new — P8 is the validator `test-budget --check` answering
  exit 0 on a surface the D18 fold already put above the ideal. D18's fold is
  what makes schema measurable at all (its suite executes the built `dist/`).
- Checks: `unit-doc validate` ok · `phase-lint` PASS 6/6 fingerprint
  `430b44d1…` unchanged · `docs-generate --check` PASS (3 checked, 0 stale) ·
  `prose-gate-inventory --repo .` PASS · `bun scripts/red-first.ts` PASS 49
  pairs / 0 findings · `test-obligation-tags` 86 suites / 0 findings ·
  `skill-context --documents` PASS 9 · `test-economy-product` 6/0 ·
  `test-budget.test.ts` 35/0 · `normative-drift` 24/0 (3.09s with
  `--timeout=60000`).
- Commit: `8c7adfb2f` (docs-only: unit doc `## Log` + `## Next`,
  `planning-obligations.md` O7/O9 — both files are `inert` under the ladder,
  no test impact).
- Next: leg 9 = P9 (pi, the calibration pilot — 89.70% lines, state ok, so its
  closure is the receipt too, and S5's pilot clause allows a `recorded-decision`
  exemption if a surface still needs one). Then P10 (pi-core 93.84% ideal +
  agentic-workflow 69.33% **under-floor** — the one surface left below the
  floor), P11–P14.

## Leg 9 (P9 — the calibration pilot closes with no code change)

- What: P9's closure is a **measurement, not an edit**. `bun run bundle:skills`
  then `bun test --coverage --coverage-reporter=lcov --coverage-dir <scratch>
  --parallel=4 --timeout=30000 test/*.test.{mjs,ts}` in
  `packages/pi-agentic-workflow` · **1054 pass / 0 fail across 81 files**
  (11.07s) → `runner test-budget --check --coverage <lcov> --cwd
  packages/pi-agentic-workflow --paths packages/pi-agentic-workflow` · exit 0 ·
  `TEST BUDGET COVERAGE — 1 surface(s)` · `packages/pi-agentic-workflow lines
  89.74% floor 80% state ok`. The `--json` receipt carries `exemption: null`
  and `diet.exemptions []` — above the 80% floor, so no exemption is lodged.
  S5's pilot clause (a `recorded-decision` exemption when 80%+20% does not close
  there) stays **unspent**: the pilot closes on its own number.
- **Environment gotcha:** one case (`runner-launch.test.ts` — the installed
  crate bin is pi's first answer) fails only when `AGENTIC_WORKFLOW_RUNNER` is
  inherited from `.pi/vehicle.env`: the override wins by design. The package's
  own `bun run test` does not source the vehicle env; the clean run
  (`env -u AGENTIC_WORKFLOW_RUNNER`) is 1054 pass / 0 fail.
- Verdict: P9 = 89.74% lines (own run), state ok — above the floor, inside the
  90% ideal band's 80–90 ok zone. This is the **calibration pilot** S5 names:
  its receipt justifies no exemption because none is needed.
- Decisions: none new. The baseline's pi cell now records the clean run
  (`1054 pass / 0 fail`, P9 E32) instead of the leg-7 run's 1 fail (which was the
  bundled-projection case reading the staged skills copy before `bundle:skills`).
- Checks: `unit-doc validate` ok · `phase-lint` PASS 6/6 fingerprint
  `430b44d1…` unchanged · `docs-generate --check` PASS (3 checked, 0 stale) ·
  `prose-gate-inventory --repo .` PASS · `bun scripts/red-first.ts` PASS 49
  pairs / 0 findings · `test-obligation-tags` 86 suites / 0 findings ·
  `skill-context --documents` PASS 9 · `normative-drift` 24/0 (2.06s with
  `--timeout=60000`).
- Commit: `071187901` (docs-only: unit doc `## Log` E32/P9 + `## Next`,
  `planning-obligations.md` O7/O9, `scripts/coverage-baseline.json`'s pi cell —
  no source, no test, no assertion touched).
- Next: leg 10 = P10. `packages/pi-core` measures 93.84% (ideal) and
  `packages/agentic-workflow` **69.33% under-floor** — the one host surface
  still below the 80% line floor. P10 is the remediation phase; its validator
  is `runner test-budget --check --paths
  packages/pi-core,packages/agentic-workflow` exits 0. Then P11 (fuga-detector
  posture), P12 (prod-distribution), P13 (full gate), P14 (release settle).

## Leg 10 (P10 opened — the crate floor proven a campaign, owner decision needed)

- What: the crate surface re-measured at head `d8ac463c7` through the D18 fold —
  `bun test --coverage --coverage-reporter=lcov --coverage-dir <scratch>
  --parallel=4 --timeout=60000 test/*.test.ts` in `packages/agentic-workflow` ·
  **4046 pass / 0 fail across 213 files** (307.84s) → `runner test-budget
  --check --coverage <lcov> --cwd packages/agentic-workflow --paths
  packages/agentic-workflow` · exit 1 · `packages/agentic-workflow lines 68.85%
  floor 80% state under-floor` · `GATE REJECTION — coverage-under-floor`.
  Attribution over its 197 own `src/` records: 27027/39254 = **68.85%**.
- The arithmetic that decides the route (E34, D19): the gate's merged number is
  66.99% (the schema package's suite executes 79 crate `src/` records on the
  way); the crate's own run carries the schema's 30 `dist/` records at 59.62%
  and attributing them to the crate would reach only 73.03%; closing the 12
  worst modules in full (4260 lines) reaches 79.70% — still short. **The floor
  is 4377 covered lines away**, across a surface carrying 12227 uncovered lines
  in 197 files. No single-slice closure reaches it; that is the finding.
- A blocked P10 validator is the owner's call, not the leg's: the recorded
  routes (D19) are a campaign leg, the D6 `recorded-decision` exemption
  (`packages/agentic-workflow/coverage-exemptions.json`), or a re-scope of
  S10's floor. `State` stays Active — the packet is not blocked on *triage*; the
  remaining phases P11–P14 are independent of P10's validator and can run in
  any order.
- Also measured: the ratio half of AC6 (`runner test-budget --trend --json` →
  aw 0.93, schema 1.47, pi 2.19, pi-core 0.57, pi-nan 1.73 — the ladder is
  per-unit added lines, `--base HEAD~1 --paths packages/agentic-workflow`
  answers `TEST BUDGET — silent`, so it does not block); `packages/pi-core`
  93.84% merged / 78.84% own (E36 — above the floor in the measurement the gate
  composes).
- Decisions: **D19** (decisions.md) — P10's crate half is a campaign, not a
  slice; the three routes are recorded and the choice is the owner's.
- Checks: `unit-doc validate` ok · `phase-lint` PASS 6/6 fingerprint
  `430b44d1…` unchanged · `docs-generate --check` PASS (3 checked, 0 stale) ·
  `bun scripts/red-first.ts` PASS 49 pairs / 0 findings ·
  `bun test tests/test-economy-product.test.ts` 6/0 · `bun test
  packages/agentic-workflow-schema/test/normative-drift.test.ts` 24/0.
- Commits: `79ce0f89b` (unit doc `## Log` E33–E36 + `## Next`, decisions.md
  D19) → `2839c5a7a` (planning-obligations.md O7 carries the measured number).
  Docs-only; no source, no test, no assertion touched.
- Next: leg 11 — the baton carries one pending owner decision (P10's validator)
  and P11–P14 still open. The next leg should either take P11 (product-audit
  fuga-detector posture — independent, small) or, if the owner has answered,
  execute the chosen P10 route.

## Leg 11 (P11 complete — the product-audit fuga-detector posture)

- What: landed the fuga-detector posture in
  `skills/product-audit/references/AUDIT_DIMENSIONS.md` § Test-surplus sweep —
  one paragraph below the frozen `test-surplus@1` block. Detecting a
  rule-violation pattern (the four named: ungrounded exemption, ratio creep,
  coverage drop, trivial-constructor class) proposes the revision at audit time
  through the audit's own `finding-route@1` hand-off, carrying the sweep's
  evidence standards by reference; the audit stays emission only; the
  `test-surplus@1` block text is untouched (S11).
- Red-first `0e1c17697` (four new cases appended to
  `packages/agentic-workflow/test/product-audit-surplus.test.ts`, no existing
  case edited — observed 14 pass / 3 fail) → implementation `924f4eb65` (17/0).
- E39: the posture pushed the `product-audit` reference (11396 est / 556 lines)
  and the audit route (17552 / 966) past their declared ceilings (11172 / 530 ·
  18825 / 1033). Both re-based by the manifest's `ceil(measured x 1.10)`
  arithmetic — 12536 / 612 and 19308 / 1063 — each with the growth source named
  on its row (`d84e8b97f`). Gotcha: `runner budgets` writes a literal
  `"ceilingRebase"` source key and strips the trailing newline; repaired by
  hand. `runner skill-context --skill product-audit --budgets` PASS 1 skills ·
  `runner skill-context --routes` PASS 15 routes · `check-skill-context.test.ts`
  1/0.
- The range touched a review surface (`skills/product-audit/`), so E38 carries
  the committed `runner dimension-regression --root . --base 5799ee5f6` run line:
  `changed review surfaces 1` · `evidence | docs/features/1040-test-diet-coverage-floor/SPEC.md` ·
  `verdict | clean`. Before the E line was committed the gate refused
  `missing-reverification-evidence`; re-run after the commit is clean.
- Decisions: none new (D11's wording was followed verbatim; the re-base is
  recorded in E39, not a new D-row).
- Checks: `product-audit-surplus.test.ts` 17/0 · `dimension-regression.test.ts`
  30/0 · `restatement-sweep.test.ts` 10/0 · `check-skill-context.test.ts` 1/0 ·
  `unit-doc validate` ok · `phase-lint` PASS 6/6 fingerprint `430b44d1…`
  unchanged · `docs-generate --check` PASS · `red-first` PASS 49 pairs / 0
  findings · `test-obligation-tags` PASS 86 suites / 0 findings.
- Commits: `0e1c17697` (red-first) → `924f4eb65` (posture) → `d84e8b97f`
  (context re-base) → `0f54d1da7` (unit-doc log/evidence, O10 verified) →
  `ca1bd167f` (E39). No assertion weakened/deleted/skipped (IR3).
- Next: leg 12 — P10's validator still awaits the owner's route (D19's three
  options are on the baton); P12 (prod-distribution), P13 (full local gate),
  P14 (release settle) are open and independent of it, and the coherence-review
  leg still closes out the relay.

## Leg 12 (P12 complete — the coverage floor ships as product)

- What: P12 landed the distribution half (S4, AC7).
  `template/docs/workflow/TEST_ECONOMY.md` declares the floor — a
  `coverage floor` slot in the `test-economy@1` block, a § Coverage floor
  (`coverage-diet@1`) section carrying the same `coverage-diet@1` grammar block
  `TESTS.md` prints (floor/exemption/compose rows + the two fixed
  `GATE REJECTION — <type>` traces), and the migration route (a tree green
  before the clamp goes red: add the missing tests or lodge a grounded
  exemption, never lower the floor or silence the step).
  `skills/unit-lane/references/TESTS.md`'s coverage-floor row now cites
  `template/docs/workflow/TEST_ECONOMY.md` as the floor's owner and names the
  carrier `packages/<pkg>/coverage-exemptions.json` and the
  `COVERAGE_EXEMPTION_GROUNDS` owner; `template/AGENTS.md`'s test-economy
  paragraph names the floor; `docs/workflow/README.md`'s TEST_ECONOMY row cites
  `coverage-diet@1`; the changeset declares the distribution.
- Red-first `4c9886b35` (three new cases appended to
  `tests/test-economy-product.test.ts`, no existing case edited — 6 pass / 3
  fail) → implementation `3b8500bcb` (9/0) → log/evidence `b0726f205`.
- E40: `bun test tests/test-economy-product.test.ts` 9/0 · `bun run --cwd
  packages/agentic-workflow test` 213 suites / 0 FAIL · `tests/guide-split.test.ts`
  + `check-skill-context.test.ts` + `tests/domain-separation.test.ts` 24/0 ·
  `runner skill-context --documents` PASS 9 (AGENTS.md 870 / 268 / 602 / 19,150
  unchanged) · `runner skill-context --skill unit-lane --budgets` PASS 1 (no
  re-base owed: TESTS.md stayed inside its reference ceilings) · `runner
  prose-gate-inventory --repo .` PASS · `bun scripts/red-first.ts` PASS 49
  pairs / 0 findings · `runner test-obligation-tags` PASS 86 suites / 0 findings
  · `runner docs-generate --check` PASS (3 checked, 0 stale) · `local-gate
  --only docs-generated-projection` PASS · `--only skill-context-budgets` PASS
  · `runner dimension-regression --root . --base 5799ee5f6` · `changed review
  surfaces 1` · `verdict | clean` (the committed run line is in E40; the
  `skills/unit-lane/references/TESTS.md` edit is inside that range).
- O5 and O14 `verified`; O9 stays `partial` (nothing weakened). No assertion
  weakened/deleted/skipped (IR3); no runner verb added.
- Commits: `4c9886b35` (red-first) → `3b8500bcb` (implementation) →
  `b0726f205` (unit doc `## Log` P12/E40 + `## Next`, obligations O5/O14).
- Next: leg 13 — P10's validator still awaits the owner's route (D19's three
  options; nothing changed on that front). P13 (full local gate green at the
  unit head) is blocked until P10's floor is met: `test-economy-diet` refuses
  fail-closed on the crate's 68.85% measurements. P14 (release settle) needs
  the PR, which the coherence-review leg opens at close-out.

## Leg 13 (stall surfaced — Needs help, no dispatch)

- What: leg 13 checked the finish line against the tree at HEAD `7df2763d0`
  and found **no useful slice that is not behind the D19 owner decision**.
  P1–P9, P11 and P12 are closed with verified obligations; the only `partial`
  obligations (O7/O9) hang on the crate's under-floor number; P13 is
  hard-blocked by the `test-economy-diet` refusal (68.85% own / 66.99% merged)
  and P14 needs the PR the coherence-review leg opens. Three consecutive legs
  (10, 11, 12) ended citing the same blocker with no new evidence, so the
  relay method's stall rule applies: surface it instead of dispatching another
  attempt into it.
- No code, test, assertion, skill or doc was touched. The only writes are the
  packet record itself: status.md (State: Needs help; a leg-13 progress section
  pointing at the open question) and this entry.
- Decisions: none new — D19 already records the arithmetic and the three
  routes; the choice remains the owner's.
- Checks: none owed — a leg that attempts no work runs no gate. Confirmations
  only: `git status` clean at start; packet tracked, tree clean after commit
  `8c9f267e7`.
- Commits: `8c9f267e7` (relay baton leg 13 — status.md only).
- Stop reason: **Needs help (owner decision D19 blocks P10 → P13 → P14).**
  The smallest question for the owner: pick D19's route for P10's validator —
  (a) authorise a campaign leg and amend the validator text, (b) lodge the
  `recorded-decision` exemption in `packages/agentic-workflow/coverage-exemptions.json`
  citing D19 + S10 (the unit's own mechanism, no validator amendment), or
  (c) re-scope S10's floor for this unit. Once the answer lands in
  decisions.md (and the validator text if (a) or (c)), the next leg closes
  P10 on the chosen route and proceeds to P13/P14 and the coherence-review
  close-out.

## Leg 13b (2026-12-28 — the owner's answer arrived: route (a), the campaign leg)

- The user answered relay leg 13's question: **route (a), the campaign leg**
  — the crate's floor closes with real tests, not the `recorded-decision`
  exemption (b) and not a re-scoped floor (c). The decision is recorded as
  **D20** in decisions.md (commit `040979120`): the campaign is authorized as
  a new slice behind P10, and P10's validator text is amended to name it —
  `runner test-budget --check --paths packages/agentic-workflow` exits 0
  **after the campaign lands its tests** (pi-core already closed, E36).
- Non-goals carry into the campaign verbatim (IR3/IR10): tests assert real
  behaviour on the uncovered modules; no number-moving assertion; nothing
  weakened, deleted or skipped; red-first and obligation tags apply to every
  new suite line as anywhere else.
- Leg 13's own work is docs-and-record only: D20, the unit doc's `## Next`
  (leg 14 entry), this log entry and the baton rewrite. Checks: `unit-doc
  validate` ok · `phase-lint` PASS fingerprint `430b44d1…` unchanged ·
  `docs-generate --check` PASS · commit `040979120` — all committed, tree
  clean.
- The leg also rewrote the baton's header + leg-13 section in one pass (the
  first `edit` attempt tangled the section order; the rewrite restored the
  committed leg-12 body verbatim below the new header). A bash redirect at
  the packet was refused by the guard as designed (rule 4 holds) — the
  `write` tool was the legitimate path.
- Next: leg 14 — the campaign composition slice is on the baton: derive the
  uncovered-module worklist from the D18 fold attribution, order by yield,
  land the first red-first batch, record the delta against 4377, re-measure,
  and run D20's validator as evidence. P13/P14 follow the floor's closure;
  the coherence-review leg closes out.

## Leg 14 (2026-12-28 — P10 campaign opened; batch 1 landed, floor still unmet)

- **Worklist derived live (E41).** Own-run lcov at the leg-14 base: 4050 pass /
  0 fail / 213 files → 27027/39254 = 68.85%, 12227 uncovered (matches E33). Top
  uncovered by yield: `runner/unit-route` 616, `staged-verification` 548,
  `docs-generate` 458, `ledger-provenance` 356, `ceremony/review` 350,
  `unit-lineage` 323, `residual-classify` 322, `pre-execution-snapshot` 279,
  `test-impact` 276, `relay/Packet` 258, `review-receipt` 239,
  `test-obligation-tags` 235, and the middle tier (capabilities 182,
  test-budget 179, audit-pr-gate 176, runner/lib 167, …). **Recurring finding:**
  spawned-CLI suites leave every in-process `main()`/`run()` body uncovered —
  an in-process suite over the exported entry is the cheapest honest yield.
- **Batch 1 landed test-only at `9d072cf1c` (E42)** — no source change, no
  assertion weakened/deleted/skipped (IR3):
  `test/substrate-census.test.ts` (25 cases) → substrate 32/182 (17.6%) →
  182/182 (100.0%), +150 lines; `test/self-supervising-diff-main.test.ts`
  (15 cases) → self-supervising-diff 134/196 (68.4%) → 172/196 (87.8%), +38.
  Re-measured own run: 4090 pass / 0 fail / 215 files → **27212/39254 = 69.32%**
  (+185; a −3 flake on `memory/probe.ts` is instrumentation variance, 0 fail).
  D20's validator on the fresh lcov: exit 1 · `lines 69.32% floor 80% state
  under-floor` · `GATE REJECTION — coverage-under-floor` — **4192 lines remain**.
- Checks: both new suites 25/0 and 15/0 · affected suites 86/0 (7 files) ·
  `typecheck` 0 errors (454 files) · `red-first` PASS 49 / 0 ·
  `test-obligation-tags` PASS 86 / 0 (both new suites `keep` in estate) ·
  `docs-generate --check` PASS · `version-parity-gate --content` PASS ·
  `dimension-regression --base 040979120` → changed review surfaces 0 (tests
  only, not-applicable) · `unit-doc validate` ok · `phase-lint` PASS 6/6
  fingerprint `430b44d1…` unchanged.
- Commits: `9d072cf1c` (two suites) → `e6283e903` (unit doc E41/E42/P10 +
  `## Next`, obligations O7/O9) → packet baton+log. Tree clean.
- Next: leg 15 continues the campaign (batch 2+), re-running D20's validator
  after each; P10 stays open until the crate measures ≥80% own run (4192 lines
  to go at leg 14). P13/P14 follow the floor's closure; the coherence-review
  leg closes out.

## Leg 15 (2026-12-28 — P10 campaign batch 2 landed; 71.44% own run, 3361 to floor)

- **Batch 2 landed test-only at `1bee86c81`** (E43): `packages/agentic-workflow/
  test/runner-dispatch-inprocess.test.ts` (34 cases, no source change, no
  assertion weakened/deleted/skipped — IR3). It drives the runner family through
  the exported in-process `run(argv, io)` seam (the in-process CLI dispatch seam)
  instead of the child process every existing suite spawns — a child is not
  instrumented: `unit-route` (routed block, `--triage`/`--triage --json`, `--help`,
  the fail-closed unknown/ambiguous/usage exits), `ceremony review` (`read-summary`,
  unknown-op, missing-flag) + the ceremony object/usage refusals,
  `ledger-provenance` (`--json` row buckets, usage exit 2, outside-checkout and
  non-markdown refusals), `test-impact` (`--help`, empty verdict block, missing/
  directory/unreadable refusals, executable-path block), `quality-metrics`
  (`--help`, `--version`, refusal exit 2 on bad `--window`/unknown flag), and
  `runner/lib`'s `parseFlags` through the ceremony seam.
- Covered-line deltas: **src/runner/unit-route.ts 165/781 → 552/781 (+387)**,
  src/test-impact/index.ts 75/351 → 268/351 (+193),
  src/runner/sensors/ledger-provenance.ts 9/365 → 115/365 (+106),
  src/runner/ceremony/review.ts 65/415 → 122/415 (+57), plus runner/lib +
  quality-metrics bodies.
- Re-measured own run: 4124 pass / 0 fail / 216 files (246.74s) →
  **28043/39254 = 71.44%**, **+831 covered lines** over leg 14's 27212. D20's
  validator on the fresh lcov: exit 1 · `lines 71.44% floor 80% state under-floor`
  · `GATE REJECTION — coverage-under-floor` — **3361 covered lines remain**.
- Checks: new suite 34/0 · affected suites 198/0 (9 files) · `typecheck` 0 errors
  (455 files) · `red-first` PASS 49 / 0 · `test-obligation-tags` PASS 86 / 0 ·
  `docs-generate --check` PASS · `unit-doc validate` ok · `phase-lint` PASS 6/6
  fingerprint `430b44d1…` unchanged · `test-budget --check` fails closed as
  expected (71.44%). No review surface touched (tests only).
- Commits: `1bee86c81` (suite) → `04849e3fb` (unit doc E43/P10 + `## Next`,
  obligations O7/O9) → packet baton+log. Tree clean.
- Next: leg 16 continues the campaign (batch 3+), re-running D20's validator after
  each; P10 stays open until the crate measures ≥80% own run (3361 lines to go at
  leg 15). P13/P14 follow the floor's closure; the coherence-review leg closes out.

## Leg 16 — campaign batch 3 landed (73.70%, 2475 to floor)

- **Batch 3 test-only at `e9816a349`** (E44): three in-process seam suites, 62
  cases, no source change, no assertion weakened/deleted/skipped (IR3).
  `test/staged-verification-inprocess.test.ts` (30) — the staged-verification
  exported surface (unit resolution, criteria/phase readers, intent driver,
  gate-step readers, buildPlan, candidate snapshot digest, executeCommand's
  outcome matrix, runStage, verifyStage's freshness codes, main's report
  shapes). `test/residual-classify-inprocess.test.ts` (14) — mentions,
  liveTreeConsumers (rg-first/grep fallback/unreadable), unitFolders,
  parsePromises, classify's five consult surfaces, inventory over a git diff,
  receipt. `test/unit-lineage-inprocess.test.ts` (18) — sectionBody,
  parseTriagedBlock, parseObligationTable, obligationLedger,
  classifyObligations' two-stage closure rules, obligationsVerdict,
  compareTriagedLines, planOutputsPresent, printedBlocks, printDriftFindings,
  resolveUnitFromBranch.
- Covered-line deltas (targeted lcov runs with each module's existing suite):
  **src/staged-verification/index.ts 60/608 → 508/608 (+448, 83.6%)**,
  src/residual-classify/index.ts 76/398 → 335/398 (+259, 84.2%),
  src/unit-lineage/index.ts 19/342 → 185/342 (+166, 54.1%).
- Re-measured own run: 4186 pass / 0 fail / 219 files (241.38s) →
  **28929/39254 = 73.70%**, **+886 covered lines** over leg 15's 28043. D20's
  validator on the fresh lcov: exit 1 · `lines 73.70% floor 80% state under-floor`
  · `GATE REJECTION — coverage-under-floor` — **2475 covered lines remain**.
- **Gotcha recorded:** the ceremony ops' `out()`/`fail()`/`block()` call
  `process.exit`, and `staged-verification`'s `usageError` calls `process.exit(2)`: a
  usage-refusal case driven in-process kills the test runner (exit 2 with no
  failing case reported). Those cases stay through the real CLI boundary; the
  rest of the exported surface runs in-process.
- Checks: new suites 62/0 (3 files) · affected suites 158/0 (9 files) ·
  `typecheck` 0 errors (458 files) · `red-first` PASS 49 / 0 ·
  `test-obligation-tags` PASS 86 / 0 · `docs-generate --check` PASS ·
  `unit-doc validate` ok · `phase-lint` PASS 6/6 fingerprint `430b44d1…`
  unchanged · `test-budget --check` fails closed as expected (73.70%). No review
  surface touched (tests only).
- Commits: `e9816a349` (the three suites) → `4f91e1152` (unit doc E44/P10 +
  `## Next`, obligations O7/O9) → packet baton+log. Tree clean.
- Next: leg 17 continues the campaign on the remaining uncovered modules
  (docs-generate 458, ceremony/review 293, pre-execution-snapshot 279,
  relay/Packet 258, ledger-provenance 250, review-receipt 239,
  test-obligation-tags 235, unit-route 229, …), re-running D20's validator after
  each; P10 stays open until the crate measures ≥80% own run (2475 lines to go at
  leg 16). P13/P14 follow the floor's closure; the coherence-review leg closes
  out.

## Leg 17 — campaign batch 4 landed (74.36%, 2134 to floor)

- **Batch 4 test-only at `972878881`** (E45): `packages/agentic-workflow/test/
  ceremony-review-relay-inprocess.test.ts` (36 cases), no source change, no
  assertion weakened/deleted/skipped (IR3). It drives the exported pure-verdict
  arithmetic the spawning suites never instrument: ceremony `review`'s
  `reviewConvergenceCapVerdict`, `reviewDueVerdict`, `reviewTopologyVerdict`
  (every named declaration refusal, the degraded no-tier/no-declaration paths,
  the three recorded tier rows) and relay `Packet.ts`'s exported grammar and
  readers (`resolveUnit`, `packetPathOf`, `batonOf`, `reviewStateOf`,
  `receiptBoundaryFault`, `reviewVerdictOf`, `budgetPacket`, `checkPacket`,
  `closeoutNext`, `closeoutPacket`, `obligationsOf`, `transportOf`,
  `parseRelayArgs`, `runRelayMode`).
- Covered-line deltas (targeted lcov): **src/runner/ceremony/review.ts 122/415
  → 173/415 (+51)**, **src/relay/Packet.ts 196/454 → 348/454 (+152)** — +203
  targeted. The remaining uncovered in `review.ts` are the CLI entry functions
  (`out`/`fail`/`block` exit the process) — child-process territory.
- Re-measured own run: 4222 pass / 0 fail / 220 files (250.76s) →
  **29190/39254 = 74.36%**, **+261 covered lines** over leg 16's 28929. D20's
  validator on the fresh lcov: exit 1 · `lines 74.36% floor 80% state
  under-floor` · `GATE REJECTION — coverage-under-floor` — **2134 covered
  lines remain**.
- Checks: new suite 36/0 · affected suites 170/0 (8 files) · `typecheck` 0
  errors (459 files) · `red-first` PASS 49 / 0 · `test-obligation-tags` PASS
  86 / 0 · `docs-generate --check` PASS · `unit-doc validate` ok · `phase-lint`
  PASS 6/6 fingerprint `430b44d1…` unchanged · `test-budget --check` fails
  closed as expected (74.36%). No review surface touched (tests only).
- Commits: `972878881` (the suite) → `9e1629622` (unit doc E45/P10 + `## Next`,
  obligations O7/O9) → packet baton+log. Tree clean.
- Next: leg 18 continues the campaign on the remaining uncovered modules
  (docs-generate 458, pre-execution-snapshot 279, ledger-provenance 250,
  review-receipt 239, test-obligation-tags 235, unit-route 229, ceremony/findings
  189, runner/capabilities 182, guard/git-identity 181, writer/shared-merge 181,
  test-budget 179, diff-guard 178, …), re-running D20's validator after each;
  P10 stays open until the crate measures ≥80% own run (2134 lines to go at leg
  17). P13/P14 follow the floor's closure; the coherence-review leg closes out.

## Leg 18 — campaign batch 5 landed (76.23%, 1480 to floor)

- **Batch 5 test-only at `6766b92f7`** (E46): `packages/agentic-workflow/test/
  ceremony-crud-capabilities-inprocess.test.ts` (37 cases), no source change, no
  assertion weakened/deleted/skipped (IR3). It drives the ceremony CRUD modules
  IN-PROCESS — every existing suite spawns the bin as a child (a child is not
  instrumented), so findings/ledger/passive/unit measured 6–11%. The suite
  swaps `process.stdout.write` + `process.exit` for the call only, capturing the
  JSON the child would print and the exit code: `findings` (read, append +
  vocabulary/BLOCKER/duplicate-id refusals, update + folded flip, delete by
  id/axis/severity, delete-all, delete-section, merge, summarize, legacy
  read-only refusal, no-Findings refusal), `ledger` (read, count, append,
  delete index/mark/type, delete-all, delete-section, verify pass/block, legacy
  long-form counts + read-only, countLegacy), `passive` (add + tier computed,
  record-exists block, not-passive route block, read, list, refusals),
  `unit` (create/read/update/delete-section/delete/select-next/descope/list),
  `parseRecord`'s every grammar refusal, and `capabilities.ts` driven directly
  (contract/kind set, languageOf, analyseSource over js/py/sh, the relative-import
  graph to a declaration-level and module-level removal + unresolved specifier,
  shell flag removals, python rmtree, the embedded-statement DROP, analyseChange,
  the tier classifier's passive vs removal, sizeTierOf/taskSizeOf).
- Covered-line deltas (targeted lcov): **findings 12/201 → 196/201 (+184)**, **ledger
  9/134 → 134/134 (+125)**, **passive 15/139 → 139/139 (+124)**, **unit 9/147 →
  104/147 (+95)**, **capabilities 391/573 → 518/573 (+127)** — +655 targeted.
- Re-measured own run: 4259 pass / 0 fail / 221 files (278.75s) → **29924/39254
  = 76.23%**, **+734 covered lines** over leg 17's 29190. D20's validator on the
  fresh lcov: exit 1 · `lines 76.23% floor 80% state under-floor` · `GATE
  REJECTION — coverage-under-floor` — **1480 covered lines remain**.
- Checks: new suite 37/0 · affected ceremony suites 65/0 (3 files) · `bun run
  typecheck` 0 errors (460 files) · `red-first` PASS 49 / 0 · `docs-generate
  --check` PASS · `unit-doc validate` ok · `phase-lint` PASS 6/6 fingerprint
  `430b44d1…` unchanged · `test-budget --check` fails closed as expected (76.23%).
  No review surface touched (tests only).
- Commits: `6766b92f7` (the suite) → `799277dcc` (unit doc E46/P10 + `## Next`,
  obligations O7/O9) → packet baton+log. Tree clean.
- Next: leg 19 continues the campaign on the remaining uncovered modules
  (docs-generate 458, pre-execution-snapshot 279, ledger-provenance 250,
  review-receipt 239, test-obligation-tags 235, unit-route 229, ceremony/review
  190, guard/git-identity 181, writer/shared-merge 181, test-budget 179,
  diff-guard 178, …), re-running D20's validator after each. The stdout/exit
  in-process seam now proven for ceremony CRUD applies to any module whose entry
  ends in `out`/`fail`/`block` (workspace 111, roadmap 126, the remaining
  ceremony objects, guards whose `main` writes JSON then exits). P10 stays open
  until the crate measures ≥80% own run (1480 lines to go at leg 18). P13/P14
  follow the floor's closure; the coherence-review leg closes out.

## Leg 19 — campaign batch 6 landed (77.40%, 1020 to floor)

- **Batch 6 test-only at `88dbd38ee`** (E47): `packages/agentic-workflow/test/
  docs-generate-inprocess.test.ts` (25 cases), no source change, no assertion
  weakened/deleted/skipped (IR3). It drives `src/docs-generate/index.ts`
  IN-PROCESS — every case in `docs-generate.test.ts` spawns the bin as a child
  (a child is not instrumented), so the module measured 54/595 while its
  boundary looked pinned. The suite calls the exported surface directly
  (`collectSources`, `parseDocsSiteBlock`, `resolveFormat`, `projectionDir`,
  `syncRoadmapDocument`, `buildPages`, `renderPage`, `planProjection`,
  `syncProjection`, `run`) and swaps `process.stdout.write` /
  `process.stderr.write` / `process.exit` for `main` only, restoring every
  boundary in a `finally`: discovery (doc-site slot parsing, comment stripping,
  menu/absent/none degradation, every format alias, projectionDir
  normalization), collectSources (units, roadmap rows, packages, skills with
  folded descriptions, scripts, sorting, root-manifest title fallback),
  syncRoadmapDocument (derived rows appended, fixed-point rerun, ambiguous-NN
  stderr verdict, summary-cell rewrite + pipe quoting, dependent cell, missing
  section), buildPages/renderPage (md/mdx/html/latex + escaping, unknown emitter
  and block throws), planProjection, syncProjection (write the missing/stale
  pages, delete orphans, dry check reports stale/orphaned), run (dry-run/check
  drift/generate + refusal on an unknown declared format, generate rewriting a
  stale roadmap table, an aliased declared format) and main (report to stdout,
  refusal to stderr exit 2, malformed argv usage exit 2, cwd root).
- Covered-line delta (targeted lcov, this suite alone): **src/docs-generate/
  index.ts 54/595 → 595/595 (+541, 100%)**.
- Re-measured own run: `bun test --coverage … test/` in the crate · 4284 pass /
  0 fail / 222 files (332.74s) → **30382/39254 = 77.40%**, **+458 covered lines**
  over leg 18's 29924. D20's validator on the fresh lcov: `test-budget --check
  --coverage <lcov> --cwd packages/agentic-workflow --paths
  packages/agentic-workflow` · exit 1 · `lines 77.40% floor 80% state
  under-floor` · `GATE REJECTION — coverage-under-floor` — **1020 covered lines
  remain to the floor**.
- Checks: new suite 25/0 · `bun run typecheck` 0 errors (461 files) · `red-first`
  PASS 49 pairs / 0 findings · `test-obligation-tags` PASS 86 suites / 0
  findings · `docs-generate --check` PASS · `unit-doc validate` ok · `phase-lint`
  PASS 6/6 fingerprint `430b44d1…` unchanged · `test-budget --check` fails closed
  as expected (77.40%). No review surface touched (tests only).
- Commits: `88dbd38ee` (the suite) → `26015afcb` (unit doc E47/P10 + `## Next`,
  obligations O7/O9) → packet baton+log. Tree clean.
- Next: leg 20 continues the campaign on the remaining uncovered modules
  (pre-execution-snapshot 279, ledger-provenance 250, review-receipt 239,
  test-obligation-tags 235, unit-route 229, ceremony/review 190,
  guard/git-identity 181, writer/shared-merge 181, test-budget 179, diff-guard
  178, audit-pr-gate 176, repair-receipt 168, gate-receipt 159, materialize 158,
  unit-lineage 157, setup-env 154, needs-input 150, workflow-status 148,
  config/api 144, telemetry/query 139, ceremony/roadmap 126, scope-manifest 124,
  session-close 124, quality-metrics 123), re-running D20's validator after
  each. The in-process seam (call the exported surface in a fixture, swap
  `process.stdout.write`/`process.exit`, restore in `finally` — E45/E46/E47)
  still applies where an exported entry exists. P10 stays open until the crate
  measures ≥80% own run (1020 lines to go at leg 19). P13/P14 follow the floor's
  closure; the coherence-review leg closes out.

## Leg 20 — P10 campaign batch 7 landed; the crate crosses the floor (80.35%); P10 closes

- Landed **campaign batch 7** test-only: six new in-process seam suites, 184
  cases, no source change, no assertion weakened/deleted/skipped (IR3):
  `pre-execution-snapshot-inprocess.test.ts` (44),
  `ledger-provenance-inprocess.test.ts` (15),
  `review-receipt-inprocess.test.ts` (40),
  `git-identity-inprocess.test.ts` (34),
  `shared-merge-inprocess.test.ts` (24),
  `test-obligation-tags-inprocess.test.ts` (27). Each calls an exported surface
  in-process with `process.stdout.write`/`process.stderr.write`/`process.exit`
  swapped and restored in a `finally` (the seam E45/E46/E47 established).
  Covered-line deltas (targeted lcov, each suite alone): pre-execution-snapshot
  39/306 → 306/306 (+267, 97.80%); ledger-provenance 115/365 → 668/744 (+553,
  90.41%); review-receipt 147/386 → 500/752 (+343, 72.28%); git-identity
  89/370 → 486/555 (+397, 87.41%); shared-merge 57/494 → 207/238 (+150, 86.97%);
  test-obligation-tags 255/490 → 804/892 (+549, 94.69%).
- **Re-measured own run**: `bun test --coverage --coverage-reporter=lcov
  --coverage-dir <scratch> --parallel=4 --timeout=60000 test/` in the crate ·
  **4468 pass / 0 fail across 228 files** (359.44s) → **31542/39254 = 80.35%**,
  **+1160 covered lines** over leg 19's 30382. D20's validator on the fresh
  lcov: `test-budget --check --coverage <lcov> --cwd packages/agentic-workflow
  --paths packages/agentic-workflow` · **exit 0** · `TEST BUDGET COVERAGE — 1
  surface(s)` · `packages/agentic-workflow lines 80.35% floor 80% state ok` —
  **the 80% floor is MET; D20's validator is GREEN; P10 closes.**
- Checks: new suites 184/0 (6 files) · `bun run typecheck` 0 errors (467 files)
  · `bun scripts/red-first.ts` PASS 49 pairs / 0 findings · `runner
  test-obligation-tags` PASS 86 suites / 0 findings · `runner docs-generate
  --check` PASS (3 checked, 0 stale) · `unit-doc validate` ok · `phase-lint`
  PASS 6/6 fingerprint `430b44d1…` unchanged · `test-budget --check` exit 0 at
  80.35%. No review surface touched (tests only).
- Commits: `9dd13660f` (pre-execution-snapshot suite) → `7e0538835`
  (ledger-provenance) → `0eb186e26` (review-receipt) → `12e5df13c`
  (git-identity) → `9d4e8bcf4` (shared-merge) → `685b0afd4` (strict-TS write-swap
  casts) → `ff784efe5` (test-obligation-tags) → `4cffe8c38` (unit doc E48/P10 +
  `## Next`) → `f8208a763` (obligations O7/O9) → packet baton+log. Tree clean.
- Next: **P13** — full local gate green at the unit head (`bun
  scripts/local-gate.ts --jobs 4 --push-base HEAD`; the `test-economy-diet` step
  now measures the crate ≥80%). Then **P14** (release settle) and the
  **coherence-review leg** (push, PR `Closes #1040`, `/review-change` receipt,
  `runner relay check` PASS before `State: Complete`). No campaign batch is
  needed for the floor.

## Leg 21 — P13 closed: full local gate green at the unit head; merged 80.78%

- Ran the P13 validator `bun scripts/local-gate.ts --jobs 4 --push-base HEAD
  --no-bail` at the unit head. It failed at four branch-induced reds and one
  unmeasured floor gap:
  - **`test-economy-diet` read the crate 79.83% under-floor in the merged
    measurement** — the canonical gate number (`mergeCoverageRuns` over the four
    host packages' lcov; E34(a)/E36). Reproduced: 33074/41436 = 79.82%, 74 covered
    lines short. Cause: the other packages' runs (schema's parity import etc.)
    emit crate-source lines the crate's own run never emits — 4 lazy runner
    modules (batch-scheduler/index 1409, delivery-conditions 467,
    decision-promotion 206, batch-scheduler/vocabulary 100), 2182 extra lines,
    1532 covered. New crate in-process suite
    `packages/agentic-workflow/test/delivery-conditions-inprocess.test.ts`
    (28 cases, `ccdc2503a`) drives the exported surface (extractConditions,
    judgeCondition, evaluate, closeCheck, render, readRoadmapCorpus, readCorpus,
    main) → **delivery-conditions 51/467 → 447/467 (95.72%), +396 lines** →
    **merged 33470/41436 = 80.78%**, `test-budget --check --coverage <merged>
    --cwd .` exit 0, 4 surfaces pass. Own run 80.53% (4496 pass / 0 fail / 229
    files).
  - **`root-suite` reds** (all branch-induced): `reading-coverage` (this unit's
    own pre-spec unrowed → row added to `docs/fix/646-docs-skills-reconciliation/
    second-read.md`); `skill-lint` SL-10 (this campaign's `TESTS.md` coverage-floor
    prose cited the dev-tree path `packages/agentic-workflow-schema/src/
    vocabularies.ts` → reworded to the schema package's published vocabularies);
    `git-config-writes` 41 findings (the two campaign in-process suites wrote git
    config into fixture repos → `-c` / GIT_CONFIG env layer via `envWith`).
  - **`temp-hygiene`**: `ceremony-crud-capabilities-inprocess.test.ts` `makeRepo()`
    mkdtempSync without cleanup → shared scratch + `test.after` rmSync.
  - **`unit-lineage` LINEAGE BLOCKED**: the unit doc `## Triaged steps` held only
    the placeholder → the `runner unit-route --triage 1040-test-diet-coverage-floor`
    block pasted verbatim (fenced); `planning-obligations.md` status cells carried
    evidence inline (`verified — E25 …`) so `obligationsVerdict` refused them
    (`^verified$` required) → evidence moved to the evidence cell, status exactly
    `verified`, O7/O9 closed.
  - **`crate-suite-bun`**: the leg-20 in-process harnesses restored
    `process.exitCode = prevCode` (undefined) — assigning undefined does not
    clear it, so the first nonzero (`pre-execution-snapshot-inprocess` usage
    refusal) left the suite process exiting 1 while all 44 cases passed → restore
    `prevCode ?? 0` in the three suites that swap the exit boundary
    (`0f2e44907`).
- **Gate result after the repairs**: every step PASS except `pi-compat-guard`
  (network step; registry E404 for the unpublished `@gtrabanco/pi-core@5.0.3` —
  environment, not branch). Offline subset `--skip-network` exits 0 (20 steps,
  466s).
- Checks: delivery-conditions suite 28/0 · repaired suites 71/0 · git-config-writes
  0 findings · temp-hygiene 0 findings · skill-lint + reading-coverage 40/0 ·
  `bun run typecheck` 0 errors (468 files) · red-first PASS 49 pairs / 0 findings ·
  test-obligation-tags 86 suites / 0 findings · unit-doc validate ok · phase-lint
  PASS 6/6 fingerprint `430b44d1…` unchanged · docs-generate --check PASS ·
  `unit-lineage` LINEAGE OK · `test-economy-diet` PASS (80.78% merged). No review
  surface touched.
- Decisions: the merged gate measurement is the floor's canonical number (E34(a),
  E36) — P10 closed on the own-run number, but the gate's validator judges the
  merged number; the honest closure was a real in-process suite (no exemption, no
  floor change, no assertion weakened). Recorded in E49/P13 (SPEC) — no new D row
  needed.
- Commits: `ccdc2503a` (delivery-conditions suite) → `ee0b729a0` (git-config -c +
  temp cleanup) → `e4973c4eb` (triaged block + SL-10 + pre-spec row + ledger
  cells) → `0f2e44907` (process.exitCode restore) → `d48f01304` (E49/P13 + Next) →
  packet baton+log. Tree clean.
- Next: P14 (release settle — after the PR exists) and the coherence-review leg
  (push, PR with `Closes #1040`, `/review-change` receipt at the PR head,
  `runner relay check 1040-test-diet-coverage-floor` PASS before
  `State: Complete`).

## Leg 22 (stop — owner decision needed at the close-out boundary)

- What: read the packet, re-verified the close-out state at the unit head and
  made it durable. Checks (all read-only): `runner relay check
  1040-test-diet-coverage-floor` · exit 0 · verdict PASS (state Active until
  this leg's baton write, legs 21 → 22, phase P14) · `runner relay obligations
  1040-test-diet-coverage-floor` · exit 0 · `rows: 14 · verified: 14 · open: 0`
  · `runner roadmap-settle --root .` · exit 0 · `411 unit docs checked ·
  verdict: PASS · violations: 0` · `runner unit-lineage --branch --root .` ·
  `LINEAGE OK — lane-era · obligations closed (14)` · `runner docs-generate
  --check` · PASS (3 checked, 0 stale) · `bun scripts/red-first.ts` · PASS 49
  pairs / 0 findings · `unit-doc validate` · ok · `phase-lint` · PASS 6/6 ·
  fingerprint `430b44d1…` unchanged · `section-hash` of the AC section
  `9934e7be…` unchanged · `runner workflow-status` · `pr: state none`, `gates
  review_pending: true`.
- **The finding (E50)**: the plan is closed (P1–P13), the floor is met
  (merged 80.78% / own run 80.53%, no exemption), 14/14 obligations verified —
  and the only remaining work starts with a PR that does not exist. The branch
  is 115 commits ahead of `origin/main` (69 behind the base `230338229`);
  `gh pr list --head feat/1040-test-diet-coverage-floor --state all` → `[]`;
  `runner relay closeout 1040-test-diet-coverage-floor` · exit 1 ·
  `receipt: not-current` / `the close-out ladder runs when the relay is
  Complete` — the receipt binds an open PR's head (RELAY.md § Receipt
  boundary). So the coherence-review leg's first step (push, PR `Closes #1040`)
  and P14 (release settle, after the PR exists) cannot begin here: the lane
  never pushes on its own initiative and the branch is 115 ahead / 69 behind
  `origin/main` (AGENTS.md § Working rules — the owner integrates `main`, no
  rebase/force-push is authorized).
- Decision: **stop visibly with `Needs help`** rather than dispatch another
  leg. A successor would find the same state and add no evidence: nothing in
  the plan or the AC set is implementable without the PR. The human question
  is recorded in the baton (push + open the PR here, or handle it themselves;
  and whether to main-sync the 115-ahead branch).
- Record: E50 + the leg-22 `## Next` in
  `docs/features/1040-test-diet-coverage-floor/SPEC.md`; baton moved to
  `State: Needs help` with the concrete blocker; this entry. No source or test
  touched; no assertion weakened/deleted/skipped (IR3).
- Commits: unit-doc record → packet baton+log. Tree clean.
- Next: none dispatched. After the human answers: the close-out leg (push, PR
  `Closes #1040`, `/review-change` receipt at the PR head, record `Review:
  receipt current at <40-hex>[ · pr <url>]`, `runner relay check` PASS →
  `State: Complete`) then P14 (release settle via `runner roadmap rowUpsert`,
  `runner roadmap-settle` exits 0).

## Leg 23 (the close-out — PR opened, review run, fold, re-review, P14 settled, Complete)

- Owner instruction (leg 22 answer): "open pr and make all the reviews in relay
  legs as always".
- Opened PR [#1141](https://github.com/gtrabanco/agentic-workflow/pull/1141)
  (`Closes #1040`); push 1 pre-push gate PASS 20 steps (677s).
- Review (attempt 1 of 3, cycle 1, at the PR head `6c7592e52`): review-change
  coherence review, topology `review-topology@1` standard → fused-inline with
  review-verify isolated. Axes: review-code FAIL (3 WARNING fix-now + 3 SUGGESTION),
  review-security PASS, review-perf PASS (1 SUGGESTION), review-verify PASS
  (evidence re-run: test-economy-product 9/0, vocabulary-parity 40/0,
  normative-drift 24/0, test-budget 35/0, product-audit-surplus 17/0,
  test-economy-diet 4 surfaces 80.78% PASS). `self-supervising-diff` fired on 3
  supervisory surfaces (AGENTS.md, GATE_INVENTORY.md, vocabularies.ts) → the
  mandatory F1 finding (CRITICAL/blocking/source, route decision-required).
  Findings persisted: F1 (owner's call) + F2–F4 (review-code fix-now). R1
  REVIEW-FAIL; `review-change:fail` marker posted at the PR head.
- Fold (F2–F4): F2 = `test-budget --check` now refuses an empty coverage
  measurement scoped or not; F3 = the gate's measured surfaces derive from the
  workspace (`coverageSurfaceDirs`, pi-nan included — 5 surfaces); F4 = an
  unreadable `--paths` entry refuses instead of a silent ratio. Red-first
  `a6785b4ff` (observed red) → implementation `5dceb68bf` (test-budget 37/0,
  local-gate 91/0, bun check 468 files 0 errors).
- Re-review (attempt 2 of 3, cycle 2 of 2, delta): F2–F4 re-verified, gate step
  re-measured 5 surfaces PASS (aw 80.77% ok, schema 92.84% ideal, pi 89.70% ok,
  pi-core 93.84% ideal, pi-nan 97.17% ideal) → R2 REVIEW-PASS.
- P14: roadmap row 1040 settled to `done · [#1141](...#1141)` via
  `ceremony roadmap row-upsert`, `roadmap-settle` PASS, `docs-generate`
  emitted units.md.
- Receipt: `review-receipt emit --pr 1141 --head 717c97ac2 --scope-base main` →
  `review-change:pass` current at the PR head; `relay check` PASS (fingerprint
  `89995e98…`), `relay closeout` PASS → `/audit-pr
  https://github.com/gtrabanco/agentic-workflow/pull/1141`.
- Checks: gate receipt `current` + `degraded` (`partial-gate-selection` — the
  offline `--skip-network` subset; the full gate's `pi-compat-guard` fails on
  registry E404 for the unpublished local version — environment, not branch);
  `test-economy-diet` 5 surfaces PASS; corpus-delta-check PASS (findings −3
  fold delta, reviewMarks +1 review delta); unit-lineage LINEAGE OK; unit-doc
  validate ok; phase-lint PASS 6/6; ac-hash unchanged.
- Open: **F1** (self-supervising-diff decision-required) is the owner's call —
  the owner-approved plan P1/P6/P12 is the standing decision on those
  yardstick changes.
- Next: the owner runs `/audit-pr https://github.com/gtrabanco/agentic-workflow/pull/1141`
  (the merge gate) and merges. The relay is Complete.
