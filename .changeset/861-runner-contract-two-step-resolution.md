---
"@gtrabanco/pi-agentic-workflow": patch
---

fix(861): the runner contract documents the two-step resolution flow

`skills/runner-contract/references/RUNNER.md` taught the symbolic invocation
(`runner <subcommand> [args...]`), the pin, the closed launcher set and the
pi-session mapping, and stopped there: a reader outside pi held a token that
names no executable, with no stated way to turn it into a command. `runner
resolve` has answered that question since feature #555 — `source`, `program`,
`argv` and every candidate it tried — but no page ordered the two steps, so the
page's own answer was unreachable from the page.

The contract gains `## The two-step resolution`, between the symbolic form and
the pin economics:

- **Resolve.** Append `runner resolve` and then the subcommand and its
  arguments — the answer carries them, so nothing is appended by hand.
- **Run the answered `argv`.** The text form is two lines (`RUNNER RESOLVED —
  <source>` and `argv: …`); the `--json` form is the same object for a script.

The section also states the resolver's source order, whichever answers first
(`AGENTIC_WORKFLOW_RUNNER`, the caller's installed crate, then the closed set),
why the exact `<pin>` is what keeps the cache coherent against a canary or a
local build (the override section owns that spelling), and the typed failure
state a tree with no eligible candidate produces — exit 2 with
`RUNNER REFUSAL —` naming every candidate and why it was ineligible.

The skill page carries one pointer sentence naming that section as the route's
owner and restates neither the launcher nor the pin: the page keeps citing the
symbolic form, which is the ban the launcher-drift gate enforces. The reference
ceiling re-bases 5,379 → 5,899 with its measurement and cause recorded in
`docs/workflow/SKILL_CONTEXT_BUDGETS.json`; `scripts/runner-launcher-drift.test.mjs`,
`packages/agentic-workflow-schema/test/normative-drift.test.mjs` and `scripts/invocation-drift.test.mjs` are
green over the changed prose.

The pi bundle never carries a launcher, so
`packages/pi-agentic-workflow/projection-manifest.json` gains a second
`pointerize` rule (`two-step-resolution-not-shipped`, hash computed in apply
order by the module the bundle's own refusal uses) and the staged bundle carries
the one pointer line instead — in a pi session `runner` is the tool, so the
route is the standalone tree's text.
