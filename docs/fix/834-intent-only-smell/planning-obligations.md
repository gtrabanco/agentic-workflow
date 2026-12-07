# 834 — planning obligations — `planning-obligations.md`

One row per normative behaviour, compatibility invariant, affected use case and
required failure state (the nine-column shape owned by
[`skills/pre-execution-review/references/LEDGERS.md`](../../../skills/pre-execution-review/references/LEDGERS.md)).

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | SPEC S1 (the closed set at nine) | the published check set is frozen; both suite pins and the CLI header follow (`SL-08`'s precedent, issue #726 addendum) | implement | P2 | `packages/agentic-workflow/src/skills/screen.mjs` | `bun test packages/agentic-workflow/test/skills.screen.test.mjs` exits 0 | the closed-set pin's pass line | verified |
| O2 | SPEC S2 (line-scoped detector) + 2606.22528 (Governance-Decay scoping) | a rule a machine owns by name stays prose: owner-token lines, backticked lines, headings, tables and fences admit | implement | P2 | `packages/agentic-workflow/src/skills/screen.mjs` | `bun test scripts/skill-lint.test.mjs` exits 0 (`SL-09 admits its declared shapes`) | the allowances pin's pass line | verified |
| O3 | SPEC S3 (report-only semantics) | the hard pane's contract is untouched: a warnings-only tree passes, the shipped-tree sails stay green | implement | P2 | `packages/agentic-workflow/src/skills/screen.mjs` (the `warnings` lane) | `bun test packages/agentic-workflow/test/skills.screen.test.mjs` exits 0 (`the shipped skills tree screens clean`) | the tree pin's pass line | verified |
| O4 | SPEC S2 (the route contract) + issue #834's fix-now (delete) route | the CLI prints `REPORT` lines and one `warnings:` line when warnings exist; byte-stable for warnings-free scans | implement | P2 | `scripts/skill-lint.mjs` | `bun test scripts/skill-lint.test.mjs` exits 0 (the three SL-09 CLI cases) | the CLI cases' pass lines | verified |
| O5 | owner order (2026-12-07, this session) | the validation runs entirely on `nan/qwen4-35b-a3b` via ONE subagent; precision + allowance numbers recorded | evidence | P4 | the session journal + the PR description | the subagent id `4c81a4e0` carries the verdicts | the 22/45 ≈ 49% and 9/9 = 100% numbers | verified |
| O6 | SPEC S4's offline contract | the docs projections and the local gate hold on the branch (docs-generate check PASS; unit-lineage stage-plan prints the six steps) | docs | P3 | `docs/fix/834-intent-only-smell/SPEC.md` | `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0 | the check's PASS verdict | verified |
