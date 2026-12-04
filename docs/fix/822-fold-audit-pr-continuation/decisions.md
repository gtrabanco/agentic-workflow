# decisions — fix/822-fold-audit-pr-continuation

Append-only. Open questions and owner decisions live here (the
`open-questions@1` block the dispatcher reads), newest last.

```text
open-questions@1
id | date | type | question | blocks | search-receipt | options | route
Q1 | 2026-12-04 | open-question | When the fold's receipt branch grants merge currency (RE-REVIEW-SKIPPED, or RE-REVIEW-OPTIONAL without a recorded re-review decision) and the hand-off now cites both continuations, which recommendation order does the owner record — /review-change first (ceremony-preferable), /audit-pr first (cost-beneficio), or co-equal? | the closing-block rows, the AC1 verification wording and the workflow-status ordering cannot be written until the owner's position is recorded; #698 S9 made re-review the deliberate default and only the owner may re-frame it (IR10 asks, never infers) | skills/fold-findings/references/FOLD_POLICY.md; scripts/review-loop-discipline.test.mjs:311-320 literal "re-review default"; #698 (repair-receipt contract) and #702 (audit-pr consumption) as the recorded prior decisions; issue #822's own "verify before designing" row 6 | <option A — keep /review-change first, add /audit-pr as a cited alternative (minimal deviation from S9)> \| <option B — /audit-pr first when the receipt grants currency, /review-change second (cost-beneficio default)> \| <option C — co-equal, unordered citation> \| Decide for me \| Explain the options | unit-lane
Q2 | 2026-12-04 | open-question | Relay legs or inline /execute-phase for the unit's execution phases? | the hand-off cannot be printed until the owner chooses the seam; pi-web is present and the router printed relay: bootstrap-needed | packages/agentic-workflow/src/runner/sensors/… relay check; unit-lane SKILL §Step 4 (relay: bootstrap-needed never hands off inline on its own) | <option A — Relay legs: fresh-context legs, one phase per leg, coherence review replaces the lane's inline pre-PR review> \| <option B — inline /execute-phase 822-fold-audit-pr-continuation P<k>> | unit-lane
```

Closed decisions (newest last):

```text
open-questions@1
id | date | type | question | blocks | search-receipt | options | route
D2 | 2026-12-04 | decision | Q1 — which recommendation order when currency is granted? | — | owner answer (selection "review-first", 2026-12-04) | /review-change stays first (ceremony-preferable default is kept); /audit-pr is added as an explicitly cited alternative, never ahead of it | unit-lane
D3 | 2026-12-04 | decision | Q2 — Relay legs or inline /execute-phase? | — | owner answer (selection "relay-legs", 2026-12-04) | Relay legs — the packet is bootstrapped this turn and leg 1 is dispatched as the agenda's final action; on "relay" the baton's State goes Active first | unit-lane
D4 | 2026-12-04 | decision | leg-2 plan change — how does the sensor observe a current repair receipt at the PR head without a forge text read? | — | pinned A:7 invariant on the sensor's forge reads (`scripts/workflow-status-sensor.test.mjs`, feature 38's F28/F29): a `--json` field list on workflow-status must never request `body|comment`, so the first cut (`pr view --json headRefOid,comments`) cannot pass without amending a pinned surface | content-free observation: one head read (`pr view --json headRefOid`) plus one forge search per currency route (`pr list --search "sha=<head> route=<route> open=0 in:comments" --json number`); presence semantics — `judgeRepair` (audit-pr step 1) stays the currency authority; the surface publishes an advisory alternative, never a verdict; scope `unit-only`, rationale in the SPEC `## Log` D4, suite re-pin in the same PR (a8f44f353) | unit-lane
```
