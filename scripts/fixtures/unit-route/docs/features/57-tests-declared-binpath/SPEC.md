# 57 — tests-declared-binpath

> A spec-by-reference fix unit whose `## Impact

none

## Future cost

none

## Known pre-existing issues

none

## Applicable tests` declares real suites.
> The section names the crate's CLI path, whose text contains the character
> run "n/a" (bi**n/a**gentic...) — the /n\/a/i body test answered n/a on a
> tests-declared unit, silently skipping the tests step. This fixture keeps
> that shape pinned once the detector reads lines instead of the whole body.

## Objective

Add a notes command with insert, empty and list modes.
The command is the unit's own surface and its tests are declares here.
The detector reads this section's shape, never the paths it names.
The fixture keeps the bin path that once tripped the n/a body test.

## Why

fence-state fixture.

## User outcome

notes print.

## Acceptance criteria

1. notes insert works.
2. notes empty prints "no notes".

## Impact

none

## Future cost

none

## Known pre-existing issues

none

## Applicable tests

The set is derived, never guessed: `bun packages/agentic-workflow/bin/agentic-workflow.mjs`
spawns the suites below.

- `packages/agentic-workflow/test/notes.test.mjs` — three cases (insert, empty, list).

## Non-goals

- No persistence layer

## Findings

none

## Tasks

- P1 — implement notes command (validator: `true` exits 0)
  (Implements: S1)
  Relevant files: src/toy.txt

## Evidence

none

## Progress log

none

## Log

none

## Next

Run P1

## References

none
