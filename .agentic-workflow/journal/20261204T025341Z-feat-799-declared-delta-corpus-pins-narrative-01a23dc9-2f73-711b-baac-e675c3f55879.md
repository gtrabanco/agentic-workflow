## 2026-12-04T02:53:41Z — feat/799-declared-delta-corpus-pins — narrative

- **Commits:** 28 (`ec2ecf1c…031867ee`)
- **Files:** 46 files
- **Summary:** Del unit-lane opened from `--from-issue #799` a PR merge-ready: unit 801-delta-corpus-pins completed across relay legs (P1–P9 + coherence review). The pin test now computes `base + Σ deltas` from per-event delta files under `.agentic-workflow/corpus-deltas/` instead of freezing exact-equal counts, so concurrent units never conflict. The `corpus-delta-check` gate refuses declared-vs-measured and un-declared. The crate's Relay packet home moved to product state (`.agentic-workflow/relays/<slug>/`, P7 re-scope), the gate inventory received a new row, and the roadmap row updated. The relay leg folded 6 findings and re-reviewed the coherence review.
- **Decisions:** Owner confirmed carrier flat under `.agentic-workflow/corpus-deltas/` (D3), compaction at 24 deltas (D4), review marks in same event grammar (D5), relay legs with product-owned packet home path — cross-unit re-scope S7 (no `.pi-web/relays` in shipped surfaces, pi-web view is a local symlink) (D6), tier models read from global config (execute→deepseek-v4-flash, review→glm5.3-flash, nothing hard-coded), planning obligations split-file home because `relay obligations` reads exactly `planning-obligations.md`, P3 split into carrier-exemption + first-data-point so phase-lint accepts ≤2 files.
- **Next:** PR open: post the review-change receipt at the PR head, then `/audit-pr` for the merge gate. Roadmap row 801 issue cell corrected from `#800` to `#799`.
EOF
