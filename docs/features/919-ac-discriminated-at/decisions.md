# decisions — feature/919-ac-discriminated-at

Append-only per the open-questions@1 ledger grammar (owner:
`template/AGENTS.md` question protocol; the block's grammar:
`skills/orchestration-envelope/references/TURN_CONTRACT.md` §Open questions).

## Open questions

| id | date | question | status | resolution |
|---|---|---|---|---|
| Q1 | 2026-12-14 | Where does the discriminated-at record live, and what is its exact grammar? | closed by design | Merged into Q3 — the design pass produced one owner-facing question. |
| Q2 | 2026-12-14 | Which carrier does the machine check take — a `runner` gate-extension per #833's graduation table, or a new GATE_INVENTORY row? | closed by design | The GATE_INVENTORY row is the carrier registration and the scripts/ check is the carrier itself (the row's `cli` tier); a runner subcommand is deferred until the census sustains it — recorded as D4. |
| Q3 | 2026-12-14 | Ratify the record grammar: `discriminated-at: <red-sha>, restored green at <green-sha>` as one inline annotation on the Evidence row / E line / obligation validator column? | open | Asked 2026-12-14; options below. |
| Q4 | 2026-12-14 | Does this unit serve the charter's active objective? | open | Asked 2026-12-14 per the project headlight rule (issue #743); the recommended answer is below. |

```text
open-questions@1
id | date | type | question | blocks | search-receipt | options | route
Q3 | 2026-12-14 | open-question | Ratify the record grammar: `discriminated-at: <red-sha>, restored green at <green-sha>` as one inline annotation on the Evidence row / E line / obligation validator column, absent → the row caps at advisory? | the whole contract's shape freezes on it — every carrier (S5 text, template grammar, check) encodes this one shape | `docs/features/556-engineering-interview/SPEC.md:180,207,208` (the lane's existing sha-citing shape); census greps in sources.md INV-005; `docs/workflow/GATE_INVENTORY.md` row shapes | A: this inline grammar — matches what the lane already writes (556's E-lines), zero new carriers, machine-readable (recommended) \| B: a separate `discrimination.md` file per unit folder — cleaner separation, but the census shows the practice is too thin to keep a second file current \| Decide for me \| Explain the options | design
Q4 | 2026-12-14 | open-question | Does this unit serve the charter's active objective (evolve the workflow from a skills standard into a custom pi runner that applies everything in order)? | the objective-alignment question is the owner's, never inferred (issue #743) | `runner charter state --guide AGENTS.md --slots "Active objective"` (read this run) | A: yes — verification integrity is the objective's ceremony-hardening arm; the discriminated-at rule is exactly the gate-checkable contract class the runner vision consumes (recommended) \| B: no — record the misalignment and the reason \| Decide for me \| Explain the options | design
```

## Decisions

| id | date | decision | authority | notes |
|---|---|---|---|---|
| D4 | 2026-12-14 | The machine check lands as `scripts/discriminated-at.mjs` + its red-first suite, registered in `docs/workflow/GATE_INVENTORY.md` as a `cli` row with `judgment-needed`; a `runner` subcommand is deferred until the findings census sustains the recurrence (the row's re-trigger: a second E2/E3-shaped false green in the corpus). | design (Decide-for-me authority: the issue's Shape sentence offers both; the choice between them is recorded here with the receipts) | Discarded: the runner subcommand now — it widens the shipped command surface while the corpus evidence is one repo's ad-hoc practice; the graduation table re-decides when the census speaks. Scope: unit-only. |

## Decisions (earlier rows)

| id | date | decision | authority | notes |
|---|---|---|---|---|
| D1 | 2026-12-14 | The unit runs the standard lane (tier `standard`), from issue #919 as a feature unit. | lane (unit-route `plan-from-issue`) | Tier verdict recorded in SPEC `## Risk tier`; no high-tier signal. |
| D2 | 2026-12-14 | The two rules land as one unit, one carrier set (verification-contract + unit-doc grammar + gate row) — not two issues. | owner decision recorded in the issue's Shape section ("The unit doc's Evidence/task validator grammar gains a discriminated-at-class annotation… The machine check: either as… or a new row") | The issue states both rules together with converging carriers. |
| D3 | 2026-12-14 | The sensor's NEEDS_INPUT on this branch names feat/855-telemetry-analytics's interrupted ledger — a foreign branch's state. Not this unit's question; recorded, never answered here. | owner attribute (the block names the other branch) | Does-not-affect row in SPEC `## Known pre-existing issues`. |

## Assumptions

| id | date | assumption | correctable by |
|---|---|---|---|
| A1 | 2026-12-14 | The check's row scores (safety 2, recurrence 2, checkability 3 — `cli`, `judgment-needed`) reflect the observed single-repo class; the graduation rule recomputes them when the census speaks. | the owner, at any later unit that re-touches the inventory row |

## Residual promises

```text
residual-promise@1
surface | consumer | date | owner
```

(none — no scaffold surface ships without its consumer in this unit)
