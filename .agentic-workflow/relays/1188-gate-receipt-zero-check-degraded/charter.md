# Charter — fix/1188-gate-receipt-zero-check-degraded

## Goal

Close issue [#1188](https://github.com/gtrabanco/agentic-workflow/issues/1188):
"gate-receipt writes a zero-check degraded receipt and exits 0
(nondeterministic) when the declared gate service is unknown to the pin" — the
producer's unknown-service transit must never leave a receipt on disk over a
gate that never ran, and must answer one deterministic nonzero exit that names
the service (S1 in the unit doc). The honest degraded slate and the green paths
keep their shapes (S4). Deliver the unit through the lane's receipt boundary:
pushed branch, open PR with `Closes #1188`, current SHA-bound `review-change`
receipt at the PR head, and the relay's own `relay check` PASS before
`State: Complete`.

## Finish line (recognizable, all of these)

1. The sibling suite pins the unknown-service no-write + typed-refusal + exit
   determinism faces, green at the unit head (`bun test
   packages/agentic-workflow/test/gate-receipt.test.ts` exits 0), red-first
   ordering intact (the red commit precedes the seam commit).
2. The seam in `packages/agentic-workflow/src/gate-receipt/index.ts`: an
   unknown-service transit refuses pre-write (receipt written by no one, the
   mint banner never prints, the child's own refusal exit passes through).
3. Unit doc complete: every triaged step closed, obligations verified,
   Evidence/Log rows current, review verdict in-doc, changeset linted, the
   projections' docs-generate check green.
4. The branch pushed, the PR open against `main` with
   `Closes #1188`, gate-receipt producer run at the final head (verdict
   pass/current or the absence honestly recorded), and the review-change
   receipt posted and verified current at that head.
5. `relay check` PASS, `State: Complete` in the baton.

## Scope boundaries

- Worktree `.worktrees/fix-1188-gate-receipt-zero-check-degraded`, branch
  `fix/1188-gate-receipt-zero-check-degraded`; one PR against `main`; never
  push `main`; no force/rewrite of published history (IR2).
- Scope is exactly the unit doc's S1–S4 face-set plus its declared tasks
  (docs/fix/1188-gate-receipt-zero-check-degraded/SPEC.md, tasks P1–P5).
- The `--allow-degraded` flag and the `#954` declared-absence face stay OUT
  (unit doc §Non-goals, D1); findings discovered en route are recorded, never
  implemented.
- Unit-doc execution phases run one leg per phase (P1 leg 1, P2 leg 2, …);
  the catalog's steps and the tasks' validators are authoritative. Tests
  never weaken to pass (IR3); a failing suite is repaired by the code it
  judges.
- The owner is the external verifier at the merge gate; the lane's own
  close-out ladder (the relay's final leg) owns the receipts.

## Explicit human requirements

- Owner chose **relay legs** at the seam (2027-01-01, ask a0e916df); the
  packet lives at `.agentic-workflow/relays/1188-gate-receipt-zero-check-degraded/`
  in the worktree.
- Conventional commits; English-only artifacts; no AI stamps in code or
  committer rows.
- The fleet's runner citation in any prose a leg writes stays the pinned
  invocation form (`runner-contract/references/RUNNER.md`), never a bare
  `runner …` shell spelling; in pi, the pinned invocation is the
  `agentic_workflow_run` tool.
