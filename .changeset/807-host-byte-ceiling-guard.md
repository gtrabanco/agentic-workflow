---
"@gtrabanco/agentic-workflow": minor
"@gtrabanco/pi-agentic-workflow": minor
---

feat(guide-bytes): host project-doc byte-ceiling guard — a runner check for the 32,768 B AGENTS.md cut, the template guide re-cut as a map

The measured host cut (Codex 0.167.0, 2026-11-08: the whole `AGENTS.md` chain is truncated silently at 32,768 bytes) is now a recorded fact in `docs/workflow/LOADING.md` (`host-byte-ceilings@1`) with its provenance, and `runner guide-bytes` enforces the same ceiling over `template/AGENTS.md` whole-file and the repo guide ahead of its declared `host-byte-split` marker. The template guide becomes a map: its full workflow-conventions body moves to `template/docs/workflow/WORKFLOW_CONVENTIONS.md`, the loading ladder and host ceilings live in `template/docs/workflow/LOADING.md`, and both are linked from the documentation map with when-to-read lines. `init-workspace`'s wizard, upgrade route and bootstrap write run the command and warn on an oversized target guide without clobbering owner content.
