---
"@gtrabanco/agentic-workflow-schema": minor
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/pi-agentic-workflow": minor
---

feat(1050): the materialization-gap rung ladder vocabulary

`MATERIALIZATION_RUNGS` joins `packages/agentic-workflow-schema/src/vocabularies.ts` as the closed rung ladder the materialization-gap sweep classifies each candidate by (`existing-gate` | `new-suite-gate` | `published-vocabulary` | `soft-by-design-prose`), published through the package's `index.ts` with its `MaterializationRung` type so every consumer imports it — never a second literal. The ladder's invariant shape is the contract (cheapest sufficient mechanism first, a shrinking-only baseline, an `Enforced by:` back-pointer beside each materialized statement, red/green proof); the four values are this repo's local resolution (D5). The `normative-surfaces@1` row `materialization-rung-vocabulary` pins the export in the guide's machine region, and the schema suite covers the set (frozen, unique, kebab-case, exact members) beside the `MATERIALIZATION_CANDIDATE_KINDS` it extends.

The crate gains the on-demand `materialize-audit` sweep command (`packages/agentic-workflow/src/materialize-audit/index.ts`): the #746 materialization-gap detector made runnable outside product-audit as a read-only `materialization-receipt@1` sensor that reads the target's own declarations, classifies candidates on the rung ladder, counts skips and reports a stale shrinking-only baseline.
