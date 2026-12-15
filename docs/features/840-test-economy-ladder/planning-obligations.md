# planning-obligations.md — 840-test-economy-ladder

<!-- One row per normative behaviour (shape owned by
     skills/pre-execution-review/references/LEDGERS.md §2). Before the unit
     ships, every row is `verified` (or an evidenced `n/a`). -->

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 (issue AC1) | every suite importing `packages/*/src/*` lives in `packages/<pkg>/test/`; `scripts/` keeps only gate/tooling suites + the documented CLI-integration suites | P4 | P4 | execute-phase | `rg -l "packages/agentic-workflow\|packages/pi-agentic-workflow" scripts/*.test.mjs \| wc -l` matches ≤8 (the documented integration suites only) | the count line + the derived-set row in decisions.md | planned |
| O2 | S2 (issue AC3) | the migration moves, never deletes or weakens: every suite green before is green after, assertion-for-assertion | P4 | P4 | execute-phase | `bun test packages/agentic-workflow/test packages/agentic-workflow-schema/test packages/pi-agentic-workflow/test` exits 0 | each moved suite's green run recorded in the unit doc's Log | planned |
| O3 | S3 (issue AC4) | the local gate stays green after the migration | P7 | P7 | execute-phase | `bun scripts/local-gate.mjs` exits 0 | the G line in the unit doc's Log | planned |
| O4 | S4 (issue AC5) | the residency rule is documented where contributors place new tests | P5 | P5 | execute-phase | the docs pages name the rule (manual read at review) | the docs page path in the Log | planned |
| O5 | S5+S5a | the ladder's per-unit verdict: ≤10% norm, ≤15% exceptional, ≤20% explicitly justified; over-ceiling → fix-now finding; under → no row; the trend is a direction, never a gate to prune against | P2 | P2 | execute-phase | `bun test scripts/test-budget.test.mjs` exits 0 (after P2's red commit) | the suite's cases (each with its justification line) + the E line | planned |
| O6 | S6 | the honest conflict settles as a recorded dated exception: structural/gate scripts keep the sibling-suite rule; feature-delivery diffs only; neither IR4 nor the pairing law amended | P3 | P3 | execute-phase | `bun test scripts/test-budget.test.mjs` exits 0 (the scope-rule cases assert the exemption) | the decision row in decisions.md + the exemption cases in the suite | planned |
| O7 | S7 | the gate's report names the slowest suites and their costs on stderr with the ≤180s wall as the named budget line | P6 | P6 | execute-phase | `bun scripts/local-gate.mjs` exits 0 with the wall report on stderr | the E line recording the stderr report | planned |
| O8 | S2a | the ladder's pass/fail surface is the per-unit ceiling + the wall, never the hard AC2 ratio numbers — trend markers only | P2 | P2 | execute-phase | `bun test scripts/test-budget.test.mjs` exits 0 (the trend-vs-gate cases assert silence on improvement) | the trend-vs-gate cases in the suite + the reframe citation in decisions.md | planned |
