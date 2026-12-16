# Planning evidence — 1008 red-gate-publish-tests

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | repository | main's red gate reproduces: `docs-generate --check` exits 1 with `NN 905 is ambiguous` and `docs/generated/units.md: stale`; `roadmap-settle` fails with `pr-url-unsettled` on row 974 | local reproduction at base `caf34288f` | read 2026-12-15 | O1, O2 |
| PE-002 | repository | the 5.0.3 train commit left the two pi package changelogs at 5.0.2, the four unit-doc templates at 5.0.2 and the projection-manifest digest stale | `bun run test` in schema/pi packages and `bun run bundle:skills` refusal | read 2026-12-15 | O1, O2, O3 |
| PE-003 | tool-behaviour | `reboundContentHashes` computes the exact digest the projection engine enforces; the refusal prints the same `sha256:15725…` digest | `packages/pi-agentic-workflow/scripts/projection.mjs` run against RUNNER.md | read 2026-12-15 | O3 |
| PE-004 | repository | the CLI bin's eager graph measured ~237 ms cold start on this checkout; `run(argv, io)` + lazy runner-commands reduced it to ~137–147 ms | timed `runner resolve --json` / module import probes | read 2026-12-15 | O4 |
| PE-005 | repository | the existing selective gate used only the `empty` verdict; `test-impact --base` prints the affected suite list and `test-route` owns the committed map planner | read `scripts/local-gate.mjs`, `src/test-impact/index.mjs`, `src/test-route/index.mjs` | read 2026-12-15 | O5 |
| PE-006 | tool-behaviour | bun 1.4.4 supports `--concurrent` per test invocation and `bun check` typecheck in the three TS packages | bun 1.4.4 runs in the workspace | read 2026-12-15 | O7, O8, O9 |
| PE-007 | repository | per-package coverage at this head: crate 66.60/70.63, schema 44.15/48.95, pi 57.59/60.66, pi-nan 52.96/58.82 (funcs/lines) | `bun test --coverage --coverage-reporter=text` per package | read 2026-12-15 | O6 |
| PE-008 | repository | `runner test-budget --trend` at this head reports crate 97.54% (flat against baseline), schema 147.32%, pi 140.69%, pi-nan 169.19%, scripts 53,137 test lines | `runner test-budget --trend` | read 2026-12-15 | O10 |
| PE-009 | repository | R7's named parity/machine-region suites protect distinct owners (schema vocabulary vs crate command, skill parity vs alias coverage); deleting them would remove a live owner's assertions, so the mass-compression target is recorded as remaining work rather than silently weakened | `decisions.md` R7 audit; suite headers | read 2026-12-15 | O11 |
