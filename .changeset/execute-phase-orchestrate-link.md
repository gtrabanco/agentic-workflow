---
"@gtrabanco/pi-agentic-workflow": patch
---

docs(execute-phase): repoint the Orchestrate hand-off at the unit-lane contract

`skills/execute-phase/SKILL.md` linked its "Orchestrate owns the contract"
hand-off at `../../unit-lane/references/ORCHESTRATE.md` — one directory above
the skills tree, where no such path exists — while the file lives at
`../unit-lane/references/ORCHESTRATE.md`. The staged pi bundle ships this page,
so the shipped copy carried the same dead link.
