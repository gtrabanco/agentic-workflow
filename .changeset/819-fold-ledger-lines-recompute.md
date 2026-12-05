---
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/pi-agentic-workflow": minor
---

fix(819): fold and review ledger lines are recomputed, not trusted

`runner promise-coherence` extends the derive-don't-trust posture to the
fold's own lines (issue #819; grammar `fold-citation@1`, owner:
`execute-phase`'s `references/FOLDING.md`). A `**F<n>**` fold line that
names a commit, a count or a validator output is a machine claim:

- the `· fold <sha> in `<repo-relative path>`` citation is recomputed as
  commit-diff containment with one read-only `git diff-tree --root ... -r`
  read (`fold-mismatch` when the diff carries no change to the target,
  `fold-unrecomputable` when no history reads the commit);
- a recital or count riding the same line is re-run against the head with
  the fold family's `= <N>` / `→ <N>` spelling beside the legacy
  `matches <N>` / `exits <N>` (position-ordered, first-recognized binding);
- a claim that cannot be recomputed fails closed with a named reason —
  never a pass on prose — and a fold line with no claim token creates no
  claim, so the kinds, not prose, decide what the recompute reads.

The fold writers' contract (`fold-findings`) now states the rule: a fold
broadcasts only claims the machine can recompute.
