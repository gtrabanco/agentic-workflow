# Baton — 1187-unit-doc-setsection-fail-open

State: Active
Legs: none → 1
Phase: P1
Location: branch `fix/1187-unit-doc-setsection-fail-open` @ `2bf2f573e` (base `origin/main` = `afef23b07`; worktree `/home/agent/projects/agentic-workflow/.worktrees/fix-1187-unit-doc-setsection-fail-open`)
Progress: P0 done (bootstrap) — SPEC cut (commits `882559e2e`, `1cfc59589`, `edd0208b2`, then `95e0f5b3b`/`6b5c9e6b6` order per `git log`), acceptance frozen (ac-hash `0ea65243…`), obligations ledger planned (7 rows + 1 n/a), triage pasted verbatim, Fixes row registered pending (`roadmap fixrow` CAS `432f7e1f → a07119c1`), pre-spec written, probes E1/E2/E4 recorded. The seam question answered (2026-12-31): **relay legs** (owner answer, ask form f4873221) — baton moved Active, leg 1 = P1 dispatches via `agentic_workflow_dispatch_relay` as the turn's final action.
Evidence: `docs/fix/1187-unit-doc-setsection-fail-open/SPEC.md` · its `## Log` E/P lines, never copied here
Gaps: P1 (red-first suite `packages/agentic-workflow/test/unit-doc.setsection.test.ts`) → P2 (seam implementation in `packages/agentic-workflow/src/edit/UnitDoc.ts`) → P3 (exit wiring in `packages/agentic-workflow/bin/agentic-workflow.ts`) → P4 (docs rows README + LANE_FLOW) → P5 (close-out) all open; the diff-size exception stands (`decisions.md` D2 — 519 lines/5 files at P0, real count reported per phase).
Checks: `unit-doc 1187-unit-doc-setsection-fail-open validate` ok `violations: []` · `phase-lint` PASS 6/6 (fingerprint `2e07f73d…`) · `staged-verification plan` frozen 29 commands (6 fast / 23 full) · risk tier `standard` (signals `[]`) · `relay budget` PASS once packet lands; memory probe recorded degraded (`session-ambiguity`) with the lane's own explicit-project memory save.
Review: none yet (leg 7 = coherence review per the unit doc's ladder)
Blockers: none
