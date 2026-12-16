---
"@gtrabanco/agentic-workflow-schema": minor
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/pi-agentic-workflow": minor
---

feat(963): the relay seam widens to four values and the transport vocabulary is published

`RELAY_SEAMS` gains the two decided answers: `relays` (the new default — relays
for every unit, no question) and `never` (inline per-phase hand-off for every
unit, no question). `ask` and `inline` keep their #722 meaning exactly, so a
#722-era config file resolves byte-identically; nothing here bypasses pi-web's
own dispatch consent gate or the subagent delegation policy (issue #963 S6,
S11, D5).

`RELAY_TRANSPORTS` publishes the closed transport vocabulary — `auto |
subagent | pi-web`, the shipped natives only, with `auto` the default — and
the `relay` config section gains the `relay.transport` key beside its `seam`,
with its own normalization function (`normalizeRelayTransport`). An extension
transport is reached through `auto`'s discovery, never through this enum
(S4, S5, S9).

`@gtrabanco/agentic-workflow`: `legIdentityOf()` composes the leg identity
(`Leg <n> (<kind> · <tier>) – Relay <name>`, clipped to the 60-char session
budget) and `resolveTransport()` resolves the transport in the owner's order —
consented extension, then the pi-web bridge when the daemon answers, then the
subagent (always available); explicit `subagent`/`pi-web` skip the probe and an
unavailable explicit value refuses named, an extension probe failure degrades
on the receipt. `relay tiers`/`relay check` print the resolved transport and
its source, and `unit-route`'s `relay-seam:` line carries the four-value seam
with a decided answer executed by code (S2, S4, S5, S6, S7).

`@gtrabanco/pi-agentic-workflow`: `agentic_workflow_dispatch_relay` registers
in the `agentic-workflow` tool namespace for workflow Relay packets — one
pointer-shaped handover prompt carried verbatim by both transports, the
`@jmfederico/pi-relay:workflow@1` metadata writer (never pi-relay's v1
schema), the subagent transport through the already-running subagents manager
handle (never a second manager), the pi-web transport emitting
`pi-web:session-dispatch:v1`, the per-command routes deciding model/thinking
with an explicit per-call argument overriding, and the packet log gaining the
transport line (S1, S3, S3a, S8, S10, S11, D9).
