# decisions.md — unit 1040 test-diet-coverage-floor

Append-only decision and open-question record (the unit folder's `decisions.md`
carrier; `open-questions@1` rows appended by the lane, resolved in place with
their answer — never rewritten to silently adopt one).

The ask backlog closed empty at pre-spec — every checklist row was settled by
provenance (the issue's own words, the tree, the docs, the owner's recorded
decisions in docs/LOGS.md:15763-15764). No question blocks the lane start:

```text
open-questions@1
id | date | type | question | blocks | search-receipt | options | route
```

Resolutions:

| Asked | Resolution |
|---|---|
| none — no questions: every claim was settled by provenance or the owner's recorded decisions | — the issue answers the actor, the observation, the non-goals, the surfaces and the owner decisions (single unit, test-budget as the host, closed exemption vocabulary); the design residuals are cheap-to-change defaults recorded as D-rows with their reasons |

## Decisions

- **D1 (2026-12-27) — unit folder name.** The branch names the slug
  (`feat/1040-test-diet-coverage-floor`, created by the owner); the folder
  follows it (`docs/features/1040-test-diet-coverage-floor/`). Authority: the
  lane's folder-table convention + the existing worktree. *unit-only*
- **D2 (2026-12-27) — shape spec-by-reference, `scope: large`.** The issue's
  scope prices one schema vocabulary + envelope fields, a coverage engine in
  the test-budget module, gate wiring, four host-remediation packages, a
  product-audit posture, and the full product surface — above `medium`'s
  single-surface cuts. Authority: the lane's size table; the pre-spec's
  non-goals bound it. *unit-only*
- **D3 (2026-12-27) — questions: none at pre-spec** (owner-decisions coverage).
  The issue body + docs/LOGS.md:15763-15764 settle the pre-spec fields; the
  three genuinely open items (live baselines, exemption evidence shape,
  verdict composition) are design-tier and ride the fused design step as
  D-rows below, not pre-spec questions. Authority:
  `references/ELICITATION.md` boundary. *unit-only*
- **D4 (2026-12-27) — measured values over issue numbers.** The baseline is
  re-registered from a live measurement run at design time (PE-001); the
  issue's 2026-12-17 numbers are evidence of the gap, never the recorded
  law. Authority: IR10 (ask/measure, don't infer); S9's own wording. *cross-unit
  → recorded here; the promoted fact (if any) names
  `scripts/coverage-baseline.json` as its carrier, not a doc copy.*
