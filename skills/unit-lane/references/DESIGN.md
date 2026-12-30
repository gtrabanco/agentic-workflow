# Design step

## Needs-input guard

A blank or vague scope or acceptance-criteria input is a gap, not a licence to
infer. The order is fixed: search the repository's own docs first and append an
`open-question` row to the unit folder's `decisions.md` recording where; research
an external gap into 2–3 concrete options. A gap surviving both runs
`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") needs-input <unit-dir>`, pastes the `open-questions@1` block
and stops — route `design` for scope/architecture questions. When the search
found nothing because **no document is scaffolded to own the fact**, the route is
`init-workspace:<class>` instead: the dispatcher verifies that claim against the
workspace's substrate census (`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") substrate check`), and a claim on a surface
that already exists is refused (`substrate-present`), so the scaffold route is
never a way around an owner. "Decide for me" is
a legitimate answer: the lane chooses and records the choice with its reason.
Cheap-to-change defaults are recorded as assumptions, never silent.

## Purpose

Run **investigate → orient → ask → decide**: every claim the SPEC makes is
entered in a ledger that cites its source, and entity, role, and expectation
boundaries close. The unit of progress is a **claim with a source** — a claim no
source or owner answer supports is a defect, not a judgment call.

When the triage block carries the `Fused:` line (block `activity-fusion@1`,
owner: [PLAN.md](PLAN.md) — the single normative owner of the fused pass), this
stage's loop is that fused pass's design half: the same conductor session
continues into the plan's tasks and validators, the carriers below stay the
fused pass's design panes, and running the loop again at `standard` is the
defect the block owns.

## Inputs

- The unit's objective, why, and user outcome from the SPEC
- The user's original request, the repository's current state, and the
  installed tooling — whatever they already answer is never asked again
- Research findings from the research step

## Stage 1 — investigate

Open with a provenance search, then journal every claim. **The first action of
this stage is a search, not a sentence**: no design claim is written before the
repository has been asked.

