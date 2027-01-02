# Baton — fix/1189-unit-doc-fix-layout-ops

State: Active
Legs: 1 → 2
Phase: P5
Location: branch `fix/1189-unit-doc-fix-layout-ops` @ 66c8a7815 (base
`origin/main` = d0423cdfb; worktree
`/home/agent/projects/agentic-workflow/.worktrees/fix-1189-unit-doc-fix-layout-ops`)
Progress: P1–P4 landed; P5's in-doc half landed (obligations verified, E2/E4/E5
lines, changeset, ac-hash). What shipped this leg:
red-first suite `6ba1c26be` (two-home cases), seam `7c980fa5b` (the four write
arms resolve through `resolveUnitDoc`; `create` resolves a fix-tree-only slug),
exit pins + readback `f864f612b`, docs `e3bb0f9ea`, close-out in-doc
`66c8a7815`.
Seam: relay legs (owner answer, ask 36bb1f2a, 2027-01-02) — recorded in the
packet's log as the L0 approval.
Evidence: docs/fix/1189-unit-doc-fix-layout-ops/SPEC.md `## Log` E2/E4/E5,
`planning-obligations.md` OB1–OB5 verified + 1 n/a.
Gaps (finish line 3–5): the coherence/final review verdict in-doc
(`REVIEW-VERDICT`), then the close-out ladder — push the branch, open the PR
against `main` with `Closes #1189` and the unit doc as the verification record,
post the SHA-bound `review-change` receipt at the PR head, grey the `## Fixes`
roadmap row to `done · [#<PR>]`, `relay check` PASS, `State: Complete`.
Checks (all at 66c8a7815): `unit-doc 1189-unit-doc-fix-layout-ops validate`
`{"ok":true,"violations":[]}`; `phase-lint` PASS 6/6 (fingerprint 0549bb4360…);
`bun test` unit-doc.setsection 18/18 · unit-doc-section-hash · provenance ·
edit 94/94; `typecheck` clean (493 files); crate gate exit 0; `docs-generate
--check` PASS; `relay obligations` PASS (0 open); `lint-changeset` ok;
`version-parity-gate --content` PASS; `red-first` PASS; `test-obligation-tags`
PASS; `scaffold-contract authoring` state `match`.
Pre-existing at origin/main (report-only, not caused): `normative-drift` reads
README's 40-skill count against the 41-skill tree; `cli.seam`+`cli.surface`
together show 1 ordering failure.
Review: final review pending — attempt 1 not yet run (fresh-context leg 2).
Blockers: none.
