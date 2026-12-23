---
type: feature
scope: medium
ac-hash: 71f1f45c293f36adaa2a582710947bfdd2847e894069cd0010258b5c0eb32e17
roadmap_summary: Issue [#1050](https://github.com/gtrabanco/agentic-workflow/issues/1050) (M): materialization-gap rungs — the #746 sweep learns on-demand invocation (`runner materialize-audit`), an adaptive rung ladder read from the target's own declarations (shaped R1 existing-gate → R2 published-vocabulary → R3 new-suite → R4 soft-by-design prose locally), `Enforced by:` prose→carrier back-pointers and a shrinking-only baseline — detection + classification only, conversions stay a follow-up issue.
---

# 1050 — materialization-gap-rungs

> One-line: the materialization-gap sweep learns to run on demand, to classify
> each candidate by the cheapest sufficient enforcement rung read from the
> target's own declarations, and to bind every convertible prose statement to
> its carrier with an `Enforced by:` back-pointer.

<!-- The fenced block below is the document provenance stamp. Its optional line
     after `grammars:` is the thinking-provenance placeholder: the lane replaces
     it with the host's own stamp when the unit doc is drafted (omit any key the
     host did not report — an absent key degrades like an unset frontmatter
     key). The field set and its shape are owned by
     `packages/agentic-workflow-schema/src/doc-provenance.ts` (`doc-provenance@1`);
     cite that owner, never restate the shape here. -->

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"GLM","version":"5.3 Flash"},"reasoning_effort":"max"}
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

Requirements, each numbered `S#` and quoting the requester's own words verbatim
between the quote markers. Cut one requirement per distinct ask, in the order the
request states them. **A later correction is appended under its own id**
(`S1a`, `S2a`, …) and never rewrites the id it corrects — that is what makes the
change diffable: a correction moves one line, everything else stays put.

The request is issue #1050 (forge, labels: feature), opened 2026-12-18.

**S1 — On-demand sweep.**
> On-demand sweep (`runner materialize-audit <repo>` or analogous — name owned by the runner grammar), runnable outside product-audit; receipt-quoted per the feedback contract.

**S2 — Product-adaptive prose-sourcing contract.**
> The skill learns from the TARGET's own docs where its convertible prose lives: the documentation map, the guide (AGENTS.md) and whatever unit/architecture sources the target declares — read the target's declared sources, never a hardcoded path list. Symmetric rule for the other half: **where the converted carrier's code goes is a target-documented decision that this skill never assumes or hardcodes** — the skill reads the declaration, not the convention.

**S3 — Adaptive rung ladder.**
> The ladder ships as a contract, not a fixed table: a target derives its own rung inventory from its declared gates/vocabularies/suite conventions. The invariable shape is: cheapest sufficient mechanism first, shrinking-only baseline, `Enforced by:` back-pointer, red/green proof. Rungs for THIS repo (the local resolution of the contract):
>
> - R1: an existing `runner` subcommand verifies it (prose-citation only)
> - R2: a published vocabulary/gate covers it (declare in `normative-surfaces` / `rendered-facts`)
> - R3: a new suite/gate in `scripts/` or `packages/*/test/`
> - R4: prose-only, declared with `soft-by-design: <reason>` (not convertible — stays)

**S4 — Rung vocabulary in the schema package.**
> Rung vocabulary lives in **`agentic-workflow-schema`** (owner decision 2026-12-18): a published `MATERIALIZATION_RUNGS` schema-export + candidate field, with version bump and skill parity in the same PR.

**S5 — Prose→carrier back-pointer.**
> Prose→carrier back-pointer `Enforced by: <carrier>` beside each materialized statement — the prose→carrier half of IR11 (IR11 untouched; composes with it and cites it).

**S6 — Shrinking-only baseline mechanism.**
> Shrinking-only baseline mechanism (opt-out for pre-existing violations, with a check that fails when a baseline unit stops violating the rule).

