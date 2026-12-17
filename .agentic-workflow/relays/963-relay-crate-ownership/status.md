# Baton — 963-relay-crate-ownership

State: Active
Legs: 9 → 10
Phase: review-findings-fold (the receipt lane's repair cycle)
Location: branch `feat/963-relay-pi-package`, pushed at `0598ee6c4` (PR [#1026](https://github.com/gtrabanco/agentic-workflow/pull/1026) head == branch tip)
Progress: implementation P1–P8 done; relay final review R1 PASS (attempt 1); **review-change delivery receipt run (cycle 2, leg 9) returned REVIEW-FAIL** — 5 fix-now rows persisted in the unit doc `## Findings` (F1 draft×`never` seam contradiction in unit-route.mjs:681 — live reproducer, the only blocking citation, AC6; F2 `readOnlyHint: true` on the side-effecting dispatch tool; F3 `projectTrusted` never wired from host in relay-dispatch-tool.ts:445; F4 silent packet-log write swallow in appendTransportLine; F5 pi package README missing the delivered tool docs) + 5 report-notes + 0 proposals; marks R2 + V1–V5 + G2 (gate 23/23 PASS at `58f49630c`, manifest `28c41a0e…`) in `## Log`; corpus delta `20261217-963-relay-crate-ownership-persist-1.json` verifies (verdict PASS). The non-pass verdict was NOT receipted to the PR (its typed receipt names the reviewed head; the PR head has moved to `0598ee6c4`) — the receipt lane continues through the fold.
Evidence: `docs/features/963-relay-crate-ownership/SPEC.md` · its `## Findings` F1–F5 + `## Log` R2/V1–V5/G2 · the review report's synthesis/classification is summarized in R2
Gaps: fold F1–F5 (fold-findings' own cycle: groups, red-first tests per behavioral member, validators, path-guard checkpoint, repair-receipt emit) → the delta re-review the repair facts derive (`classifyDelta` over `c934e08b1..` head is behaviour-bearing → RE-REVIEW-REQUIRED, not skippable) → on its REVIEW-PASS, `review-receipt emit --pr 1026 --head <pushed sha> --scope-base main` → `Review:` records receipt-current → `relay closeout` routes → `/audit-pr`.
Checks: gate green 23/23 at `58f49630c` (receipt at `.agentic-workflow/gate/gate-receipt.json`; pre-push offline gate 22/22 PASS on the push of `0598ee6c4`); finder tables: fused 10 candidates / verify 0 findings with 171 suite cases + CLI surface green; `relay check` PASS; ac-hash equal to triage.
Review: attempted 2 — latest FAIL (5 fix-now, folded next); R1 review of the whole unit remains PASS (attempt 1)
Blockers: none