1. **Provenance search.** Run the greps and reads whose result would settle the
   claim (`grep -rn "<term>" docs/ src/`, the documentation map, the architecture
   doc, the roadmap, prior units' `decisions.md`), and record **where you
   looked**: `path:line` hits and the greps run. A "not found" without that
   receipt is the defect this stage exists to catch.
2. **Journal** — append one row per claim to the unit folder's `sources.md`:

| id | claim | source | provenance | certainty |
|---|---|---|---|---|
| INV-001 | <the claim, one line> | `<path:line>`, `<doc#anchor>`, `owner answer <Q-id>`, or `user request` | repository / version-pinned doc / owner answer / model memory | confirmed / inferred / unknown |

   `confirmed` = verifiable by a command or documented; `inferred` = deduced,
   not yet verified; `unknown` = no evidence found (→ the orient stage must ask).

### A tree claim is evidence with an expiry

A claim read out of tree prose — a comment, a doc paragraph, a sentence in the
code that states a fact about the code — is evidence of the day it was written,
never of the tree it currently sits in. It is a class seen in practice: a
header comment asserting *"this crate does not depend on the schema package"*
stayed in the tree after the dependency landed, and its false premise kept
justifying a mirror for weeks because nothing re-read the claim against the fact.

```text
evidence-staleness@1
cell | shape | what it orders
claim | <the sentence, quoted> | the prose claim used as decision evidence, verbatim
citation | <path:line> | where the claim lives — a claim with no citation is model memory, not evidence
neighbourhood | <path:line or command> | the fact the claim asserts about, read now: the import list, the dependency manifest, the config key, the file's own bytes
recheck | agree | contradict | unknown | what the neighbourhood says about the claim today
```

`recheck` decides how the claim may be used, in this order:

- **`agree`** — usable as `repository` provenance, and the row records the
  command that agreed (the suite, the grep, the import walk).
- **`contradict`** — **not** evidence. The contradiction is surfaced to the owner
  **before** the decision the claim was supporting, as a `## Log` line (and a
  finding row when it changes the decision). The misleading prose is repaired in
  the change that found it, or the unit records why not. Believing a contradicted
  claim and discounting it silently are the same defect seen from two sides.
- **`unknown`** — the neighbourhood cannot be read (a generated file, an external
  system): the claim drops to `inferred`, and the row names the owner who can
  settle it.

A check that materializes this rule is a *candidate*, not a default: it needs a
measured corpus of more than one instance before it may ship as a script
(receipt-neutrality), and the unit that finds the second instance owns filing it.

### Provenance — model memory is never tier-0

The `provenance` column records where a claim came from; a `confirmed`
certainty demands a **version-pinned, current** source — the project's own
pinning (below), not a name the run did not read. Evidence layer of
`ask-dont-infer@1` (above): it makes the no-assumption rule checkable row by
row, never a rival rule.

| Provenance | What it is | Ceiling |
|---|---|---|
| `repository` | read from this repository — a `path:line`, a doc, a prior decision | `confirmed` |
| `version-pinned doc` | the **pinned version** the project actually uses — lockfile, manifest, GitHub-action SHA, or the current docs of that exact version — never `latest`; an observation of the installed environment counts here when it records the version observed (a tool's own `--version` / `--help` / `doctor` output is that version's current docs), and one that records none is `inferred` at best | `confirmed` |
| `owner answer` | the owner stated it — a request, an issue, a decision row | `confirmed` |
| `model memory` | recalled from training — not read this run | `inferred` — never `confirmed`, and never tier-0: it does not settle a claim |

**Version-pin receipt.** An external implementation-detail claim (CI schema,
tool flag, API version, shell syntax) verifies against the pinned version —
before it may guide a task. The verification is a cheap one-fetch receipt in
the research/design evidence row; where the check is deterministic, prefer a script
(actionlint, schema validation, type-check) — an extension of the prose→script
migration. Until the script ships, the receipt is the floor, and the affected
row cites what was fetched — a PE row, never memory.
**Skipped research.** A descriptive question the repository answers does not
earn external research — the receipt substitutes the fetch; the research step
owns that exit (`RESEARCH.md`), and this tier is where its receipt lands.

3. **Induce acceptance criteria** from user scenarios — each AC is a claim too,
   and cites the scenario or owner answer it came from.
4. **Close boundaries**: entities and their roles, actors, accepted and rejected
   inputs (the expectation sweep), deferrals (→ `## Future`).
Pass only if: ✓ the provenance search ran and its receipt is recorded ✓ every
claim is a `sources.md` row ✓ every AC is induced from a user scenario.

## Stage 2 — orient

Filter each `INV-*` claim with three fixed tiers, in order — the lowest tier that
settles the claim wins, and the repository always speaks first:

| Tier | When it settles the claim | What this stage does |
|---|---|---|
| **0 · provenance** | A recorded `path:line`, doc, or prior decision answers it — never model memory, which is no source (§ Provenance) | Nothing to ask — point the row at the source |
| **1 · research** | External and unresearched, in tier 0 or outside it | Research it into 2–3 options with trade-offs |
| **2 · ask** | No evidence exists anywhere | Backlog it for the ask stage — never decided here |

The tier-2 backlog is then filtered by cost of being wrong — expensive to undo
= **scope** (personal / team / global), **stack**, **architecture pattern**,
**data model**, **deployment target**, **security configuration**:

| The claim… | The lane does |
|---|---|
| Blocks now and is expensive to undo once code sits on top | Asks |
| Blocks a later task that is already foreseeable | Asks now as a possibility; re-asks only if conditions change |
| Cheap to change later | Takes a reasonable default, records it as a dated assumption — never silent |

Pass only if: ✓ every `INV-*` row carries a tier and a cost verdict ✓ every
tier-0 row names the source that settled it ✓ no claim was researched or asked
before the provenance tier ran.

### Three-direction closure (S2, S6, S8)

The provenance tier answers *what exists*; closure answers *what this change
touches*, and each direction decides whether a question is left to ask.

**Backward — constraints in force.** A design system's tokens/components with
their `sources.md` evidence; with none, the precedent read from siblings.

**Sideways — siblings of the mechanism.** What it receives changes → its
callers. What it delivers changes → its consumers. Something is removed → what
still uses it, asked before breaking (the sweep `fold-findings` runs on a defect).

**Forward — promises coined.** Every name, field, endpoint or file is a
`sources.md` row and a node another party references, behind two gates:

- **ask-don't-infer** — an expectation in neither the tree nor the user's words
  is a stage-3 question; a coined name with no owner answer is already a defect.
  This is the design/plan case of the all-stages rule below —
  `ask-dont-infer@1`, whose single normative owner is this file.
- **document-or-don't-coin** — a new contract lands with the consumer-facing doc
  its consumer will look for (the promise registry renders into this step's
  output and the PR) — and an integration contract future units must follow
  resolves here as a coin that reaches the decide stage's emission rule (§
  Stage 4), never as a signed-off prose promise.

