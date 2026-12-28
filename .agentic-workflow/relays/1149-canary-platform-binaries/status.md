# Baton — 1149-canary-platform-binaries

State: Active
Legs: 1 → 2
Phase: P2
Location: branch `fix/1149-canary-platform-binaries` @ c58fc075e
Progress:
- P1 done — `supportsAotCrossCompile` (compile-surface.ts) measures `bun build --compile
  --aot --target <foreign>` on a scratch entry through the spawn seam. Real bun 1.5.0
  answers false on the foreign targets (as D2 expects); the native host probe answers via
  `supportsAot`. Red `ca58444a4` → green `c4efc9c56`.
- P3 done — `RELEASE_MATRIX` rows carry `mode: aot|jit|js` (aot on the 4 native rows, js on
  the 4 non-native), `payloadModeOf` (jit only with a `beatsJs` receipt), `stagePlatformJs`
  (stages the emitted `dist/bin/agentic-workflow-cli.js` as `bin/cli.mjs`), `stage-all`
  respects the mode, `resolveRowMode` consults the probe. Red `4f981e087` → green `29e546237`,
  `97393ed81`.
- P4 done — launcher resolves platform binary → platform `bin/cli.mjs` (via
  `process.execPath`) → crate JS fallback. Red `057d30c3b` → green `b03e6b719`.
- AC4 flip wired — `compileArgv`/`ensureCompileBuild` carry the measured `aotCross`
  (`--aot --target` only when the probe passes). Red `0a93d3a50`/`6fcc15521`/`79f1b740f` →
  green `3950ba712`/`97393ed81`.
Evidence: docs/fix/1149-canary-platform-binaries/SPEC.md `## Log` E3–E6 · ledger OB-1/3/4/5
verified.
Gaps:
- P2 — bench-aot JS arm (`node` mode running the emitted dist CLI beside binary/`bun run`) so
  a beats-JS receipt is measurable. `tests/bench-aot.test.ts` has a pre-existing `--smoke`
  failure: the compiled binary at `packages/agentic-workflow/dist-compile/agentic-workflow`
  is absent (dev compile hook not run) — not caused by this leg.
- P5 — publish.yml: stable matrix branches per mode (js rows skip the compile, upload the JS
  payload asset + sidecar), canary `stage-all` call stays one line; extend
  `tests/release-workflows.test.ts` (red-first).
- P6 — docs + disposable-clone e2e (publish-plan/publish-stage/restore receipt).
- P7 — `bun scripts/local-gate.ts` green at head.
- Then the fresh-context coherence review leg and the delivery ladder (push, PR with
  `Closes #1149`, receipt, `runner relay check` PASS).
Checks (leg 1): `bun test tests/compile-surface.test.ts` 29/29 · `tests/release-binary.test.ts`
24/24 · `tests/compile-surface.test.ts tests/release-binary.test.ts
tests/aot-artifact-verification.test.ts` 61/61 · `tests/pack-bin.test.ts` 2/2 ·
`packages/agentic-workflow/test/runner.distribution.test.ts` 4/4 · `tests/release-workflows.test.ts`
all green · `bun scripts/red-first.ts` PASS · crate typecheck clean (452 files) ·
`runner test-obligation-tags` PASS · `runner phase-lint` PASS 7/7 · `runner unit-doc validate`
ok. Note: `tests/release.test.ts` "a non-exact spec on a workspace package fails the cut"
times out at the 5s per-test budget under concurrent load (passes at ~4.7s alone; untouched by
this leg — `git diff 42e86e9b7..HEAD` excludes release.test.ts).
Review: pending (final review still owed; implementation not complete — P2/P5/P6/P7 open)
Blockers: none
