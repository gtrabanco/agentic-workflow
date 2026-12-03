## 2026-12-03T13:42:04Z — feat/747-model-provenance-unit-doc — narrative
- **Commits:** 20 (`f088c35b…80125bb8`)
- **Files:** 35 files
- **Summary:** Unit 747 (model provenance — created_by tool/model/effort) delivered end-to-end via relay legs from forge issue 747; PR 796 open, awaiting review-change receipt.
- **Decisions:** Owner chose relay legs over inline (dispatched leg 1 through 6 chained autonomously); created_by added as optional key inside doc-provenance@1 (single carrier, matches stamp timing); values as free structural data, no closed vocabulary (non-negotiables 3+4); F1 embed-env degradation pre-existing, recipe recorded in unit doc; .agentic-workflow/hooks annex untracked in fresh worktrees (copy from main checkout)
- **Next:** review-change 747-model-provenance-unit-doc posts the SHA-bound REVIEW-PASS at PR 796; then audit-pr 796 for merge. Owner merges; release stamp owns the train bump.
