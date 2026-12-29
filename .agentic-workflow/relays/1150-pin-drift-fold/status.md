# Baton — 1150-pin-drift-fold

State: Complete
Legs: 4 → 5
Phase: P5
Location: branch `fix/1150-pin-drift-fold` @ b6004ff5a (PR
[#1160](https://github.com/gtrabanco/agentic-workflow/pull/1160))
Progress: P1–P4 done (unit doc cut + normalizers + roadmap row + triage block ·
four exact pins moved and the lock refreshed onto the host peer 1.12.0 with the
O9 literal and declaration-shim provenance moved · the release intent declaring
four consuming packages patch with per-window materiality · the reproducers,
both gate halves, the capability records' immateriality, the O9/provenance
companions and the per-package differentials). P5 done in leg 4: projections
re-emitted through the emitter, the reading-coverage ledger row this unit's
pre-spec owes, the full local gate green at the head, the branch pushed, PR
#1160 opened with `Closes #1150` and this unit doc as the verification record,
the review receipt emitted at the head.
Evidence: `docs/fix/1150-pin-drift-fold/SPEC.md` `## Log` (E0–E16, P1a–P1b, P2a)
Gaps: none — the finish line's acceptance criteria are all evidenced and the
close-out ladder is complete.
Review note: the receipt is scoped to the reviewed head 50d4f78bb; the closed
head b6004ff5a is the baton's own non-affecting bookkeeping commit (the relays/
class, `judgeReceipt`'s non-affecting rule) after it. `relay check` PASS,
`relay closeout` PASS (`→ Next: /audit-pr https://github.com/gtrabanco/agentic-workflow/pull/1160`).
Checks: `bun install --frozen-lockfile` exit 0 (`Checked 638 installs across 747
packages (no changes)`) · `pin-watch --check` exit 0, no `drift:` line, `VERDICT:
PASS (degraded)` (pi-core registry E404 only) · `version-parity-gate --pins`
exit 0 PASS (`exact pins checked: 4`) · `version-parity-gate --content --base
origin/main` exit 0 PASS (all four triggered packages `changeset-intent`) ·
`lint-changeset .changeset/1150-pin-drift-fold.md` exit 0 `ok` · `check:model-facts`
pi-nan `immaterial` and pi-qdiv0 `immaterial` · `git diff --exit-code` on
pi-nan/src/model-capabilities.generated.ts silent · `rg -c '1\.10\.9'` pi-nan
test + src/pi-nan-provider.d.ts → 0 hits · pi-nan 139 pass / 0 fail · pi-qdiv0
77 pass / 0 fail · pi-agentic-workflow 1054 pass / 0 fail (+`RUNNER-SUBCOMMANDS —
pass: 87 names`) · schema 1287 pass / 0 fail (ajv 8.21.0) · crate 213 suites
PASS (typebox 1.4.13) · crate `bun run typecheck` exit 0 (`No type errors in 452
files`) · `tests/pin-watch.test.ts` + `tests/workspace-lock-policy.test.ts` 71
pass · `bun scripts/local-gate.ts` at the head exit 0 — `local-gate: PASS — 22
step(s) in 791s` · `docs-generate --check` PASS · `unit-doc validate` ok:true ·
`phase-lint` PASS (`5d297827…`) · `roadmap-settle` `verdict: PASS` ·
`review-receipt emit --pr 1160 --head a5975db3bafc398e02b9e8b7c0b7ee46f63bb88d
--scope-base origin/main` exit 0
Review: receipt current at 50d4f78bbac02ad713b739ace448330f2c2d3198 · pr https://github.com/gtrabanco/agentic-workflow/pull/1160
Blockers: none

Notes for the successor:
- The close-out ladder is done: branch pushed (twice-pushed, no force), PR #1160
  open with `Closes #1150`, the review receipt is current at the head
  a5975db3b, and `runner relay check 1150-pin-drift-fold` reads PASS. The only
  step left is the `State: Complete` flip — `relay check` refuses that state
  while the leg cursor reads a leg the checker cannot parse, so the flip belongs
  to a leg that can write `State: Complete` on its own turn.
- `docs/fix/1150-pin-drift-fold/SPEC.md` `## Log` E16 carries this leg's
  evidence; `## Next` reads `complete`.
- The branch integrated `origin/main` twice in this leg (23875eba5, de8b5f058).
  Both merges hit one conflict, in the emitter-owned `docs/generated/units.md`,
  both resolved by re-running `runner docs-generate`, never by hand. No force
  push.
- The gate needs gitignored build output on a fresh worktree: `apps/site/dist`
  (`bun run --cwd apps/site build`) for `site-doctor`, and the crate's emitted
  CLI + compiled binary (`bun run --cwd packages/agentic-workflow build`,
  `build:compile`) for `bench-aot`. The first local-gate run failed on those two
  by absence, not by this unit's change.
- `docs/fix/646-docs-skills-reconciliation/second-read.md` gained the row this
  unit's pre-spec owes (`docs/pre-spec/2026-12-28-1150-pin-drift-fold.md`), the
  same repair every prior unit's pre-spec row records (the reading-coverage gate
  named it unrowed).
- The relay packet is committed in this tree (`.agentic-workflow/relays/1150-pin-drift-fold/`);
  the 1011/1053 precedent force-adds it, and this leg kept it as committed.
- One pre-existing timing flake in the full 213-suite crate pool
  (`doc.docops.test.ts` — the 250ms feedback lines leak onto its exact-stderr
  comparison) is recorded in the unit doc Log E15, not a blocker.
