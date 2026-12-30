# Decisions — 1161 ceremony-carriers-fold

Append-only open-questions ledger. Every question carries its resolution (an owner answer,
"Decide for me" + reason, or `none — no questions`); a resumed session re-reads the pending rows
and continues from the first one still open — never re-asks.

## Open questions

```text
open-questions@1
id | question | asked | owner-answer | stage | route | status
q1 | PR body shape for the single-PR fold: full per-slice plan-upfront (like #1150's PR #1160) or leaner with detail in SPEC.md? | 2026-12-30 | full-plan-upfront — "Full plan-upfront (like #1150's): all slices' phases, files and validators visible in the PR description from day one" | design | ask_user 1b5a3457-940b-4990-99f3-18f240d75621 | resolved 2026-12-30
q2 | relay legs or inline for #1161's execution phases? | 2026-12-30 | relay legs — the start line says "use relay legs to complete the feature"; the seam executes the recorded answer by code (relay.seam `relays` absent → shipped default) | design | invocation | resolved 2026-12-30
q3 | feature or fix tree — is #1161's umbrella a `docs/fix/` unit? | 2026-12-30 | Decided by me (owner-implicit): fix tree `docs/fix/1161-ceremony-carriers-fold/` and branch `fix/1161-ceremony-carriers-fold` — #1161 is defect-driven (five reproduced defects, the issue titles them **fold(ceremony carriers)**, the forge label says fix-class repair of field repros), and every predecessor fold (#972, #974, #975, #976) + the #1150 umbrella sit in `## Fixes` and `docs/fix/`. The SHA-256 `ac-hash:` seed of `## Specs` is written at cut; the fixes table keeps the row while the work is open. | design | decisions | resolved 2026-12-30
q4 | Fixes-table collision — the features table already carries a row numbered `1161` (issue #1159, "owner-intent-integrity", an idea). Which surface keys this unit's row? | 2026-12-30 | Decided by me: the row lands on the **Fixes** table under `[#1161](…/issues/1161) | ceremony-carriers-fold` — `unit-route`'s `resolvePlanFromIssue` keys via `roadmapIssues()` (features rows citing issue links) and `fixIndexIssues()` (fix cells), so the two tables key independently and the collision is cosmetic-NN only. Recorded for the owner's sweep: the NN collision remains a display ambiguity for humans browsing `docs/ROADMAP.md` until #1159's real row lands. | design | decisions | resolved 2026-12-30
```

## Residual promises

```text
residual-promise@1
surface | consumer | date | owner
— | — | — | —
```

(No planned-consumer promise owed: this unit retires nothing without its replacement, and every
slice's consumer is its own slice's reader. An empty table with the stated reason answers the
section the way an empty retirement answer must state why nothing can be removed.)

## Consequential decisions worth remembering beyond SPEC's D-rows

- **D-q3 (fix tree)**: recorded above; binding for the folder/branch names.
- **D-q1 (full plan-upfront)**: the PR body's layout requirement — follow #1150/PR #1160's
  exemplar when the release step writes it.
