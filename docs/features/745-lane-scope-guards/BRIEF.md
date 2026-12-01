# Reviewer brief — 745-lane-scope-guards

The lane's design/plan ask, restated so a reviewer never re-derives it.

| Asked | Resolution |
|---|---|
| Q1 — S3's premise ("nothing enforces them") is contradicted by the tree: the crate phase-lint's closed citation set (`task-link-missing` / `task-link-dangling` / `spec-unlinked`) landed `a6cbbb6ea` (2026-11-12), before the issue | **D2 (owner, form 2026-11-30): proceed with the narrowed S3** — deliver the two real gaps (scaffold planned-consumer citation; the explicit written skip) plus the premise repair; discarded: S2-only routing |
| Q2 — the scaffold citation shape | **D3: the `(Planned consumer: <surface, surface…>)` cell** on the task bullet, validated against the unit folder's `decisions.md` `residual-promise@1` rows via the shared promise parser (`residual-classify/index.mjs` `parsePromises`); discarded: the `(Implements:)` overload, prose-only |
| Q3 — the unserved criterion's written skip | **D4: a `(skip: <reason>)` marker on the requirement line** (a `spec-requirement@1` cell); empty reason refused, `spec-unlinked` suppressed only for a reasoned skip; discarded: the decisions.md sibling block, no-skip-path |
| S2's own alignment answer (dogfood) | **D5: `n/a` skip — slot absent** (`charter state` → `filled 0 · placeholder 0 · absent 2` on this repo's guide); the guard's absent-slot degradation exercised by this unit itself |
| Composition (relay seam, router `relay: bootstrap-needed`) | **Owner answered 2026-11-30: relay legs** — legs carry the phases; a fresh leg performs the coherence review |

The citation producer's home is the crate phase-lint sensor
(`packages/agentic-workflow/src/runner/sensors/phase-lint.mjs`, corpus
`scripts/phase-lint.test.mjs`); the promise parser is reusable
(`residual-classify/index.mjs` `parsePromises`);
S2's ask + D-row + absent-slot record live in
`skills/unit-lane/references/DESIGN.md` (headlight + ask stage).
