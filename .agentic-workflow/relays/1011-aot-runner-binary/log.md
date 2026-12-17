# Log — 1011-aot-runner-binary

## Leg 0 (bootstrap)
- 2026-12-17 — packet created after the plan froze (owner chose relay legs, ask cdcab637): charter → unit doc pointer + ac-hash; baton seeded `State: Active`, `Legs: none → 1`, `Phase: P1` @ `00d97cf6f`; transport resolution left to the dispatch tool (`relay.transport` auto). No dispatch yet — leg 1 dispatch is the turn's final action after the checker passes.

## Leg 1
- 2026-12-17 — executed P1 (de-dynamize the two computed dynamic imports).
  - Red-first suite `packages/agentic-workflow/test/aot-static-imports.test.mjs` landed observed red on the computed `import(`file://${gateFile}?t=…`)` specifier, then green with the source change.
  - `staged-verification/index.mjs`: `readGateSteps` now reads the gate script's `STEPS` export from source text with a literal scan (`readDeclaredSteps`) instead of a runtime-built `import()`. Diagnosis: the old `import(`file://…?t=…`)` also hung under bun when the gate script exits at top level (the loader is torn down mid-module) — the static scan removes the boundary and the hazard.
  - `doc/embeddings.mjs`: `resolveTransport` loads the operator-named transport through `loadTransportModule(modulePath)` (`return import(modulePath)`, one bare-variable specifier); `pathToFileURL` import dropped. A bare absolute path specifier resolves in both bun and node (verified live).
  - Decision: the transport module path is genuinely runtime-named, so a literal specifier is the deterministic path; whether that satisfies the trim receipt (AC2, P7) is for the receipt run to confirm.
  - Commits: `11532d02b` (P1 source + test), `ac0549ebd` (unit doc E11 + P4).
  - Checks: `bun test packages/agentic-workflow/test/` → 3790 pass / 1 fail (pre-existing `roadmap-settle` slug drift: folder `1011-aot-runner-binary` vs roadmap row `runner-aot-binary`, reproduced with the P1 diff stashed — not this leg's); `bun scripts/red-first.mjs` exit 0 (44 pairs, 0 findings); `runner unit-doc 1011-aot-runner-binary validate` exit 0; `runner phase-lint docs/features/1011-aot-runner-binary/SPEC.md` exit 0 (PASS 8/8); `runner test-budget --base HEAD` over (230.30%: 76 added test LOC vs 33 added production LOC) — recorded as the ladder's justification ask, not a blocking gate (test-budget is not in the local gate).
  - Next: leg 2 dispatched (tier routing unchanged); P2–P8 and the close-out ladder remain open (`status.md` names the gaps).
