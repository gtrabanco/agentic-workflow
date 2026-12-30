# Baton — 1169-test-budget-progressive-coverage-seam

State: Active
Legs: 5 → 6
Phase: P6
Location: branch `feat/1169-test-budget-progressive-coverage` @ `fff849f97`
  (base `origin/main` = `c245a9dbf`; nothing to rebase)
Progress: P1 vocabulary · P2 scope resolver + baseline citations · P3 seam
  helper (11 suites, trend `90852 → 90728`) · P4 `happy-path-only` estate
  standard (5 real rows fire, each `keep`) · **P5 done** — the adjudications
  file `docs/features/1169-test-budget-progressive-coverage-seam/adjudications.md`
  rules `packages/agentic-workflow/test/next-step-ranking.test.ts` **`keep`**
  (read at its head: 29 cases over the workflow-status priority queue; the
  module's live refusal surface `RoadmapMovedError` is asserted by
  `index-document.test.ts` O5/R4 — different behaviour on the same surface),
  the estate reports it `adjudicated: 1 of 1`; `scripts/pre-push-budget.json`'s
  wall note re-pinned to the measured single-surface delta (281.71 s,
  `--parallel=6`, load 4.9, 4514 tests / 230 files), `budgetSeconds` 480
  untouched. Commits `1d630ea38` → `fff849f97` = unit doc `E22`–`E24`, `P5`,
  `decisions.md` `D3`.
Evidence: `docs/features/1169-test-budget-progressive-coverage-seam/SPEC.md` ·
  its `## Log` `E` lines, never copied here
Gaps: P6 unexecuted; **deviations carried for coherence review** — AC2 (11/14
  suites carry a swap contract, not all 14), AC4 (measure-only standard leaves
  the estate PASS, not exit 1), **AC5** (`adjudications missing` stays 9: the
  counter tracks only `delete`/`merge` tree-changing rows, a measure-only
  `keep` row cannot lower it — `E23`/`D3`), and **S3's gate-step mode move**
  (`test-economy-diet` still `fullGateOnly: true`; flipping it breaks
  `tests/local-gate.test.ts`'s pinned `step.fullGateOnly, true` at :239 and the
  offline-set assertions at :262/:1306/:1321/:1336, so it needs the AC
  re-scoped); coherence review; PR + receipt.
Checks (P5 leg): `test-obligation-tags` 54 pass / 0 fail (both suites) ·
  `bun test tests/local-gate.test.ts -t "pre-push budget"` 1 pass · `red-first`
  0 findings · `unit-doc validate` ok, violations [] · `phase-lint` PASS 6/6
  (fingerprint `bcc494e2e8…` unchanged) · section-hash `6e6c86d8…` matches the
  frozen ac-hash · `budgetSeconds` 480 verified by `bun -e`.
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
  4. The S3 gate-step mode move and the AC2/AC4/AC5 deviations are unresolved
     by design (re-scoping belongs to the coherence-review leg, not P5).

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
