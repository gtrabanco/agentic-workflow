# Relay decisions — 963-relay-crate-ownership

## Leg 10 — fold batch for F1–F5

Batch class `all-repair-in-place`; one correction group over the five `## Findings`
rows (each is a source defect on a surface this unit created, validated by its own
suite plus the project gate, and all five ship and roll back together).

- **F1 (AC6, draft×`never`)** — `relayAnswer`'s draft branch split on
  `answer.seam === "relays"` only, so `never` at a draft packet printed the inline
  tail and the dispatch `relay-next:` together. The draft branch becomes a
  per-seam tail exactly like `bootstrap-needed`: `relays` → activate + dispatch;
  `never` → the inline answer; `ask`/`inline` → the #722 question.
- **F2 (`readOnlyHint`)** — the dispatch tool emits a bridge event, runs a subagent
  and appends the packet log, so `readOnlyHint: true` was false. The annotation is
  dropped (absent, never `false`); the shipped-adapter pin narrows per-tool.
- **F3 (`projectTrusted`)** — the spec's `projectTrusted` default `?? true` diverged
  from the trust rule the wiring applies. The spec's `projectTrusted` becomes a
  required supplier threaded from the host context (`ctx.isProjectTrusted()`), and
  the untrusted default is `false` — never `true` in a tool the host calls.
- **F4 (silent packet-log swallow)** — `appendTransportLine`'s empty catch loses the
  D10-required record. The dispatch result gains `logWritten`/`logError` so a lost
  record is reported on the receipt, never silent.
- **F5 (pi README)** — the deferred-tools table lacked the delivered tool; the row
  and the §Relay leg dispatch cross-reference document `agentic_workflow_dispatch_relay`.

Decisions carried, not re-derived: D1–D11 untouched; no second manager; the tool's
name/namespace/identity/metadata unchanged.
