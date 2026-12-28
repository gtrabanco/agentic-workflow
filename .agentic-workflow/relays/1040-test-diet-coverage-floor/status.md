# Baton — 1040-test-diet-coverage-floor

State: Active
Legs: 7 → 8
Phase: P8

## Progress (leg 7 — P7 complete)

- P7 landed: the `dist/` fold and the `--paths` scope in
  `packages/agentic-workflow/src/test-budget/index.ts`.
  `sourceOfBuiltRecord` resolves a built `packages/<pkg>/dist/<module>.{js,mjs,cjs}`
  record against `packages/<pkg>/src/<module>.{ts,tsx,mts,js,mjs,cjs}` on disk
  and folds it onto that surface; a dist record with no source module behind
  it (generated data, an embedded copy) contributes to no row. A `scopes`
  filter threads through `coverageRows` / `validateCoverageExemptions` /
  `composeReceipt`; a scope selects the surface its path belongs to (never a
  subset of its lines); `--check --paths <p>` with no measured surface under
  the scope refuses by name and exits 1 (fail closed).
- This unblocked P7's real finding: before the fold every dist-built package
  measured NOTHING (`--check --paths packages/pi-nan-agentic-workflow` exited 0
  on an empty receipt), so P7's validator would have passed vacuously.
- Commits: `e91e58691` (red-first, 31 pass / 4 fail at base) → `411eaead0`
  (implementation) → `efc7c7d9c` (scope names the surface) → `a3e412879`
  (unit-doc log/evidence/obligations + re-registered baseline). D18 in
  decisions.md.
- Measured: pi-nan **97.17% lines** (721/742, state ideal, 138 pass / 0 fail,
  5.39s) — the P7 validator passes; pi-agentic-workflow **89.70%** (state ok),
  schema 92.84% (ideal), pi-core 93.84% (ideal), agentic-workflow **69.33%
  under-floor** (P10's remediation). The gate's `test-economy-diet` run (518s,
  `--jobs 1`) now reports **4 surfaces** instead of 3: the P9 finding from
  leg 6 is resolved by the fold.
- Dead-module consumer sweep (D10): of the issue's eight names only
  `extension/index` and `extension/relay-dispatch-wiring` exist, both with
  consumers — no dead module to delete, no deletion authority invoked.
- Checks: `test-budget.test.ts` 35/0 · `typecheck` 0 errors (452 files) ·
  `test-economy-product` 6/0 · `normative-drift` 24/0 · `red-first` PASS 49
  pairs / 0 findings · `test-obligation-tags` 86 suites / 0 findings ·
  `unit-doc validate` ok · `phase-lint` PASS 6/6 fingerprint `430b44d1…` ·
  `docs-generate --check` PASS · `prose-gate-inventory` PASS ·
  `skill-context --documents` PASS 9 · `tests/local-gate.test.ts` 90/0 ·
  `tests/run-root-suite.test.ts` 85/0 (one 5s per-test timeout on a first run
  under load — flaky, clean on re-run and with the changes stashed).

## Progress (leg 6 — P6 complete)

- P6 landed: the `test-economy-diet` step in `scripts/local-gate.ts`
  (`treeState: true`, `fullGateOnly: true`, `tests: false`, inserted before
  `skill-context-budgets`), its `run` measuring each host package with `bun test
  --coverage --coverage-reporter=lcov --parallel=<job cap> test/` (paths
  normalized to repo-relative, merged via `parseCoverageLcov` /
  `mergeCoverageRuns`) and calling `runner test-budget --check --coverage <tmp>
  --cwd <root>`. `fullGateOnly` is a new step flag: the pre-push
  `--skip-network` subset skips it (owner decision 2026-12-27 — "1st judge, 2nd
  run with --skip-network"). `DEPS["test-economy-diet"] = [workspace-install,
  schema-build]`. `tests/local-gate.test.ts` pinned ids + offline planned lists
  and `tests/release-workflows.test.ts`'s ids list updated; the budget's note
  records the measured wall (class rows unchanged — the step is off the push
  path).
- Also fixed in the same leg: the `prose-gate-inventory` fault P1 left (two
  normative surfaces claimed by no inventory row → cited in the
  `normative-surface-grammar` row, verdict PASS); the changeset now declares
  `@gtrabanco/agentic-workflow` (the crate ships the clamp; that was the
  pre-existing `version-parity-gate --content` failure making 4
  `tests/local-gate.test.ts` cases red at base).
- Commits: red-first `ce034fe05` (83 pass / 7 fail) → impl `3975ed82f` →
  changeset `9256d6fb0` → unit-doc log/evidence `a8dd3fe5d`. E28/E29 + P6 lines
  in the unit doc; O6 `verified`.
- Checks: `tests/local-gate.test.ts` 90/0 · `tests/release-workflows.test.ts`
  37/0 · `packages/agentic-workflow/test/prose-gate-inventory.test.ts` 22/0 ·
  `version-parity-gate --content` PASS · `red-first` PASS 49 pairs / 0 findings ·
  `runner prose-gate-inventory --repo .` PASS · `docs-generate --check` PASS ·
  `unit-doc validate` ok · `phase-lint` PASS 6/6 fingerprint `430b44d1…` ·
  `skill-context --documents` PASS 9 · `normative-drift` 24/0 (with
  `--timeout=60000`; at bun's 5s default one spawn case times out under load).
- Live step run (`bun scripts/local-gate.ts --only test-economy-diet --jobs 1`):
  measured all four host packages, printed `TEST BUDGET COVERAGE — 3
  surface(s)` (aw 69.32% under-floor · schema 100.00% ideal · pi-core 93.84%
  ideal), `GATE REJECTION — coverage-under-floor`, exit 1 — expected: the tree
  is not compliant until P7–P10. Step wall 855s under load 12 (287s at load ~5
  on a quiet box). `--skip-network --only test-economy-diet` prints `nothing to
  run — every selected step is skipped`.
- **RESOLVED at leg 7 (the dist fold + the `--paths` scope):** the P9 finding
  above stands corrected — `coverageRows` now folds a built `dist/` record
  back onto its `src/` module, so pi measures 89.70% (state ok) and the
  gate's step reports 4 surfaces. `--check --paths <pkg>` selects the surface
  and refuses by name when nothing is measured.


Review: no review yet (the coherence-review leg runs last; its close-out half
pushes the branch, opens the PR with `Closes #1040`, posts the `/review-change`
receipt at the PR head, records `Review: receipt current at <40-hex>[ · pr <url>]`
and runs `runner relay check 1040-test-diet-coverage-floor` to PASS before
`State: Complete`).

