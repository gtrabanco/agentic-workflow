---
"@gtrabanco/agentic-workflow": patch
---

fix(roadmap): refuse the filler rows `roadmap check` treated as units

`roadmap check` validated the cells it cared about and treated a literal
`undefined` as a slug string, so a docs commit whose template literal
interpolated an unset variable wrote two junk rows into a project's
`## Features` table and the gate stayed green — the corruption was found by
prose review, not by the machine (issue #916).

Three table-wide refusals join the closed `ROADMAP_CHECK_CODES` set, judged once
per table rather than once per unit doc, and both entry points (`roadmap check`
and `roadmap-settle`) run them:

- `slug-placeholder` — the slug cell reads `undefined`, `null` or empty while
  the row carries a status cell.
- `slug-duplicate` — a `## Features` slug repeats and a colliding row carries no
  unit number. Two distinct numbered units may share a stem: that shape is
  recorded as the workflow's design (`790-docs-generate-slug-collision`), so the
  rule refuses a filler copy, never a shared stem.
- `row-short` — the row carries fewer cells than the table header. More cells
  stay legal: an unescaped pipe inside a summary is content, and this
  repository's own table ships nine such rows.

Columns are located by the table's own header, and rows come from the one
heading/fence grammar the table readers already share
(`roadmapTableRowsWithLines`; `roadmapTableRows` is now its projection, byte
identical). No live roadmap cell moves: the widened gate passes this repository
index unchanged.
