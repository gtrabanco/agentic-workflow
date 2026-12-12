## 2026-12-11T15:43:10Z — feat/929-data-request-authoring-patterns — narrative
- **Commits:** 15 (`402cfaf1…695c02db`)
- **Files:** 12 files
- **Summary:** Ride-along fix on PR #932 (owner directive): corpus-delta-check's off-lineage sweep phantom-counted the base lineage's realized deltas (issue #930). Red-first: b1a4fd615 fixture observes the phantom refusal; bc10efe9f fixes sweepRange to count only deltas realized on the branch's own side of the cut. Suite 43/43, real-repo sweep PASS, pre-push hook unskipped (local-gate PASS, 21 steps, 1510s).
- **Decisions:** Fixed inside PR #932 per owner instruction: no new worktree, no new issue (the finding's issue #930 already existed); the fix rides the delivery PR -- Closes #930 is on the owner merge.
- **Next:** Owner merges PR #932 (closes #929 and, on the body's list, #930).
