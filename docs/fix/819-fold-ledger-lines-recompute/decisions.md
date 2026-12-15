# 819-fold-ledger-lines-recompute — decisions

Append-only. Questions and their resolutions live here; a correction never
rewrites a line. `open-questions@1` rows carry the question, its options and
its `decision` row when answered.

## Open questions

open-questions@1
id | date | type | question | blocks | search-receipt | options | route
Q1 | 2026-12-04 | decision | Q1 — dónde vive el mecanismo que recomputa las afirmaciones del fold (extender promise-coherence / extender repair-receipt emit / filas machine-claim junto a la prosa) | human-owner | owner request (la issue dice "Fix direction (owner decides)"); pre-spec `docs/pre-spec/2026-12-04-819-fold-ledger-lines-recompute.md` checklist (provenance request, `questions: none`); respuesta del propietario tras explicación (ask 2c489556-2a8a-48a4-a74b-963021ccf9d8; pidió explicación en la primera ronda, ask 2db3276e) | **A — promise-coherence extension** (elegida, 2026-12-04 20:24) | B — repair-receipt emit extension · C — machine-claim rows (descartadas al elegir A) | unit-only
Q0 | 2026-12-04 | decision | Q0 — ruta de hand-off de ejecución: relay legs o inline /execute-phase (router: `relay: bootstrap-needed`, seam `ask`) | human-owner | unit-lane turn contract (turn triage 2026-12-04); triage block relay-next line; owner answered **relay** (ask 2db3276e-ee35-4e30-b1d3-d0d5dd90b137, 2026-12-04 20:19) | **relay legs** (packet `.pi-web/relays/819-fold-ledger-lines-recompute/`, created after Q1 closes so the baton carries the decided mechanism) | inline (descartada al elegir relay) | unit-only

## Resolved

(Q0's row is folded into the ledger above.)
