# Baton — 748-progressive-loading-second-pass

State: Active
Legs: 2 → 3
Phase: P3
Location: branch `feat/748-progressive-loading-second-pass` @ 1968a9ce2
Progress: leg 2 executed P2 (claims split) — `references/FOLD_CLAIMS.md` created
(45 lines: the S5 claim-evidence loop moved verbatim, plus the receipt note's
one sentence), `skills/fold-findings/SKILL.md` reduced 7,463 → 7,138 est /
450 lines / 5 refs. Leg 1's P1 (`references/FOLD_DELETE.md`) stands.
Also repaired a gap P1 left: `tests/reading-coverage.test.mjs` failed `unrowed`
on the two new references and on this unit's pre-spec; the 646 ledger
(`docs/fix/646-docs-skills-reconciliation/second-read.md`) gained three rows.
Evidence: `docs/features/748-progressive-loading-second-pass/SPEC.md` · its
`## Log` `E` lines, never copied here (E9 = P1, E10 = P2)
Gaps: P3–P14 unexecuted; AC1–AC8 open; review receipt pending
Checks: `runner skill-context --skill fold-findings` · exit 0 · 7,138 / 450 / 5
(ceiling 8,495 / 546 unchanged) · `bun test
packages/agentic-workflow/test/review-loop-discipline.test.mjs` · exit 0 ·
`bun test tests/invocation-drift.test.mjs` · exit 0 · `bun scripts/skill-lint.mjs
--skill fold-findings` · verdict PASS · `bun test tests/reading-coverage.test.mjs`
· exit 0 (after the ledger fix) · `runner unit-doc … validate` · ok:true ·
`runner phase-lint` PASS fingerprint `fd94dc21…` · `bun scripts/local-gate.mjs`
still fails `version-parity-content` (skills/ changed, 5.0.3 unchanged) — the
changeset at P11 clears it; `tests/perf-benchmarks.test.mjs` fails identically
at HEAD (pre-existing, environment)
Review: pending (final review leg not yet reached)
Blockers: none
