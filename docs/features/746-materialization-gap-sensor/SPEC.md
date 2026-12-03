---
# Uncomment and set the keys the unit needs; until type/scope are set, the readers fall back to the folder
# (type) and to the requirement count (scope).
# type: feature | fix | docs | chore
# scope: trivial | xs | small | standard | medium | large | xlarge
ac-hash: 967984b322c569e600d1585078b4533b5c0bd2489d73222e1851d888c3f5a602

type: feature
scope: small
roadmap_summary: Issue [#746](https://github.com/gtrabanco/agentic-workflow/issues/746) (M): materialization-gap sensor in product-audit + design-step skill emission — routine→skill and convention→carrier candidates, routed by the finding machinery
---

# 746 — materialization-gap-sensor

> One-line: a new `product-audit` dimension flags unmaterialized written conventions and repeated hand-run procedures as convertible candidates (exact-or-skip, routed by the finding machinery), and the design step emits integration contracts as target-authored skill drafts instead of prose promises.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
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

## Issue

`#746` — tracked issue in the project's forge, closed by this unit's PR via
`Closes #746`.

- **Objective.** One **materialization-gap sensor** as a new `product-audit`
  dimension, with two signal cameras over the same corpus, and one
  **design-step emission rule** in the lane — no new shipped skill, no lane
  machinery.
- **Why.** The product installs no skills on targets (verified 2026-11-27 over
  `lazylan`, `sosfelinosbasti`, `webs`, `bingo-ev`): the skills that work in
  targets are the ones the target writes for itself, so the product's job is to
  make that authoring happen at the right moment. The routine→skill conversion
  has no owner in the workflow today — no `AUDIT_DIMENSIONS.md` dimension names
  skill candidates nor unmaterialized conventions (verified in the issue), and
  lazylan's `recipe-author` (36 lines, procedure-only, schema validation, push
  back, escalate to ADR) was written by hand because nothing reminded the lane.
  The design step does coin prose promises for integration contracts; a prose
  promise no later session loads is the observed leak.
- **User outcome.** A target project's audit surfaces the procedures the
  project executes by hand more than once and the written conventions no
  carrier checks — as candidates the lane, never the sensor, materializes —
  and a lane unit ships its integration contract as a target-authored skill
  draft at the moment the contract is designed, so the next unit loads it.
