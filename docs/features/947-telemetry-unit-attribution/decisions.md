# decisions.md — 947-telemetry-unit-attribution

open-questions@1
id | date | type | question | blocks | search-receipt | options | route
Q1 | 2026-12-14 | open-question | Which evidence source decides a reconstructed sample's unit, and what is the honesty bar it must refuse to cross? | the attribution rule (S1) and its landing place (S2) cannot be written without the source; a wrong rule over-attributes (issue risk 1) or under-attributes silently | `rg` over docs/ + packages/agentic-workflow/src (INV-014 zero design-shaped hits); issue #947 §In scope names the three candidates; the census (E4) measured their coverage: worktree token 96/187 sessions, unit-doc token 142/187, neither 36 | A — session-window git history as the sole source (the issue's candidate 2; worktree path in the transcript's own commands is the session window's git evidence — matches the issue's "session window's git history" candidate; coverage 96/187, strong when present, absent when not) \| B — transcript command log tokens as the sole source (candidate 1; highest coverage 142/187 but noisy: read/grep commands name units incidentally, over-attributes) \| C — A with B as corroboration inside the same session window, majority-decided; ambiguous → null \| Decide for me \| Explain the options | design
D1 | 2026-12-14 | decision | Q1 | human-owner | ask_user form 21aff0a7-7439-4b0b-b548-37914fc84e31, answer "selected A+" (second form; the first answer was a language clarification, re-asked in Spanish) | **A+ — worktree + unit-doc writes decide; incidental mentions do not; ambiguity refuses to `unit: null`** — the worktree path a session's own commands carry is the strong evidence; a `docs/(features|fix)/<NN-slug>/` token counts only when the transcript shows the session WROTE there (edit/write tool calls on paths under that directory), never from a read/grep mention; a session naming several units is unattributable | discarded B (raw token mention — the census demonstrates the over-attribution: one session naming three units would count for all three) and C (adds code and suite surface for no extra coverage: when A decides, corroboration is unnecessary; when A is absent, there is nothing to corroborate) | cross-unit → promoted to `docs/workflow/TELEMETRY.md` in this unit's docs step (the attribution rule binds every future writer of reconstructed rows, not this unit alone)

## Decisions

See the `decision` rows appended above (D1 recorded 2026-12-14 — the A+ attribution rule, cross-unit scope).

D2 | 2026-12-14 | guard-owned exception (recorded, never forced) | — | `runner diff-guard --base e18a41efb --unit 947` exit 1: `DIFF-GUARD BREACH — 947` `Lines: 664 > 400 · Files: 18 > 8`; the range is the whole unit lane (design docs, the relay packet and the two phase commits), while what leg 1 authored is 8 files / +381 −13 (source +84 −1 in reconstruct.mjs and its twin, the query suite +55, the reconstruct suite +87, the five transcript fixtures +31) | unit-only | no honest split exists: the attribution rule and the suites that judge it are one behaviour (a P1/P2 cut would park a red head), and the design/packet commits the range carries were already isolated; nothing was shrunk, `--max-lines` was never raised, the guard's own block is reported verbatim in the unit doc's `## Log` (E10) | splitting the phases further (does not reduce the base→head count); raising `--max-lines` (fix 356's own rule: that is forcing the number); trimming the suite (the anti-gaming failure the guard names) |

## Assumptions

- 2026-12-14 — assumed: the project root the reconstruction runs against is the same checkout whose `.worktrees/` the sessions name (the reconstruction's `--project` default is cwd; a transcript naming a worktree of another checkout attributes against the local tree's census, which stays honest because the resolved unit must EXIST in the target tree).

```text
residual-promise@1
surface | consumer | date | owner
`docs/ROADMAP.md § Features row 947` | unit:docs/features/947-telemetry-unit-attribution | 2026-12-14 | unit-lane plan P4 (release settle)
```
