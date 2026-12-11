## 2026-12-11T21:06:20Z — fix/917-unit-doc-strict-fence-parse — narrative
- **Commits:** 21 (`f3f51ba3…274e98c4`)
- **Files:** 26 files
- **Summary:** Integrate main into fix/917-unit-doc-strict-fence-parse, resolve one merge conflict and the stale generated projection, run the gate, and push.
- **Decisions:** Merged origin/main into the branch (no rebase, per IR2): kept both the #917 validate clause on unit-doc and main's ROADMAP_CHECK_CODES expansion in the README command table; regenerated docs/generated/units.md (the merge driver dropped the #917 unit row, restoring it); invoked the in-tree bin directly instead of bunx @gtrabanco/agentic-workflow@5.0.1 (registry resolution failed in this environment).
- **Next:** Continue fix/917-unit-doc-strict-fence-parse work; the branch is now current with main and the gate is green.
