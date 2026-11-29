---
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/pi-agentic-workflow": minor
"init-workspace": minor
"unit-lane": minor
---

feat(charter): ask where the project is in its arc and what binds every unit (issue #743)

Charter layer 3 gains the two slots the requirements-quality study found missing
in every studied project: the dated **Active objective** (with the objective that
follows it) and the per-project **Standing requirements** — the list that applies
to every unit without exception, whose single owner is the charter.

- `charter state --slots "<key>,<key>"` is the lane's read: the keys the caller
  names, in that order, as `filled`, `placeholder` or `slot absent`. A guide
  written before the slot existed answers `slot absent` — a reported state, never
  an omission — and the read exits 1 when it cannot answer, so a lane records the
  degradation instead of skipping the project's own objective. The unnarrowed read
  is byte-identical and still always exits 0; the closing `CHARTER LAND` receipt
  gains the `replaced` tally.
- A `none — <why>` bank default declares that there is no default: `land` never
  stamps it as `assumed <date> — …`, the slot stays `unanswered` and joins the
  open questions, and `check` refuses a bare `none` (`row-default-no-reason`)
  because a groundless "no default" is a silent default dressed as a decision. A
  payload whose every default is that shape needs no date, since nothing is
  assumed.
- Re-answering a filled slot — the objective that shipped — is the payload's
  explicit `replace` list: it is the one shape that overwrites a filled slot
  (`replaced`), every other filled slot stays `kept`, and an entry with no
  matching answer is refused.

`init-workspace`'s interview bank carries `OBJ-06` (active objective, re-asked
when it ships or retires) and `OBJ-07` (standing requirements), the template guide
carries both slots, and the bootstrap/upgrade routes state the fail-closed landing
and the additive offer. `unit-lane`'s design step reads them as its project
headlight and records a degraded read instead of inventing an objective or a
standing list.
