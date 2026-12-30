# decisions

| id | date | decision |
|---|---|---|
| D1 | 2026-12-30 | Route: local-minimal (aw-apply). `ceremony tier classify` computed `high` on the CI surface; one-shot disqualified outright (a high answer disqualifies); the owner ordered inline work + PR. The owner is the external verifier. |
| D2 | 2026-12-30 | The `tags: v*` trigger is deleted, not repaired: the train rotates `versions.json` inside the release PR merge (scripts/release.ts `rotateSiteVersions`), which already triggers the main push route. Deleting is IR6's supersede-in-the-change shape. |
| D3 | 2026-12-30 | The PR preview route is deleted, not repaired: the `--branch` flag is invalid on wrangler 4 `deploy` (PE-001) and the owner fixed the shape to "one deploy on main" (S2), so the step dies with its route (IR6). |
| D4 | 2026-12-30 | The stable cut's merge-vs-tag race is closed deterministically by a post-checkout `git fetch origin --tags --force` step, not by trigger ordering assumptions (the release PR merge fires the deploy; the tag push lands seconds later). |
| D5 | 2026-12-30 | The crate-suite red observed at P4 — `index-document.test.ts` "each issue exactly once" over the duplicate `#1156` Fixes row — is a pre-existing defect on `origin/main` (verified on a fresh clone: 2 rows there; the merge commit 29b198c52 combined both copies). Owner decision (ask f077e860): dedupe **in this PR** — the redundant second row was removed and the first row re-spelled with its link-filled Notes cell through the table's own writers (`fixRowRemove` + `fixRowUpsert`, fixture-proven first); the collision risk with the parallel repair session (issue #1173, `docs/fix/1173-duplicate-fixes-row-1156/`) is accepted by the owner — its planned edit collapses to zero-diff on the row after rebase. The test was never touched (IR3). |

<!-- path-protection-records: none — no protected path is modified. -->
