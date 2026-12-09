## 2026-12-09T05:09:13Z — fix/895-skill-lint-node-bun-divergence — narrative
- **Commits:** 21 (`7d961d6d…755965b3`)
- **Files:** 20 files
- **Summary:** Corrects the shared-slug entry written earlier today without --session, which the errata path could not reach at the time: its '105 call sites' census never reproduced (re-measured 188 at this head, 189 at the branch base under the shell-independent pattern) and its 'No push' line is false — the batch was pushed as 9b00cc84c..ff0e0d7f9 and then to 0ed13923e. The write door now allows exactly this: a conversation may supersede a shared-slug fragment of its own branch, so a stale repo-wide entry stops appending to docs/LOGS.md as current text.
- **Decisions:** The contract the owner chose: the shared slug still never corrects anything (a correction is a conversation's act), but a correction may name a shared entry, scoped to its branch and kind so an unrelated unit's newer entry never blocks it; the aggregator drops a superseded shared fragment instead of keeping it unconditionally.
- **Supersedes:** 20261209T034508Z-fix-895-skill-lint-node-bun-divergence-narrative-local.md
