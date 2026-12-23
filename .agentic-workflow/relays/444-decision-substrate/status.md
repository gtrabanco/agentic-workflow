# Baton — 444-decision-substrate

State: Active
Legs: 3 → 4
Phase: P4
Location: branch `feat/444-decision-substrate` @ `dff0c59f4`
Progress: P1 + P2 + P3 landed — P1 wire contract (`decision-model.ts`), P2 `decisions` config section, P3 the `signal` producer (`packages/agentic-workflow/src/signalone/`: `templates.ts`, `client.ts`, `index.ts` + `RUNNER_COMMANDS`/help/README/RUNNER.md registration + pi generated subcommands list at 86 names)
Evidence: `docs/features/444-decision-substrate/SPEC.md` · its `## Log` `E` lines (E7–E13), never copied here; obligations ledger `planning-obligations.md` (O4–O7, O12, O14 verified)
Gaps: P4–P9, then the coherence-review leg and the close-out ladder (push, PR `Closes #444`, review receipt current at the PR head)
Checks: `bun test packages/agentic-workflow/test/producer-signalone.test.ts` · exit 0 · 30 pass · crate `bun run test` exit 0 · schema `bun run test` exit 0 (1282 pass / 69 files) · pi `bun run test` exit 0 (1415 pass / 113 files) · `bun scripts/red-first.ts` PASS · `runner phase-lint` PASS · `runner unit-doc validate` ok · `runner test-obligation-tags` PASS · `bun scripts/run-root-suite.ts tests/secret-scan.test.ts` PASS · `runner docs-generate --check` DRIFT (pre-existing)
Review: pending
Blockers: none

## Notes for the successor

- P3 shipped: template loader (`signalone/templates.ts`), SystemOne serial client (`signalone/client.ts`: ≤1 in flight, 429→~1 s retry, timeout, ≤64-question bound, response shaping refuses an undeclared option), CLI (`signalone/index.ts`: `signal run --template <id> --state <file|-> [--shadow] [--json] [--root]` and `signal explain <id>`), typed `signal-result@1` with provenance, the degradation matrix + the fail-closed `unconfigured` state (no provider or consumer switch off ⇒ recorded, never a call), one JSONL audit row per call at `<root>/.agentic-workflow/decisions/audit.jsonl`. `--shadow` records a recommendation; nothing enforces it (D4).
- The `signal` subcommand is registered in `RUNNER_COMMANDS` + a help row; the crate README usage line + Commands row and `skills/runner-contract/references/RUNNER.md` carry it; the pi package's `runner-subcommands.generated.ts` was regenerated (86 names) so the pi suites stay green. `runner.dispatch.test.ts`'s pinned shipped-command list gained the `signal` row (same pattern every prior command added).
- A real gap surfaced from leg 2 and was repaired here: two P2 secret-shaped test fixtures tripped `secret-scan` (`config-contract.test.ts:622` openai-key, `config-cli.test.ts:669` github-token). Two narrow allowlist entries (path + rule + reason + evidence, IR13) in `scripts/secret-scan-allowlist.json`; `secret-scan` is green (3 allowlisted, 0 findings). Do not remove those entries, and do not re-shape those fixtures without re-running the scan.
- The `signal` suite is 30 cases; the six `producer-signalone` obligations O4–O7/O12/O14 are verified in `planning-obligations.md`. O8 stays `planned`: its `runner signal explain triage-route` validator waits for the P6 pilot template (P3's `explain` cases are green against a fixture template).
- `docs/features/444-decision-substrate/decisions.md` residual-promise row now names the shipped path `packages/agentic-workflow/src/signalone/index.ts` (was the stale `decide/index.ts`).
- Unchanged pre-existing items: the unit doc's declared `ac-hash` re-derives stale at the frozen commit (hash-only `SCAFFOLD DEFECT`), and `runner docs-generate --check` reports DRIFT (`docs/ROADMAP.md`, `docs/generated/units.md` — P7/P9 territory).
- Commit hook: leg 3 used `AGENTIC_WORKFLOW_SKIP_TELEMETRY_HOOK=1` for its commits against the concurrent `chore(telemetry)` committer; `docs/workflow/TIER_COST.md` and `.pi/.telemetry/sessions.jsonl` are that committer's bytes — leave them alone.
- A flaky-under-load case observed once: `packages/agentic-workflow/test/receipt-staleness-attribution.test.ts` failed under the parallel crate suite and passed standalone and on re-run (timing, not the change).
