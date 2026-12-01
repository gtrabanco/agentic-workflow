---
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/pi-agentic-workflow": minor
"unit-lane": minor
---

feat(lane): two definition-stage scope guards — objective alignment and closed task citation (issue #745)

Two guards so a lane is trusted to ship the whole thing, not half of it and not
300 unplanned things:

- **Objective-alignment row in the design step** (`unit-lane`'s `DESIGN.md`,
  owner of the project headlight): when the charter's Active-objective slot
  exists, the ask stage records one question — *does this unit serve the active
  objective? If not, why is the work happening now?* — the owner's answer lands
  as a `decisions.md` D-row, and an absent slot records the `n/a` skip with the
  read's reason. Always asked, never inferred; plan phases never re-ask either
  path.
- **Closed task→criterion citation in the plan stage** (`PLAN.md` holds the
  rule, the crate's phase-lint sensor enforces it): every task cites the
  criterion it serves on its `(Implements: …)` line, every criterion is served
  by ≥ 1 task or carries a reasoned `(skip: <reason>)` marker, and a scaffold
  task cites its planned consumer through the `(Planned consumer: <surface…>)`
  cell resolved against the unit folder's `decisions.md` `residual-promise@1`
  rows. The check is deterministic and fails closed by name: an uncited task
  (`task-link-missing`), a cite to an undeclared id (`task-link-dangling`), a
  base requirement no task implements (`spec-unlinked`, suppressed by a
  reasoned skip), an empty skip reason (`spec-skip-unreasoned`), and an
  unresolved or quarantined planned-consumer cell
  (`planned-consumer-unresolved` / `planned-consumer-quarantined`). No model
  call anywhere near it — the check is a script, not an opinion.
