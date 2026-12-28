---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/agentic-workflow-schema": patch
"@gtrabanco/pi-agentic-workflow": patch
"@gtrabanco/pi-core": patch
"@gtrabanco/pi-nan-agentic-workflow": patch
"@gtrabanco/pi-qdiv0-agentic-workflow": patch
---

docs(802): point the package READMEs at the documentation site (agwo.party)

Each touched package README keeps its development-facing surface and names the
reader-facing documentation — install guides, journey walkthroughs, reference
and release notes — on the site at agwo.party. The `site-doctor` gate
(`scripts/site-doctor.mjs`) lands in the local gate: it checks the built tree's
internal links, the doc-map coverage of every shipped page, the derived build
inputs' freshness, and the permanent narrative-prose containment outside
`apps/site/`.
