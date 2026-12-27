# Baton — 1040-test-diet-coverage-floor

State: Active
Legs: 1 → 2
Phase: P1 done → P2

Review: no review yet (the coherence-review leg runs last; its close-out half
pushes the branch, opens the PR with `Closes #1040`, posts the `/review-change`
receipt at the PR head, records `Review: receipt current at <40-hex>[ · pr <url>]`
and runs `runner relay check 1040-test-diet-coverage-floor` to PASS before
`State: Complete`).

## Progress (leg 1 — P1 complete)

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

## Remaining gaps to the goal (P2–P14)

- P2 coverage measurement core in `packages/agentic-workflow/src/test-budget/index.ts`
- P3 baseline re-registration (`scripts/coverage-baseline.json`)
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
