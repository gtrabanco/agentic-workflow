# Baton — 444-decision-substrate

State: Complete
Legs: 7 → 7
Phase: done
Location: branch `feat/444-decision-substrate` @ `310324ce8` · PR https://github.com/gtrabanco/agentic-workflow/pull/1123
Progress: P1–P9 landed (legs 1–7). Leg 7 closed P9 and the coherence review: branch pushed, PR #1123 opened with `Closes #444` and the unit doc as the verification record, roadmap row 444 settled to `done · [#1123](https://github.com/gtrabanco/agentic-workflow/pull/1123)` via `runner roadmap rowUpsert` + `docs-generate` re-emit; the coherence review ran at the head — cycle 1 persisted five fix-now findings (F1–F5), the fold fixed all five (4 code + 1 docs/ac-hash), cycle 2 delta re-review PASSED with no new findings, the gate is `pass` and current, and the REVIEW-PASS receipt is posted and current at the PR head `310324ce8`.
Evidence: `docs/features/444-decision-substrate/SPEC.md` · its `## Log` (E7–E23, G1, R1, F1–F5) · `decisions.md` · `planning-obligations.md` (15/15 verified)
Review: receipt current at 310324ce8361e5702fd38d8b04a79fd0a8a048f2 · pr https://github.com/gtrabanco/agentic-workflow/pull/1123
Gaps: none — the unit doc's acceptance criteria are all demonstrated at the head; the relay's finish line is met.
Checks: gate receipt `pass` at HEAD `310324ce8` (21 steps, `gate-receipt verify` current); `review-receipt verify --pr 1123` current; `corpus-delta-check --check` PASS; `scaffold-contract` ACCEPTANCE MATCH · SCAFFOLD OK (ac-hash `668b8441…`); `unit-doc validate` ok; `phase-lint` PASS; `relay check 444-decision-substrate` PASS.
Blockers: none

## Notes for the successor

The relay goal is reached: PR #1123 is open and awaits the owner's merge. The only
remaining duties are the owner's (review the PR, merge it, apply the labels). No
relay leg is dispatched from here.

Pre-existing defects found and deliberately NOT repaired (recorded in
`docs/features/444-decision-substrate/decisions.md`):

- single-process `bun test packages/agentic-workflow/test/` leaves 2 failures from a
  `cli.seam.test.ts` registry leak (green per-file, the way the gate runs it);
- the compiled runner binary's `gate-receipt run` spawns itself as the gate script
  (`process.execPath`) → degraded receipt; run it through the TS entry
  `bun packages/agentic-workflow/bin/agentic-workflow.ts`;
- a machine-owned `docs/workflow/TIER_COST.md` commit invalidates a gate receipt
  because the path is inside `GATE_MANIFEST_PATTERNS` and the telemetry pre-commit
  hook rewrites it on every commit (run `gate-receipt run` in a quiet window, or
  repair the closure separately).
