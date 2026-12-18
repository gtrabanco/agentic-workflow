# Baton — 972-review-composition-economy-fold

State: Active
Legs: 9 → 10
Phase: P10
Location: branch `feat/972-review-composition-economy-fold` @ e2e5b4b71
Progress: P1 (slice 1 / #825 gate citation), P2 (slice 1 / #825 S2 — spec-drift's
residual judgment surface folded into `review-verify`), P3 (slice 1 / #825 S3 —
`prose-gate-inventory` re-triage), P4 (slice 2 / #827 S4+S7 — the `size_tier:small`
compressed-lane row in `risk-tiers.md`'s per-tier table + the expanders'
fail-closed re-route sentence + the size-tier consumer row), P5 (slice 2 / #827
S5 — the compressed template variant: the fenced `compressed-lane@1` grammar
block in `docs/features/_TEMPLATE/SPEC.md` + its export twin
`template/docs/features/_TEMPLATE/SPEC.md`, the `compressed` shape in the schema
package's `UNIT_DOC_SECTION_SHAPES`, `DOC_SHAPE_FORMAT_ALIASES` mapping it to
`unit-doc@2` per D2a), P6 (slice 2 / #827 S6 — the `ceremony-profile@1` slot:
the `compressed-lane` scalar piece in `CEREMONY_PROFILE_PIECES` per D4, the
README block row, the `docs/workflow/MIGRATION.md` additive-slot entry, the
`residual-promise@1` row, the GATE_INVENTORY ceiling re-base), P7 (slice 3 /
#826 S8+S10 — the one-shot quote first in `triage-issue`'s presentation), P8
(slice 3 / #826 S9 — `workflow-status` emits the one-shot route in
`next.alternatives`), P9 (cross-slice prose + documentation currency — the
`ceremony review cite` op documented in `packages/agentic-workflow/README.md`
and added to `review.mjs`'s closed-world `ops` list; the three new fenced
grammar blocks registered in `AGENTS.md`'s `normative-surfaces@1` and claimed
by `prose-gate-inventory`'s `normative-surface-grammar` row; `STEPS.md`'s
`size_tier:small` compressed-lane branch; `GATE_INVENTORY.md`'s
citation-consumer note; `TIER_COST.md`'s after-sample posture for AC3/AC6/AC9;
`SKILL_CONTEXT_BUDGETS.json` AGENTS.md re-base 858 lines / 260 machine /
18,773 est) landed. Root suite at the head: `bun scripts/local-gate.mjs` PASS
(23 steps). Evidence in the unit doc Log (E8–E16, P5–P13). Obligations O1–O12,
O15, O16 `verified`. P10–P11 unexecuted.
Evidence: `docs/features/972-review-composition-economy-fold/SPEC.md` · its
`## Log` `E` lines (E8–E16), never copied here
Gaps: P10 (verification: the full behavior run at the unit head — project gate
green, diff guard inside budget, evidence rows typed; validator
`bun scripts/local-gate.mjs` exits 0 at the unit head) then P11 (release
settle after the PR exists: `runner roadmap rowUpsert` status `done · [#N](<pr-url>)`,
every other cell preserved, `runner roadmap-settle` exits 0), then the leg-12
coherence review (push the branch, open the PR with `Closes #<issue>` and the
unit doc as verification record, post the `/review-change` receipt at the PR
head, record `Review: receipt current at <40-hex>[ · pr <url>]`, and run
`runner relay check 972-review-composition-economy-fold` to PASS before writing
`State: Complete`). AC3/AC6/AC9 measured halves stay open in `## Future`
(after-sample runs, aggregated on #812's re-measure). O13 (AC10 gate exit 0 at
close) and O14 (cost ACs' posture) still `planned`.
Checks (at this head): `bun scripts/local-gate.mjs` PASS (23 steps, 490s; wall
over the 180s budget, slowest suites printed) · `normative-drift` +
`vocabulary-parity` 62 pass / 0 fail · `prose-gate-inventory` 22 pass / 0 fail ·
`review-citation` + `prose-gate-inventory` 38 pass / 0 fail · `review-citation` +
`runner.ceremony-p0` + `review.topology` 36 pass / 0 fail · `doc-discipline`
(`docs-language`) + `skill-lint` 49 pass / 0 fail · `tier-cost` 22 pass / 0
fail · `review-topology` + `inviolable-rules` + `triage-rescope` 56 pass / 0
fail · `self-supervising-diff` 12 pass / 0 fail (the op emits 5 named typed
findings on the branch diff — the mechanism working) · `skill-context
--documents` PASS (9 budgeted documents) · `skill-context --routes --json`
`failures: []` · `red-first` PASS (44 pairs, 0 findings) · `docs-generate
--check` PASS · `phase-lint` PASS (11 phases, fingerprint `739b88fc…`
unchanged) · `unit-doc validate` ok:true · `obligations-invocation` 10 pass / 0
fail
Review: pending
Blockers: none
