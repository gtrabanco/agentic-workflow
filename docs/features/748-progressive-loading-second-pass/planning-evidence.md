# planning-evidence.md — 748 progressive loading second pass

Engineering claims behind the design (closed column order owned by
`skills/pre-execution-review/references/LEDGERS.md`).

| id | claim | tier | source | evidence | status |
|---|---|---|---|---|---|
| C1 | The four entrypoints' baseline estimates are 7,722 / 8,197 / 5,725 / 3,286 est tokens (checker run on this tree, 2026-12-18), up from the issue's 2026-11-27 numbers 6,882 / 7,402 / 5,606 / 3,175 | 0 | `runner skill-context --skill …` (E4) | checker output pasted in SPEC E4 | verified |
| C2 | The risk tier is `standard` (executable-content; signals empty) — computed by the classifier, not chosen | 0 | `runner ceremony tier classify --paths …` (E2) | block pasted in SPEC (Risk tier) | verified |
| C3 | The suite lock map (D1) is complete for contract-critical literals: every `assert.match(<target>, …)` on the four bodies was enumerated from the reading suites | 1 | `rg` sweeps over `packages/agentic-workflow/test/*.test.mjs`, `tests/*.test.mjs` for `fold-findings/SKILL.md`, `init-workspace/SKILL.md`, `execute-phase/SKILL.md`, `log-session/SKILL.md` reads | the D1 map lists each pin with its suite and line | verified |
| C4 | The manifest re-pin path is hand-edit-only (the `skills` section has no emitter — "The `documents` section has no emitter" precedent; the `skills` section's sources rows are recorded hand edits) | 1 | docs/workflow/SKILL_CONTEXT_BUDGETS.json policy note + #935 source row ("Recorded hand edit: the `skills` section has no emitter") | the json's own sources text | verified |
| C5 | FOLD_PROCESS.md (187 lines) and EXECUTION_CONTRACT.md (183 lines) have headroom to receive the moved bytes without exceeding their reference ceilings after P5's re-pin | 2 | computed: moved bytes ≈ 120 lines fold / 60 lines exec-phase; both references sit far below the 280-line default | `wc -l` at plan time; re-measured in P5 | verified-at-p5 |
| C6 | No other skill's estimate rises from this pass: the only cross-surface growth targets FOLD_PROCESS and EXECUTION_CONTRACT (same skill's references, ceiling-capped), and re-pin P5 covers them | 2 | `runner skill-context` full scan pre/post (E-baseline + P5 validator) | scheduled P5 run | verified-at-p5 |
| C7 | The ~60% ratio is not achievable on `fold-findings`/`execute-phase` without moving suite-pinned blocks; achievable on `init-workspace`/`log-session` | 2 | D1's pin census vs the ±~2,800/~3,200 est retained-block estimates; measured at P5 | D1 + D4 arithmetic | verified-at-p5 |
| C8 | The changeset lint accepts the project's two-package train shape (`@gtrabanco/agentic-workflow` + pi package) for a skills-tree change | 1 | `.changeset/` existing files' shape (all cite these packages) | lint-changeset run in P6 | verified-at-p6 |
