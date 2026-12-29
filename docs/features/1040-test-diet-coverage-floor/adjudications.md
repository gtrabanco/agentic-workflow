# Adjudications — 1040-test-diet-coverage-floor

Every standard `test-obligation-tags --estate` fires is a measurement; the ruling
on it is this file. One row per fired standard, in the emitter's own row shape:

```text
adjudication@1
suite | standard | what was read | verdict
```

Read at head `ff18a913f` (2026-12-29) with:

```text
bun packages/agentic-workflow/bin/agentic-workflow.ts test-obligation-tags --root . --estate --adjudications docs/features/1040-test-diet-coverage-floor/adjudications.md
```

The detector compares the **declared** obligation set on an identical protected
surface. That is coarser than the assertions: two suites can declare
`contract,failure-path` on one module and assert entirely different behaviour.
Each row was read before it was ruled on, which is what
`skills/unit-lane/references/TESTS.md` § Deletion authority requires — the same
reading #598's sweep performed for the same clusters. Case-level
`obligation-duplicate` rows the reading did confirm were persisted as
`fix-now (delete)` findings and folded in F10–F14.

suite | standard | what was read | verdict
packages/agentic-workflow/test/docs-generate.test.ts | obligation-duplicate | 28 cases spawning the docs-generate CLI end to end (check exits, roadmap sync, retired-page removal) beside docs-generate-inprocess.test.ts's module-level driver: the spawned suite keeps the process boundary the in-process run cannot see. Only its repeated discovery/degradation tail was a true duplicate and was deleted with F11 | keep
packages/agentic-workflow/test/path-protection.test.ts | obligation-duplicate | 24 path-guard cases (clean tree, protected modification, justification records, committed ranges, glob bounds). path-policy.strict-pairing.test.ts's 5 cases assert the strict fence reader's unterminated and nested-opener refusals — a different behaviour on the same module | keep
packages/agentic-workflow/test/pre-execution-wording-only-manifest.test.ts | obligation-duplicate | ATTACK / NEGATIVE / CONTROL over a rewritten ACCEPTANCE.md and the manifest that must refuse to certify it. index-document.test.ts asserts the index document's sections, stub and two parsers — a different behaviour on the same module | keep
packages/agentic-workflow/test/relay-packet-home.test.ts | obligation-duplicate | the product-owned packet root contract and the shipped-prose sweep that no product surface cites a host path. relay-packet-check.test.ts asserts the packet check, budget, tiers and closeout — a different behaviour on the same module | keep
packages/agentic-workflow/test/relay-packet.test.ts | obligation-duplicate | tier resolution refusals and issue-1136's model-discipline advisory are unique to this suite; its three check cases that repeated relay-packet-check.test.ts were deleted with F14 | keep
packages/agentic-workflow/test/staged-verification.test.ts | obligation-duplicate | 17 cases driving the staged-verification CLI (plan freeze, fast/full run, verify exits and stale bindings) against staged-verification-inprocess.test.ts's reader and driver seam: the spawned suite keeps the process boundary and exit contract, the in-process suite the module bodies — different behaviours | keep
packages/agentic-workflow/test/unit-route.test.ts | obligation-duplicate | the route table's decisions (replan, terminal, decision, plan owner, product hand-off, #308 shapes). lane-era-lineage.test.ts asserts the lane-era plan snapshot, the legacy acceptance manifest and the closure gate — a different behaviour on the same module | keep
packages/agentic-workflow/test/workflow-status-compact.test.ts | obligation-duplicate | the compact envelope: memo fingerprinting, the merged-row drop, the byte-identical repeat. next-recommendations.test.ts asserts the hand-off wording rules (complete ids, no ellipsis, review-before-fold) — a different behaviour on the same module | keep
tests/local-gate.test.ts | obligation-duplicate | 95 top-level cases over scripts/local-gate.ts: the step table, the env scrubbing, the hook body, the refusals. tests/dependency-gate.test.ts asserts the dependency receipt's fingerprint and its invalidation matrix — a different behaviour on the same module | keep
