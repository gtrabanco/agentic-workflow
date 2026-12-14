---
type: feature
scope: medium
roadmap_summary: Issue [#919](https://github.com/gtrabanco/agentic-workflow/issues/919) (M/L) — two verification-contract rules with field data: surface-first AC validators (an AC a command can settle is demonstrated through the user-visible surface; internal-layer validators complement, never substitute) and discriminated-at (a validator row counts as AC evidence only with a recorded mutation run — broken expression → red, restored → green — else its verdict caps at advisory); grammar beside the Evidence rows, machine check per the GATE_INVENTORY graduation table.
ac-hash: d0dbfbda56595639a89e133adda115e8af54bbcc61143bb7333ff7dc504b322b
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

## Design record (steps 1–4, fused at standard tier)

### The record lives in the row, not in a second ledger

The census receipt drove this: the ad-hoc practice is real but thin (40 `E`
lines across unit docs, only 4 discrimination-shaped), so a record that lived
in a separate file would outrun its supply — nobody would keep it current. The
record is therefore **one extra annotation on the row the unit doc already
writes**, not a new carrier:

- on an `## Evidence` table row (legacy shape) — a `discriminated-at:` cell;
- on a `## Log` `E` line (the re-cut shape this repo's own units use) — the
  same annotation inline, e.g.
  `` `bun scripts/discriminated-at.test.mjs` · exit 1 · … · discriminated-at:
  <red-commit-sha>, restored green at <green-commit-sha> ``;
- on an obligation row's validator column, the same two shas inline.

Three states the machine reads: **present** (the shas recorded),
**present-with-red** (the mutated run's failure recorded beside it — the shape
E1/E5/E6 of unit 556 already exemplify), and **absent** (no annotation — the
row caps at advisory). A malformed record (a sha that resolves to nothing, a
red claim with no recorded failure) is a declared finding, never silently
dropped.

### Machine check — decision and receipts

**Carrier: `cli`** (decision D4, with receipts). The check is deterministic
and its inputs are per-run (the unit doc path), exactly the carrier class the
inventory's rule names — but its discriminative value depends on the
single-repo-leak census finding (#717): two or more E2/E3-shaped false greens
in the corpus prove the failure mode recurs in *this* project's own history,
which is what moves the row's recurrence to the migrate tier. At one observed
instance the row lands at `cli` with `judgment-needed` and the census's
re-trigger recorded; the graduation table decides the rest when the census
speaks. **Not a runner subcommand in this unit**: wiring a `main()` into
`RUNNER_COMMANDS` + `help.mjs` is the pattern (observed at
`packages/agentic-workflow/src/runner/runner-commands.mjs:101` for
`test-obligation-tags`, implemented in
`packages/agentic-workflow/src/test-obligation-tags/index.mjs` with `export
function main(argv, context)`), but it widens the shipped command surface to a
rule whose corpus evidence is one repo's ad-hoc practice — the graduation
route starts at the scripts/ carrier the root suite runs, and a runner
subcommand is the *next* unit's move if the census sustains it. (The issue's
shape sentence offered either; this is the recorded choice between them.)

**Verdict surface:** the check prints `DISCRIMINATED-AT <PASS|FAIL|DEGRADED>
— <reason>` naming the row; exit 0 pass, 1 fail, 2 usage — the same shape
`test-obligation-tags` emits (`process.exit(report.endsWith("verdict: PASS") ? 0
: 1)`, observed at `packages/agentic-workflow/src/test-obligation-tags/index.mjs:719`).
Every progress line goes to stderr (`docs/workflow/FEEDBACK.md`; IR12) —
stdout and the exit code stay the machine receipt.

### Stage 2 — orient (the claims, tiered)

| Claim | Tier | Cost of being wrong | Verdict |
|---|---|---|---|
| CV1: S5's admission rule is extendable prose | 0 provenance | low | confirmed — `skills/verification-contract/SKILL.md` §Every criterion… (INV-004) |
| CV2: the census proves the ad-hoc practice is thin | 0 provenance | low | confirmed — the grep receipt (INV-005) |
| CV3: the machine check's carrier class | 1 research | low (reversible: a row moves between carriers by editing the inventory) | decided at `cli` with the census re-trigger (D4) — the graduation rule's own arithmetic re-decides it when the census moves |
| CV4: the record's grammar | 0 provenance + owner ratification at the ask stage | medium (a frozen grammar is costly to re-cut) | proposed `discriminated-at: <red-sha>, restored green at <green-sha>`; asked below |
| CV5: obligations interplay — a `verified` obligation row whose validator was never discriminated caps at advisory | 0 provenance | low | confirmed — the `verification-contract` Validation ladder + LEDGERS row contract read together (INV-007) |
| CV6: consumers cite, never restate (IR11) | 0 provenance | low | confirmed — AGENTS.md Inviolable rules table (IR11 row) |

No tier-2 claim remains outside the ask stage: CV4 is the one question that
binds the contract's shape, and it goes to the owner below.

### Boundary closure (design)

- **Entities**: the unit doc (evidence carrier owner); the Evidence row / E
  line (the row the annotation lands on); the discrimination record (the
  annotation's value — two shas + red outcome); the validator (the command the
  row cites); the check (the script that classifies rows). Each names its role
  in the carrier it lives in.
- **Actors**: the lane's planner (freezes criteria), the executor (records
  runs), the reviewer (signs `verified`), the check (refuses), the owner
  (ratifies the grammar). No new actor is coined.
- **Accepted inputs**: an Evidence row or E line carrying the annotation with
  two resolvable shas; a red outcome recorded on the mutated run. **Rejected**:
  an annotation with one sha, an annotation whose red claim has no recorded
  failure, an annotation on a row no validator cites — each a declared finding.
- **Deferrals**: the #918 stage integration and the census-driven runner
  subcommand — both already recorded in `## Future`.

### The project headlight (issue #743)

`runner charter state --guide AGENTS.md --slots "Active objective,Standing requirements"`
answers `slot absent` for both slots — this guide's charter section predates
the slot mechanism and names its answers under its own headings (Objectives
layer, Verification-criteria catalogue) instead. Recorded as the degraded read
the rule orders (`charter: active-objective slot-absent`, `charter:
standing-requirements slot-absent`); the objective-alignment question is asked
anyway as Q4 (the owner's answer, never inferred), and the standing-requirements
duty is answered per-surface in `## Non-functional requirements` from the
request alone. Neither slot blocks the scope.

### Precondition closure

| Prerequisite | Outcome |
|---|---|
| The S5 carrier exists and is editable | exists — `skills/verification-contract/SKILL.md` (read this run) |
| The unit-doc template mirrors exist | exists — `docs/features/_TEMPLATE/SPEC.md`, `template/docs/features/_TEMPLATE/SPEC.md` |
| The inventory accepts a new row at the computed carrier | exists — `docs/workflow/GATE_INVENTORY.md` + `packages/agentic-workflow/src/prose-gate-inventory/index.mjs` (row shape read) |
| The single-repo-leak census exists to answer the recurrence question | exists — `runner single-repo-leaks` (subcommand table confirmed) |
| A red-first suite can land before the check exists | exists — `scripts/red-first.mjs` (AGENTS.md Verification) |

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

- P1 — Land the red-first suite for the machine check as its own commit: write
  `scripts/discriminated-at.test.mjs` against the grammar D5 froze (the record
  annotation, its three states, the malformed-record findings), commit it
  alone, and observe it failing on the missing module (`bun
  scripts/discriminated-at.test.mjs` exits 1, `Cannot find module
  '…/discriminated-at.mjs'`) — the implementation lands in P4, never here.
  (validator: `bun scripts/discriminated-at.test.mjs` exits 1 with the
  missing-module error at the red commit)
  (Implements: S1, S2)
  - Relevant files: scripts/discriminated-at.test.mjs
- P2 — Extend `skills/verification-contract/SKILL.md` with the two rules:
  surface-first beside the "no command, no claim" admission rule (internal-layer
  validators complement, never substitute), discriminated-at beside the
  freeze/receipt contract — the record grammar D5 ratified, the advisory cap,
  the three states' meaning. Keep budgets within `runner skill-context`'s
  ceiling. (validator: `runner skill-context verification-contract` exits 0
  within budget)
  (Implements: S1, S2)
  - Relevant files: skills/verification-contract/SKILL.md
- P3 — Name the record shape in the unit-doc grammar: both template mirrors'
  Evidence/Log sections carry the `discriminated-at:` annotation beside an
  Evidence row, beside an `E` line, and on an obligation validator column —
  one example, one negative (absent → advisory cap). No second ledger family.
  (validator: `rg -c "discriminated-at" docs/features/_TEMPLATE/SPEC.md`
  matches ≥ 1 plus `rg -c "discriminated-at"
template/docs/features/_TEMPLATE/SPEC.md` matches ≥ 1)
  (Implements: S2)
  - Relevant files: docs/features/_TEMPLATE/SPEC.md, template/docs/features/_TEMPLATE/SPEC.md
- P4 — Implement `scripts/discriminated-at.mjs` (the green commit after P1's
  red): it reads a unit doc's Evidence rows, `E` lines and obligation rows,
  classifies each AC-evidence row's discrimination state (recorded:
  verified-eligible; absent: advisory cap; malformed record: declared
  finding), and refuses per the rules. Register the gate row in
  `docs/workflow/GATE_INVENTORY.md` at the carrier D4 computed (`cli`,
  `judgment-needed`). Wire the consumers per AC5 (the lane references cite
  the owner, never restate).
  (validator: `bun scripts/discriminated-at.test.mjs` exits 0)
  (Implements: S1, S2)
  - Relevant files: scripts/discriminated-at.mjs, docs/workflow/GATE_INVENTORY.md, skills/unit-lane/references/DESIGN.md, skills/unit-lane/references/PLAN.md, skills/execute-phase/references/EVIDENCE.md
- P5 — Close-out: docs currency sweep (every README naming the evidence
  carrier gains the inventory row), the roadmap row settle, the review pack,
  the receipt stage.
  (validator: `node scripts/run-root-suite.mjs` exits 0)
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
TRIAGE — 919 (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs, release
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap, release: strong
Skipped: none
Budget: strong
relay: active (leg 1)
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
- **D7** — 2026-12-14, D5/D6 recorded from the owner's ask answers (decisions.md
  block): the inline grammar ratified, the objective alignment confirmed.
- **P1** — 2026-12-14, unit opened: pre-spec + unit doc + ledgers cut, triage
  pasted, the fused design/plan pass run, AC hash frozen · `168a034d8`,
  `298b3929e`, `1becd413f`, `3baf2c1f9` — next: the P1 red-first suite commit
  via `/execute-phase`.
- **E6** — 2026-12-14, `bun test scripts/discriminated-at.test.mjs` at the red
  commit `e87326a48` · exit 1 · `Cannot find module './discriminated-at.mjs'`
  (0 pass / 1 fail) — the suite landed alone, observed red on the missing
  module, and the implementation followed at `c1a6a5c08`.
  discriminated-at: e87326a48, restored green at c1a6a5c08 · red: exit 1, 0 pass / 1 fail
- **P2** — 2026-12-14, the red-first suite and the machine check: `spec`
  grammar, three states, the malformed cases; committed red at `e87326a48`.
- **P3** — 2026-12-14, the S5 carrier extended — `surface-first` beside the
  admission rule (internal-layer validators complement, never substitute) and
  `discriminated-at` as its own section (the one-line record, its three states,
  the advisory cap, the malformed findings) — plus the `discriminated-at@1`
  record grammar in both unit-doc template mirrors and the owner-citing
  pointers in the lane's design/plan and execute-phase's contract.
- **P4** — 2026-12-14, `scripts/discriminated-at.mjs` implemented (the green
  commit after P1's red) and registered in the gate inventory at carrier `cli`
  (`judgment-needed`, `safety 2 × recurrence 2`, `checkability 2`).
- **E7** — 2026-12-14, `bun test scripts/discriminated-at.test.mjs` · exit 0 ·
  14 pass / 0 fail; `node --test` the same 14 pass / 0 fail.
  discriminated-at: e87326a48, restored green at c1a6a5c08 · red: exit 1, 0 pass / 1 fail
- **E8** — 2026-12-14, the AC validators: `rg -c "surface-first"
  skills/verification-contract/SKILL.md` = 1; `rg -c "discriminated-at"` on the
  same file = 4 (AC1/AC2); `rg -c "discriminated-at"` on each unit-doc template
  mirror = 4 (AC3); `rg -l "discriminated-at" skills/` = 4 files, 3 citing the
  owner (AC5).
  discriminated-at: e87326a48, restored green at c1a6a5c08 · red: exit 1, 0 pass / 1 fail
- **G1** — 2026-12-14, `bun test scripts/prose-gate-inventory.test.mjs` · exit 0
  · 22 pass / 0 fail — the `discriminated-at` row resolves (file, token,
  surface, tier arithmetic, `rederive` pointer).
- **G2** — 2026-12-14, `runner skill-context` · exit 0 · `PASS context budgets:
  38 skills` — `verification-contract` at 2675 / 2800 (the first cut exceeded
  the ceiling by 44 and was tightened, never re-budgeted).
- **G3** — 2026-12-14, `runner phase-lint docs/features/919-ac-discriminated-at/SPEC.md`
  · exit 0 · `verdict PASS`, fingerprint
  `e3db06841c5a9fc23f448c7f0d4776deb7f0f2fc300450b2145f4871e2d08123` unchanged;
  `runner unit-doc 919-ac-discriminated-at validate` · `ok: true`.
- **G4** — 2026-12-14, `bun scripts/skill-lint.mjs` · exit 0 · 0 finding(s);
  `bun scripts/red-first.mjs` · exit 0 · 0 finding(s) (the pair is ordered).
- **D8** — 2026-12-14, the record grammar's canonical spelling is the lowercase
  token `surface-first` / `discriminated-at` the ACs and the inventory row
  spell, not the sentence-case heading form; the sections were renamed so a
  validator matches the token the rule is cited by.
- **E9** — 2026-12-14, the whole unit's gate: `bun scripts/local-gate.mjs
  --skip-network --jobs 4` · exit 0 · `local-gate: PASS — 18 step(s) in 531s`
  (root suite green, crate bun 1343 pass / 0 fail, budgets and docs projection
  green, `unit-lineage` LINEAGE OK with its 8 obligations declared).
  discriminated-at: e87326a48, restored green at c1a6a5c08 · red: exit 1, 0 pass / 1 fail
- **E10** — 2026-12-14, the check discriminating on a mixed fixture (AC4's own
  shape): `bun scripts/discriminated-at.mjs <doc>` · exit 1 ·
  `DISCRIMINATED-AT FAIL — 1 finding(s) · AC3:same-revision` — AC1's
  `present-with-red` and AC2's absent cap classify clean, and AC3's
  same-commit record is caught by name. The rule the unit ships is demonstrated
  on the unit's own carrier, not only asserted.
  discriminated-at: e87326a48, restored green at c1a6a5c08 · red: exit 1, 0 pass / 1 fail
- **E11** — 2026-12-14, the red commits' ordering: `bun scripts/red-first.mjs`
  · exit 0 · 0 finding(s) over the shipped history (`e87326a48` precedes
  `c1a6a5c08`, and the implementation commit adds no case line).
  discriminated-at: e87326a48, restored green at c1a6a5c08 · red: exit 1, 0 pass / 1 fail
- **E12** — 2026-12-14, the review's four blockers repaired (relay leg 3): the
  `E`-entry arm reads an entry's whole body (`52772e3ba` red, `42833f784`
  green), the unit doc's six AC-evidence rows carry the record, the D10
  pass/fail requirement is enforced (`652768295` red, `72d52c6a8` green), and
  the lane consumers cite the owner instead of restating it (`747c8150f`).
  `bun scripts/discriminated-at.mjs docs/features/919-ac-discriminated-at/SPEC.md`
  · exit 0 · `DISCRIMINATED-AT PASS — 6 row(s) · 6 present-with-red`; the
  obligation ledger classifies its 8.
  discriminated-at: 52772e3ba, restored green at 42833f784 · red: exit 1, 14 pass / 2 fail
- **E13** — 2026-12-14, the evolution-regression gate over the push range:
  `runner dimension-regression --base 7650eff66` · exit 0 · `base | 7650eff · 22
  dimensions`, `head | 22 dimensions · changed review surfaces 1` — the one
  changed review surface is `skills/product-audit/references/AUDIT_DIMENSIONS.md`
  (this unit's template-grammar citation), every one of the 22 dimension ids is
  published before and after with none added or dropped, so this line is the
  re-verification receipt the gate asks for. The same run before this line
  existed answered `evidence | none` and `verdict | refused`.
  discriminated-at: c70c55ff3c, restored green at 52b5b396f · red: exit 1, the
  gate answered `missing-reverification-evidence`
- **G5** — 2026-12-14, the whole gate at the repaired head:
  `bun scripts/local-gate.mjs --skip-network --jobs 4` · exit 0 ·
  `local-gate: PASS — 18 step(s) in 527s`; `bun scripts/red-first.mjs` · exit 0
  · 44 pairs, 0 findings; `runner phase-lint` PASS, fingerprint unchanged.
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

The execution phases P1–P4 are landed and their validators green. P5 — the
close-out: docs currency, the roadmap row's settle, the review pack and the
receipt stage — remains, then the coherence review, then the PR.

## References

- Issue [#919](https://github.com/gtrabanco/agentic-workflow/issues/919) — the
  request and its field data; closed by this unit's PR via `Closes #919`.
- Roadmap rows 268–269: #918 (`runner-staged-verification`, idea) and #919
  (`discriminated-at-ac-evidence`, idea) — the carriers converge; this unit
  declares the relationship and does not build #918's stage.
- `docs/workflow/GATE_INVENTORY.md` — the graduation rule that decides the
  machine check's carrier.
- `skills/verification-contract/SKILL.md` — S5's home; the rules extend it.
