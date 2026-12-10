---
"@gtrabanco/pi-agentic-workflow": patch
---

fix(pi): the embedding suites own their decision window (issue #885)

The embedding suites own their decision window instead of reading the operator's
shell: `test/embed-sandbox.mjs` clears the complete doc-embedding name set (the
three `EMBED_DIRECT_ENV` values, the request-budget name and the provider key),
restores it verbatim, and a new case proves a genuinely foreign variable still
withholds `operator-environment`. Issue [#885](https://github.com/gtrabanco/agentic-workflow/issues/885).
