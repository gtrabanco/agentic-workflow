# decisions.md — fix/1037-guard-relay-packet-writes

append-only `open-questions@1`; owner answers recorded with their receipts.

## Open questions

- Q1 (open) — relay seam: legs or inline for the execution phases?
  Route: `unit-lane` (the triage block's own `relay-seam: ask` row).
  Where asked: closeout `→ Next:` after the doc commit; options: (a) relay legs —
  packet at `.agentic-workflow/relays/1037-guard-relay-packet-writes/`, leg 1 =
  0 phases + coherence review, dispatch through `agentic_workflow_dispatch_relay`
  with owner consent, or (b) inline `/execute-phase 1037-guard-relay-packet-writes P1`.
  Written here first (S5 conduct rule: the question is written down before it is
  asked, so an answer can arrive asynchronously without the work stopping).
