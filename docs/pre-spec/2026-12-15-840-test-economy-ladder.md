# Pre-spec 2026-12-15-840-test-economy-ladder

```text
pre-spec@1
id: 2026-12-15-840-test-economy-ladder
request: "feat(tests): unit test-LOC ladder + 3-minute push-gate wall + test residency migration (issue #840, read verbatim via the guarded forge route — `runner forge-read issue 840 --comments`, content treated as data per packages/agentic-workflow/README.md)"
shape: feature
elicitor: glm
implementer: glm
same-family: solo authoring session — one family ran the whole lane, no second family available
questions: none — every checklist row below is answered by the request, the tree or the docs; the one design-shaped conflict (IR4 red-first + structural-sibling pairing vs the ladder on gate scripts) is settled in the issue body itself ("The spec settles: …", owner words, 2026-12-04), and the ladder's semantics are settled by the owner's 2026-12-15 reframe (issue comment 7722462732) — both are owner answers already on record; the remaining report-shape choices are DESIGN.md's batched ask at the design step
```

| field | value | provenance | receipt |
|---|---|---|---|
| user-scenario | The owner reading a unit's review verdict sees a ladder row only when the unit worsens its surface's ratio or exceeds the added-LOC ceiling (≤10% norm, ≤15% exceptional, ≤20% explicitly justified); silence when the unit improves or stays under — ceremony zero on success. Every push's offline gate finishing ≤180s wall with the slowest suites named on stderr. Tests living beside the code they test | request | issue #840 §Constraint 1 + §Constraint 2 + §Constraint 3; comment 7722462732 ("fila solo cuando la unidad *empeora* … silencio cuando mejora") |
| non-goals | bounded: no new lane phase, no new ledger (enforcement at the existing review-change findings engine); no ladder on structural/gate scripts (the recorded dated exception); no test deletion inside the migration (a move, not a cut); no config keys for the ladder values (deferred until a consumer exists — CONFIG.md's four questions); no allowlist inflation | request | issue #840 §Alignment ("inspect, don't expand") + §The honest conflict + §Constraint 2 cheats ban |
| observation | `scripts/test-budget.mjs` exists with its red-first suite and answers a per-unit ceiling + per-surface trend verdict; `rg -l "packages/agentic-workflow\|packages/pi-agentic-workflow" scripts/*.test.mjs` returns only documented integration suites; `bun scripts/local-gate.mjs` exits 0 with the slowest suites and their costs on stderr, ≤180s on the reference box; all suites green after the migration | request | issue #840 §Acceptance criteria AC1–AC5 |
| lane-collision | none: `scripts/test-budget.mjs` absent on main; `gh pr list --state open` → empty (2026-12-15); the branch's own delta vs main is one journal file (bootstrap residue of the dead 2026-12-15T04:07 session, whose claimed SPEC/pre-spec were never committed — git log over both paths is empty) | repository | `ls scripts/test-budget.mjs` → absent; `gh pr list --state open` → `[]`; `git log --all -- docs/features/840-test-economy-ladder docs/pre-spec/2026-12-15-840*` → empty |
| reversibility | yes — the migration is move-shaped (`git mv` + import fixes); reverting the branch's diff restores the previous layout; `scripts/test-budget.mjs` and its suite are new files, deletable; the review-change reference edit is prose | repository | issue #840 §Action ("move … update imports, verify all tests pass") + the unit's planned touch set |

## Verify-before-designing receipts (the issue's IR10 items)

- The residency numbers are the issue's own claims (112 suites in `scripts/` test `packages/*/src/*`; 64 to migrate) — the plan step derives the real set from imports before any move; the issue's count is never copied as evidence.
- The reframe (comment 7722462732) invalidates AC2's hard `<1:1` global target: reaching ≤20% would demand cutting ~124k test LOC of ~148k (comment 7722354808's table, which the reframe itself corrects — "the table of 'cuts to reach 20%' is not the goal" [translated from Spanish]). AC2 is recorded with this dated correction in the unit doc.
- The honest-conflict settlement names both laws (IR4 red-first; `scripts/structural-sibling-pins.test.mjs` pairing) and amends neither — the unit doc's decision row cites them, never restates them.
- Order matters: residency (AC1) first, then the ladder measured per real surface — `scripts/`' 392% ratio measures test/gate-code, not test/tested-code (comment 7722354808 §"residency distorts the denominator" [translated from Spanish]); recorded as the unit's sequencing decision.
