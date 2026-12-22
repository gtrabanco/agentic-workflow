---
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/pi-agentic-workflow": minor
---

feat(1030): durable sample capture for long-lived hosts

The session telemetry sample now composes on every route a session can take —
the runner door, a git-hinted unit-doc write, or no route at all: an unattributed
session writes an honest `unit: null` sample instead of nothing, and a session
that did no measurable work composes nothing. An idle host no longer appends an
all-zero line at every settle.

The sample's lifecycle tail rides beside the published 27 fields: the closed
abort classes (`cancel-signal`, `provider-retryable`, `hard-failure`) classified
from `stopReason` and error keywords alone, a separated `stall_ms` budget for
the wait a failed turn left behind (never summed into `model_ms`), and bounded
error text. The JSONL line carries the tail; the `tier-cost@2` ledger grammar
keeps its scored columns untouched.
