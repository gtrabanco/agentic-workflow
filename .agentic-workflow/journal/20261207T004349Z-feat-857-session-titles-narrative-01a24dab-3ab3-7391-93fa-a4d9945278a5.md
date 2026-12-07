## 2026-12-07T00:43:49Z — feat/857-session-titles — narrative
- **Commits:** 14 (`6fc4644b…ee8c62b5`)
- **Files:** 12 files
- **Summary:** Applied issue #857 — 14 commits over main (12 feature + merge of origin/main + evidence correction). PR #860 created, mergeable, checks passing. The Pi session display name now follows the work via pi.setSessionName(). Merged origin/main resolved a duplicate roadmap row; evidence corrected the embedding-cases red to name the environment-bound variable that causes it rather than blaming a missing preset.
- **Decisions:** D2: extensions/ adapted to src/extension/index.ts (only shipped entry loads). D3: pi.setSessionName() over ctx.ui.setTitle() (display-name surface). D1: own worktree over concurrent session's draft — displaced, never merged. Evidence correction: six embedding cases red under this shell's AGENTIC_WORKFLOW_DOC_EMBEDDINGS_* variables, clean when unset — recorded as environment-bound, not pre-existing, never excused.
- **Next:** Owner review of PR #860 (https://github.com/gtrabanco/agentic-workflow/pull/860); merge, then settle the roadmap row to done through the writer.
- **Supersedes:** 20261207T000907Z-feat-857-session-titles-narrative-01a24dab-3ab3-7391-93fa-a4d9945278a5.md
