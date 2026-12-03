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
| PE-005 | The drift gate and the budgets manifest enforce the S3 same-change rule: the gate resolves the block through the versioned id the `normative-surfaces@1` row declares (a block that moves without its row fails closed), and `check-skill-context.mjs --documents` holds a doc at its pinned ceiling (growth without the manifest move fails) | sources.md CLAIM-004 + the red-before pairs E13 observed | confirmed | P4's validators green before and after at `63e4d95f1`; both reds observed in pre-edit states and recorded in `## Log` E13 (the row's own cells declare nothing the loop column changes, so the physical same-change carriers the move are the id binding and the ceiling — the guide is byte-identical) |
| PE-006 | The existing suites pin today's one-dispatch-and-return behavior, so extending them in place adds cases without rewriting assertions — nothing pinned today is weakened (IR3) | sources.md INV-008/INV-009 + both suites' case lists read this run | confirmed | both suites stay green on the unchanged cases through P2/P3 |
| PE-007 | The loop cannot silently loop: each iteration re-senses an ordinary decision over disk state, and the two non-advancing cases (identical fingerprint pair; status != 0) are the only unbounded hazards | sources.md CLAIM-002 + decision D4 | confirmed | the P1 convergence-cap case red before P2, green after |
