---
"@gtrabanco/agentic-workflow": patch
---

fix(gate-receipt): refuse the unknown-service transit before any receipt write

`gate-receipt run` was fail-open on one class of failure: when the declared gate
service is unknown to the installed pin, the producer assembled and wrote a
`gate-receipt.json` with zero executed checks (`verdict: degraded`) instead of
refusing, and the exit code it answered was nondeterministic (a relayed gate
exit `1`, or the refusal's own `2`) — a caller wiring CI or publish on the exit
code took a zero-check receipt as a green gate (issue #1188).

The seam now detects the unknown-service refusal (`EDIT REFUSAL — Unknown
service: <path>` with no handshake document) and returns the refusal's own exit
**before** the receipt assembly and write: no receipt file lands, the mint
banner never prints, and the run answers one deterministic nonzero exit naming
the service. The honest degraded slate (`unrecognized-gate-output`,
`partial-gate-selection`, `gate-step-not-run`), every green and red path, the
`gate-receipt@1` schema and the consumers' readbacks (`gate-receipt verify`,
`audit-pr-gate`) keep their shapes — a refused transit's absent receipt reads as
`missing`/`fail`, never a pass.
