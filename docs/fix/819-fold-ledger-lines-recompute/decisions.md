# 819-fold-ledger-lines-recompute — decisions

Append-only. Questions and their resolutions live here; a correction never
rewrites a line. `open-questions@1` rows carry the question, its options and
its `decision` row when answered.

## Open questions

```text
open-questions@1
id | question | requested-by | search-led-to | options | answered
Q1 | where the mechanism that recomputes the fold's claims lives (extend promise-coherence / extend repair-receipt emit / machine-claim rows next to the prose) | owner (the issue says "Fix direction (owner decides)") | pre-spec `docs/pre-spec/2026-12-04-819-fold-ledger-lines-recompute.md` checklist (provenance request, `questions: none`) — the tree does not decide this | A promise-coherence extension · B repair-receipt emit extension · C machine-claim rows | 2026-12-04 20:24 — **A**, the owner's answer after an explanation (ask 2c489556-2a8a-48a4-a74b-963021ccf9d8); the owner asked for an explanation in the first round (ask 2db3276e), the lane gave it and chose A
```

## Resolved

```text
open-questions@1
id | question | requested-by | search-led-to | options | answered
Q0 | execution hand-off route: relay legs or inline /execute-phase (router: `relay: bootstrap-needed`, seam `ask`) | unit-lane turn contract (turn triage 2026-12-04) | triage block relay-next line | inline · relay | 2026-12-04 20:19 — owner answered **relay** (ask 2db3276e-ee35-4e30-b1d3-d0d5dd90b137); packet `.pi-web/relays/819-fold-ledger-lines-recompute/`, created after Q1 closes so the baton carries the decided mechanism
```
