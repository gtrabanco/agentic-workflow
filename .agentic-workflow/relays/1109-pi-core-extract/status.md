# Baton — 1109-pi-core-extract

State: Active
Legs: 1 → 2
Phase: P2
Location: branch `feat/1109-pi-core-extract` @ d31d63ffc (baton commit;
  P1 evidence at c64e9aeeb, skeleton at f226fb8ea)
Progress: P1 DONE — `packages/pi-core` cut and registered as a workspace member
  (`@gtrabanco/pi-core` 5.0.3, pins `@gtrabanco/agentic-workflow` 5.0.3,
  `@gtrabanco/agentic-workflow-schema` 5.0.3, `jsonc-parser` 3.3.1; tsconfig
  mirrors the pi package's strict options; bunfig preload; .gitignore; a
  placeholder `src/index.ts` exporting `PI_CORE_PACKAGE`). `bun.lock` refreshed
  (+14 lines, member + resolver entry). P2–P10 unexecuted.
Evidence: `docs/features/1109-pi-core-extract/SPEC.md` `## Log` E9–E11 ·
  P1 validators: `bun install --frozen-lockfile` exit 0 and
  `bun run --cwd packages/pi-core build` exit 0; `bun check` clean;
  `tests/workspace-lock-policy` + `version-parity-gate` + `typescript-patterns`
  green; pi package build/check/alias-coverage/skill-parity green; red-first PASS.
Gaps: P2–P10 unexecuted (the move; adapter rewiring; the three red-first suites;
  capabilities@1 grammar + emitter; normative-surfaces rows; host-side leaves;
  donation seams + decision-profile born in pi-core; HOSTS.md + parity +
  rendered-fact; full local gate), then the coherence-review leg, then the
  close-out duties (push, PR with Closes #1109, review receipt, relay check).
Known gap (not a blocker): `scripts/version-parity-gate.ts --content` reports
  `companion-row-missing` for `@gtrabanco/pi-core` — the CHANGELOG companion
  table has no pi-core section and no changeset declares it; release-train duty
  owned by AC5/P9–P10, expected to red until then.
Checks: `runner relay check 1109-pi-core-extract` exit 0 · `unit-doc validate`
  ok true · `phase-lint` PASS 10/10 · red-first PASS (0 findings).
Review: pending
Blockers: none
