# pre-spec — fix 1149 canary platform binaries: AOT where possible, JS fallback elsewhere

```text
pre-spec@1
request | "continua, la idea es hacer cross compilation multisistema" + "Exacto en los sistemas que podamos con --aot con --aot el resto que use JIT para su sistema, pero si, y solo si, es más rápido que distribuir la build js, sino distribuimos una build js normal como fallback y eliminamos esos paquetes" + "Un cambio, no se eliminan esos parquetes, se siguen publicando pero cuando soporte Bun cross compilation dejan de usar solo JIT o build de js y pasan a usar binario con --aot"
shape | fix
elicitor | glm (z.ai — GLM 5.3 Flash)
implementer | glm (z.ai — GLM 5.3 Flash)
same-family | single-model session: this operator session runs one model family; the degradation is declared rather than hidden
questions | none — the owner's three in-session messages name the policy (AOT where possible; JIT only proven faster than JS; JS fallback otherwise; platform packages keep publishing; flip to AOT when bun gains cross-compilation), and every checklist row is answered by the messages, the tree, or the committed benchmark evidence
```

Provenance note: the forge issue #1149's title and body were excluded by the
content guard (`forge-read issue 1149` — author `cristian055`, trust NONE,
policy explicit), so the recorded request is the owner's verbatim session
messages above, not the issue text. The issue stays tracked (`## Issue`
cites `#1149`; the PR closes it) — the fix's substance is the owner's words.

## Checklist

```text
pre-spec-row@1
field | value | provenance | receipt
reproducer | the canary cut path compiles all eight targets from ONE runner: `bun scripts/release-binary.ts stage-all --outdir release-out/platforms` (publish.yml:472-477) → only `bun-linux-x64` (the host) compiles with `--aot`; the other seven rows take the JIT cross-compile (`compileArgv` pushes `--target` and drops `--aot` when target ≠ host, compile-surface.ts:97-112). The committed benchmark measured that JIT binary ~1.43–1.52× SLOWER in user-CPU than running the source (`docs/research/2026-12-20-aot-benchmark-typescript-crate.md`: ratio 1.43–1.52, binary-slower on every row at 2b5e434af) while the AOT path is ~8× faster (ratio 0.11–0.12 at c294eb772) | request + repository | `sed -n 168,178p scripts/release-binary.ts` (stage-all loop); `compileArgv` in scripts/compile-surface.ts; the benchmark's two tables
expected-behaviour | per-row binary mode in the one release matrix: `aot` on the rows that compile natively (linux glibc x64/arm64, darwin x64/arm64 — unchanged), `js` on rows that cannot (their platform package keeps publishing but carries the JS CLI build, not a JIT binary), `jit` legal only with a recorded beats-JS receipt (none exists — every recorded measurement says JIT loses). When bun supports AOT cross-compilation, the js rows flip to `aot` (capability probe, deterministic, seam-tested). Both cut paths respect the mode: the stable matrix per-row and the canary single-runner stage-all. The launcher's resolution order grows: platform binary → platform JS → own JS fallback | request + repository | owner messages 2–3 (computed platform payloads); RELEASE_MATRIX rows' `aot` + `runner` + `reason` fields (scripts/release-binary.ts:85-95); launcher fallback chain (packages/agentic-workflow/bin/launcher.ts:19-58)
blast-radius | scripts/release-binary.ts (matrix modes, stage-all, js staging, asset contract D12 amendment), scripts/compile-surface.ts (argv/AOT-cross probe), packages/agentic-workflow/bin/launcher.ts (resolution order), .github/workflows/publish.yml (canary stage-all call + stable release-binary job), eight platform package manifests (payload shape), docs (release-binary contract, README), tests beside each configured change (scripts/*.test.mjs per repo rule) | repository | rg sweep: `stage-all` consumers = publish.yml:476 only; `compileTarget` consumers = release-binary.ts compile CLI + stage-all; `resolvePlatformBinary` consumers = launcher only; PLATFORM_PACKAGES consumers = release.ts (train sort/pins) + release-binary.ts
lane-collision | checked — no open unit occupies the release/matrix scripts: docs/fix/ has no platform-binary lane open; the area's prior units (1011 AOT, 1046 native-AOT matrix, 1045 TS conversion) are closed/merged; the branch is a fresh worktree at origin/main parity | repository | `ls docs/fix/` (no release-lane folder); `git log --oneline origin/main..HEAD` (empty); ROADMAP § Fixes rows for 1011/1046 closed
reversibility | yes — reverting the unit's own diff restores today's stage-all/eight-row JIT behavior; npm publishing state is untouched by the code change (the mode only decides payload content) | assumption | assumed 2026-12-28 — no registry state migration; a cut already published under the old policy is immutable history like every published train
```
