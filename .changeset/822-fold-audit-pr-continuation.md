---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/pi-agentic-workflow": patch
---

fix(822): the merge-gate continuation cites /audit-pr beside /review-change when a repair receipt grants currency

After a fold whose repair receipt grants merge currency (`RE-REVIEW-SKIPPED`,
or `RE-REVIEW-OPTIONAL` without a recorded re-review decision), the hand-off
surfaces never named `/audit-pr` even though the machine layer already proved
the head cheap chore: the consumer paid a full re-review over a delta the
receipt had already grounded.

- **`workflow-status`** (crate sensor): a `done` unit sitting at the merge
  gate with its PR open gains the repair-receipt continuation signal — a
  content-free forge observation (one `pr view --json headRefOid` head read
  plus one `pr list --search … in:comments --json number` marker search per
  currency route) proves a `REPAIR-RECEIPT` marker naming the head with a
  `CURRENCY_ROUTES` route and no open blocker; when proved,
  `/review-change` and `/audit-pr` join `next.alternatives` in the recorded
  owner order D2 (`/review-change` stays the ceremony-preferable default).
  Every read degrades by name; the sensor never crashes and never requests
  forge `body`/`comment` text (feature 38's A:7 invariant carries).
- **`fold-findings` / `workflow-status` prose** (skills): the fold's
  closing-block decision table and `→ Next:` rows, `SENSOR_SIGNALS.md` §19,
  `ENVELOPE_FIELDS.md` and `FOLD_POLICY.md` state the same continuation in
  the same order.

No schema change (`next.alternatives` exists), no change to
`CURRENCY_ROUTES` / `judgeRepair`, and `audit-pr`'s receipt gate is
untouched: the merge gate stays the currency authority. `RE-REVIEW-REQUIRED`,
`REPLAN-ROUTE` and `PRODUCT-ROUTE` never cite or emit `/audit-pr`.
