# Claim-evidence loop (S5 — mandatory before commit)

Before committing the fold fix, run the claim-evidence loop. This is not optional;
a turn that writes without verifying its own claims is the exact failure class
that produced unit 79's F49→F50→F51.

1. **Claim ledger.** Enumerate every claim the repair introduces: each new
   figure, cross-reference, "X is now Y"; in code: each behavior the fix
   declares. Write one row per claim.
2. **Mandatory reproduction.** Every claim is executed, never asserted:
   re-derive the figure with the command, resolve the reference with grep,
   reproduce the behavior. Paste command + observed output into the claim
   table — never type the expected result by hand.
3. **Loop until green.** red → repair → re-run, *inside the same turn*, until
   every claim in the closure set verifies. The repairer's turn does not end
   with unreproduced claims.
4. **Admission rule.** If no command can verify the sentence, it is not a
   claim, it is an opinion, and it does not get written. This extends the
   repo's own tests-first rule to documentation artifacts.

Output the claim table as:

```
## Claim-evidence table
| claim | command | output | status |
|---|---|---|---|
| <claim text> | `<command>` | `<observed output>` | ✓ |```

All rows must have `status: ✓`. A `status: ✗` row means the turn is not done
— repair and re-run the claim.

The row shape is published grammar, not convention (`evidence-row@1` in
`@gtrabanco/agentic-workflow-schema`: `EVIDENCE_ROW_COLUMNS`,
`EVIDENCE_ROW_VERDICTS`, `validateEvidenceRow`). A row whose claim is empty, whose
command or output is not a backticked command/observation, or whose verdict is
outside `✓ | ✗` is a shape violation — prose in the command cell is refused
exactly like an empty one, because a typed expectation is the defect the shape
exists to stop.

The table the fold prints before the REPAIR-RECEIPT (§ REPAIR-RECEIPT in
`FOLD_PROCESS.md`) is what makes `Closure:` a receipt rather than a claim: a
row with `status: ✗` means the fold is not closed, and `Closure: complete` is
only printable once every row reads ✓.
