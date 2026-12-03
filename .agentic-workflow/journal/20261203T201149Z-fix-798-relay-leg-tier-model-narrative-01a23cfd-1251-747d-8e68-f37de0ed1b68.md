## 2026-12-03T20:11:49Z — fix/798-relay-leg-tier-model — narrative
- **Commits:** 29 (`c1a277c5…f4c687a4`)
- **Files:** 26 files
- **Summary:** review attempt 1 of 3: fresh-context final review of relay-leg-tier-model — re-verified all ACs live (relay tiers resolves both legs through the chain, refuses closed on absent/inherit/unreadable routes, 0 bytes on stdout; ORCHESTRATE.md citation byte-identical; §Model routing inherit stanza retired; no dispatch code added), verdict BLOCKED on two docs-currency folds (F1 README relay row still describes 'read tier label' and omits --global/--project; F2 self-documenting-cli/lane.md same stale phrasing) — the review's lesson: grep the retired sentence, not the block header
- **Decisions:** The reviewer that blocks cannot be the one that rewrites the lines and then approves; a review must stay independent. Key insight: a docs-sweep grepping 'RELAY-TIERS' can never match prose restatements of the retired behaviour, only the block header. cli-coverage.test.mjs reads README rows one-way (flag advertised but never parsed), so stale description + unadvertised flag both pass.
- **Next:** fold F1/F2, review attempt 2, PR #801, /audit-pr
