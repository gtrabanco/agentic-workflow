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
