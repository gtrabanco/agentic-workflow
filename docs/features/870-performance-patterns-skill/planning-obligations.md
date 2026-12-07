# 870 — performance-patterns-skill · planning obligations

One row per normative behaviour, compatibility invariant, affected use case and
required failure state. Nine-column shape owned by
`skills/pre-execution-review/references/LEDGERS.md` §2; every row is `planned` at
cut time and becomes `verified` only with its validator run in the foreground and
its evidence recorded where `required-evidence` says.

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1, S8 (AC1), S10 | the skill is repo-only: `user-invocable: false` plus `metadata.internal: true`, absent from the discoverable set, and listed alphabetically in the plugin manifest | P5, P6 | P5 | execute-phase | `bun scripts/skill-surface-counts.mjs` prints `count:metadata-internal 2` and `count:discoverable 32` · `rg -c "skills/performance-patterns" .claude-plugin/plugin.json` matches 1 | the counts output and the manifest line | verified |
| O2 | S2, S8 (AC2) | the catalogue documents at least 15 pattern rows, each carrying an evidence cell | P4 | P4 | execute-phase | `bun scripts/perf-benchmarks.mjs --check` exits 0, refusing fewer than the declared minimum | the check exit and the row count | verified |
| O3 | S2, S8 (AC7), S10 | every published multiple is measured at this head and cites its bench case or its probe | P4 | P4 | execute-phase | `bun scripts/perf-benchmarks.mjs --check` exits 0 on the committed catalogue · `bun scripts/perf-benchmarks.mjs --json` prints one row per case | the bench table | verified |
| O4 | S2, S8 (AC7), S10 | a catalogue row naming an unknown bench case refuses instead of publishing a number nobody measured | P3, P4 | P3 | execute-phase | `bun test scripts/perf-benchmarks.test.mjs` exits 0 including the unknown-case refusal fixture | the fixture case | verified |
| O5 | S3, S8 (AC3) | every anti-pattern rule carries a detector that compiles as a regular expression, so detection is mechanical and not a judgment call | P3, P4 | P3 | execute-phase | `bun scripts/perf-benchmarks.mjs --check` exits 0 with every detector compiled | the check output | verified |
| O6 | S5, S8 (AC5) | the integration is a citation in each existing owner, never a second copy: the `execute-phase` reference, `review-perf`, `skill-lint`, `unit-lane` | P5, P6 | P6 | execute-phase | `rg -l "performance-patterns" skills/review-perf/SKILL.md skills/execute-phase/references/PERFORMANCE.md skills/skill-lint/references/CHECKS.md skills/unit-lane/references/DESIGN.md` matches 4 files | the four citations | verified |
| O7 | S5, S6, S8 (AC6) | `scripts/perf-benchmarks.mjs` ships with its sibling suite, its declared obligation tag, and the suite asserts contracts, never machine speed | P2, P3 | P3 | execute-phase | `bun test scripts/perf-benchmarks.test.mjs` exits 0 | the suite run | verified |
| O8 | S4, S8 (AC4) | the TypeScript section states the pinned runtime's facts and the decision table for type stripping versus pre-compilation | P4 | P4 | execute-phase | `rg -c "ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX" skills/performance-patterns/references/PATTERNS.md` matches 1 | the section | verified |
| O9 | S8 (AC8), S9 | #867 and #868 are linked as unshipped sibling work, never as existing optimisations | P4 | P4 | execute-phase | `rg -c "issues/867" skills/performance-patterns/references/PATTERNS.md` matches 1 | the links block | verified |
| O10 | S4, S9 | the Node.js support matrix names the minimum version of every quoted feature | P4 | P4 | execute-phase | `rg -c "Support matrix" skills/performance-patterns/references/PATTERNS.md` matches 1 | the table | verified |
| O11 | S1, S8 (AC1) | the budget gate still passes with the new skill measured and its ceiling declared | P6 | P6 | execute-phase | `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context` exits 0 printing `PASS context budgets: 34 skills` | the gate line | verified |
| O12 | S8 (AC1) | the rendered counts match the tree in `README.md`, `docs/workflow/SKILLS.md` and `docs/workflow/REPLICATE.md` | P6 | P6 | execute-phase | `bun test scripts/normative-drift.test.mjs` exits 0 | the suite run | verified |
| O13 | S7, S8 (AC6) | no profiling tool, no browser surface and no wall-clock gate step is added: the bench is never composed into `local-gate` | P7 | P7 | execute-phase | `rg -c "perf-benchmarks" scripts/local-gate.mjs` matches 0 · `bun scripts/local-gate.mjs` exits 0 | the gate run | planned |
