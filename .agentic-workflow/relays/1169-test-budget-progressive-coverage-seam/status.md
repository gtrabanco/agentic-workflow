# Baton — 1169-test-budget-progressive-coverage-seam

State: Active
Legs: 2 → 3
Phase: P3
Location: branch `feat/1169-test-budget-progressive-coverage` @ `70656ce9b`
  (base `origin/main` = `c245a9dbf`; nothing to rebase)
Progress: P1 done (estate standards vocabulary). P2 done —
  `resolveCoverageScope` + `baselineCitations` in
  `packages/agentic-workflow/src/test-budget/index.ts`, `--check --baseline`
  prints `scope one-surface|full-tree` + `cited:` rows, `dietScopeForPush` +
  `runEconomyDiet({pushBase})` in `scripts/local-gate.ts`; red `b010dc5b8`
  (38/5) + `53c422379` (0/1) → green `a5bffb354` → `ba30175b8` → `70656ce9b`
  = unit doc `E8`–`E12`, `P2`.
Evidence: `docs/features/1169-test-budget-progressive-coverage-seam/SPEC.md` ·
  its `## Log` `E` lines, never copied here
Gaps: P3–P6 unexecuted; S3's gate-step mode change (the `test-economy-diet` step
  is still `fullGateOnly: true`, so the pre-push offline subset still skips it —
  the resolver activates only on a gate step run with `--push-base`); AC6's
  `scripts/pre-push-budget.json` wall re-pin; coherence review; PR + receipt
Checks (P2 leg): `test-budget.test.ts` 43 pass · `tests/local-gate.test.ts`
  92 pass / 4 fail (the 4 also at base `c245a9dbf`, 91/4 — environmental) ·
  crate typecheck 469 files · `red-first.ts` 0 findings · `unit-doc validate`
  ok · `phase-lint` PASS 6/6
Review: pending
Blockers:
  1. `git push` refused by the pre-push hook at `crate-suite-bun`:
     `index-document.test.ts` fails `the Fixes table names each issue exactly
     once` — `#1156` twice in `docs/ROADMAP.md` (406, 475) at base `c245a9dbf`.
     Pre-existing; no test edited (IR3); no roadmap repair here. Unit doc's
     `## Known pre-existing reds`. The final leg's push needs the duplicate
     repaired (owner) or a hook-skipping push.
  2. A new `AGENTS.md#normative-surfaces@1` id cannot land cleanly: block
     budget-pinned (871 / 269 / 19,930 est), `prose-gate-inventory.test.ts`
     refuses an unclaimed id, 5.0.3 pin has no inventory-row writer.
  3. `relay check` prints `dispatch: unresolved — $.commands.execute-phase: the
     cheap tier's route is not configured` — a dispatch may be refused; the
     packet itself is PASS.

## Leg discipline

- One leg = one phase (`P<n>` is the cursor); never two phases in one session.
- Inside a leg: read → implement → validator(s) → commit → unit doc `P`/`E`
  lines → refresh this baton → `log.md`'s `## Leg <n>` → dispatch leg `<n+1>`
  as the final action (turn ends with `agentic_workflow_dispatch_relay(...)`
  exactly once; nothing follows but a short summary).
- Packet docs: write/edit tools only (bash writes refused).
- `bun` before `node`, `rg` before `grep`; gate = `bun scripts/local-gate.ts`
  (only when the phase's validator names it).
- Runner: `bun packages/agentic-workflow/bin/agentic-workflow.ts`; fresh
  checkout → `bun install --frozen-lockfile` + rebuild schema `dist/`.
  `runner memory probe` degraded — record and keep working.
- Never commit red; never edit a test to pass; a new suite case lands red in its
  own commit before the green, the red run as an `E` line naming its sha.
- The 14 twins' case counts must stay identical (P3's evidence).
