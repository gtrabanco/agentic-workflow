---
"@gtrabanco/agentic-workflow": patch
---

feat(runner): compiled-surface code for the AOT binary (unit 1011 P2)

The runner's compiled surface is bun-only: the doc sqlite adapter drops the
second-runtime branch and `runtimeName()`, the crate's digests read through a
static `node:crypto` adapter (the published schema package keeps its duck-typed
lookup for browser consumers), shipped resources (catalog, manifest version,
README) read through a helper that answers in both source and bundled mode,
entry detection is `import.meta.main` (fixes #1015's symlinked-install silent
exit 0), and the merge-driver hook lines invoke the executable that installed
them.
