# decisions.md — 947-telemetry-unit-attribution

```text
open-questions@1
id | date | type | question | blocks | search-receipt | options | route
Q1 | 2026-12-14 | open-question | Which evidence source decides a reconstructed sample's unit, and what is the honesty bar it must refuse to cross? | the attribution rule (S1) and its landing place (S2) cannot be written without the source; a wrong rule over-attributes (issue risk 1) or under-attributes silently | `rg` over docs/ + packages/agentic-workflow/src (INV-014 zero design-shaped hits); issue #947 §In scope names the three candidates; the census (E4) measured their coverage: worktree token 96/187 sessions, unit-doc token 142/187, neither 36 | A — session-window git history as the sole source (the issue's candidate 2; worktree path in the transcript's own commands is the session window's git evidence — matches the issue's "session window's git history" candidate; coverage 96/187, strong when present, absent when not) \| B — transcript command log tokens as the sole source (candidate 1; highest coverage 142/187 but noisy: read/grep commands name units incidentally, over-attributes) \| C — A with B as corroboration inside the same session window, majority-decided; ambiguous → null \| Decide for me \| Explain the options | design
```

## Decisions

*(appended at the decide stage)*

## Assumptions

- 2026-12-14 — assumed: the project root the reconstruction runs against is the same checkout whose `.worktrees/` the sessions name (the reconstruction's `--project` default is cwd; a transcript naming a worktree of another checkout attributes against the local tree's census, which stays honest because the resolved unit must EXIST in the target tree).
