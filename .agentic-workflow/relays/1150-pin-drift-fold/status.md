# Baton — 1150-pin-drift-fold

State: Active
Legs: 3 → 4
Phase: P5
Location: branch `fix/1150-pin-drift-fold` @ 8d79db8bd (working tree clean)
Progress: P1 done (unit doc cut, normalizers green, roadmap row registered,
triage block pasted). P2 done (four exact pins moved, lock refreshed onto the
host peer 1.12.0, O9 literal + declaration-shim provenance moved). P3 done (the
release intent `.changeset/1150-pin-drift-fold.md` declares the four consuming
packages patch). P4 done (the reproducers and both gate halves re-run green,
the capability records' immateriality proven for both presets, the O9 and
provenance-pin companions verified, the per-package differentials run).
Evidence: `docs/fix/1150-pin-drift-fold/SPEC.md` `## Log` (E0–E15, P1a–P1b, P2a)
Gaps: P5 (docs/projections, journal fragment, PR `Closes #1150`), coherence
review
Checks: `bun install --frozen-lockfile` exit 0 (`Checked 638 installs across
747 packages (no changes)`) · `pin-watch --check` exit 0, no `drift:` line,
`VERDICT: PASS (degraded)` (pi-core registry E404 only) · `version-parity-gate
--pins` exit 0 PASS (`exact pins checked: 4`) · `version-parity-gate --content
--base 27826f00e` exit 0 PASS (`changeset-intent` on all four triggered
packages) · `lint-changeset .changeset/1150-pin-drift-fold.md` exit 0 `ok` ·
`check:model-facts` pi-nan `immaterial` (`@gtrabanco/pi-nan-provider@1.11.0`)
and pi-qdiv0 `immaterial` · `git diff --exit-code` on
pi-nan/src/model-capabilities.generated.ts silent · `rg -c '1\.10\.9'` pi-nan
test + src/pi-nan-provider.d.ts → 0 hits · `bun run test` pi-nan 139 pass / 0
fail · pi-qdiv0 77 pass / 0 fail · pi-agentic-workflow 1054 pass / 0 fail
(+`RUNNER-SUBCOMMANDS — pass: 87 names`) · `bun run test` in
packages/agentic-workflow-schema 1287 pass / 0 fail (ajv 8.21.0) · `bun run
test` in packages/agentic-workflow 213 suites PASS (typebox 1.4.13) · `bun run
typecheck` in packages/agentic-workflow exit 0 (`No type errors in 452 files`)
· `bun test tests/pin-watch.test.ts tests/workspace-lock-policy.test.ts` 71
pass · `runner test-impact --base 27826f00e` verdict `targeted` (18 suites,
covered) · `unit-doc validate` ok:true · `phase-lint` PASS (`5d297827…`) ·
`docs-generate --check` PASS · `relay check` PASS
Review: pending
Blockers: none

Notes for the successor:
- AC11's diff-name check is `git diff --name-only 27826f00e...HEAD`: it names
  the four manifests + `bun.lock` + the release intent + this unit's docs +
  the pre-spec + the two journal narrative fragments + `docs/generated/units.md`
  — and no path outside that set. The branch point is `27826f00e` (the merge
  base); the local `origin/main` ref has since advanced (another unit's merge).
- One pre-existing timing flake surfaced only in the full 213-suite crate pool
  under load: `doc.docops.test.ts` (its S11 option-grammar case compares exact
  `stderr` bytes; the 250ms feedback `start`/`done` lines leak onto it). The
  gate's own solo retry turned it green, 3 standalone runs green, and the crate
  `src/` is untouched by this unit — recorded in the unit doc Log E15 as a
  pre-existing flake, not a blocker. Also one `TEST TIMEOUT` solo retry
  (`review-due-ban.test.ts`) and one suite-bound solo retry
  (`doc.structure.test.ts`), both green in the retry.
- The qdiv0 window's generator verdict is `immaterial` (1.12.0 adds two
  catalog-only models; none of the 15 routed cells moves) — the recorded
  artifact stays as generated, its provenance baseline `@1.11.4` by design
  (and the NaN one's `@1.10.2`), consistent with the 1102 precedent.
- The prose sweep at P4 is clean: no surviving claim that a pin is the older
  version; the `@1.11.4`/`@1.10.2` mentions in generated artifacts, catalog
  headers and README provenance rows name the release that first asserted the
  recorded facts — historical, by design (changeset E11 records this).
- The relay packet is NOT committed (it is gitignored here by
  `.agentic-workflow/.gitignore`; the 1011/1053 precedents force-added it).
  The baton/log live on disk only until a leg force-adds them.
