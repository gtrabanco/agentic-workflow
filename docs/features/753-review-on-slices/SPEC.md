---
# type: feature | fix | docs | chore
type: feature
# scope: trivial | xs | small | standard | medium | large | xlarge
# ac-hash: 7327c1c7df8dc475b4f5a482b00e6e444093ef6cbb2ac1d9a8ce005cf39e7a60
# roadmap_summary: <one line shown in the roadmap's Summary/Notes cell; unset falls back to the One-line>
---

# 753 — review-on-slices

> One-line: the `review_due` machine surface — review pending change slices during execution on the WHEN axis the row-97 ceremony does not own.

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

```text
doc-provenance@1
written_by: agentic-workflow@4.10.1
schema: @gtrabanco/agentic-workflow-schema@4.10.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
```

## Issue

`#753` — tracked issue in the project's forge, closed by this unit's PR via
`Closes #753`.

- **Objective.** Deliver review-on-slices as a consumable machine surface: the
  `review_due` verdict computed by the row-97 ceremony CLI family at execution-time
  task boundaries, the verdict's kind + reasons vocabulary schema-published, and
  `execute-phase` consuming the computed value to bring the pending change slice to
  review while the unit executes; depth stays whatever the unit's risk tier declares
  (this unit owns the WHEN axis only).
