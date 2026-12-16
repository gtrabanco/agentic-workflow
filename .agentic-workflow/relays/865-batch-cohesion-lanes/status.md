# Baton — 865-batch-cohesion-lanes

State: Active
Legs: 4 → 5
Phase: correction (review attempt 1 blocked, correction leg next)
Location: branch `feat/865-batch-cohesion-lanes` @ HEAD (leg-4 review record commit on top of `ff1e97129`)
Progress: **P1–P6 landed; the coherence review (relay leg 4, attempt 1 of at most 3) found ONE blocker — the cohesion colouring is inverted — and no correction has been applied yet.**
- Review attempt 1 — **BLOCKER B1**: `packages/agentic-workflow/src/batch-scheduler/index.mjs:1651` `const bucket = buckets.find((group) => group.every((peer) => !shared(number, peer))) ?? buckets[0]` never opens a new bucket from a collision, so `colour(free)` returns one bucket and `groups.length < 2` skips the split.
  - A lane whose token sets are provably disjoint and which has **no hub token** does NOT split: four disjoint `docs` issues → `docs(10,11,12,13)`, kinds `satisfied-inputs,surface-conflict×3`; two disjoint → same (`docs(100,101)`). S1 ("token sets are provably disjoint → the plan adds one reason row per subgroup") is not delivered.
  - A **colliding** free pair is placed in ONE sub-group lane presented as parallel: `docs#1(10,11,12) docs#2(13,14,15)` with `#13,#14` sharing `docs/k.md` — the opposite of what S1 forbids.
  - Why the suite is green: X1–X4 only exercise a lane that HAS a hub (the hub bucket exists, so the lane splits into hub + one fused free bucket); no case covers a hub-less disjoint lane or a colliding free pair.
  - Direction (verified, not applied — independence): drop the `?? buckets[0]` fallback so a member colliding with every open bucket opens its own; extend the suite with the two missing invariants (a hub-less disjoint lane still splits into collision-free sub-groups; a colliding pair never shares one sub-group lane). The `hubCollidesOutside` guard (hub claimant colliding with a free member → lane stays whole) is an intended default-off boundary, NOT the bug.
  - Evidence: `docs/features/865-batch-cohesion-lanes/decisions.md` § Review (attempt 1, B1) · `## Log` E20.
- Confirmed green in the same review run (attempt 1, at `ff1e97129`): `bun test packages/agentic-workflow-schema/test/batch-scheduler.test.mjs` 118 pass · 0 fail · `cd packages/agentic-workflow-schema && bun run test` 1231 pass · 0 fail · `bun scripts/local-gate.mjs --jobs 2` PASS 23 steps in 299s · live plan `validateBatchPlan` `{ok:true,errors:[]}` · determinism: two consecutive builds byte-identical · state claim keys round-trip (`10|docs#1` re-read → `claimed=true`) · the live `docs` lane splits `docs#1` 9 + `docs#2` 5 with `cohesion-split` kinds.
- P1–P6 as before: P1 red-first suite `4b103b539`; P2 `cohesion-split` vocabulary + CANONICAL fixture `779af40d2`; P3 `refineLanesByCohesion` `bc5a2a656` + `64ef204b1`; P4 TIER_COST.md measured evidence (4 waves both sides, `docs` 14 → 9+5, widest lane 14 → 12); P5 #837 comment 7759803806; P6 gate PASS at 7130f2463. The probe graduation was NOT taken; the pass lives in the planner module + suite.
Evidence: `docs/features/865-batch-cohesion-lanes/SPEC.md` `## Log` E11–E20 · `## Integration surfaces` · `decisions.md` § Review (attempt 1, B1) · the suite `packages/agentic-workflow-schema/test/batch-scheduler.test.mjs` (X1–X4) · `packages/agentic-workflow-schema/test/batch-plan.test.mjs` (#865 admission case) · measured row in `docs/workflow/TIER_COST.md` (`rg -c cohesion` → 1)
Checks: gate PASS at `ff1e97129` (299s, 23 steps) · batch-scheduler suite 118 pass · schema package 1231 pass · story fixtures for the blocker in `decisions.md`
Known pre-existing (not this unit): `packages/agentic-workflow/test/doc.structure.test.mjs` owner-parity case timing under bun (passes 19/19 under node).
Gaps: the blocker B1 above; the review budget is **1 of 3 attempts used** (attempt 1 = this review; 2 post-correction reviews remain). After the correction leg the next review attempt re-checks B1 only (plus any changed evidence), not a fresh expanding audit.
Review: attempt 1 of at most 3 — **BLOCKER B1 (colouring inverted)**; reviewed work `ff1e97129`; no correction applied. Attempt 2 is the post-correction review.
Blockers: none human-side — the correction leg can act on B1.
