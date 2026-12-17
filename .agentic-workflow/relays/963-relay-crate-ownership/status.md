# Baton — 963-relay-crate-ownership

State: Active
Legs: 10 → 11
Phase: P8
Location: branch `feat/963-relay-pi-package`, pushed at `492f7928c` (PR [#1026](https://github.com/gtrabanco/agentic-workflow/pull/1026))
Progress: F1–F5 folded — fold commit `33d4366e9` (F1 draft×`never` seam per-value tail in `unit-route.mjs`; F2 `readOnlyHint` dropped from the dispatch tool + shipped-adapter pin narrowed per-tool; F3 `projectTrusted` threaded from `ctx.isProjectTrusted()` through `hostTool`, default false; F4 `logWritten`/`logError` on the receipt; F5 pi README row + §Relay leg dispatch pointer); the five `## Findings` rows removed and five `## Log` F lines added (`b42d79471`); fold corpus delta declared (`4e27cff3c`, findings −5); producer `gate-receipt run` 23/23 PASS at `3954a97b8` (G3, manifest `32b44c1e…`, path-guard `fail — malformed-declaration` degraded at P8); `repair-receipt emit --pr 1026 --reviewed c934e08b1` → `RE-REVIEW-REQUIRED`, class `ceremony`, open 0, posted. E38 + `## Next` recorded (`492f7928c`). Packet decisions: `decisions.md`.
Evidence: `docs/features/963-relay-crate-ownership/SPEC.md` — `## Log` F1–F5 + E38 + G3; `## Findings` empty; `## Next` names the delta re-review
Gaps: the delta re-review (the last review attempt in the budget) — `→ Next: /review-change 963-relay-crate-ownership` at the pushed head; on REVIEW-PASS: `review-receipt emit --pr 1026 --head <pushed> --scope-base main` → `Review:` records receipt-current → `relay closeout` → `/audit-pr https://github.com/gtrabanco/agentic-workflow/pull/1026`.
Checks: producer gate 23/23 PASS at `3954a97b8`; pre-push 15/15 PASS on the `492f7928c` docs-only push; fold red-first 5 cases observed failing then green (E38); pi package 1380 pass / 0 fail; crate relay suites 135 pass; `red-first` PASS; `corpus-delta-check` PASS; `unit-doc validate` ok.
Review: attempted 2 — review-change cycle 2 REVIEW-FAIL (F1–F5, now folded) + R1 whole-unit PASS (attempt 1); the delta re-review is attempt 3 of at most 3
Blockers: none
