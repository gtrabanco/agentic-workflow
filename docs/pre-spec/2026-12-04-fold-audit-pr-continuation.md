```text
pre-spec@1
id | 2026-12-04-fold-audit-pr-continuation
request | "unit-lane --fix 822"
shape | fix
elicitor | nan / glm5.3-flash
implementer | nan / glm5.3-flash
same-family | one operator session on provider nan must run both halves — no second family pinned; degradation reported, no question is open
questions | none — the request (issue #822) names the reproducer commands, the expected behaviour, the non-goals-boundary and the surfaces; the one owner-level question (recommendation order of the two continuations, per #698 S9) routes to the design step's batched ask, never to the pre-spec
```

Checklist (fix family), one row per applicable bank row:

```text
pre-spec-row@1
field | value | provenance | receipt
reproducer | hand-off coverage gap, re-verified this session: `/audit-pr` never appears in fold-findings' closing-block decision table as a consumer route (only the ingress diagram at :392); `rg -in "repair" skills/workflow-status/` names no repair-receipt signal (only CRASH_RECOVERY.md:38, unrelated); `CURRENCY_ROUTES` (packages/agentic-workflow/src/repair-receipt/index.mjs:65) still accepts both RE-REVIEW-SKIPPED and RE-REVIEW-OPTIONAL | repository | `rg -n "audit-pr" skills/fold-findings/SKILL.md` (hits :21,:65,:392,:397 — none in the `→ Next:` table); `rg -in "repair" skills/workflow-status/` (1 unrelated hit); `rg -n "CURRENCY_ROUTES" packages/agentic-workflow/src/repair-receipt/index.mjs` (line 65)
expected-behaviour | when the fold's receipt branch grants currency, the hand-off names both continuations (order = verified owner position, design step's question); workflow-status lists `/audit-pr` in `next.alternatives` when a current repair receipt sits at the PR head; RE-REVIEW-REQUIRED / REPLAN-ROUTE / PRODUCT-ROUTE branches unchanged | request | issue #822 §Expected behaviour + ACs 1–3 (verbatim, carried into the unit doc's Specs)
blast-radius | skills/fold-findings (closing block), skills/workflow-status (sensor signal), packages/agentic-workflow-schema (`next.alternatives` already exists at packages/agentic-workflow-schema/src/index.ts:177 — additive string only), packages/agentic-workflow (sensor scripts, only if the signal derives from a runner command) | repository | `rg -n "alternatives" packages/agentic-workflow-schema/src/index.ts`; `rg -n "judgeRepair|repairJudge" skills/audit-pr/references/03_AUDIT_PROCESS.md` (Step 1 already consumes it); issue body §Surfaces (author-declared; batch-scheduler `--infer-surfaces` returned `surface-unknown` per the 2026-12-04 triage)
lane-collision | free — worktree census 2026-12-04: fix-808 touches crate CLI/help, fix-817 touches review-change PERSIST_AND_DECIDE + budgets, fix-819 is clean at base (may later enter the crate's repair-receipt side — coordinate before any crate change) | repository | `git -C <worktree> status --short` over the five open sibling worktrees
reversibility | reversible — prose hand-off edits plus, at most, an additive string in an existing string-array envelope field | request | issue §Surfaces defines the change as prose edits plus a sensor signal
```

The envelope already carries `next.alternatives` (packages/agentic-workflow-schema/src/index.ts:177, validated at :453, allowed at :675), so no schema field is anticipated; whether `recommendations` needs a slot is decided from the schema at design, never from the issue.
