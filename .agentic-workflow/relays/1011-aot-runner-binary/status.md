# Baton — 1011-aot-runner-binary

State: Active
Legs: 1 → 2
Phase: P1 done · P2–P8 open
Location: branch `feat/1011-aot-runner-binary` @ ac0549ebd
Progress: P1 executed and committed — the two computed dynamic imports are de-dynamized:
  - `staged-verification/index.mjs` `readGateSteps` reads the gate script's `STEPS` export from
    source text with a literal scan (no `import()` specifier; also removes a loader hang when the
    gate script exits at top level).
  - `doc/embeddings.mjs` `resolveTransport` loads the operator-named transport via
    `loadTransportModule(modulePath)` with a bare-variable specifier; `pathToFileURL` dropped.
  - New suite `packages/agentic-workflow/test/aot-static-imports.test.mjs` (B1 negative pin, B2
    static STEPS) landed red-first before the source change.
Evidence: `docs/features/1011-aot-runner-binary/SPEC.md` `## Log` E11 (validator) and P4 (commit
  11532d02b, doc commit ac0549ebd).
Checks:
  - `bun test packages/agentic-workflow/test/` → 3790 pass / 1 fail; the fail is the pre-existing
    `roadmap-settle` slug drift (folder `1011-aot-runner-binary` vs roadmap row `runner-aot-binary`,
    reproduced with the P1 diff stashed) — not caused by this leg.
  - `bun scripts/red-first.mjs` → exit 0, 44 pairs, 0 findings.
  - `runner unit-doc 1011-aot-runner-binary validate` → exit 0 (violations: []).
  - `runner phase-lint docs/features/1011-aot-runner-binary/SPEC.md` → exit 0, PASS 8/8.
  - `runner test-budget --base HEAD` → over (230.30%: 76 added test LOC vs 33 added production
    LOC) — recorded as the ladder's justification ask; the two loaders carry almost no production
    surface, so a real-behaviour suite for the negative pin exceeds the 20% ceiling. Revisit at
    review; not a blocking gate (test-budget is an on-demand service, not in the local gate).
Gaps remaining to the finish line:
  - P2 compiled-surface code (sqlite bun-only + delete `node:sqlite`/`runtimeName()`; static sha256
    for the compiled surface; embed catalog/manifest/README via import.meta.url; `import.meta.main`
    main-detection — fixes #1015's entry guard; hook-installers to `process.execPath`, D3).
  - P3 delete the node leg (gate legs, portability-subset.json, four `test:node` scripts, pi
    `runtime.ts` resolution + `runtime.test.mjs`).
  - P4 compile surface (`build:compile`, dev-install hash-marker gate, bun ≥1.5 floor refusal).
  - P5 release workflow 8-target matrix + SHA-256 sidecars.
  - P6 contract prose re-pin (AGENTS.md, SETUP.md, FEEDBACK.md, NODE_SANCTIONED_SCRIPTS, RUNNER.md).
  - P7 compiled-artifact verification (smoke, trim receipt, embedded-resource comparison, #1015
    reproducer table).
  - P8 roadmap settle after a PR exists.
  - Then the close-out ladder (evidence, coherence review, docs, release). Pre-existing roadmap
    slug drift (row 1011 `runner-aot-binary` vs folder `1011-aot-runner-binary`) makes
    `runner roadmap-settle` red on the live tree — settle it at P8.
Evidence: `docs/features/1011-aot-runner-binary/SPEC.md` · its `## Log` `E` lines ·
`planning-obligations.md` O1–O16 (none map to P1).
Review: pending (no coherence review yet)
Blockers: none

## Tier routing

- execute (P1–P8 legs): tier cheap · model `nan/deepseek-v4-flash` · thinking off · source `commands.execute-phase`
- coherence-review (final leg): tier strong · model `qdiv0/unlimited:z.ai/glm-5.3-flash` · thinking high · source `commands.review-change`
- resolved by `runner relay tiers 1011-aot-runner-binary --global ~/.pi/agent/pi-agentic-workflow.json` (verdict PASS); the conductor passes these as `model`/`thinkingLevel` on each dispatch.
