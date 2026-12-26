# Baton — 1023-product-proj-purge

State: Active
Legs: 5 → 6
Phase: done
Location: branch `fix/1023-product-proj-purge` @ 6b7f34c26
Progress: leg 5 closed P5 — the verification close. Evidence lines E11–E18
answer AC1–AC6 in the unit doc's `## Log` (E11 the N1 href `rg` exit 1 · E12 the
`section-hash` op digest `867c2151…` + `unit-doc-phases` gone + its suite 5/0 ·
E13/E14 the lint sweep 0 findings / 134 files / 10 checks · E15 the SL-10 suite
33/0 and lint PASS · E16 the changeset suite 21/0 + the unit's own changeset ok
· E17 the gate and its suites · E18 the residual inventory). The projection
manifest's `runner-invocation-not-shipped` hash was re-pinned for P3's prose
rewrite (`c59aa910…` → `9f5a811b…` via `reboundContentHashes`) — without it
`bun run bundle:skills` failed closed and the gate's `workspace-install` step
died; the pi package suite is 1421 pass / 0 fail and the bundle is 33 skills ·
120 files. `ac-hash:` re-computed against the final AC bytes (`867c2151…`
unchanged), `unit-doc validate` `violations: []`, and `decisions.md` carries the
unit's `residual-promise@1` block so the P1 red-first corpus row classifies as
`andamio` instead of `orphan` (E18). Commit `6b7f34c26`; SPEC Log E11–E18 + P6.
Evidence: `docs/fix/1023-product-proj-purge/SPEC.md` · its `## Log` `E` lines, never copied here
Gaps: the coherence-review leg — push `fix/1023-product-proj-purge`, open the PR
with `Closes #1023` and the unit doc as the verification record, post the
`/review-change` receipt at the PR head, record `Review: receipt current at
<40-hex>[ · pr <url>]` in this baton, run `runner relay check
1023-product-proj-purge` to PASS, then write `State: Complete`.
Checks (at this head): `bun scripts/local-gate.ts --jobs 4 --no-bail` exit 1
with ONE red — `tests/bench-aot.test.ts`, environmental:
`bench-aot: the compiled binary is absent at
…/dist-compile/agentic-workflow` (a fresh worktree has no `dist-compile`);
`--only crate-build,crate-suite-bun,pi-compat-guard` exit 0 (the steps that red
skipped); `bun run test` in `packages/pi-agentic-workflow` exit 0 · 1421 pass /
0 fail; `bun scripts/skill-lint.ts` exit 0 · PASS · 0 findings · 134 files · 10
checks; `bun test tests/skill-lint.test.ts tests/lint-changeset.test.ts` 54
pass / 0 fail; `bun test packages/agentic-workflow/test/unit-doc-section-hash.test.ts`
5 pass / 0 fail; `bun scripts/lint-changeset.ts .changeset/product-proj-purge.md`
exit 0 · `ok`; `bun scripts/red-first.ts` exit 0 · 49 pairs / 0 findings;
`bun scripts/invocation-drift.ts` exit 0 · PASS; `runner docs-generate --check`
exit 0 · PASS; `bun test tests/guide-split.test.ts` 17 pass / 0 fail; `runner
skill-context` PASS (40 skills), `--routes` PASS (15 routes), `--documents`
PASS (9 documents); `runner promise-coherence` exit 0 · PASS · 67 claims; `runner
unit-doc 1023-product-proj-purge validate` `violations: []`; `section-hash
867c2151…` matches the frontmatter; `runner residual-classify --inventory --base
ee1e4bd7b` exit 0 (4 `used` rows + the corpus row `andamio`).
Review: pending (leg 6)
Blockers: none
Note: the repo's telemetry pre-commit hook stages `docs/workflow/TIER_COST.md`
and races with concurrent commits sharing `.git`; commit with
`AGENTIC_WORKFLOW_SKIP_TELEMETRY_HOOK=1` and stage only your own paths (the
`.pi/.telemetry/sessions.jsonl` dirt in the tree is not yours). The `red-first`
gate counts any changed suite line matching `^\s*(test\(|it\(|describe\(|assert[.(])`
as a case line, so a count-pin edit to an existing assertion must land in its
own suite-only commit or the pair rule refuses the implementation commit. The
`local-gate` prelude `machine-ledger-commit` writes a `chore(telemetry)` commit
of its own; it is not part of this unit's diff.
