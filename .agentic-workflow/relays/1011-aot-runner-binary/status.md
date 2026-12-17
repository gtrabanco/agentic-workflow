# Baton — 1011-aot-runner-binary

State: Active
Legs: 6 → 7
Phase: P7
Location: branch `feat/1011-aot-runner-binary` @ 2d7d2d8d0
Progress: P1–P6 executed and committed.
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
    evidence): the node runtime leg is deleted (IR6, AC4) — `scripts/local-gate.mjs` drops the
    `crate-suite-node` / `schema-node-compat` / `pi-node-compat` steps, their DEPS edges and
    targeted-selection branches; `scripts/portability-subset.json` deleted; the four package
    `test:node` scripts deleted; the pi package's bun→node spawn resolution
    (`runtimeBin`/`runtimeEnv`/`detectRuntime`) deleted (crate-spawn call sites run the fixed
    `bun` runtime; skills-root helpers survive in `src/runtime.ts`, LoopDeps `runtimeBin` field
    renamed `runnerBin`); `test/runtime.test.mjs` deleted; pinned suites rewritten to the
    surviving invariant; the changeset declares all four changed packages;
    `docs/generated/units.md` regenerated; path-protection-records justification row recorded.
  - P4 (leg 4, commits `6e8177957` red-first suite, `a92636605` script-wiring pin, `1f9bace6a`
    source, `b72a865f2` version-probe case, `638c21532` source fix, `779031ddd` unit-doc
    evidence): the compile surface ships — `scripts/compile-surface.mjs` owns the compile
    contract (bun ≥1.5.0 floor, `COMPILE_ASSETS` with `--asset` argv, no remove list per D4;
    content-hash marker keyed by target + crate version; `ensureCompileBuild` with injected
    spawn; `probeBunVersion`); `run-root-suite.mjs` consumes the dev half;
    `build:compile` → `bun scripts/build-compile.mjs`; `dist-compile/` gitignored.
  - P5 (leg 5, commits `f88aaf0b4` red-first suite + decisions row, `ed7a5fe05` module
    `scripts/release-binary.mjs`, `2240224ae` publish.yml jobs, `def67e4de` unit-doc evidence,
    `c94ff4103` projection): the release half ships — `scripts/release-binary.mjs` owns the
    eight-target matrix (`target`/`asset`/`os`/`libc` rows: six hosts plus the two linux libc
    variants, so `bun-linux-x64` and `bun-linux-x64-musl` are distinct assets), the SHA-256
    sidecar shape (`<asset>.sha256`, one `sha256sum -c`-compatible line) and the CLI
    (`matrix` | `sidecar <path>` | `compile --target <t> --outfile <path>`); `publish.yml`
    gains `release-matrix` (renders the rows from the module into the job's matrix output) and
    `release-binary` (a `strategy.matrix` over those rows: compile → sidecar → smoke → one
    `gh release upload` of the asset and its sidecar together; `contents: write`, no
    `id-token`, no `optionalDependencies` — D1); `docs/generated/code.md` regenerated (it was
    also missing P4's `compile-surface.mjs` entry).
  - P6 (leg 6, commits `a3e0c17d0` red-first suite, `2ab03ee07` docs re-pin, `c36bb3b4a`
    unit-doc evidence): the contract prose is re-pinned to the compiled binary — AGENTS.md runtime
    convention (runner scope is the AOT-compiled bun-only binary, IR6; the resolver answers the
    installed binary first then the package-installer fallback set, D2), RUNNER.md gains the
    `runner-bin@1` block + the compiled-binary section and the pi-session bun-only paragraph
    (`referenceLinesMax` 280 → 317 with the growth source recorded), SETUP.md stops teaching
    `node` as the setup-env invocation, FEEDBACK.md states the crate is bun-only, and the sweep
    fixes ORCHESTRATION.md/LANE_FLOW.md/TEST_ECONOMY.md/LEDGERS.md/pi README residue of the
    deleted runtimeBin/node-compat surface.
Evidence: `docs/features/1011-aot-runner-binary/SPEC.md` `## Log` E11 / P4 (P1), E12 / P5 (P2),
E13 / P6 (P3), E14 / P7 (P4), E15 / P8 (P5), E16 / P9 (P6).
Checks:
  - `bun test tests/release-binary.test.mjs` → 13 pass / 0 fail (observed red first on the
    missing module and the absent `release-binary` job).
  - `bun test tests/release-binary.test.mjs tests/release-workflows.test.mjs
    tests/compile-surface.test.mjs tests/structural-sibling-pins.test.mjs` → 71 pass / 0 fail.
  - P6: `bun test tests/aot-contract-prose.test.mjs` → 6 pass / 0 fail (observed red 4/2 first);
    `runner guide-bytes` ok (32726/32768); `runner skill-context` PASS (39 skills);
    `skill-lint` PASS; `invocation-drift` / `runner-launcher-drift` PASS; `docs-generate
    --check` PASS; `version-parity-gate --content` PASS; `bun scripts/red-first.mjs` 46 pairs
    0 findings; `unit-doc validate` ok; `phase-lint` PASS 8/8.
  - `bun scripts/red-first.mjs` → exit 0, 46 pairs, 0 findings; `runner unit-doc 1011
    validate` ok `violations: []`; `runner phase-lint` PASS 8/8; `version-parity-gate
    --content` PASS; `runner guide-bytes` ok; `docs-generate --check` PASS after the
    regeneration.
  - `bun scripts/release-binary.mjs matrix` exit 0 (8 rows); `compile --target bun-linux-x64`
    exit 1 with the below-floor refusal on this box's bun 1.4.5 (the contract, D5).
  - `actionlint` is NOT installed on this box: the P5 validator's lint exit is deferred to the
    review leg (recorded, not claimed).
  - Full `bun scripts/local-gate.mjs` blocked only by two pre-existing base-commit reds outside
    this unit's diff: `tests/reading-coverage.test.mjs` (the 1011 pre-spec file) and
    `unit-lineage` (the plan-stage `## Triaged steps` block) — both reproduced with the P5
    diff stashed.
Toolchain note (read before P7): this box's bun is 1.4.5, and bun **1.5.0 does not exist
upstream** — the latest GitHub release is `bun-v1.4.5` (no 1.5.x tags). 1.4.5 has neither
`--aot`/`--trim` on `bun build` nor `bun check --aot`/`--explain=trim`, so AC2/O2/O3's
trim-receipt command cannot run on any available toolchain (a human-dependent environment
gap). What IS achievable on 1.4.5, demonstrated by leg 6: `bun build --compile` (no --trim)
with the 4 `--asset` files compiles the host binary and it answers `--help`/`config list`/
`setup-env --check`/`doctor --json` identically to source, and the #1015 symlink reproducer
passes (`--help` prints stdout exit 0; unknown subcommand exits 2 with stderr refusal).
Gaps remaining to the finish line:
  - P7 compiled-artifact verification (smoke, trim receipt, embedded-resource comparison, #1015
    reproducer table). Trim receipt is blocked on a bun ≥1.5 toolchain that does not exist
    upstream (see toolchain note); the other rows are achievable on 1.4.5.
  - P8 roadmap settle after a PR exists (the pre-existing roadmap slug drift makes
    `runner roadmap-settle` red on the live tree — settle it at P8).
  - Then the close-out ladder (evidence, coherence review, docs, release).
Evidence: `docs/features/1011-aot-runner-binary/SPEC.md` · its `## Log` `E` lines ·
`planning-obligations.md` (O5/O6/O12 verified; O1 `in-progress` — gate exit blocked by the two
base reds; O8/O10/O13/O14/O15/O16 satisfied; O2/O3/O9/O11 open for P7; O4/O7 verified).
Review: pending (no coherence review yet)
Blockers: none

## Tier routing

- execute (P1–P8 legs): tier cheap · model `nan/deepseek-v4-flash` · thinking off · source `commands.execute-phase`
- coherence-review (final leg): tier strong · model `qdiv0/unlimited:z.ai/glm-5.3-flash` · thinking high · source `commands.review-change`
- resolved by `runner relay tiers 1011-aot-runner-binary --global ~/.pi/agent/pi-agentic-workflow.json` (verdict PASS); the conductor passes these as `model`/`thinkingLevel` on each dispatch.
