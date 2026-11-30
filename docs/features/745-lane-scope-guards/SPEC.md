---
# Uncomment and set the keys the unit needs; until type/scope are set, the readers fall back to the folder
# (type) and to the requirement count (scope).
# type: feature | fix | docs | chore
# scope: trivial | xs | small | standard | medium | large | xlarge
# ac-hash: <sha256 of the ## Acceptance criteria section — the design step writes it>
# roadmap_summary: <one line shown in the roadmap's Summary/Notes cell; unset falls back to the One-line>
# ---
type: feature
scope: small
roadmap_summary: Issue [#745](https://github.com/gtrabanco/agentic-workflow/issues/745) (M): two scope guards in the lane's definition stages — the design step's objective-alignment row (asked once when the charter's Active-objective slot exists, an explicit `n/a` skip when it doesn't) and the plan stage's closed task→criterion citation check (every task cites the criterion it serves, every criterion served by ≥1 task or an explicit written skip, scaffold tasks cite their planned consumer through `residual-promise@1`), deterministic, red-first, failing closed by name.
---

# 745 — lane-scope-guards

> One-line: two scope guards in the lane's design/plan stages — an objective-alignment row and a closed task→criterion citation check — so a lane ships the whole thing, not half of it and not 300 unplanned things.

```text
doc-provenance@1
written_by: agentic-workflow@4.10.1
schema: @gtrabanco/agentic-workflow-schema@4.10.1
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

`#745` — tracked issue in the project's forge, closed by this unit's PR via
`Closes #745`.

- **Objective.** Two behaviour guards in the lane's design and plan stages: an
  objective-alignment row that anchors the design step's ask stage to the
  charter's Active-objective slot (#743, soft order), and a closed
  task→criterion citation check that enforces the bidirectional parentage the
  `(Implements: S#)` links already claim — deterministic, red-first, failing
  closed by name.
- **Why.** The over-engineering / half-built pair is the same coin measured in
  the 2026-11-27 requirements-quality study: webs' feature 54 (a 13-rung ladder
  folded in one PR), sosfelinosbasti's fix #111 (an 825-file diff, ~95% style,
  hiding a production-crashing HIGH) and the silent-endpoint substitution found
  only by #262's audit — while the honest SPECs showed the gap is that
  definitions could not see scope, not sloppy people. ISO 26262-style
  bidirectional task↔acceptance coverage is the classical-traceability
  precedent (adopted project-wide by #590's coverage-gap sweep); inside a unit
  is its smallest adequate form.
- **User outcome.** A lane is trusted: the alignment answer is the owner's and
  is asked once, an uncited task or an unserved criterion is refused (or
  classified as a review finding) naming the gap, and a complete plan passes
  regardless of the project's domain.
- **Context.** The mechanism is deliberately deterministic — the completeness
  check is a script, not a model opinion; the decision substrate (#444) is
  excluded by both units' discipline tests (a decision call may never become a
  gate/receipt/verdict producer).

## Specs

Requirements, each numbered `S#` and quoting the requester's own words verbatim
between the quote markers. Cut one requirement per distinct ask, in the order the
request states them. **A later correction is appended under its own id**
(`S1a`, `S2a`, …) and never rewrites the id it corrects — that is what makes the
change diffable: a correction moves one line, everything else stays put.

**S1 — two definition-stage guards, executor-trusted.**
> Two behaviour guards in the lane's **design and plan stages** so that `/unit-lane feature 08` can be trusted to ship the whole thing, not half of it and not 300 unplanned things

**S2 — objective-alignment row in the design step.**
> 1. **Objective-alignment row in the design step**: when the charter's active-objective slot (#743, soft order) exists, the design step's ask stage records one question — *does this unit serve the active objective? If not, why is the work happening now?* The answer lands as a `decisions.md` D-row (no new carrier). Absent slot = recorded `n/a` skip with the reason. Always asked, never inferred (ask-don't-infer).

**S3 — closed task→criterion parentage as a completeness check.**
> 2. **Task→criterion parentage as a completeness check**: the unit-doc Tasks already carry `(Implements: S#)` links; nothing enforces them. This unit makes the citation set **closed**: every task cites the criterion it serves; every criterion is served by ≥1 task (or records an explicit written skip); scaffold tasks cite their planned consumer instead (the `residual-promise@1` vocabulary from #438 — `andamio`/planned-consumer, never an orphan). An uncited task or an unserved criterion fails the plan-side gate with a named gap, or is classified by review as a finding — never silently accepted.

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

From the request's acceptance criteria (#745 §Acceptance criteria — owner-authored,
consumed verbatim; numbering added for task links, none invented):

- **A1 — red-first ordering**: the check's suite lands alone, observed red on the leaks
  it judges, then the producer lands observed green (`E` lines with both SHAs in the
  unit doc).
- **A2 — named-gap refusal**: a plan with an uncited task, or a criterion served by no
  task, is refused (or reported as a finding) naming the gap; a complete plan passes
  regardless of the project's domain.
- **A3 — one alignment answer**: the alignment question appears only when the
  objective slot exists (absent slot = explicit skip with reason), it is asked once,
  and the answer persists in `decisions.md` — plan phases never re-ask it.
- **A4 — surfaces stay in budget**: `normative-surfaces@1` covers any grammar cell;
  `check-skill-context` route budgets stay within ceilings; root suites + touched
  package suites pass.

## Impact

What the change touches beyond its own files: what consumes this unit's
deliverables, what this unit consumes from others, what stops being true when
the change lands (comments, docs, declared validators, narrations naming the
old shape), and what must be asked before touching something live on the other
side. Cut at plan time — the executor sweeps this surface, it is not
rediscovered at review.

## Surfaces

The batch scheduler's lane keys this unit occupies:

- `skills/unit-lane/references/DESIGN.md` (ask stage — the objective-alignment row)
- `skills/unit-lane/references/PLAN.md` (task fields — the citation rule)
- `scripts/<plan-side-check>.mjs` + its sibling suite (name and location decided at design)
- `template/docs/features/_TEMPLATE/SPEC.md` + `template/docs/fix/_TEMPLATE/SPEC.md` (`task-spec-link@1` cells, if the grammar gains the completeness cell)
- `AGENTS.md` (`normative-surfaces@1` rows, updated in the same PR)
- `packages/agentic-workflow-schema` (only if a grammar change is mirrored)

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
| `<the surface, endpoint or data consumer>` | `<how this unit links / routes / enables / imports / registers it>` | `<where it landed>` or `n/a` |

A unit with nothing to wire is valid, and an empty table without the stated
reason is a gap, never the honest default: one `n/a` row with its reason in a
line answers the section the way an empty Retirements answer must state
why nothing can be removed.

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
| `<a11y, security-by-default, error states, observability, i18n-and-copy — or the project's platform-native equivalents>` | `<every surface>` or `<the named surface / endpoint>` | `<covered where / how>` or `n/a` |

When the project's charter carries no `Standing requirements` list (the slot
answers `slot absent` or `none`), the section degrades to one recorded
`manual:` review obligation: a row records that the charter names no standing
list, and each remaining row is answered from the request alone or `n/a`.

## Retirements

What this unit makes obsolete: every surface, token, pane, helper, contract or
narrative it **retires**, each with its replacement or its no-consumer evidence
(`rg -c '<the removed name>' <scope>` → 0; `grep -c` is the fallback when rg is
absent). A **strictly additive** unit answers with its computed surface
inventory instead — `runner residual-classify --inventory --base <rev>`
prints one row per added surface (manifest, diff-derived) with the state the
plan decides for it, and that table is the anti-divergence receipt. A
retirement is legitimate only in the `orphan` state: `andamio` binds it behind
the recorded planned-consumer promise and `half-built` routes to resume, so a
retire records the classifier's receipt plus the dated decision row and a later
unit reclaims the name with that evidence. A surface that lands with no
consumer yet records its **named planned consumer** — the only thing that
turns `orphan` into `andamio` at the next sweep — in the unit folder's
`decisions.md`, in the declared block `residual-promise@1` (`surface |
consumer | date | owner`); a promise the classifier cannot resolve refuses as
`ambiguous` instead of guessing. An empty answer states *why nothing can be removed*,
so the omission is a reason rather than a gap. Cut at plan
time — a retirement is a planned task with its negative-capability pin, never a
review-time discovery.

## Non-goals

What this unit is NOT. Findings discovered during implementation never expand scope.

- No driver work: #669 (`/flow`/`/draft`) is untouched; its bounded prompts consume
  whatever the conductor prose owns when they execute.
- No ceremony growth for prose-only units.
- No new skill.
- No decision-substrate consumption (#444) — a decision call may never become a
  gate/receipt/verdict producer.
- No change to EXEC-side phases' mechanics beyond the one gate/citation rule.
- No model call anywhere near the completeness check — deterministic only.
## Risk tier

The unit's ceremony is proportional to risk, and the tier is **computed, never
chosen**: `runner ceremony tier classify` reads the change's paths and
contents and emits `passive | standard | high` (owner:
`skills/execute-phase/references/risk-tiers.md`, block `risk-tier-verdict@1`).
Copy the verdict below verbatim; a tier written from memory is not a tier.

- **`passive`** — documentation, images, comments, prose with no executable
  effect. This unit doc is **not created at all**: the readback lives in
  `docs/passive/<id>.md` (block `passive-record@1`: id, tier, paths, readback,
  gate), and the project's deterministic gate is the whole verification.
- **`standard`** — the ceremony this document describes.
- **`high`** — this document **plus** the named high-risk item from the
  verdict's `signals[]`, quoted in `## Impact`, plus the full review pass.

**Task Size = Understood + Contained risk + Resumable-from-diff.** File counts
never decide.

- **Tier** — `<passive | standard | high>` · **Task Size** — `<verdict.task_size>`
- **Named high-risk item** — `<signals[0] or "none — not a high-tier unit">`

## Future

`none` — nothing was deferred; the issue's Out-of-scope list carries the boundary

## Future cost

Standing obligations this unit imposes on future work. Each row: the rule + who it binds.

## Applicable tests

Triage-recorded; this unit's own suite is the red-first pair named at plan time:
- the plan-side check's suite (`scripts/<check>.test.mjs`, name decided at design) — red landing, then green;
- root gate suite subset via `bun scripts/local-gate.mjs`'s offline pre-push subset at close;
- `bun scripts/check-skill-context.mjs --routes` (outcome of the budget change).
## Known pre-existing issues

- `MEMORY PROBE — degraded` (session-ambiguity · `sync_target_closed_space`) at unit start, 2026-11-30 — affects the unit's own memory saves (recorded in Evidence), does-not-affect any unit code path.
- `memory instance-id` answered `a660a8164fa20958548cee2df85554af` (engram 3.7.2 serving the capability) — does-not-affect.
## Tasks

P1…Pn with stable IDs, one line each, smallest first. Final task is verification
when the unit has behavior. Each task carries its validator — a backticked
command plus its expected outcome (for example
``(validator: `node --test scripts/x.test.mjs` exits 0)``) — an
`(Implements: S1, S2)` line naming the requirements it delivers, and may carry a
nested `Relevant files: <path, path…>` line naming that task's read set:
**metadata, never a task**. `phase-lint` accepts these bullets and full
`## P<n> —` blocks alike (owner: `skills/phase-contract/SKILL.md`), and a file
absent from the list is never out of scope for the executor.

- P1 — <task> (validator: `<command>` exits 0)
  (Implements: S1, S2)
  - Relevant files: <path/to/file>

The link grammar (`task-spec-link@1`): every task bullet names the requirements
it delivers on its own `(Implements: …)` line, and `phase-lint` refuses a bullet
with no link, a link to an undeclared id, and a base requirement no bullet
implements.

```text
task-spec-link@1
kind | shape | what it orders
link | (Implements: S<n>, S<m>, …) | the requirements this task delivers; metadata, never task text
```

### Planning evidence

One row per Engineering claim (the closed column order and vocabularies are owned
by `skills/pre-execution-review/references/LEDGERS.md`). Embedded here for XS/S
units; for M/L the ledger lives in the unit folder's `planning-evidence.md` and
this section names it instead — never both.

### Obligations

One row per normative behaviour, compatibility invariant, affected use case, and
required failure state (`obligation-id | authority-source | affected-use-case-or-invariant | phase | task |
implementation-owner | validator | required-evidence | status` — shape owned by
`skills/pre-execution-review/references/LEDGERS.md`). Embedded here for XS/S
units; for M/L the ledger lives in the unit folder's `planning-obligations.md`
and this section names it — never both. Before the unit ships, every row is
`verified` (or an evidenced `n/a`).

## Triaged steps


> Recorded verbatim from the first `runner unit-route --triage 745-lane-scope-guards`
> cut (frontmatter type/scope read, plan sections not yet cut). The re-read after the
> plan cut lands supersedes this block and becomes the served step list:

```text
TRIAGE — 745-lane-scope-guards (feature)
Steps: implement, evidence
Tiers: implement: cheap, evidence: strong
Skipped: research: trivial scope, design: trivial scope, plan: trivial scope, tests: trivial scope, review: trivial scope, docs: trivial scope, release: small scope
Budget: strong
relay: bootstrap-needed — no packet at .pi-web/relays/745-lane-scope-guards
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .pi-web/relays/745-lane-scope-guards/ (charter → docs/features/745-lane-scope-guards/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 745-lane-scope-guards P1` · STOP for the answer · on "relay" set `State: Active` in .pi-web/relays/745-lane-scope-guards/status.md then dispatch_relay(packet: ".pi-web/relays/745-lane-scope-guards", leg: "1") as the final action · legs: 2 = 1 phases + 1 coherence review
```


## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed
yet. A folded row leaves this table and becomes a `## Log` line. Rows are appended
by `review-change` and `triage-issue` — the writers the `review-findings` truth
class of the ownership map (`skills/pre-execution-review/references/LEDGERS.md`)
declares; this section is that ledger's collapsed carrier, never a second ledger,
and no other writer touches it.

The carrier grammar (`findings-table@1`): the OPEN rows only, appended by
`review-change` and `triage-issue`. A folded row leaves the table and becomes a
`## Log` line, so this table never grows a history column.

```text
findings-table@1
column | shape | what it holds
id | F<n> | the stable finding id a fold and a log line cite
target | S<n> · <file>:<line> | the requirement or the location the finding names
axis | <axis> | the review axis that found it
severity | BLOCKER \| CRITICAL \| WARNING \| SUGGESTION | the published ladder (meanings owned by `skills/review-implementation/references/CLASSIFY.md` §Severity ladder): `BLOCKER` requires a reproducer and is never a conversion target
impact | blocking \| docs-only \| report-only | whether the finding affects behaviour, only documents, or nothing that blocks: `blocking`/`docs-only` for a `BLOCKER`, and `report-only` for a pre-existing advisory, which never earns a correction round
class | product \| plan \| source \| environment \| runtime \| workflow | the owner that repairs it; `workflow` names the workflow's own scaffold, gate or carrier and is `report-only`, routed upstream (issue #698)
route | fold \| replan-in-unit \| decision-required \| product owner — … \| <free prose> | where the row goes; the router reads this column's head first (`agentic-workflow unit-route`), and `class` names the owner that repairs it
```

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

Append-only. `L1` is the request verbatim; every later line carries one kind
token from the closed set in `log-kind@1` below — a request or correction
(a verbatim quote), an evidence run, a gate run, a folded finding, an owner
decision, a phase's progress, a review run, a finding's verification. The
review mark and the finding signatures that used to be rows in
`review-findings.md` are `R` and `V` lines here (#308 §Scope 3), so a migrated
unit's whole receipt history is one section. A correction never edits an earlier line: it
appends. Evidence and gate lines carry the command and its exit code, so a
reviewer re-runs a line instead of trusting a table.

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

- **L1** — <YYYY-MM-DD>, the request, verbatim:
  ```
  <the request as it was made>
  ```
- **E1** — <YYYY-MM-DD>, `<command>` · exit 0 · <output, ≤2 lines>.
- **P1** — <YYYY-MM-DD HH:MM>, <what was done> · <commit sha>.

## Next

Paste the re-triage block below, then run the fused design/plan step (one investigate→orient→ask→decide pass) inline.
## References

- Issue: https://github.com/gtrabanco/agentic-workflow/issues/745 (`Closes #745`)
- Related (soft): #669 (the driver executes these steps with bounded prompts; landing this
  first lets `/flow`/`/draft` inherit both guards), #743 (the alignment question reads the
  objective slot; absent slot = explicit `n/a` skip — both orders work), #438 — closed
  (the scaffold exemption reads `residual-promise@1` from its owner), #744 (same template
  grammar family — coordinate so the template edits do not collide; batch-scheduler orders
  the lanes)
- Pre-spec: `docs/pre-spec/2026-11-30-lane-scope-guards.md`