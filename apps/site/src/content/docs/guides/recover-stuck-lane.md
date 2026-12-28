---
title: Recovering a stuck lane
description: "What to do when a lane stops, a gate refuses, or a review keeps blocking."
---

A lane stops on purpose when it needs you, and stops by accident when something
broke. This guide tells the two apart and fixes the second.

## First: is it a stop or a stall?

- **A stop** — the lane asks one question, or the review returned a
  decision-required finding. Answer it and continue; nothing is broken.
- **A stall** — the same gate refuses across runs with no new evidence, or the
  lane revisits the same issue. That is the signal-to-surface case: the lane
  records the blocker and asks for human help rather than spinning.

## If a gate refuses

1. Read the typed refusal — the gate id and reason code name the fix.
2. Repair the code the gate judges; never weaken the assertion.
3. Rerun the exact command from the evidence row.

## If a review keeps blocking

A review returns one of: fix-now, replan-in-unit, decision-required, ignore.
A `decision-required` finding is a question for you — answer it in the unit doc
and the lane re-plans that phase. A `fix-now` finding folds into the unit and
the gate runs again.

## If the lane cannot proceed

Record the blocker in the unit doc's `## Log`, name what was tried and the one
decision or action you need, and stop. Do not hand a human-dependent blocker to
another context hoping it disappears.

## Where to look

| Signal | Where it lives |
|---|---|
| Open question | `decisions.md` (`open-questions@1` block) |
| Review findings | the unit doc's `## Findings` table |
| Gate refusal | the evidence row's exit code and reason |
