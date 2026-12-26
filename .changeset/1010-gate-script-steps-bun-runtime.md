---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/pi-agentic-workflow": patch
---

fix(gate): run the gate's script steps under bun (fixes the pre-push secret-scan failure)

The TS conversion batches (1019-era) left the gate's step argvs naming `node` for
`.ts` scripts. Node 26 strips its type-stripping loader when the nearest
`package.json` lacks `"type": "module"`, so every checkout whose run directory
carries no such package.json — a worktree, a fixture sandbox, the secret-scan
step's scanned root — died with `Cannot use import statement outside a module`
instead of scanning. The gate now composes these steps under bun, which runs
TypeScript natively wherever the file sits, matching the repo's bun-first
runtime convention; `scripts/run-root-suite.ts` keeps its node leg (the
sanctioned dual-runtime suite runner) and the crate entry keeps the runner
resolver.
