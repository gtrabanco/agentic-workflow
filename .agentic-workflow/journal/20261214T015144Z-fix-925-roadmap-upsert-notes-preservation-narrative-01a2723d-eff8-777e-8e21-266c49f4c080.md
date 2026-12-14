## 2026-12-14T01:51:44Z — fix/925-roadmap-upsert-notes-preservation — narrative
- **Commits:** 11 (`6487e91f…36a0fb57`)
- **Files:** 15 files
- **Summary:** The fix/925 branch's push was blocked by a stale pre-push hook that passed --push-ref, an argument local-gate.mjs no longer accepts (it only takes --push-base); the gate errored on the unknown flag before any step ran. Reinstalled the hook with bun scripts/local-gate.mjs --install-hook and re-pushed: the gate passed all 15 steps in 19s and origin moved 624a16eb4..36a0fb579.
- **Decisions:** Reinstalling the hook rather than editing it — the guide names --install-hook as the repair path for a checkout carrying an old hook, and the script's own template is the current source of truth; no code change was needed because the failure was purely the installed hook's drift.
- **Next:** PR #958 awaits the owner's merge; nothing else open on this branch.
