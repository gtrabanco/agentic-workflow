---
title: Install and first run
description: "Install the workflow into a host agent, verify the toolchain, and run your first unit."
---

This guide walks the first journey: get the workflow into a host agent, verify
the toolchain it depends on, and run one unit end to end.

## 1. Install the workflow

Pick the line that matches your host:

```bash
# Pi — the tag follows the docs version you are reading
pi install npm:@gtrabanco/pi-agentic-workflow@latest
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

> **Before the first unit (optional):** `/init-workspace` seeds the project
> charter (goal, architecture, conventions) and the unit-doc carrier. Skipping
> it is fine — the lane elicits the same answers at the unit — but the charter
> the workflow reads every run is the jump you buy with one command.
> [Choosing your ceremony](/guides/choosing-your-ceremony/) covers both.

## What happens on the first run

1. A **pre-spec** lands in `docs/pre-spec/`.
2. The lane cuts a **unit doc** in `docs/features/` or `docs/fix/`.
3. **Triage** prints the step list the unit needs.
4. Execution runs those steps, each ending in a gate, a commit and an evidence
   row in the unit doc.

Read the next guide, [First feature or fix](/guides/first-feature/), for the
full walkthrough.

## After install

You are installed and the toolchain checks out. Before you run a unit, three
questions are worth answering from the reference pages beside this guide:

- **How much ceremony do I take on?** Read
  [Choosing your ceremony](/guides/choosing-your-ceremony/) — the levels the
  workflow ships, how the tier is computed, and what changes when
  `/init-workspace` is skipped.
- **How do I configure it?** Read
  [Configuration](/reference/config/) — where the config file lives, its two
  scopes, the precedence between them, and the section-by-section reference.
- **Is agent-facing forge text attack-safe?** Read
  [Forge-text trust](/reference/forge-text-trust/) — the `forge-read` route
  and the content guard's closed decision set.

The doc index ([Doc index](/reference/doc-index/)) lets an agent search the
project's documentation — hybrid over embeddings once a provider is configured
and the store holds embedded chunks, keyword otherwise. The two companion
preset packages — [NaN](/reference/presets/nan/) and
[QDiv0](/reference/presets/qdiv0/) — change which models the profiles resolve
to; read their pages before you pick a profile.
