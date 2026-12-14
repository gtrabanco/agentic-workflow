---
type: feature
scope: medium
roadmap_summary: Issue [#919](https://github.com/gtrabanco/agentic-workflow/issues/919) (M/L) — two verification-contract rules with field data: surface-first AC validators (an AC a command can settle is demonstrated through the user-visible surface; internal-layer validators complement, never substitute) and discriminated-at (a validator row counts as AC evidence only with a recorded mutation run — broken expression → red, restored → green — else its verdict caps at advisory); grammar beside the Evidence rows, machine check per the GATE_INVENTORY graduation table.
---

# 919 — ac-discriminated-at

> One-line: the two verification-contract rules from issue #919 land as one
> carrier — surface-first AC validators and the discriminated-at record — with
> the gate-checkable machine half per the gate inventory's graduation table.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.2
schema: @gtrabanco/agentic-workflow-schema@5.0.2
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"GLM 5.3 Flash","version":"unlimited:z.ai/glm-5.3-flash"},"reasoning_effort":"default"}
```

```text
retention-declaration@1
path | disposition
TASKS.md | trimmable · legacy carrier
PLAN.md | trimmable
progress.md | trimmable · legacy carrier
ACCEPTANCE.md | trimmable · legacy carrier
testing.md | trimmable
CHECKLIST.md | trimmable
BRIEF.md | trimmable
pr-body.md | trimmable
external-verify.md | trimmable
review-findings.md | trimmable
planning-findings.md | trimmable
SPEC.md | kept
decisions.md | kept
known-issues.md | kept
planning-obligations.md | kept
planning-evidence.md | kept
architecture-notes.md | kept
sources.md | kept
research.md | kept
```

## Specs

**S1 — Surface-first AC validators.**
> An acceptance criterion that a command can settle is demonstrated **through the user-visible surface** (route handler, page render, CLI invocation) — never through an internal function the criterion's own scenario never names. An internal-layer validator complements; it never substitutes.

**S2 — Discriminated-at.**
> A validator row counts as AC evidence only with a recorded discriminating run: one execution where the tested expression is broken/mutated and the validator reports red, plus the restored green. Un-recorded, the row's verdict caps at advisory — the gate may run it, but `verified` requires the discrimination record.

(The two requirement statements quote the issue's What section verbatim, owner
gtrabanco, association OWNER, trusted-author — `runner forge-read issue 919`,
2026-12-14.)

## Impact

- **Consumers of the change.** `skills/verification-contract/SKILL.md` is S5's
  home and every criterion the lane freezes cites it: the unit-lane's
  design/plan steps, `execute-phase`'s acceptance freeze, and `review-change`'s
  receipt verification all read the criteria grammar the two rules reshape. The
  Evidence/E-line writers (`execute-phase`'s evidence step, the lane's evidence
  step) gain the `discriminated-at:` record shape.
- **What this unit consumes from others.** The machine-check carrier follows
  `docs/workflow/GATE_INVENTORY.md`'s graduation rule (`safety × recurrence ≥ 6`
  with `checkability: 3` → `migrate`); a `cli` carrier needs a deterministic
  check plus a per-run input, and it joins the closed set of gates the inventory
  and the validator already read.
- **What stops being true.** A criterion verified solely by an internal-layer
  test stops passing review silently — it must name the surface it demonstrates
  or record why the surface is out of reach (`n/a` route, below). A `verified`
  obligation row or Evidence row whose validator was never discriminated stops
  counting as AC evidence; it caps at advisory until its record exists. Units
  whose rows lack the record are not reopened retroactively (Non-goals), but a
  fresh review of a unit whose rows predate the rule reports the cap.
- **The residual practice this rule accepts.** The ad-hoc discriminating runs
  the lane already writes (census: 40 unit-doc `E` lines across
  `docs/features/*/SPEC.md` and `docs/fix/*/SPEC.md`, 4 of them
  discrimination-shaped — e.g. `docs/features/558-quality-sensor/SPEC.md` E13's
  live-tree guard with "every mutating fixture ran under") stay valid input:
  the grammar accepts what the lane already writes, it does not demand a second
  ledger family.
- **The interplay with #918.** Roadmap row 268: #918's staged runner
  verification freezes ACs into commands and moves receipts into
  `runner verify` stages — once plans freeze ACs into commands, the
  discriminated-at record lives beside the plan and `full`-stage receipts can
  refuse verdicts from rows never discriminated. This unit does not depend on
  #918 mechanically (the row itself says so); the two carriers converge, and
  this unit keeps its grammar a `verification-contract`-side concern so #918's
  plan-stage carrier can adopt it without a second home.

## Surfaces

- skills
- docs/workflow

(The batch plan degrades this unit to `surface-unknown-issue-919` — the issue
declares no surfaces. These two are the carrier set the design names; advisory
only, per the template.)

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `skills/verification-contract/SKILL.md` | the two rules linked into the S5 text: the surface-first clause beside the admission rule, the discriminated-at clause beside the freeze/receipt contract | planned (P2/P3) |
| `docs/workflow/GATE_INVENTORY.md` | the machine check's row, at the carrier the graduation rule computes | planned (P4) |
| Unit-doc Evidence/E-line grammar | the `discriminated-at: <sha>` record shape beside existing rows, template-consistent | planned (P3) |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| error states | the machine check: a missing/malformed discrimination record is a declared finding, never a silent pass | covered by the check's refusal codes (P4) |
| observability | the check reports the row id and the reason, one line, stderr progress excluded from the machine receipt | covered by the feedback-channel rule (`docs/workflow/FEEDBACK.md`) at implementation |
| i18n-and-copy | committed artifacts English-only (IR9) | covered — all carriers committed in English |
| a11y, security-by-default | n/a — no UI, no secret surface in a docs/skill gate unit | n/a |

## Retirements

Nothing is removed: the two rules extend existing contracts and the check is a
new gate row. No surface, token, helper or narrative is retired — the S5
wording the rules touch is edited in place, not superseded by a second
document, and no `advisory`-capped row in a merged unit is re-judged
retroactively (Non-goals).

## Non-goals

- No mandate that *every* test carry a recorded mutation run — the rule scopes
  to validators cited as AC evidence, not the whole suite (that would be #840's
  ladder territory, not this).
- No automatic mutation tooling in this issue: the recorded run can be manual
  (as the field data's runs were). Automating generation of discriminating runs
  is a possible follow-up once the record format exists.
- No retroactive re-judgment of already-merged units' evidence rows.
- No second ledger family: the record lives beside the Evidence rows / `E`
  lines the unit doc already carries.
- No `runner verify` stage integration (#918's carrier): the convergence is
  declared, not built here.

## Risk tier

- **Tier** — standard · **Task Size** — understood: true · contained_risk: contained · resumable_from_diff: true; ceremony: unit-doc; verification: gates
- **Named high-risk item** — none — not a high-tier unit

(`runner ceremony tier classify` on the empty pre-change diff: `empty-change`
→ fail-closed upward to `standard`; verdict `risk-tier-verdict@1`, task size
understood/contained/resumable.)

## Future

- 2026-12-14 · open — "Automating generation of discriminating runs is a
  possible follow-up once the record format exists" (issue #919 §Non-goals).
  Reviewed at close; plan-now requires explicit owner request.

## Future cost

- The `discriminated-at:` record adds one obligation to every future unit that
  cites a validator as AC evidence: the discriminating run must be executed and
  recorded before the row's `verified` counts. Binds: the lane's evidence step,
  `execute-phase`'s acceptance freeze, and every reviewer who signs a
  `verified` row.
- One more gate row to keep current in the inventory. Binds: the gate inventory's
  validator and every unit that edits it.

## Applicable tests

The unit's own suite beside the machine check (`scripts/<name>.test.mjs`,
red-first per IR4 — the suite's commit lands before the implementation's), plus
the repo's root gate at close. Per-surface: skill budgets via
`runner skill-context` after editing `skills/verification-contract/SKILL.md`;
the gate inventory's validator via the root suite after editing
`docs/workflow/GATE_INVENTORY.md`.

## Known pre-existing issues

- workflow-status on this branch reports `NEEDS_INPUT` about
  feat/855-telemetry-analytics's interrupted state (a foreign branch's dirty
  tree) — does-not-affect this unit: the question names another branch's
  ledger, and this unit's route resolved clean (`UNIT ROUTE — 919 … route:
  plan-from-issue`).
- The sensor's fix-now finding rows (unit 20's REOPENED folds, 942's
  docs-currency rows) name other branches' surfaces — does-not-affect this
  unit: none of the named files are this unit's carriers.
- Memory probe `degraded` (session-ambiguity, two active runtime sessions) —
  does-not-affect this unit: recorded per the memory protocol; saves still
  accepted.

## Acceptance criteria

- **AC1** — The surface-first rule is stated in the S5 contract's own text,
  linked from the lane's design/plan and review consumers, so a planner reading
  the contract cannot freeze an internal-only AC without the clause refusing
  it. (validator: `rg -c "surface-first" skills/verification-contract/SKILL.md` matches ≥ 1, and the clause names the user-visible surface and the complement-not-substitute shape)
- **AC2** — The discriminated-at rule is stated in the same carrier: a
  validator row counts as AC evidence only with a recorded discriminating run
  (broken → red, restored → green); un-recorded, its verdict caps at advisory.
  (validator: `rg -c "discriminated-at" skills/verification-contract/SKILL.md` matches ≥ 1 with the two-state record named)
- **AC3** — The unit-doc evidence grammar carries the record shape beside
  existing rows: a `discriminated-at: <sha>`-class annotation a lane can write
  on an Evidence row or `E` line, accepted as the grammar's fourth state
  (present · present-with-red · absent → advisory cap) without a second ledger
  family. (validator: the template's Evidence/Log section and the S5 carrier name the same shape — `rg -c "discriminated-at" docs/features/_TEMPLATE/SPEC.md` matches ≥ 1)
- **AC4** — The machine check exists at the graduation rule's computed carrier
  and refuses what the rules refuse: an AC-evidence row citing a validator with
  no discrimination record is a finding naming the row, and a record pointing
  at a validator that cannot fail (the F2 shape — 179 pass / 0 fail with the
  pinned line never executed) is detected from the record's shape, not the
  suite's size. (validator: the new `scripts/<check>.test.mjs` exits 0 with its red-first history recorded, and the gate inventory row names its carrier)
- **AC5** — The lane's consumers read the same carrier: the unit-lane's
  design/plan references and `execute-phase`'s evidence/acceptance steps cite
  the rules where they already load the contract, with no restatement
  (IR11 — one owner per rule; a second copy cites the owner). (validator: `rg -c "discriminated-at" skills/` matches ≥ 2 files and each hit outside `skills/verification-contract/SKILL.md` cites it as owner)
- **AC6** — The repo's own gate is green at the unit's head: the root suite
  passes and the skill budgets hold after the edits. (validator: `node scripts/run-root-suite.mjs` exits 0)

## Tasks

- P1 — Write the pre-spec, decisions ledger and the unit doc's provenance-safe
  creation (this file), and run the red-first suite commit for the machine
  check before any implementation. (validator: `git log --oneline -1` shows the
  red commit `test(scripts): <check> — the discriminated-at records the suite
  refuses` with the suite failing on the missing module)
  (Implements: S1, S2)
  - Relevant files: docs/pre-spec/2026-12-14-919-ac-discriminated-at.md, docs/features/919-ac-discriminated-at/decisions.md, docs/features/919-ac-discriminated-at/SPEC.md, scripts/discriminated-at.test.mjs
- P2 — Extend `skills/verification-contract/SKILL.md` with the two rules:
  surface-first beside the "no command, no claim" admission rule (internal-layer
  validators complement, never substitute), discriminated-at beside the
  freeze/receipt contract (the record, the advisory cap, the two-state
  record's meaning). Keep budgets within `runner skill-context`'s ceiling.
  (validator: `runner skill-context verification-contract` reports within budget)
  (Implements: S1, S2)
  - Relevant files: skills/verification-contract/SKILL.md
- P3 — Name the record shape in the unit-doc grammar: the template's
  Evidence/Log section (and the S5 carrier's freeze contract) carries the
  `discriminated-at: <sha>` annotation beside an Evidence row or `E` line —
  one example, one negative (absent → advisory cap). No second ledger family.
  (validator: `rg -c "discriminated-at" docs/features/_TEMPLATE/SPEC.md` matches ≥ 1)
  (Implements: S2)
  - Relevant files: docs/features/_TEMPLATE/SPEC.md, template/docs/features/_TEMPLATE/SPEC.md
- P4 — The machine check: implement `scripts/discriminated-at.mjs` (green
  commit after P1's red) — it reads a unit doc's Evidence rows/`E` lines and
  obligation rows, classifies each AC-evidence row's discrimination state
  (recorded → verified-eligible; absent → advisory cap; malformed record →
  declared finding), and refuses per the rules. Register the gate row in
  `docs/workflow/GATE_INVENTORY.md` at the carrier the graduation rule
  computes (expected `cli` — a deterministic check whose inputs are per-run:
  the unit doc path). Wire the consumers per AC5 (the lane references cite the
  owner). (validator: `bun scripts/discriminated-at.test.mjs` exits 0 and `node scripts/run-root-suite.mjs` exits 0)
  (Implements: S1, S2)
  - Relevant files: scripts/discriminated-at.mjs, scripts/discriminated-at.test.mjs, docs/workflow/GATE_INVENTORY.md, skills/unit-lane/references/DESIGN.md, skills/unit-lane/references/PLAN.md, skills/execute-phase/references/EVIDENCE.md
- P5 — Close-out: docs currency sweep (any README naming the evidence carrier
  or the inventory gains the row), roadmap row status, the review pack, the
  receipt stage. (validator: `node scripts/run-root-suite.mjs` exits 0)
  (Implements: S1, S2)
  - Relevant files: docs/ROADMAP.md, README.md, docs/workflow/GATE_INVENTORY.md

### Planning evidence

Ledger: `docs/features/919-ac-discriminated-at/planning-evidence.md` (M/L unit).

### Obligations

Ledger: `docs/features/919-ac-discriminated-at/planning-obligations.md` (M/L
unit), frozen at plan.

## Triaged steps

Pasted verbatim from `runner unit-route --triage 919` (2026-12-14, exit 0) —
the machine's authoritative step list; the lane never re-derives or reorders it.

```text
steps: research → design → plan → implement → tests → evidence → review → docs → release
skipped: (none)
tiers: research:cheap · design:strong · plan:cheap · implement:cheap · tests:strong · evidence:strong · review:strong · docs:cheap · release:strong
budget: strong
```

The lane hands execution to `/execute-phase` one phase per turn (the conductor
never runs an execution phase inline); the pi-web Relay seam is offered at that
hand-off and answered by the owner there.

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **E1** — 2026-12-14, `runner forge-read issue 919` · exit 0 · issue read
  through the content guard (2 fields, 0 stripped, trusted-author).
- **E2** — 2026-12-14, `runner ceremony tier classify` · exit 0 · tier
  `standard` (empty-change → fail-closed upward), task size
  understood/contained/resumable.
- **E3** — 2026-12-14, `runner unit-route --triage 919` · exit 0 · 9 steps, 0
  skipped, budget strong (block pasted in `## Triaged steps`).
