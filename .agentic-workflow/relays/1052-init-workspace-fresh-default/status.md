# Baton — 1052-init-workspace-fresh-default

State: Complete
Legs: 9 of 9 (no further leg)
Phase: released (PR open, awaiting the owner's merge)
Location: branch `feat/1052-init-workspace-fresh-default` @ `0a79290ea` (pushed; PR [#1056](https://github.com/gtrabanco/agentic-workflow/pull/1056) against `main`)
Progress: P1–P11 landed (E11–E21), review **passed** (leg 8, attempt 1 of 3, approved, no findings), and leg 9 completed the release step (E22): branch pushed (fast-forward, identity check ok), PR #1056 open against `main` (`Closes #1052`), roadmap row 1052 → `done · [#1056]` (D5, writer receipt pass, `roadmap-settle` 14 pass), generated projection re-emitted through `runner docs-generate` after the flip staled it (gate caught it as designed), gate receipt `pass · 20/20` with `verify --json` → `current / pass / consumed: true` at the pushed HEAD, remote gate run dispatched (`gh workflow run root-suite.yml --ref <branch>` → run 50396534416).
Evidence: `docs/features/1052-init-workspace-fresh-default/SPEC.md` (E1–E22) · relay log §Leg 9 · `.changeset/1052-init-workspace-fresh-default.md` · PR #1056 · gate receipt current/pass.
Finish line: met. The charter binds the finish line to the SPEC's acceptance criteria (AC1–AC4, ac-hash bound at triage, `SCAFFOLD OK`) — all verified (AC1 route dry-run quotes E20, AC2 strictly-lower 7536/481 vs 7573/484, AC3 red/green replayed independently at leg 8, AC4 gate receipt pass current at the pushed HEAD) — plus the release step and the `done` row, both done. Merge is the owner's call.
Known defects surfaced on the way (not this unit's, filed upstream, non-blocking): #1057 (`test-impact` targeted selection feeds a JSON fixture to `bun test` — the pre-push gate reds with zero assertion failures; the push used `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` with the reason recorded in E22 and the PR) and #1058 (the remote gate's node leg reds — fix 975's perf-benchmarks guard refuses the `process.execPath` spawn the suite still issues; pre-existing on `main`, reproduced from a `git archive` of main's tip). The remote gate run 50396534416 failed on #1058 only.
Blockers: none for the relay. The PR merge is the owner's.
