---
"@gtrabanco/agentic-workflow": patch
---

fix(roadmap): refuse a `## Fixes` payload whose key cell would read `[#undefined]`

`roadmap fixrow` composed its key cell from `issue` without validating it, so a
payload carrying `url` but no `issue` wrote `[#undefined](url)` and returned a
failing receipt with exit 0 (issue #1035). `fixRowUpsertEdits` now refuses a
missing or placeholder issue (`undefined`, `null`, empty) as `key-placeholder`
over the existing `invalid-document` reason before the first byte moves; the
README roadmap row states the bound.
