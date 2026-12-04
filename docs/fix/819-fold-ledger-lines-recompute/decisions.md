# 819-fold-ledger-lines-recompute — decisions

Append-only. Questions and their resolutions live here; a correction never
rewrites a line. `open-questions@1` rows carry the question, its options and
its `decision` row when answered.

## Open questions

```text
open-questions@1
id | question | requested-by | search-led-to | options | answered
Q1 | dónde vive el mecanismo que recomputa las afirmaciones del fold (extender promise-coherence / extender repair-receipt emit / filas machine-claim junto a la prosa) | owner (la issue dice "Fix direction (owner decides)") | pre-spec `docs/pre-spec/2026-12-04-819-fold-ledger-lines-recompute.md` checklist (provenance request, `questions: none`) — el árbol no decide esto | A promise-coherence extension · B repair-receipt emit extension · C machine-claim rows | 2026-12-04 20:24 — **A**, respuesta del propietario tras explicación (ask 2c489556-2a8a-48a4-a74b-963021ccf9d8); el propietario pidió explicación en la primera ronda (ask 2db3276e), se la dio la lane y eligió A
```

## Resolved

```text
open-questions@1
id | question | requested-by | search-led-to | options | answered
Q0 | ruta de hand-off de ejecución: relay legs o inline /execute-phase (router: `relay: bootstrap-needed`, seam `ask`) | unit-lane turn contract (turn triage 2026-12-04) | triage block relay-next line | inline · relay | 2026-12-04 20:19 — owner answered **relay** (ask 2db3276e-ee35-4e30-b1d3-d0d5dd90b137); packet `.pi-web/relays/819-fold-ledger-lines-recompute/`, created after Q1 closes so the baton carries the decided mechanism
```
