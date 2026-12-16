# decisions.md — 865-batch-cohesion-lanes

open-questions@1
id | date | type | question | blocks | search-receipt | options | route
(none — the pre-spec's checklist closed every row from the request, the tree and the recorded #837 probe receipt; the one placement choice the issue leaves open — inside `assignBatches()` vs its own module beside it — is the issue-constrained design step's decision, not an open question: the issue itself pins "one module, one suite, IR11", so the design pass decides it under that constraint)

## Decisions

See the `decision` rows appended above when the design pass records them (newest last).

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
justification | packages/agentic-workflow-schema/test/batch-scheduler.test.mjs | P1 | 2026-12-16 | execute-phase | AC1's red-first pair sets live in the planner's own suite (the surface the unit's Obligation OB4 and Task P1 name). P1 appends the cohesion cases before any implementation exists: the disjoint-token split, the `cohesion-split` row, the hub serialization with the hub named, and the probe's 2-wave batch-1 form. No existing case is edited or relaxed.
```

## Assumptions

- assumed 2026-12-16 — P3's module placement: the sub-grouping pass lives beside the #854 overlap pass as its own module boundary in the planner file (`packages/agentic-workflow/src/batch-scheduler/index.mjs`), one module + one suite as the issue pins; splitting it into a separate file under `src/batch-scheduler/` remains available to the executor if the pass exceeds the file's budget — the diff guard judges it at phase time.

## Design/plan journal (fused pass — decision points tagged design (D-*) / plan (P-*))

| point | stage | verdict | evidence |
|---|---|---|---|
| D-placement | design | beside the overlap pass, one module + one suite (issue-constrained; recorded as the dated assumption above) | INV-001, INV-002, CLAIM-002 |
| D-substrate | design | the CANONICAL fixture gains the file-token surface as structured fields the schema validates (AC5), not prose findings — this is what makes the substrate a real cohesion fixture | INV-006, INV-005 |
| D-untokenizable | design | an issue with no file tokens is held to its lane key (serial in its lane), never dropped, never silently parallel — the probe's conservative rule becomes the planner's rule | INV-007, CLAIM-006 |
| D-scope-retirements | design | strictly additive; zero inventory rows at base main; no retirement tasks; no `residual-promise@1` rows needed (every added surface's consumer lands in this same unit) | INV-010 |
| P-order | plan | P1 (red-first suite, observed failing) → P2 (schema vocab + fixture + README) → P3 (planner + probe graduation) → P4 (measured run → TIER_COST) → P5 (#837 comment + status row) → P6 (gate green) — topological: the suite's vocabulary case needs the schema entry only at green time, but the red commit must precede all implementation, so P1 leads | CLAIM-009, INV-013 |
| P-probe-graduation | plan | the #837 probe graduates into `scripts/cohesion-probe.mjs` with its sibling suite in this unit (AC2's condition "if graduating" — the probe reproduced the lift, so it graduates) | INV-007, AC2 |
