---
"@gtrabanco/pi-agentic-workflow": patch
---

fix(release): regenerate the runner-subcommands leaf at 87 names

Feature 1050 (PR #1122) published the `materialize-audit` subcommand into
`HELP_REGISTRY`/`RUNNER_COMMANDS`/RUNNER.md without regenerating the projected
leaf, so the canary cut's per-package gate died at "the leaf carries 86 of the
registry's 87 subcommands" (run 51424860347). The leaf carries the new name;
the parity gate is satisfied by this changeset.
