---
"@gtrabanco/agentic-workflow-schema": patch
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/pi-agentic-workflow": patch
---

feat(verification-contract): surface-first AC validators and the discriminated-at record

Two rules join the S5 acceptance contract, both from issue #919's field data.

**surface-first.** A criterion a command can settle is demonstrated through the
user-visible surface — the route the request reaches, the page that renders, the
CLI a user types — never through an internal function its scenario never names.
An internal validator complements, never substitutes: the cited row is the
surface one, or the criterion records why the surface is out of reach as an
evidenced `n/a`.

**discriminated-at.** A validator row counts as AC evidence only with a recorded
discriminating run: the tested expression broken and the validator red, then
restored green. The record is one inline annotation on the row the unit doc
already writes — an `## Evidence` row, a `## Log` `E` line, or an obligation row's
validator column:

```text
discriminated-at: <red-sha>, restored green at <green-sha> · red: exit 1, 2 pass / 1 fail
```

Three states: `present` and `present-with-red` earn `verified`; `absent` caps the
row at advisory, so the validator may run and `verified` is refused. The rule
scopes forward — a merged unit's rows are never re-judged. A malformed record is
a finding naming the row: an unresolvable or single sha, a red claim recording a
green exit, the same commit twice (the F2 shape — 179 pass / 0 fail with the
pinned line never executed), or an annotation on a row citing no validator.

`scripts/discriminated-at.mjs` is the machine half, registered in the gate
inventory at carrier `cli` with `judgment-needed`, and its red-first suite landed
alone before it. Both unit-doc template mirrors carry the record grammar beside
`log-kind@1`, and the lane's design/plan and `execute-phase`'s contract cite the
owner instead of restating it (IR11).

Closes #919
