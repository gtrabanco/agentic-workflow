# planning-obligations — 1189-unit-doc-fix-layout-ops

One row per normative behaviour, compatibility invariant, affected use case,
and required failure state (`obligation-id | authority-source |
affected-use-case-or-invariant | phase | task | implementation-owner |
validator | required-evidence | status` — shape owned by
`skills/pre-execution-review/references/LEDGERS.md`). Before the unit ships,
every row is `verified` (or an evidenced `n/a`).

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| OB1 | S1 (issue Expected 1) | a fix-layout unit (`docs/fix/<slug>/SPEC.md`) is writable through `setSection`/`evidence`/`progress` — the write arms resolve through the reader's dual-home candidate list, features first, fix as fallback | P2 | P2 | `bin/agentic-workflow.ts` (the `unit-doc` write arms) | `bun test packages/agentic-workflow/test/unit-doc.setsection.test.ts` (the two-home cases) | the fix-tree-writable rows (E2) | verified |
| OB2 | S1 (issue Expected 1) | the resolved receipt's `path` names the addressed home — a caller sees which doc was written without re-deriving the resolution | P2 | P2 | `bin/agentic-workflow.ts` (the receipt assembly) | the suite's receipt-path row | the path-naming row (E2) | verified |
| OB3 | AC3 (issue What's broken: `create` refuses a fix-tree-only slug) | `create` against a fix-tree-only slug no longer refuses from the features-home computation | P2 | P2 | `bin/agentic-workflow.ts` (`create` arm) | the suite's create-two-home case | the create row (E2) | verified |
| OB4 | S2 (issue Expected 2) | a write refusal of the resolution class never exits green — nonzero in text and `--json` modes, the #1187 exit contract carried over | P3 | P3 | `bin/agentic-workflow.ts` (the arms' refuse path) | the suite's refusal-exit rows (both modes) | the exit pins (E4) | verified |
| OB5 | AC5 (regression boundary) | the reader half (`validate`/`section-hash`/`provenance`) and the committed suites stay byte-stable — no assertion weakened, skipped or deleted (IR3) | P3 | P3 | the untouched readers + the committed suites | `bun test packages/agentic-workflow/test/unit-doc.section-hash.test.ts packages/agentic-workflow/test/provenance.test.ts packages/agentic-workflow/test/edit.test.ts` | the byte-stable readback (E5) | verified |
| n/a | D1 (narrow scope) | the ceremony family's own `resolveUnit`, the SDK writers' signatures and the `manifest`/`changelog` fail-receipt arms stay untouched — no arm re-points them here | — | — | n/a — the unit declares the boundary in `## Non-goals` and D1 (nothing to run) | n/a — the boundary is the contract (nothing to run) | n/a: out of scope in `## Non-goals` and D1 | n/a: out of scope in `## Non-goals` and D1 |
