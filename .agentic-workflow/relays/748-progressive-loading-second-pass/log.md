# Log — 748-progressive-loading-second-pass

## Leg 0 (bootstrap)

2026-12-18 — packet created after the plan: charter (pointer to the unit doc +
its hashed ACs), baton (Draft → Active on the owner's relay answer), this log.
The owner was asked at the `relay-seam: ask` hand-off and answered **relay legs**
(question f95a1811-c344-4887-989f-4d3f59331bbc, answered 2026-12-18 — the only
question the lane owed). Leg count 15 = 14 execution legs + 1 coherence-review
leg. Seed commits: `4a938bac5` (unit doc + ledgers + decisions + roadmap planned)
+ the triage paste commit. Baton moved `State: Active`, `Legs: none → 1`,
`Phase: P1`. Next: dispatch leg 1 (P1 — fold-findings delete-row split).
Checks: `relay check` tiers leg 1 resolve PASS (cheap → nan/deepseek-v4-flash
via commands.execute-phase; strong → glm-5.3-flash via commands.review-change);
`relay budget` 608 est / 46 lines vs 1200/120 PASS.

## Leg 1 (P1)

2026-12-18 — P1 executed (fold-findings delete-row split): `skills/fold-findings/references/FOLD_DELETE.md` created with the `fix-now (delete)` row's three bounding rules moved verbatim (24 lines), and `skills/fold-findings/SKILL.md`'s section reduced to a one-hop pointer. Move-only, zero function change. Commit `ecafcf975`. Also regenerated `docs/generated/units.md` (stale at HEAD — the 748 row was missing; `runner docs-generate --check` PASS after). Checks: `runner skill-context --skill fold-findings` exit 0 → 7,463 est / 479 lines / 4 refs (was 7,722 / 496 / 3; ceilings unchanged), `bun test packages/agentic-workflow/test/review-loop-discipline.test.mjs` exit 0, `runner docs-generate --check` exit 0 PASS, `runner phase-lint` PASS. `bun scripts/local-gate.mjs` at this head fails `version-parity-content` (skills/ changed, 5.0.3 unchanged) — the changeset at P11 clears it per plan; `tests/perf-benchmarks.test.mjs` fails identically at HEAD (pre-existing, environment) and `tests/local-gate.test.mjs`'s three failures are caused solely by `version-parity-content` being red on a working tree, not by this leg. Evidence `E9` in the unit doc. Next: leg 2.

## Leg 2 (P2)

2026-12-18 — P2 executed (fold-findings claims split): `skills/fold-findings/references/FOLD_CLAIMS.md`
created (45 lines) with the `## Claim-evidence loop (S5)` section's claim ledger,
mandatory reproduction, loop-until-green, admission rule, the
`## Claim-evidence table` output shape and the `evidence-row@1` paragraph moved
verbatim, plus the one sentence `FOLD_PROCESS.md`'s receipt note used to import
from the body. `skills/fold-findings/SKILL.md`'s section reduced to a one-hop
pointer; `FOLD_PROCESS.md`'s note now names the `FOLD_CLAIMS.md` owner.
Move-only, zero function change. Commit `1968a9ce2`. En route: the root suite's
`tests/reading-coverage.test.mjs` reported `unrowed` for the two new
fold-findings references and this unit's pre-spec — the 646 ledger
(`docs/fix/646-docs-skills-reconciliation/second-read.md`) gained three rows and
the suite returned to exit 0. Checks: `runner skill-context --skill
fold-findings` exit 0 → 7,138 est / 450 lines / 5 refs (was 7,463 / 479 / 4),
`bun test packages/agentic-workflow/test/review-loop-discipline.test.mjs` exit
0, `bun test tests/invocation-drift.test.mjs` exit 0, `bun scripts/skill-lint.mjs
--skill fold-findings` verdict PASS, `runner unit-doc` validate ok, `runner
phase-lint` PASS. `bun scripts/local-gate.mjs` at this head still fails
`version-parity-content` (changeset lands at P11) and `tests/perf-benchmarks.test.mjs`
fails identically at HEAD (pre-existing, environment). Evidence E10. Next: leg 3.
