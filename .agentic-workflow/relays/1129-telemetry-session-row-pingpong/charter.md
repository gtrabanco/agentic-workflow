# Charter — 1129-telemetry-session-row-pingpong

> Relay charter — the goal and the finish line only. The unit doc is the single
> home of every requirement, task, gate, evidence row and decision; nothing here
> restates one.

## Goal

Fix issue [#1129](https://github.com/gtrabanco/agentic-workflow/issues/1129) —
the telemetry session-row ping-pong between the live sink and the reconstructor
that storms `docs/workflow/TIER_COST.md` with commits and starves
`session-close close` behind the HEAD ref-lock — by delivering unit
`docs/fix/1129-telemetry-session-row-pingpong/SPEC.md` on branch
`fix/1129-telemetry-session-row-pingpong`, PR closing `Closes #1129`.

## Finish line

The unit doc's `## Specs` section — S1–S4 carry the issue's four acceptance
criteria verbatim (close completes under concurrent telemetry commits; one
stable row per session with provenance deciding ownership; gates verbatim;
red-first no-ping-pong suite). Section content as recorded at triage (bootstrap
commit `2d21df60f`) is the finish line; a changed section is a plan repair
routed back to the lane, never a leg's edit.

## Boundaries

The unit doc's `## Non-goals` (referenced, not restated). The phase list and
each phase's validator live in the unit doc's `## Tasks`; the triaged step list
in `## Triaged steps` is authoritative over their order.