## Leg discipline (binding — leg 1 stalled in a narration loop)

Leg 1 completed every deliverable but never fired its hand-off: after its last
gate ran it degraded into self-narration ("Let me … (Stopping.)" fragments,
~60 turns) instead of dispatching. D15 (decisions.md) records the audit. Every
leg obeys:

1. **Work → verify → log → dispatch, in that order, once.** A leg's terminal
   action is exactly one `dispatch_relay` call (or a visible stop with a stated
   reason); re-deriving the hand-off is out of scope for the leg.
2. **The dispatch note is informational.** At `relay check` PASS with
   `dispatch: unresolved — … the cheap tier's route is not configured`,
   dispatch with NO `model` field (inherit; the 1109 precedent). It is not an
   open question, never a reason to read config files, never a reason to edit
   the packet beyond the baton update.
3. **Loop circuit-breaker.** If your own turn's text has already repeated a
   "Let me … (Stopping.)"-style fragment more than twice without a settling
   action: stop narrating, take the action or end leg reporting STOP and where
   you stopped. A leg never narrates its way past its own closure boundary.
4. **Packet documents are written through the `write`/`edit` tools only** —
   a `bash` heredoc/append to a packet file is refused by the guard (leg 3
   hit it; the `edit` tool path works).

## Progress (leg 5 — P5 complete)

- P5 landed: `composeReceipt(changes, records, {root, cwd})` returns one
  `test-budget@1` receipt carrying the ratio verdict + the per-surface coverage
  rows (D7, AC1) + the diet verdict `{violated, refusal, exemptions}`;
  `checkExit(receipt)` 0 clean / 1 violated; `formatCoverageCheck` prints the
  fixed `TEST BUDGET COVERAGE —` block; `--check --coverage <lcov> [--cwd <dir>]
  [--json]` reads the lcov, composes the receipt, prints the block (or JSON)
  and the `GATE REJECTION — <type>` trace on a violation, exiting 1
  fail-closed; `--cwd` names the directory the lcov `SF:` paths are relative
  to; `createFeedback` keeps progress on stderr (IR12). The crate README
  test-budget row + usage token, the `RUNNER.md` row and the help registry
  `test-budget` flags (`--check`, `--coverage`, `--cwd`) widened.
