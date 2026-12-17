# Baton — 1011-aot-runner-binary

State: Active
Legs: 8 → 9
Phase: P8 done — final coherence review due
Location: branch `feat/1011-aot-runner-binary` @ 008cd0991
Progress: P1–P8 executed and committed.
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
  - P7 (leg 7, commits `0c859fb8e` red-first suite, `72f573986` verifier source + suite fix +
    justification row, `854405d69` unit-doc E17 + O2/O9/O11 verified): the compiled artifact is
    verified — `scripts/compile-surface.mjs` gains `TRIM_DECLARED_EXCEPTIONS` (the one declared
    exception, `src/runner/extensions.mjs`), `judgeTrimReceipt` (declared vs blocked),
    `probeTrimReceipt` (`bun check --aot --explain=trim` through the spawn seam; degrades
    visibly to `unavailable`, never a silent pass), `ARTIFACT_SMOKE_ROWS` and
    `verifyCompiledArtifact` (smoke rows through the compiled binary compared with the source
    entry; absent binary → `unavailable`). The host binary was compiled on 1.4.5 without
    `--trim` (`bun build --compile --asset` ×4): `verifyCompiledArtifact` → `ok` (4 rows
    identical to source); #1015 reproducer through a symlinked install path: `--help` exit 0
    stdout 10757 B, unknown subcommand exit 2 stderr 350 B, unknown flag exit 2 stderr 348 B,
    `telemetry reconstruct stats` exit 2 stderr 54 B, `config list` exit 0 stdout 5949 B,
    `journal aggregate --check` exit 0 stdout 79 B — no silent exit 0 anywhere (AC8/O9);
    `journal headless --json` exit 0 wrote a real fragment (AC1/O4); compiled-vs-source
    `help --json` and `help runner` byte-identical from the same project root (O11).
Evidence: `docs/features/1011-aot-runner-binary/SPEC.md` `## Log` E11 / P4 (P1), E12 / P5 (P2),
E13 / P6 (P3), E14 / P7 (P4), E15 / P8 (P5), E16 / P9 (P6), E17 (P7), E18 (P8).
Checks:
  - P7: `bun test tests/aot-artifact-verification.test.mjs` → 6 pass / 0 fail (observed red
    first on the missing exports); `bun test tests/compile-surface.test.mjs
    tests/aot-artifact-verification.test.mjs tests/run-root-suite.test.mjs
    tests/structural-sibling-pins.test.mjs tests/release-binary.test.mjs
    tests/release-workflows.test.mjs tests/aot-contract-prose.test.mjs` → 154 pass / 0 fail;
    `bun test tests/npm-version-gate.test.mjs tests/pin-watch.test.mjs` → 83 pass / 0 fail;
    `bun scripts/red-first.mjs` → exit 0, 46 pairs, 0 findings; `runner unit-doc 1011
    validate` ok `violations: []`; `runner phase-lint` PASS 8/8; `docs-generate --check` PASS;
    `version-parity-gate --content` PASS; `runner guide-bytes` ok; `runner skill-context`
    PASS (39 skills). `verifyCompiledArtifact` on the host binary → `ok`; `probeTrimReceipt`
    on this box → `unavailable` (bun 1.4.5 has no `bun check --aot`).
  - Earlier legs: `bun test tests/release-binary.test.mjs` 13 pass / 0 fail (P5); `bun test
    tests/aot-contract-prose.test.mjs` 6 pass / 0 fail (P6); `bun test tests/compile-surface.test.mjs`
    16 pass / 0 fail (P4); full `bun scripts/local-gate.mjs` blocked only by two pre-existing
    base-commit reds outside this unit's diff (`tests/reading-coverage.test.mjs`,
    `unit-lineage`) — both reproduced with the diff stashed. `actionlint` is not installed on
    this box (P5's lint exit deferred to the review leg, recorded not claimed).
Toolchain note: this box's bun is 1.4.5, and bun **1.5.0 does not exist upstream** — the
latest GitHub release is `bun-v1.4.5` (no 1.5.x tags). 1.4.5 has neither `--aot`/`--trim` on
`bun build` nor `bun check --aot`/`--explain=trim`, so AC2/O2/O3's trim-receipt command cannot
run on any available toolchain (a human-dependent environment gap). What IS achievable on
1.4.5, demonstrated: `bun build --compile` (no `--trim`) with the 4 `--asset` files compiles
the host binary and it answers identically to source; the #1015 reproducer passes through a
symlink; the trim-receipt probe degrades visibly (`unavailable`).
  - P8 (leg 8, commits `3e65d789d`, `552e54fd9`, `008cd0991`; plus the gate-repair commits
    `dabbafac4`, `cb3091d69`): the roadmap row's slug settled to the doc folder's slug through
    the crate's own writer (`roadmap rowUpsert`, expected revision `e9f4c377` → `c02114fc`),
    `runner roadmap-settle` PASS 0 violations (the pre-existing slug drift is gone); the
    unit doc gains the pasted `## Triaged steps` block (the plan's paste verbatim against
    `unit-route --triage`); `planning-obligations.md` status cells normalized to the closed
    tokens with evidence moved into the evidence cell (O1 → verified; O10/O13/O14 verified on
    E18; O3 → `n/a: the trim-receipt command needs bun ≥1.5, which does not exist upstream`);
    the RUNNER.md projection digest rebound after the P6 prose re-pin (`reboundContentHashes`,
    bundle-skills now passes); the `SKILL_CONTEXT_BUDGETS.json` 1011 narration re-stated so
    `promise-coherence` derives its line ceiling; `tests/release-binary.test.mjs` obligation
    tag word fixed to the published `distribution-contract`; the reading-coverage ledger
    row for the 1011 pre-spec added. Full `bun scripts/local-gate.mjs --jobs 4` → PASS
    (20 steps, 335 s, root-suite 81 suites + crate-suite-bun 197 suites exit 0).
Gaps remaining to the finish line:
  - The final coherence review (the `coherence-review` leg the packet's tier routing names:
    strong tier, `commands.review-change`). P1–P8 are recorded; `unit-route 1011-aot-runner-binary`
    refuses because the roadmap row is still `idea` (not `done`) — the `done · [#N](<pr-url>)`
    status write is the PR-open step and no PR exists yet.
  - The close-out ladder: docs, release; the PR itself does not exist yet (gh pr list → empty).
  - O3 / AC2's trim receipt awaits a bun ≥1.5 toolchain that does not exist upstream (recorded
    n/a with its reason; never claimed).
Evidence: `docs/features/1011-aot-runner-binary/SPEC.md` · its `## Log` `E` lines (E1–E18) ·
`planning-obligations.md` (15 verified incl. O1/O10/O13/O14 on E18; O3 `n/a: <reason>` inline).
Review: pending — final coherence review due (attempt 0 of the 3-attempt budget)
Blockers: none

## Tier routing

- execute (P1–P8 legs): tier cheap · model `nan/deepseek-v4-flash` · thinking off · source `commands.execute-phase`
- coherence-review (final leg): tier strong · model `qdiv0/unlimited:z.ai/glm-5.3-flash` · thinking high · source `commands.review-change`
- resolved by `runner relay tiers 1011-aot-runner-binary --global ~/.pi/agent/pi-agentic-workflow.json` (verdict PASS); the conductor passes these as `model`/`thinkingLevel` on each dispatch.
