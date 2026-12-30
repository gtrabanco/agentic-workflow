# Baton — 1169-test-budget-progressive-coverage-seam

State: Active
Legs: 2 → 3
Phase: P3
Location: branch `feat/1169-test-budget-progressive-coverage` @ `70656ce9b`
  (base `origin/main` = `c245a9dbf`; nothing to rebase)
Progress: P1 done (estate standards vocabulary, red `68da3758d` → green
  `b345374d0`); P2 done — `resolveCoverageScope` + `baselineCitations` in
  `packages/agentic-workflow/src/test-budget/index.ts`, `test-budget --check
  --baseline <record>` prints `scope one-surface|full-tree` plus one `cited:`
  row per untouched surface, `dietScopeForPush` + `runEconomyDiet({pushBase})`
  in `scripts/local-gate.ts` (one-surface → measure that surface + cite the
  baseline; else full-tree); red `b010dc5b8` (38/5) + `53c422379` (0/1) →
  green `a5bffb354` → fix `ba30175b8` → docs `70656ce9b` = unit doc
  `E8`–`E12`, `P2`.
Evidence: `docs/features/1169-test-budget-progressive-coverage-seam/SPEC.md` ·
  its `## Log` `E` lines, never copied here
Gaps: P3–P6 unexecuted; S3's gate-step mode change (the `test-economy-diet` step
  is still `fullGateOnly: true`, so the pre-push offline subset still skips it —
  the scope resolver only activates when the gate step runs with `--push-base`);
  AC6's `scripts/pre-push-budget.json` wall re-pin; coherence review pending;
  PR and receipt pending
Checks (P2 leg): `test-budget.test.ts` 43 pass · `tests/local-gate.test.ts`
  92 pass / 4 pre-existing env failures (also at base `c245a9dbf`: 91/4) ·
  `bun run typecheck` crate 469 files clean · `red-first.ts` 0 findings ·
  `unit-doc validate` ok · `phase-lint` PASS 6/6
Review: pending
Blockers:
  1. `git push` is refused by the pre-push hook at `crate-suite-bun`:
     `index-document.test.ts` fails `the Fixes table names each issue exactly
     once` — `#1156` twice in `docs/ROADMAP.md` (406, 475) at base `c245a9dbf`.
     Pre-existing; no test edited (IR3); no roadmap repair here (one PR per
     unit). Unit doc's `## Known pre-existing reds`. The final leg's push needs
     the duplicate repaired (owner) or a hook-skipping push.
  2. A new `AGENTS.md#normative-surfaces@1` id cannot land cleanly here: the
     block is budget-pinned (871 / 269 / 19,930 est), `prose-gate-inventory.test.ts`
     refuses an unclaimed id, and the 5.0.3 pin has no inventory-row writer.
  3. `relay check` prints `dispatch: unresolved — $.commands.execute-phase: the
     cheap tier's route is not configured` — a dispatch may be refused; the
     packet itself is PASS.

## Leg discipline

- One leg = one phase (`P<n>` is the cursor); never two phases in one session.
- Inside a leg: research the phase's read set → implement → run the phase's
  validator(s) → commit → record the unit doc's `P`/`E` lines → refresh this
  baton → append `log.md`'s `## Leg <n>` → dispatch leg `<n+1>` as the final
  action (the 1040 lesson: the turn ends with
  `agentic_workflow_dispatch_relay(packet: ".agentic-workflow/relays/1169-test-budget-progressive-coverage-seam", leg: "<n+1>")`
  exactly once; nothing follows a dispatch but a short summary).
- Packet docs are written with the write/edit tools (bash writes refused).
- `bun` before `node`, `rg` before `grep`; the gate is `bun scripts/local-gate.ts`
  (run it only when the phase's validator names it).
- The runner is `bun packages/agentic-workflow/bin/agentic-workflow.ts`; after a
  fresh checkout run `bun install --frozen-lockfile` and rebuild the schema
  `dist/`. `runner memory probe` is degraded — record and keep working.
- Never commit red; never edit a test to pass; a new suite case lands red in its
  own commit before the green, the red run recorded as an `E` line naming its sha.
- The 14 twins' case counts must stay identical (P3's evidence).
