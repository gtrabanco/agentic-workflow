# decisions

| id | date | decision |
|---|---|---|
| D1 | 2026-12-30 | Route: local-minimal (aw-apply). `ceremony tier classify` computed `high` on the CI surface; one-shot disqualified outright (a high answer disqualifies); the owner ordered inline work + PR. The owner is the external verifier. |
| D2 | 2026-12-30 | The `tags: v*` trigger is deleted, not repaired: the train rotates `versions.json` inside the release PR merge (scripts/release.ts `rotateSiteVersions`), which already triggers the main push route. Deleting is IR6's supersede-in-the-change shape. |
| D3 | 2026-12-30 | The PR preview route is deleted, not repaired: the `--branch` flag is invalid on wrangler 4 `deploy` (PE-001) and the owner fixed the shape to "one deploy on main" (S2), so the step dies with its route (IR6). |
| D4 | 2026-12-30 | The stable cut's merge-vs-tag race is closed deterministically by a post-checkout `git fetch origin --tags --force` step, not by trigger ordering assumptions (the release PR merge fires the deploy; the tag push lands seconds later). |
| D5 | 2026-12-30 | The crate-suite red observed at P4 — `index-document.test.ts` "each issue exactly once" over the duplicate `#1156` Fixes row — is a pre-existing defect on `origin/main` (verified on a fresh clone: 2 rows there; the merge commit 29b198c52 combined both copies). Not repaired in this unit: the repair is a writer-owned roadmap edit, the test is correct, and the unit touches no roadmap surface. Filed for the owner's triage in the journal note; the unit's own gates stay green without it. |

<!-- path-protection-records: none — no protected path is modified. -->
