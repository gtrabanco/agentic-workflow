# Baton — 1109-pi-core-extract

State: Active
Legs: 2 → 3
Phase: P4
Location: branch `feat/1109-pi-core-extract` @ 41e8a4e59 (baton commit is the
  next one; P2 at f1fbac9e9, P3 at 2b452fdf2, lockfile edge at 0467e0ee2,
  doc citations at 8139dab4c, evidence at 10bf1a231, docs projection at
  019148b4e, nan companion at d728f5f88, E15/E16 at 41e8a4e59)
Progress: P1–P3 DONE.
  - P2 — the git-`mv` of `routing/`, `conductor/`, `guards/`, `config/`,
    `stateflow/`, `session-telemetry.ts`, `runner-bin.ts` into
    `packages/pi-core/src/` (43 modules; family barrels `routing/index.ts`,
    `guards/index.ts`, `config/index.ts`, `stateflow/index.ts`; `src/index.ts`
    re-exports every family, naming the runtime `ModelRef`/`StateFlowBackend`
    to resolve the two collisions with config's same-named types); pi-core's
    `package.json` gained an `exports` map (every module + each family barrel,
    `types` → dist / `import` → src, the crate's own pattern) and its
    `tsconfig.json` gained `"types": ["node"]` (the dts emit needs it; the pi
    package relied on the implicit auto-include). The 35 core-only suites and
    `test/fixtures/advance-runner.ts` moved to `packages/pi-core/test/`.
  - P3 — the pi package imports `@gtrabanco/pi-core/<family>/<module>` (and
    `…/session-telemetry`, `…/runner-bin`), declares the exact pi-core pin
    (`5.0.3`), the lockfile records the edge; the gate's `TYPECHECK_PACKAGES`
    includes pi-core and a `pi-core-suite-bun` step runs its suite; the
    ledger-ownership map's tier-cost owner is `pi-core:session-telemetry`; the
    test-obligation `protects=` paths follow the move; `mutation-check.ts`
    repoints its core rows at `../pi-core/src/...` and rebuilds pi-core when a
    core mutant is applied. The companion `@gtrabanco/pi-nan-agentic-workflow`
    was rewired too (deep dist config imports → `@gtrabanco/pi-core/config/*`,
    peer dep pi-core `>=5.0.3`) and `tests/typescript-patterns.test.ts`'s
    package census gained pi-core. Historical unit-doc citations of the moved
    paths are repointed (`8139dab4c`); the docs projection re-emitted its
    pi-core + unit-1109 rows (`019148b4e`).
Evidence: `docs/features/1109-pi-core-extract/SPEC.md` `## Log` E12–E16 ·
  P2 validators: grep over `packages/pi-agentic-workflow/src` for
  `src/(conductor|routing|guards|stateflow|config)` counts 0 ·
  `bun run --cwd packages/pi-core build` exit 0 (43 files) ·
  P3 validator `bun check -p tsconfig.json` (cwd pi-agentic-workflow) exit 0
  (37 files) · `bun run --cwd packages/pi-agentic-workflow test` 1042 pass /
  0 fail (80 files) + `RUNNER-SUBCOMMANDS pass: 87 names` ·
  `bun run --cwd packages/pi-core test` 379 pass / 0 fail (34 files) ·
  `bun run --cwd packages/pi-nan-agentic-workflow test` 138 pass / 0 fail ·
  `bun run --cwd packages/agentic-workflow test` 212 suites PASS ·
  `bun scripts/local-gate.ts --only typecheck --skip-network` PASS ·
  `bun install --frozen-lockfile` exit 0 · `unit-doc validate` ok true ·
  `phase-lint` PASS 10/10 · `red-first` PASS · `structural-sibling-pins` PASS ·
  `test-obligation-tags` PASS (86 suites, 0 findings) · `docs-generate --check`
  PASS · `skill-context` PASS.
Gaps: P4–P10 unexecuted — the three red-first suites
  (`packages/pi-core/test/core-boundary.test.ts`,
  `packages/pi-core/test/capabilities.test.ts`,
  `packages/pi-agentic-workflow/test/adapter-surface.test.ts`), the
  capabilities@1 schema export + emitter (P5), the normative-surfaces rows
  (P6), the host-side leaves confirmation (P7 — the picker/subagent/extension
  files already stayed in the pi package), the donation seams + the
  decision-profile seam born in pi-core + the signals re-export (P8), HOSTS.md
  + architecture invariants + PACKAGES/README rendered-fact + changeset minor
  for both packages + one-train parity (P9), the full local gate (P10), then
  the coherence-review leg, then the close-out duties (push, PR with Closes
  #1109, review receipt, relay check).
Facts the successor needs:
  - `pi-core/package.json` `files` lists README.md / CHANGELOG.md / LICENSE
    and the package has none yet — P9's docs duty (plus the companion
    CHANGELOG row / changeset both packages minor, AC5).
  - The gate's `version-parity-content` step is RED for the pi-core
    companion-row-missing (`version-parity-gate.ts --content`), and
    `tests/release-workflows.test.ts` fails the per-member publish-job check
    (pi-core has no publish job in `.github/workflows/publish.yml`) — both are
    the release-train duty ride P9/P10 per the charter.
  - `pi-nan-agentic-workflow`'s peer dep moved from pi-agentic-workflow to
    pi-core (`>=5.0.3`); its `package.json` + lockfile edge are committed
    (`d728f5f88`).
  - The `code.md` / `units.md` / `ROADMAP.md` rows for pi-core and unit 1109
    were emitted by `docs-generate` (never hand-edit them).
Blockers: none
Review: pending
