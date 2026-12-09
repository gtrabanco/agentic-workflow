---
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/pi-agentic-workflow": minor
---

feat(823): the review's session topology follows the unit's recorded risk tier

A `standard`-tier change no longer pays one isolated session per review axis.
`review-change` reads a machine receipt before its finder stage and composes the
sessions it declares:

```text
runner ceremony review topology <unit>
```

- **`standard` fuses the finder axes into one session.** The applicable passes
  run sequentially in a single context-clean session, each still emitting its own
  fixed findings table, which the orchestrator fuses exactly as before — the
  table shape and every axis checklist are unchanged. `review-verify` is held out
  of the fused session and keeps its own clean context, because it is the one
  pass that executes the gate and the changed behaviour for real.
- **`high` is untouched.** One context-clean session per applicable pass, the
  passes it already owed. `--adversarial N` is isolated at every tier and
  overrides the tier's mode rather than composing with it.
- **The mapping is machine config.** `catalog.json` gains an appended
  `reviewTopology` declaration — one row per published risk tier, plus the
  adversarial route's own posture — and `ceremony review topology` is its only
  reader. The tier comes from the unit's recorded verdict through the classifier's
  single reader, so two commands never disagree about one block.
- **Degradation is named, never inferred.** A unit with no `## Risk tier` section,
  a block that does not parse, or a catalog that declares no `reviewTopology`
  keeps today's isolated passes and says which input was absent. A declaration
  that is present but malformed blocks with a typed receipt instead of degrading
  to a guess.
- **Prose follows one owner.** `review-change/SKILL.md` carries the
  `review-topology@1` block and the tier-conditional rule;
  `references/REVIEW_PROCESS.md`, `references/ADVERSARIAL_SETUP.md`,
  `references/PORTABILITY.md` and `skills/unit-lane/references/STEPS.md` cite it
  instead of restating it, and the guide's `normative-surfaces@1` table registers
  the block for the drift gate.

Context routes and the per-skill budget are re-based to the checker's own
arithmetic with the growth source named in the manifest. Nothing about what a
review *checks* changed: the eight axis checklists, `review-implementation` and
`review-debt` are byte-identical.
