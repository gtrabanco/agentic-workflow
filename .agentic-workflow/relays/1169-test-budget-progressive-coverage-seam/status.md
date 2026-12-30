# Baton — 1169-test-budget-progressive-coverage-seam

State: Active
Legs: 4 → 5
Phase: P5
Location: branch `feat/1169-test-budget-progressive-coverage` @ `ac045b0c6`
  (base `origin/main` = `c245a9dbf`; nothing to rebase)
Progress: P1 vocabulary · P2 scope resolver + baseline citations · P3 seam
  helper (11 suites, trend `90852 → 90728`) · **P4 done** — `hasFailureSurface`
  + the `estateRows` `happy-path-only` branch in
  `src/test-obligation-tags/index.ts`; fires 5 real rows on the live tree, each
  `keep` (measurement, never auto-deletion), `adjudications missing` = base's 9.
  Commits `e803529ce` → `739e7b8c0` → `2f1ca92eb` → `2d18b0fd0` → `483ec913c` →
  `ac045b0c6` = unit doc `E18`–`E21`, `P4`.
Evidence: `docs/features/1169-test-budget-progressive-coverage-seam/SPEC.md` ·
  its `## Log` `E` lines, never copied here
Gaps: P5–P6 unexecuted; **AC2 deviation** (11/14 suites carry a swap contract)
  and **AC4 deviation** (the estate verdict FAILs only on empty/missing/budget
  over-run, so a measure-only standard leaves it PASS — the AC's "exit 1 with
  the finding" conflicts with S7's "never an auto-deletion"; both recorded in
  `E20`/`E21`); S3's gate-step mode change (`test-economy-diet` still
  `fullGateOnly: true`); AC5 adjudication; AC6 wall re-pin; coherence review;
  PR + receipt.
Checks (P4 leg): `test-obligation-tags-inprocess` 29 pass · `test-obligation-
  tags` 25 pass · `vocabulary-parity` 41 pass · `runner test-obligation-tags`
  88 suites / 0 findings · typecheck 471 files · `red-first` 0 findings ·
  `structural-sibling-pins` 8 pass · `unit-doc validate` ok · `phase-lint` PASS
  6/6 · ac-hash `6e6c86d8…` matches
Review: pending
Blockers:
  1. `git push` refused by the pre-push hook at `crate-suite-bun`:
     `index-document.test.ts` fails `the Fixes table names each issue exactly
     once` — `#1156` twice in `docs/ROADMAP.md` (406, 475) at base `c245a9dbf`.
     Pre-existing; no test edited (IR3); no roadmap repair here. Unit doc's
     `## Known pre-existing reds`. The final leg's push needs the duplicate
     repaired (owner) or a hook-skipping push.
  2. A new `AGENTS.md#normative-surfaces@1` id cannot land cleanly: block
     budget-pinned, `prose-gate-inventory.test.ts` refuses an unclaimed id.
  3. `relay check` prints `dispatch: unresolved — $.commands.execute-phase: the
     cheap tier's route is not configured` — the packet itself is PASS.

## Leg discipline

- One leg = one phase (`P<n>` is the cursor); never two phases in one session.
- Inside a leg: read → implement → validator(s) → commit → unit doc `P`/`E`
  lines → refresh this baton → `log.md`'s `## Leg <n>` → dispatch leg `<n+1>`
  as the final action.
- Packet docs: write/edit tools only (bash writes refused).
- `bun` before `node`, `rg` before `grep`; gate = `bun scripts/local-gate.ts`
  (only when the phase's validator names it).
- Runner: `bun packages/agentic-workflow/bin/agentic-workflow.ts`.
  `runner memory probe` degraded — record and keep working.
- Never commit red; never edit a test to pass.
