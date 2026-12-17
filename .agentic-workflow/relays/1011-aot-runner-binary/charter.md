# Charter — 1011-aot-runner-binary

Goal: deliver unit `1011-aot-runner-binary` — the runner crate ships as an
AOT-compiled `bun compile --trim` multi-platform binary; the node runtime leg for
the runner is removed in the same change (IR6).

Finish line: the unit doc's acceptance criteria, frozen at triage —

- Unit doc: `docs/features/1011-aot-runner-binary/SPEC.md`
- Acceptance criteria: that doc's `## Acceptance criteria` section
  (ac-hash `061ac680bd261b40427f47be70d4c7429f80138d2e8400955fe4e81c7150e861`)
- Authoritative step list: its `## Triaged steps` block (relay legs for the
  execution phases; the remaining judgment steps in the final leg)

Scope boundaries: the unit doc's `## Non-goals` (referenced, not restated here).
Owner decisions binding the work: `docs/features/1011-aot-runner-binary/decisions.md`
(D1–D5); planning ledgers: `planning-evidence.md`, `planning-obligations.md`.
