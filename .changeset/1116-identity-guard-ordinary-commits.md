---
"@gtrabanco/agentic-workflow": patch
---

fix(1116): identity shim package-runner resolution and distribution record

The identity pre-commit shim now resolves a tokenized `AGENTIC_WORKFLOW_BIN`,
the checkout-local bin (the built launcher `dist/bin/agentic-workflow.js`
first, the dev `bin/agentic-workflow.ts` through `bun`), `agentic-workflow`
on PATH, and the pinned package runner (`bunx -y`, `npx -y`, then `pnpm dlx`),
keeping the total-absence refusal. The shim carries no hardcoded runner
version: the pin is read at runtime from the installed package manifest or
machine-local pin.

The published bin already points at the emitted JS launcher with the platform
AOT binary route and bundled JS fallback; this change records the node ≥26 and
bun verification and reconciles the distribution-shape record with #1042 D12.
