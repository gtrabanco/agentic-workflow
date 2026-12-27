# Planning obligations — unit 1040 test-diet-coverage-floor

One row per normative behaviour, compatibility invariant, affected use case and
required failure state (shape owned by
`skills/pre-execution-review/references/LEDGERS.md`). Seeded at triage with the
invariants the request itself names; the plan step completes the set. Before
the unit ships, every row is `verified` (or an evidenced `n/a`).

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | issue #1040 Goal bullet 2 (S1) | a surface under the 80% line floor without a grounded exemption refuses fail-closed — `GATE REJECTION — coverage-under-floor` never exits 0 | P4 | P4 | crate | `bun test packages/agentic-workflow/test/test-budget.test.ts` — under-floor fixture matches `coverage-under-floor` | suite output | verified — E25 (`validateCoverageExemptions` refusal fixture, `formatRejection` trace) |
| O2 | issue #1040 Goal bullet 3 (S2, IR1) | the exemption grounds are a closed schema vocabulary — every consumer imports `COVERAGE_EXEMPTION_GROUNDS`, never a local copy | P1 | P1 | schema pkg | `bun test packages/agentic-workflow-schema/test/vocabulary-parity.test.ts` exits 0 matches published vocab | suite output | verified |
| O3 | issue #1040 Goal bullet 3 (S2) | an exemption whose citation does not resolve refuses — `exemption-ungrounded` names the missing evidence; no coverage-coupon pass | P4 | P4 | crate | refusal suite: unresolvable-citation fixture matches `exemption-ungrounded` | suite output | verified — E25 (stale-citation/empty-evidence/unknown-ground fixtures) |
| O4 | issue #1040 Goal bullet 4 (S3) | the two clamps compose — a unit cannot fix one clamp by breaking the other (prune tests → floor holds; add code → ceiling holds) | P5 | P5 | crate | receipt suite: the composed verdict names both verdicts on one envelope | suite output | planned |
| O5 | issue #1040 S4 + AC7 (IR7) | the law ships as product: template page, TESTS.md contract, product pin, normative-surfaces row all carry the diet rules | P12 | P12 | product surface | `bun test tests/test-economy-product.test.ts` exits 0 | suite output | planned |
| O6 | issue #1040 S7 + AC5 | `--check` is wired as the local-gate offline step + pre-push budget check, green on a compliant tree | P6 | P6 | gate | `bun scripts/local-gate.ts --only <new step>` exits 0 | G-line receipt | planned |
| O7 | issue #1040 S5 + AC6 (pilot clause) | host packages end ≤20% ratio + ≥80% lines; a justified deviation carries a `recorded-decision` exemption, never a lowered law | P7-P10 | P7-P10 | crate + suites | `runner test-budget --check` per package exits 0 | E-line receipts per package | planned |
| O8 | issue #1040 S9 + AC9 | the baseline is re-recorded by a dated decision row superseding 2026-12-15; stale values never carried | P3 | P3 | docs/decision | decisions.md D-row citing the measured run | decision row | verified — D16/D17 (measured 2026-12-27, E19–E23); `scripts/coverage-baseline.json` + TEST_ECONOMY.md re-recorded |
| O9 | issue #1040 Out-of-scope (IR3) | no assertion weakened, deleted or skipped anywhere in the remediation; red-first and obligation tags unchanged | P7-P10 | P7-P10 | suites | review-code axis + `bun scripts/red-first.ts` exits 0 matches 0 findings | review verdict | planned |
| O10 | issue #1040 S6 + S11 | the fuga-detector posture extends the sweep; `test-surplus@1`'s evidence standards unchanged (frozen text) | P11 | P11 | skills | `runner skill-context --routes` exits 0 over the changed skill | budget receipt | planned |
| O11 | IR12 / FEEDBACK contract | measurement progress goes to stderr; stdout stays the machine receipt | P5 | P5 | crate | receipt suite: stderr-flag assertion | suite output | planned |
| O12 | charter API posture (fail-closed) | an unmeasurable surface (no coverage data) refuses by name, never passes on prose | P2/P4 | P2, P4 | crate | unmeasurable-fixture suite matches the named refusal | suite output | partial — P2's `coverageRows` returns no row for a surface with zero recorded lines (never a silent pass); the named refusal prints in P4/P5 |
| O13 | AGENTS.md same-PR mirror rule (S8) | any envelope-field change mirrors `envelope.schema.json` in the same PR | P1 | P1 | schema pkg | mirror suite (normative-drift) exits 0 | suite output | verified (n/a — the `test-budget@1` receipt is not Envelope v2; `envelope.schema.json`'s `detail` is schema-unconstrained and no detail key is added) |
| O14 | repo landing rule (IR6) | the widened receipt ships with a migration note; no compatibility shim for the old envelope | P12 | P12 | docs | the PR body + README note name the break | README row | planned |
