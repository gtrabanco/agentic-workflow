## 2026-12-08T02:17:32Z — fix/834-intent-only-smell — narrative
- **Commits:** 20 (`48905fec…d734863f`)
- **Files:** 22 files
- **Summary:** Final PR review and fold of fix/834-intent-only-smell (PR #878). Ran /review-change as the final PR review: five isolated subagent passes (code, security, verify, brand, perf) found 5 confirmed fix-now rows. Fold repaired them in three IR4-compliant commits — F1+F3+F4 (count supersede + admit disclosure + control-byte sink), F5's regression case, and F2+F5 (@returns + comparator). Gate blocked on pre-existing doc.query/doc.hybrid failure that reproduces at origin/main.
