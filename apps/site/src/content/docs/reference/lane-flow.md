---
title: Lane flow
description: "How a unit moves from idea to merged PR through the adaptive lane."
---

Every unit flows through one document, a triage pass, and a catalog of adaptive
steps.

## Lifecycle

```mermaid
flowchart TB
  I[idea] --> PS[pre-spec]
  PS --> UD[unit doc]
  UD --> TR[triage]
  TR --> CS[catalog steps]
  CS --> EV[evidence]
  EV --> RE[review]
  RE --> MG[merge]
```

1. **idea** — a feature request, an issue, or a raw concept.
2. **pre-spec** — the request is checked against the question bank; what the
   tree, the docs and the request answer is filled in; what survives is one
   open question.
3. **unit doc** — `docs/features/<NN>-<slug>/SPEC.md` or
   `docs/fix/<issue>-<slug>/SPEC.md`.
4. **triage** — the deterministic route reads the doc's facts and prints the
   ordered step list.
5. **catalog steps** — research, design, plan, implement, tests, evidence,
   review, docs, release — only the ones the unit needs.
6. **evidence** — every acceptance criterion is verified with run output and
   lands as a row in the unit doc's `## Log`.
7. **review** — the review pack composes the axes that apply, classifies each
   finding and returns one decision.
8. **merge** — the merge gate reads a current review receipt.

## The two entries

| Entry | What it does |
|---|---|
| `/draft` | plan, then always stop for the owner's approval |
| `/flow` | drive the unit to done, stopping at the seams the lane declares |

The machine surface behind both is `agentic-workflow unit-route` (resolved, per
version, as `bunx -y @gtrabanco/agentic-workflow@latest unit-route` from a
shell), which prints the step
list a unit needs from its own observable facts.
