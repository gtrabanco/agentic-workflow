---
"@gtrabanco/agentic-workflow-schema": minor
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
