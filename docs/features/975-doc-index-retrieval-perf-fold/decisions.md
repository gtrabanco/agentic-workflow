# Decisions — 975 doc-index-retrieval-perf-fold

```text
open-questions@1
id | date | type | question | blocks | search-receipt | options | route
```

(no questions yet — the design stage's ask appends here)

## Assumptions

- assumed 2026-12-16 — the store's live shape (15,053 vectors × 4096 float32
  dims + 13-byte tag = the 16,397-byte BLOBs #867's sketch rounded to "4099
  dimensions") is the measurement baseline; a store of a different size moves
  the absolute numbers but not the direction of any slice.
