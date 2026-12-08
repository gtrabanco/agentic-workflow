## 2026-12-08T04:38:16Z — feat/859-extensible-command-surface — narrative

## Summary

The session continued Relay "859-cli-extension-registry", leg 13 (the merge-gate
review). The review at head `171099db1` found six rows (F7–F12). The owner
ordered **fold-all** (ask `9b965a0e`), so the fold ran in four commits
(`b2e7db14e`, `d4894aebb`, `323b72788`, `cf1d018c5`) with the producer gate
running green for the first time on this branch —
`local-gate: PASS — 22 step(s) in 1004s`. `repair-receipt` posted
`RE-REVIEW-REQUIRED` at `cf1d018c5` with `open: 0`; leg 14 was dispatched to a
fresh context.

## Decisions

- **F7**: the seam now hands every registered command its own owner
  (`context.extension` from the registration's source). The regression case
  landed red-first (`b2e7db14e`, `5 pass 1 fail`), as IR4 requires.
- **F8**: the published `force` option was **deleted** (S8), not repaired —
  registrations cannot be unregistered; `resetExtensionsCache()` is the door the
  docstring names.
- **F9**: the two allowlist rows the `1bb468e97` merge deleted are restored
  verbatim from `origin/main` (+14/0, no deletions). Root cause: the conflict
  resolution kept the branch's side, silently dropping the rows. **No gate step
  audits that file's coverage**, so a green gate never would have caught it.
  (F9 is the CRITICAL row of the batch.)
- **F10–F12**: drifted record cells corrected (exit code 2, 26 keys, seven
  `verify` violations). Escalated to one class row (F13: `stale record cells`).
- **D27**: the gate going green also settles D25 by measurement — the foreign
  `worktree-guard` red was another session's trees and that session pruned them,
  so nothing was ever owed here.

## Next

Leg 14 is dispatched in a fresh context (the re-review, delta mode over
`171099db1..cf1d018c5`, then the receipt and `audit-pr-gate`). Once a
`REVIEW-PASS` is posted, the merge of PR #883 remains with the owner.

**Status words:** PR #883 is open, awaiting the re-review leg 14 to complete, then
the owner's merge.