- Red-first `897150638` (24 pass / 5 fail at base) → implementation `3093830a0`
  → CLI-boundary case `cdfda69d3` → unit-doc log/evidence `cc15d5dc5`.
- E26/E27 + P5 lines in the unit doc; O4/O11 `verified`.
- Checks: `test-budget.test.ts` 30/0 · `typecheck` 0 errors (452 files) ·
  `red-first` PASS 0 findings · `runner.dispatch` 7/0 · `cli.surface` 13/0 ·
  `vocabulary-parity` 40/0 · `normative-drift` 24/0 · `test-economy-product`
  6/0 · `cli-coverage` 11/0 · `aot-contract-prose` 6/0 · `release` 72/0 ·
  `test-obligation-tags` PASS · `unit-doc validate` ok · `phase-lint` PASS 6/6
  fingerprint `430b44d1…` · `docs-generate --check` PASS · `skill-context
  --documents` PASS 9 · `--routes` PASS 15. Live `--check` on a real pi-core
  lcov run: exit 1, `GATE REJECTION — coverage-under-floor` on stdout,
  `feedback:` on stderr. Crate full suite (`bun run --cwd packages/agentic-workflow
  test`) was killed at its 900s wall after 115 PASS / 0 FAIL (213 suites, ~8
  min expected; the touched + pinning suites above are green).

## Remaining gaps to the goal (P8–P14)

- P8 host remediation schema · P9 pi (the calibration pilot) · P10 pi-core +
  aw. Post-fold measurements (leg 7): aw **69.33% under-floor** (P10), schema
  92.84% ideal, pi 89.70% ok, pi-core 93.84% ideal, pi-nan 97.17% ideal.
- P11 product-audit fuga-detector posture
- P12 prod-distribution (template page, pin, normative-surfaces row already
  partly landed in P1 — extend/reconcile), migration note, AGENTS.md line
- P13 verification gate · P14 release settle (the coherence-review leg closes out)

## Progress (leg 4 — P4 complete)

- P4 landed: `validateCoverageExemptions(records, {root, cwd})` + `formatRejection`
  in `packages/agentic-workflow/src/test-budget/index.ts` — the exemption
  carrier `packages/<pkg>/coverage-exemptions.json` (D6), citation resolution
  against the tree, and the two fail-closed refusals `coverage-under-floor`
  (no grounded exemption) / `exemption-ungrounded` (ground outside
  `COVERAGE_EXEMPTION_GROUNDS`, empty evidence, unresolvable citation). A
  surface at or above the floor needs no exemption; the first refusal wins.
- Red-first `a52e6e582` (18 pass / 6 fail at base) → implementation
  `e81435201` → unit-doc log/evidence `bb504781c` → known-issues `49b965d77`.
- E24/E25 + P4 lines in the unit doc; O1/O3 `verified`, PE-006 `confirmed`.
- Checks: `test-budget.test.ts` 24/0 · `typecheck` 0 errors · `red-first` PASS
  0 findings · `test-economy-product` 6/0 · normative-drift 24/0 ·
  `test-obligation-tags` PASS · `unit-doc validate` ok · `phase-lint` PASS 6/6
  fingerprint `430b44d1…` · `docs-generate --check` PASS · `runner.dispatch`
  7/0. Root suite `--jobs 4`: two pre-existing environment failures named in
  the unit doc's known-issues (`reading-coverage` unrowed on the leg-0 pre-spec
  `e59bcfa36`; `red-first.test.ts` O4 5s per-test timeout while
  `bun scripts/red-first.ts` runs PASS) — not P4 regressions.

## Facts every leg carries

