# decisions.md — 1053-tla-ts-model-checking-dogfooding

Ask-stage outcome: every tier-2 claim was settled by provenance or research before ask; the only owner question (relay seam) was answered in chat.

| Asked | Resolution |
|---|---|
| Q1 — execute the phases as relay legs or inline | relay legs (human owner, chat 2026-12-24 "continue and use relay legs"); packet seeded, leg 1 dispatches at the turn end |

| D3 | 2026-12-24 | decision | Q2 (owner, chat): verifier route — npm vs bunx/bun | the remaining legs (P2–P5) record the verifier route the pilot follows | live run 2026-14:28: bunx tla@0.0.23 toy.tla.ts exit 0 (3/3 distinct states, Bun 1.5.0); leg 1's recorded P1 run used npm install --no-save + bun cli.js; bunx writes only Bun's global cache | bunx tla@0.0.23 (bun-first) | scratch-prefix npm install (leg 1's run, recorded) | npx tla (Node fallback) | unit-lane

## Assumptions (dated, correctable)

- assumed 2026-12-24 — model 2 (guard) pins decideCommand's deny-set + allowlist-bypass semantics as the concrete invariant reading of the issue's "never write outside the workspace" / "never overwrite X" rules; the path-guard filesystem-write half (runPathGuard) stays outside the bounded model this pilot. Rationale: decideCommand is the pure, bounded decision function the verifier can exhaust; runPathGuard needs a filesystem fixture the pilot does not owe (issue bounds the domains). The verdict note records this scoping explicitly so #1070 can widen it later.
- assumed 2026-12-24 — model 1 models the plan-assembly core as a bounded refinement: issues × files × lanes with claim extraction modeled directly on extractFileClaims' contract (file mention → claim; any issue in a lane whose claimed file another claim already took in the SAME lane refused; cross-lane claims surface the collision), read from buildBatchPlan/extractFileClaims at design time. Rationale: extractFileClaims + the lane-exclusivity invariant is the exact stateful logic the issue names; the full buildBatchPlan (relations, rehearsal, launch slots) is beyond a bounded first pilot.

## open-questions@1
id | date | type | question | blocks | search-receipt | options | route
D1 | 2026-12-24 | decision | Q1 | the lane must choose one execution seam before any phase runs | triage block relay-seam: ask line (2026-12-24); relay reference §Bootstrap step 3 | relay legs | inline | unit-lane
D1 | 2026-12-24 | decision | (recorded) | — | owner chat answer | relay legs — packet .agentic-workflow/relays/1053-tla-ts-model-checking-dogfooding drafted, State Active, leg 1 seeded; inline declined (owner chose legs; the fresh-context per-phase boundary is the pilot's verification shape) | unit-lane
D2 | 2026-12-24 | decision | (no open question — recorded assumptions) | — | sources.md INV-006/007/008/016 | guard model = decideCommand deny-set + allowlist bypass; batch model = bounded lane-claim refinement (see Assumptions) | design
