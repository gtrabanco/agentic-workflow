```text
open-questions@1
id | date | type | question | blocks | search-receipt | options | route
Q3 | 2026-12-15 | open-question | S1 (#824) — where does the review-attempt cap live and what is its durable count carrier? | the cap's refusal carrier and its durable read source (AC1/AC2): a cap with no durable count cannot refuse across sessions | forge-read issue 824 §Verify before designing; packages/agentic-workflow/src/runner/ceremony/index.mjs (REGISTRY, closed object/op set); review.mjs:40-52 (`reviewsOf` parses the `## Log` `R<n>` entries); src/correction-budget/index.mjs (`MAX_BUDGET = 3`, a fold-round budget, not a review-attempt count); review.mjs:440-470 (read op counts R<n>, refracts no cap) | a new op on the existing `review` object reading R<n> from the unit doc's `## Log`, cap 2 \| count from PR-head REVIEW-PASS markers (forge-dependent) \| a new top-level `review-budget` command | design
Q4 | 2026-12-15 | open-question | S2 (#828) — what happens to the standard tier's `budget_threshold` due ground once standard no longer reviews per slice? | the `REVIEW_DUE_REASONS` vocabulary edit and its two readers (executor task-boundary computation, sensor `detail.review_due`) | REVIEW_DUE_REASONS (packages/agentic-workflow-schema/src/vocabularies.ts:619-629); reviewDueVerdict (ceremony/review.mjs:78-124); workflow-status.mjs:1977-2042; risk-tiers.md:126-155 §Review cadence; 753 decisions.md D2 (progressive-by-default) | delete `budget_threshold` under IR6, high keeps `escalation_line`, `--ask` keeps `user_ask` \| keep the token scoped to high \| keep it re-pointed at the standard close review | design
Q5 | 2026-12-15 | open-question | S3 (#829) — which audit-pr checks are 100% mechanical (code) versus which genuinely need an agent session? | the AC3 enumeration: every prose-only check the session adds that the machine gate lacks is either mechanized or marked `prose-only` | forge-read issue 829 §Acceptance criteria + §Verify before designing; audit-pr-gate (src/audit-pr-gate/index.mjs:68-97 closed GATE_NAMES, evaluate/hygiene/comment); skills/audit-pr/SKILL.md + references/01_MERGE_GATES.md + 03_AUDIT_PROCESS.md; owner answer 2026-12-15 (mechanical checks are code, the skill runs a command) | enumerate and mark prose-only, partial continuation survives untouched (#822 owns it) \| retire the RE-REVIEW-OPTIONAL continuation here \| mechanize every mechanical check as a command the skill runs, leaving the skill with only the genuinely judgment-dependent steps | design
```

# decisions.md — 974-review-loop-bounds-fold

Append-only owner answers and dated decisions for this unit. The `open-questions@1`
block above is the design pass's ask; the `decision` rows and the two earlier owner
answers (Q1/Q2) follow below.

## Owner answers recorded before the design pass

| id | question | searched | options | decision | date |
|---|---|---|---|---|---|
| Q1 | How should the implementation phases run — relay legs or the inline per-phase hand-off? | triage block (`relay: bootstrap-needed`, `relay-seam: ask`); skills/unit-lane/references/RELAY.md §Bootstrap step 3; docs/workflow/CONFIG.md relay.seam row | relay legs / inline | relay | 2026-12-15 |
| Q2 | What default should the delta-review convergence cap use? | packages/agentic-workflow/src/correction-budget/index.mjs (`MAX_BUDGET = 3`); issue #824 §Measured motivation + §Proposal 2; the #159-era two-cycle cap lineage (memory obs 1635) | 3 attempts / 2 attempts / another value | 2 | 2026-12-15 |

## Design decisions (Stage 4)

```text
open-questions@1
id | date | type | question | authority | where | chosen | discarded | scope
D1 | 2026-12-15 | decision | Q3 | human-owner | ask form (this leg), recorded here | a new op on the existing `ceremony review` object reading the `R<n>` count from the unit doc's `## Log`, cap 2, refusing a dispatch past it (exit 2, typed envelope, operator-exit vocabulary) | counting from PR-head REVIEW-PASS markers (forge-dependent, not durable offline) and a new top-level `review-budget` command (breaks the closed ceremony family) | unit-only
D2 | 2026-12-15 | decision | Q4 | human-owner | ask form (this leg), recorded here | delete `budget_threshold` from `REVIEW_DUE_REASONS` under IR6 — the standard tier no longer fires a per-boundary `due`; high keeps `escalation_line`; `--ask` keeps `user_ask`; the `risk-tiers.md` §Review cadence "progressive by default" paragraph is re-worded to high-only in the same change | keeping the token re-scoped to high (a misleading name) and re-pointing it at the standard close review (a meaning change rather than a retirement) | unit-only
```

**D3 — the S3 enumeration principle (owner answer, 2026-12-15).** The owner's
answer to Q5 reframed the question: *"If this is 100% mechanical I understand it can
be done via code and that the skill could be reduced to running a command? This is not
a decision."* (owner, translated from Spanish) So the S3 leave is **not** a "keep or retire the continuation"
choice: it is the enumeration AC3 already demands with the owner's criterion
applied — **every check the audit-pr session's merge-readiness contract states
that is 100% mechanical (decidable from the repo/forge bytes with no judgement)
must be mechanized into the machine gate, and the skill reduced to running
commands**; only the genuinely judgement-dependent steps stay prose. The
`RE-REVIEW-OPTIONAL` continuation is left untouched in this unit (#822 owns it) —
it is not part of the re-tiering. The enumeration table is a P7/P8 deliverable:

| audit-pr check (01_MERGE_GATES.md / 07 process) | mechanical? | disposition |
|---|---|---|
| Acceptance coverage (receipt names every SPEC AC) | yes — receipt field vs. SPEC AC list | already in `audit-pr-gate` `acceptance-coverage` gate (machine) |
| All phases complete | yes — unit doc `## Tasks` completion | already `phases-complete` (machine) |
| Scope integrity (creep) | yes — changed paths vs. SPEC surfaces | already `scope-creep` (machine) |
| Docs updated | partial — file existence/grep is mechanical; "still true" judgement is not | `docs-updated` gate exists; the judgement step stays prose-only |
| Traceability (`Closes #N`, roadmap row, PR link) | yes — forge/roadmap read | already `traceability` (machine) |
| Verification gate / CI + gate receipt current+pass | yes — `gate-receipt verify` + `statusCheckRollup` | already `ci` + `gate-receipt` gates (machine) |
| Mergeability | yes — forge PR metadata | already `mergeability` (machine) |
| Review receipt current | yes — `review-receipt verify` | already the receipt gate (machine) |
| Closure integrity | yes — `Capability closure` block present + rows match AC | already `closure` (machine) |
| Scope integrity (descope) | yes — amendments vs. issues | already `descope` (machine) |
| Architectural invariants | yes — receipt field result | already `invariants` (machine) |
| Hygiene: tree-clean / branch-pushed / pr-ready | yes — `git status`, ahead count, `isDraft` | already the 3 hygiene gates + `hygiene --apply` (machine) |
| **Verdict comment posted (merge-ready / blocked marker)** | yes — marker carries the SHA, idempotent by marker | already `audit-pr-gate comment` (machine) |
| **AC links a demonstration artifact** | mechanical — every `Proved by` cell of the unit doc's `## Acceptance criteria` names a demonstration | **mechanized (P8):** the `acceptance-demonstration` machine gate in `audit-pr-gate` (`acceptanceDemonstrationGate`, `latestAuditGates`) fails an AC row with a blank `Proved by` cell; the session no longer eyeballs it |
| **The "few things the human should still eyeball" manual list** | no — surfacing what a human should look at is a judgement call | **prose-only** |
| **Deferral reality: a postponement cites a tracked issue + trigger** | partial — the existence of a linked issue + trigger is mechanical to check; whether the deferral is *real* is judgement | **mechanize the existence check; prose-only for the judgement** |
| **Verdict printing format + full PR URL** | yes — fixed block shape | **mechanized:** `renderMergeReadyBody`/`renderBlockedBody` fix the marker + block shape; the full URL is the skill's fold-in |
| `RE-REVIEW-OPTIONAL` continuation (#822) | out of scope here | **left untouched** — #822 owns it |

The table is refined at P7/P8 against the real gate code (`audit-pr-gate`'s
`GATE_NAMES` and the `02_CLOSURE_AND_SCOPE_GATES.md` content); the disposition
column is what the P7 suite asserts. Nothing in this column relaxes the machine
gate — mechanizing adds a gate check, retiring a prose-only line removes a
session-only judgement, and the machine gate's strictness is unchanged.

```text
path-protection-records@1
kind | paths | phase | date | authority | justification
justification | packages/agentic-workflow-schema/test/review-due.test.mjs | P6 | 2026-12-15 | execute-phase | the review-due vocabulary suite pins the closed reason set; S2 (D2, IR6) retires `budget_threshold` from `REVIEW_DUE_REASONS`, so the expected array drops the retired token (0 deleted cases, 1 updated set expectation) — the change that supersedes the surface deletes its expectation in the same commit
justification | packages/agentic-workflow/test/ceremony-review-due.test.mjs | P6 | 2026-12-15 | execute-phase | the `due` op suite's computed-grounds case pins the standard tier's `budget_threshold` ground; S2 (D2) retires it, so standard answers `not_due` with an empty reason set while high keeps `escalation_line` (0 deleted cases, 1 updated expectation)
justification | packages/agentic-workflow/test/workflow-status-review-due.test.mjs | P6 | 2026-12-15 | execute-phase | the sensor parity case pins the standard `budget_threshold` projection; S2 (D2) retires the ground, so the parity case asserts the new `not_due` / empty-reason set (0 deleted cases, 1 updated expectation)
justification | packages/agentic-workflow/test/audit-pr-receipt.test.mjs | P8 | 2026-12-15 | execute-phase | the merge-ready-receipt-bytes case pins the total gate count in the `- Gates (2/14)` line; S3 (owner D3) adds the `acceptance-demonstration` gate to `GATE_NAMES`, so the derived total is 15 and the expectation moves with it (0 deleted cases, 1 updated count expectation) — the change that supersedes the surface updates its expectation in the same commit
```
