# Baton — 758-flow-loop-semantics

State: Complete
Legs: 3 done → none
Phase: done
Location: branch `feat/758-flow-loop-semantics` @ dc1607821
Progress: All 3 execution phases (P1–P3) complete, coherence review (1 attempt) with 1 folded finding (F1: addSubIssue→addBlockedBy corrected on #766). All ACs verified — AC-S1 (5/7 ≥ 3/1), AC-S2 (10 ≥ 4), AC-S3 (9 ≥ 3 + forge #766 exists with native blocked-by 758). PR #767 opened against main (Closes #758), roadmap row 758 settled to `done`. Verify PASS (spec-by-reference shape).
Evidence: `docs/features/758-flow-loop-semantics/SPEC.md` · its `## Log` E/P/R/F/G/V lines; PR `#767` · `docs/ROADMAP.md`
Gaps: none — the finish line (ac-hash `dc1b2f7c0035f6e405a2723e7efd3487ec0a1f0edbee69bf7574936c8c595190`) reproduced at HEAD.
Checks: `relay check 758` → PASS (fingerprint 367157f69a18d871) · `verify SPEC.md` → VERIFY PASS · `docs-generate --check` → PASS · `acceptanceState` → match · `roadmap-check` → PASS
Review: complete — 1 attempt, 1 finding folded, zero open findings. Two-cycle cap not exceeded.
Blockers: none. PR merge is the owner's action.
Notes: Pre-existing carrier defect on main (journal fragment at `eb9ba3f6f` not newline-terminated, issue #763) blocks `journal aggregate --check` — forces `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` escape on push. Hand-repair refused by aggregator-only gate (log-immutability). Documented in unit doc G1 line.