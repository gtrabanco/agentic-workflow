---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/pi-agentic-workflow": patch
---

feat(757): /flow and /draft bootstrap from a tracked issue number

The deterministic driver now consumes unit-route's `plan-from-issue` answer
when a numeric token matches no unit folder: a roadmap feature row hands
`/unit-lane --from-issue <n>` over as `next:`, a fix-index row hands
`/unit-lane --fix <n>`, and a number in neither index keeps the fail-closed
`unknown unit` refusal (exit 1). The router stays the route's single author —
the driver prints the router's own command and never re-decides (#669 D4/D6).

The pi command docs demote `/unit-lane` to the internal conductor (`/flow` and
`/draft` are first-class in narrative flow order, both taking a `<unit|issue>`
seed), and the implementation is covered by the bootstrap, draft-entry,
fix-index and pi-door mirror suites.
