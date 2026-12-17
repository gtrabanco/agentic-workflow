# Baton — 972-review-composition-economy-fold

State: Active
Legs: 5 → 6
Phase: P6
Location: branch `feat/972-review-composition-economy-fold` @ d66fd1123
Progress: P1 (slice 1 / #825 gate citation), P2 (slice 1 / #825 S2 — spec-drift's
residual judgment surface folded into `review-verify`), P3 (slice 1 / #825 S3 —
`prose-gate-inventory` re-triage), P4 (slice 2 / #827 S4+S7 — the `size_tier:small`
compressed-lane row in `risk-tiers.md`'s per-tier table + the expanders'
fail-closed re-route sentence + the size-tier consumer row), P5 (slice 2 / #827
S5 — the compressed template variant: the fenced `compressed-lane@1` grammar
block in `docs/features/_TEMPLATE/SPEC.md` + its export twin
`template/docs/features/_TEMPLATE/SPEC.md`, the `compressed` shape in the schema
package's `UNIT_DOC_SECTION_SHAPES`, `DOC_SHAPE_FORMAT_ALIASES` mapping it to
`unit-doc@2` per D2a, and the fold's `.changeset/972-review-composition-economy-fold.md`
release intent) landed. Red → green evidence in the unit doc Log (E8–E12,
P5–P9). Obligations O1–O6 and O8 set `verified` (O7, O9–O16 open). P6–P11
unexecuted.
Evidence: `docs/features/972-review-composition-economy-fold/SPEC.md` · its
`## Log` `E` lines (E8–E12), never copied here
Gaps: P6–P11 phases unexecuted (P6 next — the `ceremony-profile@1` slot the
compressed pieces map to in the schema package, S6), then leg-12 coherence
review, then close-out ladder (receipt stage). The compressed shape derives
`unit-doc@2` (no new format) so `unit-doc provenance`/`verify` accept a
compressed doc; a `.changeset/` intent file for the fold now satisfies
`version-parity-gate --content`. Pre-existing red at this head (not caused by
this leg): `packages/agentic-workflow/test/check-skill-context.test.mjs` fails
on `docs/workflow/GATE_INVENTORY.md: lines 237 > 207` because P3 grew that file
against its unchanged `linesMax`/`estimateMax` in
`docs/workflow/SKILL_CONTEXT_BUDGETS.json` — its `documents` section is a
recorded hand edit (re-base it, or the gate blocks the local-gate at P10).
Checks (at this head): `bun test packages/agentic-workflow/test/compressed-lane-template.test.mjs`
· 6 pass / 0 fail · `packages/agentic-workflow-schema` `bun run test` 1242 pass
/ 0 fail · `provenance` + `verify` + `settled-carrier` 49 pass / 0 fail ·
`scaffold-parity` 17 · `spec-by-reference` 17 · `scaffold-contract` 18 ·
`doc-discipline` (`docs-language`) 21 · `skill-lint` 28 · `normative-drift` 24 ·
`vocabulary-parity` 38 · `retention-declaration` 6 · `lane-era-lineage` 42 ·
`doc-retention` 12 · `ledger-ownership` 15 · `residual-classify` 27 ·
`unit-route` 68 · `ceremony-unit-plan` 18 · `review-topology` +
`inviolable-rules` 32 — all pass, 0 fail · `skill-context --routes --json`
`failures: []` · `phase-lint` PASS (11 phases, fingerprint `739b88fc…`
unchanged) · `unit-doc validate` ok:true · `red-first` PASS (44 pairs, 0
findings) · `docs-generate --check` PASS · `version-parity-gate --content
--base d1e77a16c` PASS (changeset route).
Review: pending
Blockers: none
