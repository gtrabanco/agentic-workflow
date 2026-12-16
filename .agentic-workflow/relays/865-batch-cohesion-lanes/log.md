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
