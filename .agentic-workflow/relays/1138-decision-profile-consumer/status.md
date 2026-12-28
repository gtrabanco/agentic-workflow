# Baton — 1138-decision-profile-consumer

State: Active
Legs: none → 1
Phase: P1
Location: branch `feat/1138-decision-profile-seam` @ 0aa06073e (packet commit lands before leg 1 dispatches — read `git log -1` for the current head)
Progress: lane prep done (pre-spec, unit doc, fused design+plan, ledgers, snapshots spec→plan bound, phase-lint PASS 4/4, owner chose relay legs D9). No execution phase has run yet.
Evidence: `docs/features/1138-decision-profile-consumer/SPEC.md` · its `## Log` E lines, never copied here
Gaps: P1 (pi-core decision materialization: env vocabulary + planDecisionDefaultOn/applyDecisionDefaultOn, red-first), P2 (crate reader fallback), P3 (qdiv0 apply site), P4 (verification), then the fresh-context coherence review leg, then the final ladder (push + PR + receipt).
Checks: `runner relay check 1138-decision-profile-consumer` · exit 0
Review: pending
Blockers: none
