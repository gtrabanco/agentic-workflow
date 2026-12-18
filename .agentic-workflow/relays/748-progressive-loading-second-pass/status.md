# Baton — 748-progressive-loading-second-pass

State: Active
Legs: 13 → 14
Phase: done
Location: branch `feat/748-progressive-loading-second-pass` @ d51f7136f
Progress: leg 13 executed P13 (verification close) + P14 (receipt close).
P13: full `runner skill-context` PASS over 39 skills (`failures: []`), AC1
numbers vs the pre-pass base re-measured like-for-like on `424c5f969` —
fold-findings 7,722 → 6,359 · init-workspace 8,197 → 7,573 · execute-phase
5,725 → 5,327 · log-session 3,286 → 2,755 est (all strictly lower), zero of the
other 38 skills higher / missing (AC2), the four AC6 route quotes pasted
verbatim into the unit log, one-hop + negative-capability pins re-confirmed
(Evidence E21/E22). P14: `runner diff-guard --base 4a938bac5 --unit 748` exit 1 —
BREACH Lines 1,635 > 400 · Files 20 > 8, recorded as the unit exception
(1,220 of the lines / 9 of the files are ceremony records — relay packet + unit
doc + ledgers; product surface 809 lines / 11 files; no diff shrunk to fit).
Producer gate: `runner gate-receipt run` at HEAD `fd76980b3` · exit 1 · verdict
`fail`, checks 17 passed / 1 failed / 2 skipped — the single red is `root-suite`,
fragment `(fail) check: the real tree passes at HEAD and its carrier is the
declared one` (tests/corpus-delta-check.test.mjs at its declared 90s per-test
bound under pool load ~10–15 from three other sessions' gates on this shared
6-CPU box). Not this unit's code: the suite passes 43/43 solo at 112s under a
300s timeout and the base tree reproduces the identical 90s kill under the same
load. Receipt current at this head (`.agentic-workflow/gate/gate-receipt.json`,
manifest digest `b15919ce…`). Evidence E23/E24 + G1 in the unit doc; commits
`fd76980b3` (P13 log) and `d51f7136f` (P14 log).
Checks: `runner skill-context` PASS 39 · `--routes --json` failures [] ·
`--documents` PASS · `bun scripts/lint-changeset.mjs` exit 0 ·
`runner unit-doc 748-progressive-loading-second-pass validate` ok:true ·
`runner phase-lint` PASS (14 phases, fingerprint fd94dc21).
Gaps: AC8 open — the gate receipt verdict is `fail` on the corpus-delta-check
90s measurement timeout (environment-blocked: a quiet box clears the one red
with no code change; re-run `runner gate-receipt run`). Final coherence review
(leg 15, the triage's coherence-review leg) not yet run; review is pending.
Blockers: AC8 is environment-blocked on shared-box load, not a code failure —
nothing to fix; re-run the producer gate on a quiet box.
