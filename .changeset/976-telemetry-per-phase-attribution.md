---
"@gtrabanco/agentic-workflow-schema": minor
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/pi-agentic-workflow": minor
---

feat(telemetry): per-phase attribution — telemetry-sample@3 and the phase emission boundary

A session that runs two phases now emits two rows. The accumulator slices its
measured counters (tokens, turns, model_ms, tool_ms and the provider breakdown)
at a phase transition, and each row's `source` spells the discriminator the
schema vocabulary pins — `pi:session=<id>#<phase>` — so the ledger's
session-only dedup guard keeps the two rows apart. The usage corpus
(`subcommands`, `skills`, `tools`, `mcps`) stays session-wide: it answers which
commands the session ran, not what one phase did.

`telemetry-sample@3` widens the row contract in place with no field added: the
27 fields are unchanged and every earlier ledger grammar stays a prefix. The
three spine fields (`unit`, `observed`, `source`) stay non-nullable and
non-disableable; the discriminator rides `source`, never the nullable `phase`
column. The committed JSON Schema projection is regenerated.
