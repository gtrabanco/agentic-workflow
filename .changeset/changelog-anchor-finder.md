---
"@gtrabanco/pi-agentic-workflow": patch
---

fix(pi-package): the shipped-changelog peer check reads the row inside the package's own companion table

The historic row-finder matched only the hand-written 4.10.1 alignment rows
("leaving `pkg`" is a phrase the cut's writer never emits) and went red on the
first machine-written row (5.0.0) at pi-node-compat. It now scopes to the
anchor `insertCompanionRow` parks the row under — the writer's own seat.
