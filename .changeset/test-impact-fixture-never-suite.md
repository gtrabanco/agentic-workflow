---
"@gtrabanco/agentic-workflow": patch
---

fix(test-impact): a data file under a test directory is a fixture, never a named suite

`isTestFile` counted every file under a `test/` directory as a suite candidate
(the location convention for stacks that name tests by place), so a JSON corpus
fixture under `test/fixtures/` that mentioned a changed path was named as an
affected suite. The gate then handed that fixture to `bun test` as a filter,
which no runner can execute — the crate step exited 1 and the push gate refused
the range. Data and config formats (`.json`, `.yaml`, …) now guard the
candidate set: no runner executes them, so the suite list only ever names
files a runner can execute. Red-first: the failing cases land in the commit
before this one.