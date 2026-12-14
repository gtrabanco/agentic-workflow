---
"@gtrabanco/agentic-workflow": minor
---

feat(947): attribute reconstructed telemetry units from transcript evidence

A reconstructed sample's `unit` is now decided from the transcript's own
evidence — the `.worktrees/<name>` path a session's own commands name, or a
write to `docs/(features|fix)/<NN-slug>` — resolved against the target tree's
real unit census. A session naming several units, naming a unit the census
does not hold, or naming none stays `unit: null`: the rule never guesses, and
`source` keeps its `pi:reconstruct=<id>` prefix. The `telemetry reconstruct`
write receipt reports the attribution answers (`attributed`, `unattributed`,
`by_source`), and the rule's single home is `docs/workflow/TELEMETRY.md`.
