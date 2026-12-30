# Baton — 1169-test-budget-progressive-coverage-seam

State: Complete
Legs: 6 → 7
Phase: done
Location: branch `feat/1169-test-budget-progressive-coverage` @ `9362511a8`
  (the leg's substantive commits: the `origin/main` integration `311c8fd48` →
  the persist + declare pair
  `2dfb8e46e` → `460f80368`; base `origin/main` = `c245a9dbf`, integrated to
  `9a1b9f383` = its tip at the time)
Progress: P1–P6 done (legs 1–6) · leg 7 = coherence review per the unit doc
  `## Log` R1 — review-change, cycle 1 of 2, attempt 1 of 3, reviewed head
  `460f80368` · scope branch delta vs origin/main through the unit's
  relevant-files read set · topology isolated (tier non-parse ⇒ today's
  isolated default) · axes run code/security/perf/verify, skipped
  design/a11y/brand/seo (no UI/web surface) · gate-citation rows resolve
  `pass` against the produced gate receipt (manifest `440088afe…`) ·
  ac-section hash `6e6c86d8…` = the frozen ac-hash (state `match`) ·
  verify pass F1 refuted (counter-evidence: the AC2 count inventory is
  byte-identical across the seam-conversion pair c245a9dbf → 1154495b6 by both
  exact sort and line-diff; the 27→29 delta sits in a different file, red-first
  at `e803529ce` per IR4) · 4 SUGGESTION report-notes accepted (code ×4:
  unconditional-scope-mode read, citation-refusal re-keying on a single-row
  baseline, unreadable-surface skip naming, `ESTATE_STANDARDS` import +
  scope-resolver co-key note) · 1 finding persisted: self-supervising-diff
  CRITICAL/decision-required → F1 (the owner's call on the
  published-vocabularies surface) · verdict REVIEW-PASS (0 fix-now open) ·
  gate receipt produced (`runner gate-receipt run`, 22/22) + corpus delta +
  in-doc verdict committed (`2dfb8e46e`, `460f80368`) — the delta file's
  corpus `after` = 2dfb8e46e; the swept head is 460f8036
Evidence: `docs/features/1169-test-budget-progressive-coverage-seam/SPEC.md` ·
  its `## Log` `E` lines, never copied here
Gaps (acknowledged by the coherence review, reported as recorded decisions): AC2
  (11/14 suites carry the helper — recorded deviation, P3), AC4 (measure-only
  standard ⇒ no exit 1, the E21 rule), AC5 (`adjudications missing` counts only
  tree-changing rows, per D3 option (a)), S3 (the gate-step mode move stays
  deferred to the owner; the resolver activates via `--push-base` gate runs);
  F1's decision-required is the owner's verdict — the gate therefore rests on
  the receipt boundary, not on this line
Checks (leg 7): `bun scripts/local-gate.ts --no-bail --jobs 6` → 22/22 PASS at
  `311c8fd48` (357s) and at the persist head (`gate-receipt run` verdict pass
  22/0/0 at `460f80368`-pre) · `tests/corpus-delta-check.test.ts` 43 pass /
  0 fail · `bun test packages/agentic-workflow/test/test-budget.test.ts` 43/0 ·
  `test-obligation-tags-inprocess.test.ts` 29/0 · `vocabulary-parity.test.ts`
  41/0 (schema dist rebuilt first per the normalizer inventory) ·
  `index-document.test.ts` 11/0 (the #1156 duplicate resolved by the merge) ·
  `red-first.ts` 0 findings · `unit-doc validate` ok violations [] ·
  `docs-generate --check` 0 stale · `reading-coverage.test.ts` 6/0 ·
  ac-hash `6e6c86d8…` state match via `acceptanceState` · gate-receipt verify
  `current`/`pass` at `460f80368`
Review: receipt current at 9362511a854df17975498ef5f71e3522dcf0bb0a · pr https://github.com/gtrabanco/agentic-workflow/pull/1179
Blockers: none — the receipt is posted at the PR head; F1 is
  `decision-required` typed (the verdict heads to the owner in the
  outgoing session message)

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
