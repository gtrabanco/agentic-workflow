# Relay status — 947 telemetry-unit-attribution

State: Draft — awaiting approval
Legs: none → 1
Phase: P1

## Goal
Land unit attribution for reconstructed telemetry samples per the owner's A+ rule (D1): worktree evidence + unit-doc writes decide; incidental mentions never; absence or ambiguity stays `unit: null`; the rule lives in reconstruct.mjs at write time; AC1–AC4 verified, gate green, rule promoted to docs/workflow/TELEMETRY.md.

## Baton
- Branch: feat/947-telemetry-unit-attribution (worktree .worktrees/feat-947-telemetry-unit-attribution)
- Head at charter: 2e2a03391 (docs(947): acceptance criteria frozen with ac-hash)
- Design+plan COMPLETE in the conductor session: pre-spec, unit doc, triage pasted, sources.md INV-001..014, decisions.md D1 (A+ rule, cross-unit → promote to docs/workflow/TELEMETRY.md), PE-001..004, obligations O1-O3, Tasks P1-P4 lint PASS, ac-hash frozen 637e1a1a…
- Implementation NOT started: no P1–P4 work done yet.
- Next: leg 1 = execute phase P1 then P2 (red-first suite → implementation green) — read the unit doc's Tasks and the Triaged steps block; the executor contract is execute-phase's; commit per phase; run `runner diff-guard --base <merge-base> --unit 947` after each implement step.
- Then: leg 2 = coherence review + the remaining judgment steps (evidence rows, docs step incl. the TELEMETRY.md promotion, release, receipt stage).
- Watch: the reconstruction suite's fixtures use a `<PROJECT>` placeholder joined to a throwaway root (PE-001); attribution evidence reads assistant toolCall records (INV-006/PE-004); the receipt `telemetry-reconstruct@1` carries the provenance answers (PE-003).
- Runner: `runner <subcommand>` maps to the `agentic_workflow_run` codemode tool (subcommand + args array); setup-env is provisioned; memory probe degraded (session-ambiguity) — recorded, keep working.

## Review
(pending — leg 2 records the verdict here)
