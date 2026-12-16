---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/agentic-workflow-schema": patch
"@gtrabanco/pi-agentic-workflow": patch
"@gtrabanco/pi-nan-agentic-workflow": patch
---

fix(tests): repair main's red gate blocking publish and fold the test-economy levers (issue #1008)

The publish blocker is repaired at its owners: the docs-generate annex-unit
convention keeps `905b-…` out of its parent's NN row derivation so the
committed generated projection is current again, roadmap row 974 is settled
to its merged PR through the roadmap writer, the stale projection-manifest
digest is rebound, and the 5.0.3 train's missing package changelog sections
and unit-doc template stamps are restored.

The test-economy program lands beside it: the CLI bin exports an in-process
`run(argv, io)` seam with lazy per-subcommand imports, the local gate narrows
targeted pushes to the selected suite set (fail-closed on unmatched/refused
paths), the node fallback runs a declared portability subset instead of the
whole corpus twice, concurrent execution is enabled only for audited suites,
the worker cap rises to six, and the three TS packages are type-checked with
`bun check`.
