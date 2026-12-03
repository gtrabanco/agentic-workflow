---
type: feature
scope: medium
ac-hash: a6df88e72ea27ed7f223da1cd1c2a0cdee77e34c89652b1c3d23febfcef97912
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

## Acceptance criteria

Derived mechanically from #758 D3's per-mode contract (issue #766 §Acceptance
criteria); each AC is induced from the scenario "the owner-operator invokes
`/flow <unit>`" and is command-verified by the proof shelf of D5 (pi suite =
trips, runner suite = composition + bindings):

- **AC1** — `single-session` (recorded size trivial/xs/small): the invocation
  auto-continues handing steps until a stop rule, a `needs-input` halt, or an
  error — no operator flag. Scenario: a small planned unit with phases P1–P2
  flows implement→tests→…→done inside one `/flow` run.
- **AC2** — `phase-per-turn` (recorded tier high, or the default mode): the
  invocation stops at the hand-off after each phase; the owner re-invokes
  (unchanged).
- **AC3** — `orchestrate` (recorded size large/xlarge): the invocation stops at
  the hand-off after each step (unchanged).
- **AC4** — `relay`: the invocation stops at the hand-off; the Relay packet
  owns continuity (unchanged).
- **AC5** — every existing stop rule binds on the auto-continue path:
  `explicit` (`--stop-after plan`), `tier-high` (without `--yes`),
  `decision-required`, `needs-input`, error — each halts the trip.
- **AC6** — `flow-session-modes@1` names the loop policy per mode and the
  `normative-surfaces@1` inventory row + budgets move in the same change
  (`bun scripts/normative-drift.test.mjs` green; PE-005's red-before proof
  recorded).
- **AC7** — no new flag enters the driver surface (the flag set stays
  `--stop-after plan · --yes · --retriage · --record · --json`; the rejected
  option (b) stays rejected).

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
- **#790** (docs-generate same-kind slug collision; filed from the plan-time
  emit, corrupted output reverted) — *affects* this unit's close only: the P5
  gate's `docs-generated-projection` step and the roadmap registration depend
  on the upstream fix landing or an owner-approved exception; the unit's loop
  work itself is untouched.

## Tasks

