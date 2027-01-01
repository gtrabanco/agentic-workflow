# Baton — 1187-unit-doc-setsection-fail-open

State: Active
Legs: 2 → 3
Phase: done
Location: branch `fix/1187-unit-doc-setsection-fail-open` @ `132d655a1` (base `origin/main` = `afef23b07`; worktree `/home/agent/projects/agentic-workflow/.worktrees/fix-1187-unit-doc-setsection-fail-open`)
Progress: P0–P4 done. Leg 1 landed P1 red suite, P2 seam, P3 exit wiring
(`52e31a90c`, `a4955831c`, `3f3e0bf96`, `0b2242e2c`, `b0bced482`). Leg 2 landed
P4 docs (`dd48c27ae`), the release intent (`.changeset/1187-…md`, `b350029a5`),
P4's progress line + ledger repairs (`191a09914`) and the `## Triaged steps`
block the bootstrap had claimed but never pasted (`a73d74d84`); packet record
committed at `132d655a1`.
Implementation is done: **final review is pending** (coherence review leg, the
next leg).
Evidence: `docs/fix/1187-unit-doc-setsection-fail-open/SPEC.md` `## Log` P1–P4,
`planning-obligations.md` OB1–OB7 verified
Gaps: coherence review (the 4-point checklist of RELAY.md §Coherence review) →
close-out ladder (PR with `Closes #1187`, `/review-change` receipt at the PR
head, `relay check` PASS, `State: Complete`). One real residue to judge, not a
blocker for the review: `verify <unit doc>` is clean, `diff-guard` BREACH
1044/15 under the recorded D2 exception.
Checks: `unit-doc.setsection` 10/10 · `edit` 56 · `provenance` 15 ·
`index-document` 11 · `cli.seam` 5 (97 across the five) · typecheck 493 clean ·
`phase-lint` PASS 6/6 (`2e07f73d…`) · `unit-doc validate` ok · `verify` ok ·
`unit-lineage --branch --stage plan` OK · `relay obligations` PASS (open 0) ·
`docs-generate --check` PASS · `lint-changeset` ok ·
`version-parity-gate --content --base origin/main` PASS · `red-first` PASS ·
`structural-sibling-pins` exit 0 · `invocation-drift` PASS · `section-hash
"Acceptance criteria"` = `0ea65243…` (unchanged) · `local-gate` fails only at
`root-suite`/`tests/bench-aot.test.ts` (`--smoke --json` returns no document —
pre-existing at `origin/main`, verified by checking out `origin/main`, not this
unit's surface; re-check with `git checkout origin/main && bun test
tests/bench-aot.test.ts`)
Review: pending — no receipt, no verdict in the doc yet
Blockers: none
