---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/pi-agentic-workflow": patch
---

fix(roadmap): add the row-removal writers and accept the composed done cell

The roadmap edit surface had two faces of one gap (issue #926): no writer
could remove a row — the post-merge convention and the duplicate `#873` splice
had no machine path — and the composed `done · [#N](url)` cell
`roadmap-settle`'s `pr-url-unsettled` rule demands was unreachable through
`ceremony roadmap row-upsert`, whose status guard accepted only the bare
`ROADMAP_STATUSES` tokens.

- `rowRemove(table, { nn, expected })` and `fixRowRemove(table, { issue, expected })`
  in the crate's `edit/Roadmap.mjs` splice out every row keyed to the unit over
  the shared writer driver, refuse an absent key as `invalid-document` before
  the first byte moves, and close the CAS loop with `expected`.
- `ceremony roadmap row-remove --slug <unit>` routes the unit kind like the
  upserts (NN for Features, the table's own issue column for Fixes), accepts
  `--expect <sha>`, and answers `removed: true`.
- `ceremony roadmap row-upsert` accepts the well-formed composed
  `done · [#N](url)` settle cell (backtick-tolerant, malformed cells still
  `bad-status`) and honours `--expect <sha>`; the crate README and the portable
  aw-apply/aw-review prompts and docs now route row removal through the writer
  instead of the superseded no-writer prose.
