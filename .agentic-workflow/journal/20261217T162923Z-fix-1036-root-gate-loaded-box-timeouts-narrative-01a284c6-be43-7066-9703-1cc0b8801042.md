## 2026-12-17T16:29:23Z — fix/1036-root-gate-loaded-box-timeouts — narrative
- **Commits:** 4 (`bc2046fa…41a918b3`)
- **Files:** 6 files
- **Summary:** Applied issue #1036 through the owner's local minimal workflow: root-gate suites that cross a declared wall-clock or per-test bound under pool load are classified and re-run alone once with the same bounds after the pool drains, so a standalone-green suite counts PASS while assertion failures, deterministic timeouts, memory-cap kills and bail kills keep their existing verdicts.
- **Decisions:** Kept scripts/test-timeout-allowlist.json untouched (no bound widened); retry is timeout-only (external SUITE TIMEOUT and bun/node per-test timeout lines) and one attempt, solo after the pool; docs updated in docs/workflow/TEST_ECONOMY.md; roadmap Fixes row written through the writer; no review-change/audit-pr/fold cycle ran under the owner's local mode.
- **Next:** Owner is the external verifier: review the diff and issue the verdict; final head after this fragment is docs-only over the green deterministic gate at 41a918b37 (19 steps offline, exit 0).
