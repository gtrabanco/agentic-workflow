---
"@gtrabanco/pi-agentic-workflow": patch
---

fix(init-workspace): declare the consent-round grammar as one item per question

`init-workspace`'s consent round could group independent yes/no offers into one
`ask_user` question rendered single-select — a target project's safety hooks and
optional extras each needed a custom free-text answer because the skill declared
no multi-item grammar and the agent omitted `multiple: true`.

The skill now owns the consent-round grammar: every consent item is its own
yes/no question, independent offers are never bundled into a "which of these?"
question, and `multiple: true` is not a substitute for asking each item. Each
answer is recorded as its own row, matching `open-questions@1`'s one-row-per-
question shape. Bootstrap discovery and write point back to that owner instead
of restating it.
