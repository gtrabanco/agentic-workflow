---
type: fix
scope: small
---

# fix/1132-retention-eligibility-predicate

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"GLM","version":"5.3-flash"},"reasoning_effort":"off"}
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

## Issue

`#1132` — tracked issue in the project's forge. The PR must close it via
`Closes #1132` in the body.

## Specs

**S1 — Bug A: the eligibility predicate must never answer `eligible` for a unit the write path refuses.**
> **Bug A** — `classifyUnitRetention()` (or `planRetention`'s projection) never answers `eligible` for a unit the write path refuses; the two classes are typed states in `RETENTION_STATES` with published refusal reasons, mirroring the closed-vocabulary rule; the schema suite pins the two new rows (red-first).

**S2 — Bug A: parity across dry run, sensor and write path.**
> **AC2** — on this repository's tree, `doc archive --dry-run`'s summary and `workflow-status`'s `detail.retention` agree with the write path's refusal set (0 row the write refuses is offered as eligible).

**S3 — Bug B: a partial sweep's refusal line must not state a falsehood.**
> **AC3** — a run that archives ≥ 1 and refuses ≥ 1 exits per the contract and its stderr names `archived=<n> · refused=<m>` with the first refusal's code; the phrase *"before any byte moved"* appears only when `archived.length === 0`.

**S4 — Documentation currency.**
> **AC4** — `docs/workflow/RETENTION.md`'s eligibility table and the exit wording match what ships (documentation currency in the same PR).

## Impact

Callers of `classifyUnitRetention()`/`RETENTION_STATES`: the retention write path (`packages/agentic-workflow/src/retention/retention.ts` — `assessUnit` feeds the predicate; the write-path refusals must stay reachable as typed states), the dry-run printer and `workflow-status`'s `detail.retention` projection (`packages/agentic-workflow/test/workflow-status-retention.test.ts` pins it), and the CLI rendering in `bin/agentic-workflow.ts`'s `doc archive` case. The schema package publishes the vocabulary, so a new state value moves three packages' readers in one PR. The write path's skip-and-continue semantics are unchanged; the refusal-reason codes `manifest-invalid` (empty trim list) and `missing-settled-section` (SPEC lacking the settled sections) must become non-candidate states rather than write-time surprises.

## Surfaces

- packages/agentic-workflow-schema
- packages/agentic-workflow
- docs/workflow

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `RETENTION_STATES` closed vocabulary | two new typed states with reasons, published from the schema const and mirrored in the state table | `<where it landed>` |
| `doc archive --dry-run` / `workflow-status` projection | the plan's summary and rows classify the two refusal classes as non-candidates | `<where it landed>` |
| CLI refusal rendering | the partial-write branch prints `archived=<n> · refused=<m> (first reason: <code>)` | `bin/agentic-workflow.ts` `doc archive` case (P3) |

## Non-functional requirements

The charter's `Standing requirements` slot names no standing list (`slot absent` → the section degrades to the recorded manual obligation): every row below is answered from issue #1132 alone or `n/a`.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| a11y | n/a — no UI surface | n/a |
| security-by-default | CLI refusal output | covered — refusal reasons stay on stderr, exit contract unchanged |
| error states | partial-write reporting | covered — AC3's rendering branch |
| observability | n/a | n/a |
| i18n-and-copy | refusals/docs | covered — English-only committed artifacts (IR9) |

## Retirements

Strictly additive unit: two added vocabulary rows and one rendering branch; no surface is removed. The inventory is the diff — no state value or writer is deleted.

## Non-goals

No change to the write path's skip-and-continue semantics, the archive manifest contract (`doc-retention-archive@1`), the restore path, the `mode` gating, or the exit contract (`0`/`2`). No retroactive settle of the 8 legacy units — their candidacy answer changes, their content is never rewritten by this fix.

## Risk tier

Computed 2026-12-27 with `runner ceremony tier classify --paths packages/agentic-workflow/src,packages/agentic-workflow-schema/src,docs/workflow/RETENTION.md`:

- **Tier** — `standard` · **Task Size** — `{understood, contained_risk: contained, resumable_from_diff: true, ceremony: unit-doc, verification: gates}`
- **Named high-risk item** — none — not a high-tier unit

## Future

none — reviewed 2026-12-27, nothing was deferred.

## Future cost

none — the two new states are closed-vocabulary rows existing readers already switch on `state`; no standing obligation is imposed beyond the schema suite pinning them.

## Applicable tests

- `packages/agentic-workflow-schema/test/doc-retention.test.ts` — the two new states (red-first)
- `packages/agentic-workflow/test/doc-retention.test.ts` — the write path's parity (empty-trim and missing settled sections classify as non-candidates)
- `packages/agentic-workflow/test/doc-retention-cli.test.ts` — the partial-write rendering branch
- `packages/agentic-workflow/test/workflow-status-retention.test.ts` — sensor projection parity

## Known pre-existing issues

- None recorded for this surface; #1131 fixed the settled-order coupling on the writer side of the same seam — `does-not-affect` this unit's detection-side fix.

## Tasks

- P1 — schema suite red-first: add the two new eligibility classes to `RETENTION_STATES` (`no-trail` for an empty trim list, `carrier-incomplete` for a SPEC missing a settled section) and pin both rows' verdicts (validator: `bun test packages/agentic-workflow-schema/test/doc-retention.test.ts` exits 0)
  (Implements: S1)
  - Relevant files: packages/agentic-workflow-schema/src/doc-retention.ts, packages/agentic-workflow-schema/test/doc-retention.test.ts
- P2 — the two parity inputs reach the predicate: `assessUnit` passes the empty-trim and settled-section-setup facts into `classifyUnitRetention`, and the write path's refusal for those classes is unreachable (validator: `bun test packages/agentic-workflow/test/doc-retention.test.ts` exits 0)
  (Implements: S1, S2)
  - Relevant files: packages/agentic-workflow/src/retention/retention.ts, packages/agentic-workflow-schema/src/doc-retention.ts
- P3 — CLI rendering branch: a partial sweep prints `archived=<n> · refused=<m> (first reason: <code>)`; the "before any byte moved" phrase only when nothing archived (validator: `bun test packages/agentic-workflow/test/doc-retention-cli.test.ts` exits 0)
  (Implements: S3)
  - Relevant files: packages/agentic-workflow/bin/agentic-workflow.ts, packages/agentic-workflow/test/doc-retention-cli.test.ts
- P4 — docs currency: `docs/workflow/RETENTION.md`'s eligibility table and exit wording match the shipped states and rendering (validator: `bun scripts/local-gate.ts` exits 0)
  (Implements: S4)
  - Relevant files: docs/workflow/RETENTION.md
- P5 — verification: build + parity on the repo tree — dry run and `workflow-status` projection name the same non-candidate set the write path refuses (validator: `bun run --cwd packages/agentic-workflow build` exits 0, then `doc archive --dry-run` + `workflow-status` parity check)
  (Implements: S1, S2, S3)
  - Relevant files: packages/agentic-workflow

### Planning evidence

XS/S unit — ledger embedded. Claims and carriers recorded in the Log's E lines as each phase runs.

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| OB1 | issue #1132 AC1 | the one eligibility predicate cannot disagree with the write path | P1 | P1 | schema const owner | schema suite | E-line red run + green run | verified |
| OB2 | issue #1132 AC2 | dry run / sensor / write path name the same candidate set | P2 | P2, P5 | retention module owner | parity tests | E-line parity output | verified |
| OB3 | issue #1132 AC3 | the partial-write message never contradicts its own receipt | P3 | P3 | CLI owner | cli suite | E-line rendering output | verified |
| OB4 | issue #1132 AC4 | docs match what ships | P4 | P4 | docs currency rule | local gate | G-line gate run | verified |

## Triaged steps

> Paste the `## Triaged steps` block from `runner unit-route --triage <slug>`
> here verbatim. This block is the machine's authoritative step list; the lane
> never re-derives or reorders it (owner: `skills/unit-lane/SKILL.md` §Turn contract).

```text
TRIAGE — 1132-retention-eligibility-predicate (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
```

> Re-pasted 2026-12-27 (leg 4): the lane-era unit-lineage re-derivation
> (`runner unit-route --triage 1132-retention-eligibility-predicate`) no longer
> matches the triage-era block — the triage tier decided plan/tests/review/docs
> run instead of being skipped; the new block above replaces it verbatim.

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed
yet. A folded row leaves this table and becomes a `## Log` line. Rows are appended
by `review-change` and `triage-issue` — this section is that ledger's collapsed
carrier, never a second ledger.

```text
findings-table@1
column | shape | what it holds
id | F<n> | the stable finding id a fold and a log line cite
target | S<n> · <file>:<line> | the requirement or the location the finding names
axis | <axis> | the review axis that found it
severity | BLOCKER \| CRITICAL \| WARNING \| SUGGESTION | the published ladder: `BLOCKER` requires a reproducer and is never a conversion target
impact | blocking \| docs-only \| report-only | whether the finding affects behaviour, only documents, or nothing that blocks
class | product \| plan \| source \| environment \| runtime \| workflow | the owner that repairs it
route | fold \| replan-in-unit \| decision-required \| product owner — … \| <free prose> | where the row goes; the router reads this column's head first
```

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

Append-only. `L1` is the issue text verbatim; every later line carries one kind token from `log-kind@1`.

- **L1** — 2026-12-27, the issue, verbatim (title): `doc retention: the eligibility predicate reports eligible for units the write path always refuses, and a partial sweep's refusal line states a falsehood`
  ```
  Bug A — the eligibility predicate reports `eligible` for documents the write path always refuses (predicate/verdict disagreement): 21 units with an empty trim list → stageArchive composes files: [] → the archive validator refuses → manifest-invalid; 8 legacy units whose SPEC lacks ## Acceptance criteria → settleUnitDoc refuses missing-settled-section. Bug B — the archive receipt's refusal line states a falsehood when the run partially wrote: the CLI renders "the write path refused before any byte moved" while archived · rows print above it.
  ```
- **L2** — 2026-12-27 — D — task P1's ordering decision: the two write-path refusal classes entered `RETENTION_STATES` as the typed states `no-trail` (empty trim list → stageArchive's `manifest-invalid`) and `carrier-incomplete` (SPEC missing a settled section → settleUnitDoc's `missing-settled-section`), with the new predicate inputs `hasTrim` and `settledComplete` checked after the open-findings gate and before the dirty-tree gate. Reason: the states extend the closed vocabulary the write path, sensor and dry run already switch on `state`, so parity (S2) follows without a second predicate.
- **L3** — 2026-12-27 — E — red run: `bun test packages/agentic-workflow-schema/test/doc-retention.test.ts` @ 6eac0dbd9 (suite-only commit) — 5 pass / 1 fail — the new rows fail because `RETENTION_STATES` lacks `no-trail`/`carrier-incomplete`. Green run @ 32d605ea0 — 6 pass / 0 fail; full schema suite 1287 pass / 0 fail. OB1 validator satisfied.
- **L4** — 2026-12-27 — D — task P2's parity wiring: `assessUnit` proves both predicate inputs from the folder's own facts — `hasTrim` from the sorted file list against `UNIT_DOC_TRIM_FILES`, `settledComplete` against the shape's own settled requirement (a `compressed` carrier answers against `UNIT_DOC_COMPRESSED_SECTIONS`, a re-cut carrier against `UNIT_DOC_SETTLED_SECTIONS`). Reason: the write path's refusal classes are then typed states the whole plan shares, and the write path's refusal for those classes becomes unreachable.
- **L5** — 2026-12-27 — E — red run: `bun test packages/agentic-workflow/test/doc-retention.test.ts` @ 2afcd60e6 (suite-only commit) — 12 pass / 2 fail — `assessUnit` answers `eligible` for a no-trail folder and the write path refuses `manifest-invalid` instead of the typed state. Green run @ 5d126f04c — 14 pass / 0 fail; `workflow-status-retention.test.ts` 4 pass / 0 fail; typecheck clean. Known pre-existing, unrelated: the full package suite carries 2 order-dependent failures in `cli.surface.test.ts` / `runner.extensions.test.ts` — both fail identically at the P1 base commit d7e22614f and both pass in isolation; `does-not-affect` this unit. The `unclassified-file` repro fixture gained a trimmable file so it tests its own class rather than a second no-trail (code unchanged, IR3 respected).

- **L6** — 2026-12-27 — E — red run: `bun test packages/agentic-workflow/test/doc-retention-cli.test.ts` @ 84b24fbbb (suite-only commit) — 5 pass / 1 fail — the partial sweep (one eligible unit archived, a second eligible unit's existing archive target refusing `archive-exists`) exits 2 with archived rows above a refusal claiming "before any byte moved". The case line grew the suite in its own commit. Green run @ 23f47400c — 6 pass / 0 fail; the full retention set (`doc-retention.test.ts` + `doc-retention-cli.test.ts` + `workflow-status-retention.test.ts`) 24 pass / 0 fail. The refusal line now renders `archived=<n> · refused=<m> (first reason: <code>)` once anything was archived and keeps the nothing-moved wording only when `archived.length === 0`; exit contract and skip-and-continue semantics unchanged. OB3 validator satisfied; OB3 closed.
- **L7** — 2026-12-27 — E — P4 gate run: `bun scripts/local-gate.ts` — PASS, 21 step(s) in 361s. Gate repairs this phase carried: the branch's changed packages (crate + schema) needed release intent, added as `.changeset/1132-retention-eligibility-predicate.md` declaring both `patch` (the version-parity-content step's changeset route); the lane-era `unit-lineage --stage plan` re-derivation no longer matched the triage-era block, so `## Triaged steps` was re-pasted verbatim from `runner unit-route --triage` and the obligation statuses were normalized to the ledger vocabulary (`planned`/`verified`, LEDGERS.md §The `status` cell — OB1–OB3 are evidenced `verified`, OB4 became `verified` at this run); the reading-coverage gate named unit 1132's pre-spec unrowed — rowed in the second-read ledger like every prior unit; the docs-generated projection was regenerated (`docs/generated/units.md` gains the 1132 row); and `SKILL_CONTEXT_BUDGETS.json` re-based RETENTION.md's ceilings by the manifest's own arithmetic (227 lines / 3,117 est → ceil x 1.10 = 250 / 3,429) with the recorded hand-edit row. Docs change: `docs/workflow/RETENTION.md`'s eligibility table names `no-trail` and `carrier-incomplete`, and the refusal bullet states the partial-sweep rendering. OB4 validator satisfied.
- **L8** — 2026-12-27 — E — P5 verification run: `bun run --cwd packages/agentic-workflow build` exits 0; on the repo tree, `doc archive --dry-run` → `doc archive:  · mode=keep-all` (no eligible units) and `workflow-status` → `retention.pending_trim: []` — both name the same empty non-candidate set the typed write path refuses, so OB2's parity holds end-to-end on the live tree (empty-set instantiation; the non-empty classes are pinned by the P1/P2 suites). All P1–P5 steps executed.

## Next

The fresh-context final review (legs complete → review pending), branch push, PR with `Closes #1132`, `State: Complete`.

## References

- Issue [#1132](https://github.com/gtrabanco/agentic-workflow/issues/1132) — this unit's tracked issue (the PR closes it via `Closes #1132`)
- Precedent: #1131 — the writer-side half of the same predicate/verdict seam
- `docs/workflow/RETENTION.md` — the eligibility table this unit updates
- `packages/agentic-workflow-schema/src/doc-retention.ts` — the predicate and vocabulary owner

## Branch

`fix/1132-retention-eligibility-predicate`

## Depends on

None — independent of every open fix.

## Regression scope

- The write path's skip-and-continue semantics — pinned by `packages/agentic-workflow/test/doc-retention.test.ts`
- The mode gating (`keep-all` reports but never trims) — same suite
- The restore path — `packages/agentic-workflow/test/doc-retention.test.ts` restore coverage
- The sensor projection — `packages/agentic-workflow/test/workflow-status-retention.test.ts`
