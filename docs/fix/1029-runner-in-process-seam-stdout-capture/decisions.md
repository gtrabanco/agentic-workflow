# decisions — 1029-runner-in-process-seam-stdout-capture

```text
open-questions@1
id | date | type | question | blocks | search-receipt | options | route
```

none — no questions: every claim was settled by provenance or research (the relay-legs-or-inline execution route was answered by the owner in chat; nothing here is a design-tier fact).

```text
D1 | 2026-12-18 | decision | Q-execution (owner message: "Use relay legs to make this fix if needed, if not needed just continue until you finish") | human-owner | owner chat message (this session, 2026-12-18) | relay legs declined — the unit is a single-suite/single-doc surface (one test case + prose + release intent); same-size precedents (fix #1028, fix #1036) ran without relay packets; the lane continues inline to completion | relay bootstrap would add ceremony cost with no isolation need | unit-only
D2 | 2026-12-18 | decision | the runtime-matrix re-run's object (#1008 R6 subset) was deleted by #1011 — re-run the surviving matrix instead (seam consumers + cli.seam on bun and node) and leave the subset retired | lane (design, provenance-resolved; not an owner question — the tree decides: `docs/workflow/TEST_ECONOMY.md:99-101` records the deletion, commit 9a77c5c34 deleted the file) | provenance tier | re-run the surviving bun+node matrix, record the reconciliation in TEST_ECONOMY; never restore the deleted subset (its restoration is a deliberate decision of its own unit) | nothing — the matrix the issue cites no longer exists, and the tree's own record is the authority | unit-only
D3 | 2026-12-18 | decision | the unit's risk tier is the classifier's `high` (rmSync capability on the sensor suite), superseding the issue's `risk standard` claim | lane (design, provenance-resolved; `runner ceremony tier classify --paths` verdict is the owner's, block risk-tier-verdict@1) | provenance tier | carry the `uh3` full-tier chain: pinned phase plan, phase-zero parenthetical, review-change full pass with the uh3 item | the issue's `risk standard` — a model-supplied tier is never an input | unit-only
```

```text
residual-promise@1
surface | consumer | date | owner
```

none — the unit is strictly additive to prose and one test case; no surface lands without its consumer (the F36 case's consumers are the sensor suite itself and the seam contract).

## Assumptions

- assumed 2026-12-18 — the F-series ceiling stays 35 until this unit's P0 appends F36 (PE-007 reads it today; a concurrent case append would collide and is re-checked at P0).
