# Progress log

Append-only, kinds per `log-kind@1` (SPEC's `## Log` is the collapsed carrier; this file is the working log the carrier folds from).

- **P0** — 2026-12-27 — unit folder cut from the template, pre-spec decision D1 recorded, tier computed (E1/E2), triage pasted. No byte changed on any target surface.

## Planning evidence

The closed column order and vocabularies are owned by `skills/pre-execution-review/references/LEDGERS.md`.

| PE | status | claim | evidence | read | decision |
|---|---|---|---|---|---|
| PE-001 | known | The one-shot bullet orders "pays **no review pass**", so sessions read ceremony-reduction as review-elimination and identical-model work | `skills/triage-issue/references/ISSUE_PROCESS.md:163` (sed read) | 2026-12-27 | S1 target — replaced with the shrink-don't-remove + distinct-model record |
| PE-002 | known | The independence table answers "a different model is not [the requirement]" with no floor beside it; the diversity label vocabulary proves the label exists (`cross-model`) but nothing orders it for the review pass | `skills/pre-execution-review/references/POLICY.md:18,21` | 2026-12-27 | S2 target — cites ORCHESTRATE's floor instead of restating (IR11) |
| PE-003 | known | ORCHESTRATE's review-authority rule owns the "never weaker" floor; distinctness belongs beside it, one home | `skills/unit-lane/references/ORCHESTRATE.md:33-37` | 2026-12-27 | rule home chosen here (D2) |
| PE-004 | known | Relay inline/degraded (`relay: unavailable` → `/execute-phase` hand-off) and seam values `inline`/`never` never mention which model the review step runs on | `skills/unit-lane/references/RELAY.md` §Degradation, §The seam's default | 2026-12-27 | S3 target — floor stated per route |
| PE-005 | known | `resolveTierReference` resolves each leg kind independently; identical models across `execute`/`coherence-review` resolve silently | `packages/agentic-workflow/src/passes/resolve.ts:348-420` + `src/relay/dispatch.ts:255-303` | 2026-12-27 | P2 advisory target |
| PE-006 | known | The relay dispatch block already carries degradation lines (`transport-degraded:`), so an advisory line family exists | `packages/agentic-workflow/src/relay/Packet.ts:558-599` | 2026-12-27 | the advisory rides the same family — no new envelope field |
| PE-007 | known | #1004's owner family challenge already recorded "review must be >= executor, never weaker — balanced keeps glm5.3-flash review-head with a same-family exception declared" | `docs/LOGS.md:13931` | 2026-12-27 | precedent: same-family needs a *declared*, dated exception — never silent |
| PE-008 | known | The compressed-lane modulation fuses review into "one fused review run" — silent on which model | `skills/execute-phase/references/risk-tiers.md:79-87` | 2026-12-27 | one clarifying clause; the pass stays one, the model floor applies |
| PE-009 | known | `aw-apply`'s routing box points at the one-shot record ("this skill's ledgers and review machinery do not run for it") | `skills/aw-apply/SKILL.md:108` | 2026-12-27 | re-point at the corrected record; the review pass it skips is the *pack* ceremony, not the independent judgment |
| PE-010 | known | Relay balance: per-phase inline hand-off keeps one session on the conductor's model by design (context continuity, S1) — the fix keeps continuity and moves only the review's model | the issue request itself | 2026-12-27 | continuity wins for plan/implement; distinctness is owed at every judged step |

- **P1 (impl, 2026-12-27)** — surfaces implemented: ORCHESTRATE gains the model-distinctness floor beside the review-authority rule (one home, D2); POLICY's independence table cites it and orders the recorded-exception `same-model` label; ISSUE_PROCESS's one-shot bullet replaced ("pays no review pass" → the one fused review pass on a distinct model, ORCHESTRATE cited, record gains the both-models line); ISSUE_WORKFLOW's row reads the corrected route; RELAY's seam table carries the inline-routes discipline paragraph and Degradation names the floor; risk-tiers' compressed lane + both _TEMPLATE SPEC twins + unit-lane/STEPS.md state the fused review's distinct model; relay-packet.test.ts advisory regex corrected (recorded-exception wording).
- **P2 (impl, 2026-12-27)** — Packet.ts: `modelDisciplineAdvisories` added; `tiersOf` prints the `+ model-discipline:` line under the block; `checkPacket` composes the same advisories beside the dispatch line (both-kind resolution, advisory-only, verdict unchanged).
- **P3 (2026-12-27)** — docs currency: aw-apply's routing box clarifies the pass it skips is the pack ceremony, never the flow's own distinct-model review; budgets re-pinned (triage-issue reference ceilings 6783→7558 est, 406→455 lines, recorded hand edit naming the growth source); changeset `1136-one-shot-relay-model-discipline.md`. Observed: `runner skill-context` PASS 40 skills; lane suites still 32+86 pass.
