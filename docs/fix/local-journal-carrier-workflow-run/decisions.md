# Decisions — local-journal-carrier-workflow-run

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
justification | tests/journal-carrier-ci.test.mjs | P2 | 2026-12-16 | execute-phase | the suite's own subject (the workflow pair it pins) changed by this unit: CI-1 replaces the dead pull_request trigger pin with the workflow_run contract, CI-6 adds the summary-sink and rejected-censor pins, CI-7 renames the read-only posture pin; every pre-existing assertion is preserved or re-targeted, none weakened (CI-2/3/4/5 kept verbatim, the CI-5 fixture reproducer untouched)
```

- D1 (2026-12-16) — `workflow_run` over `pull_request_target`. `pull_request_target` runs in the base context, but it still never fires for a GITHUB_TOKEN-created PR, and it is a privilege footgun the repo's own review rejects. `workflow_run` keys on the aggregation run itself: base context whatever token created the PR, and the guard condition (`workflow_run.conclusion == 'success'`) is a job-level `if` that is evaluated even when no job would otherwise run. The owner confirmed both exportable routes (workflow_run pair, and the in-aggregation receipt visibility) over a PAT secret: a secret is per-repo configuration every target project must recreate, the workflow pair is exported by the scaffold. Cross-unit relevance copied from the unit doc's D1; this file owns the protected-path record only.
- D2 (2026-12-16) — a pre-push `journal aggregate --check` inside the aggregation step is rejected: it would refuse what the aggregator quarantines (issue #927's mechanical-fault path) and deadlock the weekly batch fail-closed. Pinned by CI-6's negative assertion.
- D3 (2026-12-16) — per-branch human-commit coverage does not regress: its carriers stay the local gate's `journal-carrier-check` (pre-push hook, treeState) and the aggregator's own fail-closed validate-then-mutate.
