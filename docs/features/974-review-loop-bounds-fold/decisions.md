# decisions.md — 974-review-loop-bounds-fold

<!-- Append-only owner answers and dated decisions for this unit. The two
     entry types are published in the template agent guide's question protocol. -->

```text
open-questions@1
field | shape | what it holds
id | Q<n> | the question's stable id
question | <the question> | what was asked
searched | <where> | the provenance search that preceded the ask
options | <a, b, c> | the concrete answers offered
decision | <the owner's answer — or "Decide for me: <answer> — <why"> | the resolution, never inferred
date | <YYYY-MM-DD> | when it resolved
```

| id | question | searched | options | decision | date |
|---|---|---|---|---|---|
| Q1 | How should the implementation phases run — relay legs or the inline per-phase hand-off? | triage block (`relay: bootstrap-needed`, `relay-seam: ask`); skills/unit-lane/references/RELAY.md §Bootstrap step 3; docs/workflow/CONFIG.md relay.seam row | relay legs / inline | relay | 2026-12-15 |
| Q2 | What default should the delta-review convergence cap use? | packages/agentic-workflow/src/correction-budget/index.mjs (`MAX_BUDGET = 3`); issue #824 §Measured motivation + §Proposal 2; the #159-era two-cycle cap lineage (memory obs 1635) | 3 attempts / 2 attempts / another value | 2 | 2026-12-15 |