**Retirements.** Every surface, token, pane, helper or contract this unit
**retires**, with its replacement or no-consumer evidence; an empty answer says
*why nothing can be removed*. Retirements are a design deliverable, not a
review-time discovery — the plan step turns each into a planned task. A
**strictly additive** unit answers with its computed surface inventory instead:
`bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") residual-classify --inventory --base <rev>` prints one row per
added surface (manifest, diff-derived) with the state the plan decides for it,
and that table is the anti-divergence receipt. A surface that lands with no
consumer yet records its **named planned consumer** — the only thing that turns
`orphan` into `andamio` at the next sweep — in this declared block, in the unit
folder's `decisions.md`:

```text
residual-promise@1
surface | consumer | date | owner
```

`consumer` is `unit:<unit-folder>` or `row:<NN>`, both resolvable offline; a
promise the classifier cannot resolve refuses as `ambiguous` instead of
guessing, and `orphan` is the only state in which a retirement is legitimate.

### Precondition closure

The three directions close what this change *touches*; they never ask the
question underneath them: *does the thing I consume exist at all — do you
provide it, or is a feature missing that feeds it?* This deliverable asks it.
Stage 1 enumerates the unit's **operational prerequisites** — data sources,
services, endpoints, tables, credentials, environment — as tier-0 claims with
search receipts in `sources.md` like every other claim; this stage resolves
each to one of three outcomes:

| Outcome | What settles it |
|---|---|
| `exists (path:line)` | the prerequisite was read where it lives — a cited `path:line` |
| `confirmed-absent (demonstrated search)` | a demonstrated search shows nothing provides it — the greps run, the scopes swept, the zero hits recorded. **Confirmed-absent is evidence, never `unknown`** |
| `owner-answered` | the owner stated it — a request, an issue, a decision row |

A prerequisite that resolves to nothing is never dropped and never guessed: it
is the ask stage's most expensive question class. **Every confirmed-absent
prerequisite enters the batched ask with exactly four options recorded** — the
owner's rule, not the lane's echo — as `open-questions@1` rows of the batched
ask (Stage 3):

- **(a)** owner provides the resource;
- **(b)** promote a missing feature as a dependency — *declared twice*: the
  prose dependency and the forge's native `blocked-by` (the dependency
  semantics are `docs/workflow/ISSUE_WORKFLOW.md`'s);
