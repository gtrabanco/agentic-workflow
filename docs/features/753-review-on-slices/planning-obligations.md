# Planning obligations — 753-review-on-slices

One row per normative behaviour, applicable compatibility invariant, affected use
case, and required failure state. Shape owner:
`skills/pre-execution-review/references/LEDGERS.md`. Every row `planned` at cut
time; `verified` (or an evidenced `n/a`) before the unit ships.

| id | normative-behaviour or invariant | affected use case or invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | The `review_due` verdict is machine-readable: typed `{kind, reasons}` output, closed vocabulary, consumed by the sensor | AC3; `normative-surfaces@1` pin; IR1 (one vocabulary owner) | P1, P4 | P1, P4 | packages/agentic-workflow-schema + sensors | P1/P4 validators (schema + sensor suites) | Evidence rows per AC3 | planned |
| O2 | An unavailable or failed assessment never starts or lowers a review: a named unavailability receipt; no preflight transition constructed | AC2; #566 B3 clause 2 | P3 | P3 | packages/agentic-workflow (ceremony review due) | ceremony-review-due.test.mjs AC2 pin | the AC2 validator line + the verdict's refusal receipt | planned |
| O3 | A task boundary alone never starts a review nor advances a reviewed boundary: only a true `review_due` verdict or an explicit user ask does | AC1; #566 B3 clause 1 | P3 | P3 | packages/agentic-workflow (reason vocabulary + suite) | ceremony-review-due.test.mjs AC1 pin | the AC1 validator line | planned |
| O4 | The B3-3 sentence never enters any committed surface: a check refuses it, with the narrow allowlist for the known-bug citations | AC4; IR13 (no secrets analogue — a benign shape answered by a narrow allowlist, never silence) | P2 | P2 | packages/agentic-workflow/test/review-due-ban.test.mjs | review-due-ban.test.mjs (positive + negative cases) | the AC4 validator line | planned |
| O5 | Schema parity: a change to the verdict's shape mirrors types + schema-export + version bump in the same PR | Future cost row (schema-parity charter); IR6 (no backward-compat support) | P1 | P1 | packages/agentic-workflow-schema | schema package suite green, drift check green | the P1 validator line | planned |
| O6 | The vocabulary joins `normative-surfaces@1` and the drift gate refuses an unpinned published vocabulary | AC3; normative-surfaces@1 | P6 | P6 | AGENTS.md + normative-drift.test.mjs | normative-drift.test.mjs exits 0 | the P6 validator line | planned |
| O7 | No second review mechanism and no new gate authority: review-due schedules when; depth stays row 97's | Non-goals (row 4); INV-007/008 | P5 | P5 | skills/execute-phase/references | check-skill-context.mjs routes | the ## Surfaces row resolves to the delivery or n/a at review | planned |
| O8 | Progressive-by-default cadence is recorded as the executor's fixed plan-time table with its downgrade exception — never per-run judgment | D2 (Q7/owner decision) | P5 | P5 | skills/execute-phase/references/risk-tiers.md | check-skill-context.mjs exits 0 | the cadence block in risk-tiers.md, dated | planned |
