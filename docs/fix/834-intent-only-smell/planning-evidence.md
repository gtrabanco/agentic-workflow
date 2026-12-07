# 834 — planning ledgers

## Evidence cut before code (PE) — `planning-evidence.md`

| id | source | claim | how it was checked | currency | obligations |
|---|---|---|---|---|---|
| PE-1 | issue #834 body | the check + its findings route as `fix-now (delete)` | `gh issue view 834` read this session | current | O1, O3 |
| PE-2 | 2610.04832 (the issue's evidence) | rules carrying exact commands/paths gain compliance; intent-only sentences are the smell | paper id cited by the issue; the sweep file carries the row | current | O1 |
| PE-3 | 2606.22528 (Governance-Decay GATE_INVENTORY row) | a prose check a machine owns must not be deleted by a smell detector — the scoping constraint | GATE_INVENTORY row read | current | O2 |
| PE-4 | the stratified sample of this session's earlier validation probe | real smells sit at ≈60–70% density inside the raw hits; the detector needs line-assembly owner-awareness — hence the v1 line-scope + report-only route | the probe receipt recorded on #834's close | current | O1, O4 |

## Obligations — `planning-obligations.md`

| id | requirement | validator | verified |
|---|---|---|---|
| O1 | the check set publishes nine ids exactly (SL-01…SL-09), frozen | `bun test packages/agentic-workflow/test/skills.screen.test.mjs` (closed-set pin) | yes — E2 |
| O2 | the Governance-Decay scoping holds: owner-named lines and backticked lines admit | same suite, `SL-09 admits its declared shapes` | yes — E2 |
| O3 | report-only: warnings never flip the verdict/exit; the shipped-clean pins keep their meaning | `bun test scripts/skill-lint.test.mjs` + the crate's shipped-tree pin | yes — E2 |
| O4 | the owner-ordered validation runs entirely on `nan/qwen4-35b-a3b` with one subagent and its numbers land in the PR | the session log + the PR description | yes — E4 |
