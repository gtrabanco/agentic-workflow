---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/pi-agentic-workflow": patch
"fold-findings": patch
---

fix(path-policy): the record ledger is read in full

`parseRecords` reached the records through a helper that selected the **first**
`path-protection-records@1` fence in a unit's `decisions.md` and stopped there.
`/fold-findings` writes an append-only `justification` row per protected path
after a batch is judged, so a unit that already carried a records block and
whose fold appended a block of its own wrote a row the checkpoint never read:
the guard kept answering `PATH-GUARD fail — approval-required` (or
`protected-modification`) over a record that existed, and the batch could not
leave the loop without an agent noticing the mismatch.

`extractFencedBlocks` walks the file once and returns every block carrying the
marker, in file order; `parseRecords` unions their rows as one record set. Each
block keeps its own header row and the same per-row grammar — six cells, the
closed kinds, `P<n>`, `YYYY-MM-DD`, the kind's sanctioned authority — and a
block that cannot be read leaves the whole set unreadable, so the union is
fail-closed, never a silent skip. This is the disposition the pi package's own
reader has carried since the path-protection guards shipped.

Behaviour deltas, both deliberate and both fail-closed:

- A **later** block's rows now answer the checkpoint, and also count as
  unmatched records when they name no path in the run's range at the run's
  phase — the same rule the first block always had.
- A **second** `path-protection-plan@1` declaration now refuses as
  `malformed-declaration`. A plan is one mutable statement, not an append-only
  ledger: obeying the first block in silence is fail-open, because a re-cut
  `freeze-after` written into a second block would be invisible.

<!-- The exact single-block behaviour is unchanged, and the CLI's fixed block,
     its exit codes and the closed reason set are untouched. -->

Closes #896
