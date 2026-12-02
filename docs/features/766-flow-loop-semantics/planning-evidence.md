# Planning evidence — 766 flow-loop-semantics

> One row per Engineering claim the unit's Engineering half (the S-quotes plus
> the design decisions D2–D7) makes. The closed row shape is owned by
> `skills/pre-execution-review/references/LEDGERS.md`. Every claim cites its
> source; an unknown stays named, never explained away.

| id | claim | source | certainty | evidence expected |
|---|---|---|---|---|
| PE-001 | The auto-continue loop is implementable with zero runner-side change: the decision block's `stop`/`session`/`next`/`next-step` fields already carry the whole contract the trip obeys | sources.md INV-003 (`parseDecision` reads exactly these) | confirmed | P2's loop lands without touching `flow.mjs` output; the runner suite stays green |
| PE-002 | Mode composition already covers the four modes with the right priority, so the loop policy needs no `composeSession` change — single-session's trip length is the only new behavior | sources.md INV-006 (`composeSession` + `flow-session-modes@1`) | confirmed | `flow.test.mjs` "session composition is derived…" stays green; new per-mode pins pass unchanged |
| PE-003 | Every stop binding the auto path must honor is already returned by the decision surface (explicit, tier-high, decision-required, needs-input route, refusals/errors) — the loop consumes, never re-decides | sources.md INV-005 | confirmed | the P1 trip cases stop at each binding without implementation-side special cases beyond D4's cap |
| PE-004 | The relay bootstrap machinery counts this unit's phases from the `## Tasks` bullets, so re-cutting the doc from 6 to 6 phases keeps the leg hint consistent (6 phases + 1 coherence review) | sources.md INV-013 | confirmed | `runner unit-route 766-flow-loop-semantics` reprints `relay: bootstrap-needed` with `legs: 7` after the cut |
| PE-005 | The drift gate mechanically enforces the S3 same-change rule: a `flow-session-modes@1` row change without its `normative-surfaces@1` inventory move fails `scripts/normative-drift.test.mjs` | sources.md CLAIM-004 | confirmed | P4's validator green before and after; red without the inventory move (observed once during P4 via the pre-edit state) |
| PE-006 | The existing suites pin today's one-dispatch-and-return behavior, so extending them in place adds cases without rewriting assertions — nothing pinned today is weakened (IR3) | sources.md INV-008/INV-009 + both suites' case lists read this run | confirmed | both suites stay green on the unchanged cases through P2/P3 |
| PE-007 | The loop cannot silently loop: each iteration re-senses an ordinary decision over disk state, and the two non-advancing cases (identical fingerprint pair; status != 0) are the only unbounded hazards | sources.md CLAIM-002 + decision D4 | confirmed | the P1 convergence-cap case red before P2, green after |
