---
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/pi-agentic-workflow": minor
---

feat(974): the audit-pr session is reserved for the high tier — standard closes receipt-only on the machine gate

The audit-pr **session** runs for the `high` tier only. A `high`-tier PR keeps
today's ordered terminal stage exactly: `/review-change`, then `/audit-pr`. A
`standard`-tier PR closes **receipt-only** on the machine gate's own verdict
(`runner audit-pr-gate evaluate` over the `review-change:pass` receipt + the
`gate-receipt@1`) — zero audit-pr sessions, no new receipt family, and the
machine gate's strictness, commands, exit codes and freshness rules unchanged.
`/audit-pr` stays the standard owner's optional escalation, never a required
session. `audit-pr-gate` exposes `tierCloseout` (the per-tier closeout
contract) and `latestAuditGates`, whose new `acceptance-demonstration` gate
mechanizes the AC-demonstration check (every `Proved by` cell of the unit
doc's `## Acceptance criteria` must name a demonstration). `unit-route`'s
close-out route reads the recorded tier (`closeoutCommand`). The `risk-tiers.md`
tier table, the `audit-pr` skill page and `LIFECYCLE.md` carry the tier-gated
entry, and issue #891's native blocker (#829) is released.
