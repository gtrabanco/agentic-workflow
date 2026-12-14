---
"@gtrabanco/pi-agentic-workflow": patch
---

fix(913): the worktree a session runs in carries its session stamp

`src/worktree-session.ts` writes `worktree-session@1` into the worktree's own git administration directory (`<per-worktree git dir>/aw-session.json`) on `session_start` and refreshes it on every `turn_start`. The push gate's worktree audit (`scripts/worktree-guard.mjs`) reads it and treats a worktree whose recorded owner is still alive — or whose stamp is younger than its ttl — as in flight: reported, never push-blocking, never pruned. A marker file rather than `git config aw.session`, because git's local scope in a linked worktree writes the shared config (one stamp for every worktree) and the worktree scope needs a repo-wide extension.

The extension gains one lifecycle subscription (`turn_start`) and no command, config key or skill prose. The worktree-audit scope half of the issue is repository tooling under `scripts/` and ships with the same PR.
