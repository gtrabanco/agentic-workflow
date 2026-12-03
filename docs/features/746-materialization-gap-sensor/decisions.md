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
D3 | human-owner | form 2026-12-03 (chat Q1) — the dimension's candidate classes land as a **closed schema export** (`schema` answer): `MATERIALIZATION_CANDIDATE_KINDS` is defined in the PR, the `packages/agentic-workflow-schema/src/vocabularies.ts` machine definition is the vocabulary's one owner, and the schema package's version bump + `.changeset` entry ride this unit (same-train). What was discarded: the prose-only classes (a second copy of the same L1 phrase in the unit doc's Tasks would drift from the schema's closed export) and the README-block-only halfway house (a grammar block, no schema — IR11's one-owner rule violated). scope: unit-only
D4 | human-owner | form 2026-12-03 (chat Q2) — AC1's real-target-run criterion is demonstrated **two ways** (`dryrun-plus-owner` answer): the P7 audit dry-run on this repository's own corpus is the lane-verifiable demonstration (recorded per class in the finding report), and the unit's close-out route records the real-target confirmation as the owner's post-merge external check; the AC's real-target wording is served by the owner's check, and the lane closes on the dry-run evidence today. What was discarded: owner-gated before close (a lane-blocking ask that leaves no evidence in-tree) and the dryrun-only amendment (which would have rewritten the issue's own AC wording — never done without the owner's explicit say-so). scope: unit-only
D5 | human-owner | form 2026-12-03 (chat Q3) — execution route: **relay legs** (`relay` answer, the triage's named composition). The relay packet arrives at `.pi-web/relays/746-materialization-gap-sensor/` (State: Active in status.md), one leg per phase, the coherence review the last leg, AC-5's fresh-context coherence read owed. What was discarded: inline execute-phase hand-offs (which would have kept the prose-heavy phases in one context but paid no fresh-context coherence read) and any second relay seam re-ask. scope: unit-only
```

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
justification | packages/agentic-workflow-schema/test/materialization.test.mjs | P1 | 2026-12-03 | execute-phase | Task P1's delivery: the materialization vocabulary's consumer suite covers the new MATERIALIZATION_CANDIDATE_KINDS export beside the #564 vocabularies it already judges — same suite file, added assertions only, no weakening of a held assertion
```