- **(c)** build it inside this unit as a prerequisite task — planned before
  its dependants (the ordering rule is `PLAN.md`'s);
- **(d)** change scope/AC.

One-shot units half-covered by this closure get their project-level answer
from the project charter (soft-relate to the charter issue); the per-unit
remainder still asks.

### The project headlight

Before the design's scope is cut, read the project's own two project-level
answers out of the charter — the charter owns both; this section cites them and
never restates their values (rows `OBJ-06` and `OBJ-07`,
`skills/init-workspace/references/ENGINEERING_INTERVIEW.md`):

```text
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") charter state --guide AGENTS.md --slots "Active objective,Standing requirements"
```

- **Active objective** — name in one line which part of it this unit advances,
  or which successor it completes when the objective the slot names has shipped.
- **Standing requirements** — every item applies to this unit's acceptance
  criteria by reference; the evidence step checks each one the unit can reach.

The read degrades out loud: `filled` is an answer, `placeholder` and
`slot absent` are not, and the command exits 1 when it cannot answer. A degraded
read is recorded in the design output as `charter: <key> <state>`, and a slot
that blocks the scope becomes a row of the batched ask (`open-questions@1`).
The lane never invents the objective or the standing list it could not read —
an inherited-wrong objective is the worst class of silent product decision.

The **Active objective** answer is the owner's — asked once, never inferred
(`ask-dont-infer@1`, below): when the slot exists, the ask stage (Stage 3)
records the one objective-alignment question — *does this unit serve the active
objective? If not, why is the work happening now?* — and the answer lands as a
D-row of the unit folder's `decisions.md` (no new carrier). A `slot absent` read
records the `n/a` skip the same way, with the read's reason as its own answer;
neither path recurs — the plan phases never re-ask an alignment the design step
already asked or recorded ('always asked, never inferred' holds at design, not
per phase).

### Third-party before homemade

When the design reaches for code that solves a solved problem, a **widely
community-supported library is the preferred option** over writing our own
where a comparable option exists. Own code for a solved problem carries a
**recorded justification** in the design output — a `sources.md` row (or a
decision row) stating why no comparable community option fits. Owner-cited
precedent: the substrate-reuse approach of pi-extensible-workflows.

### Data-bearing requests

When the request shows a **data-bearing surface** — a dashboard, CRUD over
records, a report — three patterns bind the `## Specs` cut, and never bind by
default: a request with no such surface owes none of them.

- **Anti-fake metrics.** Visible metrics and numbers are computed from real
  records, never hardcoded, and nothing visible ships as a stub, a mock or a
  TODO. Where the real scope cannot deliver one, the unit doc declares the
  boundary and its validator proves what the declared boundary delivers.
- **Seed classes.** A requirement naming seed data distinguishes **test/demo
  seed** (dev-only; when the project ships to production, the design step asks
  which production seed the project needs — never a silent assumption) from
  **provisioning seed** (an initial admin, base catalogs — exactly what
  production needs, an explicit ask, credentials never in the tree).
- **Quantified test data.** When the request asks for test data, the volume,
  realism and reset story are recorded as their own `S#` with a number, never
  as "example data".

### The all-stages no-assumption rule (`ask-dont-infer@1`)

This block is the **single normative owner** of the no-assumption rule for
every stage — development, modification, deletion, planning, design, review,
audit. Stage skills reference this block; they **never restate** it — a
restatement is a defect (the restatement sweep counts them: `runner
restatement-sweep`).

```text
ask-dont-infer@1
stage | when the rule binds | what the stage does
any (development, modification, deletion, planning, design, review, audit) | an expectation is not evidenced by the tree, the docs, or a prior owner decision | understand the context of the question; research if useful — without leaking data, secrets or project details; propose options; the user decides. Research informs and proposes — it never answers on the user's behalf
```

**Base rate.** arXiv 2505.13360 measured 41.1% of unspecified requirements
guessed by default — underspecified prompts are twice as likely to regress
across model or prompt changes, format requirements guess at 70.7% vs
conditional at 22.9%; conditional questions come first, format questions last
(owner: `ELICITATION.md` § Uncertainty calibration).

## Stage 3 — ask

Batch the tier-2 claims from the orient stage. This stage reads the **orient
output and the ask backlog** — never re-derives a claim the provenance tier
settled, never re-asks an answer the user already gave.

Mechanics — one batched form-turn, never one-question-per-turn:

- Group all independent questions into a single turn; ≤6 slots, one-word
  defaults accepted, ≤2 ambiguity follow-ups per slot.
- Ask a single question first only when its answer changes the others. When
  more than five gaps remain, the root decision (objective or scope) goes
  first — its answer usually removes most of the rest.
- Every slot carries: the **recommended option with its why**, one
  alternative, **"Decide for me"**, and **"Explain the options"** — the user
  may always answer freely.
- A tool the project lacks may be offered as one more option (with its
  recommendation and why); installing it always needs the user's explicit
  consent.
- **Ready when:** no expensive-to-undo blocking claim remains unanswered — not
  when no questions remain.

The questions are the `open-questions@1` block of the unit folder's
`decisions.md` — the grammar `bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") needs-input` reads, published in the
template agent guide's question protocol. Append the block (never a table of
your own invention) and carry a search receipt on every question:

```text
open-questions@1
id | date | type | question | blocks | search-receipt | options | route
Q1 | <YYYY-MM-DD> | open-question | <the decision being asked> | <why nothing proceeds without it> | <where the repository was searched: path:line, greps, prior units> | <option A — trade-off> \| <option B — trade-off> \| Decide for me \| Explain the options | design
```

