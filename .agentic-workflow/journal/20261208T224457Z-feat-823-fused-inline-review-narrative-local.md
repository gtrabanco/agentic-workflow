## 2026-12-08T22:44:57Z — feat/823-fused-inline-review — 823 fused inline review
- **Commits:** 5 (`bec90aae…ef8467bc`)
- **Files:** 16 files
- **Summary:** Cut the unit doc and its ledgers from issue #823, then the tier-driven review session topology: catalog.json's reviewTopology declaration, one reader (ceremony review topology), the review-topology@1 block, and the tier-conditional isolation rule.
- **Decisions:** The owner answered the issue's reserved verify question with verify-isolated (the review-verify pass keeps its own clean session) and chose single-pr delivery; isolated_axes names the published pass name review-verify, not the shorthand verify, because verify is also a published pass name.
- **Next:** P5: ship the changeset, the roadmap row, the projection, the golden-fixture run-log row and the journal entry; then P6 foreground verification and ledger close.
