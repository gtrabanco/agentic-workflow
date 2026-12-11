## 2026-12-10T22:42:46Z — fix/885-embedding-e2e-ambient-shell — narrative
- **Commits:** 0
- **Files:** —
- **Summary:** Verified fix #885 (embedding e2e ambient-shell isolation) is fully implemented on main: all 9 obligations and 9 ACs hold first-hand under the exact ambient pollution the issue describes. Two index drifts found (roadmap status regression, duplicate #873 rows) and the forge issue remains OPEN.
- **Decisions:** Local inline verification (no review-change/fold per owner protocol). Verified first-hand by running both suites and bun run test:node with all five names actually exported. Scratched base tree (9281884b3) to reproduce the RED failure, then destroyed it.
- **Next:** Owner decision: close #885 on the forge, file a correction for the duplicate #873 rows, or leave both to #921. Worktree is clean and unpushed by design.
