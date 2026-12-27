# Baton — 1040-test-diet-coverage-floor

State: Active
Legs: 4 → 5
Phase: P5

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

## Remaining gaps to the goal (P5–P14)

- P5 receipt composition + `--check` — one envelope carrying ratio + coverage
  verdicts (D7) built on the P2 reader and the P4 validator; the crate must
  import `COVERAGE_EXEMPTION_GROUNDS` / `COVERAGE_VERDICT_FIELDS` from the
  schema package; `--check` exit semantics (clean 0 / violated 1, printing
  the `GATE REJECTION — <type>` trace on a violation); IR12 stderr separation;
  crate README's test-budget rows + usage token updated.
- P6 gate wiring (`test-economy-diet` offline step, pre-push budget class row,
  measured wall)
- P7–P10 host remediation (pi-nan, schema, pi pilot, pi-core + aw)
- P11 product-audit fuga-detector posture
- P12 prod-distribution (template page, pin, normative-surfaces row already
  partly landed in P1 — extend/reconcile), migration note, AGENTS.md line
- P13 verification gate · P14 release settle (the coherence-review leg closes out)

- P2 landed: `COVERAGE_FLOOR = 80` / `COVERAGE_IDEAL = 90` (frozen, published),
  `parseLcov(lcovText)` (records `{file, lines, covered}`), `coverageRows(records,
  {root, cwd})` (per-surface line attribution over real `src/`; generated
  `dist/` excluded from the denominator; 80/90 classification → `under-floor` /
  `ok` / `ideal`; a surface with zero recorded lines yields no row, never a
  silent pass), and the schema package's `COVERAGE_EXEMPTION_GROUNDS` /
  `COVERAGE_VERDICT_FIELDS` re-exported from their one home (IR1), in
  `packages/agentic-workflow/src/test-budget/index.ts`.
- Red-first: suite `5e3e59c31` (14 pass / 4 fail at base); implementation
  `e612b9187`; unit-doc log/evidence `1ba9aa1bf`.
- Checks: `test-budget.test.ts` 18/0 · `typecheck` 0 errors · crate suite
  exit 0 (213 PASS, ~8 min) · schema parity 40/0 · normative-drift 24/0 ·
  `test-obligation-tags` PASS · `red-first` PASS · `unit-doc validate` ok ·
  `phase-lint` PASS · `relay check` PASS.
- Obligations/planning-evidence: O12 `partial`, PE-001 and PE-002 `confirmed`.

## Progress (leg 1 — P1 complete, reconciled by the conductor)

- P1 landed: `COVERAGE_EXEMPTION_GROUNDS` (sorted, frozen) + `COVERAGE_VERDICT_FIELDS`
  + `coverage-under-floor`/`exemption-ungrounded` in `GATE_REJECTION_TYPES`
  (`packages/agentic-workflow-schema/src/vocabularies.ts` + `index.ts` exports).
- POLICY.md §8 `gate-rejection-vocabulary@1` restatement rows added; a
  `coverage-diet@1` grammar block carrying the two `GATE REJECTION — <type>`
  traces was added to `skills/unit-lane/references/TESTS.md` § Test-economy
  contract; two `normative-surfaces@1` rows (`coverage-exemption-ground`,
  `coverage-diet-grammar`) added; AGENTS.md budgets re-pinned
  (`docs/workflow/SKILL_CONTEXT_BUDGETS.json` 870 / 268 / 19,150).
- `.changeset/1040-test-diet-coverage-floor.md`: schema minor + pi minor.
- `envelope.schema.json` NOT changed (D14; O13 `verified (n/a — …)`).
- Commits: red-first `4a2c7cd12`; implementation `efaa2b6e5`; unit-doc log/evidence
  `453cf3530`.
- Checks: parity 40/0 · normative-drift 24/0 · schema package 1289/0 ·
  test-economy-product 6/0 · skill-context PASS · red-first PASS ·
  lint-changeset ok · version-parity --content PASS · phase-lint PASS ·
  unit-doc validate ok.

## Remaining gaps to the goal (P5–P14)

- P5 receipt composition + `--check` — the crate must import
  `COVERAGE_EXEMPTION_GROUNDS` / `COVERAGE_VERDICT_FIELDS` and the two refusal
  values from the schema package (never a local copy); the crate README
  test-budget rows widen; `--check` exit semantics (clean 0 / violated 1);
  IR12 stderr separation; the receipt built on the P2 reader and the P4
  validator.
- P6 gate wiring (`test-economy-diet` offline step, pre-push budget class row,
  measured wall)
- P7–P10 host remediation (pi-nan, schema, pi pilot, pi-core + aw)
- P11 product-audit fuga-detector posture
- P12 prod-distribution (template page, pin, normative-surfaces row already
  partly landed in P1 — extend/reconcile), migration note, AGENTS.md line
- P13 verification gate · P14 release settle (the coherence-review leg closes out)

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
- Ledgers: `planning-obligations.md` (O1–O14; O1, O2, O3, O8, O13 `verified`;
  O12 `partial`), `planning-evidence.md` (PE-001…008; PE-001/PE-002/PE-006
  confirmed), `decisions.md` (D1–D17 + residual-promise@1), `sources.md`
  (INV-001…016, CLAIM-001…003).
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
- Packet files are guarded: write them with the `write`/`edit` tools, never a
  bash heredoc.

## Environment notes

- `runner memory probe` is degraded (session-ambiguity) — record and continue.
- Tool choice every turn: `bun` before `node`, `rg` before `grep`.
- An existing `.pi/vehicle.env` arms the working-tree runner; source it (`. .pi/vehicle.env`)
  to use `$AGENTIC_WORKFLOW_RUNNER`; unit-doc ops take the slug first
  (`runner unit-doc 1040-test-diet-coverage-floor validate`).
- No blockers.
