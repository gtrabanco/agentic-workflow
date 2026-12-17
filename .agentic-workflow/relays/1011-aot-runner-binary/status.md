# Baton — 1011-aot-runner-binary

State: Active
Legs: 4 → 5
Phase: P5
Location: branch `feat/1011-aot-runner-binary` @ 7ad92d942
Progress: P1–P4 executed and committed.
  - P1 (leg 1): the two computed dynamic imports are de-dynamized —
    `staged-verification/index.mjs` `readGateSteps` reads the gate script's `STEPS` export from
    source text with a literal scan; `doc/embeddings.mjs` `resolveTransport` loads the
    operator-named transport through `loadTransportModule(modulePath)` (bare-variable specifier).
  - P2 (leg 2, commits `63f59aa32` red-first test, `dc1add13e` source, `16235201c` unit-doc
    evidence): the compiled surface is bun-only — `src/doc/sqlite.mjs` drops the `node:sqlite`
    branch and `runtimeName()`; `src/digest.mjs` is the crate's static `node:crypto` digest
    adapter; `src/shipped-resource.mjs` reads catalog/manifest/README by the source-relative path
    and falls back to the bundle-root name (`--asset`); `import.meta.main` replaces
    `resolve(argv[1])` (fixes #1015's symlinked-install silent exit 0); the merge-driver hook
    lines name `process.execPath` plus the entry when the executable is a runtime (D3).
  - P3 (leg 3, commits `9a77c5c34` red-first suite, `cdde67f39` source, `2e43372b8` unit-doc
    evidence): the node runtime leg is deleted (IR6, AC4) —
    `scripts/local-gate.mjs` drops the `crate-suite-node` / `schema-node-compat` /
    `pi-node-compat` steps, their DEPS edges and targeted-selection branches;
    `scripts/portability-subset.json` deleted; the four package `test:node` scripts deleted; the
    pi package's bun→node spawn resolution (`runtimeBin`/`runtimeEnv`/`detectRuntime`) deleted
    (crate-spawn call sites run the fixed `bun` runtime; skills-root helpers survive in
    `src/runtime.ts`, LoopDeps `runtimeBin` field renamed `runnerBin`); `test/runtime.test.mjs`
    deleted; pinned suites rewritten to the surviving invariant; the changeset declares all four
    changed packages; `docs/generated/units.md` regenerated; path-protection-records
    justification row recorded in `decisions.md`.
  - New suites: `packages/agentic-workflow/test/aot-static-imports.test.mjs` (P1) and
    `packages/agentic-workflow/test/aot-compiled-surface.test.mjs` (P2, C1–C5).
  - P4 (leg 4, commits `6e8177957` red-first suite, `a92636605` script-wiring pin,
    `1f9bace6a` source, `b72a865f2` version-probe case, `638c21532` source fix, `779031ddd`
    unit-doc evidence): the compile surface ships — `scripts/compile-surface.mjs` owns the
    compile contract (bun ≥1.5.0 floor, `COMPILE_ASSETS` with `--asset` argv, no remove
    list per D4; content-hash marker keyed by target + crate version; `ensureCompileBuild`
    with injected spawn; `probeBunVersion`); `run-root-suite.mjs` consumes the dev half
    (`AGENTIC_WORKFLOW_DEV_INSTALL=local`, silent when fresh, never blocks the gate);
    `build:compile` → `bun scripts/build-compile.mjs`; `dist-compile/` gitignored. Live
    checks: 216 pass / 0 fail across the five touched suites; `red-first` 45 pairs / 0
    findings; the below-floor refusal is the contract on this box (bun 1.4.5), the same
    `ensureCompileBuild` with bunVersion 1.5.0 compiles the host target (~724 ms) and the
    binary answers `--help` / `config list` exit 0 (O4). NOTE: `--aot`/`--trim` flags
    absent from bun 1.4.5 here — the suite exercises the contract without them; P7 needs
    a bun ≥1.5 toolchain for the real AC2 trim receipt.
Evidence: `docs/features/1011-aot-runner-binary/SPEC.md` `## Log` E11 / P4 (P1), E12 / P5 (P2),
E13 / P6 (P3).
Checks:
  - `bun test tests/local-gate.test.mjs tests/release-workflows.test.mjs` → 121 pass / 0 fail.
  - `bun run --cwd packages/pi-agentic-workflow test` → 1370 pass / 0 fail; pi-nan 138 pass / 0
    fail; crate suite exit 1 with only the pre-existing `roadmap-settle` slug drift (folder
    `1011-aot-runner-binary` vs roadmap row `runner-aot-binary`, reproduced at base); root suite
    exit 1 with only the pre-existing `reading-coverage` (the 1011 pre-spec file accounted-for).
  - 4 negative-capability pins `rg -c` exit 1: `crate-suite-node|schema-node-compat|pi-node-compat`
    (scripts .github), `portability-subset` (scripts packages .github), `test:node` (packages),
    `runtimeBin|detectRuntime` (packages/pi-agentic-workflow/src) — O1, O8, O15, O16.
  - `bun scripts/local-gate.mjs --skip-network --jobs 1 --only typecheck` → exit 0.
  - `bun scripts/red-first.mjs` → exit 0, 44 pairs, 0 findings; `runner unit-doc
    1011-aot-runner-binary validate` ok; `runner phase-lint` PASS 8/8; `version-parity-gate
    --content` PASS; `docs-generate` PASS.
  - Full `bun scripts/local-gate.mjs` blocked only by two pre-existing base-commit reds outside
    this unit's diff: `tests/reading-coverage.test.mjs` and `unit-lineage` (the plan-stage
    `## Triaged steps` block) — both reproduced with the P3 diff stashed.
Toolchain note (read this before P4/P7): this box's bun is 1.4.5. `bun build --compile --aot
--trim <bin>` **compiles and runs** here (binary answers `--help` / `config list` exit 0), so the
SPEC's R4 note is stale — but `bun check --aot --explain=trim` (the AC2 trim receipt command) does
not exist in 1.4.5 (`error: Unknown flag "--aot"`); a bun ≥1.5 toolchain is needed for the receipt
or a verified alternative.
Gaps remaining to the finish line:
  - P5 release workflow 8-target matrix + SHA-256 sidecars (D1, D5).
  - P6 contract prose re-pin (AGENTS.md, SETUP.md, FEEDBACK.md, `NODE_SANCTIONED_SCRIPTS`,
    RUNNER.md `runner-set@1`/`runner-bin`).
  - P7 compiled-artifact verification (smoke, trim receipt, embedded-resource comparison, #1015
    reproducer table).
  - P8 roadmap settle after a PR exists (the pre-existing roadmap slug drift makes
    `runner roadmap-settle` red on the live tree — settle it at P8).
  - Then the close-out ladder (evidence, coherence review, docs, release).
Evidence: `docs/features/1011-aot-runner-binary/SPEC.md` · its `## Log` `E` lines ·
`planning-obligations.md` (O1 `in-progress` — gate exit blocked by the two base reds; O8/O10/O13/
O14/O15/O16 satisfied).
Review: pending (no coherence review yet)
Blockers: none

## Tier routing

- execute (P1–P8 legs): tier cheap · model `nan/deepseek-v4-flash` · thinking off · source `commands.execute-phase`
- coherence-review (final leg): tier strong · model `qdiv0/unlimited:z.ai/glm-5.3-flash` · thinking high · source `commands.review-change`
- resolved by `runner relay tiers 1011-aot-runner-binary --global ~/.pi/agent/pi-agentic-workflow.json` (verdict PASS); the conductor passes these as `model`/`thinkingLevel` on each dispatch.
