# Baton — 1180-docs-site-content-gaps

State: Active
Legs: 6 → 7
Phase: P1
Location: branch `feat/1180-docs-site-content-gaps` @ 68e411b37 (pushed; PR #1185 open, merge conflict cleared)
Progress: P1–P7 closed (legs 1–3). Leg 4 = final review cycle 1 — FAILED, 4 rows (F1–F4). Leg 5 = fold of F1–F4 — done. Leg 6 = PR merge conflict cleared + gate receipt re-anchored at the merged head:

- `main` had advanced 141 commits past the merge-base → PR #1185 was
  `CONFLICTING`. Merged `origin/main` (commit `68e411b37`), two conflicts
  resolved: `docs/fix/646-docs-skills-reconciliation/second-read.md` (additive
  union — kept main's 1162+1187 rows plus 1180's own) and
  `docs/generated/units.md` (generated projection — re-emitted with
  `docs-generate`). `docs/ROADMAP.md` auto-merged (union of both rows).
- `unit-doc section-hash` AC unchanged `a304757b…`; the merge adds 0
  branch-substantive paths (gate-receipt stale-attribution named all 35 as
  `main-integrated`).
- Gate receipt re-run at the merged head `68e411b37`: 15 pass / 1 fail / 6
  skipped — the same standing `test-economy-diet` red (5 pre-existing
  normative-drift schema cases; README says 40 skills, tree has 41 — identical
  on main). `gate-receipt verify` = current, verdict fail (standing red).
- Checks green at `68e411b37`: site build exit 0 (49 pages) · site-doctor PASS
  5/5 (0 findings) · parity sweep 14 green/0 red · folded rows F1–F4
  re-verified at their exact locations · pre-push gate PASS 21/21.
- Pushed `a1543688e..68e411b37`.
- `repair-receipt verify` = stale at the new head (`route:
  RE-REVIEW-REQUIRED`, expected). `review-receipt verify` = absent (cycle-2
  receipt not emitted yet).

Known residual (carrier shape, pre-existing): `unit-doc validate` reports one
violation — `Half-migrated section: Findings belongs to the other accepted
shape` (the doc keeps the legacy section set while leg 4's persist added
`## Findings` + `## Log`; introduced in `45f81d5da`, before leg 5). The gate's
`unit-lineage` is green (LINEAGE OK). A shape migration (add `## Specs`, drop
legacy-only sections) is the repair — recorded here, not done.

Gaps to the finish line (AC1–AC8):
1. Run `/review-change` **cycle 2** at HEAD 68e411b37 (one cycle remains in
   the two-cycle cap; cycle 1 spent: `review-change:fail` sha 0877b61b9, 4
   findings, all folded). The updated REVIEW_PROCESS (from main) requires the
   whole-surface pass (branch diff vs merge-base + the unit's read set) beside
   the delta re-read, with the current gate receipt at the head; then persist
   and emit the receipt (`--pr 1185 --head 68e411b37 --scope-base main`).
2. Then the close-out ladder (relay closeout) — passes only with the cycle-2
   `REVIEW-PASS` receipt present at the merge head.
3. The owner then runs audit-pr / merges; relay `closeout` verdict PASS when
   the relay can go Complete.

Checks: gate 15 pass/1 fail/skip 6 (test-economy-diet = the 5 pre-existing cases
also red on main) · gate-receipt verify current at 68e411b37 · site-doctor PASS
5/5 · parity sweep 14 green/0 red · build exit 0 (49 pages) · pre-push gate
PASS 21/21.
Blockers: none.
