```text
open-questions@1
id | date | type | question | blocks | search-receipt | options | route
D1 | 2026-12-03 | decision | none-open — owner chose relay legs for the execution hand-off (triage relay-seam ask) | — | triage block `relay: bootstrap-needed` (unit doc §Triaged steps, 2026-12-03) | — | human-owner · where: this session's chat, reply "Por qué no corres el legs usando pi-relay?" · chosen: relay legs via pi-web Relay packet, legs = execution phases + fresh-context coherence review · discarded: inline `/execute-phase` hand-offs (owner preference) | unit-only
D2 | 2026-12-03 | decision | Q-internal: carrier for created_by — added to `doc-provenance@1` vs a sibling block (issue S2 routes this to design) | decided here, see below | packages/agentic-workflow-schema/src/doc-provenance.ts:53 (`DOC_PROVENANCE_FIELDS` closed list), :264-269 (`unknown-field` refusal — any new key must enter that list); skills/unit-lane/SKILL.md §1 (the stamp is written at creation and at a re-cut only — exactly `created_by`'s duty timing); issue #747 §In scope | added key to doc-provenance@1 — one carrier, one reader, the existing stamp-timing rule covers the duty, optional key keeps old docs parsing · sibling block — new grammar family, new normative rows, two readers, no separation benefit · Decide for me \| Explain the options | decide-for-me (lane design pass): added key inside `doc-provenance@1` — the issue lists it first, the stamp's creation-only writer matches `created_by`, and optional-key degrade is native to the existing parser (missing-field only fires on the required four) | unit-only
D3 | 2026-12-03 | decision | Q-internal: free strings vs two closed vocabularies for `tool`/`reasoning_effort` (issue design question; "the schema's must-name rule decides") | decided here, see below | AGENTS.md §Normative surfaces (`must-name` column — binds every value of an exported vocabulary to a surface that orders it); issue #747 non-negotiables 3+4 (values are data, never prose; no provider name privileged) | closed vocab — every host/model/effort value pinned in normative-surfaces, churns every new tool or level, breaks foreign hosts · free structural data — shape validated (tool string, model{name,version} strings, optional effort string), no value vocabulary exported, must-name not triggered · Decide for me \| Explain the options | decide-for-me (lane design pass): free structural data — no vocabulary const is published for values (non-negotiable 4 says no name is privileged; a closed list would refuse the next host by design); the must-name rule is answered by not publishing one | unit-only
D4 | 2026-12-03 | decision | grace stated holiday-active: charter headlight slots absent (issue #743 read) | — | runner charter state exit 1: `Active objective: slot absent`, `Standing requirements: slot absent` (2026-12-03) | n/a skip recorded with the read's reason — the lane never invents the objective or the standing list · Decide for me \| Explain the options | decide-for-me: recorded skip, does not recur (design asked once) | unit-only
```

## Assumptions

- assumed 2026-12-03 — `reasoning_effort` is written only when the host reports it (issue AC1's own qualifier "when the host reports it"); the field stays absent otherwise, degraded like any unset key. Correctable by the owner.

## residual-promise@1

```text
residual-promise@1
surface | consumer | date | owner
created_by-in-doc-provenance@1 | unit:doctor-journal-consumers (S4 delivers the field's first readers this same unit) | 2026-12-03 | 747-model-provenance-unit-doc
```
