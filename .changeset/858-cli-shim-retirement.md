---
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/agentic-workflow-schema": minor
"@gtrabanco/pi-agentic-workflow": minor
"audit-pr": minor
"runner-contract": minor
"unit-lane": minor
---

chore(cli): retire the cli-command shim class — the gate composes the runner and every judge re-points

Issue [#858](https://github.com/gtrabanco/agentic-workflow/issues/858), the class
#553 left behind: 38 `scripts/<name>.mjs` forwarders, each marked
`// cli-command: <command>`, each a second door to a command the crate already
ships. Nothing pinned the frontier, and an incident proved the cost — a
`/batch-scheduler` invocation resolved to `node scripts/batch-scheduler.mjs`
instead of the runner, which works, which is exactly why the habit survived.

**The gate composes the runner.** Every product step now declares
`runner: { command, args }` and the selection is composed through the crate's own
`resolveRunner` — `AGENTIC_WORKFLOW_RUNNER` first, then the checkout's crate bin,
then the closed launcher set at the pin, never a hard-coded launcher. The
push-range impact probe asks the same resolver for `test-impact` and degrades to
the full gate when nothing composes. `--dry-run` prints the candidate each shaped
step resolved to; a real run refuses before the first step when one cannot be
composed, because a step the gate cannot run is a check that silently did not
happen. Step ids, exit codes and the machine document are untouched.

**The class is deleted in the same change as its consumers (IR6).** The 36
sibling suites spawn the crate entry with its subcommand, import the crate module
and carry their `protects=` tag on a surface that exists; the two shims with no
sibling of their own and the adjacent suites that imported or spawned one follow
the same module. The crate's own consumers stop reading the judged project's
shim (`bin/agentic-workflow.mjs` resolves `GATE_NAMES` from its own source;
`telemetry merge-install` arms `bin/shared-merge.mjs`; the doctor's merge-driver
repair prints `runner <command> --install`), and `promise-coherence`'s
report-validator allowlist keeps only this repository's own tooling. The pi
package's three consumers name the runner too: the `audit-pr-gate` tool composes
through the same seam as its siblings, the `/log-session` writer has one route,
and the receipt guard's repair hints name `agentic_workflow_run`.

**Two published lists shrink by one row each, together:** the crate's
`BOOTSTRAP_SCRIPTS` and the schema's `NODE_SANCTIONED_SCRIPTS` lose the retired
`setup-env` forwarder — no tree carries it any more, and the bootstrap form is
the launcher at the pin (`npx --yes @gtrabanco/agentic-workflow@<pin> setup-env`).
`cli-coverage` now derives its documentation and module rules from
`RUNNER_COMMANDS` and pins the marker class extinct, with a counter-example that
proves the pin is not vacuous.

**The prose re-pins in one lockstep sweep.** `AGENTS.md` gains the frontier row
(the runner is the only invocation route; `scripts/` is gate-only) and loses its
product citations; `SETUP.md`, `RUNNER.md`, `FEATURE_MAP.md`, `CLI.md`, the crate
and pi READMEs, `.gitattributes` and the crate's own usage strings follow.
`docs/workflow/MIGRATION.md`, `docs/LOGS.md` and the closed unit docs are records
and stay untouched, as does the historical measurement note in the budgets
manifest (only its command spelling moves).
