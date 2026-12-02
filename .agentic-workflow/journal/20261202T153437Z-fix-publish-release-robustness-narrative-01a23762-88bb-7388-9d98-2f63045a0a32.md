## 2026-12-02T15:34:37Z — fix/publish-release-robustness — narrative
- **Commits:** 0
- **Files:** —
- **Summary:** Create worktree fix-783 for issue #783: fix journal-aggregate refusing W49 batch (2 fragments missing trailing newlines)
- **Decisions:** IR8 worktree-namespace: use .worktrees/flat-name layout, never .git/worktrees/. Fix A: repair data by adding trailing newlines to the two malformed fragments. Fix D: add CI workflow to run journal aggregate --check on PRs touching .agentic-workflow/journal/**.
- **Next:** Work on fix/783-journal-fragments-trailing-newline: add trailing newlines to the two malformed fragments (20261201T195334Z-main-narrative-01a224cd and 20261201T195339Z-main-narrative-01a22d1c), verify with journal aggregate --check, then add CI coverage for fragment shape validation.
