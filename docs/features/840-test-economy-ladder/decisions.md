# decisions.md — 840-test-economy-ladder

open-questions@1
id | date | type | question | blocks | search-receipt | options | route
Q1 | 2026-12-15 | open-question | Where do the ladder's report and the wall report surface for a *human* to read them — review-change's findings engine consumes `test-budget.mjs`'s verdict as data, and the gate's stderr carries the suite costs, but what is the steady-state home of the per-surface trend report (a doc the owner reads, a runner subcommand's stdout, or nothing — silence-only-until-worse)? | the trend report's shape (S5a: "tendencia del ratio por superficie") is a design-shaped decision: a report that fires on success is ceremony (the owner's own 2026-12-04 directive kills it), but the direction needs somewhere to be watched | `rg -n "trend\|tendency\|dirección" docs/features/840-test-economy-ladder docs/pre-spec/2026-12-15-840-test-economy-ladder.md` → S5a names the direction without naming a home; `rg -n "test-budget" docs/ packages/ skills/` → no existing surface; issue comment 7722462732 §"Lo que test-budget.mjs debe medir" lists the measures, not the carrier | A — trend rows only inside review-change's per-unit verdict (no standing report; the ladder is visible when a unit is judged) \| B — a `runner test-budget` subcommand whose stdout carries the trend table on demand (the owner runs it when deciding; nothing fires on success in any lane) \| C — A + B: the per-unit verdict is the only lane surface, plus the on-demand subcommand for the owner's own reading \| Decide for me \| Explain the options | design

## Decisions

See the `decision` rows appended above.

## Assumptions

- none yet — the pre-spec earned `questions: none` and the design step's Q1 is the first recorded open question.

```text
residual-promise@1
surface | consumer | date | owner
```

- no surfaces promised — the unit delivers its consumers directly (review-change reads the verdict; the gate reports on stderr); no orphan scaffolding planned.
