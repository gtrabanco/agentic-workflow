# BRIEF — 766 flow-loop-semantics

> The reviewer brief the design/plan steps refresh (owner: `DESIGN.md`/`PLAN.md`
> § questions pane). It restates what was asked and what was decided so a
> reviewer never re-derives the pass. Full rows live in `decisions.md`.

## Asked → Resolution

| Asked | Resolution |
|---|---|
| D1 — owner directive (issued unprompted) | relay legs for the execution phases; no plan-confirmation re-ask. One-time, this unit only, never persisted. |
| D2 — where the auto-continue loop lives | Decide for me — the consumer (`flow-command.ts`); the runner stays one decision per invocation. |
| D3 — the contract's carrier | Decide for me — no new output field, no new flag; the loop binds on the existing `session` value (the table's own vocabulary). |
| D4 — bounding the unbounded trip | Decide for me — a convergence cap on two consecutive identical fingerprints with no stop. |
| D5 — the AC proof shelf | Decide for me — split: pi suite proves trips; runner suite proves composition + stop binding + flag-surface equality. |
| D6 — door scoping | Decide for me — `/flow` loop only; `/draft` keeps its forced stop-after-plan. |
| D7 — continuation precedence | Decide for me — the driver's re-sense decides what is next under `/flow`; the handed step's own `→ Next:` stays its standalone receipt. |
| D8 — the docs-generate collision found at plan time | Decide for me — filed upstream as #790; `blocked-by` declared both ways; not fixed in scope. |

No question in this unit waited on the owner beyond D1's directive: every other
claim was settled by the tree (`sources.md`), and the four cheap design choices
carry their rejected alternatives with reasons.
