# Baton — 1011-aot-runner-binary

State: Active
Legs: 2 → 3
Phase: P3
Location: branch `feat/1011-aot-runner-binary` @ 16235201c
Progress: P1 and P2 executed and committed.
  - P1 (leg 1): the two computed dynamic imports are de-dynamized —
    `staged-verification/index.mjs` `readGateSteps` reads the gate script's `STEPS` export from
    source text with a literal scan; `doc/embeddings.mjs` `resolveTransport` loads the
    operator-named transport through `loadTransportModule(modulePath)` (bare-variable specifier).
  - P2 (leg 2, commits `63f59aa32` red-first test, `dc1add13e` source, `16235201c` unit-doc
    evidence): the compiled surface is bun-only —
    `src/doc/sqlite.mjs` drops the `node:sqlite` branch and `runtimeName()` (static `bun:sqlite`
    import); `src/digest.mjs` is the crate's static `node:crypto` digest adapter (three crate
    sites routed: `scope-manifest`, `repair-receipt`, `workflow-status`; the published schema
    package keeps its duck-typed lookup for consumers, AC21);
    `src/shipped-resource.mjs` reads catalog / package manifest / README by the source-relative
    path and falls back to the bundle-root name (`--asset`), routed through the crate's readers
    (`doctor/doctor.mjs`, `doctor/checks.mjs`, `runner/resolve.mjs`, `runner/unit-route.mjs`,
    `workflow-doctor/battery.mjs`, `edit/Provenance.mjs`, the bin's crate version, relay catalog
    and audit-pr-gate source scan); `import.meta.main` replaces `resolve(argv[1])` in
    `bin/agentic-workflow.mjs`, `bin/shared-merge.mjs`, `bin/docs-generated-merge.mjs` (fixes
    #1015's symlinked-install silent exit 0) and in `src/machine-region-retirement/index.mjs` /
    `src/retention-debt/index.mjs`; the merge-driver hook lines name `process.execPath` plus the
    entry when the executable is a runtime (D3); `.changeset/1011-aot-compiled-surface.md`
    declares the patch for the version-parity gate.
  - New suites: `packages/agentic-workflow/test/aot-static-imports.test.mjs` (P1) and
    `packages/agentic-workflow/test/aot-compiled-surface.test.mjs` (P2, C1–C5).
Evidence: `docs/features/1011-aot-runner-binary/SPEC.md` `## Log` E11 / P4 (P1) and E12 / P5 (P2).
Checks:
  - `bun test packages/agentic-workflow/test/` (per file, the repo gate's invocation) → 3798 pass /
    2 fail: one is the pre-existing `roadmap-settle` slug drift (folder `1011-aot-runner-binary` vs
    roadmap row `runner-aot-binary`, reproduced with the P2 diff stashed); `runner.extensions`
    passes per file and fails only in a single-process `bun test packages/.../test/` run because
    another suite registers into the shared registry module.
  - `bun scripts/red-first.mjs` → exit 0, 44 pairs, 0 findings.
  - `rg -c "node:sqlite|runtimeName" packages/agentic-workflow/src` → exit 1 (no match — the
    negative-capability pin, O13).
  - `rg -c "resolve(process.argv[1])" packages/agentic-workflow/bin` → exit 1 (no match — the
    negative-capability pin, O14).
  - `bun run --cwd packages/agentic-workflow-schema build` + `bun run test` → 1235 pass / 0 fail.
  - `bun scripts/version-parity-gate.mjs --content` → PASS (the new changeset declares the crate).
  - `runner unit-doc 1011-aot-runner-binary validate` → exit 0 (violations: []).
  - `runner phase-lint docs/features/1011-aot-runner-binary/SPEC.md` → exit 0, PASS 8/8.
  - `runner test-budget --base HEAD~1` → silent (no added production LOC measured in that range —
    the real ladder reading for the leg's change is at review).
Gaps remaining to the finish line:
  - P3 delete the node leg (gate legs `crate-suite-node` / `schema-node-compat` / `pi-node-compat`
    in local-gate + `.github/workflows/root-suite.yml`; `scripts/portability-subset.json`; the four
    `test:node` scripts incl. pi-nan; the pi `src/runtime.ts` bun→node resolution consumed only for
    spawning the runner + `runtime.test.mjs`).
  - P4 compile surface: `build:compile` (`bun compile --trim`, host target, no explicit remove
    list — D4); the hash-marker dev recompile under `AGENTIC_WORKFLOW_DEV_INSTALL=local` with the
    bun ≥1.5 floor refusal (D5). `--asset` names the embedded resources: `package.json`,
    `README.md`, `src/runner/catalog.json`, `src/audit-pr-gate/index.mjs` (the shipped-resource
    helper's bundle-root fallback depends on them).
  - P5 release workflow 8-target matrix + SHA-256 sidecars (D1, D5).
  - P6 contract prose re-pin (AGENTS.md, SETUP.md, FEEDBACK.md, `NODE_SANCTIONED_SCRIPTS`,
    RUNNER.md `runner-set@1`/`runner-bin`).
  - P7 compiled-artifact verification (smoke, trim receipt, embedded-resource comparison, #1015
    reproducer table).
  - P8 roadmap settle after a PR exists (the pre-existing roadmap slug drift makes
    `runner roadmap-settle` red on the live tree — settle it at P8).
  - Then the close-out ladder (evidence, coherence review, docs, release).
Evidence: `docs/features/1011-aot-runner-binary/SPEC.md` · its `## Log` `E` lines ·
`planning-obligations.md` (O13, O14 now satisfied; O10 hook-install suites green).
Review: pending (no coherence review yet)
Blockers: none

## Tier routing

- execute (P1–P8 legs): tier cheap · model `nan/deepseek-v4-flash` · thinking off · source `commands.execute-phase`
- coherence-review (final leg): tier strong · model `qdiv0/unlimited:z.ai/glm-5.3-flash` · thinking high · source `commands.review-change`
- resolved by `runner relay tiers 1011-aot-runner-binary --global ~/.pi/agent/pi-agentic-workflow.json` (verdict PASS); the conductor passes these as `model`/`thinkingLevel` on each dispatch.
