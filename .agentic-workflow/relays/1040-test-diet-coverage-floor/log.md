# Log — 1040-test-diet-coverage-floor

## Bootstrap

2026-12-27 — conductor session: pre-spec → design → plan (fused, standard
tier) complete; unit doc `docs/features/1040-test-diet-coverage-floor/SPEC.md`
at 137cda2bd (AC-hash frozen
`9934e7bea4592fcb2a824fd26dad27de5cc8a160e9042fe210c0a5ed3b040e07`);
phase-lint PASS 14/14; scratch proof of the distribution change (INV-007,
pin red→green 7/0); live trend measured (E8: aw 0.93 / schema 1.47 / pi 2.19 /
pi-core 0.57 / nan 1.73). Packet created (charter, baton Draft, this log);
the seam question goes to the owner now — under `ask`, the turn ends there.

Environment notes for every leg:

- `runner memory probe` is degraded (session-ambiguity) — record and continue.
- Tool choice every turn: `bun` before `node`, `rg` before `grep`.
- The branch is `feat/1040-test-diet-coverage-floor`, base `origin/main`
  synced at lane start (fast-forward, 33 upstream commits).

## Leg 0 (bootstrap — conductor session, no dispatch)

- What: pre-spec (elicitation check PASS, 5 rows, 0 questions), unit cut
  (SPEC + obligations O1–O14 + planning evidence PE-001…008 + decisions
  D1–D4) commit e59bcfa36; fused design/plan pass (decisions D5–D12,
  sources INV-001…016 + CLAIM-001…003, tasks P1–P14, ac-hash frozen,
  residual-promise@1 row for the roadmap settle) commit 137cda2bd.
- Checks: `unit-doc validate` exit 0 · `phase-lint` PASS (fingerprint
  `430b44d19fe66bdcbddebcdc6796212e9c905e3e3c04a38c679e0b47e7fcb6fc` with the
  recorded P14 planned-consumer) · `relay check` exit 0 PASS
  (fingerprint `1a37bcebb430c9d1`) after the packet committed at 3c547c89c.
- Seam answered (2026-12-27): **relay legs** — the owner's answer, recorded
  here and in the unit decisions.md; baton moved `State: Active`, `Legs: none
  → 1`, `Phase: P1`; leg 1 = P1 dispatches via `agentic_workflow_dispatch_relay`
  as this turn's final operational action.
- Next: leg 1 = P1 (`COVERAGE_EXEMPTION_GROUNDS` + the two refusal values +
  envelope fields + mirror, red-first, schema minor changeset).

## Leg 1 (P1 — schema vocabulary + the two refusals + the coverage-diet grammar)

- What: P1 landed in `packages/agentic-workflow-schema/src/vocabularies.ts`
  (`COVERAGE_EXEMPTION_GROUNDS` sorted+frozen, `COVERAGE_VERDICT_FIELDS`, and
  `coverage-under-floor`/`exemption-ungrounded` appended to `GATE_REJECTION_TYPES`)
  and `index.ts` (exports + types). Drift-green coupling handled: POLICY.md §8
  `gate-rejection-vocabulary@1` rows added for the two refusals (the `restates`
  equals-set), and a `coverage-diet@1` grammar block with the two
  `GATE REJECTION — <type>` traces added to `skills/unit-lane/references/TESTS.md`
  (the `value-not-named` must-name direction). `normative-surfaces@1` gained
  `coverage-exemption-ground` and `coverage-diet-grammar`; AGENTS.md budgets
  re-pinned in `docs/workflow/SKILL_CONTEXT_BUDGETS.json` (870 / 268 / 19,150).
- Red-first: `4a2c7cd12` (parity cases observed 37 pass / 3 fail at base);
  implementation `efaa2b6e5`; unit-doc log/evidence `453cf3530`.
- Changeset: `.changeset/1040-test-diet-coverage-floor.md` (schema minor + pi
  minor — the skills/ content travels with the pi package, required by
  `version-parity-gate --content`).
- Decisions: the `test-budget@1` receipt is not Envelope v2 → `envelope.schema.json`
  untouched (O13 recorded `verified (n/a — …)`); the `coverage-diet@1` block
  lives in TESTS.md (P12 extends it), printed-trace coupling recorded in the baton.
- Checks (all green): parity 40/0 · normative-drift 24/0 · schema package 1289/0 ·
  test-economy-product 6/0 · skill-context --documents PASS · --routes PASS ·
  red-first PASS · lint-changeset ok · version-parity --content PASS · phase-lint
  PASS · unit-doc validate ok.
- Next: leg 2 = P2 (coverage measurement core in the crate's test-budget module),
  importing `COVERAGE_EXEMPTION_GROUNDS` / `COVERAGE_VERDICT_FIELDS` from the
  schema package, never a local copy.
