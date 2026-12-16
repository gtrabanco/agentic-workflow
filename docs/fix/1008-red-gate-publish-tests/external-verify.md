# External verify — 2026-12-15

## Correction batch — 2026-12-15 (owner-directed, `/aw-local-apply` bounds)

The owner ordered the blocker, the two Known rows and the sibling-sweep sites fixed. Four commits on this branch (the first folding the concurrent session's uncommitted cap fix, its `TEST_ECOMOMY.md` typo repaired):

1. `0f11cf7e5` — docs(gate): the two stale cap-4 lines (blocker) restated at the six value.
2. `50dbe280e` — test(gate): red pin for a per-suite memory-cap override (suite refuses < 512, keeps the shared cap by absence).
3. `03c6278c1` — feat(gate): `suiteMemCapFor` + dispatch wiring + `scripts/test-timeout-allowlist.json` doc.structure row declares `suiteMemCapMb: 3072` with its dated re-measure (Known 1's mechanism: a declared bound beats killing the suite).
4. `508f621d8` + `29e9254d8` — roadmap row #1008 settled `pending → in-progress` through `roadmap fixrow --expect` (CAS, receipt pass), the units projection regenerated, and the six-cap prose re-settled to fit the guide-layer budget (estimate 19022/19013 > 18998 forced two compactions; final text carries the number only, the docstring owns the pointer).

Re-run green on the batch head: gate suites 153 pass · 0 fail; node leg 66/66; `check-skill-context` (guide budgets) 1 pass; invocation-drift, red-first, docs-generate --check, unit-doc validate, phase-lint, scaffold-contract all PASS; scaffold-guide/skill-surface-counts/test-economy-product/reading-coverage 29 pass total.

Row-settle note: `in-progress` (branch open) is the legend's true state at this head — the legend is issue #921's surface and the row lifecycle has no removal writer until merge (issue #926); the row leaves the table only post-merge.

```
EXTERNAL VERIFY — base: caf34288f2b7b10d4347ab12db74744610dfc6ec · head: d71847181aecaed0ddacbdbfa2f72266a74449d6
Blockers: 1 — scripts/local-gate.mjs:11 + AGENTS.md:435: stale prose still states the default worker pool is "one worker per CPU capped at 4" while the same change sets DEFAULT_JOBS_CAP = 6 (proven green by scripts/local-gate.test.mjs:1088). True at base (code and prose both said 4 there), false at head — the change made its own sibling prose lie (F51/F53 class). Smallest action: update the two lines to the six cap / point at docs/workflow/TEST_ECONOMY.md as the owner; /aw-local-apply owns the correction batch.
Advisories: 1 — head moved during this review (260233b7f → 346615bb2 → d71847181: an intentional concurrent session adopting `bun check --incremental` plus a journal fragment). Delta-verified: `bun check --incremental` exit 0 in all three TS packages; `bun test scripts/local-gate.test.mjs scripts/run-root-suite.test.mjs` 150 pass · 0 fail; distribution trio (test-economy-product/scaffold-guide/reading-coverage) 20 pass · 0 fail; .gitignore gains `*.tsbuildinfo` with the docstring declaring the cache machine state. `bun check --incremental` wrote gitignored tsbuildinfo caches during verification; removed after, tree clean.
Known: 2 — (1) one crate-gate run at head 21:52 UTC reported 2 FAIL lines (doc.structure SUITE MEMORY CAP under concurrent load) while the identical gate exited 0 minutes earlier at 260233b7f → scripts/test-timeout-allowlist.json doc.structure family rows (load-inflation discipline) + scripts/coverage-baseline.json crate "9 single-process shared-state failures in the all-in-one coverage run"; (2) docs/ROADMAP.md:340 row #1008 still "pending" → the row lifecycle has no writer (issue #926) and the status legend is #921's — owner's queue, outside this mode's ceremony scope.
Sibling sweep: 2 stale sites (the blocker's file:line pair). Otherwise clean: docs/workflow/TEST_ECONOMY.md, template/docs/workflow/TEST_ECONOMY.md, template/AGENTS.md, skills/unit-lane/references/TESTS.md and skills/execute-phase/references/TEST_IMPACT.md all assert the new truth; no surviving mention of the eager bin imports, the full-corpus node fallback or the 905b-owns-NN-905 shape.
Completeness: S1–S9 resolved — S1/S2/S3/S4/S5/S6/S8/S9 through P1–P6 with validators re-run green here (docs-generate --check PASS exit 0; roadmap-settle+runner.exports 22 pass · 0 fail; roadmap check row 974 PASS; four package gates green at 260233b7f; version-parity --content PASS; cli/dispatch/registry/surface/help green inside the crate gate; local-gate+run-root-suite 150 pass; workflow-docs-index 5 pass; test-budget --trend exit 0; red-first 0 findings; unit-doc validate ok; phase-lint PASS 6/6), S7 via its recorded dated disposition (decisions.md D7: no safe deletion evidenced, compression not landed, gap honestly measured).
Spot check: bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check → match (Files: 3 checked · 0 stale · verdict: PASS, exit 0 = E1).
Verdict: NEEDS-DECISION (1 open blocker: the two stale cap-4 prose lines)
```

Notes for the next run:

- The reviewed tree gained two commits mid-review from the owner's declared concurrent session (typecheck `--incremental` adoption, journal fragment); they were delta-verified above rather than re-running the full verdict.
- The unit's G1 full-gate receipt (PASS, 23 steps, 339s at 260233b7f) was not contradicted: this review's only red was the allowlisted doc.structure memory-cap kill under concurrent box load at the later head.
- A stray untracked `.txt` (`/usr/bin/time` failure output, 2026-12-15 21:52) appeared in the worktree root during the review — belongs to the concurrent session, left untouched.
