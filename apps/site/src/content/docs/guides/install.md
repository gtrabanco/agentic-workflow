---
title: Install and first run
description: "Install the workflow into a host agent, verify the toolchain, and run your first unit."
---

This guide walks the first journey: get the workflow into a host agent, verify
the toolchain it depends on, and run one unit end to end.

## 1. Install the workflow

Pick the line that matches your host:

```bash
# Pi
pi install npm:@gtrabanco/pi-agentic-workflow
```

```bash
# Any skills-CLI host (Claude Code, Cursor, Copilot, OpenCode, …)
npx skills add gtrabanco/agentic-workflow
```

```bash
# Only the scaffold template, into a producer project
npx degit gtrabanco/agentic-workflow/template my-project
```

The install registers the skills and the workflow commands your host exposes.
Nothing is written outside your host's skill directory.

## 2. Verify the toolchain

```bash
runner setup-env --check
```

The check reports which of the preferred tools are present (bun before node,
`rg` before `grep`) and whether the deterministic runner resolves. A missing
tool that the check names is a documented fallback, never a guessing game.

## 3. Start your first unit

In your host agent:

```
/unit-lane
```

Point it at an issue or a one-line idea. The lane checks the request against its
question bank, fills what the repository already answers, and asks you the one
question it cannot answer from the tree.

## What happens on the first run

1. A **pre-spec** lands in `docs/pre-spec/`.
2. The lane cuts a **unit doc** in `docs/features/` or `docs/fix/`.
3. **Triage** prints the step list the unit needs.
4. Execution runs those steps, each ending in a gate, a commit and an evidence
   row in the unit doc.

Read the next guide, [First feature or fix](/guides/first-feature/), for the
full walkthrough.