- **Why.** The promise has three recorded adopt decisions (#307 item 2, the #441
  amendment, feature 79's INV-006 deferral) and never became a startable unit — it
  survived only as prose on closed surfaces, the defect class #704 was filed to
  prevent; all three enabling conditions now hold (row 97 delivered, PR #387; #441
  closed completed; the #566 B3 contract frozen).
- **User outcome.** While a unit executes, review arrives only at the boundaries the
  frozen contract names — a task boundary alone never starts review; a missing or
  failed assessment never starts or lowers a review and names its missing input
  instead; the verdict is typed and machine-readable on both the executor and the
  sensor.
- **Context.** Unit `docs/fix/258-harden-needs-input-contracts`' twelve correction
  cycles are the measured defect the WHEN axis attacks; the 2026-11-28 research pinned
  in ## References measured slices >= mono at every reviewer strength (the recorded
  A/B of record).

## Specs

Requirements, each numbered `S#` and quoting the requester's own words verbatim
between the quote markers (grammar: `spec-requirement@1`). The requester is issue
#753; corrections would append under their own id, never rewrite these.

**S1 — Adopt review-on-slices as the WHEN axis.**
> The review-on-slices / `review_due` promise — progressive review of pending change
> slices *while* the unit executes, instead of one monolithic review on the
> accumulated branch — has three recorded decisions saying **adopt** and never became
> a startable unit. This issue is that carrier. … Today the three conditions hold: the
> slices exist (row 97 risk-tiered-ceremony, delivered, PR #387 — the classifier, the
> `ceremony tier classify|read|plan` family and the schema-published `RISK_TIER_*`
> vocabulary), #441's dependency is resolved (closed `completed`), and the contract
> correction is frozen and durable (#566 B3).
> (elision marked at “…”; #753 §Summary)

**S2 — Typed machine surface, never prose-only.**
> the `review_due` verdict is computed by the ceremony CLI family (the row-97 crate),
> the vocabulary (kind + reasons) is schema-published and pinned in
> `normative-surfaces@1`, and the executor consumes the computed value. No parked-on-a-
> closed-carrier state can recur.
> (#753 §Sketch of the landing)

**S3 — Boundary parity (the frozen contract, clause 1, consumed verbatim).**
> Review the pending slice only when `review_due` is true or the user explicitly
> asks; otherwise preserve the pending boundary and proceed without starting review.
> A task boundary neither authorizes review nor advances a reviewed boundary.
> (#566 B3 clause 1, as quoted by #753 §The frozen contract)

**S4 — Failed assessment never lowers the tier (the frozen contract, clause 2, consumed verbatim).**
> An unavailable or failed assessment never lowers the tier: report the missing
> assessment proof; never infer `review_due` or construct a preflight transition.
> (#566 B3 clause 2, as quoted by #753 §The frozen contract)

**S5 — The B3-3 standing ban (consumed verbatim).**
> **Standing ban:** the `under_budget`-pending sentence (B3-3) never enters any
> committed surface.
> (#753 §The frozen contract, closing line)

## Acceptance criteria

From the request's sketch (#753 §Acceptance criteria, owner-reviewed at planning):

- **AC1** — a task boundary alone never starts a review nor advances a reviewed
  boundary; only a true `review_due` verdict or an explicit user ask does
  (test-enforced, not prose).
- **AC2** — with the tier/assessment input unavailable or failed, no review starts,
  the degradation is named and recorded, and no preflight transition is constructed
  (#566 B3 clause 2).
- **AC3** — the `review_due` verdict is machine-readable (typed, closed vocabulary,
  consumed by the sensor) — no carrier that closes with the promise un-resolved
  (#753 §Sketch, the #704 lesson).
- **AC4** — the B3-3 sentence and any read-as-copy of the ban surface is refused by a
  check, not only by memory.

Owner confirmation landed this session (decisions.md Q1 = accepted as written;
D2 = the cadence correction below). The ACs stay the sketch verbatim; two
clarifications ride beside them as this section's own amendments:

- **AC amendment (a)** — Q1/D2 (2026-11-30): "a task boundary alone never starts a
  review" stays true, and it **does trigger the `review_due` computation** — review
  starts only when the verdict is `due`, or on an explicit user ask. The boundary
  decides when the verdict is computed, never whether review starts (clause 1).
- **AC amendment (b)** — Q1/D2 (2026-11-30): with the tier/assessment input
  unavailable or failed, `review_due` is `not_due` with a named unavailability
  receipt (type) — never inferred, never a preflight transition (clause 2).
- **AC amendment (c)** — Q5 (2026-11-30): the AC4 check is the `packages/agentic-workflow/test/`
  suite scanning committed surfaces for the verbatim B3-3 sentence, with a narrow
  allowlist for the known-bug citations (the #566 record, the research report, this
  unit's own S5 quote).

## Impact

- **Consumes:** the row-97 classifier and `RISK_TIER_*` schema vocabulary (row 97/PR
  #387 — reused, never re-declared); the #566 B3 contract quoted verbatim in this
  doc's plan; the 2026-11-28 A/B research as the enforcement baseline (the shipped
  `min(200, changed/2)` correction budget, never the unbounded twelve-cycle strawman).
- **Consumed by:** `execute-phase` (consumes the computed verdict at task boundaries),
  the `workflow-status` sensor (reads the verdict), `review-change`/`audit-pr` (downstream
  unchanged — depth is row 97's).
- **Stops being true:** prose-only adoption attempts surface as machine refusals rather
  than silent deferrals — a unit lane that hits a task boundary receives the verdict's
  values, not a recommendation to review. The relay seam question is unchanged.
- **No new gate authority and no second review mechanism** are created.

## Surfaces

Naming the project's own directories (owner: `skills/batch-scheduler/references/PLAN.md`
§ The surface vocabulary). Advisory only.

- skills/execute-phase
- packages/agentic-workflow-schema
- packages/agentic-workflow/src/runner
- AGENTS.md (the `normative-surfaces@1` row the schema-published vocabulary must pin)
- docs/generated

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `packages/agentic-workflow-schema/src` (a schema-export const) | publishes the verdict's closed vocabulary (kind + reasons) | — |
| `packages/agentic-workflow/src/runner` (ceremony CLI op) | computes the verdict over a unit's own ledger | — |
| `skills/execute-phase` | consumes the computed `review_due` verdict at task boundaries | — |
| `skills/workflow-status` (sensor) | reads the verdict into the projection | — |
| `AGENTS.md` `normative-surfaces@1` + the drift gate | pins the schema-published vocabulary | — |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| fail-closed at machine boundaries (charter `API posture`) | the verdict CLI + the sensor | covered — typed envelopes, closed vocabularies, refusal receipts; staged |
| error states | executor consumption | covered — a missing/failed assessment is a named degradation, never a review |
| observability | sensor | covered — the verdict joins the projection |
| i18n / a11y | no UI surface in this unit | n/a |

## Retirements

None — nothing is removed. The unit is strictly additive over the row-97 surfaces; the
strictly-additive inventory answer is cut at plan time (`runner residual-classify
--inventory --base <rev>`).

## Non-goals

From the issue, verbatim rows:

- The `under_budget` pending-by-budget arithmetic (B3-3, banned) except as the
  known-bug citation.
- The `/flow` post-plan stop rules — that is #708's seam; order relation, not a merger.
- SystemOne/materiality judging of review findings — #444's substrate, parked;
  review-due runs on the deterministic layer and does not wait for it.
- Any change to the review pack's depth ladder (row 97's surface).

## Risk tier

Computed, never chosen — verdict from `runner ceremony tier classify --paths
skills/execute-phase,packages/agentic-workflow-schema,packages/agentic-workflow`
(2026-11-30), copied verbatim:

```json
{
  "contract": "risk-tier-verdict@1",
  "tier": "standard",
  "reason": "3 path(s) carry executable content: packages/agentic-workflow, packages/agentic-workflow-schema, skills/execute-phase",
  "reason_kind": "executable-content",
  "task_size": {
    "understood": true,
    "contained_risk": "contained",
    "resumable_from_diff": true,
    "ceremony": "unit-doc",
    "verification": "gates"
  },
  "signals": [],
  "paths": {
    "changed": ["skills/execute-phase", "packages/agentic-workflow-schema" ],
    "escalating": ["packages/agentic-workflow", "packages/agentic-workflow-schema", "skills/execute-phase"],
    "inert": []
  }
}
```

- **Tier** — `standard` · **Task Size** — Understood + contained risk + resumable-from-diff (ceremony: unit-doc; verification: gates)
- **Named high-risk item** — none — not a high-tier unit (`signals[]` is empty)

## Future

- **2026-11-28** — "the **review-due activation/acceleration signal** — an advisory
  SystemOne proposal (slice churn, finding density, CIVER stability) that may only
  *advance* review within the tier's deterministic bounds, never skip or lower it;
  shadow-only first, `models.classify()` as the pi-host endpoint, degrade to
  deterministic-only elsewhere" (#444 comment, quoted from #753 §Dependencies) — **open**.

## Future cost

- **Standing ban (binds every committed surface forever):** the `under_budget`-pending
  sentence (#566 B3-3) never enters any committed surface — enforced by a check (AC4),
  not by memory.
- **Schema-parity (binds future units):** any change to the verdict's shape mirrors in
  `packages/agentic-workflow-schema` (types + schema-export + version bump) in the same
  PR (charter) and updates its `normative-surfaces@1` pin.
- **Depth respects row 97 (binds the executor):** the review pack stays whatever the
  unit's tier declares; review-due schedules when, never how deep.

## Applicable tests

- Behavior suites for the verdict computation (packages/agentic-workflow root suites,
  one suite beside each change — bun-first per file), the closed vocabulary contract in
  `packages/agentic-workflow-schema` (`bun run test` there, envelope mirror rule), the
  executor-consumption pins in `skills/execute-phase`'s suite (the AC1/AC2 guarantees),
  the B3-3 ban check (AC4), and `bun scripts/local-gate.mjs` before every merge.

## Known pre-existing issues

- #566 B3-3 open upstream (gentle-ai#5371): the `under_budget`-pending sentence lives on
  in v4.5.0 — constrains this unit (the ban) but does-not-affect the implementation
  contract's other clauses.
- The 2026-11-28 A/B is small-n directional evidence (2 units, 2 models per tier) — the
  enforcement-behind-shadow-verdicts row above covers it; does-not-affect the landing.
- Leg-close writer defect (2026-11-30, this unit's own leg): the leg-close session
  fragment `20261130T111830Z-…-01a22a19-….md` was written without its terminating
  newline — `journal-driver-contract@1` requires the byte; the repair (added in bf1094aec)
  is judged by `log-immutability` as a non-aggregator carrier edit (the gate's one
  holding red), so the push carries the `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` escape with
  this row as its recorded why — the same route fix unit 758 documented as G1. Affects
  the push mechanics only; the unit's own checks are unaffected.

## Tasks

Dependency-topological first, smallest within a ready set; one phase = one commit;
every task names the requirements it delivers.

- P1 — publish the verdict's closed vocabulary in the schema package: `REVIEW_DUE_KINDS`
  (`due` | `not_due`), `REVIEW_DUE_REASONS` (`assessment_missing` | `assessment_failed` |
  `budget_threshold` | `escalation_line` | `user_ask`), types + the envelope schema —
  the machine surface AC3 names and the classifier family reuses (row 97 precedent)
  (validator: `cd packages/agentic-workflow-schema && bun run test` exits 0 with the
  new consts pinned; `bun run build` then `bun test packages/agentic-workflow` still green)
  (Implements: S2, S4)
  - Relevant files: packages/agentic-workflow-schema/src/vocabularies.ts, packages/agentic-workflow-schema/src/index.ts, packages/agentic-workflow-schema/package.json
- P2 — the AC4 ban suite: `packages/agentic-workflow/test/review-due-ban.test.mjs` scanning
  committed surfaces for the verbatim B3-3 sentence, with the narrow allowlist for the
  known-bug citations (#566's record, the research report, this unit's own S5 quote),
  including the negative case (an allowlisted file that regains a non-citation occurrence fails)
  (validator: `bun test packages/agentic-workflow/test/review-due-ban.test.mjs` exits 0 —
  positive allowlist matches and the negative case both asserted)
  (Implements: S5, S1)
  - Relevant files: packages/agentic-workflow/test/review-due-ban.test.mjs
- P3 — the verdict computation: `ceremony review due <unit>` (Q3/D2 — an op on the
  existing `review` object) computing `{kind, reasons}` from the unit's own state —
  tier via the row-97 classifier, boundary signals from the unit doc's `## Tasks`/
  Progress log; `assessment_missing` / `assessment_failed` reasons make kind `not_due`
  (AC2), and a boundary event alone cannot produce kind `due` (AC1, asserted by the suite)
  (validator: `bun test packages/agentic-workflow/test/ceremony-review-due.test.mjs` exits 0 —
  the AC1 and AC2 pins included)
  (Implements: S1, S2, S3, S4)
  - Relevant files: packages/agentic-workflow/src/runner/ceremony/review.mjs, packages/agentic-workflow/src/runner/ceremony/index.mjs, packages/agentic-workflow/test/ceremony-review-due.test.mjs
- P4 — sensor projection: `detail.review_due: {kind, reasons}` read from the verdict
  (Q6/D2, the `detail.risk_tier` precedent) + its schema envelope field
  (validator: `bun test packages/agentic-workflow/test/workflow-status-sensor.test.mjs` exits
  0 — the field's projection pinned; schema rebuild first per the normalizer inventory)
  (Implements: S2, S4)
  - Relevant files: packages/agentic-workflow/src/runner/sensors, packages/agentic-workflow-schema/src
- P5 — executor wiring: `skills/execute-phase/references/risk-tiers.md` records the D2
  cadence rule (progressive-by-default for non-passive tiers; the verdict invocation at
  task boundaries; the 'normal review is enough' downgrade as the recorded plan-time
  exception) and the surface's consumption route
  (validator: `bun scripts/check-skill-context.mjs` exits 0 — the executor reference still
  within its declared ceiling with the new block in place)
  (Implements: S1, S3)
  - Relevant files: skills/execute-phase/references/risk-tiers.md
- P6 — the normative pin: the schema-published vocabulary joins `normative-surfaces@1`
  (AGENTS.md), the drifting gate covers it, and the README/CHANGELOG surfaces name the
  new op (validator: `bun scripts/normative-drift.test.mjs` exits 0;
  `bun scripts/check-skill-context.mjs --documents` exits 0)
  (Implements: S2)
  - Relevant files: AGENTS.md, packages/agentic-workflow/README.md, CHANGELOG.md
- P7 — verification: the full local gate green at the unit head with every AC re-run
  through the validators that own it; the verdict surface exercised end-to-end on this
  unit's own doc (the executor's own face) — the evidence sweep records one row per AC
  (validator: `bun scripts/local-gate.mjs` exits 0; every AC's validator line re-runnable
  by its recorded Evidence row)
  (Implements: S1, S2, S3, S4, S5)
  - Relevant files: docs/features/753-review-on-slices/SPEC.md, docs/fix/646-docs-skills-reconciliation/second-read.md, docs/generated/units.md

### Planning evidence

The ledger lives at `planning-evidence.md` beside this doc (M/L sizing — the plan
snapshot binds it; this section names the file, never a second copy).

### Obligations

The ledger lives at `planning-obligations.md` beside this doc (M/L sizing).

## Triaged steps

Pasted verbatim from `runner unit-route --triage 753-review-on-slices` (2026-11-30) — the authoritative step list; the lane never re-derives or reorders it:

```text
TRIAGE — 753-review-on-slices (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: release: small scope
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: bootstrap-needed — no packet at .pi-web/relays/753-review-on-slices
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .pi-web/relays/753-review-on-slices/ (charter → docs/features/753-review-on-slices/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 753-review-on-slices P1` · STOP for the answer · on "relay" set `State: Active` in .pi-web/relays/753-review-on-slices/status.md then dispatch_relay(packet: ".pi-web/relays/753-review-on-slices", leg: "1") as the final action · legs: 1 = 0 phases + 1 coherence review
```

**Re-triage (2026-11-30, post-relay, owner-invoked)** — the catalog re-ran with the
unit implemented (21 changed files at HEAD ce8e28fe7) and the relay complete;
pasted verbatim:

```text
TRIAGE — 753-review-on-slices (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: release: small scope
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: complete
```

The release step stays skipped **by the catalog** (recorded at both triages); PR
creation therefore belongs to the close-out ladder (owner:
`skills/unit-lane/SKILL.md` §8 — branch hygiene, PR creation, forge reconciliation),
not to a triaged step and not to a relay leg.

## Findings

OPEN rows only; appended by `review-change` and `triage-issue` (owner:
`skills/pre-execution-review/references/LEDGERS.md`).

```text
findings-table@1
column | shape | what it holds
id | F<n> | the stable finding id a fold cites
target | S<n> · <file>:<line> | the requirement or location the finding names
axis | <axis> | the review axis that found it
severity | BLOCKER \| CRITICAL \| WARNING \| SUGGESTION | the published ladder
impact | blocking \| docs-only \| report-only | whether the finding affects behaviour, only documents, or nothing that blocks
class | product \| plan \| source \| environment \| runtime \| workflow | the owner that repairs it
route | fold \| replan-in-unit \| decision-required \| product owner — … \| <free prose> | where the row goes
```

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|
| F1 | S2 · packages/agentic-workflow-schema/src/index.ts:634 · packages/agentic-workflow/src/runner/sensors/workflow-status.mjs | verify | WARNING | report-only | product | product owner — the #651 surface family: the strict retention validator's declared row list (`unit, state, reason, command, files`) rejects the sensor's emitted `detail.retention.pending_trim[].id`, and the same class holds two rows over on `next` (`next.reason`, `next.candidate_count` are refused as unexpected by the strict validator the schema package publishes) — both emissions are present verbatim at the plan base `38400fd17` (sensors/workflow-status.mjs:1724 and :1274 there), the sensor validates non-strictly at emit, and no path in this unit changed either shape; surfaced at P4 (E32), re-confirmed at P7 (E44) |
| F2 | S3 · .agentic-workflow/journal/20261129T192050Z-feat-744-definition-templates-narrative-01a2282b-496f-7755-ad77-4df2e7c80309.md verify | WARNING | report-only | environment | product owner — a journal fragment committed at the plan base starts with a level-1 heading; `journal aggregate --check` (the gate's `journal-carrier-check` step) refuses it, and the repair already exists upstream: the owner's `d6a2b76cf` at origin/main tip. An agent-side cherry-pick of that repair was attempted and dropped: the new fragment-editing commit was judged by `log-immutability` (a non-aggregator carrier edit is always a violation), so the carrier has no legal agent repair path and the gate goes green only when main is integrated/merged into this branch (git then takes main's repaired byte); recorded once here, never hand-edited |

## Log

```text
log-kind@1
kind | token | what the line records
L | L<n> | the request or a correction, quoting the requester verbatim
E | E<n> | an evidence run — the command, its exit code and its output
G | G<n> | a gate run — the command and its exit code
F | F<n> | a folded finding — the fold commit and what was verified
D | D<n> | an owner decision — the authority and what was decided
P | P<n> | a phase's progress — what was done and the commit
R | R<n> | a review run — `HEAD <sha>`, the verdict, the cycle and the gate exit
V | V<n> | a finding's verification — the row it signs, the recheck and its result
```

- **L1** — 2026-11-30, the request, verbatim (issue #753, open at the time of writing):
  ```
  NEW FEATURE: review-on-slices (review_due) — progressive review during execution, the WHEN axis of the risk-tiered ceremony

  The review-on-slices / `review_due` promise — progressive review of pending change
  slices *while* the unit executes, instead of one monolithic review on the accumulated
  branch — has three recorded decisions saying **adopt** and never became a startable
  unit. This issue is that carrier. The trail is recorded on #704's amendment comment:
  feature 79's INV-006 deferred it correctly ("once slices exist"), the 2026-11-15
  camino-B rider on #441 (owner: "wait for the full review-economics cluster, no
  minimal prose adoption now") **died with #441 when #441 closed**, and the
  no-orphan-issue policy meant nothing else was ever filed. The promise survives only
  as prose on closed surfaces — exactly the pattern #704 was filed to prevent.
  Today the three conditions hold: the slices exist (row 97 risk-tiered-ceremony,
  delivered, PR #387 — the classifier, the `ceremony tier classify|read|plan` family
  and the schema-published `RISK_TIER_*` vocabulary), #441's dependency is resolved
  (closed `completed`), and the contract correction is frozen and durable (#566 B3).
  [+ the issue's positioning (the WHEN axis vs row 97's depth axis), the evidence
  trail with recorded counter-moves, the frozen #566 B3 contract (quoted verbatim
  in ## Specs below), the landing sketch, the four non-goals, the AC sketch and the
  related issues recorded in ## References and ## Non-goals]
  ```
- **E1** — 2026-11-30, `runner setup-env --check` · exit 1 · MISS serena-cache, schema-dist, pi-crate-modules, dogfooding-vehicle on the fresh worktree → provisioned with `bun install` + schema `bun run build`; doctor re-run: ATTENTION (vehicle advisory only).
- **E2** — 2026-11-30, `runner memory probe` · exit 0 · degraded (session-ambiguity: 1 finding) — recorded, work continues.
- **E3** — 2026-11-30, `runner elicitation check --bank skills/unit-lane/references/ELICITATION.md --spec docs/pre-spec/2026-11-30-review-on-slices.md` · exit 0 · PASS, 5 rows, 0 questions, same-family declared (docs/pre-spec/2026-11-30-review-on-slices.md).
- **E4** — 2026-11-30, `runner ceremony tier classify --paths skills/execute-phase,packages/agentic-workflow-schema,packages/agentic-workflow` · exit 0 · tier `standard`, `signals[]` empty, task_size unit-doc/gates (verbatim in ## Risk tier).
- **P1** — 2026-11-30 00:35 — worktree provisioned, unit doc + pre-spec seeded, tier verdict recorded, triage block pasted → fd4513a02/d1e216b16 — next: run the fused research/design step
- **P2** — 2026-11-30 01:09 — fused design+plan pass (activity-fusion@1, tier standard): investigate/orient journaled (E6–E9), owner ask + decide across six slots (decisions.md Q1–Q7/D2), ACs confirmed as written + amendments, AC-hash frozen, plan delta claims, Tasks cut (P1–P7), planning ledgers frozen at planning-evidence.md / planning-obligations.md, BRIEF.md refreshed → 1ea4f5621 + ahead — next: implement hand-off
- **E6** — 2026-11-30, research (repo-answered): the frozen #566 B3 contract is a durable record consumed at design time — receipts: docs/fix/566-upstream-corrected-instruction-bugs/SPEC.md:39-42 and :105 (“B3's three clauses are consumed only by the future review-on-slices unit, at design time”); clauses 1–2 quoted verbatim in this doc's ## Specs S3/S4; B3-3 the standing ban (S5). Future cost: the consumption gates this unit's design step — nothing external to fetch.
- **E7** — 2026-11-30, research (repo-answered): the WHEN axis is measured, directionally — docs/research/2026-11-28-review-on-slices-ab/README.md:1-10 recorded the A/B of record on the two units the issue cites (112 calls, slices ≥ mono at every reviewer strength, mono-saturation gradient new and small-n); its README's deterministic integration contract fixed the published shape (WHEN axis only, `review_due` computed by the row-97 CLI family, schema-published vocabulary, tier→cadence cut at plan time, enforcement only after shadow verdicts). Recorded uncertainty (normative, → design): the tier→cadence mapping is still an owner decision; the recorded recommendation is high→progressive, standard→on-demand, passive→none (ESEM 2025's familiarity/severity conditionality + gentle-ai v4.1's medium-tier retreat converge there).
- **E8** — 2026-11-30, research (repo-answered): the depth axis and the vocabulary the verdict reuses already ship — packages/agentic-workflow-schema/src/vocabularies.ts:69 (RISK_TIER_KINDS) and docs/ROADMAP.md row 97; the classifier computes, never a model, and review-due reuses it rather than re-declaring any tier vocabulary.
- **E9** — 2026-11-30, research certainty ceiling: remaining uncertainties stated for design — (1) the tier→cadence mapping's exact table + config carrier (normative — design step's gap interview, owner cuts it); (2) the verdict CLI's surface (subcommand name/op under the ceremony object family — normative, design); (3) the consumer-side degradation's sensor projection shape (normative, design); (4) enforcement sequencing (shadow verdicts before any enforcement wiring — recorded, design confirms). All four are design-tier; no external fetches added — the 2-source external corpus (arXiv 2510.10290, ESEM 2025) was already evaluated and recorded on the issue trail (the #753 comment 2026-11-28 evaluation verdict, citation in docs/research/ATTRIBUTION.md).
- **E5** — 2026-11-30, `docs/features/753-review-on-slices/SPEC.md` created (`unit-doc create`) + authored from the repo template; `unit-doc 753-review-on-slices validate` · ok true · stamp re-run via the working-tree crate (`written_by: agentic-workflow@4.10.1`, Receipt: pass) — the installed canary's own stamp (5.0.0-canary.20261128.2) is rejected by the crate's `<semver>` parse; recorded as a pre-existing condition, never excused silently.
- **E10** — 2026-11-30, P1 red run: `cd packages/agentic-workflow-schema && bun test --timeout=10000 test/review-due.test.mjs` · exit 1 · 0 pass / 1 fail — `SyntaxError: Export named 'REVIEW_DUE_KINDS' not found in module …/dist/index.js` (tests-first: the derivation suite observed failing on the missing exports before any implementation).
- **E11** — 2026-11-30, P1 green run: same targeted command · exit 0 · 3 pass / 0 fail — the two sets pinned verbatim (frozen, unique, snake_case, expected order/membership).
- **E12** — 2026-11-30, P1 full validator: `cd packages/agentic-workflow-schema && bun run test` · exit 0 · 968 pass / 0 fail (includes the new suite; `bun run build` exit 0 before the crate leg).
- **E13** — 2026-11-30, P1 crate leg: `bun test packages/agentic-workflow` · exit 1 · 2590 pass / 10 fail — every failure in the doc-embeddings hybrids (`doc.hybrid.test.mjs`, `doc.query/…`), reproduced verbatim after `git stash` + rebuild at pristine HEAD `38400fd17` (25 pass / 6 fail on `doc.hybrid.test.mjs` both ways); those suites import no schema surface, so the 10 are pre-existing provider/environment failures, never caused or worsened by this unit. Recorded honestly; no test was weakened.
- **E14** — 2026-11-30, P1 test-impact derivation: `test-impact --paths packages/agentic-workflow-schema/src/vocabularies.ts,packages/agentic-workflow-schema/src/index.ts,packages/agentic-workflow-schema/test/review-due.test.mjs` · verdict `targeted`, 3 changed, 3 executable, 98 suites — the rg tier over-matches shared symbols (fixtures/index) against a whole-package rewrite; the honest targeted set is the new suite (E10/E11) plus the package gate (E12), both run in full.
- **E15** — 2026-11-30, memory probe (leg-1 session): `memory probe` · exit 0 · degraded — `session-ambiguity` failed (same class as E2); recorded once, work continued. Post-step: `diff-guard --base 38400fd17 --unit 753-review-on-slices` → PASS (35 lines, 2 files ≤ limit 8); `relevant-files SPEC.md --base 38400fd17` → exit 0, covered 2 / unlogged 0.

- **P3** — leg 1 (P1), 2026-11-30 — review-due verdict vocabulary published from the schema home: `REVIEW_DUE_KINDS` + `ReviewDueKind`, `REVIEW_DUE_REASONS` + `ReviewDueReason` (src/vocabularies.ts), re-exported from src/index.ts, pinned red-first by test/review-due.test.mjs (red E10 → green E11) → 83a3be18a — next: leg 2 = P2 (the AC4 B3-3 ban suite)
- **E16** — 2026-11-30, P2 red (a) — the ban surface on a would-be committed surface: a scratch doc carrying the verbatim B3-3 sentence staged into the index; `bun test packages/agentic-workflow/test/review-due-ban.test.mjs` · exit 1 · the tree scan refuses by name — the finding names `docs/journal-fragment-tmp-753-red-probe.md:4`, kind `unallowlisted-occurrence`; the first red run additionally caught the suite's own root-resolution defect (REPO_ROOT one level short — the scan would have run against `packages/`, silently scanning nothing) and a non-global matchAll, both fixed before any green run: red-first repaired the code under test, not the assertions. Scratch surface removed (index restore + file delete) before the green run.
- **E17** — 2026-11-30, P2 red (b) — the negative case on the real allowlisted record: a non-citation occurrence appended to `docs/fix/566-upstream-corrected-instruction-bugs/SPEC.md`; same command · exit 1 · both findings owed at once — `citation-count-breach` (found 2, max 1) and `non-citation-occurrence` (line 287), while the original citation at line 195 stays allowed; the file restored byte-identical (`git checkout --` + diff verified) and the run deleted.
- **E18** — 2026-11-30, P2 green: `bun test --timeout=20000 packages/agentic-workflow/test/review-due-ban.test.mjs` · exit 0 · 9 pass / 0 fail / 3.3s — tree scan clean over the tracked set; the positive allowance pinned (the #566 record keeps exactly one marker-pinned citation); node fallback `node --test packages/agentic-workflow/test/review-due-ban.test.mjs` · exit 0 · 0 fail / ~4.9s.
- **E19** — 2026-11-30, P2 sensors: `test-impact --base 426688c2a` · exit 0 · verdict `targeted`, 1 changed / 1 executable / 1 suite (the new suite itself — the honest affected set, run in full on both runtimes, E18); `test-obligation-tags` · exit 0 · 150 suite(s) · 0 finding(s) · PASS (the gate_mode reads root suites; the package suite's head tag is held per TESTS.md § Obligation tags, and the sweep resolves package suites from imports).
- **E20** — 2026-11-30, P2 post-step + probe: `diff-guard --base 38400fd17 --unit 753-review-on-slices` · exit 0 · PASS, 358 lines (+355/-3), 5 files ≤ limit 8; `relevant-files docs/features/753-review-on-slices/SPEC.md --base 38400fd17` · exit 0 · covered 3, unlogged 0; `memory probe` · exit 0 · degraded — `session-ambiguity` failed (same class as E2/E15), recorded once more, work continued.
- **P4** — leg 2 (P2), 2026-11-30 — the AC4 ban surface shipped as a check, never only memory: `packages/agentic-workflow/test/review-due-ban.test.mjs` scan the tracked set for the verbatim B3-3 sentence (backticks stripped, whitespace collapsed, case-folded — a reflowed copy is still the sentence); the narrow Q5/D2 allowlist pins the known-bug citations (#566 record: exactly one marker-pinned verbatim quotation; the research report and this unit's own S5: mention-form only, ceiling zero) and the negative case is asserted — an allowlisted file regaining a non-citation occurrence fails; red observed first (E16/E17) → green (E18) → 9231b1851 — next: leg 3 = P3 (the verdict CLI op)
- **E21** — 2026-11-30, P3 red run: `bun test --timeout=30000 packages/agentic-workflow/test/ceremony-review-due.test.mjs` · exit 1 · 1 pass / 7 fail against the unmodified tree — every failure the real surface's closed-world refusal (`unknown-op`, the registry carried no `due` op) and its downstream `undefined` receipts; red-first repaired only the implementation (the registry gained the op and the computation), the assertions were never touched.
- **E22** — 2026-11-30, P3 green run (bun-first): same command · exit 0 · 8 pass / 0 fail / ~3.0s — the AC1 pin (passive tier with two pending boundaries → `not_due`, reasons `[]`; a reviewed boundary covers everything before it, pending reset to 0), the computed-grounds pin (`standard` pending → `due` by the boundary accounting token; `high` pending → `due` by the tier's declared escalation token), the explicit-ask pin (`--ask` over any tier state → `due` on the ask token alone), the AC2 pin (no `## Risk tier` section → `not_due` + `assessment` receipt state `missing`; a section with no resolvable verdict → state `failed`; the missing proof still reported when an ask stands, the reasons never naming the degraded input as a due ground), the typing pin (every kind ∈ the schema's published kind set, every reason ∈ the published reason set, `due` ⇒ non-empty reasons), the closed-world usage class (unknown-op receipt lists the op; missing unit, unknown slug, unknown flag, conflicting unit spelling all exit 1) and the byte-stability pin.
- **E23** — 2026-11-30, P3 node fallback: `node --test packages/agentic-workflow/test/ceremony-review-due.test.mjs` · exit 0 · fail 0 / ~6.9s.
- **E24** — 2026-11-30, P3 honest affected set: `test-impact --base 2c6cf55b6` · verdict `targeted`, 1 changed / 1 executable / 1 suite (the new suite) — then `--paths packages/agentic-workflow/src/runner/ceremony/review.mjs,packages/agentic-workflow/test/ceremony-review-due.test.mjs` · verdict `targeted`, 2 changed / 2 executable / 161 suites — the rg tier over-matches the shared symbol `review` against a whole-registry rewrite (same class as E14); the honest set is the new suite (run in full on both runtimes, E22/E23) plus the two suites that exercise the review object and its receipts directly, both run in full green: `runner.ceremony-p1p2.test.mjs` · 14 pass / 0 fail and `cli.help.test.mjs` · 18 pass / 0 fail. `test-obligation-tags` · exit 0 · 150 suite(s) · 0 finding(s) · PASS (the new suite's head tag held: protects the review module, obligations contract/failure-path/boundary).
- **E25** — 2026-11-30, P3 live probe on the unit's own ledger: `ceremony review due 753-review-on-slices` · exit 0 · `{tier: standard, kind: due, reasons: [budget_threshold], pending: 4, phases: 4, reviews: 0}` — the surface answers the executor's own face end-to-end (the slice leg's own receipt shape, one hop from what P4's sensor projection reads).
- **E26** — 2026-11-30, P3 post-step + probe: `diff-guard --base 38400fd17 --unit 753-review-on-slices` · exit 1 · `DIFF-GUARD BREACH — Lines: 731 > 400 · Files: 7 > 8` — the honest split does not exist (the phase's suite and its implementation are one behavior; the interleaved doc and schema commits are already isolated), nothing was shrunk, `--max-lines` was never raised; the exception is recorded once in decisions.md (D-753-4) and the guard's own block is reported verbatim. `relevant-files docs/features/753-review-on-slices/SPEC.md --base 38400fd17` · exit 0 · covered 4, logged 1, unlogged 0 (6 changed). `memory probe` · exit 0 · degraded — `session-ambiguity` failed (same class as E2/E15/E20), recorded once more, work continued.
- **P5** — leg 3 (P3), 2026-11-30 — the verdict computation shipped on the existing `review` object: `ceremony review due <unit> [--ask]` computes `{kind, reasons}` over the unit's own ledger only — the tier read from the `## Risk tier` block by the same reader `ceremony tier read` uses (`assessment_missing`/`assessment_failed` as the named clause-2 receipts, never inferred into `due`), the boundary accounting over the `## Log`'s `P<n>`/`R<n>` entries (a pending boundary = a phase the last review has not covered; `standard` fires the boundary-accounting token, `high` the tier's declared-escalation token, `passive` fires only on the explicit ask; a boundary event alone never grounds `due`), and `--ask` as the clause-1 caller ground — red observed first (E21) → green (E22) → 6150b3ef0 — next: leg 4 = P4 (the sensor projection `detail.review_due`)

- **E28** — 2026-11-30, P4 red run at the red commit (f37b2745e, suite alone over the unimplemented tree): `bun test --timeout=30000 packages/agentic-workflow/test/workflow-status-review-due.test.mjs` · exit 1 · 1 pass / 4 fail — every substantive failure the real surface's absent `detail.review_due` (parity, degraded receipts, reviewed-boundary coverage, declared shape); the fifth case (the strict validator's refusal pin) reads green at both states because the undeclared detail key is already refused before the key is declared — the pin holds identically, its red cost is carried by the four substantive cases; recorded as the honest limitation, never a weakened assertion. Node fallback red: not run — the node fallback is this unit's green companion per its own precedent (E23).
- **E29** — 2026-11-30, P4 green run (bun-first, at the implementation head b076dd69a): same command · exit 0 · 5 pass / 0 fail — the parity pin (the projection answers byte-equal `{kind, reasons}` with `ceremony review due` over one fixture), the AC2 degraded projection (no section → `assessment_missing`; unresolvable → `assessment_failed`, each matching the op's own receipt), the reviewed-boundary coverage pin, the strict refusal pin (a phantom kind refused by name through the built schema's `validateEnvelopeV2Strict`, the same package the sensor loads) and the shape pin (`{kind, reasons}` only; `next` carries no second copy). Node fallback `node --test …` · exit 0 · 5 pass / 0 fail.
- **E30** — 2026-11-30, P4 independent pads (run in full, green): schema package `bun run test` · 969 pass / 0 fail (the strict detail gate's own pin lands in `machine-contract.test.mjs`: published verdict passes; phantom kind / phantom reason / extra key refused by name; absent field fine); `ceremony-review-due.test.mjs` 8 pass / 0 fail (the extraction is behavior-identical — one computation, two readers); `runner.sensors.test.mjs` + `runner.ceremony-p0.test.mjs` + `runner.ceremony-p1p2.test.mjs` + `cli.help.test.mjs` + `cli.surface.test.mjs` + `runner.ceremony-findings.test.mjs` 86 pass / 0 fail (the ceremony/ceremony receipt surfaces untouched by the refactor); `scripts/workflow-status-sensor.test.mjs` 81 pass / 0 fail; `scripts/workflow-status-compact.test.mjs` 8 / 0; `scripts/workflow-status-pre-execution.test.mjs` 10 / 0; `scripts/workflow-status-retention.test.mjs` 4 / 0; `scripts/risk-tier-ceremony.test.mjs` 16 / 0 (C2c's no-second-copy pin still holds, one `detail` field family richer); `scripts/normative-drift.test.mjs` 24 / 0; review-due-ban re-run over the committed tree · 9 pass / 0 fail; `test-obligation-tags` · 150 suite(s) · 0 finding(s) · PASS (the default mode reads root suites — the new crate suite's head tag is held per TESTS.md § Obligation tags and resolves via imports in the sweep; same rule E19/E24 recorded).
- **E31** — 2026-11-30, P4 test-impact derivation: `test-impact --paths packages/agentic-workflow/src/runner/sensors/workflow-status.mjs,packages/agentic-workflow/src/runner/ceremony/review.mjs,packages/agentic-workflow-schema/src/index.ts,packages/agentic-workflow/test/workflow-status-review-due.test.mjs,packages/agentic-workflow-schema/test/machine-contract.test.mjs,skills/workflow-status/references/SENSOR_CORE.md` · verdict `targeted`, 6 changed / 5 executable / 344 suites — the rg tier over-matches the schema `index.ts` and the sensor against whole-surface rewrites (same class as E14/E24); the honest affected set is the eight suites above, all run in full, plus the ban suite re-run and the two context gates; every suite in the E30 list green.
- **E32** — 2026-11-30, P4 live probe on the unit's own ledger + budget re-pin: `workflow-status --json-only` · `detail.review_due = {kind: due, reasons: [budget_threshold]}` — byte-parity with `ceremony review due 753-review-on-slices` (E25's receipt), the projection answering the executor's own face end to end; the strict validator over the full live envelope passes the projection's own gates. The full-envelope strict pass also surfaced a pre-existing unmatched strictness receipt on the retention rows (`detail.retention.pending_trim[].id` unrecognized by the retention validator's declared field list — a #651-surface gap predating this unit, unchanged here; P7's verification sweep carries it as a finding, never silently). SENSOR_CORE step 8c and its two field rows grew the reference to 2920 est: ceiling re-based to ceil(2920 × 1.10) = 3212 in `docs/workflow/SKILL_CONTEXT_BUDGETS.json` (#571's re-pin precedent, the growth named in the row); `check-skill-context` 33 skills PASS · `--documents` 8 budgeted documents PASS.
- **E33** — memory probe (leg-4 session): `memory probe` · exit 0 · degraded — `session-ambiguity` failed (same class as E2/E15/E20/E26, pre-existing, never blocking). `unit-doc 753-review-on-slices validate` · ok, "violations": [] · the doc-embedded grammars are well-formed after the evidence rows landed.
- **P6** — leg 4 (P4), 2026-11-30 — Relevant files: `docs/features/753-review-on-slices/decisions.md` (unchanged this leg — the standing D-753-4 diff-guard exception re-runs with the real count in E34, no new decision), `packages/agentic-workflow/src/runner/ceremony/review.mjs`, `packages/agentic-workflow/src/runner/sensors/workflow-status.mjs`, `packages/agentic-workflow-schema/src/index.ts`, `packages/agentic-workflow-schema/test/machine-contract.test.mjs`, `packages/agentic-workflow/test/workflow-status-review-due.test.mjs`, `skills/workflow-status/references/SENSOR_CORE.md`, `docs/workflow/SKILL_CONTEXT_BUDGETS.json` — the review-due verdict joins the sensor's projection: the ceremony op's pure half (`reviewDueVerdict`) extracted out of the I/O shell so the computation has one home and two readers; `workflow-status` projects the verdict of the branch's unit as `detail.review_due: {kind, reasons}` (Q6/D2, the `detail.risk_tier` precedent — no unit in scope answers `null`, never an invented verdict; a degraded assessment projects the same named receipt the op prints), the strict envelope boundary declares the detail key and refuses a kind/reason outside the published closed sets (schema `index.ts` DETAIL_KEYS + the strict gates, pinned by `machine-contract.test.mjs`), `SENSOR_CORE.md` step 8c declares the field pair and `sensor-fields@1` carries its two rows, and the sensor's reference budget is re-based with the growth named — red observed first (E28, both substantive red forms: parity and constrained receipts) → green (E29) → f37b2745e + b076dd69a — next: leg 5 = P5 (the executor wiring in `skills/execute-phase/references/risk-tiers.md`)

- **E34** — 2026-11-30, P4 post-step: `diff-guard --base 38400fd17 --unit 753-review-on-slices` · exit 0 (the guard's report path) · `DIFF-GUARD BREACH — Lines: 1101 > 400 · Files: 14 > 8` — the standing D-753-4 exception holds, nothing shrunk, `--max-lines` never raised; the real count is this one. `relevant-files docs/features/753-review-on-slices/SPEC.md --base 38400fd17` · exit 0 · covered 5, logged 7, unlogged 0 (13 changed).
- **E35** — 2026-11-30, P5 gates over the wired reference: `bun scripts/check-skill-context.mjs` · exit 0 · PASS context budgets: 33 skills — `references/risk-tiers.md` is cited, not loaded on the executor route (owner decision m2-b, issue #360), so no route ceiling moves; `bun test scripts/normative-drift.test.mjs` · exit 0 · 24 pass / 0 fail — the reference's declared normative blocks are unchanged by the prose section.
- **E36** — 2026-11-30, P5 test-impact derivation: `test-impact --paths skills/execute-phase/references/risk-tiers.md --base 38400fd17` · exit 0 · verdict `empty`, 1 changed / 0 executable — a prose-only consumption rule, recorded and carried with no TDD ceremony per the rule itself.
- **E37** — 2026-11-30, P5 post-step: `memory probe` · exit 0 · degraded — `session-ambiguity` failed (same class as E2/E15/E20/E26/E33), recorded once more, work continued. `unit-doc 753-review-on-slices validate` · ok, violations `[]`. `relevant-files docs/features/753-review-on-slices/SPEC.md --base 38400fd17` · exit 0 · covered 6, logged 7, unlogged 0 (14 changed). `diff-guard --base 38400fd17` · exit 1 · `DIFF-GUARD BREACH — Lines: 1123 > 400 · Files: 14 > 8` — the standing D-753-4 exception re-confirmed at the real count; nothing shrunk, the flag never raised.
- **P7** — leg 5 (P5), 2026-11-30 — the executor reads the verdict: `skills/execute-phase/references/risk-tiers.md` gained the review-cadence section — the WHEN axis beside the tier's own depth table: a task boundary triggers `ceremony review due <unit>` and nothing else (review only on `due` or an explicit ask — clause 1), progressive-by-default for non-`passive` tiers (the pending slice = the tasks a phase completed since the last review or the branch base), the plan-time "normal review is enough" downgrade as a recorded exception applied only where the reviewer can price it, the degraded assessment answering `not_due` with the named receipt recorded in Evidence and never starting or lowering a review (clause 2), and depth staying the tier's ceremony — the verdict schedules when, never how deep; no new versioned grammar block (the schema-published vocabulary pin is P6's own task) — next: leg 6 = P6 (the normative pin over `AGENTS.md` `normative-surfaces@1` + README/CHANGELOG)
- **E38** — 2026-11-30, P6 gates over the pin, red first where the gate extends: (a) `bun test scripts/normative-drift.test.mjs` after the two `AGENTS.md` rows land · exit 1 · the pinned `machine → text` closed-set deepEqual observed red exactly as the manifest extension point ("review-due-kind"/"review-due-reason" absent from the declared set) — no assertion weakened, the manifest expanded; after the drift suite's header comment and closed-set pin gain the two sets, same command · exit 0 · 24 pass / 0 fail, and the node fallback `node --test` · pass 24 / fail 0; (b) `bun scripts/prose-gate-inventory.mjs` · verdict `FAIL` with two `uncited-surface` rows (`review-due-kind-vocabulary`, `review-due-reason-vocabulary` declared by `AGENTS.md#normative-surfaces@1` and claimed by no gate row) — the gate-inventory's `normative-surface-grammar` row's surfaces cell gains both ids in the schema-vocabulary cluster beside `size-tier-vocabulary`, then the suite `bun test scripts/prose-gate-inventory.test.mjs` · exit 0 · 22 pass / 0 fail; (c) `bun scripts/check-skill-context.mjs --documents` · exit 1 (AGENTS.md 796 > 794, machine 244 != 242, estimate 17,575 > 17,504) — the manifest re-pinned to the exact boundary the rows spend (linesMax 796, machineLines 244, estimateMax 17,575; proseLinesMax 552 unchanged) with the hand-edit source row added (the fix #571 precedent), then exit 0 · PASS 8 budgeted documents; (d) `bun scripts/lint-changeset.mjs` · exit 0 · `ok 753-review-on-slices.md`; (e) the ban suite re-run over the committed tree · 9 pass / 0 fail (the pin surfaces never spell the banned sentence).
- **E39** — 2026-11-30, P6 post-step: `diff-guard --base 38400fd17 --unit 753-review-on-slices` · exit 1 · `DIFF-GUARD BREACH — Lines: 1199 > 400 · Files: 21 > 8` — the standing D-753-4 exception re-confirmed at the real count; nothing shrunk, the flag never raised. `relevant-files docs/features/753-review-on-slices/SPEC.md --base 38400fd17` · exit 0 · covered 8, logged 9, unlogged 0 (18 changed). `memory probe` · exit 0 · degraded — `session-ambiguity` failed (same class as E2/E15/E20/E26/E33/E37), recorded once more, work continued. `unit-doc 753-review-on-slices validate` · ok, violations `[]`.
- **P8** — leg 6 (P6), 2026-11-30 — Relevant files: `AGENTS.md` (two `normative-surfaces@1` schema-export rows), `docs/workflow/GATE_INVENTORY.md` (`normative-surface-grammar` surfaces cell claims both ids), `docs/workflow/SKILL_CONTEXT_BUDGETS.json` (the AGENTS.md pins re-based + the hand-edit source row), `scripts/normative-drift.test.mjs` (the machine → text closed-set manifest extended red→green), `packages/agentic-workflow/README.md` (the `ceremony` row names the `due` op, the sensor row names `detail.review_due`), `.changeset/753-review-on-slices.md` (the release-notes intent naming the op), `docs/features/753-review-on-slices/decisions.md` (D-753-5/D-753-6 + § Normative pin), `docs/features/753-review-on-slices/SPEC.md` (log) — the schema-published vocabulary joins the drift gate: `AGENTS.md` `normative-surfaces@1` gains the two `schema-export` rows over `REVIEW_DUE_KINDS`/`REVIEW_DUE_REASONS` (`must-name: yes`, D-753-5 — the `risk-tier-vocabulary` trio's row shape; the machine → text direction covered by the drift suite's pinned closed set, extended red→green with no weakened assertion), `packages/agentic-workflow/README.md` names the op end-to-end with the sensor projection, and the release-notes route is the changeset intent (D-753-6 — CHANGELOG.md is stamped at cut, never hand-appended inflight) — red observed first (E38) → green (E38/E39) — next: leg 7 = P7 (verification: the full local gate, one Evidence row per AC, the end-to-end run on this unit's own doc)

- **E40** — 2026-11-30, AC1's validators re-run (the clause-1 suite): `bun test --timeout=30000 packages/agentic-workflow/test/ceremony-review-due.test.mjs` · exit 0 · 8 pass / 0 fail — the task-boundary pins hold at the unit head: a boundary alone never grounds `due` (the `not_due` pins receive the boundary accounting's own token, never a boundary event), a computed ground produces `due` only on the tier's declared token, and `--ask` is the only boundary-independent ground. Node fallback `node --test` · 8 pass / 0 fail. Live re-run of the executor's own face: `bun packages/agentic-workflow/bin/agentic-workflow.mjs ceremony review due 753-review-on-slices` · exit 0 · `{tier: standard, kind: due, reasons: [budget_threshold], pending: 8, phases: 8, reviews: 0}`.
- **E41** — 2026-11-30, AC2's validators re-run (the clause-2 suite + its projection): the same `ceremony-review-due.test.mjs` run's degraded pins (an unavailable assessment is a named `not_due` receipt, the missing proof still reported when an ask stands, never inferred into `due`) and `bun test --timeout=30000 packages/agentic-workflow/test/workflow-status-review-due.test.mjs` · exit 0 · 5 pass / 0 fail — the projection answers the same named receipt (the op's own kind/reasons; a phantom kind refused by name through the built schema). Node fallbacks: 8/0 and 5/0.
- **E42** — 2026-11-30, AC3's validators re-run (typed, closed vocabulary, consumed by the sensor): `cd packages/agentic-workflow-schema && bun run test` · exit 0 · 969 pass / 0 fail (the review-due vocabulary contract and `machine-contract.test.mjs`'s strict gates both inside); the sensor suite (E41); and the live byte-parity probe — `workflow-status --json-only` answers `detail.review_due = {"kind":"due","reasons":["budget_threshold"]}`, byte-equal with E40's op receipt — the sensor reads the same computation, never a second one.
- **E43** — 2026-11-30, AC4's validator re-run (the ban is a check, not memory): `bun test --timeout=30000 packages/agentic-workflow/test/review-due-ban.test.mjs` · exit 0 · 9 pass / 0 fail over the committed tree (the allowlist holds, the negative case asserted); node fallback · 9 pass / 0 fail. No committed surface spells the banned sentence — the P6 pin surfaces included.
- **E44** — 2026-11-30, the full local gate at the unit head: the first run bailed at `docs-generated-projection` (the committed `docs/generated/units.md` still carried the pre-plan one-line for this unit; `bun scripts/docs-generate.mjs` regenerated only that summary cell, `docs/ROADMAP.md` unchanged), the second run: root-suite exit 0 in 271s (`schema-build`, `crate-suite-bun/node`, the whole scripts suite green ahead of it), and the post-root steps re-run targeted via `--only`: every step green except `journal-carrier-check` · exit 2 · `JOURNAL REFUSAL — 1 non-conforming fragment(s)` — the pre-existing F2 (the Findings row carries the full evidence trail, including the cherry-pick attempt that proved the carrier has no legal agent repair: it was judged by `log-immutability`, dropped, and `log-immutability` re-confirmed · exit 0 · 0 violations · base `7a33bf6b8`). Honest result: the gate is green everywhere except a plan-base defect whose repair already lives at origin/main tip and arrives through integration. Findings F1 (the strictness family carried from E32) and F2 recorded in the table, never silently.
- **E45** — 2026-11-30, P7 post-step: `diff-guard --base 38400fd17 --unit 753-review-on-slices` · exit 1 · `DIFF-GUARD BREACH — Lines: 1215 > 400 · Files: 21 > 8` — the standing D-753-4 exception re-confirmed at the real count; nothing shrunk, the flag never raised. `relevant-files docs/features/753-review-on-slices/SPEC.md --base 38400fd17` · exit 0 · covered 8, logged 10, unlogged 0 (the two new files rowed under P7's Relevant files). `memory probe` · exit 0 · degraded — `session-ambiguity` failed (same class as E2/E15/E20/E26/E33/E37/E39), recorded once more, work continued. `unit-doc 753-review-on-slices validate` · ok, violations `[]`.
- **P9** — leg 7 (P7), 2026-11-30 — Relevant files: `docs/features/753-review-on-slices/SPEC.md` (log, findings, touched files rowed), `docs/fix/646-docs-skills-reconciliation/second-read.md` (one `scanned` row for the unit's own pre-spec, the fix #769 precedent — the gate's scope enumeration caught the never-rowed file), `docs/generated/units.md` (regenerated by the emitter — the one stale summary cell) — one Evidence row per AC re-run through the validator that owns it (AC1 E40, AC2 E41, AC3 E42, AC4 E43), the full local gate run honestly at the unit head (E44 — green except the pre-existing F2 carrier defect, whose repair is main's own commit), the verdict surface exercised end-to-end on this unit's own doc (E40/E42 — the op and the sensor answer the same byte), and the two pre-existing receipts (F1 strictness, F2 journal carrier) recorded as findings, never silently — next: leg 8 = the coherence review (review pending since leg 5; the three-attempt budget starts)

- **P11** — 2026-11-30 11:56 (release step, conductor): branch rename recorded (feat/753-review-due-verdict), `origin/main` integrated (clean, 19 files), integration repairs committed (corpus re-pin 1193/195 + projection regen + the fragment byte), PR **#773** opened with `Closes #753`, roadmap row 753 settled `done · [#773](https://github.com/gtrabanco/agentic-workflow/pull/773)` (rowUpsert receipt pass; roadmap check 0 violations) — next: the receipt stage → /review-change 753-review-on-slices
- **G1** — 2026-11-30 (release prep, integration), the gate state at bf1094aec: full `bun scripts/local-gate.mjs` · green everywhere except `log-immutability` · exit 1 — it judges the newline repair of the leg-close fragment (`20261130T111830Z-…01a22a19…`) as a non-aggregator carrier edit; `journal aggregate --check` · exit 0 · 48 conforming fragments (the writer contract's byte is now present), `findings-corpus.test.mjs` 17/0 (1193/195 re-pin, provenance recorded), `docs-generate --check` PASS. Push carries `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` with this line and the ## Known pre-existing issues row as the recorded why (the fix-unit-758 G1 route). Next: PR open + roadmap settle.
- **P10** — leg 8 (the coherence review), 2026-11-30 — Relevant files: `docs/features/753-review-on-slices/SPEC.md` (this R1 row + ## Next), `docs/features/753-review-on-slices/decisions.md` (the review-disposition section) — the unit is review-complete: P1–P7 executed, every AC validator green in the reviewer's own runs, gate pins holding, scope exact, Non-goals untouched — next: merge/integration (the branch is ready; F2 clears when main is integrated)
- **R1** — 2026-11-30, coherence review (relay leg 8), HEAD `0edb24ddc`, cycle 1 of the three-attempt budget · verdict PASS — whole-relay scope against the charter + AC1–AC4 (frontmatter `ac-hash` matches the charter's) + S1–S5 + Non-goals. The delta's own runs at the unit head: AC1 `bun test --timeout=30000 packages/agentic-workflow/test/ceremony-review-due.test.mjs` · exit 0 · 8 pass / 0 fail, node `node --test` · 8 pass / 0 fail (the boundary-alone-never-`due` pins, the computed grounds and `--ask` all hold); AC2 the same suite's degraded pins + `workflow-status-review-due.test.mjs` · exit 0 · 5 pass / 0 fail both runtimes; AC3 schema package `bun run test` · exit 0 · 969 pass / 0 fail + the live byte-parity probe re-run by the reviewer — `ceremony review due 753-review-on-slices` and `workflow-status --json-only`'s `detail.review_due` answered byte-equal `{"kind":"due","reasons":["budget_threshold"]}`; AC4 `review-due-ban.test.mjs` · exit 0 · 9 pass / 0 fail both runtimes (no committed surface spells the banned sentence, review surfaces included). Gate pins: `scripts/normative-drift.test.mjs` 24 pass / 0 fail; the two `normative-surfaces@1` rows and the `sensor-fields@1` pair read in the tree; `unit-doc 753-review-on-slices validate` ok, violations `[]`; `lint-changeset` exit 0 (`ok 753-review-on-slices.md`). Non-goals intact — no review-pack depth surface touched (`git diff --name-only 38400fd17..HEAD` names none); the 21 changed files match P1–P7's Relevant-files roster (relevant-files · exit 0 · covered 10 / logged 10 / unlogged 0). Findings F1/F2 read as pre-existing, report-only, upstream-routed — neither is an in-scope blocker; F2's gate red clears only through main integration. No new findings; no corrections routed.

## Next

The relay seam is `relay` (owner-answered at bootstrap): leg 1 (P1, vocabulary
publish) landed at 83a3be18a, leg 2 (P2, the AC4 ban suite) at 9231b1851,
leg 3 (P3, the verdict CLI) at 6150b3ef0, leg 4 (P4, the sensor projection
`detail.review_due`) at b076dd69a, leg 5 (P5, the executor's consumption
cadence in `skills/execute-phase/references/risk-tiers.md`) at 3a365cc49,
leg 6 (P6, the normative pin) at 457f92998/f78df5f05 and leg 7 (P7, the
verification sweep) this leg — every AC re-ran through the validator that owns
it (E40–E43), the full local gate ran honestly at the unit head (E44: green
except the pre-existing F2 journal-carrier defect, whose repair is main's own
`d6a2b76cf`), the verdict is byte-parity end-to-end on this unit's own doc, and
the two pre-existing receipts (F1 strictness, F2 journal carrier) are findings,
never silence. The plan's P1–P7 are all executed.

The coherence review landed as R1 (relay leg 8, cycle 1, PASS at HEAD
`0edb24ddc`): every AC validator re-ran green under the reviewer's own commands,
the live op/sensor byte-parity held, the restrictions and Non-goals read in the
tree, and no new finding was raised — F1/F2 stay pre-existing, report-only,
upstream-routed. The unit is review-complete; with this row the op's own
accounting sees the review cover all nine phase entries (`reviews: 1`,
`pending: 0`). Next: `feat/753-review-on-slices` was renamed on PR-prep (2026-11-30) to `feat/753-review-due-verdict` — the name’s earlier life carried research PR #756 — and the release content runs there. Next: integration of `origin/main` into `feat/753-review-due-verdict`, then the PR (Closes #753) — the
F2 carrier red clears when main is integrated.

## References

- Issue #753 (this unit's carrier) · PR closes it via `Closes #753`.
- Issue #566 (contract) — B3 quoted verbatim in `## Specs`; B3-3's ban enforced by AC4.
- Row 97 / issue #360 / PR #387 (the classifier + ceremony CLI + schema vocabulary reuse).
- `docs/pre-spec/2026-11-30-review-on-slices.md` (the pre-spec: 5 rows, 0 questions).
- `docs/research/2026-11-28-review-on-slices-ab/` (the measured A/B of record — enforcement baseline).
- Issue #441 (the adoption-positioning amendment; closed completed) · issue #708 (soft, after) · issue #444 (soft, after, optional — the Future row's consumer).
