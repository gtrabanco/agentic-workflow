---
"@gtrabanco/agentic-workflow": patch
"@gtrabanco/pi-agentic-workflow": patch
---

fix(921): the fixes table's `pending` joins the closed status vocabulary

`pending` was the `## Fixes` legend's own word and unknown to every machine
reader of the table, so each invented an answer: `ceremony roadmap list` bucketed
all ten `pending` rows under `idea` (and every other row with them — the reader
indexed object fields on array rows), `workflow-status` reported them as
`idea` with `statusUnknown`, `batch-scheduler` called them "below planned", and
`row-upsert` refused the token. One closed set now owns the statuses
(`ROADMAP_STATUSES` gains `pending`; `docs/ROADMAP.md`'s legend states the
meaning and cites it), and the readers follow it:

- `ceremony roadmap list` reads each row's own cells (header-located, so a
  consumer-shaped table keeps its layout) and buckets fixes under `pending`.
- `workflow-status` reads `pending` as a first-class fix status — no
  `statusUnknown` observation, no design candidate, not startable.
- `batch-scheduler` keeps `triaged: false` for `pending`, because the legend
  says *registered, not triaged*, and its detail now names that state instead of
  a false "below planned" comparison.
- `unit-route` sends a `pending` fix to `/unit-lane` even when a unit doc
  exists; it never routes a unit the triage has not cut to the executor.
- Both roadmap writers preserve every cell the caller did not pass, so a
  status-only write can no longer erase a Notes cell, a summary or a key link
  (the class issue #925 reported).

Docs ship with the change: the fix legend, `batch-scheduler`'s plan grammar,
the sensor contract and the roadmap command reference.
