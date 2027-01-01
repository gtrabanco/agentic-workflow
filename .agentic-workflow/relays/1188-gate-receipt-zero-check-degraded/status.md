# status — baton (fix/1188 gate-receipt fail-open)

State: Complete
Legs: 2 → 3
Phase: P5
Review: receipt current at 379cfc5ed1d24425cdcd5f3b30a3fb9f2104161e · pr https://github.com/gtrabanco/agentic-workflow/pull/1191
Evidence: docs/fix/1188-gate-receipt-zero-check-degraded/SPEC.md · ## Log (E1–E4, G1, G2, P1–P5, R1)
Claims: leg-3-relay holds leg 3 · claimed 2027-01-01T20:45:00Z
Last leg commit: 379cfc5ed (the review-receipt head) · seam d75b3d335 · red commit 5eff0532f

Working location: /home/agent/projects/agentic-workflow/.worktrees/fix-1188-gate-receipt-zero-check-degraded
Branch: fix/1188-gate-receipt-zero-check-degraded (base origin/main @ 66f699393; pushed, PR #1191 open)
Starting commit: 66f699393

## Approvals

- 2027-01-01 — the owner answered the lane's relay seam ask (ask
  a0e916df-bc74-4aa6-b727-172942ba8640) with **relay**: bootstrap this packet,
  set Active, dispatch leg 1. Recorded in log.md as L0. This is the dispatch
  approval for the packet's legs.

## Current progress (all phases done — relay complete)

- **P0–P4 done** (legs 1–2): the cut, the red commit, the seam, the consumer
  readback, the docs step. See the log entries and the unit doc's `## Log`.
- **P5 — the close-out ladder (leg 3) done:**
  - **Review verdict** (R1, in-doc) — the coherence review at head
    `23fd0ca6a`: `REVIEW-VERDICT: PASS`, 0 material, 1 report-note
    (pre-existing crate failures, report-only), evidence reproduced.
  - **Release intent** — `.changeset/1188-gate-receipt-zero-check-degraded.md`
    (`@gtrabanco/agentic-workflow` patch); `lint-changeset` ok;
    `version-parity-gate --content --base origin/main` PASS.
  - **Corpus delta** — `.agentic-workflow/corpus-deltas/deltas/20270101-1188-gate-receipt-zero-check-degraded-review-1.json`
    declares the +1 review mark; `corpus-delta-check --check` PASS.
  - **Gaps fixed en route** — the `REVIEW-VERDICT` block re-worded to the
    published grammar (findings/AC-integrity lines) so `relay check` no
    longer faults; the stale gitignored `dist-compile/` + `apps/site/dist`
    rebuilt so `bench-aot` and `site-doctor` pass (pre-existing build
    artifacts, not defects); the pre-push local gate PASS.
  - **Branch pushed**, **PR #1191 opened** against `main` with `Closes #1188`
    and the unit doc as the verification record.
  - **`/review-change` receipt** posted at the PR head `379cfc5ed`
    (`review-receipt emit --scope-base main`), verified current
    (`review-receipt verify --pr 1191 --head 379cfc5ed` exit 0).
  - **`relay check 1188-gate-receipt-zero-check-degraded` PASS**, then this
    `State: Complete`.
- **Pre-existing crate failures** (not this unit's, visible without the seam
  at the base too, all pass isolated): 8 cases across
  `cli.surface.test.ts`, `runner.extensions.test.ts`,
  `runner-dispatch-inprocess.test.ts` (a RUNNER_COMMANDS vs
  resolveRunnerRegistry registry mismatch). Report-only; not caused or
  worsened by this diff.

## Remaining gaps to the goal

- none — the finish line is met (see the unit doc's `## Next`: `R1`
  verified, P5 close-out ladder complete).

## Checks a leg runs (project conventions)

- `bun test packages/agentic-workflow/test/gate-receipt.test.ts` (bun 1.5.1
  first; node --test is the documented fallback).
- `unit-doc 1188-gate-receipt-zero-check-degraded validate` +
  `phase-lint docs/fix/1188-gate-receipt-zero-check-degraded/SPEC.md` before
  any phase-closing commit.
- `docs-generate --check --root .` after a unit-doc or Roadmap edit.
- The relay packet is gitignored state (`.agentic-workflow/` rules); its
  writes never enter a delivery commit (committed relay records are
  `chore(relay): …` baton commits, as 1187 did).

## Targeted pointers

- SPEC: docs/fix/1188-gate-receipt-zero-check-degraded/SPEC.md (S1–S4, tasks
  P1–P5; ## Log carries E1–E4, G1, G2, P1–P5, R1; obligations all verified;
  REVIEW-VERDICT block present).
- decisions: docs/fix/1188-gate-receipt-zero-check-degraded/decisions.md
  (D1's narrow scope; the exit-digit assumption recorded).
- Seam: packages/agentic-workflow/src/gate-receipt/index.ts — `runGate`
  (`isUnknownServiceRefusal` guard before the receipt assembly/write).
- Suite: packages/agentic-workflow/test/gate-receipt.test.ts — the unknown-
  service rows; the consumer readback row before `gateArgv`; the
  `writeUnknownServiceGate` helper above `const run =`.
- Consumers: audit-pr-gate (`gateReceiptGate`), `judgeGateReceipt`.
- PR: https://github.com/gtrabanco/agentic-workflow/pull/1191

## Blockers

- none.
