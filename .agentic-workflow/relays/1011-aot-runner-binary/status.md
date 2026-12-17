# Baton — 1011-aot-runner-binary

State: Active
Legs: none → 1
Phase: P1
Location: branch `feat/1011-aot-runner-binary` @ 74a802ea6
Progress: plan frozen (phase-lint PASS 8/8); no phase executed yet
Evidence: `docs/features/1011-aot-runner-binary/SPEC.md` · its `## Log` `E` lines
Gaps: phases P1–P8, then the close-out ladder (evidence, review via coherence leg, docs, release)
Checks: `runner phase-lint docs/features/1011-aot-runner-binary/SPEC.md` · exit 0
Review: pending
Blockers: none

## Tier routing

- execute (P1–P8 legs): tier cheap · model `nan/deepseek-v4-flash` · thinking off · source `commands.execute-phase`
- coherence-review (final leg): tier strong · model `qdiv0/unlimited:z.ai/glm-5.3-flash` · thinking high · source `commands.review-change`
- resolved by `runner relay tiers 1011-aot-runner-binary --global ~/.pi/agent/pi-agentic-workflow.json` (verdict PASS); the conductor passes these as `model`/`thinkingLevel` on each dispatch.
