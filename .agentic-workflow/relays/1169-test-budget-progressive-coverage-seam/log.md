# Log — 1169-test-budget-progressive-coverage-seam

## Bootstrap

2026-12-30 — conductor session: issue read via `runner forge-read issue 1169`
(trusted-author content, guards clean); pre-spec
`docs/pre-spec/2026-12-30-1169-test-budget-progressive-coverage-seam.md` PASS
(`runner elicitation check` exit 0, 5 rows, 0 questions, shape `performance`);
unit doc cut at `7922c5062` (S1–S9, AC1–AC6 frozen at ac-hash `6e6c86d8…`,
tasks P1–P6, obligations OB1–OB8, roadmap row → planned); phase-lint PASS 6/6
(fingerprint `bcc494e2e88a2d12a18d7f08a21b07e4bd70b057e1c411be7583eff6153e266d`);
unit-doc validate ok; triage run (`runner unit-route --triage`) and its block
pasted verbatim into the unit doc's `## Triaged steps`; relay tiers resolved
(`verdict: PASS` at line 30 of `relay check` once the packet landed).

Environment notes for every leg:

- `runner memory probe` — degraded: `session-ambiguity` (2 + 20 findings) —
  record and continue; the lane's own memory writes carry explicit `project`.
- Tool choice every turn: `bun` before `node`, `rg` before `grep`.
- Base: `c245a9dbf` = origin/main tip. The branch is fresh; nothing to rebase.

## Leg 0 (bootstrap — conductor session, no dispatch)

- What: pre-spec → unit doc → packet (charter, this log, the Draft baton) with
  all gates green; the seam question goes to the owner now (`relay-seam: ask`).
- Checks: `unit-doc validate` exit 0 ok · `phase-lint` PASS 6/6 · ac-hash
  matches the frozen section · `relay check` PASS once the packet committed ·
  `relay budget` within ceiling (1200 est / 120 lines).
- Seam answered (2026-12-30): **relay legs** — the owner's answer on the pi-web
  ask form (9040f6cc), recorded here and in the unit doc's decisions.md;
  baton moved `State: Active`, `Legs: none → 1`, `Phase: P1`; leg 1 = P1
  dispatches via `agentic_workflow_dispatch_relay` as the turn's final action.
- Next: leg 1 = P1 (schema: the `happy-path-only` estate evidence value +
  the receipt-citation fields it produces, red-first, schema changeset).
- 2026-12-30 — Leg 1 dispatched on transport: pi-web (auto: bridge present)

## Leg 1 (P1 — the estate standards vocabulary, red-first)

- What: `ESTATE_STANDARDS` published in `agentic-workflow-schema/src/vocabularies.ts`
  (`dead-surface`, `obligation-duplicate`, `cost-over-risk`, `happy-path-only`)
  + its type, exported from the schema index, changeset
  `.changeset/1169-estate-standards-vocabulary.md`.
- Red-first: `68da3758d` case in `vocabulary-parity.test.ts` — `bun test`
  `40 pass / 1 fail` exit 1; green `b345374d0` `41 pass / 0 fail` exit 0
  (`E6`/`E7`).
- Decision: a schema-export vocabulary (`must-name: no`). Its
  `normative-surfaces@1` row and budget re-pin were **reverted**:
  `prose-gate-inventory.test.ts` refuses an unclaimed id and the 5.0.3 pin has
  no inventory-row writer. Owed later.
- Checks: `typecheck` 0 · `normative-drift` 24 · `prose-gate-inventory` 22 ·
  `skill-context --documents` PASS · `unit-doc validate` ok · `phase-lint` 6/6.
- **Push refused by the pre-push hook** at `crate-suite-bun`:
  `index-document.test.ts` fails `the Fixes table names each issue exactly once`
  — `#1156` twice in `docs/ROADMAP.md` (406, 475) at base `c245a9dbf`.
  Pre-existing; no test edited (IR3); no roadmap repair here. Unit doc's
  `## Known pre-existing reds`.
- Commits: `68da3758d` → `b345374d0` → `5fa92664d` → `d785dde73`.
- Next: leg 2 = P2 (gate-step scope resolver — S1–S3, red-first).
