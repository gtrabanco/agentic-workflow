# Decisions — 745-lane-scope-guards

Append-only `open-questions@1` conversation (question protocol published in the
template agent guide's question protocol; grammar owner:
`packages/agentic-workflow/src/runner/sensors/needs-input.mjs` via
`orchestration-envelope/references/TURN_CONTRACT.md`). Questions land with their
resolution (`answer` | decision row, no question asked twice).

```text
open-questions@1
id | date | type | question | blocks | search-receipt | options | route
```
*none — the pre-spec (`docs/pre-spec/2026-11-30-lane-scope-guards.md`) closed with
`questions: none`; the owner's only pending ask is the composition decision the
router's `relay: bootstrap-needed` seam names (relay legs or inline phases), asked
this session in the chat form.*

## Decisions

```text
decision-scope@1
scope | owner | date
D1 | lane | 2026-11-30 — unit naming: the invocation's worktree and branch arrived carrying #744's slug (`feat/745-definition-templates`, worktree `feat-745-definition-templates`), but the unit is issue #745's scope guards, not #744's definition templates (that unit closed as `744-definition-templates`, PR #768). The unit slug is **`lane-scope-guards`** — the branch was renamed locally (never pushed, `git ls-remote` = no `feat/745*` head) to `feat/745-lane-scope-guards` so branch, folder (`docs/features/745-lane-scope-guards/`) and roadmap Topic agree. The worktree directory keeps the stale leaf name `feat-745-definition-templates` — renaming it would move this session's own cwd mid-run; its rename (or quiet removal after merge) is a close-out follow-up recorded in the unit doc's ## Future cost. What was discarded: naming the unit `definition-templates` (duplicating #744's closed Topic). scope: unit-only
```
