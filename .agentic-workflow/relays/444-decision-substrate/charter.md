# Charter — 444-decision-substrate

Goal: deliver unit `444-decision-substrate` — the optional, config-gated
SystemOne decision-model adapter from tracked issue #444: a `decide`
producer in the runner crate, decision templates as data under
`template/.agentic-workflow/decisions/`, the `decisions` config section on
the unified config, per-consumer enable switches, the decision audit log
over the #504 telemetry substrate, the discipline test banning the
producer from gate/receipt/verdict paths, byte-identical behavior in both
off states, and the triage shadow pilot harness — all fail-closed off.

Finish line: the unit doc's acceptance criteria, frozen at triage —

- Unit doc: `docs/features/444-decision-substrate/SPEC.md`
- Acceptance criteria: that doc's `## Acceptance criteria` section
  (ac-hash `b6c2170d6420fcb9bd8d8ff975e666da2e790cc9411db85db9cbe0b697e2e90a`)
- Authoritative step list: its `## Triaged steps` block (relay legs for
  the execution phases and the coherence review; the remaining judgment
  steps in the final leg)

Scope boundaries: the unit doc's `## Non-goals` (referenced, not restated
here). Owner decisions binding the work: the unit folder's `decisions.md`
(D1–D4 + the ND table) and the unit doc's `## Specs` named-decisions table.
Planning ledgers: `planning-evidence.md`, `planning-obligations.md`.
