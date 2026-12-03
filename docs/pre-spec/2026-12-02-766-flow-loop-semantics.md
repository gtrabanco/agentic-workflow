# Pre-spec — flow-loop-semantics (766)

```text
pre-spec@1
id: 2026-12-02-766-flow-loop-semantics
request: "Implement the loop policy decided in #758 (owner decision, option c — session-mode-driven auto-continue): /flow's driven loop is coupled to the session-composition table (flow-session-modes@1) instead of an operator flag. Single-session units flow to done inside one invocation; every other mode keeps today's stop-at-hand-off contract. This unit owns the code, the table rows, the normative-surfaces row move and the budgets — #758 records only the decision." — the requester's words consumed verbatim from the issue (#766 §Goal)
shape: feature
elicitor: anthropic
implementer: anthropic
same-family: one model family is available in this session — the pi relay legs run on this session's model; the owner directed the lane to proceed without a confirmation turn, so no cross-family elicitor was conjurable
questions: none — the request is a closed owner decision (#758, option c) whose body states the per-mode contract verbatim (single-session auto-continues; phase-per-turn/orchestrate/relay stop at the hand-off); #766's Acceptance criteria section derives mechanically from it; the actor, observation commands and non-goals are all named in the issue body; design-tier scoping stays the design step's batched ask, which reads this file
```

| field | value | provenance | receipt |
|---|---|---|---|
| user-scenario | The owner-operator invokes `/flow <unit>`: for a recorded size trivial/xs/small unit the invocation itself carries the unit to done (stop rules, `needs-input` halts and errors still halt); for a recorded tier `high`, size large/xlarge, or a live Relay packet the invocation stops at the hand-off and the owner re-invokes | request | #766 §In scope (per-mode bullets), §Business value, from #758 option c |
| non-goals | Three rows cut in the issue: no bootstrap-from-issue consumption (owned by #757, shipped), no stop-rule mechanics changes (`--stop-after plan`, tier-high, `--yes` — consumed on the auto-continue path, not changed), no relay closeout receipt work (#680) | request | #766 §Out of scope |
| observation | The driver suite proves each mode's boundary: per-mode tests on the composed mode plus the executed/handed steps inside one invocation, and every existing stop rule (`explicit`, `tier-high`, `decision-required`, `needs-input`, error) still firing on the auto-continue path; validator `bun test packages/agentic-workflow/test/flow.test.mjs` | request | #766 §Acceptance criteria (six rows ending "driver suite proves it") |
| lane-collision | The batch scheduler places #766 alone on the docs lane's queue — prospective serializations after #747 and #748, both queued with no open PR, no worktree and no lane started, so no in-flight collision; the lane is free | repository | `rg -n '766' batch-plan.out` — batch-scheduler: 747 surface free, 748/766 surface-conflict serialize; `gh pr list` 2026-12-02 shows no open PR on this seam |
| reversibility | Yes — the planned edit set is runner-crate code, table rows, an inventory row, budgets and docs prose; undone by reverting its own diff | repository | `packages/agentic-workflow/src/runner/flow.mjs:1`, `docs/workflow/LIFECYCLE.md:137`, `AGENTS.md:750` — code/table/inventory only; no data, pin or external contract moves |

Plan-relevant repository facts found while filling this checklist: `flow-session-modes@1` lives at `docs/workflow/LIFECYCLE.md:137`, its `normative-surfaces@1` row at `AGENTS.md:750`, and a merge-conflict note row in `docs/workflow/SKILL_CONTEXT_BUDGETS.json:168` records the last AGENTS.md budgets re-pin; the current driver is `packages/agentic-workflow/src/runner/flow.mjs` (`decideStop` L83, `composeSession` L106, `decideFlow` L254, 574 lines total) with its suite at `packages/agentic-workflow/test/flow.test.mjs`.
