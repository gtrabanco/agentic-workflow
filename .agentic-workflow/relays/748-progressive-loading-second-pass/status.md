# Baton — 748-progressive-loading-second-pass

State: Active
Legs: 13 → 14
Phase: done
Location: branch `feat/748-progressive-loading-second-pass` @ d0d661226
Progress: leg 13 executed P13 (verification close) + P14 (receipt close).
P13: full `runner skill-context` PASS 39 skills (`failures: []`); AC1 vs the
pre-pass base re-measured like-for-like on `424c5f969`: fold-findings 7,722 →
6,359 · init-workspace 8,197 → 7,573 · execute-phase 5,725 → 5,327 · log-session
3,286 → 2,755 est (all strictly lower), zero of the other 38 skills higher or
missing (AC2), the AC6 route quotes pasted verbatim into the unit log, one-hop +
negative-capability pins re-confirmed (E21/E22). P14:
`runner diff-guard --base 4a938bac5 --unit 748` exit 1 — BREACH 1,635 > 400 lines
· 20 > 8 files, recorded as the unit exception (1,220 lines / 9 files are
ceremony records — relay packet + unit doc + ledgers; product surface 809 lines
/ 11 files; no diff shrunk). Gate receipt recorded at HEAD `fd76980b3`: exit 1,
verdict `fail`, 17 passed / 1 failed / 2 skipped — the single red `root-suite`,
fragment `(fail) check: the real tree passes at HEAD and its carrier is the
declared one` (tests/corpus-delta-check.test.mjs at its 90s per-test bound under
pool load ~10–15 from other sessions' gates on this shared 6-CPU box). Not this
unit's code: the suite passes 43/43 solo at 112s and the base tree reproduces
the identical 90s kill under the same load. The receipt is now STALE (a docs
commit `d51f7136f` followed it; signed bytes changed) — re-run
`runner gate-receipt run` at the final head. Evidence E23/E24 + G1; commits
`fd76980b3`, `d51f7136f`, `d0d661226`.
Checks: `runner skill-context` PASS 39 · `--routes --json` failures [] ·
`--documents` PASS · `bun scripts/lint-changeset.mjs` exit 0 ·
`runner unit-doc 748-progressive-loading-second-pass validate` ok:true ·
`runner phase-lint` PASS (14 phases, fd94dc21) · `runner relay check`
PASS fingerprint 1d230e0a811f1ddc.
Gaps: AC8 open — the producer gate verdict is `fail` on the corpus-delta-check
90s measurement timeout (environment-blocked: a quiet box clears the one red
with no code change); the receipt must be re-run at the final head. Final
coherence review (leg 15 per triage) not yet run.
Blockers: AC8 environment-blocked on shared-box load, not a code failure.
Note: the PATH bun is 1.4.5 while `.bun-version` pins 1.5.0 (a canary earlier legs
used) — a validator's `bun test` count may read differently; the runner/gate are
unaffected.
