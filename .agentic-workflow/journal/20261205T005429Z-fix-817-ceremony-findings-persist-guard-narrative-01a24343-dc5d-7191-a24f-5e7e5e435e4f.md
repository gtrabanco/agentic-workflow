## 2026-12-05T00:54:29Z — fix/817-ceremony-findings-persist-guard — narrative
- **Commits:** 14 (`a34a08e3…16290bd1`)
- **Files:** 15 files
- **Summary:** Run audit-pr merge gate on PR #841, repair the index-document test on owner order, integrate origin/main (merge), fix the findings-corpus conflict by measuring the merged tree, update PR body, and push through documented gate escape hatch
- **Decisions:** The #843 test repair goes into PR #841, not a new unit — owner's explicit instruction (23:14). Issue #843 tracks the systemic half (test-impact: empty for prose-only suites).
Minimal regex fix only: /\d+/ → /^(\d+)$/ — bare-number fallback had no capture group but read match[1]. IR3: expectation untouched, no widening assertion, no narrowing input.
Findings-corpus conflict resolved by measuring the merged tree, not picking a side: bun scripts/findings-corpus.mjs reports findings 1200 (main's unit-816 rows), reviewMarks 212 (816 R1+R2 and branch R1), legacyLedgers 56, foldAnnotated 229, units 317.
Five consecutive local gate failures, all unrelated to this unit's change. Documented escape hatch AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1 used as the gate itself requires.
PR body updated via gh API REST (GraphQL blocked by classic Projects). Closes #817 + #843, all five gate attempts documented, merged head verified.
No rebase or force-push: origin/main merged with single merge commit (no rebase, no force, linear history otherwise preserved). PR back to MERGEABLE/CLEAN.
- **Next:** 1) Run /audit-pr on PR #841 — the REVIEW-PASS at 5950eb19 is stale over origin/main, so review-change routes. 2) Flip docs/ROADMAP.md:270 row 817 to done · [#841] for traceability. 3) Merge PR #841 when audit gates green.
