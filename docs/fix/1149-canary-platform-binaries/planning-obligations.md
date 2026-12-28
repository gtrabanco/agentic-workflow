# Planning obligations — fix/1149-canary-platform-binaries

Shape owned by `skills/pre-execution-review/references/LEDGERS.md`. One row per
normative behaviour, compatibility invariant, affected use case, and required
failure state.

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| OB-1 | S2/S2a (owner messages) | platform packages keep publishing on every row — no package removal, no selector change; only the payload content is mode-decided | P3 | P3 | lane | `rg -c` sweep in the P3 evidence: PLATFORM_PACKAGES still 8 rows; every row keeps `platformPackage` | matrix unchanged in `bun scripts/release-binary.ts matrix` (8 rows, same names) | verified |
| OB-2 | S2 (owner message: "es más rápido que distribuir la build js") | mode `jit` is legal only with a recorded beats-JS receipt; default for a non-AOT row is `js`, never JIT | P2 | P2 | lane | scripts/bench-aot.test.mjs (the js arm's contract cases) | the js arm's suite red-first, then green | verified |
| OB-3 | S2 (owner message: fallback JS) | a non-AOT row's payload is the JS build; a consumer whose platform package lacks a binary still runs (launcher falls through) | P1 | P1 | lane | packages/agentic-workflow/test (launcher resolution cases) | red-first resolution-order cases, then green | verified |
| OB-4 | S1 + canary cut job | the canary single-runner `stage-all` stages per-row mode (AOT native, JS elsewhere); a row the probe says is AOT-capable cross-compiles and stages the binary | P3 | P3 | lane | scripts/release-binary.test.mjs stage-all cases | red-first stage-all mode cases, then green | verified |
| OB-5 | S2a (owner message) | the AOT-cross capability probe is measured, never assumed: probe false today (bun refuses --aot with --target), rows stay `js`; the matrix rows carry the mode so the flip is a data edit, not a logic change | P3 | P3 | lane | scripts/compile-surface sibling suite probe cases | probe cases red-first, then green | verified |
| OB-6 | unit 1011/S4 + unit 1046 | the stable per-row matrix compile keeps --aot on native rows and refuses red before publish; smoke step stays | P3 | P3 | lane | scripts/release-binary.test.mjs (compile/matrix cases) | suite stays green | verified |
| OB-7 | D12 asset contract | the GitHub Release asset + sha256 sidecar shape is unchanged for binary rows; js rows upload the JS payload asset + sidecar with the same sidecar shape | P3 | P3 | lane | scripts/release-binary.test.mjs sidecar cases | suite stays green (sidecar unchanged) | verified |
| OB-8 | release.ts full-train contract (owner decision 2026-12-02) | release.ts reads only package names/versions from PLATFORM_PACKAGES — payload mode changes nothing in plan/stage/publish of the train | P3 | P3 | lane | scripts/release.test.mjs | suite stays green | verified |
| OB-9 | publish.yml restore contract | after staging, the restore step returns the tree to HEAD — the staged payload (binaries/JS) is untracked build output, never committed | P3 | P3 | lane | the disposable-clone verification (P6) | restore receipt in the unit Log | verified |
| OB-10 | risk-tiers.md (tier: high) | the unit closes with the full review pass (review-change) and the receipt ladder before merge; diff-guard after each implement phase | close | both | lane | `runner diff-guard --base origin/main`; `runner review-receipt verify --pr <N>` | G/R lines in the unit Log | planned |
