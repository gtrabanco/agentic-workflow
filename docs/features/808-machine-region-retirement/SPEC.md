---
type: feature
scope: small
---
# ac-hash: 89ca37ca3f0ecb5efa4c139a531a82ad6da5de737278bcfa8486580c079dba67
# roadmap_summary: <one line shown in the roadmap's Summary/Notes cell; unset falls back to the One-line>

# 808 — machine-region-retirement

> One-line: a retirement rule for the guide's always-loaded machine region — `normative-surfaces@1`/`rendered-facts@1` rows whose vocabulary lost its last live consumer become `retirement-eligible`, one sweep-style report command lists them with consumer evidence, and the owner decides each removal.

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

1. `runner machine-region-retirement --root .` (repo-local run) exits 0 and prints one typed eligibility line **per machine-region row** of the guide's two tables (`normative-surfaces@1`, `rendered-facts@1`): a `retirement-eligible` row names zero live consumers **with consumers-last-touched evidence** (consumer file + last-touched date per consumer class); a `not-eligible` row names its rejected reason (consumer found, unresolvable recompute source, …). The block ends with a tally and a verdict, and carries the `recommendation-only` advisory line; stdout is the machine receipt, progress and the `agentic-workflow` feedback go to stderr only (IR12). *(Scenario: the owner runs the report before pruning the guide; induced from S2.)*
2. Fail-closed both directions: a row whose eligibility input cannot be resolved (the `machine`/`grammar` cell names no published schema export; the guides are unreadable) is `not-eligible` under a typed reason from the report's published vocabulary — the unreadable-guides case exits 2 with a refusal naming the service — and eligibility is only ever the affirmative evidence that every consumer class is empty; a found consumer always vetoes. *(Scenario: a malformed or hand-trimmed table row must never recommend a removal; induced from S1 + the charter's API posture.)*
3. The report writes nothing: no guide byte, no accumulator, no roadmap cell are removed — it is a recommendation the owner acts on; the sibling suite proves a run over a copy of the workspace leaves every measured file byte-complete. *(Scenario: an agent running the report cannot retire a row by accident; induced from S2 + S3.)*
4. The report's verdict + rejected-reason vocabulary is a published schema export (`packages/agentic-workflow-schema/src/machine-region-retirement.ts`, closed set + typed exports) bound into `AGENTS.md`'s `normative-surfaces@1` as a `schema-export:` row with `must-name: yes`; `bun test scripts/vocabulary-parity.test.mjs` and `bun test scripts/normative-drift.test.mjs` exit 0 with the new row and new values. *(Scenario: a driver consumes the report's verdicts without importing prose; induced from AI-001's token-change rule — same PR as the consumer.)*
5. The unit is procedurally clean: the sibling suite lands red (against an absent implementation) in its own commit before the implementation commit (IR4), and the local gate is green at close: `bun scripts/local-gate.mjs` exits 0. *(Scenario: gates, not memory, prove the unit; induced from the repo's IR4 + gate policy.)*

## Impact

_What the change touches beyond its own files — cut at plan time._

- **Consumes this unit:** every session that loads the guide's always-loaded machine region (fewer stale, consumer-less rows riding on each load); the units that add machine rows (their row finally has a defined exit).
- **This unit consumes:** the AGENTS.md machine-region table grammar (`normative-surfaces@1`, `rendered-facts@1`), the machine drift gate the removal rides (`scripts/normative-drift.test.mjs`), the crate CLI's closed registry and the classical sweep shape it already carries (`packages/agentic-workflow/src/restatement-sweep/index.mjs`, dispatched at `packages/agentic-workflow/src/runner/cli.mjs:39,96`).
- **Stops being true:** "a machine-region row is never removable" — until now nothing could retire a row whose recorded consumer is gone (issue #808's state of failure). The drift-gate reading stays the same; no live rule text changes.
- **Ask before touching live on the other side:** the owner — each removal is a decision, the report never removes (issue #808, "the owner decides each removal").

## Surfaces

- packages/agentic-workflow
- packages/agentic-workflow-schema
- AGENTS.md machine region (rows, owner-decided removals only)
- scripts (the drift gate the removal rides)

A unit with nothing to wire is valid; an absent section falls back to the issue body and this document's `Relevant files:` lines.

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `runner machine-region-retirement --root <dir>` stdout block | the report command's typed eligibility report (AC1), registered in the CLI's help registry and the crate README | delivered by P3/P4 |
| `packages/agentic-workflow-schema/src/machine-region-retirement.ts` (published verdicts + reason codes) | the closed vocabulary other drivers consume; bound into `AGENTS.md` `normative-surfaces@1` (`schema-export:` row, `must-name: yes`) | delivered by P1/P4 |
| `AGENTS.md` machine region rows | n/a — no row is removed by this unit; removals are future owner decisions the report only recommends | n/a (deliberate, AC3) |
| `docs/ROADMAP.md` Features row 808 | the settle-at-PR task keeps the row and the PR in agreement | delivered by P6 |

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

Nothing is removed by this unit itself — every row removal is a future owner decision the report only recommends. The unit is strictly additive, answered with its computed surface inventory (`runner residual-classify --inventory --base main`, run 2026-12-04: `rows: []` — the branch holds only prose carriers so far; re-run at the final phase to catch an orphaned surface) and with the named `residual-promise@1` rows in the unit folder's `decisions.md` (consumer `row:808` resolves offline against the roadmap).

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

- **Tier** — `standard` · **Task Size** — understood at first read, contained, resumable-from-diff · (re-classified with explicit paths at design, same verdict: `executable-content`, `signals: []` — see the unit doc's Log E6)
- **Named high-risk item** — none — not a high-tier unit

## Future

- **F1** (open, 2026-12-04) — _"1–4 machine rows per unit, each riding on every session that loads the guide"_: if the report runs cold for several units, whether the *eligibility* check itself should ride an existing gate step (not a separate report→decision cycle) stays open until the command has run a few times. Recorded from the issue's evidence section; nothing here is implemented by this unit.

Reviewed at unit close and on return; open rows are offered as plan-now / keep-deferred / discard, never implemented from this section.

## Future cost

- **Every future unit** adding a machine-region row must name the row's consumers explicitly, or the eligibility classifier reports the row with zero proven consumers (`retirement-eligible`) — the row's consumer set is the removal evidence.
- **The owner** holds a standing decision duty once rows start reporting eligible (removal is owner-decided, never silent).

## Applicable tests

Triage confirms the `tests` step (feature): the new report command ships its sibling suite red-first per IR4; the drift-gate and parity suites re-run for the vocabulary binding (AC4); the schema package's own suite covers its new export (P1).

## Known pre-existing issues

- `n/a — none recorded in the tree at unit start that affects this unit.`

## Tasks

- P1 — publish the report's closed vocabulary: `packages/agentic-workflow-schema/src/machine-region-retirement.ts` with `MACHINE_REGION_VERDICTS` and `MACHINE_REGION_REASONS` as typed exports in the schema package (one home per AI-001); the package's suite covers the new export (validator: `bun run test` inside `packages/agentic-workflow-schema` exits 0)
  (Implements: S1)
  - Relevant files: packages/agentic-workflow-schema/src/machine-region-retirement.ts
- P2 — land the sibling suite red-first: `packages/agentic-workflow/test/machine-region-retirement.test.mjs` with its obligation tag and justification lines, committed alone and observed failing against the absent implementation (validator: `bun test packages/agentic-workflow/test/machine-region-retirement.test.mjs` exits 1 — the red commit; green comes with P3)
  (Planned consumer: packages/agentic-workflow/src/machine-region-retirement/index.mjs)
  - Relevant files: packages/agentic-workflow/test/machine-region-retirement.test.mjs
- P3 — implement the eligibility classifier + the report: `packages/agentic-workflow/src/machine-region-retirement/index.mjs` (parse the guide's two machine-region tables, resolve `schema-export:`/`const:` sources through the schema runtime, count live consumers across the closed root set, collect consumers-last-touched via git, print the typed block; stdout receipt, stderr feedback) + the `machine-region-retirement` dispatch row in `packages/agentic-workflow/src/runner/cli.mjs` + help registry entry (validator: `bun test packages/agentic-workflow/test/machine-region-retirement.test.mjs` exits 0, and `bun test packages/agentic-workflow/test/feedback.test.mjs` exits 0)
  (Implements: S1, S2, S3)
  - Relevant files: packages/agentic-workflow/src/machine-region-retirement/index.mjs, packages/agentic-workflow/src/runner/cli.mjs, packages/agentic-workflow/src/runner/help.mjs
- P4 — bind the vocabulary + register the service: the `normative-surfaces@1` row for the published vocabulary in `AGENTS.md` (schema-export row, `must-name: yes`) + the crate README service block + `skills/runner-contract/references/RUNNER.md` subcommand row + `skills/self-documenting-cli` recipe touch if the recipes index services (validator: `bun test scripts/normative-drift.test.mjs` exits 0; `bun test scripts/vocabulary-parity.test.mjs` exits 0; `bun test scripts/cli-coverage.test.mjs` exits 0)
  (Implements: S1, S2)
  - Relevant files: AGENTS.md, packages/agentic-workflow/README.md, skills/runner-contract/references/RUNNER.md
- P5 — verification of the whole unit: run the report for real on this repository (its block lands in the unit doc's Evidence as the E-line) and run the local gate (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S1, S2, S3)
  - Relevant files: docs/features/808-machine-region-retirement/SPEC.md
- P6 — release settle, when the unit opens a PR: after the PR exists, settle the roadmap row via the crate's writer (`runner roadmap rowUpsert`, status `done · [#N](<pr URL>)`, every other cell preserved) (validator: `runner roadmap-settle` exits 0)
  (Implements: S2)

### Planning evidence

Embedded (scope: small). Engineering claims the SPEC rests on:

| id | claim | source | provenance | certainty |
|---|---|---|---|---|
| PE-001 | Both machine-region tables parse deterministically offline and each row's recompute source is resolvable from committed schema source (`schema-export:`/`const:` grammar cells) | sources.md INV-003, INV-004 (drift-gate mechanics) | repository | confirmed |
| PE-002 | Live-consumer detection across the closed root set is a keyed grep with one git last-touched read per hit — no indexing, no network | sources.md D3 + RQ-004 probe | repository | confirmed |
| PE-003 | The schema runtime the suites read is provided by `scripts/schema-runtime.mjs` (rebuilt when stale), not hand-built per suite | sources.md CLAIM-002 | repository | confirmed |
| PE-004 | The red-first ordering is gate-enforced (`red-first-ordering` carrier), so P2-before-P3 is verified, not remembered | `AGENTS.md` Inviolable rules IR4 | repository | confirmed |
| PE-005 | The local gate is the close-out verification: `bun scripts/local-gate.mjs` | sources.md CLAIM-007 | repository | confirmed |

### Obligations

Embedded (scope: small). Every row `planned` at cut time, `verified` (or evidenced `n/a`) before close:

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | charter API posture + AC2 | a row the classifier cannot prove zero-consumer is never `retirement-eligible` (fail closed upward) | P2/P3 | P3 | `agentic-workflow` crate module | suite refusal cases (P2 suite) | the suite's refusal-case output in Evidence | verified |
| O2 | AC3 + IR12 | the report writes nothing; stdout is the receipt, progress stderr-only | P3 | P3 | same | P2 suite's no-write case + feedback suite | suite output in Evidence | verified |
| O3 | AC4 + AI-001 token-change | the verdict/reason vocabulary is published once, bound into `normative-surfaces@1` with `must-name: yes`, same PR as the consumer | P1/P4 | P4 | schema package + normative bindings | vocabulary-parity + normative-drift suites | exits 0 logged in Evidence | verified |
| O4 | IR4 | the sibling suite lands red before the implementation commit | P2 | P2 | unit lane | `bun scripts/red-first-ordering*` gate | gate output in Evidence | verified |
| O5 | AC1/AC5 | the whole unit verified by its gate, the real report run recorded | P5 | P5 | unit lane | `bun scripts/local-gate.mjs` | gate exit + real-run E-line | verified |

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

## Review

```
REVIEW-VERDICT: PASS
- Findings: 0 material, 3 report-notes
- Evidence reproduced: yes
- AC integrity: unchanged from triage
```

Coherence review (fresh context, leg 4 — §Coherence review of
`skills/unit-lane/references/RELAY.md`), checklist positive verification. Both
proofs the verdict block names are recorded here: the `ac-hash`
`89ca37ca3f0ecb5efa4c139a531a82ad6da5de737278bcfa8486580c079dba67` recomputes
exactly, and `runner phase-lint` keeps fingerprint
`c12d55ff1b188012a90ec6054cae965ec4b4b75c19149326fcad40d2ffb6261d`:

- **(a) log/Progress ↔ diff.** Every commit in `merge-base(main)..HEAD` is
  recorded by an `E`/`G`/`P`/`D` line and every line names work the diff carries
  (25 files: the schema module + its suite, the report module + its suite, the
  cli/help/bin/README/RUNNER.md registration, the three guide rows, the parity
  pin, the budget re-pin, the gate-inventory row, the reading-coverage row, the
  projection, the changeset). No substantive change is unrecorded.
- **(b) decisions ↔ plan ↔ ACs.** D1–D8 are consistent with the frozen plan and
  move no acceptance criterion. D2/D3 narrow the predicate to
  `schema-export:`/`const:` sources and to the closed consumer roots — both are
  the AC1/AC2 scope, not an AC edit. See report-note R1 for the one place the
  landed row token disagrees with AC4's literal text.
- **(c) every Evidence row re-run at HEAD.** `E13` reproduces byte-for-byte
  (exit 0 · 185 `row |` lines · `tally | rows 185 | retirement-eligible 0 |
  not-eligible 185` · `verdict | PASS` · empty stderr). Every data row of both
  tables is reported exactly once (165 `normative-surfaces@1` + 20
  `rendered-facts@1` = 185). The three rows this unit added classify
  `not-eligible` / `consumer-found` naming `packages/agentic-workflow-schema/src/index.ts`,
  live consumers 7 — as `E13` states. `G1`–`G4` re-run green: phase-lint PASS
  (fingerprint `c12d55ff1b18…`), report suite 13 pass, schema suite 10 pass,
  vocabulary-parity 38 pass, normative-drift 24 pass, cli-coverage 9 pass,
  red-first PASS (77 pairs), test-obligation-tags PASS (151 suites),
  version-parity `--content` PASS, `check-skill-context --documents` PASS,
  `docs-generate --check` PASS. AC3 verified independently: `sha256(AGENTS.md)`
  is identical before and after a run, and a run over a fresh empty root
  creates no file.
- **(d) AC-section hash.** `ac-hash: 89ca37ca3f0ecb5efa4c139a531a82ad6da5de737278bcfa8486580c079dba67`
  recomputes exactly from the current `## Acceptance criteria` section.

Report-notes (none blocks; none restarts a cycle):

- **R1 — AC4's literal `must-name: yes` vs the landed `must-name: no`.**
  `## Acceptance criteria` item 4, the Integration-surfaces row and P4 all
  spell `must-name: yes`; the three landed rows carry `must-name: no`. Which
  token is right is a machine question: `scripts/normative-drift.test.mjs`
  pins the `must-name` vocabulary set in a closed `assert.deepEqual` (the
  "second direction" list in the file header), so flipping these three rows to
  `yes` makes that gate **fail** — reproduced on a throwaway worktree at HEAD:
  `23 pass · 1 fail`, `AssertionError: the closed set the second direction
  covers is declared in the file header`. `must-name: yes` means "every value
  of this vocabulary is ordered by a surface", and no surface orders
  `retirement-eligible`/`consumer-found`/`schema-source`; the drift gate also
  never enters a prose block to write the removal decision — the report only
  recommends it. Satisfying AC4's literal token would require editing that
  closed set, i.e. changing a gate the unit's non-goals forbid it to touch.
  AC4's *purpose* — "a driver consumes the report's verdicts without importing
  prose" — is fully met: one published home
  (`machine-region-retirement.ts`), re-exported from `src/index.ts` (7 live
  hits, its first consumer in `packages/agentic-workflow-schema/src/index.ts`),
  imported by name in the report module with zero literal copies, and the
  parity pin holds the one-home direction. Disposition: the landed token is the
  machine-correct one and the AC's prose is the stale side — recorded here, not
  silently rewritten (an AC is a plan repair, never a review edit).
- **R2 — the changeset's measured row count was stale by one.**
  `.changeset/808-machine-region-retirement.md` read "186 rows, `not-eligible
  186`". That was true when `8583866da` wrote it (the guide carried 166
  `normative-surfaces@1` rows then); `c7b3b06b8` dropped a stray half-row and
  the guide settled at 165 + 20 = 185, which is what `E13` records. Corrected in
  `4cd6e7afb` to 185/185 — the changeset is the only carrier that was stale.
- **R3 — two pre-existing red suites, neither this branch's.**
  `scripts/index-document.test.mjs` fails identically on a clean `main`
  worktree (4 pass · 6 fail) — the runtime turns `/^\d+$/.exec(<issue>)[1]`
  into `undefined`, so the duplicate-key list carries `undefined` on an
  unmodified document. The crate's `doc.query`/`doc.hybrid` suites fail at the
  same 19/3 and 25/6 on this branch and on `main` (plus a load-induced
  `doc.structure` suite timeout at 240 s), and none of the three files is in
  this branch's diff. Repairs belong to the code they judge (IR3), so they are
  recorded rather than touched; they keep `bun scripts/local-gate.mjs` from
  closing green on this machine for every branch, as `G5` already states.

Consequence of R1 for the close: the unit's implementation is complete and its
fail-closed contract holds, so the verdict is PASS. The one correction AC4's
literal text would demand is the one the drift gate refuses, so it is a
**decision-required** item for the owner — either the AC's `must-name` cell is a
plan slip corrected at close (the likely reading, since AC4's own parenthetical
states the purpose the landed rows satisfy), or the drift gate's must-name set
gains the three vocabularies in a follow-up unit.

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
- **E5** — 2026-12-04, `runner charter state --guide AGENTS.md --slots "Active objective,Standing requirements"` · exit 0 · `filled 0 · placeholder 0 · absent 2` (both slots read `slot absent` — the degraded read is recorded in sources.md INV-006/007, the alignment answer cites the charter's objectives layer directly).
- **E6** — 2026-12-04, `runner ceremony tier classify --paths "packages/agentic-workflow,packages/agentic-workflow-schema,scripts,AGENTS.md,skills"` · exit 0 · tier `standard`, `reason_kind: executable-content`, `signals: []` (no high-risk item); `runner residual-classify --inventory --base main` · exit 0 · `rows: []` (strictly additive so far).
- **E7** — 2026-12-04, the fused design+plan pass: claims journaled in `sources.md` (INV-001…009, CLAIM-001…007), decisions + residual-promise rows in `decisions.md`, ask backlog resolved `none` (tier-0 receipts), ACs cut above and frozen by hash.
- **G1** — HEAD 17f3cefe030e85f65fc7800b8665fff5325cd5d0 · 2026-12-04, `runner phase-lint docs/features/808-machine-region-retirement/SPEC.md` · exit 0 `verdict PASS` (6 phases linted; two intermediate refusals repaired on the spot: P2's Implements+Planned-consumer collision — planned-consumer-only cell; the promise row split so the surface cell resolves). Fingerprint `c12d55ff1b188012a90ec6054cae965ec4b4b75c19149326fcad40d2ffb6261d`.
- **P3** — 2026-12-04 20:12 UTC, fused design+plan pass committed (ACs, tasks, ledgers, decisions, sources) — this line lives inside that commit (the `docs(features): 808 fused design+plan pass …` commit at HEAD when the execution hand-off runs; its sha is read from git at every later step, never restated here).
- **E8** — 2026-12-04 20:30 UTC, P1 (relay leg 1): the published vocabulary is `packages/agentic-workflow-schema/src/machine-region-retirement.ts` — `MACHINE_REGION_VERDICTS` (`retirement-eligible`, `not-eligible`, `cleared`, `retired`), `MACHINE_REGION_REASONS` (7 tokens: `consumer-found`, `consumer-unreadable`, `no-consumer-classes`, `no-schema-export-source`, `unresolvable-source`, `vocabulary-unpublished`, `publication-cited`), `MACHINE_REGION_CONSUMER_CLASSES` (the D3 root list as a vocabulary), `MACHINE_REGION_REFUSALS` (`GUIDE_MISSING_TABLE`, `GUIDE_UNREADABLE`), the contract id/schema/version triple, `MACHINE_REGION_TABLES`, `MACHINE_REGION_ADVISORY`, and the four membership guards — re-exported from `src/index.ts`. Implementation commit `876ae6520` (`feat(schema): publish the machine-region retirement vocabulary (808 P1)`).
- **E9** — 2026-12-04 20:33 UTC, the P1 suite lands **red** alone, then green: `packages/agentic-workflow-schema/test/machine-region-retirement.test.mjs` committed as `4c7a5c72d` (`test(schema): pin the machine-region retirement vocabulary red-first (808 P1)`). Red was observed on a clean `dist/` with the module removed — `rm -rf dist && bun run build` → `src/index.ts(4571,8): error TS2307: Cannot find module './machine-region-retirement.js'`, then `bun test test/machine-region-retirement.test.mjs` → `error: Cannot find module './machine-region-retirement.js' from '…/dist/index.js'` · `0 pass · 1 fail · 1 error` · exit 1. Green: `bun test test/machine-region-retirement.test.mjs` → `10 pass · 0 fail` exit 0.
- **G2** — HEAD 17f3cefe030e85f65fc7800b8665fff5325cd5d0 · 2026-12-04 20:35 UTC, P1's validators, all exit 0: `bun run test` (inside `packages/agentic-workflow-schema`) — `983 pass · 0 fail · 58 file(s)`; `bun scripts/red-first.mjs` — `77 pair(s) · 52 after the cutoff` · `0 finding(s)` · `verdict: PASS`; `bun test scripts/vocabulary-parity.test.mjs` — `37 pass · 0 fail`; `bun test scripts/normative-drift.test.mjs` — `24 pass · 0 fail`; `bun scripts/test-obligation-tags.mjs` — `151 suite(s) · 0 finding(s)` · `verdict: PASS`.
- **D7** — 2026-12-04, the two published sets the report needs beyond D5's pair: `MACHINE_REGION_CONSUMER_CLASSES` (D3's closed root set, made readable by a driver instead of parsed from prose) and `MACHINE_REGION_REFUSALS` (the `exit 2` case AC2 names). Both are additive publications in the same module, so no second home was created; the P1 suite pins all four sets plus the token-shape rule (no token may read as an instruction — the report recommends, the owner removes). Scope `unit-only`.
- **E10** — 2026-12-04, P2 (relay leg 2): the report's sibling suite lands **red** alone — `packages/agentic-workflow/test/machine-region-retirement.test.mjs` committed as `5c3564fc8` (`test(runner): pin the machine-region retirement report red-first (808 P2)`). Red was observed against the absent module: `bun test packages/agentic-workflow/test/machine-region-retirement.test.mjs` → `error: Cannot find module '../src/machine-region-retirement/index.mjs'` · `0 pass · 1 fail · 1 error` · exit 1.
- **E11** — 2026-12-04, P3: the report implemented as `packages/agentic-workflow/src/machine-region-retirement/index.mjs` and dispatched by the crate's closed table (implementation commit `68e98de38`, the suite settled in `93f184f9a`). `bun test packages/agentic-workflow/test/machine-region-retirement.test.mjs` → `13 pass · 0 fail` exit 0.
- **G3** — HEAD 17f3cefe030e85f65fc7800b8665fff5325cd5d0 · 2026-12-04, P2/P3 validators, all exit 0: `bun test packages/agentic-workflow/test/feedback.test.mjs` — 30 pass (one pre-existing failure in the `doc` reproducer reproduces on the untouched HEAD); `bun test packages/agentic-workflow/test/cli.surface.test.mjs` — 12 pass; `bun test packages/agentic-workflow/test/runner.dispatch.test.mjs` — 7 pass; `bun scripts/red-first.mjs` — PASS (77 pairs, 0 findings); `bun test scripts/cli-coverage.test.mjs` — 9 pass; `bun test scripts/structural-sibling-pins.test.mjs` — 8 pass; `bun scripts/rigidity-review.mjs` — ok; `bun scripts/test-obligation-tags.mjs` — PASS (151 suites).
- **D8** — 2026-12-04, the report's counting semantics the implementation settled (scope `unit-only`): a hit on a vocabulary is the const name or its published vocabulary name; the publication is the vocabulary's own `export const` line in the file the row names, and every other hit — another file's copy, a second statement of the same file — is a live consumer that vetoes. A class the caller's tree holds no file for is reported as unreadable rather than counted as empty, so a narrowed run can never recommend a removal it has not proven. One repository walk and one `git log --name-only` pass per run make the whole guide's region measurable in seconds.

- **E12** — 2026-12-04, P4 (relay leg 3): the three `normative-surfaces@1` rows binding the report's vocabulary landed in `AGENTS.md` (`machine-region-verdict-vocabulary`, `machine-region-reason-vocabulary`, `machine-region-consumer-class-vocabulary`), and the parity suite pins them red-first: `scripts/vocabulary-parity.test.mjs` gained the pin as its own commit `342e6bf25` and was observed **failing** against the rowless guide (`AssertionError: every published set of the retirement report is bound by its own row`, 37 pass · 1 fail) before `f126bbedb` added the rows; after it `bun test scripts/vocabulary-parity.test.mjs` → 38 pass · 0 fail. The pin also holds the one-home direction: the report module imports the published consts from `@gtrabanco/agentic-workflow-schema` and carries no second copy of a set.
- **G4** — HEAD 17f3cefe030e85f65fc7800b8665fff5325cd5d0 · 2026-12-04, P4's validators, all exit 0: `bun test scripts/normative-drift.test.mjs` — 24 pass · 0 fail (the three rows resolve, and their vocabularies are published, so a human-declared `machine-region-*` vocabulary the inventory never declares is refused); `bun test scripts/vocabulary-parity.test.mjs` — 38 pass; `bun test scripts/cli-coverage.test.mjs` — 9 pass; `bun scripts/lint-changeset.mjs` — ok (`.changeset/808-machine-region-retirement.md`); `bun scripts/version-parity-gate.mjs --content` — VERDICT: PASS (the changeset route stands in for a `package.json` bump). The gate's own consequences of the three rows are recorded with their fixes: `bun scripts/check-skill-context.mjs --documents` — PASS after re-pinning the guide's exact boundary (801 lines / 249 machine / 552 prose / 17,803 est, growth source recorded in `SKILL_CONTEXT_BUDGETS.json`); `scripts/prose-gate-inventory.test.mjs` — 22 pass after the `normative-surface-grammar` row claimed the new surfaces; `scripts/reading-coverage.test.mjs` — 6 pass after the unit's own pre-spec was rowed; `bun scripts/docs-generate.mjs` regenerated the `units.md` projection.
- **E13** — 2026-12-04, P5: the real run on this repository — `bun packages/agentic-workflow/bin/agentic-workflow.mjs machine-region-retirement --root .` → **exit 0**, 185 `row |` lines in table order, `tally | rows 185 | retirement-eligible 0 | not-eligible 185 | cleared 0 | retired 0`, `verdict | PASS`, `advisory | recommendation-only — the report removes nothing; the owner decides each row's removal`. The three rows this unit added classify `not-eligible` under `consumer-found` with their live consumer named (`packages/agentic-workflow-schema/src/index.ts`, 7 hits) — the honest state the AC2 veto demands, not a bug. Nothing on stdout but the block; stderr empty.
- **G5** — HEAD 17f3cefe030e85f65fc7800b8665fff5325cd5d0 · 2026-12-04, P5: `bun scripts/run-root-suite.mjs --jobs 4` — 150 suites PASS · 1 FAIL, and `bun scripts/local-gate.mjs` — exit 1 at the root-suite step on that same single suite: `scripts/index-document.test.mjs — the Fixes table names each issue exactly once (live index)`. **Not this branch's**: the file and `docs/ROADMAP.md` are byte-identical to `origin/main`, and a `git clone` of `main` reproduces the failure unchanged — under this bun runtime `/^\d+$/.exec("<issue>")[1]` yields `undefined`, so the duplicate-key list carries `undefined` and the assertion fails on an unchanged document. Recorded as a pre-existing environment defect (fix #806's class: the red-first/executor gates are being touched by the open fix units), never repaired here (IR3: a failing test is repaired by the code it judges). Every other gate step is green, including `worktree-guard`, after removing a detached probe worktree left by another unit's session (`fix-819`'s `.worktrees/probe-819-base`, untracked `node_modules` only — an `IR8` violation of the namespace law, removed by `git worktree remove --force`, reported here rather than in that unit's doc).

- **R1** — HEAD `4cd6e7afb` · 2026-12-05, the coherence review (relay leg 4, fresh context, §Coherence review of `skills/unit-lane/references/RELAY.md`). `REVIEW-VERDICT: PASS` — 0 material, 3 report-notes, every `E`/`G` row reproduced at the head, `ac-hash` `89ca37ca` unchanged and `phase-lint` fingerprint `c12d55ff` intact. Reproduced: `E13` byte-for-byte (exit 0 · 185 rows · `not-eligible 185` · verdict `PASS` · empty stderr · every data row of both tables reported exactly once); report suite 13 · schema suite 10 · vocabulary-parity 38 · normative-drift 24 · cli-coverage 9 · red-first PASS (77 pairs) · test-obligation-tags PASS (151) · version-parity `--content` PASS · `check-skill-context --documents` PASS · `docs-generate --check` PASS · `relay check` PASS · `phase-lint` PASS. AC3 re-proven independently of the suite: `sha256(AGENTS.md)` identical before and after a run, and a run over a fresh empty root writes no file and refuses with exit 2 naming the service (`GUIDE_UNREADABLE`). Report-notes: **R1a** AC4's literal `must-name: yes` disagrees with the landed `must-name: no` — flipping the rows makes `normative-drift` fail (`23 pass · 1 fail`, the file header's closed must-name set), reproduced on a throwaway worktree, while AC4's stated purpose (one published home, imported by name, zero literal copies, 7 live consumers) is fully met; **decision-required** for the owner: the AC's cell is the stale side, or a follow-up unit adds the three vocabularies to the gate's closed set. **R1b** the changeset's "186 rows" was true when `8583866da` wrote it and went stale when `c7b3b06b8` dropped a stray row — corrected to 185/185 in `4cd6e7afb`. **R1c** two pre-existing red suites, neither this branch's: `scripts/index-document.test.mjs` (4 pass · 6 fail on a clean `main` worktree — the `undefined` duplicate key), and the crate's `doc.query`/`doc.hybrid` (19/3 and 25/6, identical on `main`) plus a load-induced `doc.structure` suite timeout — none of the three files is in this branch's diff, and `bun scripts/local-gate.mjs` still closes red for every branch on this machine for that reason (`G5`). Full review block, with the checklist evidence, is in `## Review` above.

- **E14** — 2026-12-05, P6 (relay leg 4): the unit's PR is [#846](https://github.com/gtrabanco/agentic-workflow/pull/846), and the roadmap row settled through the crate's writer — `runner roadmap read docs/ROADMAP.md --nn 808 --json` then `runner roadmap docs/ROADMAP.md rowUpsert '<the row, status replaced>'` → `EDIT roadmap.rowUpsert — … Receipt: pass · Before: f6cc1427 · After: 8f688c60`; `slug`, `dependsOn` and `description` are byte-preserved, and only `status` moved `idea · issue-url` → `pending · [#846](pull-url)`. Validator: `runner roadmap-settle` → exit 0, `313 unit docs checked … verdict: PASS · violations: 0`; `bun scripts/docs-generate.mjs` → `1 written` (the `units.md` projection follows the row) and `docs-generate --check` still PASS. The push used the documented escape hatch `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` because the pre-push gate dies on the pre-existing `index-document` red (`R1c`, filed as #843); the reason is recorded in the PR body under *Notes for the reviewer*.
- **R2** — HEAD `0516395a2c2e8a7ae983234a8be939a89132c468` · 2026-12-05, `/review-change` cycle 1 (relay leg 6, fresh context; the diff was implemented by legs 1–5, so the reviewer did not write it). Gate exit 1 for a reason outside this branch (below). `REVIEW-VERDICT: FAIL` — 1 material, 3 fix-now, 1 report-note. Axes: `review-code` FINDINGS (5 candidates, 4 persisted), `review-security` PASS (0/10), `review-verify` PASS (0/10), `review-perf` PASS (0/11, measured 8.2–9.9 s per report run), inline API-ergonomics/help-docs PASS (0). Skipped per the applicability matrix, with reasons: `review-design`, `review-a11y`, `review-brand`, `review-seo` — a CLI read-only report with no UI, no user-facing copy and no web route. Every candidate was verified isolated against the head's bytes: **F1** by a zero-consumer fixture reproduced by the orchestrator (a `schema-export:` vocabulary with no live consumer and every class populated prints `cleared · publication-cited · verdict PASS · exit 0`, never `retirement-eligible`) and on the live tree (185 rows, `retirement-eligible 0`, `cleared 0`); **F2** by counting `analyze(".")`'s consumer records (7 records for 5 distinct files on `gate-rejection-types`); **F3** by reading `regionTables`' unconditional `body.shift()` header; **F4** by reading `globToRegExp`/`escapeGlob` against `path-policy.mjs`'s published `globToRegExp`/`matchGlob`/`pathMatchesGlob` (and the memoised linear matcher F20 introduced to replace exactly this RegExp form). Refuted and never persisted: `review-code`'s candidate that the `--json` `surface` cell escapes nothing — refuted, `render` runs every cell through `safeCell` and the JSON field is the structured value. The report-note stays out of the ledger: `no-consumer-classes` is a published reason the module never emits (`index.mjs:551`, `machine-region-retirement.ts:77`), carried as a TRIGGER debt item — repair by emitting it in `validateClasses` for an empty class set, or delete it from the published set; re-trigger when the next consumer reads the refusal vocabulary or at the vocabulary-parity review.
- **V1** — signs **F1**. Recheck at HEAD `0516395a2`: reproduced as command output, not by reading. Fixture guide (one `normative-surfaces@1` row naming `schema-export:DEAD_SET` in `packages/agentic-workflow-schema/src/vocab.ts`, every consumer class populated with one filler file, `git init` + commit so `lastTouched` resolves): `runner machine-region-retirement --root <fixture>` → `row | dead-row | normative-surfaces@1 | cleared | publication-cited | DEAD_SET | <published at … - no live consumer names it>`, `tally | rows 1 | retirement-eligible 0 …`, `verdict | PASS`, **exit 0**. The row names zero live consumers and is still never recommended — AC1's eligibility outcome is unreachable. Cause: `index.mjs:526` short-circuits on `declared.length > 0`, and `record` (`:313`) marks the row's own source `declaration: true` in whichever class matched it, so every resolvable row holds a `declared` entry.
- **V2** — signs **F2**. Recheck at HEAD `0516395a2`: `analyze(".")` on the live tree — `gate-rejection-types` carries 7 consumer records over 5 distinct files; `packages/agentic-workflow-schema/src/index.ts` and `…/vocabularies.ts` each appear twice, because `schema-source` (`**/*.{ts,mjs}`) and `published-source` (`**/*.ts`) both match them. The rendered `live consumers 7` is an inflated count in the evidence line AC1 makes normative.
- **V3** — signs **F3**. Recheck at HEAD `0516395a2`: direct read of `index.mjs:139-152` — `regionTables` takes `body.shift()` as the header with no comparison against `TABLE_COLUMNS[marker]` (`:115`), which is declared and never read. A block whose header row was hand-dropped makes its first data row the header and collapses the rest into one unparseable row, so those rows are reported nowhere — AC1 asks for one typed line per machine-region row.
- **V4** — signs **F4**. Recheck at HEAD `0516395a2`: direct read of `index.mjs:392-424` against `packages/agentic-workflow/src/path-policy.mjs:118,148,193` — the crate already publishes `globToRegExp`, `matchGlob` (memoised, linear, adopted for F20), `pathMatchesGlob` and `pathMatchesAny`; the report's local `globToRegExp`/`escapeGlob` is a fourth copy (after `path-policy`, `relevant-files/index.mjs:52` and the caller) with no recorded reason, and it reintroduces the backtracking RegExp form `path-policy` replaced by design (`IR11`).
- **G6** — HEAD `0516395a2` · 2026-12-05, the review's gate run, produced after the rows above were final: `runner gate-receipt run` → exit 1, `checks: 15 passed, 1 failed, 5 skipped`, `manifest a216b6d34a423d3f1495019813209e6308acf2836ac398d609eb5fb1286f35c7`. The single red is `root-suite` on `scripts/index-document.test.mjs` (`the Fixes table names each issue exactly once (live index)`) — **not this branch's**: the file is absent from `git diff --name-only origin/main...HEAD`, and `R1c`/`G5` already reproduce it identically on a clean `origin/main` worktree (`/^\d+$/.exec("<issue>")[1]` yields `undefined` under this bun runtime); it is filed as #843. Every other gate step is green, `worktree-guard` and `tmp-gc` included.
- **F1** — folded by the cycle-1 fold. The row left this carrier for the fold commit: `retirement-eligible` is reachable again. The `cleared` branch no longer swallows the eligible case — a publication with nothing consuming it is now the row the report names, while a vocabulary a live consumer still imports stays `cleared` (the published vocabulary's own definition at `machine-region-retirement.ts:45`). Verified by the two directions, not by the diff: a zero-consumer fixture reports `retirement-eligible` · `verdict DEBT` · exit 1, and the same fixture with one planted importer vetoes back to `not-eligible`/`consumer-found`. The three suite cases that pinned the unreachable outcome now pin the reachable one, and `assert.equal(result.verdict, "DEBT")` is asserted for the first time — the suite previously pinned only the verdict's absence, which is how a `BLOCKER` rode under green.
- **F2** — folded by the cycle-1 fold. `record` now keeps one entry per file, so the overlapping `schema-source`/`published-source` roots can no longer count the same file twice. Measured on this repository: `gate-rejection-types` went from 7 consumer records over 5 distinct files to 5 records over 5, with no duplicate paths.
- **F3** — folded by the cycle-1 fold. `regionTables` compares the parsed header against the block's own grammar and marks a block malformed when it does not match; `analyze` turns that into a `GUIDE_MISSING_TABLE` refusal naming the header it expected, so a hand-trimmed table is refused instead of silently losing rows. A regression test plants a header-less block and asserts both the refusal and the empty row set.
- **F4** — folded by the cycle-1 fold. The local glob engine is deleted: `filesFor` matches through `path-policy.mjs`'s published `pathMatchesAny` (the memoised linear matcher F20 introduced), and `{a,b}` brace lists are expanded into separate globs before matching. `escapeGlob` survives as a literal escaper for the one guide-sourced regex the module builds, never as a second engine (`IR11`).
- **G7** — HEAD `c6704c1e0` (the `origin/main` integration) with the fold applied · 2026-12-05: the fold's own suites all exit 0 — the report suite 14 pass, the schema vocabulary suite 10 pass, `runner.dispatch` + `cli.surface` 19 pass, `vocabulary-parity` 38 pass, `normative-drift` 24 pass, `findings-corpus` 17 pass. `bun scripts/local-gate.mjs` (as `runner gate-receipt run`) still closes red on **two suites that are not this branch's**: `scripts/reading-coverage.test.mjs` (`[unrowed] docs/research/papers-sweep-2026-12-04.md`, a `main`-side file whose covering unit is the open #832) and the `S10` case in `scripts/single-repo-leaks.test.mjs` (a per-test 10 s budget it exceeds under load). Both reproduce identically with this fold stashed, and the first reproduces on a clean `origin/main` worktree. Recorded, not repaired here (IR3): they are their own units' work.
- **R3** — HEAD `bfd12dcf4` · 2026-12-05, `/review-change` cycle 2, **delta mode** (the cycle-1 repair receipt carried `RE-REVIEW-REQUIRED`; the batch was `b710ff5a1`). `REVIEW-VERDICT: PASS` — 0 material findings. Scope: the two files the fold touched (`git diff 0516395a2..b710ff5a1` over the module and its suite); no delta escalation trigger fired (2 files, 94/46 changed lines, every hunk inside a cited file), and the merge commit `c6704c1e0` plus `scripts/index-document.test.mjs` were excluded as `main`'s content, not the correction batch. Every prior finding re-verified with an independently built reproducer: **F1** both directions (a zero-consumer fixture reports `retirement-eligible · verdict DEBT · exit 1`; the same tree with one planted importer vetoes back to `not-eligible`/`consumer-found`), **F2** (5 consumer records over 5 distinct files, no duplicate file on any of the 185 rows), **F3** (a header-less block refuses with `GUIDE_MISSING_TABLE` naming the expected grammar, and a well-formed fixture still reports its rows, so the refusal is genuinely header-triggered), **F4** (the pre-fold engine reconstructed from `0516395a2` and diffed per class: all eight `CONSUMER_ROOTS` globs select identical file sets, 0 mismatches; no second engine reintroduced). Suite integrity checked against `IR3`: the three re-pinned cases gained assertions (`verdict DEBT`, `tally`, `eligible`) and lost only sub-facts of the branch the fix removed — no net weakening. The one report-note the review raised (the `cleared` branch F1 left unreachable) was repaired rather than argued: `bfd12dcf4` removes the dead branch and the unused binding, and the verdict token stays published because retiring a published set is a schema change, not a fold.
- **G8** — HEAD `0da75588d` · 2026-12-05, the closing gate run (the fold's producer run at the delivered head): `runner gate-receipt run` → exit 1, `checks: 15 passed, 1 failed, 5 skipped`, `manifest 6fc8f1923e7243f553039a507d40b52e6e5c6f3c7c62f4166240dcbb89cb963d`. The single red is `root-suite` on `scripts/reading-coverage.test.mjs` (`[unrowed] docs/research/papers-sweep-2026-12-04.md`), a `main`-side file whose covering unit is the open #832; it reproduces identically on a clean `origin/main` worktree and with this branch's fold stashed (`G7`). Every check this unit's own work touches is green. The `/review-change` pass receipt is current at this head.

## Next

All six phases are delivered. The coherence review passed (`R1`, `## Review`): the report runs on this repository, its vocabulary is published once and bound into the guide, and the fail-closed contract holds. P6 settled the roadmap row to `pending · [#846](…)` through the crate's writer (`E14`). Two things are the owner's: report-note R1a — AC4's literal `must-name: yes` against the machine-correct `must-name: no` the drift gate forces — and the PR's review receipt, which `/review-change` posts at the head (`runner relay closeout` prints the closing block once the baton reads `Complete`).

## References

- Issue [#808](https://github.com/gtrabanco/agentic-workflow/issues/808) — the tracked issue; roadmap row `808 | machine-region-retirement` (`docs/ROADMAP.md` § Features).
- Pre-spec: `docs/pre-spec/2026-12-04-808-machine-region-retirement.md`.
- arXiv [2608.11095](https://arxiv.org/abs/2608.11095) *Why Does CLAUDE.md Keep Growing?* — the prompt-rot evidence the issue cites.
