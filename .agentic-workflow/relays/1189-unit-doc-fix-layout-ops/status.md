# Baton — fix/1189-unit-doc-fix-layout-ops

State: Complete
Legs: 1 → 2
Phase: done
Location: branch `fix/1189-unit-doc-fix-layout-ops` @ b1a007387 (base
`origin/main` = d0423cdfb; worktree
`/home/agent/projects/agentic-workflow/.worktrees/fix-1189-unit-doc-fix-layout-ops`)
Progress: all of P0–P5 landed, the coherence review ran green, and the
close-out ladder is done. What shipped across the two legs:
cut `037caa2bb` + `92b3947e0`; red-first suite `6ba1c26be`; seam `7c980fa5b`
(the four write arms resolve through `resolveUnitDoc`; `create` resolves a
fix-tree-only slug); exit pins + readback `f864f612b`; docs `e3bb0f9ea`;
close-out in-doc `66c8a7815`; relay baton commits; coherence review R1
`1c0b173e4` (verdict PASS, 3 report-notes); the session-narrative fragment
`b6ba2676f`; the coverage row `65d92dfc7`; the corpus-delta carrier
`7fa35c6d0`; the gate evidence `589823239`; the Fixes-row settle + projection
`b1a007387` (head).
PR: [#1210](https://github.com/gtrabanco/agentic-workflow/pull/1210) —
`Closes #1189`, unit doc as the verification record, pushed branch at the head.
Seam: relay legs (owner answer, ask 36bb1f2a, 2027-01-02) — recorded in the
packet's log as the L0 approval.
Evidence: docs/fix/1189-unit-doc-fix-layout-ops/SPEC.md `## Log` E2/E4/E5 and
R1; `## REVIEW-VERDICT (2027-01-02)` PASS; `planning-obligations.md` OB1–OB5
verified + 1 n/a.
Review: receipt current at b1a007387a5c4ee70510e302ae9ef3fd7bad5d95 · pr https://github.com/gtrabanco/agentic-workflow/pull/1210
Checks (at b1a007387): local gate PASS (16 steps, pre-push) after the full
21-step gate PASS at 589823239; `unit-doc validate` `{"ok":true,"violations":[]}`;
`phase-lint` PASS 6/6 (fingerprint 0549bb4360…); `bun test` unit-doc.setsection
18/18 · section-hash + provenance + edit 71/71; `typecheck` clean (493 files);
`docs-generate --check` PASS; `relay obligations` PASS (0 open);
`lint-changeset` ok; `version-parity-gate --content` PASS; `red-first` PASS;
`test-obligation-tags` PASS (89 suites); `corpus-delta-check` PASS;
`reading-coverage` green; `roadmap-settle` PASS; `review-receipt verify --pr
1210` current.
Pre-existing at origin/main (report-only, not caused): `normative-drift` reads
README's 40-skill count against the 41-skill tree; `cli.seam`+`cli.surface`
together show 1 ordering failure.
Blockers: none.