The block is the file's **readable** span, and only one thing decides that: the
`open-questions@1` marker row opens the file's first block, before any prose
paragraph and outside any fenced example. A ledger whose marker sits under a
prose paragraph, or inside a ```` ```text ```` example, is unreadable
(`malformed-ledger-header`) and its questions are silently none — the reader
stops at the first line it cannot place. Documentation, a table of contents and
fenced examples of *other* blocks belong below the entries, never above the
marker.

## Stage 4 — decide

Record every answer — the user's, and every "Decide for me" choice with its
reason — as a `decision` row of the same block, newest last. Only the owner
closes a question; the row carries where the answer is recorded (a chat paste, an
issue comment) and what was discarded:

```text
D1 | <YYYY-MM-DD> | decision | Q1 | human-owner | <where the answer is recorded> | <what was chosen> | <what was discarded and why> | <scope>
```

The trailing `scope` cell is the decision's **scope**, decided once, with the
decision — never excavated at close. Its closed set is the schema package's
(`DECISION_SCOPES`), and the promotion consequence of each value is the procedure
`docs/architecture/ARCHITECTURE.md` publishes:

```text
decision-scope@1
scope | what it orders
unit-only | the decision binds this unit alone: nothing is promoted, the row stays the only statement, and the unit folder carries it when it closes
cross-unit | the decision binds work beyond this unit: the statement is promoted to the ONE owner doc its subject belongs to (the guide's laws, `ARCHITECTURE.md`, `ARCHITECTURAL_INVARIANTS.md`), and the row cites that doc's path — the ledger links it, never copies it
```

A `cross-unit` row names the owner doc it was promoted to in its own cells (a
backticked path); a row that does not is what `product-audit`'s `Decision
promotion` dimension reports. A promotion is the owner's documentation change —
the lane records the scope and the pointer, and never moves a rule into the guide
or the architecture doc on its own initiative. Recapturing a decision whose scope
is `cross-unit` while the owner doc is not yet updated keeps the row honest: the
promotion is a task in the same unit, not a later one.

A cheap default taken in stage 2 goes to the file's `## Assumptions` as a dated
row, correctable by the user. Then fill the unit doc's **Acceptance criteria**
(induced from a concrete scenario, command-verified where possible, numbered).

### Integration contracts are emitted, not promised

A contract **other future units must follow** — how to integrate with this unit
(a registry entry, an internal API, a consumption example) — is closed here as
a **target-authored skill draft**, shaped per `docs/workflow/SKILL_AUTHORING.md`
(cited, never restated here), living where the project's own skills live: the
design step writes the draft instead of coining a prose promise in the unit doc,
because a prose promise no later session loads is the observed leak. The unit
doc's `## Integration surfaces` rows (owner: the SPEC templates) keep
the declarative half — one row per surface — and name the emitted draft as the
surface's carrier: the rows declare, the draft delivers. A draft the owner
defers is out of scope for this unit: the deferral lands in `## Future` and
records the named `internal` APIs the draft must contain, so the deferred
authoring carries its content contract. The plan step orders the draft's tasks
by its closed citation set (owner: `PLAN.md`'s landed guard), and an
integration contract left as prose is a finding, classified through the existing
ladder (owner: `skills/review-implementation/references/CLASSIFY.md`).

## Fixed output contract

The step owns four panes of the unit folder and nothing else:

<!-- sources:start -->
`sources.md` — one row per claim, each with a source or an owner answer. A
claim row with an empty, `—`, or `n/a` source is a **defect**: either find the
source in the provenance tier or convert the claim into a question.
<!-- sources:end -->

<!-- questions:start -->
The unit folder's `decisions.md` — the `open-questions@1` block the ask stage
appended, plus the `decision` rows the decide stage appended (one per question
closed). The step also refreshes `BRIEF.md`, the reviewer brief that restates
them, so a reviewer never has to re-derive the step's questions.

| Asked | Resolution |
|---|---|
| <question id + the decision being asked> | <what was chosen, by whom (owner answer / Decide for me), and why> |

When the orient stage left an empty ask backlog, write exactly
``none — no questions: every claim was settled by provenance or research``.
An empty table is never that line — the form is a decision, the blank is a
missing one.
<!-- questions:end -->

<!-- deferred:start -->
`## Future` in the unit doc — deferred ideas ("down the road I'd like…"),
verbatim and dated. They are never implemented, never turned into spec or tasks
by this unit, and are reviewed at close, on resume, and when work returns to the
area.
<!-- deferred:end -->

<!-- acceptance:start -->
The unit doc's **Acceptance criteria** section, numbered and command-verified —
then frozen: record the section's SHA-256 in the unit doc's frontmatter as
`ac-hash: <64-hex>`, the at-triage value the review checklist (owner:
`REVIEW.md`) and the relay coherence checklist's item (d) compare against.
Recompute it with the runner's own op — the section body with the heading
excluded and the next `## ` heading excluded, hashed with sha256:

```sh
bunx -y @gtrabanco/agentic-workflow@$(awk -F'"' '/"version"/{print $4; exit}' "${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}/npm/node_modules/@gtrabanco/pi-agentic-workflow/package.json") unit-doc <slug> section-hash ["Acceptance criteria"]
```

It prints the 64-hex digest for the committed unit doc's section, the same
value a review compares against `ac-hash:`.

An AC change after the freeze is a plan repair: this step recomputes and
rewrites `ac-hash:` — review never edits either side.

Before freezing, apply the two admission rules the contract owns:
`skills/verification-contract/SKILL.md` § surface-first and § discriminated-at —
the rules, their record grammar and the advisory cap live there; freeze against
that owner, never a restatement.
<!-- acceptance:end -->

## Checklist (pass only if)

- [ ] The provenance search ran first and its receipt is recorded (`path:line`, the greps, prior units)
- [ ] Every claim (objective, why, every AC, non-goals) cites its source or an owner answer in `sources.md`, and none lacks one
- [ ] Every claim carries a certainty (`confirmed` / `inferred` / `unknown`); an `unknown` claim became a question
- [ ] Every claim carries a provenance (`repository` / `version-pinned doc` / `owner answer` / `model memory`); a `model memory` row never carries `confirmed` (§ Provenance)
- [ ] Every acceptance criterion (AC1, AC2, …) is induced from a user scenario and cites what induced it
- [ ] The AC section's hash is recorded in the unit doc's frontmatter (`ac-hash:`)
- [ ] The orient tiers ran in order: provenance before research before ask
- [ ] Every question asked was recorded with its resolution — or the questions pane says `none` explicitly
- [ ] No expensive-to-undo blocking claim remains unanswered
- [ ] Every "Decide for me" choice is recorded with its reason in `decisions.md`
- [ ] Every `decision` row carries its scope cell, and each `cross-unit` row names the owner doc it was promoted to (`decision-scope@1`)
- [ ] Cheap defaults are recorded as dated assumptions, correctable by the user
- [ ] Entity closure: every entity mentioned has its role in the unit stated
- [ ] Role closure: every actor/role that interacts with the unit is listed
- [ ] Expectation sweep: user's accepted and rejected inputs are bounded
- [ ] The three-direction closure (§ Stage 2) ran: backward, sideways, forward — each with its evidence
- [ ] The precondition closure (§ Stage 2) ran: every operational prerequisite resolves to `exists` / `confirmed-absent` / `owner-answered`, each with its receipt
- [ ] Every confirmed-absent prerequisite entered the batched ask with exactly the four options (a)–(d) — or the project charter settled the project-level half, the per-unit remainder still asked
- [ ] Every integration contract other future units must follow is carried by the decide stage's emission rule: the target-authored skill draft is written, or `## Future` records the owner-deferred draft's named `internal` APIs — no prose promise instead
- [ ] Retirements stated: each retired surface carries its replacement or no-consumer evidence, or the answer says why nothing can be removed
- [ ] Third-party before homemade: a solved problem prefers a widely community-supported library; own code for a solved problem carries a recorded justification in the design output
- [ ] Data-bearing requests: a request with a data-bearing surface answers the three patterns (anti-fake metrics, seed classes, quantified test data) in its `## Specs` cut — or records why none binds
- [ ] Deferrals landed in `## Future`, not in scope

## Forbidden

- Never infer a claim: one that is not in the repository and not derivable from
  it is a question for the owner, never a default. A claim with no source and no
  owner answer is the defect, not a judgment call
- Do not write a design claim before the provenance search ran
- Do not ask what the request, the repo, or the installed tooling already answers
- Do not ask one question per turn when slots are independent
- Do not invent a question table of your own: the ask stage writes the
  `open-questions@1` block the dispatcher reads
- Do not decide at the ask stage — asking and answering are different stages
- Do not implement, spec, or task anything from `## Future`
- Do not install a missing tool without explicit user consent
- Do not build a separate DESIGN.md — one SPEC, all in the unit doc
- Do not coin a name, field or endpoint without an owner answer and a named place its consumer will read it
- Do not leave a `cross-unit` decision in the unit ledger: promote it to its owner doc in the same change, or record what blocks the promotion
- Do not answer the retirement question with silence: “nothing can be removed” is a stated reason, not an omission
- Do not pre-fill engineering content (phases, tests, architecture)
- Do not stamp "designed" with an incomplete closure row
- Do not plan an optimisation as a task without a measurement behind it: a hot-path claim comes from `skills/performance-patterns` (its catalogue and its bench case), never from a hunch
