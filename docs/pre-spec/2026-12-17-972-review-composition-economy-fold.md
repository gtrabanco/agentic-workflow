# Pre-spec — 972 review-composition-economy-fold (id: 2026-12-17-972-review-composition-economy-fold)

```text
pre-spec@1
id: 2026-12-17-972-review-composition-economy-fold
request: "One unit carrying the review-composition economy family as three sub-slices. The three share one design surface — how `review-change` composes its passes per tier — and the family comment already declared them siblings. Each slice keeps its origin issue's acceptance criteria verbatim; the origin issues stay as the slice's spec."
shape: feature
elicitor: glm
implementer: glm
same-family: one model family on this box — the lane runs elicitation and implementation in the same session by constraint, recorded as the degradation the artifact grammar declares
questions: none — the request fixes the shape itself (one unit, three slices in the declared landing order, origin ACs verbatim); the items the origin issues route to verification-before-design (each slice's IR10 checklist) are the design step's receipts, asked per DESIGN.md's batched ask; the pre-spec owns none of them
```

The request was issued as forge issue #972 (owner-authored, the fold umbrella for
#825 + #826 + #827, all three closed as promoted into it). Quoted verbatim above;
the three slices and their landing order are the issue's own text, and each
origin issue stays "the slice's spec" — its acceptance criteria are carried
verbatim in the unit doc's ACs.

## Checklist — elicitation-checklist@1 rows, applicable families

