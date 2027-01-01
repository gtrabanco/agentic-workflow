# Baton — 1180-docs-site-content-gaps

State: Needs help
Legs: 6 → 7
Leg-7 note: no successor dispatched — the loop-cap decision below is the owner's.
Phase: P1
Location: branch `feat/1180-docs-site-content-gaps` @ 16bc1c797 (pushed; PR #1185 open, merge conflict cleared)
Progress: P1–P7 closed (legs 1–3). Leg 4 = final review cycle 1 — FAILED, 4 rows (F1–F4), folded in leg 5. Leg 6 = merge conflict with main cleared + gate receipt re-anchored + review cycle 2 run:

- Merge: `main` had advanced 141 commits past the merge-base → PR #1185 was
  `CONFLICTING`. Merged `origin/main` (commit `68e411b37`); two conflicts
  resolved (646 second-read additive union; `docs/generated/units.md`
  re-emitted with `docs-generate`). AC hash unchanged `a304757b…`.
- Gate receipt re-run at 68e411b37: 15 pass / 1 fail / 6 skipped — the same
  standing `test-economy-diet` red (5 pre-existing normative-drift schema
  cases; identical on main). Build exit 0 (49 pages), site-doctor PASS 5/5,
  parity sweep 14 green / 0 red.
- Review cycle 2 (whole-surface pass, reviewed head 1dd06b979): finders
  a11y PASS 0 · brand PASS 0 · seo FAIL 1 WARNING · code FAIL 1 WARNING +
  3 SUGGESTION (2 suggestions refuted on recheck). Persisted F5 (config.md
  `config list` 94-rows literal vs the `pi` extension row) and F6 (es mirrors'
  in-body links resolve to the en tree) via the machine writer; R4 + V5/V6
  marks; persist corpus delta (+2 findings, +1 review mark).
- Receipt posted: `review-change:fail` at head 1dd06b979, cycle 2, findings 2
  (`review-receipt verify` → REVIEW-FAIL cycle 2 findings 2 at the head).
  Commits: 9766a0afe (persist) · 16bc1c797 (corpus delta) — pushed, pre-push
  gate PASS 21/21.

BLOCKER — the two-cycle review→fold cap is reached: cycle 1 was folded in
leg 5 and cycle 2 found two new fix-now rows (F5, F6). Per REVIEW_PROCESS
§Two-cycle cap a third cycle never starts unless the owner explicitly
instructs it; `unit-route 1180-docs-site-content-gaps` now answers
`route: product`, `next: /unit-lane 1180-docs-site-content-gaps`, rows F5 F6.

What is needed from the owner (one decision):
- instruct a third review→fold cycle (fold F5 + F6, then re-review), or
- accept/close the unit as-is (the two rows are docs-only WARNING copy
  defects: the config-list row-count literal and the es link locale), or
- route F5/F6 another way.

Gaps to the finish line (AC1–AC8):
1. Decide the loop-cap question above; if a further fold+re-review is
   instructed, cycle 3 runs on the new head.
2. Then the close-out ladder (relay closeout PASS only with a REVIEW-PASS
   receipt at the merge head).
3. The owner then runs audit-pr / merges.

Checks: gate 15 pass/1 fail/skip 6 (test-economy-diet = the 5 pre-existing cases
also red on main) · gate-receipt verify current at 68e411b37 · corpus-delta
check PASS · site-doctor PASS 5/5 · parity sweep 14 green/0 red · build exit 0
(49 pages) · pre-push gate PASS 21/21.

Known residual (pre-existing): `unit-doc validate` reports `Half-migrated
section: Findings belongs to the other accepted shape`; the gate's
`unit-lineage` is green (LINEAGE OK).
