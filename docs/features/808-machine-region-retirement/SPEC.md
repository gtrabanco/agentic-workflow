---
type: feature
---
# ac-hash: <sha256 of the ## Acceptance criteria section — the design step writes it>
# scope: (uncomment at design — the issue estimates S/M)
# roadmap_summary: <one line shown in the roadmap's Summary/Notes cell; unset falls back to the One-line>

# 808 — machine-region-retirement

> One-line: a retirement rule for the guide's always-loaded machine region — `normative-surfaces@1`/`rendered-facts@1` rows whose vocabulary lost its last live consumer become `retirement-eligible`, one sweep-style report commands lists them with consumer evidence, and the owner decides each removal.

<!-- The fenced block below is the document provenance stamp. Its optional line
     after `grammars:` is the thinking-provenance placeholder: the lane replaces
     it with the host's own stamp when the unit doc is drafted (omit any key the
     host did not report — an absent key degrades like an unset frontmatter
     key). The field set and its shape are owned by
     `packages/agentic-workflow-schema/src/doc-provenance.ts` (`doc-provenance@1`);
     cite that owner, never restate the shape here. -->

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"glm5.3-flash","version":"unknown"},"reasoning_effort":"high"}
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

**S1 — Retirement-eligibility predicate for machine-region rows.**
> Extend the retention thinking to machine-region rows: an eligibility predicate — a `schema-export:` row whose vocabulary's consumers (schemas, suite readers, skill prose citations) count zero is `retirement-eligible`.

**S2 — A sweep-style report command, evidence-backed, recommendation-only.**
> A sweep-style report command (the classical restatement-sweep shape) listing eligible rows with consumers-last-touched evidence; the report is a *recommendation*, the owner decides each removal.

