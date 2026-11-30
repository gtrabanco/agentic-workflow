---
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/agentic-workflow-schema": minor
"execute-phase": minor
"workflow-status": minor
---

feat(753): review-on-slices — the `ceremony review due` verdict owns review's WHEN axis

Review slices during execution instead of only at close, on the WHEN axis the
row-97 tier does not own: `ceremony review due <unit> [--ask]` computes the
review-on-slices verdict `{kind, reasons}` at a task boundary from the unit's own
ledger — the recorded `## Risk tier` assessment and the `## Log`'s P/R boundary
entries — so review starts only when the verdict is `due` or the user explicitly
asks, and a boundary alone never starts one. The two closed vocabularies
(`REVIEW_DUE_KINDS`, `REVIEW_DUE_REASONS`) are published from
`packages/agentic-workflow-schema` and pinned as `normative-surfaces@1`
schema-export rows; a missing or unresolvable assessment is a named `not_due`
receipt (#566's clause 2 — never a lower tier, never an inferred `due`), the
workflow-status sensor projects the same verdict as `detail.review_due`, and
`execute-phase`'s `risk-tiers.md` records the cadence the executor consumes
(progressive by default for non-`passive` tiers, the recorded plan-time
downgrade as the priced exception). The standing #566 B3-3 ban is enforced by a
committed-surface scan in `packages/agentic-workflow/test/review-due-ban.test.mjs`,
never by memory.
