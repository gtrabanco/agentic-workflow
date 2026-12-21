## 2026-12-19T02:19:02Z — fix/1057-test-impact-fixture-selection — narrative
- **Commits:** 5 (`e5330b6f…8bf468f7`)
- **Files:** 8 files
- **Summary:** Applied issue #1057 local-minimal in .mjs: test-impact candidate/suite selection now requires actual test-file naming instead of location under test/, and local-gate applySuiteSelection/suiteStepArgv reuse isTestFile to drop non-suite paths before composing suite argv. Red cases landed first in test-impact.test.mjs and local-gate.test.mjs; original JSON reproducer was already covered by c9e788825, so the unit closes the remaining code-fixture shape.
- **Decisions:** Local-minimal route (owner-ordered; risk tier standard). Kept the change in .mjs only per hard limit; #1045 owns the TypeScript conversion. Reused one isTestFile predicate instead of a second regex (IR11). Reconciled the Fixes row slug through ceremony roadmap row-upsert with CAS; projection emitted via docs-generate.
- **Next:** Owner external verification of the local-minimal diff (commits e5330b6f3..8bf468f73 plus this journal fragment). Open the PR closing #1057 and settle the roadmap row when the verification passes.
