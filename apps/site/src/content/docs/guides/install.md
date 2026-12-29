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

Where you run the check from decides the command:

```bash
# Inside pi — the agent resolves the workflow's runner for you
agentic-workflow setup-env --check
```

```bash
# Outside an agent host — resolve the CLI at the version this docs tree documents
bunx -y @gtrabanco/agentic-workflow@latest setup-env --check
```

The tag follows the docs version you are reading: the stable tree pins the
published release's version, an archived tree its own tag, and the **canary**
tree (`/docs/next/`) pins `@canary`, the pre-release line the newest services
ship on first.

The check reports which of the preferred tools are present (bun before node,
`rg` before `grep`) and whether the deterministic runner resolves. A missing
tool that the check names is a documented fallback, never a guessing game.

> Inside a pi session, `runner <subcommand>` is the workflow's own tool
> mapping (`agentic_workflow_run`) rather than a shell command — the mapping's
> owner is the `runner-contract` skill's `RUNNER.md` (§runner-mapping@1).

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
