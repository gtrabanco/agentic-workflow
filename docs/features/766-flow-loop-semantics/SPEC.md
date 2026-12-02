---
type: feature
scope: medium
# ac-hash: <sha256 of the acceptance section — the design step writes it>
roadmap_summary: /flow's driven loop is coupled to the session-composition table (flow-session-modes@1) — single-session units auto-continue inside one invocation; every other mode keeps today's stop-at-hand-off contract (implements the #758 decision, option c)
---

# 766 — flow-loop-semantics

> One-line: implement the loop policy decided in #758 (option c — session-mode-driven auto-continue) in the /flow driver, the session-composition table and the superseded prose.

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

## Specs

Requirements, each numbered `S#` and quoting the requester's own words verbatim
between the quote markers. Claim source: the tracked feature issue #766 body
(`gh issue view 766`), which itself derives from closed decision #758 (option
c) — the AC derivation is mechanical, so no open question survives the
pre-spec. Acceptance criteria are the S-quotes themselves plus the
per-requirement mapping in the obligations ledger
(`planning-obligations.md`); every AC is command-verified via the driver suite
and the drift gate.

**S1 — The driver implements the per-mode contract from #758 D3 verbatim.**
> The driver (`packages/agentic-workflow` runner, `flow.mjs` — `decideStop`/`composeSession`/`decideFlow`) implements the per-mode contract from #758 D3 verbatim: `single-session` (size trivial/xs/small) — auto-continues handing steps until a stop rule, a `needs-input` halt, or an error. No flag. `phase-per-turn` (tier high, or any unit not covered by another row) — stops at the hand-off after each phase; the owner re-invokes. `orchestrate` (size large/xlarge) — stops at the hand-off after each step; re-invoke. `relay` — stops at the hand-off; the Relay packet owns continuity (unchanged).

**S2 — The auto-continue path honors every existing stop rule.**
> The auto-continue path honors every existing stop rule: `explicit`, `tier-high`, `decision-required`, `needs-input`, error.

**S3 — `flow-session-modes@1` names the loop policy per mode; the inventory row and budgets move in the same change.**
> `flow-session-modes@1` rows (`docs/workflow/LIFECYCLE.md`) name the loop policy per mode; the normative-surfaces inventory row and budgets move in the same change.

**S4 — The superseded "one invocation = one step" contract is replaced where it describes single-session units.**
> The documented "one invocation = one step" contract is replaced with the chosen loop contract where it describes single-session units (retirement per #758).

**S5 — Docs currency in the same PR.**
> Docs currency: README/driver docs describing the changed surface updated in the same PR; superseded prose deleted.

```text
spec-requirement@1
kind | shape | what it orders
requirement | **S<n>[a-z]? — <title>.** | one requirement; the id is what a task links and a finding cites
quote | > <the requester's words, verbatim> | the requirement's own text, unedited apart from a marked elision
correction | **S<n><letter> — <title>.** | an appended amendment to requirement S<n>; never an edit of it
```

## Impact

What the change touches beyond its own files:

- **Consumers of the loop contract** — the `/flow` and `/draft` entry points
  (both are this same driver program; `--stop-after plan` is the draft entry),
  the lane's turn contract (each hand-off loop executes the step it was handed
  and re-senses), and every doc that renders the stepped narration
  (`docs/workflow/LIFECYCLE.md`, the pi package driver docs, the crate README).
- **Consumed from settled work** — #669 (stop rules D7/D12, the approval
  block, `--record` writing the composed mode), #757 (bootstrap hand-off
  halts upriver before any session composes — unaffected), #758 (the closed
  decision this unit implements).
- **What stops being true** — prose claiming a strictly stepped `/flow` for
  every unit; option (b)'s rejection ground stays recorded in #758 with its
  per-unit applicability unchanged (no flag exists either way).
