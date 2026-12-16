# Log — 865-batch-cohesion-lanes

## Leg 0 (bootstrap) — 2026-12-16

- Packet created after the lane's planning turn (commit 04bd1ecfb): unit doc triaged (phase-lint PASS 6/6, ac-hash frozen ca3d9922), fused design+plan run (E10), obligations OB1–OB4 planned.
- Owner answered the seam question: **relay legs**. Baton moved to `State: Active`, leg 1 seeded (Phase: P1).
- Next: dispatch_relay(packet: ".agentic-workflow/relays/865-batch-cohesion-lanes", leg: "1") as the turn's final operational action.

## Leg 1 — dispatch prelude (2026-12-16)

- Dispatch reference resolved: tier cheap · model nan/deepseek-v4-flas… thinking off · source .pi/pi-agentic-workflow.jsonc commands.execute-phase (the configured cheap tier, owner decision 2026-10-12).

## Leg 1 — P1 red-first (2026-12-16)

- Slice chosen: **P1 only** — the red-first cohesion suite. It advances the finish line because every later phase (P2 vocabulary, P3 planner pass) hangs off the invariants AC1 demands land alone and observed red.
- Appended four cases to `packages/agentic-workflow-schema/test/batch-scheduler.test.mjs` (X1–X4) after the existing 114: the disjoint-token split into sub-group lanes, the `cohesion-split` reason row per split member, the hub (≥3 lane-mates) serialization with the hub named, and the sub-group lift (disjoint rows not queued behind the hub lane). No existing case edited or relaxed.
- Added the `path-protection-records@1` justification row for the protected test path to `docs/features/865-batch-cohesion-lanes/decisions.md` (parses `ok: true`).
- **Red commit `4b103b539`** (suite alone, no implementation): `bun test …batch-scheduler.test.mjs` → 114 pass · 4 fail · 118 tests. Failures are the four new cases; nothing else moved.
- **Record commit `bb6b25b76`**: unit-doc `## Log` E11 (the red run + justification) and E12 (path-protection record), `## Next` moved to P2. `runner unit-doc validate` ok · `runner phase-lint` PASS 6/6 (fingerprint unchanged 46fe51d5…) · `scripts/red-first.mjs` PASS.
- Checks: schema package `bun run test` → 1226 pass · 4 fail (the same four, red by design).
- Decisions: P1's suite lands in the planner's own suite (the surface AC1, OB4 and Task P1 name), not a new file — the issue's one-module-one-suite constraint. The path-protection record is justified under `execute-phase` per the grammar.
- Next: leg 2 continues at **P2** (the `cohesion-split` vocabulary entry in `BATCH_REASON_KINDS` + the CANONICAL fixture's file-token surface, its strict-Ajv cases, README prose), then P3 makes X1–X4 green. No blocker.

## Leg 2 — P2 vocabulary + fixture surface (2026-12-16)

- Slice chosen: **P2 only** — the additive `cohesion-split` reason kind plus the CANONICAL fixture's file-token surface and the documentation currency. It advances the finish line because AC3/OB2 need the kind published and Ajv-admitted before P3's planner pass can emit it, and AC5 needs the fixture substrate.
- `BATCH_REASON_KINDS` + the draft-07 `batch-plan.schema.json` reason-kind enum gain `cohesion-split` (`packages/agentic-workflow-schema/src/batch-plan.ts`, `batch-plan.schema.json`; vocabulary only, `BATCH_PLAN_VERSION` stays 4); `src/index.ts` re-exports through the existing `BATCH_REASON_KINDS` line. The schema JSON description names #854/#865's two additive kinds.
- The CANONICAL fixture in `packages/agentic-workflow-schema/test/batch-plan.test.mjs` gains a `docs` lane (batch 1) whose row carries `reason: { kind: "cohesion-split", detail: "sub-group docs/a-b — token-disjoint from the hub claimants; hub docs/workflow/SKILL_AUTHORING.md" }`; the pinned `BATCH_REASON_KINDS` deep-equal gains the entry; a new strict-Ajv admission test `batch-plan: the cohesion-split reason is published and admitted (#865)` mirrors #854's.
- Documentation currency: `skills/batch-scheduler/references/PLAN.md` `issue.reason.kind` row + constraint 6 carry the cohesion clause; `skills/batch-scheduler/SKILL.md` gains the `cohesion-split` guardrail paragraph; `README.md` + `docs/workflow/SKILLS.md` planner rows name the sub-group split; `docs/workflow/SKILL_CONTEXT_BUDGETS.json` re-bases batch-scheduler to ceil(3276×1.1)=3604 / ceil(4063×1.1)=4470 with a named growth-source row; `docs/generated/units.md` re-projected (`runner docs-generate`).
- **Commit `779af40d2`** (implementation + docs currency). **Record commit `ac9cb7cfc`** (unit-doc Log E13/E14, OB2 verified, integration surfaces P2 landed, `## Next` → P3).
- Checks: schema package `bun run test` → 1227 pass · 4 fail (the four P3 red cases X1–X4, red by design) · `normative-drift` + `vocabulary-parity` 62 pass · `runner skill-context` PASS 39 skills · `runner skill-context --documents` PASS 9 docs · `runner docs-generate --check` PASS · `scripts/red-first.mjs` PASS · `runner unit-doc validate` ok · `runner phase-lint` PASS 6/6 (fingerprint 46fe51d5…) · `bun test tests/{skill-lint,vocabulary-probe,residue-dimensions,workflow-docs-index}.test.mjs` 73 pass. The pre-existing `packages/agentic-workflow/test/doc.structure.test.mjs` owner-parity case times out under bun on HEAD (unrelated, node passes 19/19).
- Decisions: `cohesion-split` is vocabulary-only (no field, version 4) per #854's precedent; the budget re-base followed the manifest's own `ceil(measured × 1.10)` arithmetic (the `promise-coherence` gate recomputed ceil(4063×1.1)=4470, not 4469 — fixed).
- Next: leg 3 continues at **P3** — the sub-grouping pass in `packages/agentic-workflow/src/batch-scheduler/index.mjs` making X1–X4 green, plus the #837 probe graduation (`scripts/cohesion-probe.mjs` + sibling suite). No blocker.
