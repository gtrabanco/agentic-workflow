# Baton — 1107-receipt-staleness-attribution

State: Complete
Legs: 3 → 3
Phase: done
Location: branch `fix/1107-receipt-staleness-attribution` @ 8127d643b
Progress: P1–P7 complete. Leg 1 implemented P1–P6 (attribution module, schema vocabulary + README block, review-receipt verify, gate-receipt judge, audit-pr-gate blocked body) with P7 suites green and the E rows recorded. Leg 2 recorded the coherence review R1 in the unit doc's `## Log` — clean, no finding; S1/S2 and O1–O6 all verified. Leg 3 delivered the unit: declared the R1 corpus delta, pushed the branch, opened PR #1108 (`Closes #1107`), settled the Fixes row, recorded the producer gate run G1, and posted the `/review-change` receipt at the PR head.
Evidence: `docs/fix/1107-receipt-staleness-attribution/SPEC.md` · its `## Log` `E` lines, `R1`, and `G1`, never copied here
Gaps: none — the finish line is met: PR #1108 is open, the review receipt is current at its head, the gate receipt is current and pass.
Checks: `gate-receipt run` (producer) · exit 0 · local-gate PASS 21/0/0 · manifest `5944f14d…` at `feeebb68d`, then run at `8127d643b` · `gate-receipt verify` current+pass · `review-receipt verify --pr 1108` exit 0 · current at `8127d643b` · `roadmap-settle` PASS · pre-push local-gate PASS (15 steps, 8 s) · corpus-delta-check PASS.
Review: receipt current at 8127d643bb1fd7307b3d8d196d0e3913acd14743 · pr https://github.com/gtrabanco/agentic-workflow/pull/1108
Blockers: none
Notes: the compiled binary lives gitignored at `packages/agentic-workflow/dist-compile/`; the schema `dist/` is also gitignored build output. Neither enters the delivery. The machine gate receipt is gitignored at `.agentic-workflow/gate/gate-receipt.json` (local to the checkout, never a committed artifact). The relay's `Review:` line carries the receipt state `relay check` reads.
