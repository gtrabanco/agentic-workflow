# decisions — 1189-unit-doc-fix-layout-ops

Append-only open-questions ledger. The `open-questions@1` block is unfenced
(the reader skips fenced examples — the block must be raw pipe rows). Grammar
and route owner: `skills/orchestration-envelope/references/TURN_CONTRACT.md`
§Open questions; the reader is the `needs-input` sensor.

open-questions@1
id | date | type | question | blocks | search-receipt | options | route

## Assumptions

- assumed 2027-01-02 — Reasoning effort recorded in the stamp's `created_by`
  is "maximum" (the Shipping block's host value; correctable).
- assumed 2027-01-02 — The relayed write-refusal exit the issue's repro quotes
  (`exit=0` at the filed pin) and the `2` re-measured this session on the same
  pin/arm are the same class's two observed shapes; the unit pins the
  contract (nonzero), never a digit, and no rerun is owed (the #1188 unit's
  post-fix D-note models the same digit-forget rule).

## Decision rows

- **D1 (2027-01-02) — the resolver carries both homes through the reader's
  own candidate list, not a new flag.** The issue's Expected section offers
  two routes; the recorded choice is the first ("the same `resolveUnitDoc`
  candidate list the reader uses"). Why: the resolver already exists
  (`bin/agentic-workflow.ts:1970-1979`), the reader half and the ceremony
  family already agree on the dual-home shape, and an explicit layout flag
  would add a second knob where one candidate list answers both layouts. A
  second resolver in `edit/UnitDoc.ts` was considered and discarded: the SDK
  writers keep absolute-path signatures (the callers already resolve their
  own target), and the bin arm's target computation is the seam the issue
  names (the issue's own Surfaces row). Scope: unit-only (the wording stays
  in this ledger; the crate README row at P4 restates the behaviour, never a
  second rule).
- **D2 (2027-01-02) — the diff-size exception, recorded in advance.** The
  P0 cut is a template-shaped SPEC (~14 sections, the planning ledgers
  embedded beneath it) plus the pre-spec plus the decisions ledger plus the
  roadmap row — the same shape class the #1187 unit's D2 recorded. An honest
  split was attempted (SPEC / ledger / row land in separate commits when
  phases allow); the remainder is irreducible without deleting comments,
  docs or tests, which is forbidden. The real count is recorded in the
  Evidence rows per phase; no budget is gamed and nothing is shrunk.
