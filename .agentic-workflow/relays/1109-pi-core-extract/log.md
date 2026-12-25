# Log — 1109-pi-core-extract

## Bootstrap

2026-12-25 — conductor session: pre-spec → design → plan (fused, standard
tier) complete; unit doc
`docs/features/1109-pi-core-extract/SPEC.md` at 4d137d2ed (AC-hash frozen
`95f4605de04f03b329d822052e3b95b0c472bf0e`); phase-lint PASS 10/10; owner
answered the seam question: relay legs. Packet created (charter, baton, this
log) and committed at 84fd5dfe2; baton set `State: Active` at approval,
`Legs: none → 1`, `Phase: P1`; leg 1 = P1 dispatched via
`agentic_workflow_dispatch_relay` as the conductor's final operational action.

Environment notes for every leg:

- The worktree carries a concurrent telemetry writer committing
  `chore(telemetry): machine ledger rows` every few seconds (`git commit` races
  — retry a refused commit 2–3 times; never treat those commits as lane work,
  and keep `.pi/.telemetry/sessions.jsonl` out of phase commits).
- `runner memory probe` is degraded (session-ambiguity) — record and continue.
- Tool choice every turn: `bun` before `node`, `rg` before `grep`.

## Leg 0 (bootstrap — conductor session, no dispatch)

- What: pre-spec, design + plan (fused) closed — commits 4d137d2ed (unit
  folder) and the pre-spec in the same commit; AC-hash frozen
  `95f4605de04f03b329d822052e3b95b0c472bf0e`; owner answered the seam question:
  relay legs; packet created (charter, baton Draft, this log).
- Checks: `unit-doc 1109-pi-core-extract validate` exit 0 · `phase-lint` PASS
  10/10 · `relay check` run after the leg-0 entry lands (below).
- Handoff: baton moves to `State: Active`, `Legs: none → 1`, `Phase: P1`; leg 1
  = P1 via `agentic_workflow_dispatch_relay` as the conductor turn's final
  operational action.
