---
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/pi-agentic-workflow": minor
"fold-findings": minor
---

fix(880): the fold runs the path-protection checkpoint over its own batch

`/fold-findings` composed the project gate and never the Tier 1 path gate, so a
fold batch that repaired a **protected** path left no
`path-protection-records@1` row and no prompt. The freeze did not hold where an
agent is most likely to edit a test: a review-mandated repair after the
acceptance freeze. Unit 859's leg 9 is the reproducer (`2a2a452e8`, its `F6`):
the fold added two cases to a `**/*.test.*` file under `freeze-after: P4`, the
project gate stayed green, and the guard — run by hand later — answered
`PATH-GUARD fail — protected-modification` over a batch that had recorded
nothing.

**The skill's half.** `fold-findings` gains the checkpoint as its own step,
over the batch's base — the head the review judged, the same ref
`repair-receipt emit --reviewed` takes — before any row is flipped. The phase
label has exactly one meaning, declared in the `fold-path-checkpoint@1` block:
the unit doc's last declared phase, because a fold repairs a plan that already
declared its steps and the record it writes carries that label. A `fail`
outside the one degraded row freezes the batch under the clamp table's third
class, `frozen (path guard fail)`, and the closing block selects
`PATH-PROTECTION-ROUTE`. The fold writes the `justification` rows itself
(authority `execute-phase`, the grammar's only legal value for that kind) and
**never** an `approval` row: that authority is `human-owner`, the grammar
validates it, so the fold asks instead of claiming. `malformed-declaration` — a
unit with no `path-protection-plan@1` to enforce — is disclosed by name and the
fold proceeds, because the fold did not write the plan and cannot author the
declaration a freeze would need.

**The crate's half.** The repair receipt is machine-emitted and its routes are a
closed set, so the checkpoint had to reach it: `repair-receipt` gains
`PATH-PROTECTION-ROUTE` (no merge currency), the body quotes the verdict on a
`Path guard:` line, and `emit` derives it over `reviewed..HEAD` at the fold's
own phase while `verify` re-derives it. The guard's runner moved to
`src/path-guard.mjs` so the CLI and the receipt share one changed-path reader
and one evaluation (the bin keeps only the command's grammar, byte-identical
over the pre-existing scenarios), and `foldPhaseFor` / `foldFreezes` implement
the block's two rules beside it.
