---
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/agentic-workflow-schema": minor
"@gtrabanco/pi-agentic-workflow": minor
---

feat(1040): the coverage-diet vocabulary and the two fail-closed refusals

`COVERAGE_EXEMPTION_GROUNDS` joins `packages/agentic-workflow-schema/src/vocabularies.ts` as the closed, sorted, frozen set an exemption may cite before a surface under the 80% line floor passes (`dead-surface` | `defensive-branch` | `generated` | `platform-unreachable` | `recorded-decision`); `COVERAGE_VERDICT_FIELDS` publishes the per-surface coverage-verdict field names one receipt row carries (`surface`, `lines`, `floor`, `ideal`, `state`, `exemption`), consumed from this one home rather than a second literal. `GATE_REJECTION_TYPES` gains `coverage-under-floor` and `exemption-ungrounded`, and POLICY.md §8's `gate-rejection-vocabulary@1` restatement plus `skills/unit-lane/references/TESTS.md`'s `coverage-diet@1` grammar block (carrying the two `GATE REJECTION — <type>` traces) move with it — `rendered-facts@1` recomputes the set and refuses an omission. The `normative-surfaces@1` inventory gains `coverage-exemption-ground` (schema-export) and `coverage-diet-grammar` (fenced); AGENTS.md's ceilings and `machineLines` re-pin to the measured 870 / 268 / 19,150.

The crate's `runner test-budget` gains the coverage diet: `parseLcov`, `coverageRows`, `validateCoverageExemptions` (the exemption carrier `packages/<pkg>/coverage-exemptions.json`, the two fail-closed refusals), `composeReceipt` (one `test-budget@1` receipt carrying the ratio verdict and the per-surface coverage rows) and the `--check --coverage <lcov> [--cwd <dir>]` mode (clean 0 / violated 1); the local gate's new `test-economy-diet` step measures the host surfaces and runs `runner test-budget --check` in the full gate (the pre-push offline subset skips it).
