---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/agentic-workflow-schema": patch
"@gtrabanco/pi-agentic-workflow": patch
"@gtrabanco/pi-nan-agentic-workflow": patch
---

feat(runner): compiled-surface code for the AOT binary (unit 1011 P2 + P3)

The runner's compiled surface is bun-only: the doc sqlite adapter drops the
second-runtime branch and `runtimeName()`, the crate's digests read through a
static `node:crypto` adapter (the published schema package keeps its duck-typed
lookup for browser consumers), shipped resources (catalog, manifest version,
README) read through a helper that answers in both source and bundled mode,
entry detection is `import.meta.main` (fixes #1015's symlinked-install silent
exit 0), and the merge-driver hook lines invoke the executable that installed
them.

The node runtime leg is removed with it (P3, IR6): the three node gate legs
(`crate-suite-node`, `schema-node-compat`, `pi-node-compat`), the declared
`portability-subset.json`, the four `test:node` scripts and the pi package's
bun→node runtime resolution are deleted — the runner corpus runs once, under
bun, and `runner resolve` keeps its closed set with the compiled binary first
and the package-installer fallback (D2).
