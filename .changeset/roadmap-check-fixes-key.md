---
"@gtrabanco/agentic-workflow": patch
---

fix(roadmap): `ceremony roadmap check --slug` finds a `## Fixes` row again

The check compared a fix row's second cell against the issue number, so it could only ever match a `## Features` row: every fix resolved to `row-missing` while `roadmap check <doc>` on the same row answered PASS (measured on `895`, `863` and `819`). The key is now the row's first cell read through `issueKeyInCell` — the fixes writer's own locator, which reads the `[#N](url)` link or the bare number — so a read and a write cannot disagree about which row an issue names. `packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs` pins the fix row, the feature row and the still-blocking absent row.