- **The dist fold (D18, leg 7)**: a built `packages/<pkg>/dist/<module>.{js,mjs,cjs}`
  record folds back onto its `src/` module (`sourceOfBuiltRecord` resolves it
  on disk against `.ts/.tsx/.mts/.js/.mjs/.cjs`); a dist record with no source
  module behind it (generated data, an embedded copy) contributes to no row.
  Without this fold `coverageRows` dropped every dist record and a dist-built
  package (`pi-agentic-workflow`, `pi-nan-agentic-workflow`) measured NOTHING.
- **`--paths` scope semantics**: a scope selects the surface its path belongs
  to (never a subset of its lines); `--check --paths <p>` with no measured
  surface under the scope refuses by name and exits 1 (fail closed).
- **Merged gate receipt vs a package's own run**: the gate merges every host
  package's lcov, so values differ (schema 92.84% merged / 91.93% own;
  pi-core 93.84% merged / 78.84% own; pi 89.70% merged / 89.74% own). The
  baseline's `lines` cell is the merged value; own-run values are the D17
  history. `COVERAGE_PACKAGES` in `scripts/local-gate.ts` holds the other
  four — **pi-nan is not in the gate's merged list yet**.
- `Deepseek` legs tend to narration loops at their closure boundary (leg 1,
  reconciled): the Leg discipline section above is binding — work → verify →
  log → dispatch once; the dispatch note is informational (dispatch, no model
  field); the loop circuit-breaker stops narration, takes the action or reports
  STOP.
- Unit doc: `docs/features/1040-test-diet-coverage-floor/SPEC.md` (ac-hash
  frozen `9934e7bea4592fcb2a824fd26dad27de5cc8a160e9042fe210c0a5ed3b040e07`);
  tasks P1–P14, phase-lint fingerprint
  `430b44d19fe66bdcbddebcdc6796212e9c905e3e3c04a38c679e0b47e7fcb6fc`.
- Ledgers: `planning-obligations.md` (O1–O14; O1, O2, O3, O4, O8, O11, O13
  `verified`; O12 `partial`), `planning-evidence.md` (PE-001…008;
  PE-001/PE-002/PE-006 confirmed), `decisions.md` (D1–D17 +
  residual-promise@1), `sources.md` (INV-001…016, CLAIM-001…003).
- Tier map (triage): research: cheap, design: strong, plan: cheap,
  implement: cheap, tests: strong, evidence: strong, review: strong, docs:
  cheap, release: strong. Phases run one leg each.
- The two red-first suites per change: schema parity/normative-drift (P1) and
  the crate's `test-budget` suite (P2–P5) — each new case line lands observed
  red in its own commit before the implementation commit (`scripts/red-first.ts`
  verifies the ordering; name both SHAs in the `## Log` E-lines).
- The crate suite is slow: `run-root-suite.ts` over `packages/agentic-workflow/test`
  takes ~8 min (213 files). The aw coverage run is ~13 min in one process.
- Two pre-existing test-environment failures the review leg should not
  misread as regressions: `tests/reading-coverage.test.ts` reports `unrowed`
  for `docs/pre-spec/2026-12-27-1040-test-diet-coverage-floor.md` (landed at
  leg 0 `e59bcfa36`); `tests/red-first.test.ts` case O4 times out at bun's 5s
  per-test default under solo load while `bun scripts/red-first.ts` itself
  runs PASS. Both are named in the unit doc's known-issues.
- The lcov `SF:` paths are cwd-relative: `bun test --coverage` run from a package
  dir writes `src/...` for its own sources and `../<other>/dist/...` for cross-
  package imports — pass `{root, cwd}` to `coverageRows`, never assume repo-
  relative `SF:` paths. A cross-package record is attributed to the package
  that owns its source (schema's sources enter every run through the built
  `dist/` the other packages import).
- CP: `scripts/` is exempt from the ladder AND from the coverage surfaces
  (`coverageRows` requires a `packages/<pkg>/src/` path).
- Gate wiring (P6) landed: the `test-economy-diet` step is `treeState: true`,
  `fullGateOnly: true`, `tests: false`, inserted before
  `skill-context-budgets`; the new `fullGateOnly` flag is what the pre-push
  `--skip-network` subset stands down (owner decision 2026-12-27). Its `run`
  measures each host package with `bun test --coverage --coverage-reporter=lcov
  --parallel=<job cap> test/` and merges via `parseCoverageLcov` /
  `mergeCoverageRuns` (repo-relative, hit sums), then spawns `runner test-budget
  --check --coverage <tmp> --cwd <root>`. `scripts/pre-push-budget.json`'s class
  rows are unchanged (the step is off the push path); its `measurement.note`
  carries the wall.