| field | value | provenance | receipt |
|---|---|---|---|
| user-scenario | review and lane actors on every install: a `standard`-tier review's ceremony axes answer from gate receipts instead of LLM sessions (#825); a `standard`+`small` unit runs the compressed one-doc lane with a fused review (#827); a small evidenced fix reaches the `one-shot` quote first, consent staying explicit (#826) | request | #825/#827/#826 bodies `## New capability` (verbatim) |
| non-goals | #824/#828/#829 (loop-bounds/high-tier family — their own fold); #830 (batch triage) and #831 (machine-block residency); no new gate added (#825); no change to the six conditions, the tier-outranks rule or the consent gate, no auto-dispatch (#826); `high`/auth/security/destructive/ci signals never weaken, evidence carriers stay, the size licence never overrides a high signal (#827); `audit-docs` untouched (#825) | request | #972 `## Out of scope` + each slice's `## Non-goals` (verbatim) |
| observation | per-slice commands, from the origins' own ACs: #825 — a synthesized findings table whose workflow-discipline/spec-drift entries carry gate citations or `prose-only` marks + a stale receipt producing a `re-run` finding; #827 — the per-tier table's `size_tier:small` row + the compressed shape as a fixed grammar + a `standard`+`small` unit's durable records; #826 — the triage quote's six-condition checklist rendered, and a non-eligible unit naming the unmet conditions; suites red-first beside each change; `bun scripts/local-gate.mjs` at close | request | #825 AC1–AC3, #827 AC1–AC3, #826 AC1–AC3 (verbatim in the unit doc) |
| reproducer | n/a — feature shape, no failing command; the motivating asymmetry is cited, not broken: 817: 71 code vs 268 doc lines, 816: 323 vs 400, 766: 2,066 vs 2,691, 747: 1,404 vs 2,173; 777-combined 0.57M in 1 session vs 798's 7.1M in 16 sessions | request | #827 `## Measured motivation`, #826 `## Measured motivation` (as issued) |
| expected-behaviour | n/a — feature shape; behaviour after: a review's ceremony verdicts arrive as gate citations; the small lane exists and produces the same durable records; the one-shot quote is first when the six conditions could hold | repository | `rg -n "the change's size, a \\*\\*different fact\\*\\*" skills/execute-phase/references/risk-tiers.md` (line 21, size_tier published-but-unconsumed) |
| blast-radius | the review-pack suite families beside `review-change`, `review-implementation` and `audit-pr`, the schema suite beside `ceremony-profile.ts`, the crate suite beside `risk-tiers.mjs` and `unit-route.mjs`, gate/structural suites for the touched docs and scripts; `tests/normative-drift.test.mjs` and `tests/cli-coverage.test.mjs` read the touched normative surfaces | repository | `rg -l -e "gate-receipt" -e "review-topology" packages/agentic-workflow/test packages/agentic-workflow-schema/test scripts tests` (the touched paths' own readers); skill-context budgets re-checked after reference edits |
| held-constant | the closed vocabularies keep their homes: `TRIAGE_VERDICTS`, `GATE_RECEIPT_VERDICTS`, `CEREMONY_PROFILE_PIECES`, `SIZE_TIER_KINDS` stay in `packages/agentic-workflow-schema/src/` (vocabulary residency); `risk-tiers.md` stays the per-tier table's one owner; the drift/coverage gates keep reading every touched normative surface | repository | `rg -n "IR1-vocabulary-residency" AGENTS.md` + `rg -n -e "schema-export:CEREMONY_PROFILE_PIECES" -e "schema-export:TRIAGE_VERDICTS" -e "schema-export:SIZE_TIER_KINDS" -e "schema-export:GATE_RECEIPT_VERDICTS" packages/agentic-workflow-schema/src` |
| boundary | none moves — the synthesizer's output stays the findings table; the lane's phase order and the envelope stay byte-identical; the compressed lane is a variant inside the existing unit-doc grammar, added at the per-tier table (the table's one home) | request | #825 `## Surfaces`, #827 `## Proposal` item 2 ("pinned like the lane's other grammars so the slimming is machine-checked") |
| reader | review-pack consumers (every install's review runs), lane operators (the small-tier commit message), triage operators (the quote's first position) | repository | `rg -n "review-change and triage-issue" docs/features/_TEMPLATE/SPEC.md` (the findings-table's writers) + `rg -n "Documentation currency ships with the unit" AGENTS.md` |
| superseded | the prose that orders the two ceremony passes as LLM passes drops in the same change (documentation currency); no `.es.md` siblings | repository | `rg -n -e "workflow-discipline" -e "spec-drift" skills/review-change/references/REVIEW_PROCESS.md skills/review-change/references/ADVERSARIAL_SETUP.md` + the template's carriage rows `rg -n "pr-body.md" docs/features/_TEMPLATE/SPEC.md` |
| version-target | the repo's own train version pins (schema package + crate pin with the skills tree), exact | repository | `rg -n "one train version \(D-40-14\)" AGENTS.md` |
| removal-cost | each slice reverts as its own diff; the citation step's cost is the prose re-triage (#825 item 3, the `prose-gate-inventory` sweep owns it); the compressed-lane template variant is additive to `_TEMPLATE/SPEC.md`'s grammar | repository | `rg -n "prose-gate-inventory" docs/ROADMAP.md` (row 96's triage rubric) + #825 `## Proposal` item 3 |
| measurement | baselines cited by the origins: per-review isolated sessions ~230k tokens, 53 such sessions = 12.2M in the 2026-11-30→12-04 window (#825); doc-vs-code weights 817/816/766/747 (#827); 777-combined 0.57M / 7.1M (16 sessions) / fix 783 1.5M/270 turns (#826); 2026-12-15 fixture experiment: economy rule 195 messages vs 287-message timeout loop (#972 comment) | request | #825/#827/#826 `## Measured motivation` + #972 owner comment `id="7742526986"` |
| lane-collision | none — sibling worktrees: fix-1032-profile-demotion-routes (pi-package routing + ceremony-profile docs; different files), feat-1011-aot-runner-binary (binary/runtime); no open PR touches these paths (checked 2026-12-17) | repository | `rg -n "packages/pi-agentic-workflow" /home/agent/projects/agentic-workflow/.worktrees/fix-1032-profile-demotion-routes/docs/fix/1032-profile-demotion-routes/SPEC.md` + `gh pr list --state open --json number,headRefName` (empty output) |
| reversibility | each slice undoes by reverting its own diff; the #826 changes are prose-and-sensor emission (no schema break required — the conditions' evidence requirements stay unchanged); no irreversible surface is touched, so `one-shot` is not disqualified — but this unit runs the lane regardless (the request names it) | request | #826 `## Non-goals` ("this issue changes how often the route is reached, never its safety") |

## One-time departure recorded (owner-issued, not agent-invented)

The lane-initiated request names a fold whose three slices equate roughly to a
one-shot scale each, yet the request itself opens **the unit doc lane**
(#972's body: "One unit carrying…"). The pre-spec does not re-route: the
request's own words fix the shape, `ceremony tier classify` on the fold's
declared surfaces answered `standard` (verified run, see unit doc Evidence), and
`questions: none` + standard tier is the recorded start — the lane's triage
reads it.

## Calibration

- One question maximum here: none earned — the three origin issues carry the
  scope, non-goals and ACs verbatim, and every IR10 verify-before-design item is
  a receipt the design step owes, not a pre-spec question (ELICITATION.md
  §Boundary).
- Cross-family: same-family declared (this box runs one family; the degradation
  is the artifact's own shape, not a hidden assumption).
