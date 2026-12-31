---
# Uncomment and set the keys the unit needs; until type/scope are set, the readers fall back to the folder
# (type) and to the requirement count (scope).
# type: feature | fix | docs | chore
# scope: trivial | xs | small | standard | medium | large | xlarge
# ac-hash: <sha256 of the ## Acceptance criteria section — the design step writes it>
# roadmap_summary: <one line shown in the roadmap's Summary/Notes cell; unset falls back to the One-line>
---

# NN — <unit-slug>

> One-line: what this unit doc is. Copy to docs/features/NN-<slug>/.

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
created_by: {"tool":"<host tool>","model":{"name":"<model name>","version":"<model version>"},"reasoning_effort":"<reasoning effort>"}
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
estate.md | trimmable
migration-census.md | trimmable
census-recount.ts | trimmable
backfill-sweep.md | trimmable
planning-correction-913-verify-advisories.md | trimmable
planning-correction-873-dup-rows.md | trimmable
planning-correction-916-verify-advisories.md | trimmable
SPEC.md | kept
decisions.md | kept
known-issues.md | kept
planning-obligations.md | kept
planning-evidence.md | kept
architecture-notes.md | kept
sources.md | kept
research.md | kept
adjudications.md | kept
```

## Specs

Requirements, each numbered `S#` and quoting the requester's own words verbatim
between the quote markers. Cut one requirement per distinct ask, in the order the
request states them. **A later correction is appended under its own id**
(`S1a`, `S2a`, …) and never rewrites the id it corrects — that is what makes the
change diffable: a correction moves one line, everything else stays put.

**S1 — <short title in your own words>.**
> <the request's words, verbatim and unedited>

**S2 — <short title>.**
> <the request's words, verbatim and unedited>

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

### The compressed lane (`size_tier: small`)

A `size_tier: small` unit pays a compressed lane — investigate+design+plan in
**one short document**, implement+log, **one fused review run** on a model
distinct from the implementer's (`ORCHESTRATE.md`'s model-distinctness
floor), no `audit-pr`
session. The short shape is a fixed grammar, never a tone change: the block
below pins its required sections, and the schema package's selector resolves a
document carrying exactly them to the `compressed` shape. The diff-size guard,
path-protection and the scope guards stay as the expanders — a compressed lane
that outgrows `small` re-routes to the full ceremony by the existing
fail-closed rule.

```text
compressed-lane@1
kind | shape | what it orders
section | ## Objective | the one-line goal — investigate+design written in the same document
section | ## Acceptance criteria | the criteria the unit is judged by (AC1…)
section | ## Tasks | the phases to run, one bullet each
section | ## Log | the implement+log record: P/E lines, the fused review receipt
half | implement+log | the work and its record live in the same short document
review | one fused review | a single fused review run replaces the per-axis sessions — distinct model from the implementer's (`ORCHESTRATE.md`'s floor)
session | no audit-pr | the compressed lane opens no audit-pr session
expander | re-route on outgrow | the diff-size guard, path-protection and scope guards re-route to the full ceremony
```

## Impact

What the change touches beyond its own files: what consumes this unit's
deliverables, what this unit consumes from others, what stops being true when
the change lands (comments, docs, declared validators, narrations naming the
old shape), and what must be asked before touching something live on the other
side. Cut at plan time — the executor sweeps this surface, it is not
rediscovered at review.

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

- <the project's lane key>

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
inventory instead — `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") residual-classify --inventory --base <rev>`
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

## Risk tier

The unit's ceremony is proportional to risk, and the tier is **computed, never
chosen**: `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") ceremony tier classify` reads the change's paths and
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

Ideas the user deferred ("down the road I'd like…"), captured verbatim with a
date and a status: `open`, `planned`, or `discarded <YYYY-MM-DD>`. This unit
never implements, specs, or tasks a row here. Write `none` when nothing was
deferred. Reviewed at unit close, on session resume, and whenever later work
returns to the same area — each open row is then offered as
plan-now / keep-deferred / discard.

## Future cost

Standing obligations this unit imposes on future work. Each row: the rule + who it binds.

## Applicable tests

The tests this unit will run (triage-decided). Write exactly
`n/a — no tests step for this unit` when there is none.

## Known pre-existing issues

Each: `<issue/observation>` + explicit `affects` or `does-not-affect` this unit.
A red gate is never excused by an unrecorded issue.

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

> Paste the `## Triaged steps` block from `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") unit-route --triage <slug>`
> here verbatim. This block is the machine's authoritative step list; the lane
> never re-derives or reorders it (owner: `skills/unit-lane/SKILL.md` §Turn contract).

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

The excerpt contract (`evidence-excerpt@1`, unit 1162 S2b): an Evidence row
cites the RELEVANT EXCERPT of a command's output, never the full raw output. A
long command's excerpt is written as `<command> | <filter> | <tail-name>` with
the filter named — the excerpt the parent captured is what `review-change` and
`audit-pr` read down the chain, so one row never spends a reader's context on
bytes the claim did not need.

```text
evidence-excerpt@1
column | shape | what it holds
excerpt | <command> \| <filter> \| <tail-name> | the long command's excerpt row: the command, the filter that cut its output, and the tail's name
filter | `<pattern>` or prose | how the raw output was cut: the pattern or the flag that selected the excerpt
tail-name | <name> | the name the parent gave the captured tail, so a reader re-runs the same cut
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

The record grammar below rides an `E` line whose run is cited as AC evidence.
Owner: `skills/verification-contract/SKILL.md` § discriminated-at.

```text
discriminated-at@1
kind | shape | what it orders
record | discriminated-at: <red-sha>, restored green at <green-sha> | the literal the lane types on the row it already writes — an `## Evidence` row, an `E` line, or an obligation row's validator column
red-evidence | · red: exit <n>, <x> pass / <y> fail | the mutated run's failure typed beside the record
```

The states those two shapes produce, and every malformed case the check
refuses, are `skills/verification-contract/SKILL.md` § discriminated-at's —
cited here so the lane types the record right, never restated.

- **L1** — <YYYY-MM-DD>, the request, verbatim:
  ```
  <the request as it was made>
  ```
- **E1** — <YYYY-MM-DD>, `<command>` · exit 0 · <output, ≤2 lines> — an `E`
  line cited as AC evidence carries the record, typed from the grammar block
  above on the row the run belongs to.
- **P1** — <YYYY-MM-DD HH:MM>, <what was done> · <commit sha>.

## Next

The single next action.

## References

Issues, roadmap rows, related material. The PR closes absorbed issues via `Closes #N`. `none` if empty.
