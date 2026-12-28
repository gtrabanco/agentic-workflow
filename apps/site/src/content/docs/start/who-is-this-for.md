---
title: Who is this for
description: "Honest fit: the two audiences this workflow serves, and who should not use it."
---

## This is for you if

- **You are a technical user** installing `@gtrabanco/pi-agentic-workflow` into
  Pi (or another skills-CLI host) and you want a change to arrive with evidence:
  a gate that ran, a review that cleared, a receipt that proves it.
- **You are a non-technical user** coming from Claude or ChatGPT with an agent
  host available. You do not need to read the skills; you need the flow to stop
  and ask you the one question that matters, and otherwise keep moving.

## This is not for you if

- **You already have a process you trust.** The workflow replaces it only by
  argument, not by default — do not adopt it for a team that has a working
  review process and no measurable gaps.
- **You are prototyping.** The ceremony is proportional to risk, but a
  throwaway script does not need a unit doc, a triage route or a review receipt.
- **You want a framework.** This is not a library you import; it is a way of
  working an agent runs. It adds no runtime dependency to your application.

## What fits better instead

| If you… | Consider |
|---|---|
| want a plain prompt-and-review loop | your agent host's built-in plan mode |
| want a spec-first design tool only | a lightweight ADR or RFC process |
| want quality checks on a prototype | a linter and a test runner without a workflow |

## What it asks of you

- You answer the **one** open question a unit surfaces, when it surfaces it.
- You review the **plan** when the lane means to stop — never invented from
  your review.
- You supply the environment: an agent host, a git repository, and the
  toolchain `bunx -y @gtrabanco/agentic-workflow@latest setup-env --check`
  verifies.
