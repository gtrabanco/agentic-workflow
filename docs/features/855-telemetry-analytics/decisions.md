# decisions.md — unit 855-telemetry-analytics

## Stage 3 — ask

```text
open-questions@1
id | date | type | question | blocks | search-receipt | options | route
none — no questions: the tracked issue names the deliverables, surfaces and ACs (receipts on each SPEC claim), the owner comment adds the reconstruction items (S9), and the chat turns added the privacy posture (S10/S10a/S14) and the default-in-scope corpus (S13) verbatim; the remaining choices — PR-detection method, anonymity granularity, writer shape, retention — are design-tier and ride the fused design+plan pass, with one per-session no-unit question surfaced at design if the tier-0 receipts cannot settle it
```

## Decisions

```text
D1 | 2026-12-06 | decision | — | human-owner (chat directive, 2026-12-06, verbatim en el Log L7) | este archivo + SPEC `## Log` L7 | **Hold de ejecución**: no se arranca la implementación (ni el fused design+plan pass) hasta que #842 (PR #851, abierta) y #854 (rama fix/854-batch-scheduler-file-overlap-collision, commit b1f522c07, PR aún no abierta) aterricen en main — sus cambios pueden solapar superficies de telemetría/planificador y el owner quiere incorporarlos antes para evitar merge-conflicts | implementar ya y resolver conflictos después (descartada: directiva explícita del owner) | unit-only (la condición es de calendario, no de diseño)
```

## Assumptions

| id | date | assumption | correctable |
|---|---|---|---|
| A1 | 2026-12-06 | PR detection tries the offline methods first (branch-name patterns, then `gh` when the project has it); a network-less project gets an absent PR, never a guessed zero or a hung session | yes — a design decision with the same ask closing it |

## Reviewer brief

| Asked | Resolution |
|---|---|
| none — every question was settled by the tracked issue, the owner comment or the chat turns (receipts in the SPEC's Specs section) | — |
