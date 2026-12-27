# Baton — 1040-test-diet-coverage-floor

State: Active
Legs: 5 → 6
Phase: P6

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

## Remaining gaps to the goal (P6–P14)

- P6 gate wiring (D8): the offline step `test-economy-diet` (`runner test-budget
  --check <lcov source>`) in `scripts/local-gate.ts`, the pinned ids list in
  `tests/local-gate.test.ts` + the class row in `scripts/pre-push-budget.json` +
  the measured wall in the same change. NOTE the `--check` CLI needs an lcov
  source — P6 decides where it comes from (a `--coverage <lcov>` file a step
  produces, or a measurement the step runs), and that wiring is its slice.
- P7–P10 host remediation (pi-nan, schema, pi pilot, pi-core + aw)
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
- Gate wiring (P6) updates `tests/local-gate.test.ts`'s pinned step-id list and
  `scripts/pre-push-budget.json`'s class rows in the same commit; the measured
  wall comes from a live run, never an estimate.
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
- No blockers.
