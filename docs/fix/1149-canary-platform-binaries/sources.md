# sources — fix/1149-canary-platform-binaries

Design + plan claims (INV-* settled at design; CLAIM-* are the plan's delta rows).
Provenance kinds/certainty ceiling: `skills/unit-lane/references/DESIGN.md` § Provenance —
model memory is never tier-0 and never `confirmed`.

## Design claims (INV)

| id | claim | source | provenance | certainty |
|---|---|---|---|---|
| INV-001 | bun refuses `--aot` together with `--target`: AOT cannot cross-compile today; a cross-compile stays on the JIT bundle | scripts/compile-surface.ts `compileArgv` comment (argv pushes `--target` and drops `--aot` when target ≠ host, citing #1046/oven-sh/bun#51085); RELEASE_MATRIX `aot:false` reasons | repository | confirmed |
| INV-002 | the JIT-compiled binary measured 1.43–1.52× SLOWER (user-CPU) than `bun run` of the source on every startup row; the AOT path measured 0.11–0.12 (≈8× faster) | docs/research/2026-12-20-aot-benchmark-typescript-crate.md (both tables, commits 2b5e434af / c294eb772, harness `scripts/bench-aot.ts`) | repository | confirmed |
| INV-003 | the stable release matrix compiles 4 rows natively with --aot (linux glibc x64/arm64 on ubuntu(-arm), darwin x64/arm64 on macos runners) and 4 rows as JIT cross-compiles (2 musl — no native musl runner; 2 windows — AOT toolchain unverified in CI) | scripts/release-binary.ts RELEASE_MATRIX (`aot`, `runner`, `reason` per row) | repository | confirmed |
| INV-004 | the published launcher resolves the host platform package's compiled binary and otherwise falls back to the crate's own JS CLI; there is no platform-JS resolution step | packages/agentic-workflow/bin/launcher.ts:20-64 (`resolvePlatformBinary`, `FALLBACK_CLI`, final `if (binary !== null) run(binary…)`/else `run(process.execPath, [FALLBACK_CLI…])`) | repository | confirmed |
| INV-005 | the crate ships `dist/bin/agentic-workflow-cli.js` (the full CLI transpiled from `bin/agentic-workflow.ts`) beside the launcher `dist/bin/agentic-workflow.js`; the emit fails closed on leftover `.ts` imports | scripts/package-build.ts:27-31, 409-412, leftover check | repository | confirmed |
| INV-006 | a JIT binary vs node-run JS CLI comparison has never been measured (the committed benchmark measured vs `bun run` of the TS source, which is bun-startup, not the node+bundled-dist-CLI route a js payload serves) | absence over the derivation of INV-002's numbers (its "source" column is `bun <entry>`); `rg -n "node" docs/research/2026-12-20-aot-benchmark-typescript-crate.md` → instrument rows only | repository | confirmed (the absence is demonstrated: the harness's own modes are `binary` and `bun run` only — scripts/bench-aot.ts) |
| INV-007 | the canary cut stages platform binaries from ONE runner via `release-binary.ts stage-all --outdir release-out/platforms`, before the workspace publish loop; an empty plan stages nothing | .github/workflows/publish.yml canary `cut-prerelease` job ("Stage the platform binaries" step + `if [ -s publish-plan.tsv ]`); scripts/release-binary.ts:154-178 | repository | confirmed |
| INV-008 | the canary publish loop publishes EVERY row of publish-plan.tsv (the full train, platform packages included) under the canary dist-tag, each through the exact-version gate (`npm-version-gate.ts`) | publish.yml "Publish the channel" step; release.ts `listed = hasIntent ? packages : []` | repository | confirmed |
| INV-009 | the sidecar contract is one `sha256sum -c`-compatible line (digest + two spaces + asset basename) beside the asset | scripts/release-binary.ts `sidecarName`/`sidecarLine`/`writeSidecar`; tests/release-binary.test.ts sidecar cases | repository | confirmed |
| INV-010 | npm/bun install only the host-matching optional platform package (`os`/`cpu`/`libc` selectors), the esbuild/swc/bun pattern; the crate pins all eight in `optionalDependencies` and the train rewrites those pins at every cut | PLATFORM_PACKAGES selectors; packages/agentic-workflow/package.json optionalDependencies; release.ts `stageChannelVersions`/`rewriteLocalPins` | repository | confirmed |
| INV-011 (precondition) | the eight platform packages exist on npm with Trusted Publishing validated (run 51240779938 validated all 8 records; canary 5.1.0-canary.20261224.1 published green) | memory `npm-publish-owner-bootstrap-platform-packages` (id 3280, corroboration in publish.yml header note) | owner answer (prior owner bootstrap, recorded) | confirmed |
| INV-012 (precondition) | GitHub provides a native runner for each AOT row the matrix names (ubuntu-latest, ubuntu-24.04-arm, macos-15-intel, macos-latest) — the per-row native compiles are executable as declared | RELEASE_MATRIX `runner` labels (#1046 chose them for exactly this) | repository | confirmed |
| INV-013 | `process.execPath` + `spawnSync` is the launcher's own mechanics for running a JS entry (the fallback route runs node on `agentic-workflow-cli.js`); a platform-JS step reuses the same mechanics and stays win32-safe | launcher.ts final line `run(process.execPath, [FALLBACK_CLI, ...args])` | repository | confirmed |

## Plan claims (CLAIM — delta the design pass did not journal)

| id | claim | source | provenance | certainty |
|---|---|---|---|---|
| CLAIM-001 | the payload vocabulary closes as `aot \| jit \| js` carried on the matrix rows; `jit` is legal only when a recorded beats-JS receipt exists for that platform; with no receipt the row stages `js` | owner messages (S2/S2a) + decision row D2 (unit-only scope) | owner answer + decision | confirmed |
| CLAIM-002 | the AOT-cross flip mechanism is a measured probe (`bun build --compile --aot --target <foreign>` on a tiny entry) run at staging time, not a flag-help read: a passing probe compiles the row AOT, a failing one stages `js`. When bun ships AOT cross-compilation the rows flip with no data edit | owner message S2a ("cuando soporte Bun cross compilation … pasan a usar binario con --aot") + DEMANDS-RECEIPT rule (compile-surface.ts `supportsAot` reads flag help, which cannot prove the flag PAIR works) | decision + inferred (mechanism is this unit's; the flip intent is the owner's) | inferred (verified by the probe suite at P1) |
| CLAIM-003 | a js row's platform package payload is the emitted JS CLI staged at `bin/cli.mjs`; the launcher grows one resolution step: platform binary → platform `bin/cli.mjs` (run via `process.execPath`, win32-safe) → crate JS fallback | decision D3 (unit-only scope; reuses INV-005's emitted CLI as the staged payload — no second build, no re-implementation) | decision | confirmed (staging机械 verified by suites at P3/P4) |
| CLAIM-004 | stable-matrix js rows skip the compile step and upload their `.mjs` payload + `.sha256` sidecar as the release asset (D12's "both asset and npm package" holds per row); the canary `stage-all` call site is unchanged (it becomes payload-aware behind its CLI) | D12 asset contract (docs/fix/1042-bun-150-migration-d9/SPEC.md D12) + tests/release-workflows.test.ts row-shape suites | repository + decision | inferred (verified by the workflow suite at P5) |

## Reuse audit (plan checklist)

- P1 reuses `supportsAot`'s spawn-seam pattern (compile-surface.ts) for the new probe — same seam, suite-tested the same way.
- P2 reuses `bench-aot.ts`'s harness modes verbatim (a third `--entry-js` mode + a `node` runner column), not a new harness.
- P3 reuses `stagePlatformBinary` (binary rows unchanged) and stages the already-emitted `dist/bin/agentic-workflow-cli.js` for js rows (INV-005) — no second build.
- P4 reuses the launcher's own `run(process.execPath, …)` mechanics (INV-013).
- P5 reuses the per-row matrix job shape; js rows branch inside the existing steps.

No task re-implements an existing part without a recorded why; every adding task names its reuse above.
