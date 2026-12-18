---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/agentic-workflow-schema": patch
"@gtrabanco/pi-agentic-workflow": patch
---

feat(runner): strict TypeScript substrate for the crate (unit 1045 P3)

The crate gains a strict TypeScript configuration: `packages/agentic-workflow/tsconfig.json`
(strict, NodeNext, verbatimModuleSyntax, erasableSyntaxOnly — the schema package's
pattern) drives the typecheck (`bun check --incremental`, wired into the local gate's
`typecheck` step), and `packages/agentic-workflow/tsconfig.build.json` emits the JS and
declarations to `dist/` (`bun run --cwd packages/agentic-workflow build`).

The "no build step" claim is retired in the crate's manifest description and README, in
`AGENTS.md`'s runtime-convention paragraph and verification section, and the crate's
verification now names the typecheck and build. `typescript` and `@types/node` arrive as
devDependencies only; no runtime dependency changes.
