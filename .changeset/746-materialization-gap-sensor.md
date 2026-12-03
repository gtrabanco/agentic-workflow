---
"@gtrabanco/agentic-workflow-schema": minor
---

feat(746): the materialization-gap sensor's closed candidate-kind vocabulary

`MATERIALIZATION_CANDIDATE_KINDS` joins `packages/agentic-workflow-schema/src/vocabularies.ts` as the closed set a materialization-gap candidate row may take (`competing-pattern` | `repeated-procedure` | `skipped` | `unmaterialized-convention`), published through the package's `index.ts` so every consumer imports it — the routine→skill and convention→candidate cameras of the #746 `product-audit` dimension and the exact-or-skip admission (`skipped`) read their kinds from this one export, never from a second literal. The `normative-surfaces@1` row `materialization-candidate-vocabulary` pins the export in the guide's machine region, and the schema suite covers the set (frozen, unique, kebab-case, exact members) beside the #564 materialization vocabularies it already judges.
