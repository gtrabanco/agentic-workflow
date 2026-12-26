---
id: 2026-12-25-1109-pi-core-extract
unit: 1109-pi-core-extract
---

# pre-spec@1 — 2026-12-25-1109-pi-core-extract

```text
pre-spec@1
id: 2026-12-25-1109-pi-core-extract
request: "Extract the Pi-free half of `packages/pi-agentic-workflow` into a new host-neutral package `@gtrabanco/pi-core`, so the workflow's routing, conductor, guards, config and state-flow logic has one home and every future host (Pi classic, Pi Roam, CLI, web) is a thin adapter over it."
shape: feature
elicitor: glm
implementer: glm
same-family: the operator runs one model family in this session (GLM, per the host environment), so the checklist and the checklist-to-plan hand-off cannot cross families; degraded and reported per the cross-family rule
questions: none — the checklist is answered from the request (issue #1109 with its owner-ordered annotation) and the repository (import graph, package manifest, gate scripts); the one design-tier question raised (Q1, signals home) routes to the design step's batched ask in the unit folder's decisions.md, never a pre-spec blocker
```

## Checklist

| field | value | provenance | receipt |
|---|---|---|---|
| user-scenario | hosts (Pi classic today; Pi Roam, CLI, web adapters planned) observe that a new host is "an adapter, not a rewrite": they import pi-core's routing/conductor/guards/config/stateflow and compose the `capabilities@1` manifest instead of keeping their own lists | request | — |
| non-goals | the Pi Roam plugin (its own issue, blocked-by this one), the 6.0 composable-core rework (#1078), any behavior change in pi-agentic-workflow's public surface | request | — |
| observation | machine-checked: `packages/pi-core` builds + is type-checked by the gate; a boundary suite fails any `@earendil-works/*`/`pi-tui` import in pi-core; `bun run test` + typecheck green in the pi package against pi-core; the capabilities derivation is byte-deterministic (same tree, same manifest bytes) | request | issue #1109 AC1–AC4 |
| lane-collision | branch `feat/1109-pi-core-extract` is fresh at `origin/main` head `ee1e4bd7`; `packages/pi-core` does not exist yet and no open unit occupies the issue's surface set | repository | `git merge-base` = HEAD; `ls packages/pi-core` → absent |
| reversibility | reversible by reverting its own diff — the unit is a move with no behavior change; the pi package's public surface (commands, prompts, skills, envelopes) is unchanged | request | issue #1109, Out of scope |

## Notes

- The owner's 2026-12-23 ordered annotation on the issue extends the scope: the
  classification/ranking/embedding donation seams (`config/presets.ts`) are core
  surface, and a decision-provider default seam (`getDecisionProfiles()`, the
  third donation kind) is born in pi-core — never added to the pi package and
  migrated later (IR6).
- The unit doc: `docs/features/1109-pi-core-extract/SPEC.md`.