The cut of the fused pass (dependency-topological, smallest within a ready
set): tests first, then the loop, then the surface pins, then docs, then
verification, then the release settle. Evidence uses the `## Log` `E` lines
(re-cut carrier, #308).

- P1 — Extend `packages/pi-agentic-workflow/test/flow-command.test.mjs` with
  the `/flow` loop-trip contract: single-session auto-continue trip (AC1),
  per-mode one-stop pins for phase-per-turn/orchestrate/relay (AC2–AC4), the
  five stop bindings on the auto path (AC5), the convergence cap (O10/D4), and
  the door split (draft unchanged, D6) — observed red against the current
  one-dispatch handler. (validator: `bun test
  packages/pi-agentic-workflow/test/flow-command.test.mjs` — the new trip
  cases fail, the existing cases pass)
  (Implements: S1, S2)
  - Relevant files: packages/pi-agentic-workflow/test/flow-command.test.mjs
- P2 — Implement the auto-continue loop in
  `packages/pi-agentic-workflow/src/extension/flow-command.ts`: bind on the
  decision's `session === "single-session"` and `stop === "none"`, re-sense
  after each settled dispatch, honor every binding per D2/D4/D6/D7 — no new
  flag, the `/draft` door untouched. (validator: `bun test
  packages/pi-agentic-workflow/test/flow-command.test.mjs` exits 0)
  (Implements: S1, S2, S4)
  - Relevant files: packages/pi-agentic-workflow/src/extension/flow-command.ts
- P3 — Extend `packages/agentic-workflow/test/flow.test.mjs` with the
  per-mode contract pins the loop obeys: composition table (relay >
  phase-per-turn > orchestrate > single-session) per `flow-session-modes@1`,
  the stop rules' binding on the auto path, and the flag-surface equality
  (AC7 — the rejected option (b) stays rejected). (validator: `bun test
  packages/agentic-workflow/test/flow.test.mjs` exits 0)
  (Implements: S1, S2)
  - Relevant files: packages/agentic-workflow/test/flow.test.mjs
- P4 — Docs phase: rewrite the `flow-session-modes@1` rows to name each mode's
  loop policy, move the `normative-surfaces@1` inventory row and the budgets
  manifest in the same change, replace the superseded narration
  (`docs/workflow/LIFECYCLE.md:62-66` "the driver never chains two steps...",
  `docs/workflow/LANE_FLOW.md:492` "the default wiring stops after one
  invocation..." — before-count 2) with the per-mode loop narration, and bring
  the READMEs/driver docs current in the same change (before/after reference
  counts in the Log; PE-005's red-before proof). (validator: `bun scripts/normative-drift.test.mjs` exits 0 AND `bun scripts/check-skill-context.mjs --documents` within ceilings)
  (Implements: S3, S4, S5)
  - Relevant files: docs/workflow/LIFECYCLE.md, docs/workflow/LANE_FLOW.md, AGENTS.md, docs/workflow/SKILL_CONTEXT_BUDGETS.json, packages/pi-agentic-workflow/README.md, packages/agentic-workflow/README.md
- P5 — Verification: test-impact verdict + the project gate green + the
  obligations ledger verified. (validator: `bun scripts/local-gate.mjs`
  exits 0)
  (Implements: S1, S2, S3, S4, S5)
  - Relevant files: packages/pi-agentic-workflow/src/extension/flow-command.ts, packages/pi-agentic-workflow/test/flow-command.test.mjs, packages/agentic-workflow/test/flow.test.mjs
- P6 — Release settle: after the PR exists, settle the roadmap row via the
  crate's writer (`runner roadmap rowUpsert`, status `done ·
  [#N](<pr-url>)`, every other cell preserved). (validator: `runner
  roadmap-settle` exits 0)
  (Implements: S5)
  - Relevant files: docs/ROADMAP.md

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

[`planning-evidence.md`](planning-evidence.md) carries the planning ledger for
this unit — medium-scope: the ledger lives in the unit folder, cut at plan time
(the fused pass). Its claims cite `sources.md` rows.

### Obligations

[`planning-obligations.md`](planning-obligations.md) carries the obligations
ledger (`O1`–`O11`); every row is `planned` at cut time and `verified` (or
evidenced `n/a`) before the unit ships.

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
| F1 | S4 · packages/agentic-workflow/src/docs-generate/index.mjs:248,278,476-494 | code | WARNING | blocking | workflow | product owner — [#790](https://github.com/gtrabanco/agentic-workflow/issues/790): a same-kind folder-stem collision rewrites the earlier row's hand-owned Worklist summary and inherits its PR; #766 declares `blocked-by` #790 and ships no emitter fix in scope (the corrupted emit was reverted before commit; the release settle goes through the NN-keyed typed writer) |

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
- **E7** — research pass: sources at `docs/features/766-flow-loop-semantics/research.md` — R1-R9 repo-answered rows (driver code, pi command, routing machine, suites, the relay count machinery), design-tier uncertainties numbered 1-3 for the fused pass. Commit fe8c79ce9.
- **E8** — fused design+plan pass (standard tier, one investigate→orient→ask→decide loop): claim ledger `sources.md` (INV-001–INV-013 + CLAIM-001–005, all repository or owner-answer provenance); decisions D1–D8 in `decisions.md` (open questions: none); reviewer brief `BRIEF.md`; ledgers `planning-evidence.md` (PE-001–007) + `planning-obligations.md` (O1–O11); phase cut P1–P6; `## Acceptance criteria` written and hashed. AC-hash below.
- **E9** — 2026-12-02, docs-generate slug collision caught at plan time (758's hand-owned Worklist summary rewritten by this unit's emit; corrupted output git-reverted, never committed) — filed upstream as [#790](https://github.com/gtrabanco/agentic-workflow/issues/790), `blocked-by` #790 declared natively on #766, finding F1 persisted. Scope decision D8: not fixed in-scope.
- **G1** — 2026-12-02, `runner phase-lint docs/features/766-flow-loop-semantics/SPEC.md` · exit 0 · `verdict PASS` — P1–P6 all `(6/6)`; doc fingerprint `0d3c0ba5ac9557b102a550f28bfda9681a6c57b76a05b51469dafb89a4931d18`.
- **G2** — 2026-12-02, `runner pre-execution-snapshot build --stage spec --unit 766-flow-loop-semantics` · exit 0 · digest `7ebb7d26ba08e257120f0500faf93f66f15d9152fb2fadf4e2efd5b745fcd4e9`; `--stage plan --parent <spec>` · exit 0 · digest `596c10bc4372a0525275b2663c3da2a2cb34a185c01d43c4dc77d8ae1161d0ad` (spec+decisions+ledgers+tasks bound).
- **E10** — 2026-12-02 (leg 1, P1), `bun test packages/pi-agentic-workflow/test/flow-command.test.mjs` — the red-before proof for O10 and the trip cases: 12 pass (every existing case untouched) · 8 fail · 13 pass across the new unchanged-contract pins — the 8 failing ones are the new trip cases, each `spawns` short of the hands it pins (the handler never re-senses). New pins: the AC1 auto-continue trip with one sense per dispatch, the five AC5 bindings on the auto path (explicit `--stop-after plan`, tier-high, decision-required, the needs-input halt as D4's convergence cap, the two error shapes — driver refusal and refused dispatch), the O10 never-loops-silently cap, the D6 door-split pin, and the AC2–AC4 one-stop pins (green by design: they pin today's unchanged contract). The runner side stayed green: `bun test packages/agentic-workflow/test/flow.test.mjs` · 21 pass · 0 fail.
- **P1** — 2026-12-02, `test(766)` commit `74f20a92f`: `packages/pi-agentic-workflow/test/flow-command.test.mjs` +252 lines (the loop-trip contract above), observed red as IR4 requires — the trip cases fail on the missing re-sense, nothing else moved. Next: leg 2 = P2, the auto-continue loop in `flow-command.ts` per D2/D3/D4/D6/D7.
- **E11** — 2026-12-02 (leg 2, P2), `bun test packages/pi-agentic-workflow/test/flow-command.test.mjs` — green-after: **25 pass · 0 fail** (the 8 leg-1 red trip cases all green; every pre-existing case untouched — IR3 held by construction, no assertion edited). Node fallback same file `node --test --test-timeout=10000 test/flow-command.test.mjs` · 25 pass · 0 fail. Path-impact set run too (`bun scripts/test-impact.mjs --base 74f20a92f` → receipt-guard, telemetry-attribution, telemetry-coverage, version-parity-gate): 21 + 59 pass · 0 fail. Runner side unchanged green: `bun test packages/agentic-workflow/test/flow.test.mjs` · 21 pass · 0 fail. Full package suite `bun run test`: 1210 pass · 6 fail — the 6 are the embed-profile suites (`embed-profile-default-on`, `embed-profile-e2e`), observed identically red at this branch's starting point (`e5c86d37f`) and at the worktree baseline with the P2 changes stashed — a pre-existing environment red, *does-not-affect* P2's surfaces (flow dispatch, loop, fingerprint parse); recorded for the P5 gate run, never excused as this unit's excuse.
- **P2** — 2026-12-02, `feat(766)` commit `ff4d80ee2`: the auto-continue loop in `packages/pi-agentic-workflow/src/extension/flow-command.ts` — a single-session block (`session: single-session`, `stop: none`, a `next:` hand) keeps the /flow invocation going: one sense per dispatch (the same composed argv, a fresh driver run over disk state), a re-sensed stop/error/parse failure ends the trip, a refused routing dispatch settles it without re-sensing, and D4's convergence cap fires on the first re-sense whose `fingerprint` matches the last handed block, warning `did not advance` and naming the re-hand BEFORE dispatching it. `parseDecision`'s 4-field shape untouched; the fingerprint reads via the new exported `parseFingerprint` (the block line, multiline). The settle ordering INV-004 claimed is now real: the factory's flow dispatch seam returns the router's `DispatchOutcome` and awaits Pi's `ctx.waitForIdle` (bridged as an optional `InvocationContext.waitForIdle`, set structurally in `toInvocationContext` when the command context carries it) after a dispatched turn, so a re-sense reads the hand's own disk state. O1, O5, O10 → verified.
- **E12** — 2026-12-02 (leg 3, P3), `bun test packages/agentic-workflow/test/flow.test.mjs` — the runner-side per-mode pins, observed green (observation-first, as P3 predicted: `composeSession` reads the table and the flag set is unchanged): **26 pass · 0 fail** — the 21 pre-existing cases untouched plus 5 new pins: the composition table's precedence (relay over tier and size; tier over size), relay composes only from the live bridge (a packet without the PI WEB marker answers by the table's other rows), the auto-path bind (binds on `session: single-session` + `stop: none` + a present hand; no bind for the tier-high stop, for a cancelled stop on a phase-per-turn unit, for orchestrate with no rule firing, or for a single-session unit under `--stop-after plan`), relay's unchanged stop-at-hand-off block (AC4), and the closed flag surface (AC7 — `--auto-continue`/`--loop` refused by name, the usage line names exactly the five flags). Node fallback `node --test packages/agentic-workflow/test/flow.test.mjs` · 26 pass · 0 fail. Path-impact (`bun scripts/test-impact.mjs --base ca6f16249`): verdict `targeted`, no touched symbol → falls back to the project gate (P5); the coupled consumer stayed green: `bun test packages/pi-agentic-workflow/test/flow-command.test.mjs` · 25 pass · 0 fail. Test commit `bb3f66887`.
- **E13** — 2026-12-02 (leg 4, P4), the normative-surface move and its validators. Red-before pairs (both in pre-edit states, reverted, nothing committed first): (a) the inventory binding — with the page's block moved to a foreign id (`flow-session-modes@2`) the drift gate refuses it: `[undeclared-grammar] flow-session-modes: surface flow-session-modes has no flow-session-modes@1 block` (the row and the block resolve only through the versioned id, so a block that moves without its inventory row fails closed); (b) the budgets ceiling — with +30 sketch lines over the pre-edit page, `bun scripts/check-skill-context.mjs --documents` fails `docs/workflow/LIFECYCLE.md: lines 249 > 241` (a doc growing past its pin without the manifest move fails). Green-after at the change head `63e4d95f1`: `bun test scripts/normative-drift.test.mjs` · **24 pass · 0 fail**; `bun scripts/check-skill-context.mjs --documents` · **PASS** — `docs/workflow/LIFECYCLE.md` measures 230 lines / 3,059 est inside its unchanged 241 / 3,080 ceilings (the budgets entry gained the recorded note naming the edit and the measurement); the guide `AGENTS.md` is byte-identical at 797 lines / 245 machine / 552 prose / 17,625 est — the `flow-session-modes` row's cells (surface, file, `block:flow-session-modes@1`, machine, must-name) declare nothing the loop column changes, so no row byte had anything to move; the row↔block binding and the ceilings are the two carriers the same-change rule moves, and both were proved above red-before. Coupled suites stay green: `bun test packages/agentic-workflow/test/flow.test.mjs` · 26/0; `bun test packages/pi-agentic-workflow/test/flow-command.test.mjs` · 25/0. Retirement sweep: before-count 2 narration sites (`docs/workflow/LIFECYCLE.md:62-66`, `docs/workflow/LANE_FLOW.md:487-492`); after — the LIFECYCLE narration is deleted and replaced with the per-mode settle-and-trip contract; the LANE_FLOW sentence is retained on purpose because it describes `advance`'s own `maxInvokes: 1` default (`--continue`), which this unit does not change and which the sensor never routes through `/flow` — it gained the disambiguation naming `/flow`'s session-mode trip as the conductor's invoked command, not a second loop beside `--continue` (recorded decision, never a silent keep).
- **P4** — 2026-12-02, `docs(766)` commit `63e4d95f1`: `flow-session-modes@1` gains a `loop policy` column naming each mode's trip (relay/phase-per-turn/orchestrate stop at the hand-off; single-session auto-continues until a stop rule, a `needs-input` halt or an error — no flag), with the stop-tab binding sentence for the auto path beneath it; the retired "the driver never chains two steps" narration becomes the per-mode contract (`docs/workflow/LIFECYCLE.md`; also the two-lifecycles `/flow` step); `docs/workflow/LANE_FLOW.md`'s `/flow` cheat-sheet row names the trip and the `advance` paragraph is disambiguated from it; `packages/pi-agentic-workflow/README.md`'s `/flow` door row and `packages/agentic-workflow/README.md`'s `flow` subcommand row each carry the per-mode contract with the unchanged five-flag set; `packages/agentic-workflow/src/runner/flow.mjs`'s module comment names the runner-side one-sense contract and the consumer-side trip (doc-comment only, no behavior); `docs/workflow/SKILL_CONTEXT_BUDGETS.json`'s `LIFECYCLE.md` entry gained the recorded note. O7 → verified.
- **P3** — 2026-12-02, `test(766)` commit `bb3f66887`: `packages/agentic-workflow/test/flow.test.mjs` +182 lines — the per-mode contract pins the loop obeys (composition precedence per `flow-session-modes@1`, the stop rules' binding on the auto path, the AC7 flag-surface equality); every new case green on its first observation, no existing assertion edited (IR3 held by construction). O6 → verified.
- **E15** — 2026-12-02 (leg 5b, P5), the gate at the merge head `7007de8b1` (origin/main with PR #792 merged clean into `feat/766-flow-loop-semantics`). The owner fixed the blocker upstream (PR #792, `fix(docs-generate): resolve roadmap rows by the NN column, not the bare stem` — merged to local and origin main, confirmed in-session): integration merged clean (no conflicts), the schema dist and the pi build re-run stale-clean first. The fixed emitter's emit, observed before commit: the 766 roadmap row and units row are written with THIS unit's own cells (`planned · —`, the doc's `roadmap_summary`, no inherited PR) and **#758's hand-owned row is untouched** — the recorded D8 collision is gone upstream; the emit landed as a `chore(766)` commit (projection current, `docs-generate --check` PASS at the head). Two further gate reds surfaced on the merged tree, both diagnosed and answered: (a) `scripts/reading-coverage.test.mjs` — the unit's pre-spec file (`docs/pre-spec/2026-12-02-766-flow-loop-semantics.md`) was `unrowed` under main's reading-coverage gate; repaired as the 757 precedent row prescribes — an honest `full` row with its evidence in the 646 ledger (`docs/fix/646-docs-skills-reconciliation/second-read.md`), the file re-read end-to-end at this leg before the row was written; verdict `covered` · 267 in scope · 69 full · 0 findings. (b) `doc.query` (3 fail) / `doc.hybrid` (6 fail) — root-caused to the ENVIRONMENT, not the code: this machine's ambient env exports `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_{BASE_URL,MODEL,API_KEY}` (the direct-env channel `doc/embeddings.mjs` `resolveEmbedConfig` consumes), so the suites' no-provider fixtures read `unavailable-embeddings-not-indexed` instead of `unavailable-embeddings-not-configured`; proven by scrubbing the three vars — `doc.query` 22/0, `doc.hybrid` 31/0 — the same environment class as the baton's pre-existing embed-profile red, which with the vars scrubbed no longer surfaces at all. **Gate: `bun scripts/local-gate.mjs` exit 0 — PASS, 22 step(s) in 512s** (run with the three ambient vars unset — CI-like conditions; the plain in-shell run is red on the env-caused suites only). O11 → verified. Re-observed at the record head `5e836afe1`: exit 0 — PASS, 21 step(s) in 520s (same scrubbed env), so the receipt binds the unit's final recorded tree.
- **P5** — 2026-12-02, commits `e3166ee35` (changeset for the parity gate's changeset route) + `32392d65b` (findings-corpus designed re-pin, IR3-cited) + `83aa64051` (E14 record, O8/O9 verified) + `7007de8b1` (clean merge of origin/main with the #792 fix) + the reading-coverage ledger row + the projection regeneration `chore(766)` + the 646 ledger row `docs(766)`: the verification phase is complete — the gate is green at the unit's head (E15), all eleven obligations rows verified (O1–O11), the test-impact verdict recorded (E14). P5 closes; the finish line's item 2 is met.
- **E14** — 2026-12-02 (leg 5, P5), the verification-leg run at the unit's head `29c30c6ae`. Test-impact: `bun scripts/test-impact.mjs --base e5c86d37f` → verdict `targeted` (8 executable paths, 2 symbols — `FlowDispatchResult`, `parseFingerprint` — 12 leg-named suites, all inside the project gate's read set), so P5's gate is the executor of the verdict. Project gate: first run **exit 1 at `version-parity-content`** — the unit ships changed content in both packages with no release intent; repaired in-scope by the perimeter's own gesture, `.changeset/766-flow-loop-semantics.md` (minor per the range's feat commit, derived by `scripts/changeset-create.mjs`, lint PASS, `scripts/version-parity-gate.mjs --content` → PASS via the changeset route, commit `e3166ee35`). Gate re-run **exit 1 at `docs-generated-projection`** — the upstream #790 collision is live on this tree: `docs-generate --check` reports `docs/ROADMAP.md: stale` + `docs/generated/units.md: stale`, and the emit's own dry-run output was observed corrupt in exactly D8's shape — it rewrote the **#758 Worklist row's hand-owned summary** (owner cell, #758’s `roadmap:` claim, not this unit's) and wrote the 766 units row inheriting **#758's PR and status** (`done · [#767]` for an open unit). Both artifacts were observed, then the emit output was git-reverted un-comitted; the emitter is NOT fixed in-scope (owner decision D8), and the baseline at `e5c86d37f` runs `docs-generate --check` **clean** — the DRIFT is this branch's own units-carrier addition wanting its projection row, not a pre-existing drift. The bail semantics killed the in-flight suites after the projection step red, so the gate's remaining steps (skill budgets, root-suite total) did not run this leg. Two concurrently observed reds arrived in the root suite's early dispatch: (a) `scripts/findings-corpus.test.mjs` pin — the corpus at head carries 1194 rows where the frozen count 1193 leaves out the unit's own persisted `F1` row (digest `e34fbe9fbce2`, `SPEC.md:401`); (b) the emit-modified tree's +1 units row, which alone changes nothing — the baseline measures the identical counts fresh. (a) was answered as IR3 allows: the corpus counts genuinely recorded rows, and the pin's own in-file provenance carries the designed re-pin path (`relay leg 9`, owner whole-approved re-pins) — re-pinned to 1194 with the digest, `reviewMarks` 200 / `legacyLedgers` 56 / `foldAnnotated` 229 / units ≥ 171 re-measured holding, bun 17/17 node 17/17 exact-equal shape, commit `32392d65b`. (b) is the same event as (a)’s second gate red — no separate finding. What the gate *would* go, without the projection blocker: the parity step is PASS (changeset route), the rest of the dispatched steps each PASS (workspace-install, version-parity-content previously red now switched by the changeset, secret-scan, temp-hygiene, tmp-gc, worktree-guard, rigidity-review, dependency-pin-gate) — so the gate's only two reds across the leg are #790's own route record (the projection blocker D8 forbids me to repair) and its mirror image, the corpus pin which did land its re-pin inline. Node compat: the gate ran under node (workspace fallback) without deviation.

- **E16** — 2026-12-02 (leg 6, P6), the release settle at the record head `35975d426`. Push: `git push -u origin feat/766-flow-loop-semantics` with the three ambient `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` vars unset — the pre-push hook's own gate `PASS — 19 step(s) in 525s`; branch published. PR: `gh pr create --base main` → [pull/793](https://github.com/gtrabanco/agentic-workflow/pull/793), body carrying `Closes #766` and the integration note (the branch is integrated over `main` by the clean merge `7007de8b1` of PR #792, so #766's native `blocked-by #790` is satisfied at the merge); `gh pr view 793` → `mergeable: MERGEABLE`, `mergeStateStatus: CLEAN`, and `origin/main` (`5e95109ef` = #792) verified contained in HEAD (`git merge-base --is-ancestor`). Roadmap settle, CAS through the crate's writer, never a hand edit: `roadmap read docs/ROADMAP.md --nn 766` → revision `d924e7be`, row `planned · —`; `roadmap docs/ROADMAP.md rowUpsert '{nn:766, slug, status:"done · [#793](…)", dependsOn:"—", description:<verbatim>, expected:d924e7be…}'` → `Receipt: pass · Before: d924e7be · After: ac3d958d` — the diff is exactly the one changed status cell; #758's hand-owned row untouched byte-for-byte. Projection regenerated with the #792-fixed emitter on this branch: `bun scripts/docs-generate.mjs` → `1 written · 0 deleted · 2 unchanged`, `docs/ROADMAP.md — unchanged`; `--check` → `0 missing · 0 stale · 0 orphaned`, `verdict: PASS`. Validator: `agentic-workflow roadmap-settle` · exit 0 · `verdict: PASS`, `violations: 0` (run after the unit doc's final edit — the SPEC now carries the PR URL and the row reads `done · [#793](…)` with the same link).
- **P6** — 2026-12-02, the settle commits: `chore(766)` (roadmap row 766 `done · [#793]` through the writer + the projection current) then `docs(766)` (this Log's E16/P6, the References PR row, `## Next` at the leg-7 review receipt). PR [pull/793](https://github.com/gtrabanco/agentic-workflow/pull/793) is the delivery PR; the merge stays the owner's action. P6 closes; the finish line's item 3 was already met (all eleven obligations rows verified at P5) and the validator exits 0.
- **E17** — 2026-12-03 (leg 7, the fresh-context coherence review), evidence re-runs at the review head `17353a45f`. This leg read the charter, the SPEC with its three ledgers and decisions, the relay references and the moved docs, then re-ran every command-verified row the unit cites: the AC-section hash recomputed with the `DESIGN.md` recipe — `a6df88e72ea27ed7f223da1cd1c2a0cdee77e34c89652b1c3d23febfcef97912`, identical to triage; `bun test packages/pi-agentic-workflow/test/flow-command.test.mjs` 25/0; `bun test packages/agentic-workflow/test/flow.test.mjs` 26/0; `bun test scripts/normative-drift.test.mjs` 24/0; `bun scripts/check-skill-context.mjs --documents` PASS (`LIFECYCLE.md` 230/3,059 in 241/3,080); `bun scripts/docs-generate.mjs --check` `0 missing · 0 stale · 0 orphaned · PASS`; `roadmap-settle` `verdict: PASS · violations: 0`; `gh pr view 793` `mergeable: MERGEABLE · mergeStateStatus: CLEAN` at the pushed head unchanged. The review's four applicable axes (code, security, verify, perf) ran in isolated subagent passes; `runner resolve-passes` answered `spawn: "inline"` at source `floor` for every pass, so each ran inline at the orchestrator's model and the degrade is recorded here per the pass-model routing rule. The coherence checklist's four items each verified: (a) log/Progress ↔ diff — a commit-by-commit audit across the 21 commits since main shows every `P`/`E` commit touching exactly the sets its log names, and the two narrative-journal commits touch only machine journal fragments (no unrecorded substantive change); (b) decisions ↔ plan ↔ ACs — D2–D7 checked against the implementation (the loop lives in the consumer, `parseDecision`'s four-field shape untouched, the cap armed before any re-hand, `/draft` never trips, no new flag or output field — AC7 intact), IR3 clean (no assertion edited); (c) the evidence rows re-run above, all reproducing at the head; (d) the AC-section hash unchanged (the recipe re-run at this head). Verdict: REVIEW-PASS — one confirmed finding (F2, repaired and folded below) and SUGGESTION report-notes only: the D4 cap's single-slot memory cannot end an oscillating two-state stuck pair (defense-in-depth, unreachable on today's runner which unconditionally emits `fingerprint:` — every pass independently judged it faithful to decision D4 as written and report-only); the `waitForIdle` bridge's rejection path, if pi ever rejects it, would escape the door's own error formatting (unverifiable without an observed rejection — report-note with the confirming method); the `void` inhabitant of `FlowDispatchResult` is unpinned at the `refusedDispatch` seam (inspection-complete, no behavior gap); the retirement sweep's evidence is narrative rather than a `swept:` declaration — refuted on contract residency (`sweep-declaration@1` is the fold checklist's grammar and this unit ran no fold); F1's row remains in the table with its upstream blocker closed by #792 (report-note — the route is `product owner`, never a fold task, and the findings-corpus pin is keyed to the row's presence).
- **F2** — 2026-12-03 — folded finding (route/record): the review-verify pass caught the unit's own obligations carrier breaking its published row shape — seven rows (O1, O5, O6, O8–O11) carried the `verified — <narrative>` elaboration inside the `status` cell where `LEDGERS.md`'s closed row vocabulary admits exactly `planned | in-progress | verified | n/a | deferred`, so `runner relay obligations 766-flow-loop-semantics` failed closed at the review head (rows 11 · verified 4 · open 7 · verdict FAIL) and the receipt machinery (`relay obligations`, `relay closeout`) would have blocked the relay's close on it. Fold: the narrative moved into its own `required-evidence` cell and the status cell restored to the closed token `verified` — re-run `runner relay obligations 766-flow-loop-semantics` → rows 11 · verified 11 · n/a 0 · open 0 · verdict PASS (V1). The finding was persisted and folded inside this same review commit, so the `## Findings` table never carried an open row for it.
- **V1** — 2026-12-03 — `docs/features/766-flow-loop-semantics/planning-obligations.md:12-22` · reviewer review-change (isolated verify pass) · HEAD 17353a45fd54bacc231f3d3ed980bf983a848b31 · recheck `runner relay obligations 766-flow-loop-semantics` — pre-repair `rows: 11 · verified: 4 · open: 7 · verdict: FAIL`, post-repair at this commit `verified: 11 · n/a: 0 · open: 0 · verdict: PASS` (the relay's own fail-closed reader is the reproducer) · confirmed.
- **R1** — 2026-12-03, review at HEAD 17353a45fd54bacc231f3d3ed980bf983a848b31 · verdict PASS · cycle 1 · gate exit 0 (the review's gate ran as `runner gate-receipt run` — G3).
- **G3** — 2026-12-03, `runner gate-receipt run` (the review's producer run per `gate-producer@1`) · exit 0 · receipt manifest digest recorded into the relay packet's leg entry (the receipt lives at `.agentic-workflow/gate/`, gitignored, current at the committed head).

## Next

The unit is closed: the fresh-context coherence review passed (R1 — cycle 1, gate exit 0, AC integrity unchanged from triage), F2 was repaired and folded in this leg, and the receipt stage ran in the same leg: gate receipt current at this commit's head, review receipt posted at PR [#793](https://github.com/gtrabanco/agentic-workflow/pull/793)'s head, `runner relay closeout 766-flow-loop-semantics` → the close-out ladder routes `→ Next: /audit-pr`, and the relay reads `Complete`. The merge itself stays the owner's action.

## References

Unit delivered: **[PR #793](https://github.com/gtrabanco/agentic-workflow/pull/793)** — the delivery PR against `main` (`Closes #766`).
Decision the unit implements: [#758](https://github.com/gtrabanco/agentic-workflow/issues/758) (closed — option c body text). Worklist row: [#766](https://github.com/gtrabanco/agentic-workflow/issues/766) — settled `done · [#793](https://github.com/gtrabanco/agentic-workflow/pull/793)` through `roadmap rowUpsert`; closes with the same `blocked-by #790` note as the PR body (satisfied at the `7007de8b1` merge). Parent: #669 (deterministic lane driver; stop rules D7/D12, the approval block, `--record`). Soft-order kin: #757 (bootstrap-from-issue, merged via PR #776 — this branch starts at its settled surface), #680 (relay closeout receipt orphan, out of scope). Pre-spec: `docs/pre-spec/2026-12-02-766-flow-loop-semantics.md` (ELICITATION CHECK PASS). Normative surfaces naming the moved grammar: `docs/workflow/LIFECYCLE.md` (`flow-session-modes@1`), `AGENTS.md` (`normative-surfaces@1`), `docs/workflow/GATE_INVENTORY.md` (the drift gate row that reads it).
