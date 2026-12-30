---
"@gtrabanco/pi-agentic-workflow": patch
---

doc-provenance: internal — no user-facing outcome for a consumer of the workflow; a vendored repo-internal skill lands in `skills/unslop-ui/` and is excluded from every distribution surface (the pi package's staged bundle and the skills CLI manifest are untouched)

fix(site): vendor the unslop-ui un-slop checklist as a repo-internal skill

The docs website's chrome review (unit `docs/fix/local-unslop-site-fixes/SPEC.md`)
runs on the unslop-ui checklist (github.com/una/unslop-ui, Una Kravets, MIT) —
vendored, not installed: the copy keeps its source provenance in its own
manifest comment, is `user-invocable: false · metadata.internal: true` (the
aw-apply contract), and the pi package's staged bundle and the skills CLI
manifest ship it nowhere. The checklist's body is the upstream file, split
across `SKILL.md` and `references/CHECKLIST.md` to fit the skill-context
budgets manifest.
