# Charter — 1169-test-budget-progressive-coverage-seam

Goal: the coverage measurement follows the diff (one-surface diff → one live
surface + the named baseline citation from `scripts/coverage-baseline.json`; a
multi-surface diff falls back to the full-tree measurement, fail-closed), the 14
in-process seam suites share one helper under `packages/agentic-workflow/test/`
with every case count and assertion unchanged, and `test-obligation-tags
--estate` gains the `happy-path-only` standard (fired, adjudicated — never
auto-deletion) with a scratch-fixture proof and one real adjudication.

The plan and the finish line live in the unit doc:
`docs/features/1169-test-budget-progressive-coverage-seam/SPEC.md` — its frozen
`## Acceptance criteria` section (AC1–AC6) is the finish line, hashed at triage
(`ac-hash: 6e6c86d8…`). The boundaries and the levers' costs live in the unit
doc's `## Non-goals` and `## Future` sections; this charter restates none of
them.

One voice rule (issue #1169 § Lever 2): no assertion in the 14 suites changes —
`IR3-test-immutability`; the zero-case-count rule is AC2's evidence, checked
with a count inventory, not inferred from a green run.

The unit runs as Relay legs (6 execution phases P1–P6 + one coherence-review
leg) under the packet discipline of `skills/unit-lane/references/RELAY.md`; the
last leg owns the receipt boundary duty (push, PR with `Closes #1169`, the
`/review-change` receipt at the PR head, `relay check` PASS) before `State:
Complete`.
