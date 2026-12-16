## 2026-12-16T05:00:59Z — main — headless local run local-journal-carrier-workflow-run by gtrabanco
- **Commits:** 0
- **Files:** —
- **Summary:** journal-carrier PR-trigger failure fixed: the weekly batch PR (GITHUB_TOKEN-created, no JOURNAL_PR_TOKEN secret) never fired a pull_request run — replaced with a workflow_run follower on journal-aggregate (base context, success-gated, checks out workflow_run.head_sha) and the aggregation receipt teed into GITHUB_STEP_SUMMARY. Red-first on tests/journal-carrier-ci.test.mjs (CI-1/CI-6 red at b343ab052, green at 56575a3ce); unit doc docs/fix/local-journal-carrier-workflow-run; local gate PASS 19 steps
