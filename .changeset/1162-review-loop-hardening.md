---
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/agentic-workflow-schema": minor
"@gtrabanco/pi-agentic-workflow": minor
"review-change": minor
---

fix(1162): the review loop's leak channels close at their seams (S1·F first)

The receipt now carries the strength its consumer is trusting. `review-receipt
emit`/`render` take `--degraded-axes "<comma list>"`; when strictly more than
half the applicable axes degraded, the receipt body carries the presence-keyed
line `- Topology: `degraded-inline` (axes left inline: …) — the consumer reads
the strength it is trusting`. A clean run's receipt bytes stay byte-identical
(D1), and `review-receipt verify` reports `topology` beside the status so the
merge gate reads the strength without re-parsing the body.

`REVIEW_TOPOLOGY_MARKERS` lands in
`packages/agentic-workflow-schema/src/vocabularies.ts` as the vocabulary's one
home (`vocabulary-residency@1`); the crate's `review-receipt` imports it and
`review-change/SKILL.md` documents the marker. This is the first slice of the
review-loop fold (issue #1162); the remaining slices land in the same PR.
