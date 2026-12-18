# Pre-spec — 748 progressive-loading second pass (id: 2026-12-18-748-progressive-loading-second-pass)

```text
pre-spec@1
id: 2026-12-18-748-progressive-loading-second-pass
request: "REFACTOR: second progressive-loading pass — slim the four fattest entrypoints (fold-findings 6.9k, init-workspace 7.4k, execute-phase 5.6k, log-session 3.2k est. tokens) by moving mass behind references, zero function change"
shape: refactor
elicitor: glm
implementer: glm
same-family: one model family on this box — the lane runs elicitation and implementation in the same session by constraint, recorded as the degradation the artifact grammar declares
questions: none — the request is issued as forge issue #748 with the baselines measured in its own body, the scope/non-goals fixed, and the acceptance criteria stated; the estimated-token ~60% target is declared a target-not-gate by the issue itself, so nothing here is vague enough to ask
```

The request was issued as forge issue #748 (owner-authored, read through
`forge-read issue 748` on 2026-12-18). Quoted verbatim above; the issue's
baseline table, in-scope/out-of-scope lists and non-negotiables are the plan's
inputs and are carried into the unit doc verbatim.

## Checklist — elicitation-checklist@1 rows, applicable families

| field | value | provenance | receipt |
|---|---|---|---|
| held-constant | every contract statement stays true with identical meaning: the pass is byte-relocation + pointerization, not a rewrite — progressive-loading routes keep one landing per moved block (`references/` files named in `SKILL.md`), restatements are removed only where the owner surface exists (unit-doc templates, LEDGERS.md, TESTS.md), and the four skills' procedures produce the same outputs | request | #748 `## Non-negotiables` 1–2, `## Out of scope` |
| boundary | none moves — no module boundary changes; the only new files are `references/*.md` inside the four skill dirs, named in each SKILL.md's progressive-loading route (referenceDepth: 1, already the manifest's rule) | repository | `rg -n "referenceDepth" docs/workflow/SKILL_CONTEXT_BUDGETS.json` (value 1) |
| reader | agent sessions that load the four entrypoints; the reviewer who re-derives a moved procedure from the body's one-hop pointer | request | #748 Goal (entrypoints = load cost), Non-negotiable 1 (one hop) |
| superseded | only where the owner surface exists: `init-workspace`'s `Unit document conventions` detail → the unit-doc templates; `fold-findings`' body procedure detail → FOLD_PROCESS.md/FOLD_POLICY.md or new references; guardrails prose restating owned rules → the rule's owner surface (IR11) | request | #748 Context bullets + Non-negotiable 2 |
| lane-collision | none — sibling worktrees hold different files (1011 AOT binary landed; fix worktrees target script/package paths); no open PR touches `skills/fold-findings`, `skills/init-workspace`, `skills/execute-phase`, `skills/log-session` (checked 2026-12-18) | repository | `git worktree list` + `gh pr list --state open` (run at creation) |
| reversibility | the whole change reverts as its own diff; new references files are additive, body reductions move bytes verbatim; no schema, gate or template change; `one-shot` not disqualified — but the request names the lane's unit-doc route (issue label `feature`, issue-sized) | request | #748 `## In scope` (`move-only`, `.changeset/`) |

### Adapted rows (refactor-family specifics from the request)

| field | value | provenance | receipt |
|---|---|---|---|
| measurement | baselines measured in the issue and re-measured on this tree at creation with the checker (`runner skill-context`): fold-findings 7,722 · init-workspace 8,197 · execute-phase 5,725 · log-session 3,286 est tokens | repository | checker PASS output at PRE-SPEC time (E1) |
| budget | the four targets strictly lower, no other skill higher, checker PASS before and after; ~60% is the issue's declared target, not a gate | request | #748 `## Acceptance criteria` + `## Non-negotiables` 3 |

## One-time departures recorded

None — the lane route is the one the issue names (a tracked roadmap feature
issue, `unit-lane --from-issue 748`); risk tier computed `standard` with four
executable paths (verified run, unit doc Evidence).

## Calibration

- One question maximum here: none earned — the issue fixes scope, non-goals,
  ACs, baselines and non-negotiables verbatim; the design step's IR10 items
  (which blocks move vs. stay per file) are receipts the design step owes per
  file, not pre-spec questions.
- Cross-family: same-family declared (this box runs one family; the degradation
  is the artifact's own shape, not a hidden assumption).
