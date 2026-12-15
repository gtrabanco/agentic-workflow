---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/pi-agentic-workflow": patch
---

fix(journal): the carrier lint and the writer read one shared-slug errata rule (issue #1000)

A `--supersedes` correction of a shared-slug (`local`) fragment passed the writer
but could be refused by the carrier lint's `identityFaults`, so the weekly
aggregator blocked until a human repaired the carrier. The shared chain reader,
the newest-first order and the anchor predicate now live in the fragment owner
(`src/journal/fragment.mjs`), and both the writer and the lint read them: a
narrative conversation correction may name the newest shared fragment of its own
branch and kind only when it is strictly newer, and the lint refuses the
cross-branch, cross-kind, older-shared, non-newer, shared-corrector and
mechanical-corrector links the writer cannot produce.

The `/log-session` note states the same scope, and the issue fixture — one
`<shared>-local.md` plus its conversation correction — is pinned through
`journal aggregate --check` (exit 0) and the aggregator receipt (the shared
fragment is `superseded` by the correction, which is the appended entry).
