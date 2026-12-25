# Log — 1109-pi-core-extract

## Bootstrap

2026-12-25 — conductor session: pre-spec → design → plan (fused, standard
tier) complete; unit doc
`docs/features/1109-pi-core-extract/SPEC.md` at 4d137d2ed (AC-hash frozen
`95f4605de04f03b329d822052e3b95b0c472bf0e`); phase-lint PASS 10/10; owner
answered the seam question: relay legs. Packet created (charter, baton, this
log) and committed at 84fd5dfe2; baton set `State: Active` at approval,
`Legs: none → 1`, `Phase: P1`; leg 1 = P1 dispatched via
`agentic_workflow_dispatch_relay` as the conductor's final operational action.

Environment notes for every leg:

- The worktree carries a concurrent telemetry writer committing
  `chore(telemetry): machine ledger rows` every few seconds (`git commit` races
  — retry a refused commit 2–3 times; never treat those commits as lane work,
  and keep `.pi/.telemetry/sessions.jsonl` out of phase commits).
- `runner memory probe` is degraded (session-ambiguity) — record and continue.
- Tool choice every turn: `bun` before `node`, `rg` before `grep`.

## Leg 0 (bootstrap — conductor session, no dispatch)

- What: pre-spec, design + plan (fused) closed — commits 4d137d2ed (unit
  folder) and the pre-spec in the same commit; AC-hash frozen
  `95f4605de04f03b329d822052e3b95b0c472bf0e`; owner answered the seam question:
  relay legs; packet created (charter, baton Draft, this log).
- Checks: `unit-doc 1109-pi-core-extract validate` exit 0 · `phase-lint` PASS
  10/10 · `relay check` run after the leg-0 entry lands (below).
- Handoff: baton moves to `State: Active`, `Legs: none → 1`, `Phase: P1`; leg 1
  = P1 via `agentic_workflow_dispatch_relay` as the conductor turn's final
  operational action.

## Leg 1 (phase P1 — pi-core package skeleton)

- What: cut `packages/pi-core` — `package.json` (`@gtrabanco/pi-core` 5.0.3,
  exact local pins `@gtrabanco/agentic-workflow` 5.0.3 +
  `@gtrabanco/agentic-workflow-schema` 5.0.3 + `jsonc-parser` 3.3.1,
  devDep `@types/node` 26.6.12, `package-build.ts` build script),
  `tsconfig.json` mirroring the pi package's strict options (`strict`,
  `noUnusedLocals/Parameters`, `verbatimModuleSyntax`, `erasableSyntaxOnly`),
  `bunfig.toml` (test preload), `.gitignore`, placeholder `src/index.ts`
  exporting `PI_CORE_PACKAGE`, `test/` dir created. `bun.lock` refreshed: pi-core
  is a workspace member (+14 lines). Committed f226fb8ea; E9–E11 appended to
  the unit doc's `## Log` at c64e9aeeb.
- Checks: `bun install --frozen-lockfile` exit 0 · `bun run --cwd packages/pi-core
  build` exit 0 · `bun check` (pi-core) clean · `tests/workspace-lock-policy`
  (2 pass), `tests/version-parity-gate` (53 pass), `tests/typescript-patterns`
  (19 pass) green · pi package build exit 0 + `bun check` 75 files clean +
  `alias-coverage`/`skill-parity`/`lockfile-policy` 28 pass · `red-first` PASS
  (0 findings) · `unit-doc validate` ok true · `phase-lint` PASS 10/10 ·
  `relay check` exit 0 · `version-parity-gate --content` FAILS
  `companion-row-missing` for `@gtrabanco/pi-core` (no CHANGELOG companion row
  / changeset declares it — release-train duty owned by AC5/P9–P10, expected
  red until then; recorded as a known gap in status, not a blocker).
- Decisions: none new. Commit used `AGENTIC_WORKFLOW_SKIP_TELEMETRY_HOOK=1` so
  the dirty `docs/workflow/TIER_COST.md` telemetry ledger churn was never staged
  into a phase commit (charter: leave telemetry churn to its own commits).
- Handoff: baton `Legs: 1 → 2`, `Phase: P2`. Leg 2 picks
  up P2 (the git-mv of routing/guards/stateflow/config/conductor +
  session-telemetry.ts into pi-core).

## Leg 2 (phases P2 + P3 — the move and the rewiring)

- What: P2 (`f1fbac9e9`) — git-`mv` of `routing/`, `conductor/`, `guards/`,
  `config/`, `stateflow/`, `session-telemetry.ts`, `runner-bin.ts` into
  `packages/pi-core/src/` (43 modules), the family barrels, `exports` map,
  `types: ["node"]`; the 35 core-only suites + `fixtures/advance-runner.ts`
  moved to `packages/pi-core/test/`. P3 (`2b452fdf2`) — pi package imports
  `@gtrabanco/pi-core/<family>/<module>`, exact pi-core pin, gate typecheck +
  `pi-core-suite-bun` step, ledger map owner `pi-core:session-telemetry`,
  obligation paths repointed; lockfile edge `0467e0ee2`; doc citations
  `8139dab4c`; evidence `10bf1a231`; docs projection `019148b4e`; companion
  `pi-nan-agentic-workflow` rewired to pi-core (`d728f5f88`); E15/E16
  `41e8a4e59`. Obligation O6-no-copy flipped to `verified`.
- Checks: pi-core build exit 0 (43 files) · `bun check` pi-agentic-workflow
  exit 0 (37 files) · pi package suite 1042 pass / 0 fail · pi-core suite
  379 pass / 0 fail · nan suite 138 pass / 0 fail · crate suite 212 suites
  PASS · `local-gate --only typecheck` PASS · `frozen-lockfile` exit 0 ·
  unit-doc validate ok true · phase-lint PASS 10/10 · red-first PASS ·
  structural-sibling-pins PASS · test-obligation-tags PASS · docs-generate
  --check PASS · skill-context PASS. Known reds (release-train duty, P9–P10):
  version-parity-content companion-row-missing for pi-core,
  release-workflows per-member publish job for pi-core.
- Decisions: the flat `src/index.ts` barrel names the routing `ModelRef` and
  the stateflow `StateFlowBackend` explicitly (the config family has types of
  the same name — the config variants stay subpath-only); the nan companion's
  peer dependency moves to pi-core at `>=5.0.3` (IR6, no shim); `types: ["node"]`
  added to pi-core's tsconfig because the dts emit needs the type roots.
- Handoff: baton `Legs: 2 → 3`, `Phase: P4`. Leg 3 picks up P4 (the three
  red-first suites) with P5–P10 still unexecuted.
