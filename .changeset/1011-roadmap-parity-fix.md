---
"@gtrabanco/agentic-workflow": patch
---

fix(parity): the owner-parity corpus case declares its allowlisted 90s budget; roadmap gains the #1011 runner-AOT row

The 2026-12-16 re-measure raised the doc.structure allowlist row to timeoutMs 90000 but the option never landed in the test file — bun's fixed 5s default killed the corpus-wide owner-parity case (73–143s under pool load) while its assertions ran green past it. The declaration now matches the allowlist row, the assertion set is untouched.