- **Normative surface move** — `flow-session-modes@1` block rows change, so
  `AGENTS.md`'s `normative-surfaces@1` row and the budgets manifest move in
  the same change or `scripts/normative-drift.test.mjs` fails closed.
- **Ask before touching** — nothing live on the other side; the only coupled
  consumer outside this repo is Relay packet continuity, whose closeout
  receipt orphan is owned by #680 (out of scope here).

## Surfaces

- `packages/agentic-workflow`
- `packages/pi-agentic-workflow`
- `docs`
- `skills/unit-lane/references/RELAY.md` (flow-session-modes@1)

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `flow.mjs` driver (`decideStop`/`composeSession`/`decideFlow`) | the per-mode loop policy implemented and proven by the driver suite | plan |
| `flow-session-modes@1` (`docs/workflow/LIFECYCLE.md`) | each of the four rows names its mode's loop policy | plan |
| `normative-surfaces@1` + budgets (`AGENTS.md`, `docs/workflow/SKILL_CONTEXT_BUDGETS.json`) | moved in the same change as the table rows | plan |
| README / driver docs (pi package + crate) | superseded stepped-contract prose deleted and replaced with the loop contract | plan |
| Relay packet continuity (#680 closeout receipt orphan) | `n/a` — owned elsewhere, contract unchanged | n/a |
| Bootstrap-from-issue hand-off (#757) | `n/a` — upriver halt, no session composes | n/a |

## Non-functional requirements

The project charter carries no `Standing requirements` list slot; the standing
repo rules apply to every surface (English-only committed artifacts, stderr-only
command feedback, fail-closed machine boundaries) and their standing gates are
the unit's own verification (below). No extra row applies.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| english-only committed artifacts | every changed doc | standing gate `bun scripts/docs-language` stays green |
| stderr-only feedback | driver output surfaces | standing suites report progress to stderr only (no new stdout progress) |
| fail-closed machine boundaries | the driver's refusal set | no new refusal kind invented; the existing closed set only |

## Retirements

- The documented "one invocation = one step" contract — replaced with the
  chosen loop contract where it describes single-session units (#758
  Retirement). Replacement: the per-mode loop policy in `flow-session-modes@1`
  and the driver's docs narration; the retirement sweep
  (`rg 'one invocation.*one step|one-catalog-step-per-invocation'`) drives the
  negative-capability pin in the plan and its before/after reference count is
  recorded by the plan step.
- Nothing else can be removed: the flag set
  (`--stop-after plan`, `--yes`, `--retriage`, `--record`, `--json`) stays as
  consumed stop-rule mechanics (#669 D7/D12); the `relay` mode and its packet
  continuity stay as-is (S1, unchanged contract); the approval block stays as
  today's halt surface for the modes that stop.

## Non-goals

What this unit is NOT. Findings discovered during implementation never expand scope.

- No bootstrap-from-issue consumption — owned by #757, already shipped
  (merged via PR #776).
- No stop-rule mechanics (`--stop-after plan`, tier-high, `--yes`) — already
  shipped (#669 D7/D12); this unit consumes them on the auto-continue path.
- No relay closeout receipt orphan — owned by #680.
- No new flag on the driver surface for loop policy (the rejected option (b)
  stays rejected).

## Risk tier

The unit's ceremony is proportional to risk, and the tier is **computed, never
chosen**: `runner ceremony tier classify` reads the change's paths and contents
and emits `passive | standard | high` (owner:
`skills/execute-phase/references/risk-tiers.md`, block `risk-tier-verdict@1`).
Verdict run 2026-12-02 as:
`runner ceremony tier classify --paths packages/agentic-workflow,packages/pi-agentic-workflow,docs,skills/unit-lane/references/RELAY.md`
→ `risk-tier-verdict@1` tier `standard`, reason "3 path(s) carry executable
content: docs, packages/agentic-workflow, packages/pi-agentic-workflow",
task size understood/contained/resumable, ceremony `unit-doc`, verification
`gates`, `signals: []`.

- **Tier** — `standard` · **Task Size** — understood · contained · resumable-from-diff
- **Named high-risk item** — none — not a high-tier unit

## Future

Ideas the user deferred ("down the road I'd like…"), captured verbatim with a
date and a status: `open`, `planned`, or `discarded <YYYY-MM-DD>`. This unit
never implements, specs, or tasks a row here. Write `none` when nothing was
deferred. Reviewed at unit close, on session resume, and whenever later work
returns to the same area — each open row is then offered as
plan-now / keep-deferred / discard.

none — the issue's deferred rows are bound elsewhere in the same PR that owns
them: the relay closeout receipt orphan is #680's work, and nothing the owner
wrote as a later-idea ("down the road") appears in #766 or #758. Nothing was
deferred by this unit's owner.

## Future cost

Standing obligations this unit imposes on future work. Each row: the rule + who it binds.

- The loop policy becomes implicit — a unit's composed mode decides how far a
  run goes. Binds every future change to `flow-session-modes@1` (a normative
  surface): a row change moves its inventory row and budgets in the same
  change.
- Every stop rule future work adds is honored on the auto-continue path or
  explicitly documented as single-session-bound; binds future driver changes
  to the `flow-stop-rules@1` block first.
- Mitigation shipped with the unit: `--record` writes the composed mode into
  the unit's `decisions.md` before execution, and the approval block prints
  `session:` for every mode.

## Applicable tests

The tests this unit will run (triage-decided):

- `packages/agentic-workflow/test/flow.test.mjs` — the driver suite, extended
  with the per-mode loop cases (all AC rows).
- ` bun scripts/normative-drift.test.mjs` — the normative-surface move (AC for
  S3).
- `bun scripts/check-skill-context.mjs --documents` — the budgets that move
  with the table rows (S3).
- Project gate: `bun scripts/local-gate.mjs` (the standing verification).

Tests-first: the new loop cases land observed red against the current driver
before the implementation commit (the tests rule's red-first ordering; the
existing suite's cases stay untouched and green throughout).

## Known pre-existing issues

Each: `<issue/observation>` + explicit `affects` or `does-not-affect` this unit.
A red gate is never excused by an unrecorded issue.

- `runner unit-doc 758-flow-loop-semantics validate` reports a half-migration
  finding ("`## Evidence` belongs to the other accepted shape") on the already
  merged decision unit's doc — *does-not-affect* this unit (the doc is a
  merged, closed unit; the finding is a carrier-shape migration residue, not a
  behavior; recorded here so the finding is never attributed to this unit's
  work).
- The installed release in this environment is 5.0.0-canary.20261128.2 while
  the tree is at 5.0.1 — *does-not-affect* (the dogfooding vehicle
  `.pi/vehicle.env` points at the tree; all unit-doc operations ran through
  the tree's bin).

## Tasks

Task numbering is provisional until the lane's plan step cuts the phases; the
smallest-first ordering and validators below carry the plan's audit trail.

- P1 — Derive the loop design: map #758 D3's per-mode contract onto
  `decideStop`/`composeSession`/`decideFlow`
  (`packages/agentic-workflow/src/runner/flow.mjs`); decide the re-sense
  mechanics (state re-read per handed step, bounded by the routed stops), how
  each stop rule binds on the auto-continue path, and the docs narration of
  the loop for single-session units. Record decisions in the unit folder's
  `decisions.md` with receipts. (validator: the design's decisions land with
  receipts in `decisions.md`; no production edit yet)
  (Implements: S1)
  - Relevant files: packages/agentic-workflow/src/runner/flow.mjs, docs/workflow/LIFECYCLE.md, docs/pre-spec/2026-12-02-766-flow-loop-semantics.md
- P2 — Extend `packages/agentic-workflow/test/flow.test.mjs` with the
  per-mode loop cases (per-mode boundary + stop-rule binding on the
  auto-continue path) and observe them red against the current driver.
  (validator: `bun test packages/agentic-workflow/test/flow.test.mjs` — new
  cases red, existing cases green)
  (Implements: S1, S2)
  - Relevant files: packages/agentic-workflow/test/flow.test.mjs
- P3 — Implement the loop policy in `flow.mjs` per the P1 design; no new flag
  enters the surface. (validator: `bun test packages/agentic-workflow/test/flow.test.mjs` exits 0)
  (Implements: S1, S2)
  - Relevant files: packages/agentic-workflow/src/runner/flow.mjs
- P4 — Rewrite `flow-session-modes@1` rows to name each mode's loop policy,
  and move the `normative-surfaces@1` inventory row plus the budgets manifest
  in the same change. (validator: `bun scripts/normative-drift.test.mjs`
  exits 0 and `bun scripts/check-skill-context.mjs --documents` within
  ceilings)
  (Implements: S3)
  - Relevant files: docs/workflow/LIFECYCLE.md, AGENTS.md, docs/workflow/SKILL_CONTEXT_BUDGETS.json
- P5 — Replace superseded prose; README/driver docs describe the loop
  contract on the changed surfaces (retirement per S4; docs currency per S5).
  (validator: the retirement sweep `rg 'one invocation.*one step|one-catalog-step-per-invocation'` shows only the loop-contract narration on single-session units)
  (Implements: S4, S5)
  - Relevant files: docs/workflow/LIFECYCLE.md, packages/pi-agentic-workflow/README.md, packages/agentic-workflow/README.md
- P6 — Verification: the project gate green and the unit doc's evidence
  complete. (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S1, S2, S3, S4, S5)

```text
task-spec-link@1
kind | shape | what it orders
link | (Implements: S<n>, S<m>, …) | the requirements this task delivers; metadata, never task text
```

The citation-closure grammar (`citation-closure@1`): this unit is not a
scaffold task — no planned-consumer citation applies; no requirement carries a
skip, so no skip marker exists.

```text
citation-closure@1
kind | shape | what it orders
planned-consumer-cell | (Planned consumer: <surface, surface…>) | a scaffold task's citation; the named surfaces resolve against the unit folder's decisions.md residual-promise@1 rows, and an unresolved or quarantined surface refuses by name
requirement-skip-marker | (skip: <reason>) | a criterion served by no task records its skip; the reason must be present — a reasoned skip closes the refusal, an empty reason refuses
```

### Planning evidence

`## planning-evidence.md` carries the planning ledger for this unit
(medium-scope: the ledger lives in the unit folder, not embedded). It is the
one reader of the claims below, cut at plan time.

### Obligations

`## planning-obligations.md` carries the obligations ledger; every row is
verified (or evidenced `n/a`) before the unit ships.

## Triaged steps

> Machine block, pasted verbatim from `runner unit-route --triage 766-flow-loop-semantics` (2026-12-02). This block is the machine's authoritative step list; the lane never re-derives or reorders it (owner: `skills/unit-lane/SKILL.md` §Turn contract).

```text
TRIAGE — 766-flow-loop-semantics (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs, release
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap, release: strong
Skipped: none
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: bootstrap-needed — no packet at .pi-web/relays/766-flow-loop-semantics
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .pi-web/relays/766-flow-loop-semantics/ (charter → docs/features/766-flow-loop-semantics/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 766-flow-loop-semantics P1` · STOP for the answer · on "relay" set `State: Active` in .pi-web/relays/766-flow-loop-semantics/status.md then dispatch_relay(packet: ".pi-web/relays/766-flow-loop-semantics", leg: "1") as the final action · legs: 7 = 6 phases + 1 coherence review
```

Owner answer to the `relay-seam` ask (recorded in the unit's own turn, not
persisted as a standing preference): **relay legs**, and no
plan-confirmation re-ask — the owner typed both in the session before triage
(this is the contextual approval the elicitation layer binds against the
preceding proposal). The packet is bootstrapped at the close-out of the lane's
planning steps.

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed
yet. A folded row leaves this table and becomes a `## Log` line. Rows are appended by `review-change` and `triage-issue` — the writers the `review-findings` truth
class of the ownership map (`skills/pre-execution-review/references/LEDGERS.md`) declares; this section is that ledger's collapsed carrier, never a second ledger, and no other writer touches it.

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

- **L1** — 2026-12-02, the request (`unit-lane --from-issue 766`), verbatim:
  ```
  Implement the loop policy decided in #758 (owner decision, option c — session-mode-driven auto-continue): /flow's driven loop is coupled to the session-composition table (flow-session-modes@1) instead of an operator flag. Single-session units flow to done inside one invocation; every other mode keeps today's stop-at-hand-off contract. This unit owns the code, the table rows, the normative-surfaces row move and the budgets — #758 records only the decision.
  ```
- **E1** — 2026-12-02, `runner elicitation check --bank skills/unit-lane/references/ELICITATION.md --spec docs/pre-spec/2026-12-02-766-flow-loop-semantics.md` · exit 0 · `ELICITATION CHECK PASS — 5 row(s) · 0 question(s) · feature`.
- **E2** — 2026-12-02, `runner ceremony tier classify --paths packages/agentic-workflow,packages/pi-agentic-workflow,docs,skills/unit-lane/references/RELAY.md` · exit 0 · `tier: standard`, `signals: []`, verification `gates`.
- **E3** — 2026-12-02, `runner scaffold-contract check docs/features/_TEMPLATE/SPEC.md` · exit 0 · `SCAFFOLD OK` (both template surfaces MATCH).
- **E4** — 2026-12-02, `runner memory probe` · exit 0 · `MEMORY PROBE — degraded` (`session-ambiguity`: ambiguous_active_runtime_sessions 1 finding, sync_target_closed_space 20 findings; the four other checks ok). Degradation recorded once per the memory protocol; the unit keeps working.
- **E5** — 2026-12-02, `mem_save topic_key=unit/766-flow-loop-semantics/doc project=agentic-workflow` · observation id 2862 · unit-start boundary save (goal, S-requirements, materials, learned).
- **E6** — 2026-12-02, `runner unit-route --triage 766-flow-loop-semantics` · exit 0 · block pasted verbatim under `## Triaged steps` (9 steps, none skipped, fused design+plan, relay bootstrap-needed; the owner's session answer — relay legs, no plan re-ask — is recorded beside the block). Commit c8810c158 carries doc+pre-spec.
- **E7** — research pass: sources at `docs/features/766-flow-loop-semantics/research.md` — R1-R9 repo-answered rows (driver code, pi command, routing machine, suites, the relay count machinery), design-tier uncertainties numbered 1-3 for the fused pass. Commit follows this entry.

## Next

The fused design+plan pass (strong tier, inline): read `DESIGN.md` + `PLAN.md`, decide the three uncertainties in research.md, cut the phase plan, and hand the execution phases to the relay packet per the owner's recorded answer.

## References

Decision the unit implements: [#758](https://github.com/gtrabanco/agentic-workflow/issues/758) (closed — option c body text). Worklist row: [#766](https://github.com/gtrabanco/agentic-workflow/issues/766) (`Closes #766` is owed by the PR, never the doc). Parent: #669 (deterministic lane driver; stop rules D7/D12, the approval block, `--record`). Soft-order kin: #757 (bootstrap-from-issue, merged via PR #776 — this branch starts at its settled surface), #680 (relay closeout receipt orphan, out of scope). Pre-spec: `docs/pre-spec/2026-12-02-766-flow-loop-semantics.md` (ELICITATION CHECK PASS). Normative surfaces naming the moved grammar: `docs/workflow/LIFECYCLE.md` (`flow-session-modes@1`), `AGENTS.md` (`normative-surfaces@1`), `docs/workflow/GATE_INVENTORY.md` (the drift gate row that reads it).
