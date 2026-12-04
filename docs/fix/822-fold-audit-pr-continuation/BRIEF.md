# BRIEF — fix/822-fold-audit-pr-continuation

One page for a reviewer or a fresh lane/leg carrier.

## What

Fix the hand-off coverage gap the machine layer already grants but the
producer/narration surfaces never show: when `fold-findings`' emitted repair
receipt grants merge currency (`RE-REVIEW-SKIPPED`, or `RE-REVIEW-OPTIONAL`
without a recorded re-review decision), the `→ Next:` hand-off never names
`/audit-pr` as a consumer route, and `workflow-status` has no repair-receipt
signal at all.

## Why

The coverage argument, stated in the originating issue: on a docs-only delta
there is no code for `review-code` to judge; coherence is covered by
`audit-docs`; the gate already ran; ceremony-signal mining lives in
`product-audit`'s journal dimension plus `aw-doctor`'s upstream half — so a
consumer following the recommended hand-off pays a full re-review over a delta
the machine has already proved cheap.

## What changed

- `skills/fold-findings/SKILL.md`: closing-block decision table and `→ Next:`
  rows branch on the receipt's currency. When currency is granted the hand-off
  cites `/review-change` first (D2: owner keeps #698 S9's default) and `/audit-pr`
  as the explicitly named alternative. The `RE-REVIEW-REQUIRED`,
  `REPLAN-ROUTE`, `PRODUCT-ROUTE` branches are untouched.
- `packages/agentic-workflow/src/runner/sensors/workflow-status.mjs`: reads the
  newest repair receipt at the PR head and emits `/audit-pr` in
  `next.alternatives` alongside `/review-change`, degrading gracefully when the
  forge read fails.
- `skills/workflow-status/references/*` and
  `skills/fold-findings/references/FOLD_POLICY.md`: prose stays in step with
  the machine surface it describes.

## What did not change

The machine currency layer (`CURRENCY_ROUTES` / `judgeRepair`), the
`audit-pr` receipt gate, and every non-currency hand-off branch stay exactly
as they were — the fix is hand-off surface only.

## Owner orders recorded

- D2 (2026-12-04): `/review-change` first, `/audit-pr` cited second — the
  cost-beneficio-default wording in issue #822 is superseded by this answer.
- D3 (2026-12-04): the unit runs with Relay legs, not inline `/execute-phase`.
