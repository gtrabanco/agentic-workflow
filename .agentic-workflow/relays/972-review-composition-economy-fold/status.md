# Baton — 972-review-composition-economy-fold

State: Active
Legs: 10 → 11
Phase: P11
Location: branch `feat/972-review-composition-economy-fold` @ 64a31ef53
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
`next.alternatives`), P9 (cross-slice prose + documentation currency), P10
(verification at the unit head — `bun scripts/local-gate.mjs` PASS 23 steps at
`93af828ef`, re-run at the evidence head `30a69b5aa` PASS 23 steps / 508s;
`phase-lint` PASS, fingerprint unchanged; `unit-doc validate` ok:true;
`promise-coherence` PASS 57 checked / 28 skipped; `unit-lineage --stage close`
LINEAGE OK obligations closed 16; `test-budget --base origin/main` `over` 168.04%
justified in `decisions.md` D5; `diff-guard --base origin/main` BREACH 3617/67
recorded exception D6; obligations O13/O14 flipped `verified`) landed. Root
suite at the head: `bun scripts/local-gate.mjs` PASS (23 steps). Evidence in
the unit doc Log (E8–E17, P5–P14). Obligations O1–O16 all `verified`. P11
unexecuted. Branch is 20 commits behind `origin/main` but merges cleanly
(no conflicts; the two shared projection files resolve via the merge drivers —
`docs/ROADMAP.md` union, `docs/generated/units.md` incoming, then
`runner docs-generate`).
Evidence: `docs/features/972-review-composition-economy-fold/SPEC.md` · its
`## Log` `E` lines (E8–E17), never copied here
Gaps: P11 (release settle after the PR exists: `runner roadmap rowUpsert`
status `done · [#N](<pr-url>)`, every other cell preserved, `runner roadmap-settle`
exits 0) — note the PR must exist first, and the PR is opened by the close-out
ladder of the leg-12 coherence review. The leg-12 coherence review then runs
the whole close-out ladder: push the branch, open the PR with `Closes #<issue>`
and the unit doc as verification record, post the `/review-change` receipt at
the PR head, record `Review: receipt current at <40-hex>[ · pr <url>]`, run
`runner relay check 972-review-composition-economy-fold` to PASS before writing
`State: Complete` (and the `gate-receipt run` producer stage). AC3/AC6/AC9
measured halves stay open in `## Future` (after-sample runs, aggregated on
#812's re-measure).
Checks (at this head `64a31ef53`): `bun scripts/local-gate.mjs` PASS (23 steps,
508s at `30a69b5aa`; wall over the 180s budget, slowest suites printed) ·
`unit-doc validate` ok:true · `phase-lint` PASS (11 phases, fingerprint
`739b88fc…` unchanged) · `unit-lineage --stage close` LINEAGE OK (obligations
closed 16) · `promise-coherence` PASS (57 checked / 28 skipped) ·
`log-immutability` PASS (0 violations) · `docs-generate --check` PASS ·
`test-budget --base origin/main` over 168.04% (justified D5) · `diff-guard
--base origin/main` BREACH 3617 lines / 67 files (exception D6)
Review: pending
Blockers: none
