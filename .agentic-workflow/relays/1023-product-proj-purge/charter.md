# Charter — fix/1023-product-proj-purge

Goal: complete issue #1023 — purge every project-particular from the
distributable product prose (the N1 dead href, the N2 monorepo-import digest
recipe, the ~40 N3 dev-tree citations, the 386 N4 bare forge-issue citations),
replace the digest recipe with a runner-owned `unit-doc section-hash` op
red-first, land the forward prose-leak check in the repo-authoring lint
(`scripts/skill-lint.ts`) red-first, and materialize the internal-changeset
convention (rule in `docs/workflow/PACKAGES.md`, shape check in
`scripts/lint-changeset.ts`, detection-only historical companion-row scan).

Unit doc: `docs/fix/1023-product-proj-purge/SPEC.md` — its
`## Acceptance criteria` (AC1–AC6, hashed in the frontmatter `ac-hash:`) is
the finish line. Owner decisions OQ1–OQ6 live in the unit folder's
`decisions.md` and bind every phase. Non-goals: the unit doc's `## Non-goals`
referenced, not restated.

## Audit addendum (owner-approved, 2026-12-26)

Owner asked: run `/audit-pr` on PR #1128 — the merge gate over the whole
delivery — in its own relay leg with the adequate model. Finish line: the
`audit-pr` verdict block posted on the PR by `runner audit-pr-gate comment`
(MERGE-READY, or BLOCKED with ranked evidenced blockers), nothing edited,
refactored or merged by the leg, and the packet back to `State: Complete`
with the verdict recorded in `log.md`.

The audit consumes the current `review-change` receipt at the PR head
(`runner review-receipt verify --pr 1128`) and a `current` + `pass` gate
receipt; it never re-reviews the diff and never merges.