- **E4** — 2026-12-14, `runner memory probe` · exit 0 · `degraded`
  (session-ambiguity: two active runtime sessions) — recorded, saves accepted.
- **E5** — 2026-12-14, `runner batch-scheduler --json-only` · exit 0 ·
  `surface-unknown-issue-919` (advisory); PRs #936/#941 on other surfaces.
- **L1** — 2026-12-14, the request (issue #919 title + body, verbatim from the
  forge via `runner forge-read issue 919`):
  ```
  NEW FEATURE: acceptance criteria demonstrated at the user-visible surface + discriminated-at rule — an AC validator counts only when a recorded run shows it fails under mutation
  ```
  Body carried: the two contract rules (surface-first, discriminated-at), the
  field data (montra-hr F1/F2), the shape (grammar beside Evidence rows;
  machine check per #833's graduation table or a new GATE_INVENTORY row), the
  non-goals, and the three verify-before-designing items (S5 wording, the
  historical E-line census, the obligation interplay) — all recorded in the
  sections above.

## Next

Research step (lane step 1 of the triage), then the design step's batched ask
(DESIGN.md) — the two open questions in decisions.md (Q1 record grammar/home,
Q2 machine-check carrier) are answered there before the plan freezes.

## References

- Issue [#919](https://github.com/gtrabanco/agentic-workflow/issues/919) — the
  request and its field data; closed by this unit's PR via `Closes #919`.
- Roadmap rows 268–269: #918 (`runner-staged-verification`, idea) and #919
  (`discriminated-at-ac-evidence`, idea) — the carriers converge; this unit
  declares the relationship and does not build #918's stage.
- `docs/workflow/GATE_INVENTORY.md` — the graduation rule that decides the
  machine check's carrier.
- `skills/verification-contract/SKILL.md` — S5's home; the rules extend it.
