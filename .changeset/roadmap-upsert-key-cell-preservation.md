---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/agentic-workflow-schema": patch
---

fix(roadmap): a `## Fixes` row's key link is its identity on update

`fixRowUpsertEdits` composed every writer-bound column from the caller's
arguments and wrote it on an update too, so a status-only `row-upsert` destroyed
a cell its caller never spoke about. The bound `Notes` cell was the issue's own
reproduction and the class fix #921 closed; the **key** cell kept the polarity
inverted — the caller's `url` always won and the row's own link was never
consulted, so a payload carrying a PR link repointed a row keyed
`[#N](issues/N)` and the mangled row still passed the checker (issue #925).

- An update now keeps the row's own key cell when the caller names no `url`, and
  refuses (`key-moved`, a new member of the published `WRITER_REFUSAL_REASONS`)
  a `url` that composes a different one — CAS-style, before the first byte moves.
- A create composes the link from the new `keyLinkBase` option (`<base>/<issue>`),
  so a caller whose link is derived from the unit number — `ceremony roadmap
  row-upsert` on a fix unit — declares a base for the insert arm instead of
  handing the writer a url on every call.
- `ceremony roadmap row-upsert` therefore stops rewriting an existing row's key
  cell: a consumer-shaped table keeps its own tracker's link, and a bare numeric
  key stays bare.
