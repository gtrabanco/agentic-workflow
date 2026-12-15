# external-verify.md — 974-review-loop-bounds-fold

```text
EXTERNAL VERIFY — base: a5971f46c15c1c2b951d012c716d0378755b56db · head: bd5456eb3e69a23982f5d27b7eee5f1c42c6fc0d
Blockers: 0

Advisories: 2 —
  1. docs/workflow/LIFECYCLE.md:173 — the program-summary line still reads "`/audit-pr` — the merge gate"
     without the tier qualifier inline; the qualification lives in the same section's rung 4 (lines 194–199,
     which names the standard receipt-only closeout). The ladder section is the qualified owner surface, so
     no sibling asserts the retired truth — but the summary is the first line a reader hits. Why advisory:
     prose in the same document as its own qualifier; no behaviour routes through it (unit-route owns routing,
     and `closeoutCommand(recordedTier)` is the code path). Smallest action, if ever taken: append "(tier-gated)"
     to line 173.
  2. docs/features/974-review-loop-bounds-fold/decisions.md (Enumeration row "Deferral reality") — the
     disposition says "mechanize the existence check", but no dedicated machine gate landed for it; the
     existence check's coverage stays distributed (the session's 03 step 4 prose + the `phases-complete`
     gate's "explicit, tracked deferral" cell in 01_MERGE_GATES.md). Why advisory: the P7 suite (the
     disposition column's asserted consumer) is green and asserts no new gate; owner D3's criterion is
     otherwise honored (AC-demonstration mechanized, judgement rows explicitly prose-only). Smallest action,
     if ever taken: either a tracked-issue-existence gate in `latestAuditGates` or re-word the row to
     "covered by `phases-complete` + prose step 4".

Known: 2 —
  1. root-gate load flakes under parallel dispatch (risk-tier-ceremony, run-root-suite, skill-surface-counts,
     structural-sibling-pins, skill-lint, worktree-guard, relay-packet, secret-scan) — already recorded in the
     unit doc's Log E13 with the serial re-run evidence; not re-counted.
  2. `workflow-status-sensor` two 5s slow-forge timeouts — recorded at leg 4 (E10) as pre-existing at base;
     not re-counted.

Sibling sweep: clean — `budget_threshold` survivors only narrate the retirement (vocabularies.ts:615,
  ceremony/review.mjs:268, README) or live in dated historical records (docs/LOGS.md, the pre-spec, unit
  753's own record); the retired "progressive by default" cadence paragraph has no asserting survivor;
  `audit-pr`-session-for-all-tiers prose none. The relay packet contract shows an empty diff.

Completeness: S1→P3/P4 (cap op: refusal exit 2 with typed `review-convergence-cap@1` envelope, 3 owner
  options, durable `## Log` `R<n>` carrier, 746/799 rejected-fixture replays, `composes_with:
  correction-budget@1`) · S2→P5/P6 (standard `not_due`/empty reasons at boundary; `escalation_line`
  high's own; `--ask` keeps `user_ask`; `## Rerank` re-raise to slice review verified; invalid-tier rerank
  fail-closed keeps `union`; `budget_threshold` retired from the schema export; sensor parity via the shared
  pure half) · S3→P7/P8 (`tierCloseout` standard receipt-only zero-session, high ordered stage exact,
  unknown tier fail-closed to the session; `acceptance-demonstration` gate mechanized and probe-verified
  blank-vs-filled; `#891` blockedBy live-reads only #823 CLOSED) · AC-NG asserted (gate set 14→15 strictly
  extended, no vocabulary change for S1, no auto-merge, relay contract untouched) · O1–O12 all `verified`
  (spot-reproduced O1, O5, O6, O8, O9, O12 this session).

Independent probes (this session, not the shipped suites): cap boundary arithmetic — 799 at count 14 with
  `--cap 15`/`--cap 14` exit 0, `--cap 3` exit 2; 746 at `--cap 2` exit 2 with `cap_exceeded` + options;
  `--cap 0` exit 1 usage; `ceremony review due 974… --ask` → `due ['user_ask'] scope union`; unknown tier
  → `closeoutCommand` answers `/audit-pr` (session, fail-closed); machine gate 15 gates over the 974 doc.

Validators re-run green: unit-doc validate (violations []) · verify VERIFY PASS (8 checks) ·
scaffold-contract authoring ACCEPTANCE MATCH · phase-lint PASS (observed P1–P6 lines) · docs-generate --check
PASS · touched suites: review-convergence-cap 14 · review-due-tier-cadence 11 · audit-pr-tier-gate 14 ·
audit-pr-receipt 38 · unit-route 68 · ceremony-review-due 8 · workflow-status-review-due 5 ·
machine-contract+review-due+review-due-ban 37 · schema package 1225 pass · inviolable-rules 14 rows · 1 home.

Spot check: bun test packages/agentic-workflow/test/review-convergence-cap.test.mjs → 14 pass · 0 fail,
  matching Log E5's reported GREEN — match.

Verdict: VERIFIED
```

- Reviewer: Relay leg 6, fresh-context coherence review (attempt 1 of the 3-attempt budget).
- Receipt bound to head `bd5456eb3`; a delta verdict is owed only when blockers-corrections land after it.
- The two advisories route to the owner's queue (no code defect reproduces); the unit is merge-ready per
  the charter's finish line.
