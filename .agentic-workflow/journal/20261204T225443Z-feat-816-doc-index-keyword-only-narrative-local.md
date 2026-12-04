## 2026-12-04T22:54:43Z — feat/816-doc-index-keyword-only — narrative
- **Commits:** 18 (`8693977a…1de9906a`)
- **Files:** 18 files
- **Summary:** Landed the sibling review's 3 findings (F1–F3: gate-receipt, pre-execution lineage, roadmap traceability) in 816's unit doc and re-pinned the findings-corpus exact-equal count to the tree's new measurement (findings 1197→1200, units ≥172→173, reviewMarks 211), committing and pushing.
- **Decisions:** The sibling-review findings F1 (gate-receipt producer must run at merge head), F2 (pre-execution obligation ledger), and F3 (roadmap row 816 to done) are real blockers in the unit's ## Findings table — committing them is the only way to keep the tree honest, and the findings-corpus pin must move or the gate breaks.
- **Next:** Run /review-change 816-doc-index-keyword-only again so the cycle-3 review sees F1–F3 as already committed, then re-push the branch and re-run /audit-pr.
