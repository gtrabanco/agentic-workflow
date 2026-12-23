# Baton — 444-decision-substrate

State: Active
Legs: 2 → 3
Phase: P3
Location: branch `feat/444-decision-substrate` @ `06cfc2567`
Progress: P1 + P2 landed — `decide`-family wire contract (`decision-model.ts`, leg 1) and the `decisions` base config section (leg 2: `DECISIONS_SCHEMA` + `decisionsIssues` refine — provider formula `{ base_url, model, auth_env_var } | null`, `consumers` over the published consumer names → `on | off | shadow`, defaults `{ provider: null, consumers: {} }`; `config.schema.json` regenerated; `docs/workflow/CONFIG.md` row)
Evidence: `docs/features/444-decision-substrate/SPEC.md` · its `## Log` `E` lines (E7/E8 leg 1, E9/E10 leg 2), never copied here
Gaps: P3–P9, then the coherence-review leg and the close-out ladder (push, PR `Closes #444`, review receipt current at the PR head)
Checks: `bun test packages/agentic-workflow-schema/test/config-contract.test.ts` · exit 0 · 41 pass · schema `bun run test` 1282 pass (69 files) · `bun test packages/agentic-workflow/test/config-cli.test.ts` · exit 0 · 30 pass · `bun scripts/red-first.ts` PASS · `generate-config-schema.ts --check` `current` · `runner phase-lint` PASS · both packages typecheck clean
Review: pending
Blockers: none

## Notes for the successor

- P2's task text names `bun test packages/agentic-workflow-schema/test/config-schema.test.ts` — no such file exists; the config contract suite is `config-contract.test.ts` (the one that pins `BASE_CONFIG_SECTIONS` and per-section validation). The P2 validator in the task list should be read as that file.
- `validateSectionValue` now runs a section's `refine` **beside** the schema's own cloud (it used to run only when the cloud was empty). The `decisions.provider` `anyOf` cloud collapses both branches into one generic `does not match any allowed shape`; the refinement names the field that is wrong. `secretsScan`'s own cases (`validateSectionValue` over `extraRules`/`canaries`) stayed green — its refinement message set is unchanged.
- Two pre-existing items unchanged from leg 1: the unit doc's declared `ac-hash` re-derives stale at the frozen commit (`declared b6c2170d…`, computes `2335bcb6…`, hash-only `SCAFFOLD DEFECT`), and `runner docs-generate --check` reports DRIFT (`docs/ROADMAP.md`, `docs/generated/units.md`) — P7/P9's territory.
- `decisions.md`'s `residual-promise@1` block still names `packages/agentic-workflow/src/decide/index.ts`; the task list's authoritative name for the family is `signal` (`packages/agentic-workflow/src/signalone/`). Reconcile the residual-promise row to the shipped path in P3/P6.
- Commit hook: the telemetry `pre-commit` hook raced a concurrent `chore(telemetry)` committer on this branch again (leg 2's second commit failed once with `cannot lock ref 'HEAD' … expected 879903d63`); `AGENTIC_WORKFLOW_SKIP_TELEMETRY_HOOK=1` was used for this leg's commits. `docs/workflow/TIER_COST.md` + `.pi/.telemetry/sessions.jsonl` are the concurrent committer's bytes — leave them alone.
