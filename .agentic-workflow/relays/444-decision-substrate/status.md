# Baton — 444-decision-substrate

State: Active
Legs: 1 → 2
Phase: P2
Location: branch `feat/444-decision-substrate` @ `2bc7484be`
Progress: P1 landed — `decision-model.ts` wire contract in the schema package (question kinds, degradation matrix, consumer switches, provider formula, strict `decision-template@1` validator), exported from the package root; red suite alone before green (`cfe437730` → `2bc7484be`)
Evidence: `docs/features/444-decision-substrate/SPEC.md` · its `## Log` `E` lines (E7 red, E8 green), never copied here
Gaps: P2–P9, then the coherence-review leg and the close-out ladder (push, PR `Closes #444`, review receipt current at the PR head)
Checks: `bun test packages/agentic-workflow-schema/test/decision-model.test.ts` · exit 0 · 14 pass · schema `bun run test` 1276 pass · `bun scripts/red-first.ts` PASS · `runner phase-lint` PASS
Review: pending
Blockers: none

## Notes for the successor

- Pre-existing, outside this leg: the unit doc's declared `ac-hash` already re-derives stale at the frozen commit (`declared b6c2170d…`, computes `2335bcb6…`) — `runner scaffold-contract authoring docs/features/444-decision-substrate/SPEC.md` reports `SCAFFOLD DEFECT` on the hash alone; my edits do not touch the `## Acceptance criteria` section. And `runner docs-generate --check` reports `DRIFT` (`docs/ROADMAP.md`, `docs/generated/units.md`) at the frozen commit too — that is P7/P9's territory.
- `decisions.md`'s `residual-promise@1` block names `packages/agentic-workflow/src/decide/index.ts`; P3's task names the family `signal` (`packages/agentic-workflow/src/signalone/`). The task list is authoritative for the path — the successor should reconcile the residual-promise row to the shipped path in P3/P6.
- Commit hook: the telemetry `pre-commit` hook races a concurrent `chore(telemetry)` committer on this branch; `AGENTIC_WORKFLOW_SKIP_TELEMETRY_HOOK=1` was used for both leg-1 commits.
