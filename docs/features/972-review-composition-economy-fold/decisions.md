# Decisions — 972 review-composition-economy-fold

Append-only open-questions log. The lane re-reads pending rows on resume; a
resolved row gains its `decision` line beneath it.

## Open questions

- **Q1 — open** (2026-12-17, design-tier): the citation step's evidence source
  — do the synthesizer's ceremony-axes rows cite the `review-state` ledger's
  `GATE-RAN` marks, the `gate-receipt@1` receipts the producer run leaves, or
  both when both exist (and which wins for freshness)? 
  - searched: `rg -n "GATE-RAN" skills/review-change skills/pre-execution-review` + `runner unit-route --triage` receipts pending
  - researched: #825's own text names both carriers ("read the current gate
    receipt (`gate-receipt@1` / `GATE-RAN` marks)") — leaned receipt-first (the
    digest is the evidence the AC asks to fold), marks as the freshness
    fallback when no receipt exists
  - options: (a) receipt-first, marks fall back; (b) marks-first (cheaper, no
    re-derivation); (c) both always, freshness from the receipt's freshness
    codes
  - —
- **Q2 — open** (2026-12-17, design-tier): the compressed template variant's
  grammar home — does the variant live inside the existing unit-doc grammar
  (`unit-doc@2` stays, the compressed shape is a shorter spell of the same
  required fields) or become its own versioned format (`unit-doc@3`)? 
  - searched: `rg -n "unit-doc@2" packages/agentic-workflow-schema/src packages/agentic-workflow-schema/README.md`
  - researched: #827's text says "pinned like the lane's other grammars so the
    slimming is machine-checked" — a shorter spell inside `unit-doc@2` avoids a
    breaking format bump (IR6 forbids keeping both alive, so a new format
    would force migration of every live unit doc)
  - options: (a) same format, shorter spell + pinned grammar; (b) `unit-doc@3`
  - —
- **Q3 — open** (2026-12-17, design-tier): the one-shot quote's emission point
  in `workflow-status` — does the route go in the existing `next.alternatives`
  array, or a new field? 
  - searched: `rg -n "alternatives" packages/agentic-workflow-schema/src packages/agentic-workflow/src/runner/sensors/workflow-status.mjs`
  - researched: #826's text already names the destination (`next.alternatives`),
    so the question narrows to schema: confirm `alternatives` exists in the
    published envelope or the emission widens it (additive widening, prefix-compatible)
  - options: (a) existing field, additive-widening entry; (b) new sibling field
  - —

## Decisions log

- **D1** (2026-12-17, unit-only): the unit doc's ACs keep the three origins'
  verbatim numbering mapped to AC1–AC10 as written above — recorded because
  the fold's slices each carry their origin's ACs "verbatim", and the mapped
  ACs are the testable form; the unit doc's AC section is the mapping's one
  home.
