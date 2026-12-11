## 2026-12-11T14:14:09Z — feat/929-data-request-authoring-patterns — narrative
- **Commits:** 9 (`402cfaf1…21a90b49`)
- **Files:** 9 files
- **Summary:** Correction batch 1 on unit 929 (external-verify B1): roadmap row settled through the writer (CAS af07aa97→a98a3cc8), projection re-rendered, receipt persisted as external-verify.md, E10 recorded. Blockers-only recheck green: roadmap-settle PASS 0 violations, roadmap-check PASS, docs-generate --check PASS, roadmap-settle.test.mjs 10/10, the four reader suites 80/80, budgets PASS.
- **Decisions:** Row settle used the crate writer with --expect CAS, never a hand edit (precedent feature 770 E20 / 5101a7e3c); writer arg order noted: writes take <table-path> <op>, reads take read <table-path>.
- **Next:** Owner re-verifies (delta verdict: blockers only) and merges PR #932; the gate's full offline subset runs on push.