**S7 — This repo's substrate adaptation.**
> This repository's docs declare what the adaptive contract needs to run here: where this repo's convertible prose lives (the guide, docs/workflow, skills) and, at contract level, where a carrier lands (the guide's working rules already name scripts/, packages/, schema exports — the declaration confirms, nothing new invented). After this unit, the sweep over this repo produces the real candidate table (phase-1 spike of the slimming plan) — **reporting candidates, not materializing them**.

```text
spec-requirement@1
kind | shape | what it orders
requirement | **S<n>[a-z]? — <title>.** | one requirement; the id is what a task links and a finding cites
quote | > <the requester's words, verbatim> | the requirement's own text, unedited apart from a marked elision
correction | **S<n><letter> — <title>.** | an appended amendment to requirement S<n>; never an edit of it
```

### The compressed lane (`size_tier: small`)

Not applicable — `scope: medium`, the full lane runs. The block stays declared
for the shape selector; the compressed shape resolves only on a doc carrying
exactly its four sections.

```text
compressed-lane@1
kind | shape | what it orders
section | ## Objective | the one-line goal — investigate+design written in the same document
section | ## Acceptance criteria | the criteria the unit is judged by (AC1…)
section | ## Tasks | the phases to run, one bullet each
section | ## Log | the implement+log record: P/E lines, the fused review receipt
half | implement+log | the work and its record live in the same short document
review | one fused review | a single fused review run replaces the per-axis sessions
session | no audit-pr | the compressed lane opens no audit-pr session
expander | re-route on outgrow | the diff-size guard, path-protection and scope guards re-route to the full ceremony
```

## Acceptance criteria

Induced from the issue's own criteria section (verbatim); each criterion names
its actor and its observation command — none is inferred (ask-dont-infer:
owner `skills/unit-lane/references/DESIGN.md`, block `ask-dont-infer@1`).

- **AC1** *(actor: the owner running the sweep over this repo; observed by
  `agentic_workflow_run materialize-audit .`)*: the on-demand sweep over this
  repo produces rung-classified candidates, each with two pointers or a skipped
  row with its reason; skips are counted, never silently dropped.
  (S1, S3, S7)
- **AC2** *(actor: an owner of a non-this-repo target; observed by running the
  sweep against a fixture target under the suite)*: the adaptive prose-sourcing
  contract is exercised on a non-this-repo shape (template or doc-level
  fixture): a declared target sweeps; a target declaring nothing reports `n/a`
  honestly. (S2)
- **AC3** *(actor: the machine gate)*: the rung vocabulary is machine-checked
  (schema export + gate parity green). (S4)
- **AC4** *(actor: the local gate)*: budgets + `bun scripts/local-gate.ts`
  green; published vocabularies unbroken except the declared bump with parity.
  (S4, AC1-3's composite)

## Impact

What the change touches beyond its own files: what consumes this unit's
deliverables, what this unit consumes from others, what stops being true when
the change lands (comments, docs, declared validators, narrations naming the
old shape), and what must be asked before touching something live on the other
side.

- **Consumes**: feature 746's materialization-gap dimension
  (`skills/product-audit/references/AUDIT_DIMENSIONS.md` § Materialization-gap
  sweep) and its exact-or-skip admission rule; `journal-corpus`'s receipt
  (`packages/agentic-workflow/src/journal-corpus/index.ts`); the schema
  package's `MATERIALIZATION_*` vocabulary block
  (`packages/agentic-workflow-schema/src/vocabularies.ts:293-336`); #748's
  method precedent (slimming move-only); #808's machine-region-retirement as
  the report-command shape precedent.
- **Feeds**: the follow-up conversion issue (filed from AC1's candidate table
  at acceptance time, per the issue's Dependencies section); #748's
  progressive-loading second pass (the candidate table is its phase-1 spike);
  the machine-region-retirement class of retirement decisions (the baseline
  mechanism's learned rule).
- **Stops being true**: the sweep currently exists *only* inside product-audit
  (pass-only-if) — prose that says so is updated; the candidate-kind vocabulary
  has no rung dimension — its block comment and the crate README's
  `materialization@1` rows describe the wider set after the bump; AGENTS.md's
  rung tables (`R1…R4`) exist only in the issue — they land in the unit
  doc/docs, never silently in the guide (the guide's own budget rules apply).
- **Live on the other side, ask first**: none — no other unit holds these
  files open (lane-collision receipt in the Sources/pre-spec).

## Surfaces

The batch scheduler's lane keys this unit occupies, one per line, so a plan can
tell which units collide before one is launched. The vocabulary is the
project's own: the shipped roots plus `batchScheduler.surfaces`, else the
project's directories (owner:
[`skills/batch-scheduler/references/PLAN.md`](../../../skills/batch-scheduler/references/PLAN.md)
§ The surface vocabulary). Write `surface-unknown` when the unit cannot name them —
an honest unknown is a legal answer, and the plan reports it. Advisory only: no
reader requires this section, and an absent one falls back to the issue body and
then to this document's `Relevant files:` lines.

- `packages/agentic-workflow` (new runner command module)
- `packages/agentic-workflow-schema` (vocabulary const + candidate field)
- `packages/pi-agentic-workflow` (bundle re-stage if a SKILL.md changes)
- `skills/product-audit` (sweep reference revision)
- `docs` (crate README contract row, this unit folder, docs/workflow references)

## Integration surfaces

One row per surface, endpoint or data consumer this unit must deliver — what
the change has to make real, distinct from what `## Impact` names (the callers
and consumers it mixes with). The wiring verb varies per domain — linked,
routed, enabled, imported, registered — and the project names the verbs its
own surfaces use; no vocabulary is imposed here. Cut at plan time; every row
is resolved at review to a delivery or an explicit `n/a`, which is a
first-class answer: the unit owes nothing on that row. **Enforcement — human
review:** the unit's review pass reads each row's resolution — the same
census discipline the `## Surfaces` section applies to lane collision,
applied to wiring — so a row resolved to neither a delivery nor an `n/a` is
the review's finding; no sensor parses this section, and none is required.

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| runner command table (`runner-commands.ts`) | registers the new sweep command as a closed-table entry with its help.ts row | delivered (P2 `6c3cafef5`) |
| schema package publish surface (`packages/agentic-workflow-schema/src/index.ts`) | exports `MATERIALIZATION_RUNGS` + the rung candidate field; parity gate reads it | delivered (P1 `944459465`) |
| product-audit dimension (sweep section) | cites the rung ladder + the on-demand command; the in-audit path composes, never duplicates | delivered (P3 `c30927bee`) |
| crate README (`materialization@1` grammar row) | documents the sweep receipt's block; the estimator/emit code and README agree | delivered (P3 `c30927bee`) |
| journal-corpus receipt | consumed unchanged (producer of the corpus half) | n/a — S7 keeps `journal-corpus` behavior frozen (issue Out-of-scope row 5) |
| follow-up conversion issue | candidate table output at acceptance | pending (filed at the docs step per issue Dependencies) |

## Non-functional requirements

The quality ladder this unit's surfaces must satisfy as they ship, inherited
from the project's standing requirements: the charter's `Standing
requirements` slot (the project guide's `## Project charter` section), cited
here by reference and never copied into the unit. The charter owns the list —
what applies to every unit without exception — and this section states how
the unit answers it per surface: a11y, security-by-default, error states,
observability and i18n-and-copy are the common shapes, a firmware- or
device-class project names its platform-native equivalents instead (watchdogs,
timing budgets, power states), and the project owns its list; no vocabulary is
imposed here. Every row is `n/a`-able — a requirement neither the charter nor
the project declared applies to nothing here, and `n/a` is a first-class
answer. **Enforcement — human review:** the unit's review pass reads each
row's answer — the same resolution discipline `## Integration surfaces`
applies to wiring, applied to quality — so a row resolved to neither a
delivery nor an `n/a` is the review's finding; no sensor parses this section,
and none is required.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| stderr-only feedback (IR12) | the new runner command | the command is receipt-quoted per the feedback contract: progress to stderr, stdout is the machine receipt (issue S1's own words) |
| English-only committed artifacts (IR9) | all docs written here | covered — every file written in English; no translated siblings |
| No secrets in tree (IR13) | fixture + receipts | fixtures carry no real values; the secret-scan gate stays green |
| Fail-closed at machine boundaries (charter API posture) | the sweep's absent-declaration path | the `n/a` receipt is the fail-closed answer, never a guessed sweep (issue Non-negotiable 1) |

## Retirements

What this unit makes obsolete: every surface, token, pane, helper, contract or
narration it **retires**, each with its replacement or its no-consumer evidence.
A strictly additive unit answers with its computed surface inventory instead —
`runner residual-classify --inventory --base <rev>` prints one row per added
surface with the state the plan decides for it, and that table is the
anti-divergence receipt.

Strictly additive: the sweep command, the rung vocabulary, the candidate field
and the back-pointer marker are new surfaces. Nothing is removed. The planned
consumers:

- the sweep command — consumed by the product-audit sweep revision (this unit)
  and the follow-up conversion unit (declared planned consumer);
- `MATERIALIZATION_RUNGS` — consumed by the sweep receipt and the
  product-audit dimension (this unit).

The two prose narrations that change (not retire): the dimension table's
sweep row (command gains the on-demand form) and the crate README's
materialization row (the receipt block widens with the rung + back-pointer
cells). A unit whose only retirements are narration updates states that here;
`runner residual-classify --inventory --base <rev>` at review time is the
inventory receipt.

## Non-goals

What this unit is NOT. Findings discovered during implementation never expand scope.

- **Materializing any of this repo's candidates** — conversions are a
  follow-up issue; this unit proves the sweep finds and classifies them,
  nothing more.
- Actually slimming AGENTS.md (later unit: progressive loading with load triggers).
- External linters / new dependencies (the original's rungs do not apply).
- The style sweep of the claude.dev article (emphasis/verbs) — separate unit.
- Changing `journal-corpus` sensor behavior.
- A new shipped skill: the mechanism extends the existing product-audit
  dimension + runner subcommand (#746's non-goal stands).
- No backward-compat shim for the sweep's pre-run invocation — IR6: the sweep
  gains its invocation in the change that ships it, nothing older survives.

## Risk tier

The unit's ceremony is proportional to risk, and the tier is **computed, never
chosen**: `runner ceremony tier classify` reads the change's paths and
contents and emits `passive | standard | high` (owner:
`skills/execute-phase/references/risk-tiers.md`, block `risk-tier-verdict@1`).
Copy the verdict below verbatim; a tier written from memory is not a tier.

- **Tier** — `standard` · **Task Size** — `{understood: true, contained_risk: "contained", resumable_from_diff: true, ceremony: "unit-doc", verification: "gates"}`
- **Named high-risk item** — `none — not a high-tier unit`

## Future

Ideas the user deferred ("down the road I'd like…"), captured verbatim with a
date and a status: `open`, `planned`, or `discarded <YYYY-MM-DD>`. This unit
never implements, specs, or tasks a row here. Write `none` when nothing was
deferred. Reviewed at unit close, on session resume, and whenever later work
returns to the same area — each open row is then offered as
plan-now / keep-deferred / discard.

- 2026-12-18 — open — the *conversion* of this repo's reported candidates
  (the issue's own declared follow-up, to be filed from AC1's table at
  acceptance time — this unit only reports them).
- 2026-12-18 — open — actually slimming AGENTS.md via progressive loading
  with load triggers (the issue's Out-of-scope row 2; rides #748's method).

## Future cost

Standing obligations this unit imposes on future work. Each row: the rule + who it binds.

- The rung vocabulary's values are closed (`MATERIALIZATION_RUNGS`) — every
  emitter and consumer imports the schema const; a new rung is a schema change
  with parity in the same PR (binds: future sweep changes, review gates).
- The `Enforced by:` back-pointer is opt-in prose beside an already-pinned
  statement; a statement citing a carrier must name a surface that exists —
  the citation-resolution obligation rides the review (binds: authors of
  later conversions; when the conversion unit lands, its own suite may assert
  resolution).
- The shrinking-only baseline ledger binds every later candidate sweep: an
  entry in a baseline may not grow; it may only shrink — a sweep that sees a
  baseline entry no longer violating reports the failure state (binds: the
  sweep's own future runs and the owner who curates the baseline).

## Applicable tests

The tests this unit will run (triage-decided). Write exactly
`n/a — no tests step for this unit` when there is none.

- Schema: parity for the new vocabulary (the schema package's published-
  vocabulary-parity suite) + the candidate-field shape check.
- Crate: a suite for the sweep command (fixture targets: declared, undeclared,
  absent-declaration `n/a` receipt, skip counting, rung classification
  ordering by cheapest-sufficient, the baseline-failure check) —
  `packages/agentic-workflow/test/` beside the module.
- Product-audit prose: no behavior suite (docs) — dry-run verified in evidence.

## Known pre-existing issues

Each: `<issue/observation>` + explicit `affects` or `does-not-affect` this unit.
A red gate is never excused by an unrecorded issue.

- The guide (AGENTS.md) runs at 75,467 B vs the 32,768 B host ceiling, saved
  only by `host-byte-split` — affects this unit only as the *context the sweep
  reports on* (the surplus prose is exactly the candidate pool); the guide's
  budget state is #748's unit, not this one's.
- The AOT/dev-run parity task (#1045 D2 follow-ups in the roadmap) —
  does-not-affect: this unit changes no runner dispatch mechanics.
- `workflow-status`/machine-ledger telemetry rows appear as separate
  `chore(telemetry)` commits from the pi extension sink — does-not-affect:
  those are machine-ledger commits (auto zone, telemetry class), not lane artifacts.

## Tasks

P1…Pn with stable IDs, one line each, smallest first. Final task is verification
when the unit has behavior. Each task carries its validator — a backticked
command plus its expected outcome (for example
``(validator: `node --test scripts/x.test.mjs` exits 0)``) — an
`(Implements: S1, S2)` line naming the requirements it delivers, and may carry a
nested `Relevant files: <path, path…>` line naming that task's read set:
**metadata, never a task**.

- P1 — Schema: add `MATERIALIZATION_RUNGS` (closed const, alphabetical, with
  its doc comment naming the ladder's invariant shape) + the rung candidate
  field; red-first parity + shape suites (validator: `bun test
  packages/agentic-workflow-schema/test/` exits 0 after the red commit flips
  green)
  (Implements: S4)
  - Relevant files: packages/agentic-workflow-schema/src/vocabularies.ts, packages/agentic-workflow-schema/test/
- P2 — Crate: the on-demand sweep command (name fixed at design; fixture targets
  for declared-source, declared-nothing `n/a`, skip counting, rung ordering,
  baseline-failure check, `Enforced by:` receipt cells; stderr feedback per
  IR12) — red-first suite beside the module (validator: `bun test
  packages/agentic-workflow/test/` exits 0)
  (Implements: S1, S2, S3, S5, S6)
  - Relevant files: packages/agentic-workflow/src/, packages/agentic-workflow/test/, packages/agentic-workflow/src/runner/runner-commands.ts, packages/agentic-workflow/src/runner/help.ts
- P3 — Skills/docs: product-audit sweep section cites the ladder + on-demand
  command; crate README contract row; this repo's declaration rows (where
  convertible prose lives, where carriers land); roadmap row + docs step
  (validator: `bun scripts/local-gate.ts` exits 0)
  (Implements: S2, S3, S7)
  - Relevant files: skills/product-audit/references/AUDIT_DIMENSIONS.md, packages/agentic-workflow/README.md, docs/
- P4 — Verification: AC1 live run over this repo (candidate table reported,
  follow-up issue filed); AC2 fixture run; AC3/AC4 gate runs (validator:
  `bun scripts/local-gate.ts` exits 0)
  (Implements: S1, S2, S3, S4, S5, S6, S7)
  - Relevant files: docs/features/1050-materialization-gap-rungs/

The link grammar (`task-spec-link@1`): every task bullet names the requirements
it delivers on its own `(Implements: …)` line, and `phase-lint` refuses a bullet
with no link, a link to an undeclared id, and a base requirement no bullet
implements.

```text
task-spec-link@1
kind | shape | what it orders
link | (Implements: S<n>, S<m>, …) | the requirements this task delivers; metadata, never task text
```

The citation-closure grammar (`citation-closure@1`): the two cells the closed
citation set adds beside the link grammar. A scaffold task cites its planned
consumer on its own `(Planned consumer: <surface, surface…>)` line; every named
surface resolves against the unit folder's `decisions.md` `residual-promise@1`
rows, and an unresolved or quarantined one refuses the plan by name. A
criterion no task serves records its skip on the requirement line as
`(skip: <reason>)`; the reason must be present — a reasoned skip closes the
`spec-unlinked` refusal, an empty reason refuses (`spec-skip-unreasoned`).

```text
citation-closure@1
kind | shape | what it orders
planned-consumer-cell | (Planned consumer: <surface, surface…>) | a scaffold task's citation; the named surfaces resolve against the unit folder's decisions.md residual-promise@1 rows, and an unresolved or quarantined surface refuses by name
requirement-skip-marker | (skip: <reason>) | a criterion served by no task records its skip; the reason must be present — a reasoned skip closes the refusal, an empty reason refuses
```

The follow-up conversion unit is the declared planned consumer of P4's
candidate inventory — registered as a `residual-promise@1` row in
`decisions.md` at design, since the issue directs filing it from AC1's output
at acceptance time.

### Planning evidence

One row per Engineering claim (the closed column order and vocabularies are owned
by `skills/pre-execution-review/references/LEDGERS.md`). Embedded here for XS/S
units; for M/L the ledger lives in the unit folder's `planning-evidence.md` and
this section names it instead — never both.

`scope: medium` → the ledger lives in
[planning-evidence.md](planning-evidence.md) (empty at triage; filled by the
plan step).

### Obligations

One row per normative behaviour, compatibility invariant, affected use case, and
required failure state (`obligation-id | authority-source | affected-use-case-or-invariant | phase | task |
implementation-owner | validator | required-evidence | status`). Embedded here for XS/S
units; for M/L the ledger lives in the unit folder's `planning-obligations.md`
and this section names it — never both. Before the unit ships, every row is
`verified` (or an evidenced `n/a`).

`scope: medium` → the ledger lives in
[planning-obligations.md](planning-obligations.md) (empty at triage; filled by
the plan step).

## Triaged steps

> Paste the `## Triaged steps` block from `runner unit-route --triage <slug>`
> here verbatim. This block is the machine's authoritative step list; the lane
> never re-derives or reorders it (owner: `skills/unit-lane/SKILL.md` §Turn contract).

```text
TRIAGE — 1050-materialization-gap-rungs (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs, release
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap, release: strong
Skipped: none
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: active (leg 1)
```

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed
yet. A folded row leaves this table and becomes a `## Log` line. Rows are appended
by `review-change` and `triage-issue` — the writers the `review-findings` truth
class of the ownership map (`skills/pre-execution-review/references/LEDGERS.md`)
declares; this section is that ledger's collapsed carrier, never a second ledger,
and no other writer touches it.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

Append-only. `L1` is the request verbatim; every later line carries one kind
token from the closed set in `log-kind@1` below.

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

- **L1** — 2026-12-23, the request, verbatim:
  ```
  --from-issue #1050
  ```
  (issue #1050 read verbatim via the guarded forge route; its Goal/Context,
  In-scope 1-7, Out-of-scope rows, Non-negotiables 1-6 and AC1-AC4 are the
  authoritative carrier of S1-S7 and the AC set above.)
- **E1** — 2026-12-23, `agentic_workflow_run forge-read issue 1050` · exit 0 ·
  issue read: title + full body, 0 stripped fields.
- **E2** — 2026-12-23, `agentic_workflow_run memory probe` · exit 0 ·
  `MEMORY PROBE — degraded` (session-ambiguity failed:doctor-error,
  ambiguous_active_runtime_sessions 2 findings; sync_target_closed_space 20
  findings) — recorded, keep working.
- **E3** — 2026-12-23, `agentic_workflow_run ceremony tier classify` · exit 0 ·
  tier `standard`, reason `empty-change` (fail closed upward, no paths named
  pre-diff), task_size `{understood: true, contained_risk: "contained",
  resumable_from_diff: true, ceremony: "unit-doc", verification: "gates"}`.
- **E4** — 2026-12-23, `agentic_workflow_run setup-env --check` + `bun install` +
  schema/crate builds · exit 1 → provisioned → exit 0 pass · misses repaired
  (`serena-cache`, `serena-local-override`, `schema-dist`, `pi-crate-modules`,
  `dogfooding-vehicle` written), tree provisioned for the suites.
- **E5** — 2026-12-23, `agentic_workflow_run relay check
  1050-materialization-gap-rungs` · exit 0 · `verdict: PASS` (packet valid;
  transport `pi-web (auto: bridge present)`; the cheap tier's route is
  unresolved in the global file — no model reference to print, the host seam
  fills the dispatch); `relay budget` · exit 0 · `measured: 836 est / ceiling:
  1200 est` PASS.
- **E6** — 2026-12-23, `agentic_workflow_run charter state --guide AGENTS.md
  --slots "Active objective,Standing requirements"` · exit 1 · both slots
  `absent` — the headlight read degraded out loud; re-read with this repo's
  own slot names (`Repo purpose,Testing strategy`) → filled 2 (INV-011). The
  unit advances `Repo purpose` (the custom pi runner applying everything in
  order: an on-demand deterministic sensor is exactly that surface) —
  alignment recorded without a re-ask.
- **D1** — 2026-12-23, owner-side design decisions D1–D8 recorded
  (decisions.md) — the issue + tree settled every claim (questions: none);
  the relay seam answer stays the owner's.
- **P1** — 2026-12-23 04:59, unit cut + fused design/plan pass complete ·
  commit `6e8696843` (unit cut) + `abd5ef1ea` (fused pass) — next: execution.
- **E7** — 2026-12-23, `ask_user relay_seam` · answered · the owner selected
  **relay legs** for the execution phases (1 of 1 answered; none left
  unanswered) — the packet moves `Active`, leg 1 = P1, 5 legs total.
- **D9** — 2026-12-23, relay seam answered: relay legs (decisions.md D9).
- **P1** — 2026-12-23 (relay leg 1), Task P1 — the schema rung vocabulary:
  `MATERIALIZATION_RUNGS` (closed, sorted, frozen; `existing-gate`,
  `new-suite-gate`, `published-vocabulary`, `soft-by-design-prose`) +
  `MaterializationRung` exported from
  `packages/agentic-workflow-schema/src/index.ts`, the `normative-surfaces@1`
  row `materialization-rung-vocabulary` in AGENTS.md, the guide budget re-pin
  (864 lines / 262 machine / 18,905 est), the `.changeset/1050-…` minor intent,
  and the generated roadmap row `1050` via `docs-generate`. Red-first: suite
  at `ae2b4527a` (observed red: `Export named 'MATERIALIZATION_RUNGS' not
  found`) → the implementation commit below.
- **E8** — 2026-12-23, `bun packages/agentic-workflow-schema/test/materialization.test.ts`
  · red at `ae2b4527a` (missing export) → green at the P1 commit · 6 pass.
- **E9** — 2026-12-23, `bun test
  packages/agentic-workflow-schema/test/vocabulary-parity.test.ts` · exit 0 ·
  38 pass / 0 fail; `bun test
  packages/agentic-workflow-schema/test/normative-drift.test.ts` · exit 0 ·
  24 pass / 0 fail; `bun run --cwd packages/agentic-workflow-schema test` ·
  exit 0 · 1263 pass / 0 fail.
- **E10** — 2026-12-23, `bun scripts/local-gate.ts --jobs 4 --push-base HEAD`
  · exit 0 · `local-gate: PASS — 26 step(s)` (docs-generated-projection,
  unit-lineage, skill-context documents and root suite green).
- **P2** — 2026-12-23 (relay leg 2), Task P2 — the on-demand `materialize-audit`
  sweep command in the crate: `packages/agentic-workflow/src/materialize-audit/index.ts`
  (contract `materialization-receipt@1`), registered in `runner-commands.ts` +
  `help.ts`, the crate README Commands row + generated usage token, the
  `runner-contract` RUNNER.md row, the `normative-surface-grammar` inventory
  claim for the P1 `materialization-rung-vocabulary` row, and the `.changeset`
  crate bump + reading-coverage pre-spec row. It reads the target's own
  declarations (documentation map section + charter `Architectural boundaries`
  slot / `Working rules`) through the shared `sectionBounds` reader, answers
  `n/a` on an undeclaring target, classifies candidates on the published
  `MATERIALIZATION_RUNGS` ladder cheapest-sufficient first, carries the
  `Enforced by:` back-pointer cell and `materialized:` carrier, applies
  exact-or-skip admission with counted skips, and reports a stale shrinking-only
  baseline entry (`baseline-stale`). Red-first: suite at `da939a632` observed
  red (`Cannot find module '../src/materialize-audit/index.ts'`) → green at
  `6c3cafef5`, then two follow-up fixes (`857c8aa46` statement extraction
  tightened to rule markers; `2e036aba4` section reads routed through
  `sectionBounds` after `structural-sibling-pins` refused the inline `## ` search).
- **E11** — 2026-12-23, `bun test packages/agentic-workflow/test/materialize-audit.test.ts`
  · red at `da939a632` → green at `6c3cafef5` → 9 pass / 0 fail at `2e036aba4`
  (covers the `n/a` receipt, the declared sweep + rung values, skip counting,
  rung ordering, the `Enforced by:` cell, the baseline-stale row, IR12 stderr
  separation, determinism/no-write and the usage-error exit 2).
- **E12** — 2026-12-23, `bun run --cwd packages/agentic-workflow typecheck`
  · exit 0 · `No type errors in 442 files`; the surface-pinning suites
  (`runner.dispatch`, `cli.surface`, `cli.help`, `prose-gate-inventory`,
  `runner.distribution`) 75 pass / 0 fail; `bun scripts/red-first.ts` PASS,
  0 findings; `bun scripts/version-parity-gate.ts --content` PASS.
- **G1** — 2026-12-23, `bun scripts/local-gate.ts --jobs 4 --push-base HEAD`
  · exit 0 · `local-gate: PASS — 24 step(s)` at `2e036aba4` (the wall note
  `386s` over 180s is load from concurrent runs, not a failing step).
- **P2 (remaining)** — candidate extraction still picks narrative bullets from
  `docs/LOGS.md` as `skipped` rows (noise in the live AC1 run); tightening the
  prose-source extraction over narrative carriers belongs to P3/P4.
- **P3** — 2026-12-23 (relay leg 3), Task P3 — the skills/docs revision plus the
  sweep's own extraction cleanup: `skills/product-audit/references/AUDIT_DIMENSIONS.md`
  gains the on-demand `runner materialize-audit <repo>` paragraph, the
  `MATERIALIZATION_RUNGS` rung ladder and the `Enforced by:` back-pointer /
  shrinking-only baseline paragraph (cites IR11 as the one-owner rule's owner; the
  row's command column now names the on-demand command), the crate README's
  `materialization@1` block widens with the sweep receipt rows (`sweep.contract`,
  `sweep.row`, `sweep.rung`, `sweep.enforced-by`, `sweep.baseline-stale`,
  `sweep.absence`, `sweep.tally`), and the guide's `materialization-grammar`
  machine column gains `materialization-rung` beside its three consts. The
  sweep also stopped three kinds of false candidates the live AC1 run exposed:
  narrative carriers (`docs/LOGS.md`, `docs/ROADMAP.md`) are read as context,
  never swept; a placeholder `soft-by-design: <reason>` is no declaration; and a
  `materializable: #<n>` issue target is a filed unit, never a published-vocabulary
  carrier. Red-first: `9f010d942` (placeholder + narrative cases observed red),
  `874c113a8` (`#<n>` issue-target case observed red) → `eb27f4100` (`fix(crate)`).
  Budget pins re-based for the guide (`estimateMax` 18905 → 18911, the cell edit
  spends 6) and the product-audit route (`routeEstimateMax` 18227 → 18864,
  `routeLinesMax` 1000 → 1034, the manifest's own ×1.10 arithmetic over the
  measured 17149 / 940).
- **E13** — 2026-12-23, `agentic_workflow_run materialize-audit .` (AC1 live run
  over this repo) · exit 0 · `verdict | PASS` · `tally | candidates 16 | skipped 2 |
  existing-gate 9 | published-vocabulary 0 | new-suite-gate 0 | soft-by-design-prose 5 |
  baseline-stale 0` — 16 rung-classified candidates (9 existing-gate: the guide's
  `materialized:` gates; 5 soft-by-design-prose: the guide's `soft-by-design:` laws;
  2 skipped: `IR10-…`/`IR11-…` carrying `materializable: #644`/`#646`), narrative
  noise gone, no `#<n>` artifact.
- **E14** — 2026-12-23, `bun test packages/agentic-workflow/test/materialize-audit.test.ts`
  · 12 pass / 0 fail (AC2 fixture runs: `n/a` receipt on an undeclaring target,
  declared sweep, skip counting, rung ordering, `Enforced by:` cell, baseline-stale,
  placeholder/narrative/`#<n>` cases, IR12 stderr, determinism, usage exit 2).
- **E15** — 2026-12-23, `bun test packages/agentic-workflow-schema/test/materialization.test.ts`
  · 6 pass; `bun test packages/agentic-workflow-schema/test/vocabulary-parity.test.ts`
  · 38 pass; `bun test packages/agentic-workflow-schema/test/normative-drift.test.ts`
  · 24 pass (AC3: the rung vocabulary is machine-checked, schema export + parity
  green).
- **G2** — 2026-12-23, `bun scripts/local-gate.ts --jobs 4 --push-base HEAD`
  · exit 0 · `local-gate: PASS — 24 step(s)` at `f6c1c0801` (AC4: budgets +
  local gate green; `check-skill-context` route budget passes after the re-base).
- **D10** — 2026-12-23, this repo's declaration for the sweep is the guide's own
  `## Documentation map` (prose sources: the 18 paths the map names) and `## Working
  rules` + the charter's `Architectural boundaries` slot (carrier destinations) —
  `declaredProseSources(AGENTS.md)` = 18, `declaresCarrierDestination(AGENTS.md)` = true;
  the sweep reads exactly that declaration and never a hardcoded path. *unit-only*
- **E16** — 2026-12-23, `agentic_workflow_run dimension-regression --root . --base
  origin/main` · exit 1 → after this `## Log` evidence line · the push range touches
  2 review surfaces (the product-audit reference among them); the gate asks for this
  committed `runner dimension-regression` run line, which the re-run now reads.

- **P5** — 2026-12-23 (relay leg 5), review-attempt-1 correction batch: `--guide` refused by name — red-first suite case at `13f5d5f38` (observed red: exit 0 absorb), the fix at `aa40e975b` (the sweep refuses with exit 2 + `--guide is not supported; the guide is the target's AGENTS.md`, and the flag is un-advertised: module usage line + `USAGE` const, help.ts flags, crate README Commands row, RUNNER.md row); O2/O6 obligation cells moved `planned` → `verified` (verified by review attempt 1, receipt committed below); the pointer2 independence advisory disposition recorded in decisions.md D11 (not carried — admission-contract change left to the owner).
- **E17** — 2026-12-23, `bun test packages/agentic-workflow/test/materialize-audit.test.ts` · red at `13f5d5f38` (the `--guide` absorb reproduced: exit 0, no refusal) → green at `aa40e975b` · 13 pass / 0 fail; `bun test packages/agentic-workflow/test/cli.surface.test.ts` · 13 pass; `runner.dispatch` + `aot-compiled-surface` · 17 pass; `bun run --cwd packages/agentic-workflow typecheck` · exit 0; `bun scripts/red-first.ts` · 0 findings; `bun scripts/version-parity-gate.ts --content` · PASS; `bun scripts/invocation-drift.ts` · PASS (1 usage string · 168 skill files).
- **E18** — 2026-12-23, live probes over the fixed binary: `materialize-audit <dir> --guide docs/OTHER.md` · exit 2 · `--guide is not supported; the guide is the target's AGENTS.md` + the usage line, no receipt on stdout (the blocker's reproducer now fails closed); a declared toy target without the flag · exit 0 · receipt renders as before (1 existing-gate candidate, two pointer cells, tally unchanged).
- **R1** — 2026-12-23, review attempt 1 of 3 (fresh context, relay leg 4) · HEAD `f69c42a8b` · verdict NEEDS-DECISION (1 blocker: the advertised-and-ignored `--guide` flag; 1 advisory: pointer2 independence) · gate exit 0 (24 steps). Receipt committed at the correction leg: `docs/features/1050-materialization-gap-rungs/external-verify.md`. Attempt 2 = delta verdict on `f69c42a8b` → the correction tip.
- **R2** — 2026-12-23, aw-review delta verdict (attempt 2 of 3, fresh context, relay leg 6) · base `f69c42a8b` · head `199603d65` · verdict **VERIFIED** (0 blockers, 0 new advisories, 1 Known row: the D11 pointer2 advisory, dispositioned, not elevated) — blocker reproducer fails closed (exit 2, named refusal), plain-sweep tally exact-match with E13, red-first ordering verified, sibling sweep clean. Receipt appended to `external-verify.md` (committed `db961b15b`). Review budget: 2 of 3 used.
- **G3** — 2026-12-23, the review's producer gate (gate-ran@1) · HEAD `cf6a02004` · `gate-receipt run` (local-gate via bun runtime) · exit 0 — 21 steps PASS, 0 skipped, manifest `35bb01dd10c9757a7c86e0965090a4eb517e9e28eb4c4bd3494d2e8351d6545c`; first attempt degraded honestly (the emitted runner spawned the gate under node against `scripts/local-gate.mjs` — module not found; re-run under the `AGENTIC_WORKFLOW_RUNTIME=bun` crate entry resolved it green).
- **R3** — 2026-12-23, review-change cycle 1 (relay leg 6, fresh context — the lane's merge-mandatory review; compressed-lane fused pass + isolated review-verify) · HEAD `cf6a02004` · scope: branch diff vs origin/main (28 files, +2080/−9; merge-base `4200d11c9`). Axes run: code (correctness/simplification/dead code/duplication — clean; notes: baseline substring match, D11 pointer2 duplication report-only), security (read-only fs over target-declared paths, containment-checked, no eval/spawn/network, flat regexes — clean), verify (isolated pass: AC1–AC4 all exercised, own probes incl. refusal on missing guide, deterministic receipts, ladder ordering live — PASS, 1 WARNING: R3 `new-suite-gate` unreachable from prose classification by design, exact-or-skip admission leaves unbound conventions as skipped rows; conversions are the declared follow-up issue), perf (flat single-pass sweep + sort — no regression). Skipped: design/a11y/brand/seo — no UI/web surface (CLI/library project). Citation step: `ceremony review cite` → verdict pass, 17/17 rows (13 machine rows current on gate receipt manifest `35bb01dd10c9…` produced this session — G3; 4 prose-only). Self-supervising-diff: 3 typed findings (AGENTS.md inviolable-rules, GATE_INVENTORY.md gate-inventory, schema vocabularies) — read against the unit's own frozen design: the normative-surfaces row + GATE_INVENTORY scope claim + the `MATERIALIZATION_RUNGS` export are exactly the declared S1–S4 deliverables the issue owns; admitted as the declared supervised change, routes `decision-required → owner` (standing acceptance: the unit's charter authorizes precisely these edits; nothing outside the declared set moved). Machine-ledger prelude: this review's own telemetry rows (the sink). Completeness: S1–S7 → AC1–AC4 evidenced (E7–E18, G1–G3); coverage table: AC1 materialize-audit live run met; AC2 fixture suite 13 pass met; AC3 schema suites + vocabulary-parity (gate step) met; AC4 gate receipt PASS 21 steps at head met. Debt: none. Manual verification: none beyond CI (no UI). **Decision: REVIEW-PASS** (0 fix-now findings).

## Next

The fused design/plan pass is recorded (D1–D10, INV-001–016, CLAIM-001–003,
PE-001–005, ac-hash frozen); legs 1–3 delivered P1 (schema rung vocabulary), P2
(the `materialize-audit` crate sweep command) and P3 (the skills/docs revision +
the extraction cleanup), with P4's AC evidence run (E13–E16, G2). Leg 4 ran the
fresh-context final review (attempt 1: NEEDS-DECISION, one `--guide` blocker);
leg 5 landed the correction batch (P5, E17–E18, D11) and the receipt. Remaining:
the delta review (attempt 2, blocker + delta diff `f69c42a8b` → tip + spot
check), then the PR close-out (PR #1122 open with `Closes #1050`; roadmap row
already settled).

## References

Issues, roadmap rows, related material. The PR closes absorbed issues via `Closes #N`. `none` if empty.

- PR: https://github.com/gtrabanco/agentic-workflow/pull/1122
- Issue #1050 — this unit (roadmap row registered at the docs step).
- Issue #746 (done, PR #795) — the materialization-gap sensor; the dimension
  this unit extends.
- Issue #748 — progressive-loading second pass; this unit's candidate table is
  its phase-1 spike; coordinate, never interleave (its roadmap note).
- Issue #808 / PR #846 — machine-region-retirement: the report-command and
  zero-consumer precedents.
- Custodian (2026-12-14) — "materialization-gap rungs" priority entry.
- `docs/research/ATTRIBUTION.md` lines 41-42 — the deterministify (idea
  adapted) and claude.dev (evidence only) attributions.
- `docs/pre-spec/2026-12-23-1050-materialization-gap-rungs.md` — the pre-spec.
