# sources — fix/822-fold-audit-pr-continuation

Delta-journal: one row per claim the pre-spec and SPEC already carry; only
later claims that neither the pre-spec nor the SPEC states get a CLAim row.

| id | claim | source | provenance | certainty |
|---|---|---|---|---|
| CLAIM-001 | The fold's `→ Next:` hand-off surfaces the repair-receipt branch as an eight-field receipt plus a branch line, never as the closing block's consumer routes | skills/fold-findings/SKILL.md:225,231,249 | repository | confirmed |
| CLAIM-002 | `workflow-status` composes `next.recommended` / `next.alternatives` from a fixed read-only sensor at packages/agentic-workflow/src/runner/sensors/workflow-status.mjs (forge reads bounded per-call, 2 forge domains available; no repair-receipt domain exists today) | packages/agentic-workflow/src/runner/sensors/workflow-status.mjs:137-2069, `rg -in repair` over it → none | repository | confirmed |
| CLAIM-003 | The review-loop discipline suite already pins the fold's four-branch closing block including the literal no-decision→re-review default — any prose change here must keep those pins reading green | scripts/review-loop-discipline.test.mjs:311-320 | repository | confirmed |
| CLAIM-004 | The recommendation order when currency is granted is an owner fact, not a derivable one | open-questions@1 Q1, decisions.md; D2 answer 2026-12-04 | owner answer | confirmed |
| CLAIM-005 | The sensor's signal surface should survive a forge degradation rather than refuse the whole envelope (envelope already carries a degradation vocabulary for malformed reads) | packages/agentic-workflow/src/runner/sensors/workflow-status.mjs (degradationFor, forgeBudget) | repository | confirmed |
