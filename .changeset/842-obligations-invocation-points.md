---
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/agentic-workflow-schema": minor
"@gtrabanco/pi-agentic-workflow": minor
---

fix(842): the obligations verdict runs when the ceremony piece is due

The obligations rule was fully coded and invoked in exactly one place: the
`unit-lineage` CLI, which only `audit-pr` consumes. A lane could therefore finish
its plan step with no ledger at all, every producer-time validator stayed green,
and the failure arrived as a merge-gate blocker — unit 816 is the fourth case in
as many days (#842).

**One reader, two stages.** `unit-lineage` now owns the rule for every consumer:
`--stage plan|close` (default `close`, so `audit-pr`'s recipe is unchanged),
`plan` accepting a `planned` row or an evidenced `n/a` while refusing absent,
zero-row and blank-status ledgers, `close` accepting only `verified` or an
evidenced `n/a`. The `n/a` evidence rule LEDGERS.md §2 declares is enforced on the
row itself (an inline reason or a real evidence cell), a row that does not carry
the table header's columns is refused by name, and a ledger followed by another
table in the same section is read as its own table. `relay/Packet.mjs` imports the
verdict instead of carrying a second parser — the relay's embedded-home blindness
and its exact-match `n/a` test are both gone with it.

**The two chokepoints.** `unit-doc validate` fails a plan-done document that
resolves no ledger home, naming the reason and the repair route
(`/execute-phase <slug> plan`), and resolves the `docs/fix` home beside
`docs/features`; a design-stage document is never checked, because the templates
print both plan headings at creation time and heading presence is not plan output.
`local-gate` gains an offline, non-test-gated `unit-lineage` step that verifies
the branch's unit at the `plan` stage, so the defect is caught at push instead of
at merge. `--branch` resolves the unit a branch names and answers `LINEAGE N/A`,
never a guess, when it names none.

**The write-time guard.** `GUARD_NAMES` gains `planLedger`: a `guard.planLedger.mode`
disposition (`allow|deny|ask`, shipped `ask`) over unit-doc writes that carry plan
outputs with no ledger home, answering with the reason and the exact repair
command, and silent on every design-stage write.

Measured over this repository's 322 unit docs: seven merged units move from
`LINEAGE OK` to `LINEAGE BLOCKED` because each carries a genuinely malformed
obligations row (a doubled pipe, an unescaped pipe in a value, or a dropped
column claiming closure) — disclosed in the unit doc and in
`docs/workflow/MIGRATION.md`, not tolerated by a laxer rule.
