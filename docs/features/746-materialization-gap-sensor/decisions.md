# Decisions — 746-materialization-gap-sensor

Append-only `open-questions@1` conversation (question protocol published in the
template agent guide's question protocol; grammar owner:
`packages/agentic-workflow/src/runner/sensors/needs-input.mjs` via
`orchestration-envelope/references/TURN_CONTRACT.md`). Questions land with their
resolution (`answer` | decision row, no question asked twice).

```text
open-questions@1
id | date | type | question | blocks | search-receipt | options | route
```
*none — the pre-spec (`docs/pre-spec/2026-12-03-746-materialization-gap-sensor.md`)
closed with `questions: none`.*

## Decisions

```text
decision-scope@1
scope | owner | date
D1 | lane | 2026-12-03 — unit identity: the invocation is `unit-lane --from-issue #746`; the worktree/branch arrived pre-named (`feat/746-materialization-gap-sensor`, leaf `feat-746-materialization-gap-sensor`), so branch, folder (`docs/features/746-materialization-gap-sensor/`), slug (`746-materialization-gap-sensor`) and roadmap row Topic agree with no rename. scope: unit-only
D2 | lane | 2026-12-03 — risk tier read on the declared unit scope. The branch-diff classify first returned `passive` because the branch carried only a pre-unit journal fragment (no unit paths changed yet); the same classifier rerun with the issue's declared paths returned `standard` (verdict quoted in the SPEC's ## Risk tier). scope: unit-only
```