- **Context.** Upstream concept verified against its own history:
  [CodelyTV/agent-harness `/deterministify`](https://github.com/CodelyTV/agent-harness/blob/main/.agents/skills/deterministify/SKILL.md)
  (born 2026-11-17) — statement as the unit, written-vs-mined
  evidence, the mechanism ladder, the only-shrinks baseline, one ask with cards.
  Its churn teaches the negative half: the per-mode alias skills lived 3 days
  ([issue #11](https://github.com/CodelyTV/agent-harness/issues/11)) — the
  conversion here is a sensor + the lane, never a new executor skill.

  Literature the design must cite: Sadowski et al., *Lessons from Building
  Static Analysis Tools at Google* (CACM 2018) — **exact-or-skip** is the
  admission criterion, not a preference; Anthropic's guidance — prose is
  advisory, deterministic carriers are not; Distefano 2019 (diff-time 70% fix
  rate vs batch 0%) governs where candidates must land, not how they are found.

## Specs

Requirements, each numbered `S#` and quoting the requester's own words verbatim
between the quote markers. Cut one requirement per distinct ask, in the order the
request states them. **A later correction is appended under its own id**
(`S1a`, `S2a`, …) and never rewrites the id it corrects — that is what makes the
change diffable: a correction moves one line, everything else stays put.

**S1 — one materialization-gap dimension, two signal cameras, one emission rule.**
> One **materialization-gap sensor** as a new `product-audit` dimension, with two signal cameras over the same corpus, and one **design-step emission rule** in the lane — no new shipped skill, no lane machinery

**S2 — camera 1: routine→skill candidates.**
> **Sensor — routine→skill**: over the journal corpus (`docs/LOGS.md` + `.agentic-workflow/journal/`), session metrics and project docs, detect **procedures the project executes by hand more than once** (documented or observed in ≥2 log/journal occurrences) and flag them as *convertible-to-skill* candidates — the target's next authored skill, shaped per `docs/workflow/SKILL_AUTHORING.md`, not a product skill.

**S3 — camera 2: convention→carrier candidates.**
> **Sensor — convention→carrier** (the deterministify essence, absorbed): written conventions (AGENTS.md, docs) whose statement code could check exactly but no carrier does, and mined competing patterns (one job done two ways) proposed with the current way confirmed — routed the same way, materialized by the lane, never inline by the sensor.

**S4 — design-step emission rule.**
> **Design-step emission rule**: when a unit's design exposes a contract other future units must follow (how to integrate: registry entries, internal APIs, consumption examples), the design step **writes it as a target-authored skill draft instead of a prose promise in the unit doc** — the prose promise that no later session loads is the observed leak.

**S5 — routing per the finding machinery.**
> Routing per `finding-route@1`: forge-backed target → **issues** (the `delivery-condition@1` grammar; `## Dependencies` + native `blocked-by` when applicable); non-forge target → `docs/features/` or `docs/fix/` + the `docs/ROADMAP.md` row.

**S6 — admission is exact-or-skip.**
> **Exact-or-skip (adopted verbatim)**: a candidate without two independent evidence pointers is a `skipped` row with its reason, never a guess (Sadowski 2018).

The grammar the machine reads (`spec-requirement@1`): one `**S# — title.**` line
per requirement, followed by a `>` blockquote carrying the requester's words. A
correction is its own line with its own id (`S1a`) — never a rewrite of the line
it corrects.

```text
spec-requirement@1
kind | shape | what it orders
requirement | **S<n>[a-z]? — <title>.** | one requirement; the id is what a task links and a finding cites
quote | > <the requester's words, verbatim> | the requirement's own text, unedited apart from a marked elision
correction | **S<n><letter> — <title>.** | an appended amendment to requirement S<n>; never an edit of it
```

## Acceptance criteria

From the request's acceptance criteria (#746 §Acceptance criteria —
owner-authored, consumed verbatim; numbering added for task links, none
invented):

- **A1 — the three evidence classes or an honest none.** The dimension
  produces, on a real target run, at least the three evidence classes
  (repeated procedure, unmaterialized written statement, competing pattern) or
  records `none — <why>` per class; a candidate carries both pointers or is
  skipped with a reason.
- **A2 — both routing paths verified.** Forge-backed entries land as issues
  with `## Dependencies` (and native `blocked-by` where the dependency exists);
  non-forge entries land in the docs folders + ROADMAP row; both paths verified
  in the audit dry-run.
- **A3 — no integration-promise prose; the miss classified.** The design step
  writes no integration-promise prose that a skill draft could have carried;
  `review-implementation` classifies the miss.
- **A4 — no product skill surface growth; budgets green.** `count:user-facing`
  and every `rendered-facts` counter unchanged; budgets green under both
  runtimes.

## Impact

What the change touches beyond its own files:

- **Consumers of this unit's deliverables.** `product-audit` runs gain one
  dimension row; its candidate findings consume `finding-route@1` and the
  deleted/skipped vocabulary of `CLASSIFY.md` unchanged — no second finding
  vocabulary is created. Lane design steps gain the emission rule's
  obligation; `review-implementation` gains the classification note.
- **What this unit consumes.** `journal-corpus@1` (the corpus producer,
  receipt-quoted per the pre-pass rule), `finding-route@1` (routing),
  `SKILL_AUTHORING.md` (the shape), the delivery-condition issue grammar and
  (#704) the forge `blocked-by` discipline — cited, never restated (IR11).
- **What stops being true when the change lands.** No tree prose claims "no
  dimension names skill candidates" after the change; the state
  "written conventions nobody materializes" being undiscoverable is replaced
  by a declared sweep. Any integrations prose elsewhere naming the
  design step's promise shape gains no contradiction.
- **Real-target-run note.** AC1's demonstration class runs on a real target —
  on this repository the audit run is the dry-run AC2 names, recorded as
  Evidence; the target-run demonstration is exercised in the
  dry-run's corpus (this repo's own journal + docs) with its `none — <why>`
  classes recorded where the corpus answers none.

## Surfaces

- `skills/product-audit`
- `skills/product-audit/references`
- `skills/unit-lane/references`
- `skills/review-implementation/references`
- `packages/agentic-workflow-schema`
- `docs/features`
- `docs/ROADMAP.md`
- `.changeset`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `product-audit` dimension run | the new dimension registered in the dimension table, sweep + receipt grammar beside it, routed like every finding | delivered — `skills/product-audit/references/AUDIT_DIMENSIONS.md`: the `Materialization-gap` dimension row + the `## Materialization-gap sweep (pass-only-if)` block (leg 2) |
| `finding-route@1` routing | candidate rows hand off through the existing grammar (forge-backed → issue w/ `## Dependencies` + native `blocked-by`; non-forge → docs folder + ROADMAP row) | delivered — the sweep block's `Routes` subsection names the hand-off at both destinations; no second routing grammar (leg 3) |
| `unit-lane` design step | the emission rule lands in `DESIGN.md` (or records the named `internal` APIs when the skill draft is deferred by the owner) | delivered — `skills/unit-lane/references/DESIGN.md` § decide stage, `## Integration contracts are emitted, not promised (#746)` (leg 4) |
| `review-implementation` | the classification note — "integration contract left as prose" is a finding | delivered — `skills/review-implementation/references/CLASSIFY.md` § `Integration contract left as prose (#746)` + the decision-table row (leg 5) |
| `@gtrabanco/agentic-workflow-schema` | schema mirroring only if a vocabulary extends (same-train rule) | delivered — `MATERIALIZATION_CANDIDATE_KINDS` + `MaterializationCandidateKind` export (leg 1), the `normative-surfaces@1` row, and the schema suite's coverage of the set (backed at the leg-9 fold, F2) |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| a11y | prose-only surfaces | n/a — no UI surface |
| security-by-default | every surface | covered — no secrets, no private data rendered into candidate rows (corpus evidence is path:line references, never quote-mining of private scope) |
| error states | the dimension's skipped rows | covered — skip carries its reason (`exact-or-skip`); `none — <why>` per class |
| observability | the dimension's receipt | covered — receipt-quoted producer output per the pre-pass rule |
| i18n-and-copy | committed artifacts | covered — English-only per charter (IR9) |

## Retirements

Strictly additive unit: no surface, token, helper, contract or narrative is
retired — the anti-divergence receipt is
`runner residual-classify --inventory --base <rev>` over the branch diff,
resolved per row at the plan step (the named planned consumer of any landed
surface early records its `residual-promise@1` row in `decisions.md`). Nothing
can be removed: the dimension table and the design reference only gain rows,
and no superseded surface exists.

## Non-goals

- **No new shipped skill** anywhere in `skills/`, no alias, no mode-with-a-skill, no `npx skills` surface growth.
- The sensor never executes a conversion (no rule-writing, no baseline computation, no dependency installs — the plain lane owns materialization after triage).
- `AGENTS.md`'s own `inviolable-rules` promotion path is untouched — this repo materializes its own rules through the normal lane (`materializable: #issue`), not through this sensor.
- No decision-substrate, no model call inside the routing (candidates are classified sensor-side with corpus evidence; only the risk/route reading stays judgment, classified like every finding).

## Risk tier

The unit's ceremony is proportional to risk, and the tier is **computed, never
chosen**: `ceremony tier classify` reads the change's paths and contents and
emits the tier. **Verdict 2026-12-03** on the declared unit scope
(`skills/product-audit,skills/product-audit/references,skills/unit-lane/references,skills/review-implementation/references,packages/agentic-workflow-schema,docs/features,docs/ROADMAP.md,.changeset`):

```text
{"contract":"risk-tier-verdict@1","tier":"standard","reason":"7 path(s) carry executable content: .changeset, docs/features, packages/agentic-workflow-schema","reason_kind":"executable-content","task_size":{"understood":true,"contained_risk":"contained","resumable_from_diff":true,"ceremony":"unit-doc","verification":"gates"},"signals":[],"paths":{"changed":"[8 declared paths]","escalating":[".changeset","docs/features","packages/agentic-workflow-schema","skills/product-audit","skills/product-audit/references","skills/review-implementation/references","skills/unit-lane/references"],"inert":["docs/ROADMAP.md"]}}
```

(The branch-empty classify first emitted `passive` over the pre-unit journal
fragment only — recorded here as the reason the scope-declared classify ran.)

- **Tier** — standard · **Task Size** — understood / contained / resumable · ceremony: unit-doc · verification: gates
- **Named high-risk item** — none — not a high-tier unit

## Future

none — nothing was deferred by the requester.

## Future cost

- The **declined-candidate rule** (#746 non-negotiable 4) binds every future
  audit run: a candidate the owner declines is recorded in that finding's
  outcome and never re-flagged without new evidence.
- The **exactly-one-owner** line binds every future
  dimension/DESIGN.md edit: the sensor is the detector, the lane the
  materializer, `SKILL_AUTHORING.md` the shape, `finding-route@1` the
  routing — no statement is restated (IR11).

## Applicable tests

n/a — no tests step for this unit (prose + schema-mirror only; the drift and
budget gates are the runnable half, named under the verification criteria).

## Known pre-existing issues

- #704 (`prose-conditions-stall`, idea rows) — the delivery-condition grammar
  this unit's issue-task citing consumes; does-not-affect: the grammar exists
  today (`ISSUE_PROCESS.md` `delivery-condition@1`), the issue's open rows are
  later hardening.
- 747 unit-doc provenance idea rows touch `packages/agentic-workflow-schema` —
  does-not-affect: different files (`vocabularies.ts` vs `doc-provenance.ts`),
  no shared type surface.
- The `@gtrabanco/pi-agentic-workflow` package suite is red at this branch
  point (2026-12-03): 6 fail in the #719 embed-profile provider tests
  (`embed-profile-default-on.test.mjs` and siblings) in the package's own
  tree, byte-identical to main's tip; the branch touches no file under
  `packages/pi-agentic-workflow/` — upstream repair, does-not-affect this
  unit's surfaces; the branches' own validator (`bun scripts/run-root-suite.mjs`)
  is green.

## Tasks

P1…Pn with stable IDs, one line each, prerequisite tasks before their dependants
(topology precedes smallest-first within a ready set; owner: `references/PLAN.md`).
Final task is the close-out. The validator commands run bun-first.

- P1 — the closed candidate vocabulary: `packages/agentic-workflow-schema/src/vocabularies.ts` gains `MATERIALIZATION_CANDIDATE_KINDS` (repeated-procedure | unmaterialized-convention | competing-pattern | skipped), the suite covers the export, the AGENTS.md `normative-surfaces@1` row `materialization-candidate-vocabulary | packages/agentic-workflow-schema/src/vocabularies.ts | schema-export:MATERIALIZATION_CANDIDATE_KINDS | materialization-candidate-kind | no` lands in the same PR, the schema package version bumps on the one train, `.changeset/` records the intent (validator: `bun run --cwd packages/agentic-workflow-schema test` exits 0; `scripts/normative-drift.test.mjs` green)
  (Implements: S1, S6)
  - Relevant files: packages/agentic-workflow-schema/src/vocabularies.ts, packages/agentic-workflow-schema/test, AGENTS.md, .changeset
- P2 — the materialization-gap dimension: the new `## Materialization-gap sweep (pass-only-if)` block in `skills/product-audit/references/AUDIT_DIMENSIONS.md` (corpus read via the `journal-corpus@1` producer receipt-quoted; the two cameras routine→skill and convention→carrier plus the competing-pattern class; the exact-or-skip admission rule with both independent evidence pointers; the candidate kinds read from `MATERIALIZATION_CANDIDATE_KINDS`; the declined-candidate rule non-negotiable 4) and the dimension-table row naming the producer and applicability (validator: `bun scripts/check-skill-context.mjs --skill product-audit` exits 0; `bun scripts/local-gate.mjs` doc steps green)
  (Implements: S1, S2, S3, S6)
  - Relevant files: skills/product-audit/references/AUDIT_DIMENSIONS.md
- P3 — the routing inside the dimension block: forge-backed target → issues (`delivery-condition@1` grammar; `## Dependencies` + native `blocked-by` where a dependency exists), non-forge target → `docs/features/` or `docs/fix/` + the ROADMAP row — the finding-route@1 hand-off restated nowhere, cited at both destinations (validator: the dimension block names both destinations; no second routing grammar exists in the tree)
  (Implements: S5)
  - Relevant files: skills/product-audit/references/AUDIT_DIMENSIONS.md, skills/product-audit/SKILL.md
- P4 — the design-step emission rule: `skills/unit-lane/references/DESIGN.md`'s decide stage carries the rule — an integration contract other future units must follow is written as a target-authored skill draft shaped per `docs/workflow/SKILL_AUTHORING.md` (the target is the author) instead of a prose promise in the unit doc; a skill draft the owner defers records the named `internal` APIs it must contain; the text cross-reads #744's per-unit complement and #745's landed guards without restating them (validator: `bun scripts/check-skill-context.mjs --skill unit-lane` exits 0)
  (Implements: S4)
  - Relevant files: skills/unit-lane/references/DESIGN.md
- P5 — the review-facing classification note: `skills/review-implementation/references/CLASSIFY.md` gains "integration contract left as prose" — a finding, classified like every finding through the existing ladder; no new finding class is created (validator: `bun scripts/check-skill-context.mjs --skill review-implementation` exits 0)
  (Implements: S4)
  - Relevant files: skills/review-implementation/references/CLASSIFY.md
- P6 — budgets, drift and the rendered facts: `bun scripts/check-skill-context.mjs` routes mode green at the re-based ceilings; `bun scripts/normative-drift.test.mjs` green over the new schema row + block id; the drift gate confirms `count:user-facing` and every `rendered-facts@1` cell equal to main; no product skill surface grows (validator: `bun scripts/run-root-suite.mjs` exits 0)
  (Implements: S1, S6)
  - Relevant files: scripts/check-skill-context.mjs scripts/skill-surface-counts.mjs budgets
- P7 — the audit dry-run on this repository (D4's demonstration): the new dimension runs over the journal corpus (`journal-corpus@1` receipt first), producing per class on this corpus a candidate with two pointers or a `skip` with its reason, or `none — <why>`; the forge-backed routing path is verified against the `delivery-condition@1` issue shape and the non-forge path against the docs folder + ROADMAP row shape; the dry-run report lands in the unit doc's `## Log` as `E` lines (validator: the dry-run report exists and cites the corpus producer receipt and both routing paths)
  (Implements: S1, S2, S3, S5, S6)
- P8 — review pack + close-out ladder: the review pack over the whole change, findings persisted and routed (the fix-now folds land before close); the docs step (README/roadmap/budgets currency), the PR, the release hygiene; then the receipt stage — `runner gate-receipt run` as the producer, `runner review-receipt verify --pr <n>` exit 0 — and the in-doc REVIEW-VERDICT + `→ Next:` (validator: `runner review-receipt verify --pr <n>` exits 0)
  (Implements: S1, S2, S3, S4, S5, S6)

The link grammar (`task-spec-link@1`): every task bullet names the requirements
it delivers on its own `(Implements: …)` line.

```text
task-spec-link@1
kind | shape | what it orders
link | (Implements: S<n>, S<m>, …) | the requirements this task delivers; metadata, never task text
```

The
`citation-closure@1` grammar adds the two cells above the closed set:
a scaffold task cites its planned consumer on the `(Planned consumer:
<surface>)` cell, resolved from the unit folder's
`decisions.md` `residual-promise@1` rows, and a criterion served by no task
records its skip with the reason specifying exactly why it is out of scope.

```text
citation-closure@1
kind | shape | what it orders
planned-consumer-cell | (Planned consumer: <surface, surface…>) | a scaffold task's citation; the named surfaces resolve against the unit folder's decisions.md residual-promise@1 rows
requirement-skip-marker | (skip: <reason>) | a criterion served by no task records its skip; the reason must be present
```

```text
skip-check@1
criterion | served-by | status
S1 | P1, P2, P3, P6, P7, P8 | served
S2 | P2, P7, P8 | served
S3 | P2, P7, P8 | served
S4 | P4, P5, P8 | served
S5 | P3, P7, P8 | served
S6 | P1, P2, P6, P7 | served
```
*skip: none — every criterion is served; the `(skip: <reason>)` marker is
unused in this unit.*

### Planning evidence

Ledger lives in `planning-evidence.md` at the plan step (one row per
engineering claim; closed column order owned by
`skills/pre-execution-review/references/LEDGERS.md`) — this section names it,
never both.

### Obligations

Ledger lives in `planning-obligations.md` at the plan step — this section names
it, never both. Before the unit ships, every row is `verified` (or an
evidenced `n/a`).

## Triaged steps

Pasted verbatim from `runner unit-route --triage 746-materialization-gap-sensor`
(2026-12-03) — the authoritative step list; the lane never re-derives or
reorders it:

```text
TRIAGE — 746-materialization-gap-sensor (feature)
Steps: research, design, plan, implement, evidence, review, docs
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, evidence: strong, review: strong, docs: cheap
Skipped: tests: tests n/a, release: small scope
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: bootstrap-needed — no packet at .pi-web/relays/746-materialization-gap-sensor
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .pi-web/relays/746-materialization-gap-sensor/ (charter → docs/features/746-materialization-gap-sensor/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 746-materialization-gap-sensor P1` · STOP for the answer · on "relay" set `State: Active` in .pi-web/relays/746-materialization-gap-sensor/status.md then dispatch_relay(packet: ".pi-web/relays/746-materialization-gap-sensor", leg: "1") as the final action · legs: 9 = 8 phases + 1 coherence review
```

## Findings

OPEN rows only; appended by `review-change` and `triage-issue`.

```text
findings-table@1
column | shape | what it holds
id | F<n> | the stable finding id a fold and a log line cite
target | S<n> · <file>:<line> | the requirement or the location the finding names
axis | <axis> | the review axis that found it
severity | BLOCKER \| CRITICAL \| WARNING \| SUGGESTION | the published ladder
impact | blocking \| docs-only \| report-only | whether the finding affects behaviour, only documents, or nothing that blocks
class | product \| plan \| source \| environment \| runtime \| workflow | the owner that repairs it
route | fold \| replan-in-unit \| decision-required \| product owner — … | where the row goes
```

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|


## Log

- **L1** — 2026-12-03, the request, verbatim (`unit-lane --from-issue #746`,
  forge-read guarded 2026-12-03):
  ```
  NEW FEATURE: materialization-gap sensor in product-audit + design-step skill emission — routine→skill and convention→carrier candidates, routed by the finding machinery
  ```
- **P1** — 2026-12-03 04:20 — tier verdict (branch-empty classify → passive, the reason it was rerun on the declared scope), pre-spec (`questions: none`), unit doc seeded (S1–S6, A1–A4, drafted tasks), triage block pasted, roadmap row → defined, memory probe (degraded) · 2a0897d7a/087ed8b86 — next: the fused design/plan pass at the owner's answers
- **P2** — 2026-12-03 04:28 — fused design/plan pass (standard tier, one investigate→orient→ask→decide loop; owner answers D3/D4/D5 recorded in `decisions.md`), Tasks P1–P8 cut (P1 the closed `MATERIALIZATION_CANDIDATE_KINDS` export, P2 the dimension, P3 the routing, P4 the emission rule in DESIGN.md, P5 the classification note in CLASSIFY.md, P6 budgets+drift, P7 the dry-run, P8 review+close-out), `skip-check@1` (all six served, no skip), ac-hash stamped — next: relay leg 1 (P1) · commit
- **E1** — 2026-12-03 (relay leg 1, Task P1) — `bun run --cwd packages/agentic-workflow-schema test` → exit 0, 969 pass / 0 fail (the new `MATERIALIZATION_CANDIDATE_KINDS` test inside `test/materialization.test.mjs`); `bun test scripts/normative-drift.test.mjs` → exit 0, 24 pass; `bun scripts/check-skill-context.mjs --documents` → PASS (798/246/17,669, re-pinned) and `--routes` → PASS; the schema package's `check:verification-schemas`, `check:pre-execution-schemas` and `check:config-schema` → drift-free/current
- **E2** — 2026-12-03 (relay leg 2, Task P2) — `bun scripts/check-skill-context.mjs --skill product-audit` → exit 0 after the re-pin (measured at the change: AUDIT_DIMENSIONS.md 10156 est / 481 lines vs ceilings 9870/453; re-pinned 11172/530 with the measured `referenceSources` entry, `issue #746` row); `bun test scripts/normative-drift.test.mjs` → exit 0, 24 pass (no new receipt grammar introduced — the producer is the existing `journal-corpus@1`); `bun scripts/local-gate.mjs --only skill-context-budgets,dimension-regression,journal-carrier-check,docs-generated-projection` → PASS (dimension-regression `not-applicable` over the merge-base range — no merged units to re-verify; runs live at push)
- **E3** — 2026-12-03 (relay leg 3, Task P3) — `bun scripts/check-skill-context.mjs --skill product-audit` → exit 0 with no re-pin owed (measured at the change stays inside the 11172/530 ceilings); `bun test scripts/normative-drift.test.mjs` → exit 0, 24 pass (no new grammar block); `bun scripts/docs-generate.mjs --check` → exit 0 · `bun scripts/local-gate.mjs --only skill-context-budgets,dimension-regression,journal-carrier-check,docs-generated-projection` → PASS (dimension-regression: nothing to run, skipped as in leg 2); tree check — no second routing grammar: `delivery-condition@1` is defined only in `ISSUE_PROCESS.md`, `finding-route@1` only in `product-audit/SKILL.md`
- **P4** — 2026-12-03 (relay leg 2) — Task P2 done at commit f7b4520ba: the `Materialization-gap` dimension row (producer cell names the `journal-corpus@1` receipt-quoted; applicability `all`) and the `## Materialization-gap sweep (pass-only-if)` block — camera 1 routine→skill, camera 2 convention→carrier + competing-pattern, kinds typed from `MATERIALIZATION_CANDIDATE_KINDS` (owner cited, never restated), exact-or-skip admission (two independent evidence pointers or `skipped` with its reason, Sadowski 2018), the declined-candidate rule (#746 non-negotiable 4), the `n/a — no journal carrier` verdict, the emission-only lane boundary (the guide's own `inviolable-rules` path excluded) and the evolution-regression row; no new receipt grammar, so no AGENTS.md row owed; the docs/generated projection refreshed (emitter run — the leg-1 row was stale); the changeset gains the leg-2 entry · next: relay leg 3 (P3 — the routing inside the dimension block)
- **P3** — 2026-12-03 (relay leg 1) — Task P1 done at commit 758942c4a: the frozen `MATERIALIZATION_CANDIDATE_KINDS` export (sorted; `competing-pattern` | `repeated-procedure` | `skipped` | `unmaterialized-convention`) in `packages/agentic-workflow-schema/src/vocabularies.ts`, re-exported from `index.ts` with its `MaterializationCandidateKind` type; `test/materialization.test.mjs` covers it (frozen, unique, kebab-case, exact members); `normative-surfaces@1` row `materialization-candidate-vocabulary` + budgets re-pin (path-protection-records@1 justification recorded in `decisions.md`); `.changeset/746-materialization-gap-sensor.md` minor intent · next: relay leg 2 (P2 — the materialization-gap dimension block in `AUDIT_DIMENSIONS.md`)
- **P5** — 2026-12-03 (relay leg 3) — Task P3 done (this commit): the `Materialization-gap` sweep block's `Routes` subsection — every candidate's `route:` cell is the `finding-route@1` hand-off owned by `product-audit/SKILL.md` (`<verb> — <target>`, never bespoke, never a command invocation), the destination is one of two by forge posture: forge-backed → issue against `delivery-condition@1` (owner `ISSUE_PROCESS.md`, cited not restated) with `## Dependencies` + native `blocked-by` where one exists, non-forge → `docs/features/` or `docs/fix/` + the ROADMAP row; no routing grammar created, none restated (IR11); no SKILL.md touch needed — the closed verb set already covers the unit/issue targets · next: relay leg 4 (P4 — the design-step emission rule in `unit-lane/references/DESIGN.md`)
- **E4** — 2026-12-03 (relay leg 4, Task P4) — `bun scripts/check-skill-context.mjs --skill unit-lane` → exit 0 with no re-pin owed (measured at the change: DESIGN.md 7054 est / 476 lines inside the 7120/489 ceilings from #743); `bun test scripts/normative-drift.test.mjs` → exit 0, 24 pass (no new grammar block — the emission rule is lane prose at its owner, no normative surface added); `bun scripts/local-gate.mjs --only skill-context-budgets,dimension-regression,journal-carrier-check,docs-generated-projection` → PASS · commit
- **P6** — 2026-12-03 (relay leg 4) — Task P4 done (this commit): the design-step emission rule landed in `DESIGN.md`'s decide stage as `## Integration contracts are emitted, not promised (#746)` — a contract other future units must follow (registry entry, internal API, consumption example) is written as a target-authored skill draft shaped per `SKILL_AUTHORING.md` (cited, never restated) instead of a prose promise in the unit doc; the stage-2 `document-or-don't-coin` forward gate points the integration-contract coin at the decide stage's rule; an owner-deferred draft defers to `## Future` recording the named `internal` APIs it must contain; `## Integration surfaces` (fix #744's declarative half) keeps naming the rows and the emitted draft is the carrier — the rows declare, the draft delivers; `PLAN.md`'s closed citation set (fix #745's guard) and `CLASSIFY.md`'s classification note cited, never restated (IR11); one checklist row added; no budget re-pin, no grammar block, no schema touch · next: relay leg 5 (P5 — the classification note in `review-implementation/references/CLASSIFY.md`)
- **E5** — 2026-12-03 (relay leg 5, Task P5) — `bun scripts/check-skill-context.mjs --skill review-implementation` → exit 0 after the re-pin (measured at the change: CLASSIFY.md 5166 est / 318 lines vs ceilings 4861/311; re-pinned 5683/350 with the measured `referenceSources` entry, `issue #746` row); `bun test scripts/normative-drift.test.mjs` → exit 0, 24 pass (no new grammar block — the note is prose at its owner, cited not restated); `bun scripts/local-gate.mjs --only skill-context-budgets,dimension-regression,journal-carrier-check,docs-generated-projection` → PASS (dimension-regression: nothing to run, skipped as in legs 2–4) · commit
- **P7** — 2026-12-03 (relay leg 5) — Task P5 done (this commit): the classification note landed in `review-implementation/references/CLASSIFY.md` as `### Integration contract left as prose (#746)` — a design step that exposes an integration contract other future units must follow and leaves it as a prose promise in the unit doc is a finding, classified through the existing ladder like every finding (typically WARNING, `docs-only` while the prose is the only artifact); no new class, severity token or vocabulary; the fix is the emission, folded into the unit's open phase under the `source` owner; the rule's single owner is `DESIGN.md` § decide stage — cited, never restated (IR11); a deferral recorded in `## Future` with the named `internal` APIs is a deferral, not a miss; one decision-table row added beside the note; SKILL.md untouched · next: relay leg 6 (P6 — budgets + drift + rendered-facts sweep, root suite)
- **E6** — 2026-12-03 (relay leg 6, Task P6) — `bun scripts/check-skill-context.mjs` → PASS (33 skills), `--routes` → PASS (14 routes), `--documents` → PASS (8 documents); `bun test scripts/normative-drift.test.mjs scripts/skill-surface-counts.test.mjs scripts/vocabulary-parity.test.mjs` → 70 pass / 0 fail (the rendered-facts gate lives in normative-drift; `count:user-facing` and every `rendered-facts@1` cell equal to main); `bun scripts/run-root-suite.mjs` → exit 0 — 151 suites, 0 fail; `bun scripts/docs-generate.mjs --check` → exit 0; `bun scripts/version-parity-gate.mjs --content` → PASS (changeset route: the shared intent file now declares `@gtrabanco/pi-agentic-workflow` beside the schema package — the release applies it, no package.json bump or companion row owned by this PR); `bun run --cwd packages/pi-agentic-workflow test` → 6 fail, byte-identical to main's checkout (the #719/embed-profile provider-red suite pre-exists this branch; package tree untouched by this unit — see Known pre-existing issues) · commit
- **P8** — 2026-12-03 (relay leg 6) — Task P6 done at the branch level: budgets currency handed the four re-basis repairs the whole-branch sweep surfaced — (1) re-basis #16: leg 5's CLASSIFY.md re-pin grew every review-change route past its ceiling, so the four `review-change:*` routeEstimateMax/routeLinesMax re-set to ceil(measured × 1.10) (adversarial 28739/1951 → 29157/1972; backend and web 25197/1725 → 25615/1746; synthesize 25951/1764 → 26369/1785) with the measured per-route entry and growth source declared per route; (2) `scripts/dimension-regression.test.mjs`'s frozen dimension set extended in table order (`Materialization-gap` beside `Journal signals` — the file's own comment orders unit-added dimensions to extend it in the same change; leg 2 missed the pin and the pre-push gate caught it here); (3) `GATE_INVENTORY.md`'s `normative-surface-grammar` and `materialization-check` rows claim `materialization-candidate-vocabulary` (leg 1's AGENTS.md row was uncited); (4) the reading-coverage ledger gains the 746 pre-spec row (caught unrowed at P6); the unit doc's P2/P4/P5 validator commands corrected to the checker's published `--skill` form · next: relay leg 7 (P7 — the audit dry-run over the journal corpus)
- **E7** — 2026-12-03 (relay leg 7, Task P7) — the Materialization-gap dry-run on this repository (full report: `docs/features/746-materialization-gap-sensor/research.md` § Dry-run): `journal-corpus@1` producer receipt run first and quoted (`docs/LOGS.md` 1533 entries + 25 fragments, rows 30, verdict signals 253 — both carriers present, the `n/a` verdict inapplicable), then per class: C1 `repeated-procedure` (the ceiling re-basis routine, two pointers `docs/LOGS.md:128` + `docs/LOGS.md:363`), C2 `unmaterialized-convention` (AGENTS.md:498 flow order — statement + carrier-absence pointer: the `authoring-conventions` GATE_INVENTORY row's script resolves to pre-execution-quality.test.mjs, which checks only the alphabetical half), C3 `competing-pattern` (ceil-re-basis vs the LOGS.md:547 cleared-value raise, confirmed current way = the manifest's own ceil arithmetic), one `skipped` row S1 (the per-leg doc-step gate combo — carrier exists in the push hook) with the skip count stated; both routing paths verified as shapes — forge-backed against `delivery-condition@1` (ISSUE_PROCESS.md:290, DC1–DC5) + `## Dependencies`/native `blocked-by` (feature.yml:88, ISSUE_PROCESS.md §201/§343), non-forge against `docs/features/_TEMPLATE/SPEC.md` + the machine-synced ROADMAP row — no real issue opened, the sensor never authors
- **P9** — 2026-12-03 (relay leg 7) — Task P7 done (this commit): the audit dry-run report landed in the unit folder's kept `research.md` (D4's demonstration on this corpus: three evidence classes each with a two-pointer candidate or a reasoned skip; the producer receipt receipt-quoted; both routing destinations shape-verified, none executed) · next: relay leg 8 (P8 — review pack + docs step + PR + release hygiene + close-out receipts)
- **R1** — 2026-12-03 (relay leg 8, close-out ladder attempt 1 of 3, cycle 1 — first review mark; the reviewed head is frozen at 8a695820b) — the review pack over the whole branch (`579961e7..8a695820b`, 19 files): VERDICT FAIL · 6 fix-now findings F1–F6 open (the `## Findings` rows above) · all four acceptance criteria met with live evidence (the verify pass re-ran A1–A4's validators at the head, all green) — the failures are recorded-evidence and prose-conformance defects, none inside the landed surfaces themselves. Passes ran isolated per axis (fresh subagent contexts, one per pass): code — FAIL (5 candidates, 2 CRITICAL); security — PASS + 1 SUGGESTION-integrity candidate (folded into F2); perf — PASS (0 findings, 9 axes pass/n-a); verify — FAIL (AC coverage met; 3 findings). design/a11y/brand/SEO — skipped (no UI or user-facing web surface; prose-only change). classifier + debt transform — over the fused table inline at the orchestrator (review-implementation's ladder): every row fix-now `docs-only`, routed fold; refuted: none; no CONVERGENCE-ANOMALY (cycle 1). Reach per finding: V1–V6 below · next: relay leg 9 — the fold (F1–F6 repairs) then the post-correction delta re-review (attempt 2 of 3, receipt re-bound at the corrected head).
- **V1** — 8a695820b — the F1 row's verification: direct read — `SPEC.md` line 1 is the template's comment line and the opening `---` fence is absent (the template's line is `---`, its closing fence survives at :10), so `ac-hash`/`type`/`scope`/`roadmap_summary` are body text; `docs/generated/units.md:284` renders 746's summary cell from the body One-line rather than the `roadmap_summary` override — confirmed.
- **V2** — 8a695820b — the F2 row's verification: `rg MATERIALIZATION_CANDIDATE_KINDS packages/agentic-workflow-schema/test/` matches nothing; `git diff 579961e7..HEAD --name-status -- packages/agentic-workflow-schema/` shows only `src/index.ts` + `src/vocabularies.ts` (no test-tree change); direct read of the four claim sites (`.changeset/:11` "the schema suite covers the set (frozen, unique, kebab-case, exact members)", SPEC Log P1, commit 758942c4a's message, `decisions.md` path-protection-records@1 justification "the materialization vocabulary's consumer suite covers the new … export") against `test/materialization.test.mjs:5-45` (only the three #564 vocabularies judged) — confirmed; the P1 task text itself orders "the suite covers the export".
- **V3** — 8a695820b — the F3 row's verification: direct read of the four residues (the `-- the dropped consumers: D2's decision is recorded instead` orphan at :115 — the discarded decision is D3, not D2, per `decisions.md` rows; the mid-sentence `requirements, and every criterion is served by ≥1 task…` fragment at :313; the `-- both cells below.` orphan at :322; the `-- (this section keeps…)` residue at :331) — confirmed.
- **V4** — 8a695820b — the F4 row's verification: direct read of the `materialization-check` GATE_INVENTORY row's `surfaces` cell naming `materialization-candidate-vocabulary` against `rg MATERIALIZATION_CANDIDATE_KINDS packages/agentic-workflow/src/` matching nothing (the carrier `materialize.mjs` `checkMaterialization` resolves it never); `prose-gate-inventory`'s two-way coverage is already satisfied by the `normative-surface-grammar` row without a second false claim — confirmed.
- **V5** — 8a695820b — the F5 row's verification: `rg -l AUTHOR/PLAN docs/features/*/SPEC.md` matches only this unit; the settled instances (745, 753) resolve the six cells to a delivery or `n/a` at review — confirmed.
- **V6** — 8a695820b — the F6 row's verification: reproducer `runner review-receipt verify --pr 795` → `missing-review-receipt` (no `review-change:pass` marker exists at any head) and `gate-receipt verify` → `missing` (the envelope was not yet produced at the time of the review's frozen head); the unit doc's `## Log` ended at E7/P9 (Task P7) with no P8 completion row — confirmed; the repair is the lane's remaining close half, executed by the fold cycle (leg 9).
- **G1** — 2026-12-03, HEAD 8a695820b at run (the reviewed head; this persist append was in the working tree, the findings-corpus re-pin included — the run is produced, not bare, per `LEDGERS.md` §The producer) — the review's gate receipt: `runner gate-receipt run` (default gate `scripts/local-gate.mjs`; the four `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` ambient vars shed per the #757 E11 environment-note precedent — a first attempt had gone red on the same findings-corpus frozen-count pin the persist itself moved, re-pinned with provenance 1194→1200 findings / 201→202 reviewMarks and re-run green) · exit 0 · `checks: 21 passed, 0 failed, 0 skipped` · verdict `pass` · manifest digest `3b6af82be132deb8e8fd34ac00e1896126233e1d36f419074871da89a83fe7a3` (envelope `.agentic-workflow/gate/gate-receipt.json`, gitignored)
- **E8** — 2026-12-03 (relay leg 8) — `bun scripts/dimension-regression.mjs --base 579961e`
  (the crate's `runner dimension-regression`) over the push range · exit 0 ·
  `dimension-regression@1`: base 21 dimensions, head 22 (this branch adds
  `Materialization-gap`, no dimension dropped), changed review surfaces 3, one
  run recorded in the changed unit doc's `## Log` (this line) — the sweep was
  refused on the first pre-push pass only because the evidence line it requires
  did not yet exist; this line is the run recorded as its re-verification
  evidence.
- **R2** — 2026-12-03 (relay leg 9, close-out ladder attempt 2 of 3, cycle 2 — delta mode; the reviewed head froze at 185c68517): VERDICT PASS ·
  (R1 the cycle-1 mark; D2's discard noted,
  D3's record retained in `decisions.md`) · `## Findings` empties (F-row
  deletions ride this batch's commit — the carrier grammar's row closure), four
  isolated fresh-context passes returned PASS/PASS/PASS: code — PASS · 1
  report-only SUGGESTION (C1: the F-rows' table removal rides this batch's
  close-out, flagged so the close-out step is not skipped — the folded row
  records below);
  security — PASS · 0 candidates (the deltas' secret sweep clean; the
  `path-protection-records@1` header repair validated against
  `RECORDS_HEADER` in `path-policy.mjs` — the record now parses); verify —
  PASS · 0 candidates (every folded row F1–F5 re-verified at its cited
  location, each recheck command reproduced live: F1 fence read, F2 `rg` + suite
  970/0, F3 residue sweep 0 body survivors / 1 V3 narrative keeper, F4
  prose-gate-inventory exit 0 + the assertion-count read, F5 `rg` one legit
  V5 survivor; A1–A4 reproduced: research.md dry-run 3 classes + skip,
  AUDIT_DIMENSIONS Routes shapes, DESIGN.md decide stage + CLASSIFY.md note,
  budgets 33 skills / --documents + --routes PASS). Footer: the fold batch's
  gate ran the producer (`gate-receipt run` over the staged commit-1 bytes ·
  exit 0 · 21 passed / 0 failed · verdict pass — the follow-on envelope; the
  manifest digest recorded in the relay packet's log); the pre-push gate PASS
  (19 steps / 499 s) at the pushed head. Genuinely-new candidates: none (no
  changed-bytes finding survived); no CONVERGENCE-ANOMALY. c1 is recorded with
  F6 (row 6 below) — F6's receipts ride the close-out stage — next: the receipt
  stage (F6's gate half) at the record-settled head, then the merge gate.
  carried forward: R1's pass-part verdict (the landed surfaces themselves
  passed cycle 1's own review; the delta re-reads the recorded fixes only).
The folded rows are recorded in this batch's F lines: the fold's substance was
re-verified at the R1 citations V1–V6, still current at the head this batch
committed (the F1–F5 fold commit 185c68517 carried the same content the review
verified); no new finding was admitted, no cycle count moved; the fold's final
tally is recorded in the relay packet's log (the relay's leg-9 record).
- **F1** — 2026-12-03, folded: the opening `---` fence restored at `SPEC.md:1`
  (the template's line): frontmatter closes at the following `---`, fields
  (`ac-hash`/`type`/`scope`/`roadmap_summary`) parse; F1's consequence — the
  emitter sync restored the `roadmap_summary` override to the ROADMAP row's
  Summary cell (the settle-writer suffix dropped, the PR stays in the Status
  cell); docs-generate --check PASS · fold 185c68517
- **F2** — 2026-12-03, folded: the suite-coverage claim backed at its four
  sites (`.changeset/:11`, `SPEC ## Log` P1/P3 lines, commit 758942c4a's
  message, `decisions.md` `path-protection-records@1`):
  `packages/agentic-workflow-schema/test/materialization.test.mjs` gained the
  closed-set test for `MATERIALIZATION_CANDIDATE_KINDS` (exact members, sorted)
  and the frozen/unique/kebab-case loop gained the fourth vocabulary — same
  suite file, added assertions only, no held assertion weakened; the
  `path-protection-records@1` block gained its missing 6-column header row (the
  record never parsed — that's what left the P1 guard unbacked; its
  justification text unchanged, `RECORDS_HEADER`-conformant); suite exit 0 ·
  970 pass / 0 fail · fold 185c68517
- **F3** — 2026-12-03, folded: the four drafting residues + the sibling `--
  one grammar, one owner (IR11).` orphan deleted (the V3 loci — the orphan's
  "D2" correction never landed as a tree edit, so nothing existed to restate);
  all four regions re-read at the working tree · fold 185c68517 ·
  swept: /^\s*-- / → expected 0 in docs/features/746-materialization-gap-sensor/SPEC.md
- **F4** — 2026-12-03, folded: the `materialization-check` GATE_INVENTORY row's
  `surfaces` cell no longer claims `materialization-candidate-vocabulary` (the
  carrier never resolves it — `checkMaterialization` leads the materialization
  loop, never the candidate kinds); the `normative-surface-grammar` row keeps
  the one legitimate claim (prose-gate-inventory PASS, exit 0) · fold 185c68517
  ·
  swept: /materialization-candidate-vocabulary/ → expected 1 in docs/workflow/GATE_INVENTORY.md
- **F5** — 2026-12-03, folded: the six `AUTHOR/PLAN` status cells resolved to
  their deliveries (each names the surface + the leg that landed it; the
  deferred-draft case never arose) and the stale legend line deleted
  · fold 185c68517 ·
  swept: /AUTHOR\/PLAN/ → expected 2 in docs/features/746-materialization-gap-sensor/SPEC.md (the historical V5 narration + this fold record's own name)
- **F6** — 2026-12-03, folded: the close-out ladder's remaining half — the
  Task-P8 completion record (P10 below) and the receipt stage — executed at the
  record-settled head this batch closes; the batch's record commit is the fold
  commit 185c68517 plus this record batch; the receipt stage's outputs (the
  pass marker at the PR head, the merge gate's verdict) post at the settled
  head and their observed outputs are recorded in the relay packet's log
  (gitignored — the receipts post on the PR, never as a tree commit) ·
  fold 185c68517
- **P10** — 2026-12-03 (relay leg 9) — Task P8 done: the close-out ladder's
  cycle-1 review pack folded F1–F6 (F1–F5 at the fold commit, F6 by this
  receipt stage), the post-correction coherence review answered PASS (R2,
  attempt 2 of 3, delta mode — 0 fix-now findings; the `## Findings` table
  empty), the corpus re-pin rides this batch (1194-bookkeeping: the six rows
  leave the table, one R2 mark enters the Log — +1 mark; counts re-measured
  with `bun scripts/findings-corpus.mjs`, provenance in the suite's comment),
  the receipt stage closes the ladder at this record head: the producer
  `gate-receipt run` over this batch's staged bytes (the envelope is
  gitignored — the audit's merge gate reads it current), `review-receipt emit
  --pr 795` posts the SHA-bound pass marker at this head (verify exit 0 after
  landing, recorded in the packet's log), `audit-pr-gate` runs the merge gate —
  its verdict recorded in the packet's log · next: the owner's merge (the PR
  URL with `Closes #746`; the relay packet flips Complete at the audit's
  MERGE-READY, then stops for the owner)
- **E9** — 2026-12-03 (post-close integration, merge `cddabe97c`) —
  `origin/main` merged into the branch (no rebase: the branch's published
  commits are never rewritten, IR2) to clear PR #795's `CONFLICTING` state.
  One textual conflict, the findings-corpus snapshot pin: each parent re-pinned
  its own head, so neither reading is the merged tree's — both parents'
  re-pin records are kept, the integration's own provenance paragraph is added,
  and the value is measured on the merged tree (`bun scripts/findings-corpus.mjs`),
  never hand-computed: `findings` 1197 (this unit's six rows settled at 1194,
  unit 747's three rows open) and `reviewMarks` 203 (the merge base's 201 plus
  this branch's `R1`/`R2`); `legacyLedgers` 56 and `foldAnnotated` 229 hold.
  `docs/generated/units.md` re-emitted with `bun scripts/docs-generate.mjs` —
  the projection driver hands a concurrent regeneration to the incoming side.
  Whole-tree `bun scripts/local-gate.mjs` → PASS, 21 steps (the four
  `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` ambient vars shed per the #757 E11
  environment-note precedent G1 records — the offline doc suites assume no
  provider is configured) · pushed, PR #795 back to `MERGEABLE`/`CLEAN`

## Next

The execution route was **relay legs** (the owner answer D5): Tasks P1–P8 each
landed in their own leg (P1 the closed candidate vocabulary, P2 the dimension,
P3 the routing, P4 the emission rule, P5 the classification note, P6 the
budgets/drift sweep, P7 the audit dry-run, P8 the review pack + release
settle), leg 9 folded the cycle-1 review pack's six findings (R2 — attempt 2 —
PASSED, delta mode; the `## Findings` table is empty) and closed the receipt
stage at the record-settled head (P10). The PR
[#795](https://github.com/gtrabanco/agentic-workflow/pull/795) (`Closes #746`)
awaits the owner's merge; the roadmap row 746 is `done · [#795]` and settles
the relay packet (`.pi-web/relays/746-materialization-gap-sensor/`) Complete
once the merge lands. The real-target audit run (AC1's demonstration class on
a target project) is D4's owner-facing post-merge external check; this
repository's own dry-run (P7, `research.md` § Dry-run) is the lane record.

## References

- Issue: [#746](https://github.com/gtrabanco/agentic-workflow/issues/746) — closed by this unit's PR via `Closes #746`
- Pre-spec: [`docs/pre-spec/2026-12-03-746-materialization-gap-sensor.md`](../../pre-spec/2026-12-03-746-materialization-gap-sensor.md)
- Soft-order cross-reads (both landed): #744 (PR #768), #745 (PR #775) — they landed the same DESIGN.md and SPEC-template texts this unit extends; reconcile, never restate (issue §Dependencies)
- #717 (single-repo-leak census) — `no dependency` either direction (issue §Dependencies)
- Upstream concept: CodelyTV/agent-harness `/deterministify` + its issue #11 — the sensor + lane shape, never a per-mode executor skill
