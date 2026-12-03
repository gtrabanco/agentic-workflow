# 801-delta-corpus-pins — decisions.md

Append-only. Open questions follow the `open-questions@1` grammar (owner: `skills/orchestration-envelope/references/TURN_CONTRACT.md` §Open questions); owner decisions carry their authority.

- **D1 — (owner decision, recorded as decision 2026-12-03)** Unit identity: the unit is **`801-delta-corpus-pins`**, bound to roadmap § Features row 801. Basis: row 801 is the only row carrying this work's scope (`delta-corpus-pins` — per-event delta files for the findings-corpus pin test); row 799 is already `workflow-event-core`, so the folder cannot be numbered 799 (the branch name `feat/799-…` was cut from the issue number, not the row number — the lane keys units by roadmap row). Pre-existing defect recorded in the unit doc's Known pre-existing issues: row 801's issue cell cites `#800` instead of `#799`; the docs step corrects that cell to link this unit's issue.
- **D2 — (provenance read, 2026-12-03)** Pre-spec ran with `questions: none` (`docs/pre-spec/2026-12-03-799-declared-delta-corpus-pins.md`): the forge issue is fully specified on goal, scope, ACs and non-goals; the three open questions the issue names are design-stage owned decisions and surface through the design step's gap interview, not the pre-spec layer.

## Open questions

- **Q1 — open — design** — Carrier path and file-naming convention for the per-event delta files under `.agentic-workflow/` (the issue routes this decision to design/triage). Proposed at design: `.agentic-workflow/corpus-deltas/<unit-slug>/<event-id>.json` — disjoint per-unit, per-event files; closed-field grammar fail-closed. Owner answer or "Decide for me" pending.
- **Q2 — open — design** — Base-compaction cadence: the issue suggests absorbing only when the accumulated chain crosses a size/readability threshold, compacted through one ordinary unit, never as maintenance. To be confirmed as a recorded rule (owner answer or decided with reason).
- **Q3 — open — design** — Whether the review mark (`R<n>`) joins the same delta event grammar or a sibling class — resolved at design against the scanner's output shape (the scanner emits `reviewMarks` as a count of `R` lines in migrated units).
