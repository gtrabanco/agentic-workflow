## 2026-12-17T17:19:35Z — fix/1036-root-gate-loaded-box-timeouts — narrative
- **Commits:** 5 (`bc2046fa…ef05cc9b`)
- **Files:** 7 files
- **Summary:** Applied issue #1036 through the owner's local minimal workflow: root-gate suites that cross a declared wall-clock or per-test bound under pool load are classified and re-run alone once with the same bounds after the pool drains, so a standalone-green suite counts PASS while assertion failures, deterministic timeouts, memory-cap kills and bail kills keep their existing verdicts. PR #1039 opened with Closes #1036; the roadmap Fixes row settled to done · [#1039] through the writer.
- **Decisions:** Kept scripts/test-timeout-allowlist.json untouched (no bound widened); retry is timeout-only (external SUITE TIMEOUT and bun/node per-test timeout lines) and one attempt, solo after the pool; docs updated in docs/workflow/TEST_ECONOMY.md; roadmap Fixes row written and settled through the writer; no review-change/audit-pr/fold cycle ran under the owner's local mode.
- **Next:** Merge PR #1039 (Closes #1036); the owner is the external verifier. Gate green at 41a918b37 (offline, 19 steps).
- **Supersedes:** 20261217T162923Z-fix-1036-root-gate-loaded-box-timeouts-narrative-01a284c6-be43-7066-9703-1cc0b8801042.md
