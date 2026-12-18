# Baton — 748-progressive-loading-second-pass

State: Active
Legs: 4 → 5
Phase: P5
Location: branch `feat/748-progressive-loading-second-pass` @ f6cc4fbef
Progress: leg 4 executed P4 (init-workspace conventions pointer) — the
`## Unit document conventions (the adaptive lane)` body reduced to a named
pointer: the `spec-by-reference` section list and `Tasks`/`Findings` grammars
now name the two unit-doc templates (`docs/features/_TEMPLATE/SPEC.md`,
`docs/fix/_TEMPLATE/SPEC.md`), the six AGENTS.md lane conventions point at
`template/docs/workflow/WORKFLOW_CONVENTIONS.md` §Adaptive lane; the
legacy-14-section and pre-lane-install sentences kept (D2 row 4).
`skills/init-workspace/SKILL.md` 8,007 est / 508 lines / 10 refs (baseline
8,197 / 520 / 10). No reference file grew. En route: a P3 manifest arithmetic
defect surfaced (`ceil(402 x 1.10)` had been written 442; the promise-coherence
checker recomputes 443) — `mainLinesMax` 442 → 443 and its source sentence
corrected in commit 8a1e36c0f, promise-coherence back to 47 pass.
Evidence: `docs/features/748-progressive-loading-second-pass/SPEC.md` · its
`## Log` `E` lines, never copied here (E9 = P1, E10 = P2, E11 = P3, E12 = P4)
Gaps: P5–P14 unexecuted; AC1–AC8 open; review receipt pending. Remaining
targets: init-workspace (8,007 / 508, P5 condenses §Charter + guardrail
bullets), execute-phase (5,725 / 423), log-session (3,286 / 246, 0 refs — P8
creates `references/JOURNAL.md`).
Checks: `runner skill-context --skill init-workspace` · exit 0 · 8,007 / 508 /
10 · `bun test packages/agentic-workflow/test/journal.surfaces.test.mjs` · exit
0 (14 pass) · `bun test packages/agentic-workflow/test/charter.test.mjs
packages/agentic-workflow/test/needs-input.test.mjs
packages/agentic-workflow/test/substrate.test.mjs` · exit 0 (100 pass) · `bun
test packages/agentic-workflow/test/promise-coherence.test.mjs` · exit 0 (47
pass) · `bun test packages/agentic-workflow/test/doc-discipline.test.mjs
tests/invocation-drift.test.mjs` · exit 0 · `bun scripts/skill-lint.mjs --skill
init-workspace` · verdict PASS · `runner skill-context` · exit 0 PASS over 39
skills · `runner skill-context --routes --json` · exit 0 failures [] · `runner
docs-generate --check` · exit 0 PASS · `runner unit-doc … validate` · ok:true ·
`runner phase-lint` PASS · `bun scripts/local-gate.mjs` still fails
`version-parity-content` (skills/ changed, 5.0.3 unchanged — the changeset at
P11 clears it) and `tests/perf-benchmarks.test.mjs` fails identically at HEAD
(pre-existing, environment).
Review: pending (final review leg not yet reached)
Blockers: none
