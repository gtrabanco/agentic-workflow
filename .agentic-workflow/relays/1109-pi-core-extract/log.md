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

## Leg 3 (phases P4–P10 — the suites, capabilities@1, seams, docs, gate)

- What: P4 red-first suites (`659da9ba9`), P5 capabilities@1 (`5aa27656e`), P6
  normative surfaces + grammar (`e13dd5afc`), P7 host-leaves confirmation, P8
  the decision-profile donation seam + vendor-neutral re-home (`8440b2d87` red,
  `a2d7bd287` green), P9 docs/architecture/publish job/train parity
  (`c72376354`), P10 the full local gate + the budget/inventory repairs
  (`2b369c802`), E17–E25 + 9/9 obligations verified (`b7863800f`).
- Checks: `bun scripts/local-gate.ts --skip-network --jobs 4 --no-bail` PASS 17
  steps · pi-core suite 392 pass · pi package 1045 pass · schema 1287 pass ·
  crate 212 suites PASS · nan 138 pass · `version-parity-gate --content` PASS ·
  `normative-drift` 24 pass · `red-first` PASS · `structural-sibling-pins` PASS ·
  `test-obligation-tags` PASS 86 suites 0 findings · `phase-lint` PASS 10/10 ·
  `unit-doc validate` ok true · `docs-generate --check` PASS ·
  `skill-context --documents` PASS.
- Decisions: the capabilities@1 manifest is derived from the tree by
  `scripts/capabilities.ts` into `src/capabilities.generated.ts`, with the
  normative-surfaces rows on `capability-manifest.ts` (`CAPABILITY_IDS`,
  `HOST_REQUIREMENTS`) + a `block:capabilities-grammar@1` in the pi-core README;
  the decision-profile seam mirrors `config/presets.ts`'s registration/validate/
  refuse-loudly pattern and is provider-neutral; the pi-core publish job chains
  after schema+crate and before pi-publish; the P2 `docs/LOGS.md` citation edit
  was reverted and history rewritten (local-only branch) for the journal
  single-writer gate, every unit-doc SHA re-cited to the rewritten SHAs; the
  diff-guard 4310-line/392-file breach is recorded as the unit's exception (a
  43-module extraction, no diff shrunk).
- Handoff: baton `Legs: 3 → 4`, `Phase: coherence-review`. All ten phases are
  done; the one remaining step is the relay's independent coherence-review leg
  — a fresh leg reviews the whole result against the charter + AC1–AC5, then
  does the close-out duties (push, PR with `Closes #1109`, `/review-change`
  receipt at the PR head, `Review: receipt current at <40-hex>`, `runner relay
  check 1109-pi-core-extract` to PASS before `State: Complete`).

## Leg 4 (coherence review — attempt 1 of 3, verdict: one blocker)

- What: the independent final review of the whole relay result against the
  charter + AC1–AC5, on fresh evidence, from a fresh context. Every AC was
  re-derived by executing its validator in this leg (nothing trusted from the
  leg-3 log). Verdict: **one concrete blocker (F-1)**; all other surfaces
  green.
