# Pre-spec — 2026-11-30-lane-scope-guards

The pre-spec for the `unit-lane --from-issue 745` invocation: the checklist
answers what the issue, the roadmap row and the tree already say, and nothing
survives to become a question. Owner, bank and grammar:
`skills/unit-lane/references/ELICITATION.md`.

```text
pre-spec@1
id: 2026-11-30-lane-scope-guards
request: "NEW FEATURE: scope guards in the lane's design/plan stages — objective-alignment row and closed task-to-criterion citation"
shape: feature
elicitor: nan
implementer: nan
same-family: the owner's single NaN account routes every session (`PI_PROVIDER=nan`, `PI_MODEL=glm5.3-flash`), so one family both ran the checklist and will execute the phases; the issue itself is fully specified (the two guards with their mechanisms, the non-negotiables, the four acceptance criteria, the in-scope and out-of-scope lists), so no open question survived and no cross-model gap could hide inside one
questions: none — the issue names each guard's mechanism (one alignment question that lands as a `decisions.md` D-row; a closed task→criterion citation set enforced by a script check), its non-negotiables (deterministic only, the alignment answer always the owner's, the scaffold exemption through `residual-promise@1`, fail-closed by name), the exact plan-side gate placement as this unit's own design decision, and four acceptance criteria; the sequencing relations to #669/#743/#438/#744 are declared Related (soft), so nothing is asked
```

| field | value | provenance | receipt |
|---|---|---|---|
| user-scenario | an owner running `/unit-lane feature 08` on any project: the design step records an objective-alignment `D` row in the unit's `decisions.md` (an explicit `n/a` skip with its reason when the charter's Active-objective slot is absent) and asks it once — plan phases never re-ask — and a plan whose task doesn't cite the criterion it serves, or whose criterion is served by no task, is refused (or reported as a review finding) naming the gap, while a complete plan passes regardless of the project's domain | request | the issue's Goal and Acceptance criteria |
| non-goals | bounded by the issue: no `#669` (`/flow`/`/draft`) driver work, no ceremony growth for prose-only units, no new skill, no decision-substrate (`#444`) consumption, no change to `EXEC`-side phase mechanics beyond the one gate/citation rule | request | the issue's Out of scope |
| observation | the refusal passes red-first: the check's suite lands alone observed red on the leaks it judges, then the producer lands observed green; `normative-surfaces@1` covers any grammar cell and `check-skill-context` route budgets stay within ceilings | request | the issue's Acceptance criteria + Non-negotiables 1–4 |
| lane-collision | no open lane names `skills/unit-lane/references/DESIGN.md`/`references/PLAN.md` as an editable surface: the only open tracked lane is #743 (charter/init-workspace surfaces; its SPEC's citation lines are `References` prose, not a surface edit), and #746 (idea) names the same `DESIGN.md` file as a future surface — a soft-order relation for the batch scheduler, not a present collision | repository | `docs/ROADMAP.md:218` (746 status `idea`) · `docs/ROADMAP.md:227` (743 status `in-progress`, charter/`init-workspace` surfaces) · `rg -n "745"` `docs/ROADMAP.md` (no row yet) |
| reversibility | reversible — reverting the branch's diff removes the design-step row, the plan-side citation rule, the check's script + suite and the template/inventory rows; the only cross-artifact edits are prose references to `residual-promise@1` (a read, never a copy), so nothing downstream holds a byte of this change | request | the issue's In scope list |
