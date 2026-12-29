# Baton — 1149-canary-platform-binaries

State: Complete
Legs: 4 → done
Phase: done
Location: branch `fix/1149-canary-platform-binaries` at `f33e778b5`, pushed to origin; PR #1154 open
Progress:
- P1–P7 all done at legs 1–3 (AOT-cross probe, bench-aot js arm, per-row payload mode,
  launcher platform-JS step, publish.yml mode branching, docs + disposable-clone e2e,
  corpus-delta compaction + local gate PASS).
- Leg 4 ran the owed fresh-context coherence review (R1): four applicable axes
  (code, security, verify, perf) — zero findings, verdict PASS, cycle 1; frozen AC
  hash exact; AC1–AC6 coverage met with live evidence (suites re-run, refusal
  surfaces, stage-js/stage-all e2e, launcher mutant red→green). Isolation was spawned
  per the `high` topology and degraded inline after a repeated harness spawn
  failure, recorded per pass.
- Delivery ladder complete at `f33e778b5`: R1 mark declared as the carrier's corpus
  delta (check PASS, 43/43 + 18/18), local gate PASS 17/17 (511 s; declared
  skip-network degradation only), branch pushed, PR #1154 opened with `Closes #1149`
  and the unit doc as verification record, receipt posted current at the PR head
  after the cycle-2 delta re-review of the 48-line ledger-only delta (AC blob
  unchanged, gate receipt at head 17 pass / 0 fail).
Checks: `runner relay check` PASS (final: fingerprint daac99852f9090aa) · `runner review-receipt verify --pr 1154` exit 0
(current at the PR head; still current at the final tip via the non-affecting
scope judge — relay packet commits are non-affecting by the closed class) · corpus-delta-check full sweep PASS · findings-corpus 18/18
· corpus-delta-check.test 43/43 · gate receipt current at `f33e778b5` (degraded only
on the declared skip-network subset, 0 failing checks).
Review: receipt current at f2144d109afaf2bc062a30228c99f565136034be · pr https://github.com/gtrabanco/agentic-workflow/pull/1154
Blockers: none.
Left to the owner (not the relay): merge PR #1154; a `main` merge re-measures the
corpus range from base `1e153dc` (expected low cost; re-freeze only if the threshold
re-fires); optional `/audit-pr https://github.com/gtrabanco/agentic-workflow/pull/1154`
escalation.
