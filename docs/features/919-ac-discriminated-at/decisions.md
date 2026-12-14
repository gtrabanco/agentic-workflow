# decisions — feature/919-ac-discriminated-at

Append-only per the open-questions@1 ledger grammar (owner:
`template/AGENTS.md` question protocol; the block's grammar:
`skills/orchestration-envelope/references/TURN_CONTRACT.md` §Open questions).

## Open questions

| id | date | question | status | resolution |
|---|---|---|---|---|
| Q1 | 2026-12-14 | Where does the discriminated-at record live, and what is its exact grammar? | open | Design step decides (design-tier question; researched options in the pre-spec and DESIGN.md's batched ask). |
| Q2 | 2026-12-14 | Which carrier does the machine check take — a `runner` gate-extension per #833's graduation table, or a new GATE_INVENTORY row? | open | Design step decides; the design's leading answer is "both are the same act": the GATE_INVENTORY row registers the carrier whatever form the check takes. |

## Decisions

| id | date | decision | authority | notes |
|---|---|---|---|---|
| D1 | 2026-12-14 | The unit runs the standard lane (tier `standard`), from issue #919 as a feature unit. | lane (unit-route `plan-from-issue`) | Tier verdict recorded in SPEC `## Risk tier`; no high-tier signal. |
| D2 | 2026-12-14 | The two rules land as one unit, one carrier set (verification-contract + unit-doc grammar + gate row) — not two issues. | owner decision recorded in the issue's Shape section ("The unit doc's Evidence/task validator grammar gains a discriminated-at-class annotation… The machine check: either as… or a new row") | The issue states both rules together with converging carriers. |
| D3 | 2026-12-14 | The sensor's NEEDS_INPUT on this branch names feat/855-telemetry-analytics's interrupted ledger — a foreign branch's state. Not this unit's question; recorded, never answered here. | owner attribute (the block names the other branch) | Does-not-affect row in SPEC `## Known pre-existing issues`. |

## Residual promises

```text
residual-promise@1
surface | consumer | date | owner
```

(none — no scaffold surface ships without its consumer in this unit)
