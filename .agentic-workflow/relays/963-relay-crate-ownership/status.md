# Baton — 963-relay-crate-ownership

State: Active
Legs: 9 → 10
Phase: P8
Location: branch `feat/963-relay-pi-package`, pushed at `edc103724` (PR [#1026](https://github.com/gtrabanco/agentic-workflow/pull/1026))
Progress: implementation P1–P8 done; relay final review R1 PASS (attempt 1); review-change cycle 2 (leg 9) returned **REVIEW-FAIL** — 5 fix-now rows persisted (F1 draft×`never` seam contradiction unit-route.mjs:681, the only blocking citation (AC6, live reproducer); F2 `readOnlyHint` on the side-effecting dispatch tool; F3 `projectTrusted` never wired (relay-dispatch-tool.ts:445); F4 silent packet-log write swallow; F5 pi README missing the delivered tool) + 5 report-notes + 0 proposals; marks R2/V1–V5/G2 recorded; gate 23/23 PASS at `58f49630c` (manifest `28c41a0e…`); corpus delta verifies.
Evidence: `docs/features/963-relay-crate-ownership/SPEC.md` — `## Findings` F1–F5, `## Log` R2/V1–V5/G2
Gaps: fold F1–F5 (groups, red-first tests per behavioral member, validators, path-guard checkpoint over batch base `c934e08b1`, flips, `gate-receipt run`, `repair-receipt emit --reviewed c934e08b1`) → the delta re-review the repair facts derive → on REVIEW-PASS: `review-receipt emit --pr 1026 --head <pushed> --scope-base main` → `Review:` records receipt-current → `relay closeout` → `/audit-pr`.
Checks: gate green 23/23 at `58f49630c`; pre-push 22/22 on the `0598ee6c4` push; verify runs green (171 suite cases, `relay check` PASS, ac-hash == triage).
Review: attempted 2 — latest FAIL (5 fix-now, folding next); R1 whole-unit PASS stands (attempt 1)
Blockers: none
