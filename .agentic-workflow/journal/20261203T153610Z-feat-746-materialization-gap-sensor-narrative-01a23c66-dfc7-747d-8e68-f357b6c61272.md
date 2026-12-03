## 2026-12-03T15:36:10Z — feat/746-materialization-gap-sensor — narrative
- **Commits:** 37 (`314cd7a8…42c7d893`)
- **Files:** 33 files
- **Summary:** Merge origin/main into feat/746-materialization-gap-sensor — resolve findings-corpus snapshot conflict, re-pin the merged tree's measured values, commit and push to clear PR #795 state
- **Decisions:** Conflict was the findings-corpus test pin: each parent re-pinned its own head, so neither parent's count matched the merged tree. Resolved by keeping both parents' re-pin records, adding an integration paragraph, and pinning values measured on the merged tree with bun scripts/findings-corpus.mjs (findings 1197, reviewMarks 203, legacyLedgers 56, foldAnnotated 229). The docs/generated projection was re-emitted by the merge driver. The gate only passes with embeddings env vars unset — a pre-existing suite defect that reproduces on main at 80f43f22e, not caused by this merge. One foreign worktree (.worktrees/feat-799) blocked the pre-push hook's worktree-guard.
- **Next:** Push the branch (done — cddabe97c..42c7d893a). PR #795 back to MERGEABLE. The owner can merge it. After merge: check that PR #795 merges cleanly; the unit is done.
