# decisions.md — 840-test-economy-ladder

**D1's design consequence (recorded here, not restated anywhere else):** option C routes the measuring surface into the crate — the issue's `scripts/test-budget.mjs` naming is superseded by `runner test-budget` (module `packages/agentic-workflow/src/test-budget/index.mjs`, suite `packages/agentic-workflow/test/test-budget.test.mjs` beside the code it tests, per this unit's own residency rule). The routing rule is the repository's, not the lane's invention: a `scripts/<name>.mjs` file is never a skill's or service's invocation route — the forwarder class was retired by issue #858 (AGENTS.md § Working rules, the runner-mapping rule), and a runner service needs its registry, help and README Commands row (`cli.surface.test.mjs` pins the parity). The ladder's semantics are unchanged: same values, same verdict shape, same silence-on-success.

open-questions@1
id | date | type | question | blocks | search-receipt | options | route
Q1 | 2026-12-15 | open-question | Where do the ladder's report and the wall report surface for a *human* to read them — review-change's findings engine consumes `test-budget.mjs`'s verdict as data, and the gate's stderr carries the suite costs, but what is the steady-state home of the per-surface trend report (a doc the owner reads, a runner subcommand's stdout, or nothing — silence-only-until-worse)? | the trend report's shape (S5a: "tendencia del ratio por superficie") is a design-shaped decision: a report that fires on success is ceremony (the owner's own 2026-12-04 directive kills it), but the direction needs somewhere to be watched | `rg -n "trend\|tendency\|dirección" docs/features/840-test-economy-ladder docs/pre-spec/2026-12-15-840-test-economy-ladder.md` → S5a names the direction without naming a home; `rg -n "test-budget" docs/ packages/ skills/` → no existing surface; issue comment 7722462732 §"Lo que test-budget.mjs debe medir" lists the measures, not the carrier | A — trend rows only inside review-change's per-unit verdict (no standing report; the ladder is visible when a unit is judged) \| B — a `runner test-budget` subcommand whose stdout carries the trend table on demand (the owner runs it when deciding; nothing fires on success in any lane) \| C — A + B: the per-unit verdict is the only lane surface, plus the on-demand subcommand for the owner's own reading \| Decide for me \| Explain the options | design
D1 | 2026-12-15 | decision | Q1 | human-owner | ask_user form 8e9214b8-8ffe-4fac-b76a-ac386ea80bee, answer "selected C" (second form; the first ask was answered "Explicate pero en español" — a language clarification, re-asked in Spanish) | **C — both surfaces**: the per-unit verdict stays the only lane surface (review-change consumes it as data; nothing fires on success in any lane) AND an on-demand `runner test-budget` subcommand exists for the owner's own reading of the per-surface trend | discarded A (the owner would have no way to read the trend between units — the direction needs a watcher) and B alone (the lane surface the issue mandates — review-change findings — would have no machine source) | unit-only

## Assumptions

- none yet — the pre-spec earned `questions: none`, D1 closed Q1, and no cheap default was taken.

One surface promised: the release-settle task's roadmap row is the unit's planned consumer, so the row below is declared at plan time (the anti-divergence receipt the classifier reads at the next sweep).

```text
residual-promise@1
surface | consumer | date | owner
`docs/ROADMAP.md § Features row 840` | unit:docs/features/840-test-economy-ladder | 2026-12-15 | unit-lane plan P8 (release settle)
```
