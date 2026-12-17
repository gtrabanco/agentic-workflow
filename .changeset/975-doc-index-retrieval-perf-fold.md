---
"@gtrabanco/agentic-workflow": patch
"performance-patterns": patch
---

fix(975): the doc-index retrieval performance fold (S1/S2 ship; S3 gate-held, S4 measured negative)

The doc-index retrieval family (#867/#868) lands behind one umbrella unit at the
owner's frozen answers:

- **S1 — the query funnel** (`packages/agentic-workflow/src/doc/query.mjs`):
  `vectorTopK` fetches rowid + embedding alone (metadata is read back for the
  top-K survivors), decodes and scores in one DataView walk with the query norm
  hoisted, and resolves the top-K through a bounded boundary instead of sorting
  every scored row. Result-identical by construction: the live store's pool
  measured 667–1,051 ms warm vs 1,112–2,110 ms for the shipped scan.
  `sqlite-vec` stays out — the measured escalation gate (a store crossing ~22k
  vectors at ~45 µs/vector) is not armed at 15,053 embedded rows.
- **S2 — the `workflow-status` sensor's forge dimension**: the eager reads fold
  into one GraphQL call (open PRs, the recent-merge window, open issues with
  labels, the author-association block) and the lazy `allPrStates` read is
  windowed — a done-row PR outside the window reads optimistically merged, the
  accepted degradation. Envelope v2 stays byte-identical; measured ~2.8 s, one
  forge spawn, zero degradations.
- **S4 — the dimensionality A/B fixture** (`scripts/perf-benchmarks.mjs`,
  `dim-funnel-ab`): fused top-10 rank disagreement 4096-dim vs 512-dim measured
  18% (probe queries) / 7% (chunk-vector fallback), both above the ≤5% bar, so
  the cut does not ship — the store keeps its 4,096 dims.
- **S3 — sqlite-vec**: the measured gate holds it out; no dependency, no
  `unavailable-sqlite-vec` vocabulary enters.

The `performance-patterns` catalogue gains P17 (one-walk decode + bounded top-K)
and P18 (the dimension-cut negative), and the crate README carries the measured
numbers beside the `doc` and `workflow-status` surfaces.
