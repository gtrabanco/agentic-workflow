# Pre-spec 2026-12-14-919-ac-discriminated-at

```text
pre-spec@1
id: 2026-12-14-919-ac-discriminated-at
request: "NEW FEATURE: acceptance criteria demonstrated at the user-visible surface + discriminated-at rule — an AC validator counts only when a recorded run shows it fails under mutation (issue #919, body read verbatim via runner forge-read issue 919)"
shape: feature
elicitor: glm
implementer: glm
same-family: solo authoring session — one family ran the whole lane, no second family available
questions: none — every checklist row below is answered by the request, the tree or the docs; the two remaining shape questions (record grammar/home, machine-check carrier) are design-tier and belong to DESIGN.md's batched ask, not here
```

| field | value | provenance | receipt |
|---|---|---|---|
| user-scenario | The lane's planner and reviewer (agents), and the owner auditing a merged unit: a criterion the Evidence/E-line rows claim `verified` counts only when the record shows the validator actually failing under mutation (broken → red, restored → green), and an AC a command can settle is demonstrated through the user-visible surface the criterion's scenario names — never an internal function the scenario never calls | request | issue #919 §What, rules 1–2 with the montra-hr F1/F2 field data |
| non-goals | bounded: no whole-suite mutation mandate (that is #840's ladder), no automatic mutation tooling (possible follow-up once the record format exists), no retroactive re-judgment of merged units, no second ledger family, no #918 stage integration | request | issue #919 §Non-goals + this unit's SPEC §Non-goals |
| observation | the machine check's refusal on an AC-evidence row with no discrimination record (red-first suite proves it), the S5 carrier naming both rules, the gate-inventory row naming the carrier, and the root suite green at the head | request | issue #919 §Shape ("The machine check: either as a runner gate-extension per #833's graduation table, or a new row in GATE_INVENTORY"); SPEC §Acceptance criteria AC1–AC6 |
| lane-collision | none: the batch plan degrades #919 to `surface-unknown` (advisory); the two open PRs (#936, #941 legs) occupy different surfaces (scripts redaction/audit; skills presets + ROADMAP notes) | repository | `runner batch-scheduler --json-only` degraded rows + `gh pr view 936 941 --json files`, 2026-12-14 |
| reversibility | yes — reverting the branch's own diff restores the prior contract text, the template and the inventory; the new scripts/ pair is additive | repository | the unit's planned touch set (SPEC §Tasks Relevant files) |

## Verify-before-designing receipts (the issue's IR10 items)

- S5 wording confirmed: `skills/verification-contract/SKILL.md` §"Every
  criterion names its demonstrating command (S5)" carries the **"no command, no
  claim" admission rule** — the rules extend that text; nothing is duplicated.
- Historical E-line census: 40 `E` lines across unit docs, 4
  discrimination-shaped (the ad-hoc practice is thin) — the grammar accepts
  what the lane already writes (`discriminated-at: <sha>` beside the row), it
  never demands a new ledger family.
- Obligation interplay: an obligation row's `verified` status is judged at
  review (`audit-pr` close, #842); this rule hardens what `verified` may mean —
  an obligation row citing an undiscriminated validator caps at advisory like
  any AC-evidence row. The obligation ledger's shape stays untouched
  (`skills/pre-execution-review/references/LEDGERS.md` owns it).
