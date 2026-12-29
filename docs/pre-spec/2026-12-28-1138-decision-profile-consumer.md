# pre-spec — 1138-decision-profile-consumer

```text
pre-spec@1
id | 2026-12-28-1138-decision-profile-consumer
request | "--from-issue #1138"
shape | feature
elicitor | z.ai/glm-5.3-flash (glm family)
implementer | z.ai/glm-5.3-flash (glm family)
same-family | the session's single available family ran both sides; the lane compensates with the model-distinct review hand-off and the runner's deterministic gates
questions | none — the request names the actor (operators of #1124's companion), the observation (a donated decision endpoint reaching signal run / the resolved decisions config), the observations are issued #1138's design constraints 1–5 (fail-closed, shadow-first, operator-config-wins, provider-neutral) and the suggested shape (a planDecisionProfile/applyDecisionDefaultOn analog; for design to decide, not a prescription), and the non-goals (no consumer-side donation data moves; #1124's other work continues)
```

| field | value | provenance | receipt |
|---|---|---|---|
| user-scenario | A qdiv0 companion operator who installed the preset but has no `decisions.provider` block and no hand-copied entry gets the donated Clef 2 endpoint resolved as the decision provider when their credential exists, in shadow mode — never authority | request | issue #1138 § Why it blocks #1124 + design constraints 1–3 |
| observation | `rg -rn "getDecisionProfiles" packages --type ts` → only the seam + its test; `rg "resolveDecisionProvider" packages/agentic-workflow/src/signalone/templates.ts` → reads `decisions.provider` only. Validator: `runner forge-read issue 1138` | repository | packages/agentic-workflow/src/signalone/templates.ts:114; packages/pi-core/src/config/decision-profiles.ts |
| non-goals | Bounded: the consumer lives in the seam, names no vendor; the donated data stays in the companion; #1124's other work (P1/P2/P4, ladders) is untouched | request | issue #1138 § design constraints 4 + Dependencies |
| lane-collision | None: the worktree feat-1138-decision-profile-seam is this unit's own; the sibling worktree feat-1136 rode 2afaca33b (already merged to main); #1124's final leg only pushes that package's own PR | repository | git worktree list; docs/features/1124-qdiv0-preset-package/SPEC.md `## Log` |
| reversibility | Yes — the unit adds a pure planner + a small apply step in the consumer; reverting its own diff removes them | repository | the unit's own shape (a mirror of embed-profile's plan/apply pair) |

## Ladder (bank rows applied)

- **FEA-01 (user-scenario)** — answered by issue: qdiv0-companion operators receive the donated Clef 2 decision endpoint when their credential exists, shadow-first, operator config outranking it. The criteria are written for that actor.
- **FEA-02 (non-goals)** — bounded by the issue's constraint 4 (provider-neutral core; donated data stays in the companion) and the Dependencies note (#1124 continues; only its AC5 partial-delivery waits on this).
- **FED-03-style (observation)** — the issue's own verification recipe: `rg -rn "getDecisionProfiles" packages -- type ts` → only seam + test (no consumer). The criteria carry concrete validators: planner unit tests (withhold reasons), a config-API `resolved` merge-order test, and a `signal run` integration check that a registered donation with a present credential resolves as the provider when operator config is absent.
- **ANY-01 (lane-collision)** — `git worktree list` shows only this unit's worktree; #1124's remaining legs push its own PR, no shared-byte writes. The unit doc's `## Surfaces` names the lane keys.
- **ANY-02 (reversibility)** — a pure planner + one small apply hook mirror embed-profile's already-shipped shape; reverting the diff removes them.

## Open questions block

none; no questions — the issue is a design-ready brief, so triage and design read the cited evidence directly: the seam (`getDecisionProfiles` has no consumer, verified by the issue's `rg` recipe and the tree), the five design constraints, the suggested shape (explicitly for design to decide: a `planDecisionProfile`/`applyDecisionDefaultOn` analog to the embed pair), and #1124's D5 owner rule.