**S3 — Removal rides the already-available machine drift gate.**
> Removal type is the already-available machine drift gate — no restatement left orphan (the row's users re-point or the row stays).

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

_Written by the design step (owner: `skills/unit-lane/references/DESIGN.md`); the frontmatter's `ac-hash` binds this section once it exists._

## Impact

_What the change touches beyond its own files — cut at plan time._

- **Consumes this unit:** every session that loads the guide's always-loaded machine region (fewer stale, consumer-less rows riding on each load); the units that add machine rows (their row finally has a defined exit).
- **This unit consumes:** the AGENTS.md machine-region table grammar (`normative-surfaces@1`, `rendered-facts@1`), the machine drift gate the removal rides (`scripts/normative-drift.test.mjs`), the crate CLI's closed subcommand registry and the restatement-sweep shape (`packages/agentic-workflow/src/runner/sensors/restatement*`).
- **Stops being true:** "a machine-region row is never removable" — until now nothing could retire a row whose recorded consumer is gone (issue #808's state of failure). The drift-gate reading stays the same; no live rule text changes.
- **Ask before touching live on the other side:** the owner — each removal is a decision, the report never removes (issue #808, "the owner decides each removal").

## Surfaces

- packages/agentic-workflow
- packages/agentic-workflow-schema
- AGENTS.md machine region (rows, owner-decided removals only)
- scripts (the drift gate the removal rides)

A unit with nothing to wire is valid; an absent section falls back to the issue body and this document's `Relevant files:` lines.

## Integration surfaces

_Cut at plan time; every row resolved at review to a delivery or an explicit `n/a`._

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| (cut by the plan step) | — | — |

## Non-functional requirements

The project charter names no `Standing requirements` list, so this section degrades to one recorded `manual:` review obligation and each remaining row is answered from the request alone or `n/a`.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| fail-closed correctness | the eligibility predicate and the report command | delivered where the implementation lands — the classifier fails closed upward (a path it cannot prove consumer-free is `not-eligible`, never silently eligible) |
| English-only committed artifacts (IR9) | every committed line of this unit | covered — the unit's docs stay English |
| error states (closed vocabulary, refusal receipts) | the report command's refusal surface | covered at design/plan (the restatement-sweep shape's refusal posture) |
| observability | the report command's output | n/a — the stdout report block is the receipt |
| i18n-and-copy | n/a | n/a |

## Retirements

_Nothing is removed by this unit itself — every row removal is a future owner decision the report recommends. The unit is additive: the computed surface inventory (`runner residual-classify --inventory --base <rev>`) is cut at plan time in place of a retirement table, per the template's strictly-additive answer._

## Non-goals

- **No automatic removal, ever** — the report is a recommendation; the owner decides each removal (issue #808, scope item 2).
- **No second receipt, no new ledger** — the report output is its own one-off artifact, not a persisted truth class (issue #808, closing line).
- **No new gate** — removal verification rides the already-available machine drift gate; nothing in this unit relaxes or duplicates it (issue #808, scope item 3).
- **No retirement of any existing row during this unit** — an actual removal is a later owner decision, not this unit's scope (see `## Retirements`).
- **No change to IR6's semantics** — IR6 still fires only on superseded surfaces; this unit adds the zero-consumer exit beside it, it does not rewrite the law.
- Findings discovered during implementation never expand scope.

## Risk tier

`runner ceremony tier classify` verdict, copied verbatim (2026-12-04, run before the first byte moved — empty-change, fail closed upward):

```text
{
  "contract": "risk-tier-verdict@1",
  "tier": "standard",
  "reason": "the change names no path, so nothing proves it inert — fail closed upward",
  "reason_kind": "empty-change",
  "task_size": {
    "understood": true,
    "contained_risk": "contained",
    "resumable_from_diff": true,
    "ceremony": "unit-doc",
    "verification": "gates"
  },
  "signals": [],
  "paths": {
    "changed": [],
    "escalating": []
  }
}
```

- **Tier** — `standard` · **Task Size** — garden-understood, contained, resumable · (re-classified with explicit paths at design)
- **Named high-risk item** — none — not a high-tier unit

## Future

- **F1** (open, 2026-12-04) — _"1–4 machine rows per unit, each riding on every session that loads the guide"_: if the report runs cold for several units, whether the *eligibility* check itself should ride an existing gate step (not a separate report→decision cycle) stays open until the command has run a few times. Recorded from the issue's evidence section; nothing here is implemented by this unit.

Reviewed at unit close and on return; open rows are offered as plan-now / keep-deferred / discard, never implemented from this section.

## Future cost

- **Every future unit** adding a machine-region row must name the row's consumers explicitly, or the eligibility classifier reports the row with zero proven consumers (`retirement-eligible`) — the row's consumer set is the removal evidence.
- **The owner** holds a standing decision duty once rows start reporting eligible (removal is owner-decided, never silent).

## Applicable tests

Triage confirms the `tests` step (feature): the new report command ships its sibling suite red-first per IR4; the drift gate's own suites re-run for any consumption change.
## Known pre-existing issues

- `n/a — none recorded in the tree at unit start that affects this unit.`

## Tasks

_Cut by the plan step (triage ran first; the Tasks section binds phase-lint)._

## Triaged steps

```text
TRIAGE — 808-machine-region-retirement (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: release: small scope
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: bootstrap-needed — no packet at .pi-web/relays/808-machine-region-retirement
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .pi-web/relays/808-machine-region-retirement/ (charter → docs/features/808-machine-region-retirement/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 808-machine-region-retirement P1` · STOP for the answer · on "relay" set `State: Active` in .pi-web/relays/808-machine-region-retirement/status.md then dispatch_relay(packet: ".pi-web/relays/808-machine-region-retirement", leg: "1") as the final action · legs: 1 = 0 phases + 1 coherence review
```

_This block is the machine's authoritative step list; the lane never re-derives or reorders it._

## Findings

_OPEN rows only. Appended by `review-change` and `triage-issue` — the row a fold or log line cites, never a second ledger._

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

Append-only. `L1` is the request verbatim.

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

- **L1** — 2026-12-04, the request (issue #808 open/idea, owner: gtrabanco):
  ```
  ISSUE: no retirement rule for the guide's machine region — normative-surfaces@1 rows only ever grow (+116 guide lines in 10 days) and IR6 only fires on superseded surfaces

  ### What
  A **retirement rule for the guide's always-loaded machine region** — `normative-surfaces@1` and `rendered-facts@1` rows only ever grow, and nothing can retire a row whose recorded consumer is gone.

  State of failure:
  - Guide growth is *planned and disciplined* (every unit re-pins ceilings to the exact boundary), yet in ~10 days the guide grew #603 (682 lines, 2026-11-23) → #746 (798 lines, 2026-12-03): +116 lines with 1–4 machine rows per unit, each riding on every session that loads the guide.
  - The growth path is cevered: IR6 fires **only** when a surface is *superseded*. A row whose `machine` vocabulary has **zero live consumers** is never superseded, never removed, never flagged — the machine-region analogue of arXiv 2608.11095's growth-without-pruning failure mode (+226% median lifetime growth in 1,867 repos; deletion hazard geometric).

  ### Scope
  1. Extend the retention thinking to machine-region rows: an eligibility predicate — a `schema-export:` row whose vocabulary's consumers (schemas, suite readers, skill prose citations) count zero is `retirement-eligible`.
  2. A sweep-style report command (the classical restatement-sweep shape) listing eligible rows with consumers-last-touched evidence; the report is a *recommendation*, the owner decides each removal.
  3. Removal type is the already-available machine drift gate — no restatement left orphan (the row's users re-point or the row stays).

  ### Evidence
  - arXiv 2608.11095 *Why Does CLAUDE.md Keep Growing?* — the prompt-rot cause is `append-only by default`, deletion O(2^|D|) without recorded rationale; comments encoding latent reasoning +99.3% removal.
  - Owner session report 2026-12 (proposal B).
  ```
- **E1** — 2026-12-04, `runner elicitation check --bank skills/unit-lane/references/ELICITATION.md --spec docs/pre-spec/2026-12-04-808-machine-region-retirement.md` · exit 0 · `ELICITATION CHECK PASS — ... 5 row(s) · 0 question(s) · feature`.
- **E2** — 2026-12-04, `runner memory probe` · exit 0 · `MEMORY PROBE — degraded` (session-ambiguity: `sync_target_closed_space`, 20 finding(s) detected); degradation recorded and non-blocking.
- **E3** — 2026-12-04, `runner ceremony tier classify` · exit 0 · tier `standard` (empty-change, fail closed upward) — verdict copied verbatim under `## Risk tier`.
- **E4** — 2026-12-04, `runner unit-route --triage 808-machine-region-retirement` · exit 0 · block pasted verbatim under `## Triaged steps`. `release` skipped (`small scope`), `relay: bootstrap-needed` recorded (the seam ask happens at the execution hand-off).
- **P1** — 2026-12-04 19:56 UTC, pre-spec written and validated (PASS), unit doc created from the features template, triage pasted — commit 8c18599cf.
- **P2** — 2026-12-04 20:00 UTC, `research` step: repo-answered receipts RQ-001…RQ-006 recorded in the unit folder's `research.md` (skipped-research exit; the receipt substitutes the fetch) uncertainties passed to design — commit next.

## Next

The next triaged step is `research` (cheap), then the fused `design+plan` pass. `## Applicable tests` resolves from triage: the tests step applies — yardstick below.

## References

- Issue [#808](https://github.com/gtrabanco/agentic-workflow/issues/808) — the tracked issue; roadmap row `808 | machine-region-retirement` (`docs/ROADMAP.md` § Features).
- Pre-spec: `docs/pre-spec/2026-12-04-808-machine-region-retirement.md`.
- arXiv [2608.11095](https://arxiv.org/abs/2608.11095) *Why Does CLAUDE.md Keep Growing?* — the prompt-rot evidence the issue cites.
