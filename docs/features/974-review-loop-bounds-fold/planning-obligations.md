# planning-obligations.md — 974-review-loop-bounds-fold

<!-- One row per normative behaviour (shape owned by
     skills/pre-execution-review/references/LEDGERS.md §2). Before the unit
     ships, every row is `verified` (or an evidenced `n/a`). -->

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 (#824 AC1) | a review dispatch past the convergence cap is refused by the runner — exit 2, typed envelope, operator-exit vocabulary — never by skill prose; the operator exit stays the owner's decision, the script never auto-fixes forward | P3–P4 | P3, P4 | execute-phase | the cap op's suite (red-first at P3) exits 0 after P4 | the `## Log` E lines naming both SHAs (IR4) | verified |
| O2 | S1 (#824 AC2) | the attempt count is durable and relay-safe: read from the source the receipts already guarantee, surviving across sessions and Relay legs; no new ledger family | P4 | P4 | execute-phase | the cap op's suite (the durable-read cases) | the suite's E line | verified |
| O3 | S1 (#824 AC3) | the two historical over-cap patterns replay as rejected fixtures | P4 | P4 | execute-phase | the fixtures' replay cases in the cap suite | the suite's E line | verified |
| O4 | S1 (#824 Proposal 2) | the cap composes with the findings-corpus budget surface (`correction-budget@1`, `findings-corpus.mjs`) — one owner for the loop's economics, never a second one | P1, P4 | P1, P4 | unit-lane, execute-phase | the composition cases in the cap suite | the design row's decision + the suite's E line | verified |
| O5 | S2 (#828 AC1) | a standard-tier multi-slice unit runs exactly one review, at close; the receipt's scope names the union diff | P5–P6 | P5, P6 | execute-phase | the cadence suite (red-first at P5) | the suite's E line | verified |
| O6 | S2 (#828 AC2) | a mid-lane high-risk signal flips the cadence to slice review with a recorded rerank (the fail-closed tier re-raise) | P5–P6 | P5, P6 | execute-phase | the cadence suite's rerank cases | the suite's E line | verified |
| O7 | S2 (#828 AC3) | replayed 799/757 histories classify under the new cadence with the counted session delta stated | P6 | P6 | execute-phase | the replay cases in the cadence suite | the suite's E line | verified |
| O8 | S3 (#829 AC1) | a standard-tier PR merges with zero audit-pr sessions; the machine gate + receipt records intact (review receipt + gate digest on the PR) | P7–P8 | P7, P8 | execute-phase | the receipt-only closeout suite (red-first at P7) | the suite's E line | verified |
| O9 | S3 (#829 AC2) | a high-tier PR keeps today's ordered terminal stage exactly (`/review-change` then `/audit-pr`) | P8 | P8 | execute-phase | the tier-table cases in the closeout suite | the suite's E line | verified |
| O10 | S3 (#829 AC3) | every prose-only check the audit-pr session used to add that the machine gate lacks is enumerated and either mechanized or marked `prose-only` (row 96's rubric) | P1, P8 | P1, P8 | unit-lane, execute-phase | the enumeration's recorded table (decisions.md) + the suite's wiring cases | the decisions row + the suite's E line | verified |
| O11 | S3 (umbrella) | closing slice 829 releases issue #891's native blocker: the forge relationship updated when S3 lands | P8 | P8 | execute-phase | `gh issue view 891 --json body` no longer lists #829 as blocked-by (or the removal is recorded as the owner's pending act, per the forge rule) | the P8 evidence line | verified |
| O12 | Non-goals (all slices) | the machine gate's strictness never relaxes; no auto-merge; the relay packet contract unchanged; the review verdicts' vocabulary unchanged for S1 | P4, P6, P8 | P4, P6, P8 | execute-phase | the touched suites assert the invariants (gate commands, exit codes, vocabulary set) | the suites' E lines | verified |
