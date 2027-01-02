---
title: First feature or fix
description: "Run one feature or fix end to end through a host agent."
---

A unit is one folder holding one `SPEC.md`. This guide walks a feature or a fix
through the lane from request to merged PR.

## The shape of a unit

| Step | Where it lands | Machine surface |
|---|---|---|
| Pre-spec | `docs/pre-spec/<date>-<slug>.md` | `agentic-workflow elicitation check` |
| Unit doc | `docs/features/<NN>-<slug>/SPEC.md` | `agentic-workflow unit-doc <slug> validate` |
| Triage | the unit doc's `## Triaged steps` block | `agentic-workflow unit-route --triage <NN>` |
| Evidence | the unit doc's `## Log` `E` lines | `agentic-workflow unit-doc <slug> evidence` |
| Review | the review receipt | `agentic-workflow review-receipt verify --pr <N>` |

Every surface column is the workflow CLI's subcommand (`agentic-workflow <service>
[ops]`); inside pi the agent runs the same through the workflow's own runner
tool mapping, outside a host resolve the CLI from npm at the tag this docs
tree documents — `bunx -y @gtrabanco/agentic-workflow@latest <service> …`
(`@canary` on `/docs/next/`).

## 1. Ask for the unit
| Step | Where it lands | Machine surface |

Start the lane in your host agent with the request:

```
/unit-lane "Add a retry budget to the sync client"
```

Before the first unit, `/init-workspace` is the optional prompt that seeds the
project's charter (its goal, architecture and conventions) and the unit-doc
carrier; a project that skips it still works — the lane asks those same
questions at the first unit instead ([Choosing your
ceremony](/guides/choosing-your-ceremony/) names exactly what the skip costs).

The lane checks the request against the question bank. What the tree, the docs
and the request already answer is filled in; cheap defaults land as dated
assumptions; what survives is one open question, asked once.

## 2. Read the plan

The lane stops after planning so you can approve it. The unit doc carries:

- **Requirements** (`S1…Sn`) — the request in its own words.
- **Acceptance criteria** (`AC1…ACn`) — what "done" means, frozen at triage.
- **Tasks** (`P1…Pn`) — the dependency-ordered work, each with its validator.

## 3. Let execution run

Each phase runs on its own: it opens with a gate, does the work, commits,
records an evidence row and a progress line. A failing gate stops the phase
rather than shipping a green-looking log.

## 4. Close the unit

When the last phase lands, the lane runs the review pack: independent passes
over the diff return findings, and each finding is classified as fix-now,
replan-in-unit, decision-required or ignore. The merge gate reads the receipt a
current review produces.

## The lane flow at a glance

```mermaid
flowchart TD
  A[idea or issue] --> B[pre-spec]
  B --> C[unit doc SPEC]
  C --> D[triage]
  D --> E[triaged steps]
  E --> F[execute phases]
  F --> G[evidence rows]
  G --> H[review pack]
  H --> I[merge gate]
```

See the [lane flow reference](/reference/lane-flow/) and the
[gate and receipt lifecycle](/reference/gate-lifecycle/) for the machine
contract behind each box.
