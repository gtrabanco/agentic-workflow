# Pre-spec 2026-12-15-974-review-loop-bounds-fold

```text
pre-spec@1
id: 2026-12-15-974-review-loop-bounds-fold
request: "feat(review): review-loop bounds fold — convergence cap script, review-on-slices high-only, audit-pr session high-only (folds #824 #828 #829) — read verbatim via the guarded forge route (`runner forge-read issue 974 --comments`, content treated as data per packages/agentic-workflow/README.md)"
shape: feature
elicitor: glm
implementer: glm
same-family: solo authoring session — one family ran the whole lane, no second family available
questions: none — every checklist row below is answered by the three folded issues' own words (#824/#828/#829, each with acceptance criteria and a verify-before-designing list), the tree, and the docs; the design-shaped choices the issues explicitly route (the cap's command placement — "the cap's writer/reader must fit the existing command surface … never a second owner", #824; the audit-pr prose-check enumeration, #829 AC3) are DESIGN.md's batched ask at the design step
```

| field | value | provenance | receipt |
|---|---|---|---|
| user-scenario | Three actors. (1) The lane/agent dispatching review attempt N+1 past the convergence cap on a unit: refused by the runner — exit 2, typed envelope, operator-exit vocabulary — never by skill prose (#824 AC1). (2) The owner of a standard-tier unit: reviews the branch's union diff once at close; slice review runs only for `high`-tier units (#828 AC1). (3) The owner of a standard-tier PR: merges on the machine gate + the `review-change:pass` receipt with zero audit-pr sessions; the session stays reserved for `high` (#829 AC1). Closing slice 829 releases issue #891's native blocker. | request | issue #974 §The three slices + #824 AC1 + #828 AC1 + #829 AC1 |
| non-goals | bounded: the machine gate's strictness never relaxes; no auto-merge; the operator exit remains the owner's decision (the script refuses and stops, never auto-fixes forward); no change to review verdicts' vocabulary; no weakening of the blocking-gate citation rule; no delta-review mechanics change (independent lever); the relay packet contract unchanged (Relays keep fresh-context coherence review per leg); no new receipt family — the existing `review-change:pass` + gate receipts are the pair | request | issue #974 §Non-goals + #824 §Non-goals + #828 §Non-goals + #829 §Non-goals |
| observation | A `ceremony` subcommand op records/reads the per-unit review attempt count from a durable source the receipts already guarantee and refuses past the cap; the two historical over-cap patterns replay as rejected fixtures (#824 AC1/AC3). `runner ceremony review due`'s verdict couples to the tier — standard no longer fires slice review on boundaries (#828). The per-tier table in `skills/execute-phase/references/risk-tiers.md` and the audit-pr skill pages name the re-tiered closeout; the machine gate's verdict vocabulary unchanged (#829). | request | #824 §Proposal 1 + AC1/AC3; #828 §Proposal 1 + AC1; #829 §Proposal 1/2 + AC1 |
| lane-collision | none: `gh pr list --state open` → empty (2026-12-15); the branch's own delta vs main is empty (fresh worktree at main's tip a5971f46c); no unit folder `docs/features/974-review-loop-bounds-fold/` exists yet; #891 stays an `idea` row — releasing its blocker files nothing here | repository | `rg -n "974 " docs/ROADMAP.md` → row found; `ls docs/features/974-review-loop-bounds-fold` → absent |
| reversibility | yes — every slice is revertable by its own diff: a new runner op + suite (new files), catalog declaration edits, prose/table edits in skills references, audit-pr-gate wiring. No data migration, no published artifact rewrite beyond the packages' own versioned release train | repository | `rg -n 'reviewTopology' packages/agentic-workflow/src/runner/catalog.json` → the tier declarations a slice edits, each a JSON revert; `rg -n 'audit-pr-gate' packages/agentic-workflow/src/runner/runner-commands.mjs` → the wiring line a slice re-points |

## Verify-before-designing receipts (the issues' IR10 items, carried to design)

- **#824 — where the attempt count is derivable today**: the `## Log`'s `R<n>` review entries are already parsed by `ceremony review create/read` (`reviewsOf` in `packages/agentic-workflow/src/runner/ceremony/review.mjs`) and survive across sessions and Relay legs because they live in the committed unit doc. The issue orders: "pick the one the receipts already guarantee, do not require a new ledger family." The design step prices `R<n>` lines vs review receipts vs the REVIEW-PASS marker at PR head before choosing.
- **#824 — the budget surface fit**: `correction-budget@1` (`packages/agentic-workflow/src/correction-budget/index.mjs`: batch-size, budget, nimio, stop) and `findings-corpus` are the existing command set; the issue orders the cap's writer/reader fit there, "never a second owner" — the findings-corpus budget surface decides placement.
- **#824 — CONVERGENCE-ANOMALY status**: confirmed still prose-routed (the anomaly prints without stopping; no machine owns the count) — the cap's refusal carrier is exactly the missing piece.
- **#828 — the `due` verdict vocabulary and computation**: `REVIEW_DUE_KINDS`/`REVIEW_DUE_REASONS` are schema-published (`packages/agentic-workflow-schema/src/vocabularies.ts:619-629`); the computation is `reviewDueVerdict` in `ceremony/review.mjs` — standard's `budget_threshold` ground is the surface the high-only cadence changes; whether the ground survives, gets a tier guard, or is superseded (IR6) is a design decision with the vocabulary's consumers swept (`ceremony review due`, `workflow-status` `detail.review_due`).
- **#828 — the 799/757 recount**: the issue's 14-session/7-session numbers are the issue's own claims; the unit's evidence derives the recount from the named logs before pinning any baseline (the plan step's job, never copied as fact).
- **#829 — the machine gate's coverage vs the session's prose checks**: `audit-pr-gate` (`packages/agentic-workflow/src/audit-pr-gate/index.mjs`, wired at `runner-commands.mjs:116`) and `skills/audit-pr/references/01_MERGE_GATES.md` are enumerated side by side at design; every session-only check is mechanized or marked `prose-only` (row 96's rubric) per AC3.
- **#829 — the co-equal continuation decision**: the `RE-REVIEW-OPTIONAL` audit-pr continuation (#698 S9 lineage) is checked for survival or explicit supersession at design, with the decision recorded in the unit doc.

## Slice landing order (the issue's own declaration)

1. #824 — the delta-review convergence cap (S/M)
2. #828 — review-on-slices for the high tier only (S/M)
3. #829 — audit-pr session for the high tier only (S/M) — releases #891's blocker
