# Pre-spec — review-on-slices (review_due)

```text
pre-spec@1
id: 2026-11-30-review-on-slices
request: "unit-lane --from-issue #753" — the carrier for the review-on-slices / `review_due` promise: progressive review of pending change slices during execution (the WHEN axis of the risk-tiered ceremony); the requester's words consumed verbatim from the issue (#753)
shape: feature
elicitor: glm5.3-flash (nan)
implementer: glm5.3-flash (nan)
same-family: one-operator authoring session — the lane conduction and this pre-spec ran on the same model; execution tiers may route otherwise at the execute-phase hand-off, never silently here
questions: none — the issue names the actor (the executor at a task boundary), the observable behaviour ("only when `review_due` is true or the user explicitly asks"), the observation commands (test-enforced ACs, the ceremony CLI verdict, the sensor) and the non-goals (Out of scope, four rows); design-tier scoping questions stay the design step's batched ask, which reads this file
```

| field | value | provenance | receipt |
|---|---|---|---|
| user-scenario | The agent executing a unit via `execute-phase` hits a task boundary with a pending change slice; the owner observes that no review starts from the boundary alone, a slice review starts only on a true `review_due` verdict or an explicit user ask, and a missing/failed tier assessment yields a named degradation instead of a review | request | #753 §Acceptance criteria AC1, AC2 (owner-reviewed at planning, per the issue's own sketch note) |
| non-goals | Four rows cut in the issue: the `under_budget` pending-by-budget arithmetic (B3-3, banned — known-bug citation only), the `/flow` post-plan stop rules (#708's seam), SystemOne/materiality judging (#444's substrate), any change to the review pack's depth ladder (row 97's surface) | request | #753 §Out of scope |
| observation | Test-enforced ACs (AC1, AC4 "test-enforced, not prose"); the `review_due` verdict observed as a typed machine surface — computed by the ceremony CLI family (the row-97 crate), schema-published closed vocabulary, consumed by the executor and read by the sensor | request | #753 §Sketch of the landing + AC3/AC4 |
| lane-collision | No open row targets the review-due seam. In-flight neighbours on the crates: row 752 (`pi-delta-verification`, pi packages) and the sibling worktree `feat/770-extend-gate-receipt-producer` (gate receipts — a different ceremony). Row 91 (`distributable-ceremony-runner`) is the general runner-crate carrier and stays soft-related | repository | rg -n -i "review-on-slices" over docs/features and docs/fix returns only closed carriers (feature 79, fix 560's record, ROADMAP row 222) — no open unit owns the seam |
| reversibility | Yes — the change is npm-package code + schema types + skill prose; reversible by reverting its own diff | repository | docs/ROADMAP.md:222 — the unit row this branch carries; no irreversible surface named in request #753 |

Degradation declared: the owner's explicit review of the acceptance sketch is owed at the design step — rows above record the sketch as `request`-provenance evidence, never as an accepted criterion.
