# Baton — 1045-typescript-crate-conversion

State: Active
Legs: 2 → 3
Phase: P3
Location: branch `feat/1045-runner-crate-typescript` @ 9e1a65522
Progress: P1 and P2 executed. P2: benchmark harness landed red-first — `tests/bench-aot.test.mjs` (`603f09156`, red: module absent) then `scripts/bench-aot.mjs` (`e9730a7fd`, green 8/8); measures interleaved user-CPU (bash `TIMEFORMAT='%U %S'`, per child) of the compiled binary vs `bun <entry>` on the 1011 startup rows, median + ±5% noise band verdict, `bench-aot@1` JSON document; `--smoke --json` exit 0; unit doc `## Log` E9 + P2 line + `## Next` = P3; `docs/generated/code.md` regenerated (new script row); `runner unit-route` answers `next: /execute-phase 1045-typescript-crate-conversion P3 (tier: cheap)`.
Evidence: `docs/features/1045-typescript-crate-conversion/SPEC.md` `## Log` E9 (+ E1–E8) · commits 603f09156, e9730a7fd, 9e1a65522
Gaps: P3–P21 pending (crate tsc substrate P3, src slices P4–P8, bin P9, crate tests P10, scripts P11, tests P12, pi/schema/pi-nan test suites P13–P15, strays P16, AOT path P17, benchmark P18–P20, release settle P21). Carried notes: the committed baseline's full default harness run on the untyped tree is still open (E9 carries only the smoke reading; the full default run lands at P18/P20); `perf-benchmarks.mjs` cannot load under `node` (pre-existing, imports the crate's `bun:sqlite` chain) but passes under the gate's bun invocation.
Checks: `bun test tests/bench-aot.test.mjs` 8 pass · `bun scripts/red-first.mjs` PASS (47 pairs, 0 findings) · `bun scripts/run-root-suite.mjs tests/bench-aot.test.mjs tests/structural-sibling-pins.test.mjs tests/red-first.test.mjs` all PASS · `bun test --timeout=30000 tests/structural-sibling-pins.test.mjs tests/temp-hygiene.test.mjs tests/red-first.test.mjs` 38 pass · `runner phase-lint` PASS 21/21 (fingerprint 72ca313608c9316f25b8a45bc75cff485935fd988f1b6c9395f0eed38782cda8) · `runner unit-doc 1045-typescript-crate-conversion validate` ok, violations [] · `runner docs-generate --check` PASS after regeneration · `runner unit-route` next P3 (tier cheap)
Review: pending
Blockers: none
