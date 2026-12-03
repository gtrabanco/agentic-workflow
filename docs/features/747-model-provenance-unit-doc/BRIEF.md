# BRIEF — 747-model-provenance-unit-doc

Reviewer brief (design+plan decisions restated; the full ledger lives in
`decisions.md` and `sources.md`).

| Asked | Resolution |
|---|---|
| Relay legs or inline for execution | Owner chose **relay legs** (D1) — packet `.pi-web/relays/747-model-provenance-unit-doc/`, legs = execution phases + fresh-context coherence review |
| Carrier for `created_by` (issue S2) | Added key inside `doc-provenance@1` (D2, decide-for-me): enters `DOC_PROVENANCE_FIELDS` as an optional field; optional = old docs parse and degrade explicitly |
| Free strings vs closed vocabularies (issue design question) | Free structural data (D3, decide-for-me): shape validated, no value vocabulary exported, must-name not triggered — issue non-negotiables 3+4 |
| Charter headlight (#743) | Slots absent (D4) — alignment question skipped, does not recur |
| Reasoning effort | Written only when the host reports it (dated assumption derived from issue AC1's qualifier) |
