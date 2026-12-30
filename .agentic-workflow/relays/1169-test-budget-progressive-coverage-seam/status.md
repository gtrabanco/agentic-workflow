# Baton — 1169-test-budget-progressive-coverage-seam

State: Active
Legs: 6 → 7
Phase: done
Location: branch `feat/1169-test-budget-progressive-coverage` @ `b4a484a5b`
  (P6's substantive commits at `43e2e5fb7` → `b4a484a5b`; the leg's baton
  commits follow; base `origin/main` = `c245a9dbf`; `origin/main` has since
  advanced to `4d0186967` and fixed the `#1156` duplicate this branch
  inherited)
Progress: P1 vocabulary · P2 scope resolver + baseline citations · P3 seam
  helper (11 suites, trend `90852 → 90728`) · P4 `happy-path-only` estate
  standard (5 real rows fire, each `keep`) · P5 one real all-happy suite ruled
  `keep` + wall note re-pinned · **P6 done** — the full gate ran 21/22 green:
  the three gate reds this unit owned closed at `43e2e5fb7` (the crate joined
  `.changeset/1169-estate-standards-vocabulary.md`; `docs-generate` synced the
  stale `docs/ROADMAP.md` + `docs/generated/units.md`; the reading-coverage
  ledger rows the unit's own pre-spec), and a seam-helper bug found running the
  crate suite fixed red-first (`6351f0f43` case → `7de88dad7` fix:
  `captureSeam`'s restore left a non-zero `process.exitCode` on the host when
  the prior code was `undefined` — bun keeps the old value on assigning
  `undefined` — so a green suite exited 1). Unit doc `E25`–`E29`, `P6` at
  `b4a484a5b`.
Evidence: `docs/features/1169-test-budget-progressive-coverage-seam/SPEC.md` ·
  its `## Log` `E` lines, never copied here
Gaps (carried for the coherence-review leg): the AC deviations — AC2 (11/14
  suites carry a swap contract, not all 14), AC4 (a measure-only standard
  leaves the estate PASS, not exit 1), AC5 (`adjudications missing` stays 9 —
  the counter tracks only `delete`/`merge` rows, a measure-only `keep` row
  cannot lower it — `E23`/`D3`), and S3's gate-step mode move
  (`test-economy-diet` still `fullGateOnly: true`; flipping it breaks
  `tests/local-gate.test.ts`'s pinned `step.fullGateOnly, true` at :239 and the
  offline-set assertions at :262/:1306/:1321/:1336) — then the receipt boundary
  duty (push, PR with `Closes #1169`, the `/review-change` receipt at the PR
  head, `runner relay check` PASS).
Checks (P6 leg): `bun scripts/local-gate.ts --no-bail --jobs 6` → 21/22 steps
  pass, the sole red `test-economy-diet` (pre-existing `#1156` duplicate) ·
  `bun scripts/red-first.ts` 0 findings · all 14 `*-inprocess.test.ts` exit 0 ·
  `seam-harness.test.ts` 9 pass / 0 fail · `pre-execution-snapshot-inprocess`
  44 pass / 0 fail · crate `typecheck` 471 files clean · `unit-doc validate`
  ok, violations [] · `phase-lint` PASS 6/6 (fingerprint `bcc494e2e8…`
  unchanged) · section-hash `6e6c86d8…` matches the frozen ac-hash ·
  `docs-generate --check` PASS (0 stale) · `version-parity-content` PASS ·
  `reading-coverage` 6 pass / 0 fail.
Review: pending
Blockers:
  1. `git push` refuses at `crate-suite-bun`/`test-economy-diet`:
     `index-document.test.ts` fails `the Fixes table names each issue exactly
     once` — `#1156` twice in `docs/ROADMAP.md` at base `c245a9dbf`.
     Pre-existing; no test edited (IR3); no roadmap repair here. **Fixed on
     `origin/main` at `6704643e4`** (PR #1174), so it clears once both sides
     meet. The final leg's push needs `origin/main` integrated (owner's
     action — the agent resolves conflicts, the owner integrates) or the
     `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` hook hatch. Merging `origin/main`
     into this branch shows one content conflict on `docs/ROADMAP.md` (main's
     `#1156` dedupe vs this branch's `1169` row — disjoint, resolvable).
  2. A new `AGENTS.md#normative-surfaces@1` id cannot land cleanly: block
     budget-pinned, `prose-gate-inventory.test.ts` refuses an unclaimed id.
  3. `relay check` prints `dispatch: unresolved — $.commands.execute-phase: the
     cheap tier's route is not configured` — the packet itself is PASS.
  4. The S3 gate-step mode move and the AC2/AC4/AC5 deviations are unresolved
     by design (re-scoping belongs to the coherence-review leg).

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
