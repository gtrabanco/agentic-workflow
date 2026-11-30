---
# Uncomment and set the keys the unit needs; until type/scope are set, the readers fall back to the folder
# (type) and to the requirement count (scope).
# type: feature | fix | docs | chore
# scope: trivial | xs | small | standard | medium | large | xlarge
# ac-hash: <sha256 of the ## Acceptance criteria section — the design step writes it>
ac-hash: 1941404934442d09b8dc26749c904e055973ca23ee0d748a002b45e184d06b7b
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

What the change touches beyond its own files. Cut at plan time — the executor
sweeps this surface, it is not rediscovered at review.

- **Consumes**: the charter slot read (`runner charter state`, #743's land),
  `residual-promise@1` rows in the unit folder's `decisions.md` (#438's grammar,
  parsed by `residual-classify`'s `parsePromises`), the crate phase-lint sensor
  and its corpus — all present at base `677f990e5`.
- **Consumers of this unit's deliverables**: every lane that runs the design and
  plan steps (the alignment row, the closed-citation rule); every future unit
  doc whose scaffold tasks cite planned consumers and whose criteria carry
  skips; `/flow`, `/draft`, the Relay legs and any runner-driven composition —
  they consume the steps by reading the references, so the #669 driver inherits
  both guards without its own change (the issue's ordering argument).
- **What stops being true**: a plan with an uncited scaffold task and no explicit
  skip used to be refused with no legitimate escape — now it passes only when a
  `residual-promise@1` row or a reasoned skip backs it; the issue's §2 premise
  ("nothing enforces them") stops being true of the forge record at close (P6).
- **Ask before touching live on the other side**: none — every touched lane is
  prose and the citation producer is this repo's own sensor; #744's closed
  template family was the only adjacent lane and it is merged (#768).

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

`none` — nothing can be removed: the unit is strictly additive — the citation
producer's three findings stay (they are the enforced set), and the surfaces it
adds (the `(Planned consumer: …)` cell, the `(skip: <reason>)` marker, the
alignment row prose) land with their named consumer in place — the citation
producer and the phase templates that declare them, both shipped by this unit
(P1–P4), so nothing is an orphan. The one repair removes a false premise from
the forge issue's record (external, at close) — never from tree prose
(`sources.md` CLAIM-004: the sweep found no tree prose carrying it).

## Non-goals

What this unit is NOT. Findings discovered during implementation never expand scope.

- No driver work: #669 (`/flow`/`/draft`) is untouched; its bounded prompts
  consume whatever the conductor prose owns when they execute.
- No ceremony growth for prose-only units.
- No new skill.
- No decision-substrate consumption (#444) — a decision call may never become a
  gate/receipt/verdict producer.
- No change to EXEC-side phases' mechanics beyond the one gate/citation rule.
- No model call anywhere near the completeness check — deterministic only.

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

- P1 — carry the phase-lint corpus's closed-citation red cases in `scripts/phase-lint.test.mjs`: the `(Planned consumer: …)` cell resolved, unresolved and promise-row-quarantined; the `(skip: <reason>)` marker accepted with a reason and refused empty; the reasoned `spec-unlinked` suppression (validator: `bun test scripts/phase-lint.test.mjs` exits 1 on the added cases before the producer lands)
  (Implements: S3)
  - Relevant files: scripts/phase-lint.test.mjs
- P2 — implement the citation producer in the crate sensor: resolve the `(Planned consumer: …)` cell against the unit folder's `decisions.md` `residual-promise@1` rows through the shared promise parser (`packages/agentic-workflow/src/residual-classify/index.mjs`), parse the `(skip: <reason>)` marker, suppress `spec-unlinked` for a reasoned skip and refuse an unjustified skip and an uncited scaffolding task by name (validator: `bun test scripts/phase-lint.test.mjs` exits 0 with the P1 cases observed green first, both runs land as `E` lines — A1's red-first receipts)
  (Implements: S3)
  - Relevant files: packages/agentic-workflow/src/runner/sensors/phase-lint.mjs, packages/agentic-workflow/src/runner/unit-doc-phases.mjs
- P3 — carry the two guards on the lane's reference prose: the design ask stage holds the alignment question, its `decisions.md` D-row landing and the absent-slot `n/a` record (owner `DESIGN.md` headlight), and the plan reference holds the closed citation set as the plan-side gate's rule (owner `PLAN.md`) (validator: `bun scripts/check-skill-context.mjs` exits 0)
  (Implements: S2, S3)
  - Relevant files: skills/unit-lane/references/DESIGN.md, skills/unit-lane/references/PLAN.md
- P4 — wire the templates and the drift gate: the four SPEC template twins (`docs/features/_TEMPLATE`, `docs/fix/_TEMPLATE`, `template/docs/features/_TEMPLATE`, `template/docs/fix/_TEMPLATE`) declare the two new grammar cells in a `citation-closure@1` block beside `task-spec-link@1`, and `AGENTS.md`'s `normative-surfaces@1` inventory carries its row (validator: `bun test scripts/structural-sibling-pins.test.mjs` exits 0)
  (Implements: S2, S3)
  - Relevant files: docs/features/_TEMPLATE/SPEC.md, docs/fix/_TEMPLATE/SPEC.md, template/docs/features/_TEMPLATE/SPEC.md, template/docs/fix/_TEMPLATE/SPEC.md, AGENTS.md
- P5 — verify the whole unit at the branch head: the touched-paths root-suite subset plus the touched crate/package suites plus the local gate (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S1, S2, S3)
- P6 — release settle: after the PR carries the unit, settle the roadmap row via the crate writer (`runner roadmap rowUpsert`, status `done · [#N](<pr-url>)`, every other cell preserved) and land the S3 premise-correction comment on #745 (validator: `runner roadmap-settle` exits 0)
  (Implements: S1, S2, S3)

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

The ledger's home: embedded (frontmatter `scope: small`, the sizing rule's XS/S
branch). One row per Engineering claim; the closed column order and
vocabularies are owned by `skills/pre-execution-review/references/LEDGERS.md`
(§1) through the unit-lane's planning reference.

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | code-read | The citation producer is the crate phase-lint sensor — `task-link-missing`, `task-link-dangling`, `spec-unlinked` are its three findings — so the new behaviours extend it, never a second check | `packages/agentic-workflow/src/runner/sensors/phase-lint.mjs:794-843` · `scripts/phase-lint.test.mjs:2661-2672`, read 2026-11-30 | base `677f990e5` | O1, O2 (P1, P2) |
| PE-002 | code-read | The `residual-promise@1` parser is a crate module (`parsePromises`: the `surface | consumer | date | owner` block, quarantined malformed rows, absolute line numbers) — a shared import, never a second parser | `packages/agentic-workflow/src/residual-classify/index.mjs:31-380`, read 2026-11-30 | base `677f990e5` | O2 (P2) |
| PE-003 | code-read | The S2 alignment row is pure lane prose: the reference prescribes the read, the D-row landing and the absent-slot record — no runtime actor exists to make deterministic | `skills/unit-lane/references/DESIGN.md` §The project headlight + §Stage 3 — ask, read 2026-11-30 | base `677f990e5` | O3 (P3) |
| PE-004 | code-read | The templates' published grammar blocks are the `spec-requirement@1` / `task-spec-link@1` text fences; 744's twin lesson (memory `unit/744-definition-templates/doc`) pins the twin-slice hazard: a suite slices template sections by phrase, so twins may differ in the `## ` tokens of an example without breaking the pairing suite | `docs/features/_TEMPLATE/SPEC.md` + `template/docs/features/_TEMPLATE/SPEC.md` read 2026-11-30; 744 review record | base `677f990e5` | O4 (P4) |
| PE-005 | code-read | The D1 unit slug is `lane-scope-guards`, the branch `feat/745-lane-scope-guards` (renamed locally, no remote head existed), the worktree leaf keeps the stale `feat-745-definition-templates` name until close | `git ls-remote --heads origin` (no `feat/745*`), `git branch`, 2026-11-30 | base `677f990e5` | lane state; the close-out follow-up row in `## Future cost` |
| PE-006 | command | The charter slots are absent on this repository's own guide — S2's absent-slot degradation, exercised by the unit itself | `runner charter state --guide AGENTS.md --slots "Active objective,Standing requirements"` → `filled 0 · placeholder 0 · absent 2`, exit 1, 2026-11-30 | current | D5; O3's skip record |

### Obligations

Id `O<number>`; every row `planned` at cut time, `verified` (or evidenced `n/a`)
before the unit ships. Shape owner:
`skills/pre-execution-review/references/LEDGERS.md` (§2);
`AC-<name>` rows mirror this unit's frozen criteria.

| id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | AC A1 | A1's red-first ordering: the corpus lands observed red, the producer observed green, both runs as `E` lines with both SHAs | P2 | P2 | execute-phase | `bun test scripts/phase-lint.test.mjs` | the `E` lines naming both runs and their SHAs | verified |
| O2 | AC A2 + INV-002 | an uncited task and an unserved criterion are refused (or reported) naming the gap; a complete plan passes regardless of domain | P2 | P2 | execute-phase | `bun test scripts/phase-lint.test.mjs` | the P1 corpus rows red→green recorded | verified |
| O3 | AC A3 | the alignment question appears only when the slot exists, asked once, the answer persists in `decisions.md` — plan phases never re-ask; absent slot = explicit skip with reason | P3 | P3 | execute-phase | `bun scripts/check-skill-context.mjs` | the design prose's ask-stage row + the absent-skip record (D5 as this unit's own dogfood receipt) | verified |
| O4 | AC A4 | the grammar cells enter `spec-requirement@1`/`task-spec-link@1`-adjacent surfaces: templates ×4 + the `normative-surfaces@1` row; `check-skill-context` route budgets within ceilings | P4 | P4 | execute-phase | `bun test scripts/structural-sibling-pins.test.mjs` | four paired template twins + the inventory row committed | verified |
| O5 | S2 non-negotiable 2 | the alignment answer is always the owner's: the ask stage asks, never infers | P3 | P3 | execute-phase | `rg -n "alignment" skills/unit-lane/references/DESIGN.md` matches ≥1 | the `E` row with the grep receipt | verified |
| O6 | S3 non-negotiables 1, 4 | the completeness check is a script and fails closed by name (which task, which criterion); no model call anywhere near it | P2 | P2 | execute-phase | `bun test scripts/phase-lint.test.mjs` | refusal findings naming task id + criterion id in the corpus | verified |
| O7 | S3 non-negotiable 3 | scaffold tasks are legitimate through `residual-promise@1`: a planned-consumer citation resolves against the unit folder's `decisions.md` rows, never an orphan | P2 | P2 | execute-phase | `bun test scripts/phase-lint.test.mjs` | the resolved/quarantined corpus rows | verified |
| AC-A3 | AC A3 (this unit's own answer) | the lane records its own alignment row: `n/a` skip, slot absent (D5) | — unit start | (this cut) | unit-lane | `runner charter state --guide AGENTS.md --slots "Active objective,Standing requirements"` exit 1 printing `slot absent` | D5's row + the command receipt above | verified |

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

Re-read after the plan cut (`P1`–`P6` in `## Tasks`), superseding the first cut
(the plan now carries six phases, so the execution-phase set and the relay leg
count differ):

```text
TRIAGE — 745-lane-scope-guards (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: release: small scope
Budget: strong
relay: bootstrap-needed — no packet at .pi-web/relays/745-lane-scope-guards
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .pi-web/relays/745-lane-scope-guards/ (charter → docs/features/745-lane-scope-guards/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 745-lane-scope-guards P1` · STOP for the answer · on "relay" set `State: Active` in .pi-web/relays/745-lane-scope-guards/status.md then dispatch_relay(packet: ".pi-web/relays/745-lane-scope-guards", leg: "1") as the final action · legs: 7 = 6 phases + 1 coherence review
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

Append-only.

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

- **L1** — 2026-11-30, the request (`unit-lane --from-issue 745`), verbatim:

> NEW FEATURE: scope guards in the lane's design/plan stages — objective-alignment row and closed task-to-criterion citation
- **E1** — 2026-11-30, `runner ceremony tier classify` · exit 0 · tier `standard`, reason_kind `empty-change` (fail closed upward), no signals.
- **E2** — 2026-11-30, `runner elicitation check` (bank ×spec) · exit 0 · `ELICITATION CHECK PASS — 5 row(s) · 0 question(s) · feature`.
- **E3** — 2026-11-30, `runner memory probe` · exit 0 · `MEMORY PROBE — degraded` (session-ambiguity · `sync_target_closed_space`); engram 3.7.2 answering.
- **E4** — 2026-11-30, `runner charter state --guide AGENTS.md --slots "Active objective,Standing requirements"` · exit 1 · `filled 0 · placeholder 0 · absent 2` — S2's absent-slot degradation, dogfooded (D5).
- **G1** — 2026-11-30, `runner unit-doc 745-lane-scope-guards validate` · exit 0 · `{"ok":true,"violations":[]}` — at template copy; re-validated at plan cut.
- **E5** — 2026-11-30, `bun test scripts/phase-lint.test.mjs` · exit 1 · `164 pass · 5 fail` — the added closed-citation cases (planned-consumer resolved/unresolved/quarantined; skip reasoned/empty; reasoned suppression) observed red on the producer-absent tree; all pre-existing corpus green. A1's red receipt @ `e3f1fae4e` (the red-suite commit lands alone).
- **E6** — 2026-11-30, `bun test scripts/phase-lint.test.mjs` · exit 0 · `169 pass · 0 fail` — the five closed-citation cases observed green on the producer @ `664cc4ae6`: the resolving `(Planned consumer: …)` cell counts as the scaffold task's citation, the unresolved and quarantined surfaces refuse by name, the reasoned skip suppresses `spec-unlinked`, the empty marker is refused. A1's green receipt, paired with E5. Related gate: the crate package suite carries 9 failures in `doc.query`/`doc.hybrid`, identical with this change stashed (no embeddings key in this environment) — pre-existing, not this unit's validator set.
- **E7** — 2026-11-30, `bun scripts/check-skill-context.mjs` · exit 0 · `PASS context budgets: 33 skills` on the P3 @ `a2ac127b4` tree (also `--routes` exit 0, `PASS route budgets: 14 routes`; DESIGN.md grew to 454 lines / 6,635 est inside its 489 / 7,120 ceilings — no re-base, no ceiling touched). O5's receipt: `rg -c "alignment" skills/unit-lane/references/DESIGN.md` → `2` (≥1). Test-impact verdict `empty` (`bun scripts/test-impact.mjs --base 7c1ee7b9d` · exit 0 · no executable path changed) — prose-only, no TDD ceremony, verdict recorded per the block's own reason. O3's receipts: `runner unit-route --triage 745-lane-scope-guards` matching the served block (`relay: active (leg 3)`); `runner unit-doc … validate` exit 0; `runner phase-lint` on the unit doc exit 0 (6/6 PASS, fingerprint `188c3ddaff9dc06f…` unchanged); `runner diff-guard --base 7c1ee7b9d` PASS (28 lines ±, 2 files, limit 8); `runner relay check` exit 0.
- **G2** — 2026-11-30, `runner phase-lint docs/features/745-lane-scope-guards/SPEC.md` · exit 1 then exit 0 — the plan cut's Tasks section was BLOCKED (three `Relevant files` lists without the comma separators, P3 without a validator, P2's `scaffold` read as a creation verb); repaired at `11c4e8c31` (formatting only, no task shape changed) and re-run PASS (6/6, fingerprint `188c3ddaff9dc06f…`).
- **P1** — 2026-11-30, `docs/features/745-lane-scope-guards` — the closed-citation corpus red cases landed at `e3f1fae4e` (five cases, observed red on the added cases, 164 pre-existing green); the plan-formatting repair `11c4e8c31` preceded them so the pre-step phase-lint gate could run. Next: P2 — the citation producer in the crate sensor (`packages/agentic-workflow/src/runner/sensors/phase-lint.mjs`, `unit-doc-phases.mjs`), landing A1's green `E` line on the commit that satisfies the P1 cases.
- **P2** — 2026-11-30, `packages/agentic-workflow` — the citation producer landed @ `664cc4ae6`: `(Planned consumer: <surface, …>)` enters `unit-doc-phases.mjs` as own-line metadata exactly like `(Implements: …)`; the CLI entry resolves it against the linted doc's sibling `decisions.md` through the shared classifier `parsePromises` (`residual-promise@1`), a resolving cell satisfying the task's citation (D3); `(skip: <reason>)` enters `parseSpecs`, a reasoned marker suppressing `spec-unlinked` and an empty one refusing as `spec-skip-unreasoned` (D4); the unresolved surface and a quarantined promise row refuse by name (`planned-consumer-unresolved` / `planned-consumer-quarantined`). A1 closed (red E5 @ `e3f1fae4e` → green E6 @ `664cc4ae6`). Next: P3.
- **E8** — 2026-11-30, P4's validators on the templates ×4 + the `AGENTS.md` row @ `1f0d6928a`: `bun test scripts/structural-sibling-pins.test.mjs` · exit 0 · 8 pass / 0 fail (the committed validator); `bun test scripts/normative-drift.test.mjs` · exit 0 · 24 pass / 0 fail (the drift gate reads the new `citation-closure` row and the four `citation-closure@1` blocks it binds); the twin suites green (`unit-doc-contract` + `scaffold-parity` + `vocabulary-parity` + `spec-by-reference` · 92 pass / 0 fail — the fence-aware pairing and the S15 slices intact, the 744 twin-slice hazard held: the four twins carry the byte-identical region); `bun scripts/check-skill-context.mjs` exit 0 · `--routes` exit 0 · `--documents` PASS after the accepted re-pin (machine 244 → 245, lines 796 → 797, est 17,575 → 17,625 — the row's exact boundary, the manifest's recorded hand edit with its own source row, no ceiling arithmetic); test-impact verdict `targeted` (`bun scripts/test-impact.mjs --base bb1f8ad73` · exit 0 · the budget manifest's JSON counts as an executable path, 6 suites) — all six observed green (`scripts/check-skill-context.test.mjs`, `scripts/guide-split.test.mjs`, `scripts/promise-coherence.test.mjs`, `scripts/shared-doc-merge.test.mjs`, the crate's `test/tool-choice.policy.test.mjs`, the pi package's `test/skill-parity.test.mjs` after `bun run bundle:skills` re-staged the gitignored pack-time bundle against leg 3's DESIGN.md edit — build output, never committed). Runner gates: `runner setup-env --check` PASS; `runner unit-route --triage …` matched the served block (`relay: active (leg 4)`); `runner unit-doc … validate` exit 0; `runner phase-lint` on the unit doc PASS 6/6 (fingerprint `188c3ddaff9dc06f…` unchanged); `runner diff-guard --base bb1f8ad73d` PASS (72 lines ±, 6 files, limits 400/8); `runner relay check` exit 0; `bun scripts/skill-lint.mjs` 0 findings.
- **P3** — 2026-11-30, `skills/unit-lane` — the two guards landed as lane prose @ `a2ac127b4`: the design headlight section (`DESIGN.md`, its owner) now holds the objective-alignment row — a present slot routes the one alignment question to the ask stage, the owner's answer lands as a `decisions.md` D-row, `slot absent` records the `n/a` skip with the read's reason (D5 is this unit's own receipt), and plan phases never re-ask either path; `PLAN.md` holds the closed citation set as the plan-side gate's rule — `(Implements:)` both directions, the reasoned `(skip:)` marker, the scaffold's `(Planned consumer: …)` cell resolved against `residual-promise@1` — with the sensor's named refusals (the D2-narrowed enforcement) and a checklist row restating the closure. Validator green (E7); test impact `empty` (prose-only). Next: P4.
- **E9** — 2026-11-30, P5 — the whole-unit gate at the branch head, four runs, one root cause settled:
  the first full-gate run of the lane (`bun scripts/local-gate.mjs` · exit 1) surfaced three name-gaps the
  legs' validator subsets had never reached, plus the recorded crate caveat, each repaired at its own
  commit: (1) `version-parity-content` refused both packages' changed content (the crate's producer
  files, the Pi package's `skills/` source) — the release intent `.changeset/745-lane-scope-guards.md`
  shipped declaring `@gtrabanco/agentic-workflow`, `@gtrabanco/pi-agentic-workflow` and `unit-lane` minor
  (`bun scripts/lint-changeset.mjs` · exit 0) and the generated projection was brought current
  (`bun scripts/docs-generate.mjs` · exit 0 — the unit's `planned` roadmap row and `docs/generated/units.md`
  row land; the frontmatter has been set since the plan cut, so the staleness predates this leg)
  @ `e017ad29b`; (2) the gate inventory refused `uncited-surface` — P4's `citation-closure` row in
  `AGENTS.md`'s `normative-surfaces@1` was claimed by no `docs/workflow/GATE_INVENTORY.md` row —
  one comma-list append @ `4045b6fe2`; (3) reading-coverage refused `unrowed` — the unit's own
  `docs/pre-spec/2026-11-30-lane-scope-guards.md` carried no ledger row — one row added
  in the sorted position @ `b1692c855`. Then the crate caveat settled: `doc.query` (3 fail) + `doc.hybrid`
  (6 fail) are the pre-existing 9, and the cause is the session's own ambient
  `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` environment leaking past the fixtures' "no provider configured"
  assumption (the sandbox spreads `…process.env`, so a configured provider in the session shell shifts the
  declared degradation to `unavailable-embeddings-not-indexed`) — not this unit's code. The clean run:
  `env -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_API_KEY -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BASE_URL
  -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MODEL -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MAX_REQUEST_CHARS bun
  scripts/local-gate.mjs` · exit 0 · `PASS — 21 step(s) in 791s` on the `b1692c855` tree (validator: all
  gate steps green, the root gate's 150 suites included — the E6 caveat is verified and superseded:
  with the ambient vars stripped the two suites pass 53/0 directly, a stricter proof than the
  stashed-diff comparison). Runner gates: `runner unit-route --triage …` matched the served block
  (`relay: active (leg 5)`); `runner unit-doc … validate` exit 0; `runner phase-lint` on the unit doc
  PASS 6/6 (fingerprint `188c3ddaff9dc06f…` unchanged); `runner diff-guard --base 1717ff853` PASS
  (35 lines ±, 5 files, limits 400/8); `bun scripts/check-skill-context.mjs --documents` exit 0; `runner
  relay check` exit 0; `bun scripts/prose-gate-inventory.test.mjs` exit 0 (22/0 after the one-row repair);
  `bun test scripts/reading-coverage.test.mjs` exit 0 (6/0).
- **P4** — 2026-11-30, templates + the drift gate — the four SPEC template twins (`docs/features/_TEMPLATE`, `docs/fix/_TEMPLATE`, `template/docs/features/_TEMPLATE`, `template/docs/fix/_TEMPLATE`) declare the two closed-citation grammar cells beside `task-spec-link@1` in a `citation-closure@1` block — the `(Planned consumer: <surface, surface…>)` cell and the `(skip: <reason>)` marker, each naming the refusals the sensor fires (`planned-consumer-unresolved` / `planned-consumer-quarantined` / `spec-skip-unreasoned`, the producer @ `664cc4ae6` — cited, never re-derived); `AGENTS.md`'s `normative-surfaces@1` inventory carries the `citation-closure` row bound to `block:citation-closure@1`, and the guide-layer manifest (`docs/workflow/SKILL_CONTEXT_BUDGETS.json`) re-pins to the row's exact boundary with its recorded `issue #745` source row. Validators green (E8), O4 verified. Next: P5.
- **P5** — 2026-11-30, `docs/features/745-lane-scope-guards` — the whole-unit verification landed: the local gate runs PASS end to end at the branch head (E9's clean run, 21/21 steps in 791s) with the branch's three repair commits (`e017ad29b` release intent + projection, `4045b6fe2` claim row, `b1692c855` ledger row) carrying the three name-gaps the full gate surfaced — the whole-unit validator is satisfied on this tree, and the crate caveat is settled as session-environment (not code). Next: the coherence-review leg, then P6 (release settle after the PR carries the unit).
- **E10** — 2026-11-30, the coherence-review leg's re-runs at `c0faa6eaa`: pre-step gates `runner relay check 745-lane-scope-guards` exit 0 (`state: Active`, `legs: 5 → 6`, fingerprint `bac47e6210fc4bd1`); `runner unit-route --triage` matched the served block (`relay: active (leg 6)`); `runner unit-doc … validate` exit 0 (`{"ok":true,"violations":[]}`); `runner phase-lint` on the unit doc PASS 6/6 (fingerprint `188c3ddaff9dc06f…` unchanged). Validators: `bun test scripts/phase-lint.test.mjs` exit 0 · 169 pass / 0 fail; `bun test scripts/structural-sibling-pins.test.mjs` exit 0 · 8 pass / 0 fail; `bun scripts/check-skill-context.mjs --routes` exit 0 (14 routes) and `--documents` PASS (8 budgeted documents). Red-first commit order ancestor-checked: `git merge-base --is-ancestor e3f1fae4e 664cc4ae6` → yes (the red suite lands alone before the producer).
- **R1** — 2026-11-30, coherence review (relay leg 6, review budget attempt 1 of 3) — `HEAD c0faa6eaa` · verdict MERGE-READY, no open findings · cycle 1 · last full-gate receipt: E9's PASS (21/21 steps @ `b1692c855`; the tree since carries only this doc's prose receipts, so the gate receipt stands). Evidence reviews: A1 verified by commit order (red `e3f1fae4e` alone-before green `664cc4ae6`); A2 verified by the suite's green run plus the producer read — the refusals name the task, criterion or surface id, and an unreasoned skip refuses under its own id alongside the still-unserved criterion; A3 verified by DESIGN.md's alignment row + D5's own-recorded `n/a` skip; A4 verified by the budgets + E9. Scope read against `## Non-goals` over the full 21-file diff vs base `d524967498`: no driver work, no new skill, no decision-substrate consumption, no schema package touched (no envelope mirror obligation), domain-agnostic prose throughout. The implementation resolves the planned consumer fail-closed both ways (unresolved surface names the gap; a quarantined promise row refuses instead of guessing from a malformed record — a shared `parsePromises` import, never a second grammar). Noted non-blocker (no correction round): PLAN.md's prose names two of the three planned-consumer refusal ids and describes the quarantined one without spelling `planned-consumer-quarantined`; the templates and the sensor own the full set — a cited surface, never a re-derived one. Environment dependency for the settle leg: the pre-push hook runs the offline gate subset, and the branch's `targeted` test impact includes the crate suite, which passes only with the ambient `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` vars stripped — push under the E9 `env -u …` form.
- **E11** — 2026-11-30, P6 settle — the push-range evolution-regression gate re-verified before first push — the `runner dimension-regression` route at `--base d5249674`, invoked as `bun packages/agentic-workflow/bin/agentic-workflow.mjs dimension-regression --base d5249674` (the local route — the `4.10.1` pin is registry-unpublished until merge, so `bunx` cannot resolve it and the fallback candidates wait on the same publish) · base 21 dimensions → head 21 dimensions, none dropped, 1 review surface in range — the first run's `refused` verdict was the gate demanding exactly this receipt (`missing-reverification-evidence`), which this line records; the re-run with the receipt in place returns `clean`. Same pre-push gate surfaced one designed maintenance: `scripts/findings-corpus.test.mjs`'s `reviewMarks` pin re-pinned 195 → 196 (leg 6's `R1` mark is the one grown row; `findings` 1193, `legacyLedgers` 56, `foldAnnotated` 229 all hold; re-measured at this head, exact-equal shape unchanged, provenance recorded beside the pin — the file's own re-pin precedents). Suite after the re-pin: 17 pass / 0 fail.
- **P6** — 2026-11-30, release settle — the branch pushed and opened as [PR #775](https://github.com/gtrabanco/agentic-workflow/pull/775) against `main` (one PR for the unit, `.pi-web/` packets excluded); the roadmap row settled via the crate writer (`rowUpsert` CAS, revision `2df947c4` → `36d50a9e`, status `done · [#775](…)` — every other cell preserved; the first write replaced the whole row and was discarded for a full-row upsert, the writer's API takes the full row); the generated projection synced (`bun scripts/docs-generate.mjs` · verdict PASS) and `runner roadmap-settle` · PASS · 303 unit docs checked, 0 violations. The S3 premise-correction comment landed on #745 ([comment](https://github.com/gtrabanco/agentic-workflow/issues/745#issuecomment-7286870632), the D2 carrier) with the standing sign line. Unit complete: P1–P6 landed, ACs A1–A4 verified, R1 review established.

## Next

Nothing — the unit is delivered and awaiting the owner's PR #775 merge (the pre-push gate for it is green; `ROADMAP.md` line 230 now reads `done · [#775](https://github.com/gtrabanco/agentic-workflow/pull/775)`). Environment note for any future push on this tree: the crate package suite (and the local gate) pass only with the session's ambient `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` vars stripped (E9 — root cause, previously an unexplained nine-failure set).
## References

- Issue: https://github.com/gtrabanco/agentic-workflow/issues/745 (`Closes #745`)
- Related (soft): #669 (the driver executes these steps with bounded prompts; landing this
  first lets `/flow`/`/draft` inherit both guards), #743 (the alignment question reads the
  objective slot; absent slot = explicit `n/a` skip — both orders work), #438 — closed
  (the scaffold exemption reads `residual-promise@1` from its owner), #744 (same template
  grammar family — coordinate so the template edits do not collide; batch-scheduler orders
  the lanes)
- Pre-spec: `docs/pre-spec/2026-11-30-lane-scope-guards.md`