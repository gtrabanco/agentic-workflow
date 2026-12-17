---
type: fix
scope: small
---

# local-journal-carrier-workflow-run

> One-line: the carrier check follows the weekly aggregation with
> `workflow_run` — the `pull_request` trigger was recursion-dead for the only
> PR that matters — and the aggregation run's receipt becomes visible in its
> summary, so a refuse-or-quarantine decision is readable on the forge.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
```

## Issue

No forge issue. Local unit, applied inline by the owner's local workflow
(route: local-minimal; the tier classifier answered `high` on the CI surface,
one-shot disqualified aloud, the owner ordered the fix). Reproducer observed
on the forge: PR #1010 (`journal-aggregate-2026-W51`), run 49699812590 —
conclusion `failure`, zero jobs, "This run likely failed because of a
workflow file issue", no log. Every weekly journal PR carries the same red X.

## Specs

Verbatim from the owner's request (translated: "the journal-aggregate PRs
also run journal-carrier.yml and it always errors (obviously). We need to fix
this if it is fixable"), one requirement per distinct ask:

**S1 — the dead PR trigger is replaced by a trigger that fires for the batch
PR.** The weekly PR is created with `GITHUB_TOKEN` (no `JOURNAL_PR_TOKEN`
secret exists in the repo — verified by API), and GitHub never runs a
`pull_request` workflow for an event that token created; no `if:` can save it
because the run dies before any job exists. The fix is `workflow_run` on
`journal-aggregate`: it fires in the base repository's context regardless of
the token that created the PR, and waits for `completed`.

**S2 — the follower checks the tree the aggregation actually pushed.** The
`workflow_run.head_sha` of a successful aggregation is the batch PR's head —
also what the PR merges. A failed aggregation push leaves no new carrier to
check, so the follower runs only behind a `success` conclusion.

**S3 — the aggregation run's own receipt becomes visible.** The aggregation
step is already the fail-closed door: validate-then-mutate, refusals leave
everything in place, mechanical byte faults quarantined (issue #927 — a
pre-push `--check` is deliberately absent, it would deadlock the week on
exactly the faults quarantine exists for). What was missing is visibility:
the receipt, with refusal names and `quarantined` rows, must reach
`GITHUB_STEP_SUMMARY` so a red run explains itself without opening the log.

**S4 — no second copy of the command.** The follower runs the same argv the
local gate's `journal-carrier-check` step declares, read from `STEPS`; the
sync test keeps the two from drifting (reproduces at commit 3addbce0e).

## Decisions

D4 — the protected-path justification for the suite edit lives in this
unit's [decisions.md](decisions.md) — the carrier the guard reads.

D1 — `workflow_run` over `pull_request_target`. `pull_request_target` runs in
the base context, but it still never fires for a GITHUB_TOKEN-created PR, and
it is a privilege footgun the repo's own review note rejects
(reproduces at commit 3addbce0e). `workflow_run` keys on the aggregation run
itself: fire-once semantics, base context, and the guard condition
(`workflow_run.conclusion == 'success'`) is a workflow-level `if`, evaluated
even when no job needs the event's payload. The owner confirmed both routes
over a PAT secret: a secret is per-repo configuration every target project
must recreate, the workflow pair is exported by the scaffold.

D2 — a pre-push `journal aggregate --check` inside the aggregation step is
REJECTED. It would refuse what the aggregator quarantines (issue #927's
mechanical-fault path) and deadlock the weekly batch fail-closed — the exact
outcome the quarantine path exists to prevent. The refused alternative is
pinned by CI-6's negative assertion.

D3 — per-branch human-commit coverage does not regress. Its carriers stay
the local gate's `journal-carrier-check` (pre-push hook, treeState per issue
#940) and the aggregator's own fail-closed validate-then-mutate. A human PR
touching the carrier keeps the test-affected root suites; the follower is
the aggregator-batch PR's carrier, the one the dead trigger failed.

## Acceptance criteria

- **AC1 (S1)** — the carrier-check workflow no longer declares a
  `pull_request` trigger; it follows `journal-aggregate` with
  `types: [completed]`. Check: `bun test tests/journal-carrier-ci.test.mjs`
  exits 0 (case CI-1).
- **AC2 (S2)** — the follower checks out `workflow_run.head_sha`, runs only
  behind a `success` aggregation, and carries the same unmasked verdict
  contract. Check: same suite, cases CI-1/CI-3.
- **AC3 (S3)** — the aggregation step's receipt reaches
  `GITHUB_STEP_SUMMARY` and the step keeps `set -euo pipefail`; no
  `journal aggregate --check` pre-push is reintroduced. Check: same suite,
  case CI-6; `bun test tests/release-workflows.test.mjs` exits 0.
- **AC4 (S4, regression guard)** — the command argv remains the gate's
  `journal-carrier-check` argv (case CI-2) and the prerequisites remain the
  step's `DEPS` (case CI-4); the fixture reproducer keeps refusing a
  truncated fragment (case CI-5).

## Tasks

- P1 — the unit doc and its ledgers frozen at cut (validator: this file
  parses; `runner unit-doc validate` on the branch)
  (Implements: S1, S2, S3, S4)
  - Relevant files: docs/fix/local-journal-carrier-workflow-run/SPEC.md
- P2 — the RED suite: tests/journal-carrier-ci.test.mjs rewritten for the
  workflow_run contract, observed failing on the current workflows
  (validator: `bun test tests/journal-carrier-ci.test.mjs` exits 1 at the
  red commit: CI-1 fails on the dead `pull_request` trigger, CI-6 fails on
  the absent summary sink)
  (Implements: S1, S2, S3)
  - Relevant files: tests/journal-carrier-ci.test.mjs
- P3 — journal-carrier.yml becomes the workflow_run follower; the
  aggregation step tees its receipt into the run summary
  (validator: `bun test tests/journal-carrier-ci.test.mjs` exits 0)
  (Implements: S1, S2, S3, S4)
  - Relevant files: .github/workflows/journal-carrier.yml,
    .github/workflows/agentic-workflow-journal.yml

## Log

- D 2026-12-16 — D1: workflow_run follower chosen over PAT secret
  (owner-confirmed, both routes) and over pull_request_target (whose
  trigger is also dead for a GITHUB_TOKEN-created PR); D2: pre-push
  `--check` rejected (issue #927's quarantine path); D3: human-commit
  carriers unchanged. Unit-only scope.
- E 2026-12-16 — RED: `bun test tests/journal-carrier-ci.test.mjs` exit 1
  (CI-1 on the dead `pull_request` trigger, CI-6 on the absent summary
  sink) — red commit recorded on landing.
- E 2026-12-16 — GREEN: same suite exit 0 after P3; release-workflows
  pin (JOURNAL_PR_TOKEN preference) still green — the fallback contract is
  unchanged, the follower removes the dependency on it.
- E 2026-12-16 — local gate: disclosed below in Findings (owner is the
  external verifier).

## Planning evidence

Embedded ledger (shape owner:
`skills/pre-execution-review/references/LEDGERS.md`).

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | measured | the failure is startup-level: run 49699812590, conclusion `failure`, zero jobs, no log — the token-recursion case, not a workflow-file fault | `gh run view 49699812590` on PR #1010 (observed 2026-12-16) | verified 2026-12-16 | O1 |
| PE-002 | file-read | the helper docstrings' claim — on fork PRs (owner PR, base head) — was wrong for the batch PR, which is created by GITHUB_TOKEN in-source; the workflow comment names it but the JOURNAL_PR_TOKEN secret does not exist in the repo | `.github/workflows/agentic-workflow-journal.yml:107-121`; `gh api repos/gtrabanco/agentic-workflow/actions/secrets` (empty, observed 2026-12-16) | verified 2026-12-16 | O1, O4 |
| PE-003 | upstream-doc | `workflow_run` fires in the base repository's context `GITHUB_TOKEN` or not, waits for `completed`, and exposes `workflow_run.conclusion` / `workflow_run.head_sha` — the follower can gate on success and check out the pushed tree | GitHub Docs, *Events that trigger workflows* § `workflow_run` (fetched 2026-12-16) | verified 2026-12-16 | O1, O2 |
| PE-004 | file-read | the aggregation command is already validate-then-mutate; it emits a receipt object whose `quarantined` rows and refusal names are the summary's payload; the pre-push `--check` is the rejected censor | `packages/agentic-workflow/src/journal/aggregate.mjs` (module docstring, checkJournal); `docs/fix/783-journal-fragments-trailing-newline/SPEC.md` S4 | verified 2026-12-16 | O3 |
| PE-005 | file-read | the template's example workflow and the docs already ship `journal aggregate` as CI-only; the workflow change is exportable as-is through the scaffold (template/docs + skills install path) | `docs/workflow/REPLICATE.md` (template shipping), `.github/workflows/agentic-workflow-journal.yml` header | verified 2026-12-16 | O4 |
| PE-006 | file-read | the JOURNAL_PR_TOKEN test pin in tests/release-workflows.test.mjs asserts the fallback expression — the workflow change below does not touch that step | `tests/release-workflows.test.mjs:601-611` | verified 2026-12-16 | O5 |

## Obligations

Embedded ledger (shape owner:
`skills/pre-execution-review/references/LEDGERS.md`).

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 | the follower fires in the base context for the token-created batch PR — the run must have jobs | P3 | P3 | execute-phase | case CI-1 proves the trigger; forge-side observation confirms jobs on the next weekly run | the CI-1 green line on landing; the next manual dispatch on the branch | implemented |
| O2 | S2 | the follower lints the tree the batch PR merges | P3 | P3 | execute-phase | case CI-1's `head_sha` assertion | the CI-1 green line | implemented |
| O3 | S3 | the aggregation receipt is visible in the run summary, refusal or quarantine included | P3 | P3 | execute-phase | case CI-6 | the CI-6 green line | implemented |
| O4 | S4 | no second argv copy; the follower reads STEPS' argv via CI-2 | P3 | P3 | execute-phase | cases CI-2, CI-4 | the CI-2/CI-4 green lines | implemented |
| O5 | — | the JOURNAL_PR_TOKEN fallback test pin still holds (the fallback contract is deliberately unchanged) | P3 | P3 | execute-phase | `bun test tests/release-workflows.test.mjs` exit 0 | the suite green | implemented |
| O6 | — | no protected-path weakening: tests/journal-carrier-ci.test.mjs is modified only under the justification row in this file's Decisions section (D4) | P2 | P2 | execute-phase | the justification row exists before the test edit | the row under D4 | implemented |

## Findings

| id | severity | impact | surface | classification | re-trigger condition |
|---|---|---|---|---|---|
| F1 | note | the JOURNAL_PR_TOKEN secret is absent; setting it would still improve the batch PR's pagination/wiring, but the follower makes it no longer necessary — the workflow comment naming it as the only fix is now stale and updated by this unit | .github/workflows/agentic-workflow-journal.yml | ignore (documented decision D1) | a target project whose aggregator must create PRs that carry additional checks beyond this pair |
| F2 | note | the follower runs `bun install --frozen-lockfile` + a schema build for a check that the aggregator already ran in-process in the same run — a duplicated cost, accepted because the follower's verdict must be independent of the aggregation job's own process | .github/workflows/journal-carrier.yml | ignore (cost, not correctness) | if the weekly run's wall-clock becomes a problem, the crate could grow an aggregate `--lint` subcommand the follower runs without install |

## decisions (path-protection justification)

Recorded in [decisions.md](decisions.md) — the carrier the path-protection
guard reads — together with D1..D3 in full.
