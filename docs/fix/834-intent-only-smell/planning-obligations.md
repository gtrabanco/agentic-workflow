# 834 — planning obligations — `planning-obligations.md`

| id | requirement | validator | verified |
|---|---|---|---|
| O1 | the check set publishes nine ids exactly (SL-01…SL-09), frozen | `bun test packages/agentic-workflow/test/skills.screen.test.mjs` (closed-set pin) | yes — E2 |
| O2 | the Governance-Decay scoping holds: owner-named lines and backticked lines admit | same suite, `SL-09 admits its declared shapes` | yes — E2 |
| O3 | report-only: warnings never flip the verdict/exit; the shipped-clean pins keep their meaning | `bun test scripts/skill-lint.test.mjs` + the crate's shipped-tree pin | yes — E2 |
| O4 | the owner-ordered validation runs entirely on `nan/qwen4-35b-a3b` with one subagent and its numbers land in the PR | the session log + the PR description | yes — E4 |