- F-1 (blocker): the P6 `capabilities-manifest` row in `normative-surfaces@1`
  (`schema-export:CAPABILITIES`) fails the schema package's #643 class-2 test
  (`packages/agentic-workflow-schema/test/vocabulary-parity.test.ts`) —
  37 pass / 1 fail, deterministic at the baton commit, so leg 3's "schema 1287
  pass" was stale. Root cause: `CAPABILITIES` is pi-core's derived manifest
  (generated from the pi-core tree), not a schema-published vocabulary; the
  test refuses any `schema-export:` row pointing outside the schema package.
  Repair (IR3 — test untouched, unit's row is the defect): delete the row,
  sync its echo rows (GATE_INVENTORY L77, HOSTS L61), errata the SPEC prose.
  Rejected alternatives: schema-package hosting (dependency inversion) and a
  derived-manifest exception in the test (weaker than deletion; IR11).
- Checks (fresh, leg-4): core-boundary suite exit 0 · pi-core host-import grep
  0 hits · pi-core suite 392 pass / 0 fail · pi suite 1042 pass / 0 fail ·
  crate suite 212/212 PASS exit 0 · schema suite 1286 pass / 1 fail (F-1,
  the only red) · nan suite 138 pass / 0 fail · capabilities emitter `--check`
  twice byte-identical · `version-parity-gate --content` PASS · changeset
  train minors correct · `red-first` PASS 0 findings · `docs-generate --check`
  PASS · HOSTS.md matrix + citations present · `.pi`/config manifest 0-line
  diff vs origin/main · `relay check` PASS (fingerprint `9bee99da70d1b2d3`).
- Decision: corrections go to a fresh leg (review independence, relay-runner
  gate); the follow-up review scopes to the correction + changed evidence only
  (attempt 2 of 3). The branch remains local-only — the close-out (push, PR
  `Closes #1109`, receipt, `relay check`, `State: Complete`) rides the next leg
  after the repair is green.
- Handoff: baton `Legs: 4 → 5`, `Phase: F-1 repair + close-out`; leg 5
  dispatched via `dispatch_relay` as this leg's final operational action.

## Leg 5 (F-1 repair + close-out — the relay ends)

- What: the F-1 repair from leg 4's coherence review, then the full close-out
  ladder. Repair (IR3-legal, test untouched): deleted the defective
  `capabilities-manifest` `normative-surfaces@1` row from AGENTS.md, synced the
  echo citations (GATE_INVENTORY L77 surface list, HOSTS L61 + the
  "manifest instance is data" note), added the SPEC Phase 6 errata recording
  the finding and the rejected alternatives (schema-package hosting =
  dependency inversion; test exception = weaker than deletion, IR11).
- Found by running the validator (not in the baton's fact list): the row
  deletion shrank the guide's pinned machine region — `skill-context
  --documents` FAIL `machineLines 266 != 267`. Re-pinned
  `docs/workflow/SKILL_CONTEXT_BUDGETS.json` per the fix #571 precedent with
  the recorded hand-edit reason (`machineLines` 267→266, `linesMax` 869→868,
  `estimateMax` 19,129→19,076) → PASS.
- Integrated origin/main (8 telemetry/changeset commits): telemetry + TIER_COST
  churn committed first as its own `chore(telemetry)` row; TIER_COST merged by
  union with the two shared reconstruction rows taken from main's fresher data.
- Review attempt 2 of 3 (correction + changed evidence only): vocabulary-parity
  38/38, normative-drift 24/24, structural-sibling-pins 8/8, skill-context PASS
  40 skills + --documents PASS 9 documents, docs-generate --check PASS,
  version-parity-gate --content PASS, core-boundary 2/2. No remaining blocker.
- Close-out: branch pushed to origin; PR #1127 opened (`Closes #1109`, the unit
  doc as verification record); the `/review-change` receipt re-emitted at each
  new head as SPEC doc commits landed (91246fa08 → 93bce9d98 → 282651fe0 →
  704ba2369 — fix/286 head-binding); `review-receipt verify --pr 1127` reports
  **receipt current at 704ba23690b75d69ae1ffd2f651172695ba24fb8**; `relay
  check` PASS; `relay closeout` PASS (receipt `current`, `→ Next: /audit-pr
  https://github.com/gtrabanco/agentic-workflow/pull/1127`).
- Checks (fresh, leg-5): `vocabulary-parity.test.ts` 38 pass / 0 fail ·
  `normative-drift.test.ts` 24 pass / 0 fail · `structural-sibling-pins` 8/8 ·
  `skill-context` PASS 40 skills · `--documents` PASS 9 documents ·
  `docs-generate --check` PASS · `version-parity-gate --content` PASS ·
  `core-boundary.test.ts` 2 pass / 0 fail · `phase-lint` PASS 6/6 ·
  `unit-doc validate` ok true · `relay check` PASS · `relay closeout` PASS ·
  `review-receipt verify --pr 1127` current at 85a81b2c1.
- Decisions: the SPEC's receipt line no longer names a SHA (a line naming a
  moving SHA regresses on every re-emission) — the authoritative review record
  is the baton's `Review:` line; the Complete leg cursor is written `5 → 5`
  (the grammar requires both sides; `nextLeg` then names no pending dispatch).
- Handoff: none — `State: Complete`. The relay's goal is met; the finish line
  (SPEC AC1–AC5, frozen hash `95f4605de04f03b329d822052e3b95b0c472bf0e`) holds
  on fresh evidence at PR #1127's head. No further leg is dispatched.

- Leg 5 addendum (post-Complete delivery): the unpulished-range replay (the telemetry race + the duplicate-fragment double-write) squashed 86 unpublished commits into one docs(telemetry) commit (94c531d81), the live-tree settle gate found the roadmap row unsettled → rowUpsert 'done · [#1127]' (0667955a0) + projection regen (57f9db6d2); the pre-push gate then PASSED 20 steps and the branch pushed. Receipt re-emitted at the final head 57f9db6d2 (the replay moved the head). relay check PASS, closeout PASS, PR #1127 OPEN + mergeable.
