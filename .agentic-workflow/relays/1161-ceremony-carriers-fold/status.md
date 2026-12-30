# Baton — 1161-ceremony-carriers-fold

State: Active
Legs: 4 → 5
Phase: P5
Location: branch `feat/1161-ceremony-carriers-fold` @ 21a0f1c2d
Progress: P1 (S1) + P2 (S2) + P3 (S3) + P4 (S4a + S4b) landed — P4 made the readers accept the shapes the templates emit: staged-verification's acceptance falls back to `## Specs` when `## Acceptance criteria` is absent (legacy shape still read), the `ac-hash` window is boundary-defined (template ledger sub-sections `### Obligations` / `### Planning evidence` / `### Planning obligations` excluded from the hashed bytes), relay-check normalizes a `Review:` field wrapped onto an indented continuation line, the fix-index reader locates its `Issue`/`Status` columns by the table header (legacy positional read kept as the no-header fallback), `relay budget` degrades a missing manifest to a named `advisory: manifest-missing` graded against the seeded default (1200 est / 120 lines) while a present-but-broken manifest keeps its typed refusal, and `docs/workflow/SKILL_CONTEXT_BUDGETS.json` calibrates `legHandoverEstimateMax` 1200 → 1549 (ceil(1408 × 1.10) over the measured rqe handover); red-first suite green (14 pass).
Evidence: `docs/fix/1161-ceremony-carriers-fold/SPEC.md` · its `## Log` E10/E11/P4 rows, never copied here
Gaps: P5–P7 unexecuted (S5 checkout lease, docs, verification); then coherence-review leg; then Complete through the receipt boundary
Checks: `bun test packages/agentic-workflow/test/readers-accepted-shapes.test.ts` · exit 0 (14 pass) · relay-packet-check 54 pass · relay-cursor-dispatch 10 pass · staged-verification in-process/CLI/consumers 51 pass · unit-route 68 pass · roadmap-check + roadmap-settle + scaffold-contract 77 pass · unit-doc-section-hash + docs-generate + doc.structure + repair-receipt 75 pass · `docs-generate --check` PASS · crate full suite 233 files 4543 tests 4534 pass with the same 9 pre-existing failures recorded in E9 (issue-1156 Fixes-row duplicate, unit-route in-process ×6, envelope row, extensions-off row) · `phase-lint docs/fix/1161-ceremony-carriers-fold/SPEC.md` PASS 7/7 · crate `typecheck` exit 0 (473 files)
Review: pending
Blockers: none
