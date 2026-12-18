# Baton — 1045-typescript-crate-conversion

State: Active
Legs: 1 → 2
Phase: P2
Location: branch `feat/1045-runner-crate-typescript` @ dba4b9e4b
Progress: P1 executed and recorded — frontier census re-run (784 files / 237 426 LOC, 15 strays, 30 `.d.mts`), D1 duplicate roadmap row removed, `docs/generated/units.md` regenerated; the unit doc's `## Log` section repaired (planning records D2–D7/E1–E7/P1 were under `## Next`; moved into `## Log`, single `P1` record, `## Next` = P2) so `runner unit-route` now answers `next: /execute-phase 1045-typescript-crate-conversion P2 (tier: cheap)`
Evidence: `docs/features/1045-typescript-crate-conversion/SPEC.md` `## Log` E8 (+ E1–E7) · commits 2b5e434af, dba4b9e4b
Gaps: P2–P21 pending (benchmark harness red-first, crate tsc substrate, src slices P4–P8, bin P9, crate tests P10, scripts P11, tests P12, pi/schema/pi-nan test suites P13–P15, strays P16, AOT path P17, benchmark P18–P20, release settle P21); P1's committed-baseline half (P2's harness first run on the untyped tree) awaits P2's `scripts/bench-aot.mjs`
Checks: `runner docs-generate --check` exit 0 · `runner roadmap-settle --root .` PASS · `bun test tests/roadmap-moved.test.mjs tests/workflow-docs-index.test.mjs` 12 pass · `bun test packages/agentic-workflow/test/docs-generate.test.mjs` 37 pass · `bun test packages/agentic-workflow/test/phase-lint.test.mjs` 169 pass · `runner phase-lint` PASS 21/21 (fingerprint 72ca313608c9316f25b8a45bc75cff485935fd988f1b6c9395f0eed38782cda8) · `runner unit-route 1045-typescript-crate-conversion` next P2 (tier cheap)
Review: pending
Blockers: none
