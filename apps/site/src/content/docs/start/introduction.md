---
title: Introduction
description: "What agentic-workflow is: a doc-driven feature and issue workflow for coding agents."
---

agentic-workflow is a set of agent skills plus the deterministic gates and
generators they call. It turns a feature request or an issue into a **unit
document**, runs it through a triaged list of steps, and keeps the receipts that
prove each step happened — a gate that passed, a review that cleared, a commit
that landed.

## What it ships

- **The skills** — one `SKILL.md` per step of the workflow: triage, design,
  plan, execute, review, question, document, release.
- **The runner** — a compiled CLI (`agentic-workflow`) that carries every
  deterministic sensor and gate the skills call: route resolution, the unit-doc
  service, the local gate, receipt verification.
- **The template** — an exportable documentation scaffold a target project
  copies so the skills have a substrate to operate on.

## How a unit moves

A unit is one folder, `docs/features/<NN>-<slug>/` or
`docs/fix/<issue>-<slug>/`, holding one `SPEC.md`. That document is the plan,
the acceptance criteria, the evidence and the log: there is no separate PLAN,
TASKS or ACCEPTANCE file.

1. **Pre-spec** — the request is checked against a fixed question bank; what
   the tree, the docs and the request already answer is filled, cheap defaults
   land as dated assumptions, and what survives is one open question.
2. **Unit doc** — the SPEC is cut with numbered `S#` requirements and `AC#`
   acceptance criteria.
3. **Triage** — a deterministic route reads the doc's own facts and prints the
   step list the unit needs.
4. **Execution** — the triaged steps run; each phase ends in a gate, a commit,
   an evidence row and a progress line.
5. **Review** — an independent pass classifies findings and returns one
   decision; the merge gate reads the receipt.

## Where it is honest

This is a workflow for changes you want to prove. If your project is a
throwaway script, or you already have a process you trust, the ceremony costs
more than it returns. [Who is this for](/start/who-is-this-for/) names the
alternatives that fit better.
