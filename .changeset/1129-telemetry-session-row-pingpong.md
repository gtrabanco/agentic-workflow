---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/pi-agentic-workflow": patch
---

fix(telemetry): stabilize one session row per settle and stop the pre-commit hook storm (issue #1129)

`prepareLedgerAppend` now compares a sample's own `ended_at` against the row
the ledger already holds: a stale emission plans nothing (the ledger stays
byte-identical) and a fresher one still replaces, so the live sink and the
reconstructor stop rewriting the row with grown totals on every fire — one
row per session. The `telemetry reconstruct write` receipt names every row it
skipped as `ledger.stale` instead of leaving ownership silent.

The telemetry pre-commit hook refuses a nested re-entry through an
`in-flight` marker beside the hook, and `session-close close` sets
`AGENTIC_WORKFLOW_SKIP_TELEMETRY_HOOK=1` for its own commits — the
hook+sweep composition that multiplied a commit per close attempt is gone, so
closes complete under concurrent telemetry traffic without losing the HEAD
ref-lock.
