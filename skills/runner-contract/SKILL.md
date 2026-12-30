---
name: runner-contract
user-invocable: false
version: 5.1.0-canary.20261230.1
author: "Gabriel Trabanco <1969593+gtrabanco@users.noreply.github.com>"
license: MIT
description: >
  The distributable runner's invocation contract: one train-stamped pin for
  every runtime command the workflow's skills cite. Referenced by the skills
  that run sensors, guards and ceremony operations; never a menu entry.
---

# Runner contract (internal)

The workflow's deterministic layer ships as **one npm package**, not as scripts
inside a skill folder: `@gtrabanco/agentic-workflow`, invoked at a version that
travels with the skills. A target project installs the skills and gets every
command they cite, with no clone of this repository.

[RUNNER.md](references/RUNNER.md) is that contract's one home: the closed
launcher set, the canonical invocation, the version pin, the subcommand map and
the exit codes. **The launcher and the pin live there and nowhere else** — a
skill cites the runner with the pinned invocation below and points at RUNNER.md, so
a release stamps one file instead of thirteen and a runner choice has one
owner.

## What a skill cites

A skill that runs a runner command states it with the pinned invocation below and
names this contract beside it:

```text
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") <subcommand> [args...]
```

The launcher, the pin and the closed set all come from
[RUNNER.md](references/RUNNER.md) — the version to execute is what `runner
resolve` answers — never restated here, never guessed, never replaced by `latest`. A skill that
hard-codes a version re-opens the per-release manual edit this contract exists to
remove, and the drift gate fails closed on a pin that drifts from the crate's own
version. The bare word `runner` followed by a subcommand is not a citation: no
executable carries that name.

When a reader outside pi must turn that form into a command, the contract's
[The two-step resolution](references/RUNNER.md) section owns the route — resolve
once, then run the answered `argv`. This page points at it and never restates
it.

## What it covers

Every runtime command a skill cites: the sensors (`workflow-status`,
`phase-lint`, `diff-guard`, `pre-execution-snapshot`, `needs-input`,
`ledger-provenance`), the router (`unit-route`) and the ceremony CLI
(`ceremony <object> <op>`). The repository keeps its own authoring gates
(`check-skill-context`, `local-gate`, `release`, `test-impact`, …) — those never
ship, and no skill cites them.

## Authority

- The bin's surface: `@gtrabanco/agentic-workflow`'s `agentic-workflow` binary.
- The subcommand table: `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") help` (the CLI's
  own registry).
- The launcher choice: printed by `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") runner
  resolve` and pinned to RUNNER.md's `runner-set@1` block by the crate's own
  suite.
- The crate's README: `@gtrabanco/agentic-workflow`'s README (one Commands row
  per subcommand, asserted by the crate's surface suite).
- The pin: [RUNNER.md](references/RUNNER.md), stamped by
  this repository's release tool at cut time.
