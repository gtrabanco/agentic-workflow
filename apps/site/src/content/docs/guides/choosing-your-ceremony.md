---
title: Choosing your ceremony
description: "The ceremony levels the workflow ships and how much of it a change actually owes — from the passive readback to the full review pass, and the minimal mode when you want none of the lane."
---

The workflow is not one fixed amount of ceremony. It is a **set of levels**,
and the first question is how much ceremony the change in front of you owes.
This guide answers that question, names what each level costs, and states what
is lost when the workflow runs in a project that never ran `/init-workspace`.

Nothing here is chosen by hand: the tier is **computed** from the change, never
picked by a model or a person.

## The levels at a glance

| Level | What it costs | When it applies |
|---|---|---|
| `passive` | a readback, **no unit doc** | a prose change with no executable effect |
| `standard` | the unit-doc lane: phases, evidence rows, declared gates | most changes |
| `standard` + `size_tier: small` | the compressed one-doc lane | a small standard change, when the charter adopts the modulation |
| `high` | `standard` plus `high`-risk signals in the unit doc, the full review pass, `/audit-pr` before merge | a named `auth`, `security`, `destructive`, `ci`, `publish` or `content` signal |

The tier table and its verdict grammar (`risk-tier-verdict@1`) are owned by
[`skills/execute-phase/references/risk-tiers.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/skills/execute-phase/references/risk-tiers.md)
— read it for the per-tier ceremony detail; the site page states the levels,
never the whole table.

## How the tier is computed

`agentic-workflow ceremony tier classify` reads the change's own evidence —
the changed paths and their contents — and emits one tier. Two callers exist:

- the sensor (`workflow-status`) classifies the branch's whole change;
- `ceremony tier classify --paths a,b` classifies exactly the paths you name,
  and `--unit <slug>` one unit folder.

The two answers agree whenever the scopes agree. Ambiguity fails **closed
upward**: an empty scope, an unknown path class or a mixed change never falls
to `passive`, it pays the ceremony that proves it. `size_tier` is a *different*
fact from the tier — a `small` classification never lowers a `high` signal.

## The compressed lane (`size_tier: small`)

A `standard` change that also classifies `size_tier: small` can be worked as a
**compressed one-doc lane**: investigate, design and plan fold into one short
unit doc, implement and log in the same document, and one **fused review run**
replaces the per-axis passes — on a model distinct from the implementer's. The
compressed lane opens **no `audit-pr` session**. It is a modulation the charter
adopts explicitly — the `compressed-lane` ceremony-profile piece — never a
silent change; and it re-routes to the full ceremony the moment it outgrows
`small` (the diff-size guard, path-protection and the scope guard are the
expanders).

## Choosing between them (and when to skip the lane)

- Use the **lane** for a unit that needs a spec, phases or acceptance criteria
  it does not have yet — and anything cross-cutting: a new command family, a
  schema field, a package surface.
- Use the **minimal mode** (`/aw-apply`, `/aw-review`) for a change whose blast
  radius fits in one head — a wording repair, an evidenced small fix — verified
  by a reader who did not write the diff. The gate is the same one the lane
  runs; the minimal mode relaxes nothing and moves no authority.

The owner of the minimal-mode contract is
[`docs/workflow/LOCAL_MODE.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/docs/workflow/LOCAL_MODE.md);
the scaffold-less fast path it documents for *other* projects is
[`template/docs/workflow/LOCAL_MODE.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/template/docs/workflow/LOCAL_MODE.md).

## The charter's ceremony profile

A project chooses the pieces its ceremony pays for once, in its charter, and
the choice is a `ceremony-profile@1` slot over the closed piece vocabulary:
`docs-step`, `captures`, `review-passes`, `publish-gate`, `test-policy` and
`compressed-lane`, each `paid` or `discarded`. The profile is a decision record,
not a behaviour hidden in a runtime — read the block in
[`packages/agentic-workflow-schema/README.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/packages/agentic-workflow-schema/README.md)
(§`ceremony-profile@1`).

## When you skip `/init-workspace`

The skills are **project-adaptive**: at runtime they discover and obey the
target project's own guide, documentation map, architecture and roadmap. A
project that never ran `/init-workspace` still works — it just runs a smaller
workflow.

| You get | You lose |
|---|---|
| documentation currency and the deterministic gate | the unit-doc carrier (`docs/features/<NN>-<slug>/SPEC.md`) |
| the skills' runtime discovery of your project's own norms | the roadmap row and the planning ledgers |
| — | the review pack's per-surface checks |
| — | the receipts those surfaces bind |

Run `/init-workspace` when you want the unit-doc carrier and the receipts to
exist; skip it when the minimal mode is enough for the shape of the work you
have. The full account of both is
[`docs/workflow/LOCAL_MODE.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/docs/workflow/LOCAL_MODE.md)
and the project charter section of
[`AGENTS.md`](https://github.com/gtrabanco/agentic-workflow/blob/main/AGENTS.md).

## Where to go next

- [Install and first run](/guides/install/) — the journey that ends in this
  choice.
- [Lane flow](/reference/lane-flow/) — what the `standard` lane actually runs.
- [Reading receipts and gates](/guides/receipts-and-gates/) — what each level
  leaves behind.
