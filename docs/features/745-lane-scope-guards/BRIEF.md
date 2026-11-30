# Reviewer brief — 745-lane-scope-guards

The lane's design/plan ask, restated so a reviewer never re-derives it.

| Asked | Resolution |
|---|---|
| Q1 — S3's premise ("nothing enforces them") is contradicted by the tree: the crate phase-lint has refused uncited/dangling/unserved citations by name since `a6cbbb6ea` (2026-11-12), before the issue was filed. Proceed with the narrowed S3 (real gaps: scaffold planned-consumer citation via `residual-promise@1`; explicit written skip; premise repair) or S2-only? | **Open — the owner's ask, batched 2026-11-30** |
| Q2 — the scaffold citation shape: new `(Planned consumer: …)` cell validated against the unit folder's `decisions.md` `residual-promise@1` rows (recommended) / `(Implements:)` overload / prose-only | **Open — riding on Q1** |
| Q3 — the unserved criterion's written skip: `(skip: <reason>)` marker on the requirement line (recommended) / decisions.md block / no skip path | **Open — riding on Q1** |
| Composition (relay seam, router `relay: bootstrap-needed`) | **Owner answered 2026-11-30: relay legs** (form answer, chat) — legs carry the phases; a fresh leg performs the coherence review |

Key facts the reviewer starts from: the citation check's single producer is the
crate phase-lint sensor (`packages/agentic-workflow/src/runner/sensors/phase-lint.mjs`);
its corpus is `scripts/phase-lint.test.mjs`; the promise parser is reusable
(`residual-classify/index.mjs` `parsePromises`). S2's ask+D-row+n/a-skip lives in
`skills/unit-lane/references/DESIGN.md` (headlight + ask stage).
