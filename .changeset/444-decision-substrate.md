---
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/agentic-workflow-schema": minor
"@gtrabanco/pi-agentic-workflow": minor
---

feat(444): the decision-model substrate — optional, config-gated, fail-closed off (issue #444)

An optional decision-model adapter: the `decisions` config section (the one
provider formula `{ base_url, model, auth_env_var }` plus per-consumer

`on | off | shadow` switches, default off), the schema package's published wire
contract (closed question kinds, the total degradation matrix, consumer names
and switches, the strict `decision-template@1` validator), and the crate's
`signal` producer (`runner signal run --template <id> --state <file|-> [--shadow]
[--expected <file>]` and `runner signal explain <template-id>`): template
loading from `template/.agentic-workflow/decisions/`, a serial SystemOne client
(≤1 in flight, 429→~1 s retry, 50 s timeout, ≤64 questions), a typed
`signal-result@1` with provenance, the degradation matrix with recorded
fallbacks, and one JSONL audit row per call at
`.agentic-workflow/decisions/audit.jsonl`.

The discipline suite bans the adapter from every gate, receipt and verdict
producer; the byte-identity suite pins both off states (no `decisions` section,
and the section with every consumer off). The triage shadow pilot ships as data
(`template/.agentic-workflow/decisions/triage-route.json`) plus the
`shadow-compare@1` row: a recommendation compared against an authorized verdict,
printed with provenance — never prompted, never enforced. The pi package's
generated subcommands leaf gains `signal` and its README states the
provider-neutral rule (ND1): facts reach a session through the producer CLI,
never through provider ids.
