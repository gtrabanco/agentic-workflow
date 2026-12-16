# Relay status — 975 doc-index-retrieval-perf-fold

State: Active
Legs: 8 → 9
Phase: done
Location: branch feat/975-doc-index-perf-fold @ e7f8f07f8; PR #1027 opened against main (`Closes #975`, folds #867/#868)
Progress: P1 frozen (cb58ab85…). L1 P2 red. L2 P3 green + P4 red. L3 P5 GREEN. L4 P6 NOT ARMED + P7 n/a. L5 P8 negative. L6 P9 docs. L7 P10 gate (15/19, load walls). L8 P11: fixed the corrupt-store smoke red (E26: dim-funnel-ab degrades to synthetic when the store cannot be read, red case 3a5f75d9f + fix ddbce5b99), kept the AC25 store literal out of the new case + relay log (E27, fafa2e587), root-suite step green (G6), pushed, opened PR #1027, settled roadmap row 975 via the writer (`done · [#1027]`, roadmap-settle PASS 379 docs), P11 evidence e7f8f07f8/9f0d2efdc/707d2ccb3.
Evidence: SPEC.md ## Log E12–E27, G1–G6 — never copied here
Gaps: the coherence review over the whole relay result against the charter + project guidance. The live store is corrupt (E26: ~50 b-tree defects + hot rollback journal) — read-only for this relay; a side note for the owner, not a branch cost. The box's load-bound suites (doc.structure owner-parity, section.cli malformed-invocation) are the local-suite-wall-load-fragility class and pass standalone.
Checks: root-suite PASS · version-parity-content · docs-generated-projection · unit-lineage · skill-context 39 skills · journal-carrier-check · log-immutability · identity-resolved · secret-scan · temp-hygiene · tmp-gc · worktree-guard · rigidity-review · red-first PASS · obligation-tags 77 suites · perf-benchmarks 16/0 · doc-discipline 21/0 · section.cli 12/0 · roadmap-settle PASS 379 docs · unit-doc validate ok · phase-lint PASS 11/11 (fingerprint cb58ab85…)
Review: pending; attempt count 0
Leg-9 notes: this is the relay's fresh-context final review leg — review the whole result (not just the last slice) against charter + project guidance; approve when no concrete evidence-backed in-scope blocker remains. Gate: `bun scripts/local-gate.mjs --skip-network --no-bail --jobs 1`. The worktree path flickers ENOENT under the 99%-full disk — use `git --git-dir=.git/worktrees/feat-975-doc-index-perf-fold` (or `git -C` from the main checkout) if `cd` fails. Strip the 4 DOC_EMBEDDINGS vars for suites (O10). Push escape hatch used with the recorded reason: the box load walls + corrupt live store, not branch code (G6/P11).
