# pre-spec — 1162-review-loop-review-hardening

```text
pre-spec@1
id | 2026-12-30-1162-review-loop-review-hardening
request | "--from-issue #1162"
shape | feature
elicitor | glm-flash
implementer | glm-flash (the session's own; no second family available in-session)
same-family | the lane's session asked once and no second family exists in this fleet; the folded diff's review run is still owed a distinct-model judgment (ORCHESTRATE.md's floor) where the host assigns one
questions | none — the two layers below resolve every production question from the issue's own words and the tree's own carriers; the one owner-facing question open at design (worktree-name mismatch vs unit-name, `decisions.md` D2) is a task-scoped product answer, not a pre-spec blocker
```

### Multi-layer checklist

Layer 0 (identity — who draws the boundary of the request):

- FEA-01 · shape — the request is a named tracked issue on the features roadmap (fold proposal); the boundary is the issue's own Scope (S1–S6, S2b beside S2), not the branch name's leading word (`branch feat-1162-review-loop-finder-isolation` names only the security slice's worktree; the *unit* is the fold). Applies-when: always → `fold` scope.
- FEA-02 · user-outcome — a consumer project's review loop stops leaking through seven measured channels; the issue's own Acceptance section is the outcome's own words. Applies-when always → the seven slices' ACs stay verbatim.
- FEA-03 · surfaces — the issue's `## Surfaces` section carries `surface-unknown` verbatim; the honest answer stays `surface-unknown` in the unit doc's `## Surfaces` and the lane's own adapter is named by discovery only. → recorded
- FEA-04 · context — the audit's cross-project evidence is provenance, not scope; every slice's AC names its own reproduced family, never a fourth project's patch. → recorded
- FEA-05 · deadline — absent from the issue; no deadline is invented. → `none — no ask in the issue`

Layer 1 (product — what the unit's code must deliver):

- FEA-06 · S1's isolation mechanism — the issue's own words name "network-capable shell denied" and "a declared deny-list of secret env vars excluded from the inherited environment"; the implementer reads a real pi subprocess surface (the spawned session's own shell seam), never a host-specific snapshot. → one option per family, recorded in design.
- FEA-07 · S1·F's receipt marker — the issue names `topology: degraded-inline` and a >50% threshold; the receipt contract's own bytes are signed — the marker lands as a *presence-keyed addition* (a line in the pass body, never a shape change; D1 records this). → recorded
- FEA-08 · S2's lint classes — the issue names four classes verbatim (ES-mirror parity, fmt drift, one-changeset-fragment, findings-table dedupe); the registry is the closed set the PR ships, extended per class with its own detector and never as one "everything" probe. → recorded
- FEA-09 · S2b's excerpt grammar — the issue names the `<command> | <filter> | <tail-name>` shape and "machine-checked by the same `normative-surfaces` drift gate"; one block beside the two templates' `findings-table@1` fences + one AGENTS.md inventory row + one drift test. → recorded
- FEA-10 · S3's fold verify — the issue names `runner fold verify` and "re-derives every claim row (swept patterns, byte transforms) at the current head before `folded: yes` is written"; FOLD_CLAIMS.md's loop becomes the receipt's consumer. → recorded
- FEA-11 · S4's ladder — the issue names four fixes (whole-surface pass, hard missing-receipt blocker, review-verify path walk, review-security standing candidate); each lands at its own skill surface, no new vocabulary, adversarial stays isolated at every tier. → recorded
- FEA-12 · S5's machine reads — the issue names PD-6 and `closingIssuesReferences`; the PR-metadata JSON read exists at `audit-pr/SKILL.md` step 0 today (adding it to the gate SOP is the same PR's seam), and the "already persisted" dedupe reads the unit's own findings carrier. → recorded
- FEA-13 · S6 standing-red — the issue names a counter over identical failed test ids across runs and a workflow-status `fix-debt` finding routed to triage; the counter rides the receipt's own run ledger. → recorded
- FEA-14 · naming — the unit doc's slug must not be the branch name (the branch name carries the issue-refusal prefix `feat-1162-*`, and the roadmap row's slug cell must match the unit doc's folder name); the fold's slug is `review-loop-review-hardening` — the recorded answer stays faithful to issue #1162's scope while the branch name keeps its S1-only name by owner decision. → typed into the doc + the roadmap row
- FEA-15 · dependency order — the issue's own soft order (S1 first; S2+S2b one PR; S3, S4, S5, S6 independent) and its native `blocked-by` edges (both CLOSED) are the task order's ground; no reorder is invented. → recorded

The pre-spec earned its one allowed question nowhere — every open behavior is the
issue's own words, and the one scoped product question below is recorded at
design time as D2 (not a pre-spec blocker):

- the worktree-name mismatch (branch `feat-1162-review-loop-finder-isolation` vs the fold slug):
  affects worktree identity only, never the product; the unit doc records it under
  `## Known pre-existing issues` and the branch stays as-is (renaming a worktree is a
  real change owned by `docs/workflow/WORKTREES.md`, out of scope).
