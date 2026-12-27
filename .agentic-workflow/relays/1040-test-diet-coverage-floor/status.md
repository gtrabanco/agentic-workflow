# Baton — 1040-test-diet-coverage-floor

State: Draft — awaiting approval
Legs: none → 1
Phase: P1

Review: no review yet (the coherence-review leg runs last; its close-out half
pushes the branch, opens the PR with `Closes #1040`, posts the `/review-change`
receipt at the PR head, records `Review: receipt current at <40-hex>[ · pr <url>]`
and runs `runner relay check 1040-test-diet-coverage-floor` to PASS before
`State: Complete`).

## Facts every leg carries

- Unit doc: `docs/features/1040-test-diet-coverage-floor/SPEC.md` (ac-hash
  frozen `9934e7bea4592fcb2a824fd26dad27de5cc8a160e9042fe210c0a5ed3b040e07`);
  tasks P1–P14, phase-lint fingerprint
  `430b44d19fe66bdcbddebcdc6796212e9c905e3e3c04a38c679e0b47e7fcb6fc`.
- Ledgers: `planning-obligations.md` (O1–O14), `planning-evidence.md`
  (PE-001…008), `decisions.md` (D1–D12 + residual-promise@1), `sources.md`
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

## Environment notes

- `runner memory probe` is degraded (session-ambiguity) — record and continue.
- Tool choice every turn: `bun` before `node`, `rg` before `grep`.
- An existing `.pi/vehicle.env` arms the working-tree runner; the relation
  chart's runner commands resolve through it.
