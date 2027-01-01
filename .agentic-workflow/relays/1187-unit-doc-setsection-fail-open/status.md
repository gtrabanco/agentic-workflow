# Baton — 1187-unit-doc-setsection-fail-open

State: Active
Legs: 1 → 2
Phase: P4
Location: branch `fix/1187-unit-doc-setsection-fail-open` @ `b0bced482` (base `origin/main` = `afef23b07`; worktree `/home/agent/projects/agentic-workflow/.worktrees/fix-1187-unit-doc-setsection-fail-open`)
Progress: P0 cut, P1 red suite, P2 seam, P3 exit wiring done — committed:
`52e31a90c` (P2 red suite), `a4955831c` (fixture correction), `3f3e0bf96` (P2 seam
in `src/edit/UnitDoc.ts`), `0b2242e2c` (P3 exit wiring in
`bin/agentic-workflow.ts`), `b0bced482` (P1-P3 progress lines + obligations
verified). The both-face suite is green (10/10); `edit.test.ts` 56, `provenance`
15, `unit-doc-section-hash` 5, `cli.seam` 5, `index-document` 11,
`obligations-invocation` 10 all green; typecheck clean; `phase-lint` PASS 6/6
(fingerprint `2e07f73d…`); `unit-doc validate` ok; `test-obligation-tags` PASS;
`red-first` PASS; diff-guard BREACH 912/11 (D2 exception stands — real count,
nothing shrunk).
Evidence: `docs/fix/1187-unit-doc-setsection-fail-open/SPEC.md` `## Log` P1–P3 + E5,
`planning-obligations.md` OB1–OB6 verified
Gaps: P4 (docs rows in `packages/agentic-workflow/README.md` + `docs/workflow/LANE_FLOW.md`;
`docs-generate --check`) → P5 (close-out ladder: in-doc review verdict,
`decisions.md` resolved, the `.changeset/1187-…md` `ChangesetRow`,
`version-parity-gate --content`, `lint-changeset`) → coherence-review leg →
Complete + push branch + PR `Closes #1187` + `/review-change` receipt at the PR
head + `relay check 1187-unit-doc-setsection-fail-open` PASS.
Checks: the local gate fails only at `version-parity-content` (the missing
`.changeset/*.md` release intent — P5's job) plus the site-doctor/site-links
`apps/site/dist` absence (pre-existing, not this unit's surface).
Review: none yet (coherence review leg pending)
Blockers: none
