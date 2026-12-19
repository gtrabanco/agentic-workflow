---
"@gtrabanco/agentic-workflow": patch
---

fix(test-impact): a non-suite file under a test directory is a fixture, never a named suite

`test-impact`'s candidate scan treated any file under a `test/` directory as a
suite candidate (the location convention), so a fixture or helper that mentioned
a changed path was named as an affected suite — and `scripts/local-gate.mjs`
handed that path to `bun test` as a filter, which no runner can execute. The
candidate set now requires an actual test-file naming convention (location
alone no longer qualifies), and local-gate's `applySuiteSelection` /
`suiteStepArgv` drop non-suite paths a targeted verdict names through the same
`isTestFile` predicate. Red-first: the failing cases land in the commit before
this one.
