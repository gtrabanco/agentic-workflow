## 2026-12-03T16:37:18Z — feat/794-runner-mapping-discovery — narrative
- **Commits:** 37 (`575ff78c…f2fc7483`)
- **Files:** 25 files
- **Summary:** Relay leg 8 — formal review attempt 2 of 3 at the merged head: ran /review-change cycle 2 in a context that wrote neither F1's repair nor the main integration → REVIEW-FAIL, two fix-now findings (F2: changeset + PR-body docs-currency, F3: obligations O1-O5 still `planned`); record commit c3c10abbc with R2, G18 (review's own producer run), rewritten ## Review carrier, re-measured corpus pin; dispatched leg 9 to fold F2/F3.
- **Decisions:** Producer ordering learned: gate-receipt hashes docs/** so runner gate-receipt run must follow the last document edit; review-receipt emit refuses a head the PR does not report so push first then emit at $(git rev-parse HEAD).
- **Next:** Leg 9 folds F2 + F3 (supersede the changeset and PR-body prose; flip O1-O5 status cells to verified); leg 10 runs review attempt 3 from a non-folding context; then /audit-pr 797 and runner relay closeout 794-runner-mapping-discovery.
