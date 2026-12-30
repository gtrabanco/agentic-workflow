---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/pi-agentic-workflow": patch
---

docs(roadmap): dedupe the duplicate #1156 Fixes row the PR-#1171 merge left on main

A merge residue left `docs/ROADMAP.md`'s `## Fixes` table with two rows for
issue #1156 (one per parent of the branch-into-main merge at `d335c8889`),
which the crate's one-row-per-issue pin (`index-document.test.ts`) answers red
on every checkout at/after `e1997d4b7` — and the publish cut failed on it
(`Gate the cut's packages (never publish red)`, run 52681720203, exit 1:
`duplicate Fixes rows (issue keys): 1156`). The duplicate leaves through the
`section` writer's exact-line splice (the writer keeps the issue's fuller
matched-intake row), no test is weakened (IR3), and the pin goes green with
the row registry's facts unchanged.
