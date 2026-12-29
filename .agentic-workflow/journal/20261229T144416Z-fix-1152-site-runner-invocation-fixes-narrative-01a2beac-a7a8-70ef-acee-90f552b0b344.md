## 2026-12-29T14:44:16Z — fix/1152-site-runner-invocation-fixes — narrative
- **Commits:** 26 (`58c4b929…1a2e8d2f`)
- **Files:** 37 files
- **Summary:** Diagnosed the failing git push: app/site dist absent plus a build-blocking rehype vfile bug (87deff4dd, fixed), unit 1152 already complete on PR #1155, box-load timeouts (load 14-21) all green solo. Push completed: gate PASS 21 steps in 592s, PR #1155 head 4bf25a391 (forge-verified OPEN).
- **Decisions:** Option B per the owner: complete unit 1152 through its own PR branch — the main-side rebase leftovers were a second-copy hazard, nothing on main rewritten. Rehype fix landed on the PR branch (same apps/site surface). Playwright system libs installed by the owner; no browserless mermaid strategy exists today.
- **Next:** Run /audit-pr on PR #1155; owner verdict closes 1152. Parallel sessions own feat-1138 and fix-1149 — coordinate before touching their worktrees.
- **Supersedes:** 20261229T144155Z-fix-1152-site-runner-invocation-fixes-narrative-01a2beac-a7a8-70ef-acee-90f552b0b344.md
