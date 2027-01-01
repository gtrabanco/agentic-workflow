# decisions — 1188-gate-receipt-zero-check-degraded

Append-only open-questions ledger. The `open-questions@1` block is unfenced
(the reader skips fenced examples — the block must be raw pipe rows). Grammar
and route owner: `skills/orchestration-envelope/references/TURN_CONTRACT.md`
§Open questions; the reader is the `needs-input` sensor.

open-questions@1
id | date | type | question | blocks | search-receipt | options | route

## Assumptions

- assumed 2027-01-01 — Reasoning effort recorded in the stamp is `maximum`
  (the Shipping block's host value; correctable).
- assumed 2027-01-01 — The relayed exit at the working-tree crate measured `1`
  (not the issue's repro's `0-else-2` pair). The issue's digits were observed at
  the installed canary pin across two launcher legs (the mine's own live
  probe, recorded in the unit doc's `## Log`); the unit's fix asks for *one*
  correcting exit, not for reproducing either observed digit.

## Decision rows

- **D1 (2027-01-01) — narrow scope confirmed by the issue's own face-set.**
  The unit repairs exactly the unknown-service transit's producer seam: the
  write gate (S1) and the exit contract (S3), with the suite beside them.
  The `--allow-degraded` opt-in flag (the issue's second Expected bullet) and
  the `#954` declared-absence face stay out of scope — recorded as a
  `## Future` row, never implemented here. This is a *derived* narrowing, not
  an owner-given one: the issue's own Surfaces section names only the
  write-then-continue arm and the exit path in `packages/agentic-workflow`,
  and the `#954` face is already a tracked Fixes row (`gate-producer-absence-
  unread`). If the owner wants the flag here instead, re-scope through a
  fresh `S1a` correction, never by widening P2.
