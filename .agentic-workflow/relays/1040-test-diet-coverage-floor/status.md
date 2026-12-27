# Baton — 1040-test-diet-coverage-floor

State: Active
Legs: 2 → 3
Phase: P3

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

## Progress (leg 2 — P2 complete)

- P2 landed: `COVERAGE_FLOOR = 80` / `COVERAGE_IDEAL = 90` (frozen, published),
  `parseLcov(lcovText)` (records `{file, lines, covered}`), `coverageRows(records,
  {root, cwd})` (per-surface line attribution over real `src/`; generated
  `dist/` excluded from the denominator; 80/90 classification → `under-floor` /
  `ok` / `ideal`; a surface with zero recorded lines yields no row, never a
  silent pass), and the schema package's `COVERAGE_EXEMPTION_GROUNDS` /
  `COVERAGE_VERDICT_FIELDS` re-exported from their one home (IR1), in
  `packages/agentic-workflow/src/test-budget/index.ts`.
- Red-first: suite `5e3e59c31` (14 pass / 4 fail at base — the four new
  exports undefined); implementation `e612b9187`; unit-doc log/evidence
  `1ba9aa1bf`.
- Live measurement (E18): `bun test --coverage --coverage-reporter=lcov
  test/test-budget.test.ts` in `packages/agentic-workflow` → 18 pass / 0 fail,
  35 lcov records → the reader attributes `packages/agentic-workflow` at
  31.09% lines on that narrow single-suite run (module surfaces only). The
  lcov `SF:` paths resolve against the measurement cwd; cross-package
  `../agentic-workflow-schema/dist/*` records are excluded as `dist/`.
- Checks: `bun test packages/agentic-workflow/test/test-budget.test.ts` 18/0 ·
  `bun run --cwd packages/agentic-workflow typecheck` 0 errors (452 files) ·
  full crate suite `run-root-suite.ts` exit 0 (213 PASS, 0 FAIL) · schema
  parity 40/0 · normative-drift 24/0 · `test-obligation-tags` PASS 86 suites
  0 findings · `red-first` PASS 0 findings · `unit-doc validate` ok ·
  `phase-lint` PASS 6/6 (fingerprint unchanged `430b44d1…`) · `relay check`
  PASS.
- Obligations/planning-evidence updated: O12 `partial` (the unmeasurable path
  yields no row now; the named refusal prints in P4/P5), PE-001 and PE-002
  `confirmed`.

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
- `.changeset/1040-test-diet-coverage-floor.md`: schema minor + pi minor (the
  `skills/` content travels with the pi package — version-parity content gate).
- `envelope.schema.json` NOT changed: the `test-budget@1` receipt is not Envelope
  v2 (its `detail` is schema-unconstrained; no detail key is added). Recorded as
  O13 `verified (n/a — ...)`.
- Commits: red-first `4a2c7cd12`; implementation `efaa2b6e5`; unit-doc log/evidence
  `453cf3530`; baton `chore(1040)`.
- Checks: parity 40/0 · normative-drift 24/0 · schema package 1289/0 ·
  test-economy-product 6/0 · skill-context --documents PASS (9) · --routes PASS
  (15) · red-first PASS (0 findings) · lint-changeset ok · version-parity
  --content PASS · phase-lint PASS (fingerprint `430b44d1…`) · unit-doc validate
  ok.
- Conductor re-verified at the reconciliation head (all green; tree clean).

## Remaining gaps to the goal (P3–P14)

- P3 baseline re-registration (`scripts/coverage-baseline.json`) — note: the
  baseline's own `command` field is `bun test --coverage --coverage-reporter=text
  --timeout=<package budget> <package test files>`; P2's reader consumes lcov,
  so P3's re-registration should measure with `--coverage-reporter=lcov` per
  package (or read the text reporter's table) and record the command it ran
- P4 exemption carrier + validation (`packages/<pkg>/coverage-exemptions.json`)
- P5 receipt composition + `--check` — the crate must import the two new refusal
  values and `COVERAGE_EXEMPTION_GROUNDS` / `COVERAGE_VERDICT_FIELDS` from the
  schema package (never a local copy); the crate README test-budget rows widen.
- P6 gate wiring (`test-economy-diet` offline step, pre-push budget class row)
- P7–P10 host remediation (pi-nan, schema, pi pilot, pi-core + aw)
- P11 product-audit fuga-detector posture
- P12 prod-distribution (template page, pin, normative-surfaces row already partly
  landed in P1 — extend/reconcile), migration note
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
- Ledgers: `planning-obligations.md` (O1–O14; O2 and O13 `verified`), `planning-evidence.md`
  (PE-001…008), `decisions.md` (D1–D13 + residual-promise@1), `sources.md`
  (INV-001…016, CLAIM-001…003). Update obligation rows to `verified` with their
  evidence as the phases close them.
- Tier map (triage): research: cheap, design: strong, plan: cheap,
  implement: cheap, tests: strong, evidence: strong, review: strong, docs:
  cheap, release: strong. Phases run one leg each, tier from the implemented
  step.
- The two red-first suites per change: schema parity/normative-drift (P1) and
  the crate's `test-budget` suite (P2–P5) — each new case line lands observed
  red in its own commit before the implementation commit (`scripts/red-first.ts`
  verifies the ordering; name both SHAs in the `## Log` E-lines).
- The crate suite is slow: `run-root-suite.ts` over `packages/agentic-workflow/test`
  takes ~8 min (213 files, `workflow-status-sensor` alone ~49 s) — plan the
  gate legs with that wall in mind; the one-file validator suite is <1 s.
- The lcov `SF:` paths are cwd-relative: `bun test --coverage` run from a package
  dir writes `src/...` for its own sources and `../<other>/dist/...` for cross-
  package imports — pass `{root, cwd}` to `coverageRows`, never assume repo-relative
  `SF:` paths.
- CP: `scripts/` is exempt from the ladder AND from the coverage surfaces
  (`packageSurface` returns `scripts`/`tests` for those, but `coverageRows`
  requires a `packages/<pkg>/src/` path) — the clamp measures only the four
  package surfaces (`packages/<pkg>/src/`), never the gate scripts.
- Gate wiring (P6) updates `tests/local-gate.test.ts`'s pinned step-id list and
  `scripts/pre-push-budget.json`'s class rows in the same commit; the measured
  wall comes from a live run, never an estimate.
- Remediation phases (P7–P10) never weaken, delete or skip an assertion (IR3);
  deletion of dead code rides the consumer sweep's receipts (D10) and the
  retirement rules (negative-capability pin + before/after counts).
- P12's distribution surfaces are proven in scratch (`mktemp -d`, network
  isolated) before any tree byte; the pin's ROOT is the parent of `tests/`.
- P1 drift coupling (learned): adding a value to `GATE_REJECTION_TYPES` makes
  `value-not-named` fire on the `gate-rejection-vocabulary` must-name surface
  unless some `normative-surfaces@1` fenced block prints
  `GATE REJECTION — <type>`. The two diet refusals now print in
  `skills/unit-lane/references/TESTS.md`'s `coverage-diet@1` block. Keep that
  block when P12 reworks TESTS.md.

## Environment notes

- `runner memory probe` is degraded (session-ambiguity) — record and continue.
- Tool choice every turn: `bun` before `node`, `rg` before `grep`.
- An existing `.pi/vehicle.env` arms the working-tree runner; source it (`. .pi/vehicle.env`)
  to use `$AGENTIC_WORKFLOW_RUNNER`.
- No blockers.
