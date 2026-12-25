---
"@gtrabanco/agentic-workflow": patch
---

docs(1053): tla-ts model-checking pilot — two bounded models beside the crate code

The one-off tla-ts pilot (issue #1053) lands its two `.tla.ts` model files
beside the crate code as unit evidence, never a gate: `batch-scheduler.tla.ts`
models the lane-claim rule over a bounded claim-record domain and asserts the
planner docblock's surface-conflict invariants (lane exclusivity, cross-lane
collision surfacing, append-only retention) while importing the crate's
`surfaceKey` read-only; `guard.tla.ts` exhausts `decideCommand` over the
bounded command × path domain against the guard's declared rule table. Both
runs model-check clean (batch 81 distinct states / depth 5; guard 14 / 3) and
the verdict is archived as research at `docs/research/2026-12-24-tla-ts-pilot/note.md`.
No crate surface, dependency, lockfile or gate change — the pilot's
CI-isolation duties belong to sibling #1070.
