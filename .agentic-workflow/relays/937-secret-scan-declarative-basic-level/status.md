# Baton — 937-secret-scan-declarative-basic-level

State: Complete — the merge stays the owner's, deliberately deferred (owner instruction 2026-12-15)
Legs: 5 complete — relay closed (no successor dispatched; no merge leg)
Phase: complete — MERGE-READY stands on PR #962; the owner merges when they choose
Location: branch `feat/937-secret-scan-basic-level` (pushed; PR
#962 open and unmerged — https://github.com/gtrabanco/agentic-workflow/pull/962, Closes #937).
Progress: leg 5 ran /audit-pr 962 to **MERGE-READY**; the owner then instructed
the relay to finish without merging (2026-12-15, "just finish without merge").
The charter's goal — apply the SPEC — is met: all four requirements landed,
the review ladder closed (R1 pass, R2 fail → fold, R3 pass; 0 open findings),
the merge gate passed (SPEC G6: canonical pass 22/22), the SHA-bound
merge-ready marker is posted on the PR, and both receipts are re-bound at the
final pushed tip. Nothing remains inside the relay.
- **Traceability fix** (found by the audit's gate walk): roadmap row 937 read
  `idea · in flight [#962]` while sibling convention flips to `done · [#pr]` at
  PR-open (unit 942's PR #951 carried the same flip in-branch) — flipped to
  `done · [#962]` (`215c0b1a0`) + the regenerated units projection
  (`4d8a6b5bf`); both roadmap suites green at those bytes.
- **A straggler leg-4 journal commit** (`ad53765c4`, +6 lines) landed mid-leg;
  pushed; both receipts re-bound at it.
- **Gate (SPEC G6): three attempts.** Two honest contention reds (each a
  different spawn-per-case suite wall-killed at the shared 120s wall, bun leg
  green inside the same run, zero assertion failures) and one degraded receipt
  (`partial-gate-selection` — ANY forwarded gate arg marks the run partial, so
  jobs tuning cannot ride the `--` door). Attempt 3 in a quiet window (load
  2.13): **canonical pass 22/22 in 809s at `ad53765c4`**. Lesson: the canonical
  jobs-4 pool needs a quiet window on this box; the codemode runner door caps
  at ~30s and orphans the gate child — run the producer attached via bash with
  the worktree's own bin (the registry pin is unpublished).
- **Audit (SPEC R4): MERGE-READY at `ad53765c4`.** Every gate pass with cited
  evidence (acceptance coverage S1–S4 + P7; phases complete, obligations 5/5
  verified, lineage OK; scope creep none — 29 files all map to SPEC surfaces;
  docs updated; traceability with the row-937 flip; CI carrier SUCCESS;
  mergeability CLEAN; review receipt current; gate receipt current + pass,
  consumed; descope — #969 is the owner-registered separate canary feature,
  maps to no unmet criterion, no Amendments rows; invariants pass; hygiene
  clean). Closure integrity: the SPEC has no `Capability closure` block → the
  dated warning `design-debt: closure absent, SPEC predates the rule (dated
  2026-12-15)` — non-blocking; it is the retrofit trigger for the next unit on
  this feature. The SHA-bound merge-ready marker is posted on the PR.
Evidence: SPEC.md `## Log` G6 + R4 (+ the leg-4 lines); PR #962 comments (the
REVIEW-PASS receipts, the REPAIR-RECEIPT, the MERGE-READY marker at
`ad53765c4`); gate receipt current + pass at the pushed head.
Remaining gaps: none within the relay. The PR stays open until the owner
merges it whenever they choose — the receipts are current at the pushed tip,
so a later /audit-pr re-run or a manual merge needs no new ceremony. The
closure warning's retrofit trigger stands for the next unit that touches this
feature (fill the `Capability closure` block via /unit-lane before that work
is planned).
Checks: `runner review-receipt verify --pr 962` → current at the pushed tip
(the leg-5 receipts were re-emitted AFTER the final bookkeeping commit — the
delta it declares: SPEC G6/R4 + the Next block, the relays packet, and the
corpus review-3 declaration; the emitter needs FULL 40-hex head + `--axes` +
`--coverage`); `runner gate-receipt verify` → current + verdict pass (22/22
canonical at the same tip); `runner unit-lineage --unit
937-secret-scan-declarative-basic-level` → LINEAGE OK, obligations closed (5);
`runner audit-pr-gate hygiene --pr 962` → clean; `runner audit-pr-gate comment`
→ exit 0, marker = the audited head `ad53765c4`.
Review: ladder closed at R3 (REVIEW-PASS, 0 open findings) + audit-pr R4
MERGE-READY. Blockers: none in-scope — the merge is owner-owned.
Watch-outs for any future touch of this work: (a) the close-out bookkeeping
commit (this packet, relays-only) moved the head past the audited head
`ad53765c4` — the review receipt was re-emitted at the pushed tip (its scope
names the close-out bookkeeping); the gate receipt stays current because
relays-only deltas do not stale it (verified both this leg and in leg 5), and
the merge-ready marker on the PR stays bound to the audited head — audit-pr
re-posts it idempotently (newest wins) if ever re-run; a manual merge reads
neither receipt; (b) the compaction trigger the corpus carrier README names
is still crossed — its own unit, not this relay; (c) merge order with sibling
PRs touching the corpus (each declares its own delta; the check judges the
union); (d) the box-contention lesson lives in SPEC G6 — a quiet window for
any future canonical gate run.
