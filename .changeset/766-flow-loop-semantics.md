---
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/pi-agentic-workflow": minor
---

feat(766): `/flow`'s loop follows the session-composition table — single-session units flow to done inside one invocation

Implements the loop policy decided in #758 (owner decision, option c —
session-mode-driven auto-continue). The `/flow` driver no longer stops after
every phase hand-off for every unit; it reads the unit's session mode from
`flow-session-modes@1` and trips accordingly:

- `session: single-session` with `stop: none` and a present hand-off
  auto-continues inside one invocation — one sense per dispatch, ending on a
  stop rule (`explicit`, `tier-high`, `decision-required`), a `needs-input`
  halt, an error, or a re-sensed stop/parse failure. Every other mode keeps
  today's stop-at-hand-off contract (relay, phase-per-turn, orchestrate).
- A non-advancing trip halts and reports: two consecutive identical hand-off
  fingerprints (D4 cap) end the trip with a `did not advance` warning naming
  the re-hand, before its dispatch — never a silent loop.
- The dispatch seam returns the router's `DispatchOutcome` and awaits Pi's
  `ctx.waitForIdle` after a dispatched turn (INV-004's settle ordering).

No new flag and no new runner output field (AC7): the loop is coupled to the
composition table, and the driver's flag surface stays
`--stop-after plan · --yes · --retriage · --record · --json`.

`packages/agentic-workflow`: the runner-side per-mode contract pins
(`test/flow.test.mjs` — composition precedence, the auto-path bind, the closed
flag surface) plus the `flow.mjs` module comment naming the runner-side
one-sense / consumer-side trip contract; the driver docs and
`flow-session-modes@1` name the per-mode loop policy.
