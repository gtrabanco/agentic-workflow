# Baton — 1161-ceremony-carriers-fold

State: Active
Legs: 6 → 7
Phase: P7
Location: branch `feat/1161-ceremony-carriers-fold` @ c19575a95
Progress: P1–P6 landed. P6 (docs carriers, `b250a7096` + evidence `c19575a95`) documented the slices' emitted shapes: the crate README's `relay` row now carries the check readbacks (`reality:`/`claim:`/`lease:`) and the budget advisory (`advisory: manifest-missing`, seeded default 1200 est / 120 lines, a broken manifest keeps its typed refusal) plus the calibrated ceiling, with a new `### The baton's carrier shapes — the slices #1161 lands` section naming the dual-shape dispatch cursor (S1), the wrapped `Review:` normalization (S4a), the checkout lease `Claims:`/`relay.leaseTtl` (S5) and the calibrated handover budget (S4b); `skills/unit-lane/references/RELAY.md` gained the wrapped-`Review:` reading (the `relay-closeout@1` receipt row + its rule list) and the handover-ceiling check row; the ROADMAP `## Fixes` cell moved `planned → in-progress` through the `roadmap fixrow` writer (CAS revision `5f1ac5cd` → `103949ab`) and `docs-generate` re-projected `docs/generated/units.md`; three distributable-prose `#1161` forge citations the S1/S5 slices left in RELAY.md were removed (`skill-lint` PASS, 0 findings).
Evidence: `docs/fix/1161-ceremony-carriers-fold/SPEC.md` · its `## Log` E14/P6 rows, never copied here
Gaps: P7 verification (the five acceptance repros (a)–(e) green at the head, crate `typecheck`, root suite) unexecuted; then the coherence-review leg (push, PR with `Closes #1161`, receipt current at the PR head, `runner relay check` PASS); then Complete through the receipt boundary
Checks: `bun scripts/skill-lint.ts` PASS (0 findings) · relay family 160 pass across 8 files · docs-generate + normative-drift + unit-doc-contract 35 pass · `docs-generate --check` PASS · `skill-context --documents` PASS · `skill-context` PASS (40 skills) · `phase-lint docs/fix/1161-ceremony-carriers-fold/SPEC.md` PASS · crate `typecheck` exit 0 (474 files) · root `tests/` suite: two pre-existing failures reproduced without the P6 edits (`tests/bench-aot.test.ts` js-arm smoke contract id, `tests/local-gate.test.ts` `--jobs auto` step) — environment/pre-existing
Review: pending
Blockers: none
