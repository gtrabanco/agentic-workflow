---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/agentic-workflow-schema": patch
"@gtrabanco/pi-agentic-workflow": patch
---

feat(runner): strict TypeScript conversion of the crate + tooling, and the AOT performance pass (unit 1045)

The whole first-party JavaScript frontier is now strict TypeScript: the runner crate
(`src`/`bin`/`test`), `scripts/`, `tests/`, and the four packages' test suites — zero
`.mjs`/`.js`/`.cjs` first-party files remain. The crate gains a strict TypeScript
configuration: `packages/agentic-workflow/tsconfig.json` (strict, NodeNext,
verbatimModuleSyntax, erasableSyntaxOnly — the schema package's pattern) drives the
typecheck (`bun check --incremental`, wired into the local gate's `typecheck` step), and
`bun run --cwd packages/agentic-workflow build` emits the JS and declarations to `dist/`
(the shared emit owner `scripts/package-build.ts` — fix 1042 retired the tsc-only
`tsconfig.build.json` it replaced). The 30 `.d.mts` declaration twins retire
(D4): the exports map's `types` point at the tsc-emitted `dist/**.d.ts`.

The "no build step" claim is retired in the crate's manifest description and README, in
`AGENTS.md`'s runtime-convention paragraph and verification section, and the crate's
verification now names the typecheck and build. `typescript` and `@types/node` arrive as
devDependencies only; no runtime dependency changes.

Performance (S4/S5, the #1011 `bench-aot@1` interleaved user-CPU harness, binary vs
`bun run`, ±5 % noise band): the compiled binary is now faster than `bun run` on every
measured startup row — `--help` 16.0 vs 121.0 ms (ratio 0.13) · `config list` 16.5 vs
123.0 (0.13) · `resolve-passes` 14.5 vs 121.0 (0.12) · `resources detect` 16.0 vs 125.5
(0.13) — delta −105.0 to −109.5 ms user-CPU, where the untyped baseline was
`binary-slower` (+53.5 to +67.5 ms). The benchmark doc lives at
`docs/research/2026-12-20-aot-benchmark-typescript-crate.md`.

Binary size: **91.7 MB (untyped JIT-fallback build, `--compile --trim`) → 76.2 MB (typed
AOT build, `--compile --aot --trim`) — −15.5 MB (−17 %)**. The typed AOT binary's
startup user-CPU dropped 12–15× against the untyped baseline on every measured row
(E91, before → after): `--help` 196.5 → 13.5 ms (−183.0) · `config list` 187.0 → 16.0
(−171.0) · `resolve-passes` 182.0 → 13.5 (−168.5) · `resources detect` 179.5 → 14.5
(−165.0), ratios 0.11–0.12; the intermediate readings E92 (post hot-path pass, the
binary 13.0–16.5 ms on every row) and E93 (the final run cited above) confirm the
result stable within the ±5 % noise band. Source (`bun run`) stayed within noise across
all readings. The P19 `--cpu-prof` pass itself cut the capability scan's user-CPU
2.07× (24.8–25.1 s → 11.9–12.2 s) with byte-identical analysis output.

The test-elimination audit
(AC7) routed all 479 first-party suites: 479/479 keep, 0 suites / 0 cases retirable
under typing — `docs/features/1045-typescript-crate-conversion/audit-test-elimination.md`.
