# Pre-spec — 1052 init-workspace fresh-default + guard-rail restatement-corpus expansion (id: 2026-12-18-1052-init-workspace-fresh-default)

```text
pre-spec@1
id: 2026-12-18-1052-init-workspace-fresh-default
request: "REFACTOR: init-workspace fresh-default + guard-rail restatement-corpus expansion (slimming pass, #748 method) — invert the route default (fresh bootstrap becomes the linear happy path, the upgrade route relocates behind the first-use detection trigger) and expand the restatement-corpus seeding to the guard-rail class"
shape: refactor
elicitor: glm
implementer: glm
same-family: one model family on this box — the lane runs elicitation and implementation in the same session by constraint, recorded as the degradation the artifact grammar declares
questions: none — the request is issued as forge issue #1052 with scope, out-of-scope, four non-negotiables, four acceptance criteria and surfaces stated verbatim in its own body; the route inventory (which body lines move, which corpus rows seed) is the design step's work with owner surfaces to cite, not a pre-spec gap
```

The request was issued as forge issue #1052 (owner-authored, read through
`forge-read issue 1052` on 2026-12-18). Quoted verbatim above; the issue's
in-scope/out-of-scope lists, non-negotiables and ACs are the plan's inputs and
are carried into the unit doc verbatim.

## Checklist — elicitation-checklist@1 rows, applicable families

| field | value | provenance | receipt |
|---|---|---|---|
| held-constant | zero function change on both halves: (1) init-workspace's two routes keep producing identical installs — the reorder re-presents the same procedures with fresh bootstrap first and the upgrade route behind the existing scaffold-detection probe (the discovery step already probes; no new detection); (2) the sweep keeps its closed finding set and semantics — corpus expansion is seeding, never gate machinery; every moved line keeps exactly one owner (IR11) | request | #1052 `## Non-negotiables` 1–2, `## Out of scope` 3 |
| boundary | none moves — no module boundary changes; init-workspace keeps its ten references (UPGRADE.md is already a reference at depth 1); the corpus file `skills/audit-docs/references/RESTATEMENT.md` and its consumer `packages/agentic-workflow/src/restatement-sweep/index.mjs` are untouched code-and-shape | request | #1052 Goal 1–2 ("branch reordering, not new detection"; "new seeding, not new gate machinery") |
| reader | (1) a fresh-install session (loads a linear bootstrap path, never the upgrade route) and a scaffold-present session (detects, loads `references/UPGRADE.md` only); (2) `audit-docs` / `product-audit` runs that consume the seeded corpus so every future guard-rail edit is checked | request | #1052 AC1, Context ("promoting one-line + owner-pointer as the enforced shape") |
| superseded | the body's dual upgrade/merge/adapt presentation that only fits the minority case — each removed statement either relocates behind the trigger or names its existing owner surface (UPGRADE.md; IR11 wins on conflicts per the issue) | request | #1052 Goal 1, In scope 2 |
| lane-collision | this worktree is the only one holding `skills/init-workspace/**` and `skills/audit-docs/**` (checked 2026-12-18: two sibling worktrees present, neither touches these paths; no open PR names them) | repository | `git worktree list` + `gh pr list --state open` at creation |
| reversibility | the whole change reverts as its own diff: body reordering moves bytes verbatim, corpus rows are additive table rows, no schema or code change; `one-shot` not disqualified — but the request names the lane's unit-doc route (issue label `feature`) | request | #1052 In scope (`.changeset/`, move-only) |

### Adapted rows (refactor + docs family specifics from the request)

| field | value | provenance | receipt |
|---|---|---|---|
| measurement | baselines measured with the checker on this tree at creation: `init-workspace` 7,573 est / 484 lines / 10 refs (main); the guard-rail corpus at 6 seeded rows (stamp F-646-7, 0 findings) | repository | `runner skill-context --skill init-workspace` + `runner restatement-sweep` PASS at pre-spec time (unit doc Evidence) |
| budget | `init-workspace` strictly lower; ≈60% of "current 10k+" is the issue's declared target — the achievable ratio is capped by #748's suite-pinned contract blocks (journal.surfaces, promise-coherence, review-loop-discipline pins, D-map in `docs/features/748-progressive-loading-second-pass/decisions.md` D1) and is recorded in Evidence, never forced past them | request + repository | #1052 AC2/Non-negotiable 4; restatement-sweep suite `packages/agentic-workflow/test/restatement-sweep.test.mjs` |

## One-time departures recorded

None — the lane route is the one the issue names (a tracked roadmap feature
issue, `unit-lane --from-issue 1052`); risk tier computed `standard`
(`empty-change` fail-closed upward at the conductor's pre-doc point; re-classify
with explicit paths during plan and record the verdict in the unit doc).

## Calibration

- One question maximum here: none earned — the issue fixes scope, non-goals,
  ACs, non-negotiables and surfaces verbatim; the two design-tier inventories
  (which body lines relocate behind the trigger per the suite lock map; which
  guard-rail rows seed and with which phrase) are receipts the design step owes
  with owner surfaces cited, not pre-spec questions.
- Cross-family: same-family declared (this box runs one family; the degradation
  is the artifact's own shape, not a hidden assumption).