- `tests/local-gate.test.ts` pinned the step ids AND
  `tests/release-workflows.test.ts` pins them again by regex over
  `scripts/local-gate.ts` (4-space `id: "..."` lines): a new step id updates
  BOTH lists. The offline planned-list expectations read
  `STEPS.filter(!step.network && !step.fullGateOnly)` — a new full-gate-only step
  must be excluded there too.
- The changeset must declare every package whose files the PR changed: P5
  changed `packages/agentic-workflow` with no changeset entry, which made
  `version-parity-gate --content` red and 4 `tests/local-gate.test.ts` cases fail
  at base. Leg 6 added `"@gtrabanco/agentic-workflow": minor` (commit
  `9256d6fb0`) — the suite is 90/0 now.
- The `--skip-network` planned-list message now says `skipping N offline step(s)`
  (it covers both `network` and `fullGateOnly` steps).
- `prose-gate-inventory` (`runner prose-gate-inventory --repo .`) fails when a
  `normative-surfaces@1` id is claimed by no `GATE_INVENTORY.md` row: P1 added
  two surfaces and skipped the `normative-surface-grammar` row's `surfaces`
  column; leg 6 cited both there (verdict PASS). Run that command whenever
  AGENTS.md's normative-surfaces block or `GATE_INVENTORY.md` moves.
- Remediation phases (P7–P10) never weaken, delete or skip an assertion (IR3);
  deletion of dead code rides the consumer sweep's receipts (D10).
- P12's distribution surfaces are proven in scratch (`mktemp -d`, network
  isolated) before any tree byte; the pin's ROOT is the parent of `tests/`.
- P1 drift coupling: adding a value to `GATE_REJECTION_TYPES` makes
  `value-not-named` fire on the `gate-rejection-vocabulary` must-name surface
  unless some `normative-surfaces@1` fenced block prints
  `GATE REJECTION — <type>` (the `coverage-diet@1` block in TESTS.md). Keep it
  when P12 reworks TESTS.md.
- `docs-generate --check` can be drifty for reasons unrelated to your diff
  (the branch base was stale): run `runner docs-generate` and commit the two
  regenerated files rather than hand-editing them.
- `runner test-budget --check` needs a measurement: `--coverage <lcov>` names
  the lcov file, `--cwd <dir>` the directory its `SF:` paths are relative to
  (default: the process cwd) — a gate step must point both at the package dir a
  lcov run wrote (`packages/<pkg>/coverage/lcov.info`), or produce the lcov
  first. The `--check` CLI exits 1 with `GATE REJECTION — <type>` on stdout
  while `feedback:` stays on stderr.
- Packet files are guarded: write them with the `write`/`edit` tools, never a
  bash heredoc.

## Environment notes

- `runner memory probe` is degraded (session-ambiguity) — record and continue.
- Tool choice every turn: `bun` before `node`, `rg` before `grep`.
- An existing `.pi/vehicle.env` arms the working-tree runner; source it (`. .pi/vehicle.env`)
  to use `$AGENTIC_WORKFLOW_RUNNER`; unit-doc ops take the slug first
  (`runner unit-doc 1040-test-diet-coverage-floor validate`).
- `unit-doc <slug> provenance` WRITES the stamp with this checkout's
  versions (5.0.3 / unit-doc@2) — never run it on the unit doc; it rewrites
  the 5.1.0-canary stamp. Reverted with `git checkout` at leg 6.
- `tests/local-gate.test.ts` at base: 85 pass / 4 fail — the 4 fail because
  `version-parity-gate --content` refuses (crate ships changed content with no
  changeset entry; pre-existing, also red at HEAD~1). **Fixed at leg 6** by the
  changeset entry (`9256d6fb0`): the suite is 90/0.
- `tests/bench-aot.test.ts` fails in this worktree (compiled bench binary
  absent) and bails a `--skip-network` gate run at `root-suite`.
- Host: 6 vCPU, load average ~5 during leg 6 measurements.
- No blockers.
