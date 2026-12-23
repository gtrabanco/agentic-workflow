# decisions.md — unit 1050 materialization-gap-rungs

Append-only decision and open-question record (the unit folder's `decisions.md`
carrier; `open-questions@1` rows appended by the lane, resolved in place with
their answer — never rewritten to silently adopt one).

## Decisions

- **D1 (2026-12-23) — unit folder name.** The branch names the slug
  (`feat/1050-materialization-gap-rungs`); the folder follows it
  (`docs/features/1050-materialization-gap-rungs/`). Authority: the lane's
  folder-table convention + the worktree the owner created.
- **D2 (2026-12-23) — shape `spec-by-reference`, `scope: medium`.** The issue's
  scope (schema bump + new crate surface + skill/docs revision + fixture
  suites) prices above `small`'s compressed lane and below `large`'s multi-wave
  shape. Authority: the lane's size table; the pre-spec's non-goals bound it.
- **D3 (2026-12-23) — questions: none at pre-spec.** Every checklist row is
  answered by the request's own words, the tree or the docs (receipts in the
  pre-spec); the rung-modeling decision (rung replaces/extends
  `MATERIALIZATION_CANDIDATE_KINDS`) is design-tier, asked there, never here.
  Authority: `references/ELICITATION.md` boundary.
- **D4 (2026-12-23) — residual-promise.** The follow-up conversion unit is the
  named planned consumer of P4's candidate inventory:

```text
residual-promise@1
surface | consumer | date | owner
materialize-audit candidate table | follow-up conversion unit (filed from AC1 output at acceptance) | 2026-12-23 | unit/1050-materialization-gap-rungs
```
