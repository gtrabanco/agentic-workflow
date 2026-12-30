# Baton — 1169-test-budget-progressive-coverage-seam

State: Active
Legs: 3 → 4
Phase: P4
Location: branch `feat/1169-test-budget-progressive-coverage` @ `dd53fcb62`
  (base `origin/main` = `c245a9dbf`; nothing to rebase)
Progress: P1 (estate standards vocabulary) · P2 (scope resolver + baseline
  citations in `test-budget/index.ts`; `dietScopeForPush` + `runEconomyDiet({pushBase})`
  in `scripts/local-gate.ts`) · **P3 done** — `test/seam-harness.ts` owns the
  swap/restore contract (`captureSeam`/`captureSeamSync`/`sink()`/`collect()`);
  11 of the 14 `*-inprocess.test.ts` suites import it; `test-budget --trend`
  delta `90852 → 90728` test LOC (−124). Commits `29a682533` → `cedd55a0b` →
  `32b01e661` → `3f7eafed7` → `1154495b6` → `dd53fcb62` = unit doc `E13`–`E17`,
  `G3`, `P3`.
Evidence: `docs/features/1169-test-budget-progressive-coverage-seam/SPEC.md` ·
  its `## Log` `E` lines, never copied here
Gaps: P4–P6 unexecuted; **AC2 deviation** — only 11 of 14 suites carry a
  swap/restore contract (the 3 pure ones have no process boundary; an import
  would be dead code and covering their `main` would add case lines, breaking
  AC2's zero-case-count rule) — recorded in the unit doc's `## Log`, not
  fabricated; an AC re-scope may be owed. S3's gate-step mode change (the
  `test-economy-diet` step is still `fullGateOnly: true`, so the pre-push
  offline subset skips it); AC6's `scripts/pre-push-budget.json` wall re-pin;
  coherence review; PR + receipt.
Checks (P3 leg): all 14 `*-inprocess` suites green, counts unchanged · crate
  typecheck 471 files · `red-first.ts` 0 findings · `structural-sibling-pins` 8
  pass · `test-obligation-tags.test.ts` 25 pass · `runner test-obligation-tags`
  88 suites / 0 findings · `unit-doc validate` ok · `phase-lint` PASS 6/6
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
