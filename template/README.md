# template/ — the exportable documentation scaffold

Copy this tree into a project and the workflow's skills have a substrate to
operate on: the documentation map, the unit-doc templates, the conventions, the
journal carrier and the optional decision-substrate data. It is generic on
purpose — nothing here names a stack, a vendor or a model.

## What is in here

| Path | What it is |
|---|---|
| `AGENTS.md` | the target project's root guide (charter slots, documentation map, working rules) |
| `docs/` | the documentation scaffold: architecture, capabilities, features/fix unit templates, conventions |
| `.agentic-workflow/journal.md` | the session journal carrier the `journal` command writes fragments for |
| `.agentic-workflow/path-policy.json`, `path-protection.md` | the path-protection policy and its doc |
| `.agentic-workflow/decisions/` | **optional** decision templates — typed questions as data for the decision-model adapter (issue #444) |
| `.agentic-workflow/hooks/` | the target project's own hook scripts |

## Decision templates

`.agentic-workflow/decisions/` holds `decision-template@1` JSON documents — typed
questions (`noul` / `choice` / `score`), their closed option sets, criteria,
confidence thresholds and escalation targets — read by the runner crate's
`signal` producer. The adapter is **optional and fail-closed off**: with no
`decisions` config section a project behaves byte-identically to one without the
adapter, and no template is consulted until an operator configures a provider
and switches a consumer on. See
[`.agentic-workflow/decisions/README.md`](.agentic-workflow/decisions/README.md)
for the field table, the config wiring and the producer invocations.
