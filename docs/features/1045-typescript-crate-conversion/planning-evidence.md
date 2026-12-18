# Planning evidence — 1045-typescript-crate-conversion

| id | status | evidence | at | serves |
|---|---|---|---|---|
| PE-001 | confirmed | Node 26 runs `.ts` natively; `.mjs` importers may import `.ts`; `node --test` + `bun test` both run `.test.ts` — probes recorded in the unit log/session transcript with pinned runtime versions | read 2026-12-18, node v26.13.0 / bun 1.5.0-canary | S1, S8, AC3 |
| PE-002 | known | The binary's "no build step" contract retires where named: package.json:4 description, crate README:8, AGENTS.md runtime paragraph, PERFORMANCE.md:46, performance-patterns PATTERNS.md:99 + SKILL.md:34 | S3/D2 | S3, AC4 |
| PE-003 | known | Consumer chain must hold per phase: pi pkg TS files import crate subpath exports by exact path (`log-session-invocation.ts:36`, `extension/index.ts:24`); `actions/journal/headless.mjs` consumes the entry — the exports re-pointing lands dist-side in the same commit that moves a path | INV-010 | S8, AC8 |
| PE-004 | known | Upstream guidance reused as the AOT decision evidence: oven-sh/bun#51085#issuecomment-7828129538 — `bun build --compile --trim` is JIT; `bun compile` / `--aot` is real AOT (~3× faster start synthetic); `--bytecode` keeps JIT; the "before" numbers on this crate recorded in 1011's relay log (~+70–105 ms user-CPU) | INV-006/007 | S4, AC5, AC6 |
| PE-005 | known | The schema dist-rebuild hash-gate pattern (#1011, E14) is the reuse route where required build output appears: prepare→build→bundle steps, gitignored dist, hash marker | docs/features/1011-aot-runner-binary/SPEC.md E14 | P3/P8/P13, AC4 |
| PE-006 | known | Red-first machinery: scripts/red-first.mjs pairs by `.mjs` suffix; structural-sibling-pins pins pair existence — the grammar update (D7) rides P11 so the pair rule never breaks mid-unit | scripts/red-first.mjs header | D7, AC1 |
| PE-007 | known | The classifier route for P20 (clef-2 via models.classify, ≤4 concurrent, fail-closed keep, verdict≠reason) is owner-pinned in issue comments 7830013519/7830016482 | INV-001 | S6, S7, AC7 |
| PE-008 | known | ~35% JSDoc coverage (owner's number) means typing is mostly annotation-promotion, not discovery — phase budgets build on that | INV-015 | P4–P7 |

## Assumptions (dated, correctable)

- assumed 2026-12-18 — tsconfig flags copy the schema package's exactly (strict, NodeNext, verbatimModuleSyntax, erasableSyntaxOnly, skipLibCheck; noUnusedLocals/Parameters from pi pkg's config considered but not adopted crate-side until tsc results say otherwise).
- assumed 2026-12-18 — dist-ship keeps the vanilla tsc emitter (no bundler); bun's compile path is the only place bun-specific emission is expected (D2's "Compilado todo con Bun" reads as the binary + runtime choice, never as replacing the schema-proven tsc dist pattern for the library surface).
