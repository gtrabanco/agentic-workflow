---
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/agentic-workflow-schema": minor
---

feat(1169): the estate standard, the diff-following coverage scope and the shared in-process seam helper

`ESTATE_STANDARDS` lands in `packages/agentic-workflow-schema/src/vocabularies.ts`
as the closed, sorted, frozen set the `test-obligation-tags --estate` report's
`evidence` cell may carry: the three the merged #1040 estate published
(`dead-surface`, `obligation-duplicate`, `cost-over-risk`) plus the fourth this
unit defines, `happy-path-only` — fired when a suite protecting a live
executable module declares only `contract` obligations and that module carries a
defined failure surface (a refusal vocabulary, a non-zero exit) but the suite
holds no `failure-path` case. Every member is a measurement, never an
auto-deletion: a fired row is read and adjudicated. The set is declared once and
imported by the estate detector, so the standard's name has one owner (IR1).

The crate carries the three levers. `runner test-budget --check` gains the
`--baseline <record>` citation rows and the pure scope resolver
(`resolveCoverageScope` / `baselineCitations`): a diff that resolves to exactly
one package surface measures that surface and cites the four untouched ones from
`scripts/coverage-baseline.json`, a multi-surface diff falls back to the
full-tree measurement. `runner test-obligation-tags --estate` fires
`happy-path-only` on a contract-only suite protecting a module with a live
failure surface, a measurement never an auto-deletion. The shared in-process
seam helper (`test/seam-harness.ts`) owns the stdout/stderr swap-restore and
captured-envelope contract the in-process twins import, with their case counts
and assertions unchanged.
