# Adjudications — 1169-test-budget-progressive-coverage-seam

Every standard `test-obligation-tags --estate` fires is a measurement; the ruling
on it is this file. One row per fired standard, in the emitter's own row shape:

```text
adjudication@1
suite | standard | what was read | verdict
```

Read at head with:

```text
bun packages/agentic-workflow/bin/agentic-workflow.ts test-obligation-tags --root . --estate --adjudications docs/features/1169-test-budget-progressive-coverage-seam/adjudications.md
```

`happy-path-only` fires when a suite declares `contract` obligations only over a
module that carries a live failure surface. Like `cost-over-risk` the verdict is
`keep` by default (S7: a finding, never an auto-deletion), so the estate asks no
adjudication for it — this file is the ruling on the rows the detector names,
read at the suite's own head before it is ruled.

suite | standard | what was read | verdict
packages/agentic-workflow/test/next-step-ranking.test.ts | happy-path-only | 29 cases driving `runner workflow-status` through fixture repos over the priority queue in `resolveNext`, one per queue level (blocking, in-flight, urgent issue, triaged issue, defined feature, idea, idle), tie-break by oldest, `candidate_count` per level and the closed reason-code set; the protected module's refusal surface (`RoadmapMovedError` in `resolveRoadmapSource`) belongs to the roadmap source reader the sensor consumes, not to the ranking the suite declares, and is asserted by `index-document.test.ts` on the same module — a different behaviour on the same surface | keep
