# Baton — 1169-test-budget-progressive-coverage-seam

State: Draft — awaiting approval
Legs: none → 1
Phase: P1
Location: branch `feat/1169-test-budget-progressive-coverage` @ `c245a9dbf`
  (origin/main tip; the unit doc at `7922c5062`, plan commit)
Progress: the plan is closed (P1–P6, phase-lint PASS 6/6, fingerprint
  `bcc494e2e8…`); the unit doc's `## Log` carries E1 (tier classify, docs-only
  pre-spec state) and the memory-probe degradation is recorded there at `E2`
  (below); the packet's gates below are green.
Evidence: `docs/features/1169-test-budget-progressive-coverage-seam/SPEC.md` ·
  its `## Log` `E` lines, never copied here
Gaps: P1–P6 unexecuted; coherence review pending; PR and receipt pending
Checks: `unit-doc validate` exit 0 · `phase-lint` PASS 6/6 · `relay check` PASS
  (after this baton's write) · `relays budget` within ceiling
Review: pending
Blockers: awaiting the owner's seam answer (relay legs vs inline) — the triage
  prints `relay-seam: ask`; on the relay answer this baton moves `State: Active`
  and leg 1 = P1 dispatches.

## Leg discipline (every leg reads this before acting)

- One leg = one phase (`P<n>` is the baton's cursor). Never run a second phase
  in the same session. Never hand off inline while a Relay packet exists.
- Work order inside a leg: research the phase's read set (the unit doc's
  `Relevant files:` for that P<n> plus the references its tasks name) →
  implement → run the phase's own validator(s) → commit → record the unit doc's
  `P`/`E` progress + evidence lines → refresh this baton → append
  `log.md`'s `## Leg <n>` entry → dispatch the next leg (below) as the session's
  final action. Nothing follows a dispatch but a short summary.
- **End-of-leg closure (the 1040 lesson):** finish the dispatch yourself. Do not
  narrate past your last real action; the turn ends with
  `agentic_workflow_dispatch_relay(packet: ".agentic-workflow/relays/1169-test-budget-progressive-coverage-seam", leg: "<n+1>")`
  exactly once. An informational `dispatch:` note is not a question.
- Tool choice every turn: `bun` before `node`, `rg` before `grep`.
- The gate is `bun scripts/local-gate.ts` (a phase only runs it when its
  validator names it). Environment notes for every leg:
  - `runner memory probe` is degraded (session-ambiguity) — record, keep working.
  - The branch is `feat/1169-test-budget-progressive-coverage`, base `origin/main`
    = `c245a9dbf` (this branch's fresh point; nothing to rebase).
  - Never commit red; never edit a test to pass; red-first is the.environ rule:
    a new suite case lands red in its own commit before the green (the crate's
    `scripts/red-first.ts` holds the plan's ordering, and the test-budget
    gauntlet in P2/P4 carries it).
- Red-first record (the lane's one non-negotiable): a new case's expected-fail
  run is recorded as an `E` line naming the red sha before the green lands.
- Style: keep asserted case counts identical — the 14 twins' case inventories
  are P3's own evidence (rg count before/after; a changed count is a breach of
  AC2, not a smaller budget to claim).
