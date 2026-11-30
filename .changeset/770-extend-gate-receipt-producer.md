---
"triage-issue": minor
"pre-execution-review": minor
"@gtrabanco/pi-agentic-workflow": patch
---

feat(gate-producer): the one-shot route runs the gate as the receipt's producer (issue #770)

`gate-producer@1`'s `owner` field now names the `one-shot` inline route beside
the four lane steps: `skills/triage-issue/references/ISSUE_PROCESS.md` executes
that route's gate as `runner gate-receipt run`, so the run leaves the receipt the
consumers read instead of standing beside one, and the issue's dated closing
comment carries the receipt's digest and status — its per-check rows, or the
block's `absent` form for a project with no handshake gate. No new receipt family
enters: the existing `gate-receipt` family is what the route now produces. Both
consumers stay unconditional and untouched.

`scripts/gate-producer-drift.mjs` reads five callers, derives its own count, and
fails closed on a route that runs a gate with no producer citation;
`docs/workflow/GATE_INVENTORY.md`'s row re-pins to the same five.
