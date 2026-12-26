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

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
justification | packages/pi-core/test/relay-settle-audit.test.ts | P3 | 2026-12-26 | execute-phase | The relay-settle-audit suite this unit created is a `**/*.test.*` class path (path-protection policy); the one case asserting that an absolute path with its cwd never maps had an expectation that contradicted the same suite's `attribution resolves an absolute path` case — the assertion was placed on `STATUS` (a relative path) instead of the absolute spelling it names, and the passed `cwd` was mistaken for the absolute-path form.
```
