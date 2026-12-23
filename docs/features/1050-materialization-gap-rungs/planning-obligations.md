# Planning obligations — unit 1050 materialization-gap-rungs

One row per normative behaviour, compatibility invariant, affected use case and
required failure state (shape owned by
`skills/pre-execution-review/references/LEDGERS.md`). Seeded at triage with the
invariants the request itself names; the plan step completes the set. Before
the unit ships, every row is `verified` (or an evidenced `n/a`).

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | issue #1050 Non-negotiable 1 | the sweep never hardcodes a target's prose locations or carrier destinations; an undeclaring target gets the honest `n/a` receipt | P2 | P2 | crate | sweep suite: declared-nothing fixture → `n/a` receipt | suite output | verified — `materialize-audit.test.ts` "an undeclaring target answers the honest n/a receipt" (E11) |
| O2 | issue #1050 Non-negotiable 2 (IR11) | `Enforced by:` never duplicates an existing owner — an owner exists → cite it, never copy | P2/P3 | P2, P3 | crate + docs | review pass reads each back-pointer row | review verdict | planned |
| O3 | issue #1050 Non-negotiable 3 | the marker does not break `runner skill-context` budgets or `rendered-facts@1` | P3/P4 | P3, P4 | gates | `runner skill-context` + gate exit 0 | G-line receipts | planned |
| O4 | issue #1050 Non-negotiable 4 (#746 rule) | exact-or-skip admission stands — two independent evidence pointers or a `skipped` row with its reason | P2 | P2 | crate | sweep suite: skip rows counted | suite output | verified — `materialize-audit.test.ts` "exact-or-skip admission: a candidate with one pointer is a counted skip" (E11) |
| O5 | IR4 / issue #1050 Non-negotiable 5 | red-first for every new suite; no suite edited to pass (IR3) | P1/P2 | P1, P2 | suites | two-commit ordering per suite | `## Log` E-lines naming both SHAs | verified — P1 `ae2b4527a`→`944459465`, P2 `da939a632`→`6c3cafef5`; `bun scripts/red-first.ts` PASS (E12) |
| O6 | issue #1050 Non-negotiable 6 (stack-agnostic rule) | no stack-specific or host-specific mechanism in the distributable surface — the target adapts the ladder, the product never names project carriers | P1-P3 | P1, P2, P3 | product surface | review-code axis + the domain-separation suite | review verdict | planned |
| O7 | issue #1050 In-scope row 5 (IR11 composition) | IR11 itself untouched — the back-pointer composes with it and cites it | P3 | P3 | docs | the product-audit section names IR11 as owner | cited row | planned |
