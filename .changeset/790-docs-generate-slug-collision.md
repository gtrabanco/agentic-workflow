---
"@gtrabanco/agentic-workflow": patch
---

fix(docs-generate): resolve roadmap rows by the NN column, not the bare stem

`docs-generate` keyed every unit folder by its slug with the numeric prefix
stripped (`slugOf`), and both the roadmap table sync and the consolidated
index's status column resolved rows with that same stripped slug. Two folders of
one kind that share a stem therefore collapsed onto one map key and the later
one silently won: the earlier unit's hand-owned summary cell was rewritten by
the other unit's `roadmap_summary`, its row stopped being touched at all, and
`docs/generated/units.md` handed the earlier row's status — a merged PR link —
to the open unit. `--check` could not see it, because the corrupted state *is*
the fixed point.

The shared stem is the workflow's own design, not a naming accident: a decision
unit and the follow-up implementation unit it spawns share a stem by
construction (#758 / #766, `flow-loop-semantics`).

Row identity is now the NN column the tables already carry — the same key the
crate's typed writer resolves rows by (`nnRowIndexes`, `fixRowUpsert`). The
scan takes the leading digit run of the first cell, unpadded, so a fix row's
`[#443](…)` link and a `01`/`1` pair both resolve to their unit. A row's
hand-owned slug and status cells are never rewritten, and a second folder with
the same bare stem now produces its own row — the earlier one untouched, the
later one appended.

No live byte moves: all 127 feature folders already matched a row by both NN and
slug with the same stem, and the three shared-stem slug groups the tables carry
(227/53, 174/41, the 777–780 fix rows) answer the same status under the new key.
Verified as a differential against a base export (identical stdout, identical
tables, identical projection) and by the new same-stem cases in both kinds.
