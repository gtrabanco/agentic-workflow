---
"@gtrabanco/agentic-workflow-schema": minor
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/pi-agentic-workflow": minor
---

feat(974): review-on-slices is bound to the high tier — standard reviews the union diff once at close

`ceremony review due` no longer fires a per-boundary review for a `standard`-tier
unit: the standard tier runs exactly one review, at close, whose scope is the
union diff, and a boundary answers `not_due` with an empty reason set. The
`high` tier keeps its `escalation_line` per-slice cadence and `--ask` keeps
`user_ask`. The retired `budget_threshold` ground is deleted from the
schema-published `REVIEW_DUE_REASONS` (IR6): both readers — `ceremony review
due` and the `workflow-status` sensor's `detail.review_due` — answer the new
set. A mid-lane high-risk signal re-raises the cadence through the unit's
`## Rerank` block, and the receipt names the rerank and the `scope` it owes
(`slice` for high, `union` for standard), plus `sessions_replaced` — the read
review count one close pass replaces. `skills/execute-phase/references/risk-tiers.md`
§Review cadence is re-worded to the high-only cadence and the superseded
progressive-by-default paragraph is deleted.
