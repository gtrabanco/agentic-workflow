---
type: fix
scope: small
roadmap_summary: the fixes-table legend's `pending` joins the roadmap's closed status vocabulary with the owner's semantics — `pending` = registered, not triaged; `planned` = registered and triaged — and the three machine readers plus both roadmap writers stop inventing answers for it: the sensor reads the token with no `statusUnknown`, the scheduler reads it untriaged because that is what the legend says, `roadmap list` buckets it under its own status, and `row-upsert` expresses it without rewriting sibling cells.
---

# fix/921-fixes-table-status-vocabulary

> Fix specification — one single unit document. Issue #921, triaged `fix-now`
> 2026-12-10 (medium). Applied through the owner's local inline workflow
> (`aw-apply`): ledgers frozen at cut, the owner is the external verifier, no
> `review-change`, no `audit-pr`, no fold cycle.

```text
doc-provenance@1
written_by: agentic-workflow@5.1.0-canary.20261211.1
schema: @gtrabanco/agentic-workflow-schema@5.1.0-canary.20261211.1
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

`#921` — tracked issue in the project's forge, label `bug`, triaged `fix-now`
(medium) 2026-12-10. The PR closes it via `Closes #921`.

## Specs

**S1 — one closed vocabulary owns the fixes-table statuses.**
> One closed vocabulary owns the fixes-table statuses; the legend in `docs/ROADMAP.md` and `ROADMAP_STATUSES` agree cell-for-cell (one owner, the other cites — `IR11`).

**S2 — `roadmap list` buckets the live rows under their real status.**
> `roadmap list` buckets the ten live `pending` (or migrated `planned`) rows under their real status — verifiable by `runner roadmap list --json` counting zero legend-status rows inside `idea`.

**S3 — the sensor and the scheduler read the surviving token with its real meaning.**
> `workflow-status` `parseStatus` and `batch-scheduler` `isTriaged` read the surviving token with no `statusUnknown` / provisional-co-scheduling flag for a row that the legend calls registered-but-untriaged.

**S4 — `row-upsert` expresses the surviving token without touching cells it was not asked to change.**
> `ceremony roadmap row-upsert` accepts the surviving token without rewriting cells it was not asked to change.

**S5 — the root suite passes with no new exemption from `roadmap-settle`.**
> The root suite passes with no new exemption from `scripts/roadmap-settle.test.mjs`.

**S6 — owner decision at cut (2026-12-12): what the two tokens mean.**
> "Add it to the vocabulary; pending means registered, not triaged." (owner, translated from Spanish)
> "planned means registered and triaged" (owner, translated from Spanish)

The amendment S6 lands on S3 is recorded in `## Amendments` and is part of
this frozen request: the issue's literal AC3 ("no … provisional-co-scheduling
flag") is the part of the issue that contradicted its own legend, so it is
re-cut rather than implemented. The scheduler keeps `triaged: false` for
`pending`; what changes is that the signal is now grounded in the legend's
own token instead of a `below planned` comparison, and the reason text names
the actual state.

## Acceptance criteria

- **AC1 (S1, S6)** — `pending` joins `ROADMAP_STATUSES`, and the
  `docs/ROADMAP.md` fix legend declares it exactly as the owner decided:
  `pending` = registered, not triaged (no SPEC, or a drafted SPEC with the
  branch not open); `planned` = registered and triaged (Tasks `P1…Pn` exist);
  `in-progress`, `done` unchanged; the legend cites the closed owner and the
  closed owner's documented row semantics match the legend cell-for-cell. The
  closed set is one array, imported nowhere as a copy: no literal mirror is
  added (`scripts/vocabulary-parity.test.mjs` stays green).
- **AC2 (S2, S6)** — `ceremony roadmap list` buckets every row by its own
  status cell, fixes included: on the live index the `pending` bucket holds
  exactly the 10 live `pending` fixes, `idea` holds zero fix rows, and no row
  is bucketed under `idea` by the `?? "idea"` fallback except an actually
  unreadable status. The array/object index defect that sent every row to
  `idea` (pre-existing, #684 PE-009) is repaired because AC2's count is
  impossible without it.
- **AC3 (S3, amended by S6)** — `workflow-status` reads `pending` with
  `statusUnknown: false`, no `mapped to 'idea'` observation, not a
  `design_candidates` entry and not `startable_now`; the fix appears in
  `detail.fixes` with `status: "pending"`. `batch-scheduler` reads it as
  **untriaged** (`triaged: false`, provisional co-scheduling) because the
  legend says "not triaged" — never as triaged; its detail names the real
  state (`no triage yet — roadmap status 'pending' (registered, not triaged)`)
  instead of the false `below planned` comparison. `planned` remains triaged.
- **AC4 (S4)** — `ceremony roadmap row-upsert --slug <fix> --status pending`
  exits 0, writes the status cell, and leaves topic, notes and issue-key cells
  byte-identical; the same holds for a feature row with `--status planned`
  (no `--summary`, no `--depends-on`). A bad status still refuses
  `bad-status` with the new set and writes nothing.
- **AC5 (S3, S6)** — `unit-route` never sends a `pending` fix to execution:
  with a unit doc and no open findings it routes to `/unit-lane --fix <n>`
  (`route: plan-from-issue` semantics, `status: pending`), while `planned` and
  `in-progress` keep the execute route. A `pending` fix with open findings
  keeps its fold/replan route (the finding wins; only the no-row fallthrough
  changes).
- **AC6 (S5)** — `scripts/roadmap-settle.test.mjs` runs with no new exemption,
  allowlist entry or weakened assertion; the live-tree case stays green after
  the row flip and `bun scripts/local-gate.mjs --skip-network` passes.
- **AC7 (S4, docs)** — documentation currency ships in the change: the
  `ROADMAP.md` fix legend cites the closed owner and states the `pending` /
  `planned` semantics; `skills/batch-scheduler/references/PLAN.md` states the
  triage rule it now implements; `packages/agentic-workflow/README.md` lists
  the token in the roadmap writer's vocabulary; a changeset declares the
  package.

## Impact

- `packages/agentic-workflow/src/runner/ceremony/roadmap.mjs` — the closed
  status owner: `pending` joins; `list` reads array rows by the two table
  shapes (status/slug by kind), not by object fields that never existed; the
  fallback buckets an unknown status under `idea` only when the cell cannot be
  read at all. `row-upsert` passes omitted bound values through instead of
  `?? ""`.
- `packages/agentic-workflow/src/edit/Roadmap.mjs` — `rowUpsertEdits` and
  `fixRowUpsertEdits` preserve every existing cell the caller did not supply
  on update (the #925 data-loss class; required by AC4); insert still composes
  the row from the arguments.
- `packages/agentic-workflow/src/runner/sensors/workflow-status.mjs` — the
  status parser recognizes `pending` as a first-class non-actionable state
  (not `unknown`, not `idea`), distinct from the feature five-state machine;
  the `nearest five-state` fallback stays for genuinely unknown tokens.
- `packages/agentic-workflow/src/batch-scheduler/index.mjs` — `isTriaged`
  reads `pending` as untriaged (legend semantics) and the detail string names
  the state; `planned`/`in-progress`/`done` stay triaged; the body-verdict
  override (issue #509 S12) is untouched. `index-document` callers are
  unaffected.
- `packages/agentic-workflow/src/runner/unit-route.mjs` — the no-row
  fallthrough routes a `pending` fix to the lane instead of to execution.
- `docs/ROADMAP.md` — the fix legend (owner of the meaning, citing the
  closed set), the `planned` semantics for fixes, and this unit's row
  `pending → in-progress` through the writer.
- `skills/batch-scheduler/references/PLAN.md`,
  `skills/batch-scheduler/SKILL.md`, `skills/workflow-status/references/SENSOR_CORE.md`,
  `packages/agentic-workflow/README.md`, `.changeset/` — the docs the changed
  behavior must not leave stale.
- Consumer impact: `ceremony roadmap list/settle/check`, `workflow-status`,
  `batch-scheduler`, `unit-route`, `roadmap-settle`, `docs-generate`
  (`syncRoadmapDocument` rewrites a fix row's last cell from
  `roadmap_summary:` — the row this unit touches must keep its summary).

## Surfaces

- packages/agentic-workflow
- docs

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `ceremony roadmap list` | rows bucketed by their own cell, fixes under `pending` | `src/runner/ceremony/roadmap.mjs` |
| `ceremony roadmap row-upsert` | accepts `pending`; omitted bound cells preserved | `src/runner/ceremony/roadmap.mjs`, `src/edit/Roadmap.mjs` |
| `roadmap fixrow` | update preserves omitted bound cells (shared #925 class) | `src/edit/Roadmap.mjs` |
| `workflow-status` | `pending` first-class, non-actionable, no `statusUnknown` | `src/runner/sensors/workflow-status.mjs` |
| `batch-scheduler` | `pending` untriaged by the legend's own token, real reason text | `src/batch-scheduler/index.mjs` |
| `unit-route` | `pending` never executes; lane hand-off | `src/runner/unit-route.mjs` |
| `roadmap-settle` | no exemption; live row flips | `scripts/roadmap-settle.test.mjs` |
| docs | legend, plan grammar, sensor contract, README, changeset | the paths named in `## Impact` |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| Fail-closed at the machine boundary | every reader | covered — an unreadable status still falls back to `idea` + observation; an unreadable cell never invents a triage verdict |
| No data loss on a status-only write | both writers | covered — update preserves every cell the caller did not supply |
| English-only committed artifacts | every changed file | covered |
| Determinism / read-only sensors | `workflow-status`, `batch-scheduler` | covered — no new I/O, no wall clock, byte-stable output |

## Retirements

- The "below `planned`" triage inference as a proxy for "untriaged" —
  replaced by explicit `pending` semantics at the legend and the closed set.
- The `row.status ?? row[3]` object-field read on array rows in `ceremony
  roadmap list`/`settle` — replaced by kind-aware cell reads.
- The `?? ""` composition of omitted bound cells on update — replaced by
  preserve-on-update.

## Non-goals

- No row-removal writer (#926) and no removal of merged/stale rows.
- No migration of `pending` rows to another token: the owner's decision keeps
  `pending`.
- No triage of the other nine `pending` rows, and no repair of their stale
  statuses (several issues are already closed; that is data hygiene, not this
  vocabulary change).
- No `declined` handling change, no feature five-state machine change, no
  schema-package vocabulary move (`ROADMAP_STATUSES` is runner-internal — no
  published contract names it, `vocabulary-residency@1` class 3).
- No body/comments triage expansion: the #470 content guard stays
  body-only, and #884/#885's verdicts live in comments.

## Risk tier

`ceremony tier classify --paths …` (resolved pin
`5.1.0-canary.20261211.1`) over the planned set:

- **Tier** — `standard` · **Task Size** — `understood`, `contained`,
  `resumable_from_diff` · **Reason** — `executable-content`
  (`packages/agentic-workflow/src/runner/ceremony/roadmap.mjs`).
- **Named high-risk item** — none; not a high-tier unit.

## Future

none — nothing deferred by the requester.

## Future cost

- A new fix status is a closed-set edit plus the legend, the sensor, the
  scheduler and the router in one change — the same coupling this unit pays
  once. `roadmap list` now derives the bucket from the table's own header, so
  a consumer table with different column names keeps its own shape.

## Applicable tests

- `packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs` — the
  `roadmap list` bucketing + `row-upsert` pending/preserve cases.
- `packages/agentic-workflow/test/edit.test.mjs` — update-preserves-omitted
  cells (feature and fix writers).
- `scripts/workflow-status-sensor.test.mjs` — a `pending` fix: no
  `statusUnknown`, not a design candidate, `detail.fixes.status` is `pending`.
- `scripts/batch-scheduler.test.mjs` — a `pending` row is untriaged with the
  real reason; `planned` is triaged.
- `scripts/unit-route.test.mjs` — a `pending` fix with a unit doc routes to
  the lane, not the executor.
- `scripts/roadmap-settle.test.mjs` — the live-tree case, no new exemption.

## Known pre-existing issues

- `ceremony roadmap list`/`settle` read `row.status`/`row.nn`/`row.slug` on
  `roadmapTableRows` arrays, so every row lands in `idea` and `settle` writes
  nothing — documented in #684 PE-009 as a separate defect. It affects AC2
  directly (a count is impossible), so it is repaired here, disclosed as
  scope coupling rather than silently absorbed.
- #925 (row-upsert erases an omitted bound cell on update) is open; AC4
  requires the same preserve-on-update contract, so the repair lands here and
  the issue is cited. No second implementation is left behind.
- The worktree's `main` is 51 commits behind `origin/main`; the final gate
  runs on this branch's tree only.

## Tasks

- P1 — Cut this unit doc, its frozen ledgers and the row (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/921-fixes-table-status-vocabulary/SPEC.md` prints `verdict PASS`)
  (Implements: S1, S6)
  - Relevant files: docs/fix/921-fixes-table-status-vocabulary/SPEC.md, docs/ROADMAP.md
- P2 — RED corpus: one failing test per requested behavior (validator: `bun test packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs` exits 1 and `bun test scripts/workflow-status-sensor.test.mjs` exits 1)
  (Implements: S1, S2, S3)
  - Relevant files: packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs, packages/agentic-workflow/test/edit.test.mjs, scripts/workflow-status-sensor.test.mjs, scripts/batch-scheduler.test.mjs, scripts/unit-route.test.mjs
- P3 — Closed vocabulary + ceremony readers + writer cell preservation (validator: `bun test packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs packages/agentic-workflow/test/edit.test.mjs` exits 0)
  (Implements: S1, S2, S4, S6)
  - Relevant files: packages/agentic-workflow/src/runner/ceremony/roadmap.mjs, packages/agentic-workflow/src/edit/Roadmap.mjs
- P4 — Sensor + scheduler + router semantics (validator: `bun test scripts/workflow-status-sensor.test.mjs scripts/batch-scheduler.test.mjs scripts/unit-route.test.mjs` exits 0)
  (Implements: S3, S6)
  - Relevant files: packages/agentic-workflow/src/runner/sensors/workflow-status.mjs, packages/agentic-workflow/src/batch-scheduler/index.mjs, packages/agentic-workflow/src/runner/unit-route.mjs
- P5 — Docs currency + changeset (validator: `rg -c 'pending' docs/ROADMAP.md` matches 11 and `bun scripts/lint-changeset.mjs .changeset/fix-921-fixes-table-status-vocabulary.md` exits 0)
  (Implements: S1, S4)
  - Relevant files: docs/ROADMAP.md, skills/batch-scheduler/references/PLAN.md, skills/batch-scheduler/SKILL.md, skills/workflow-status/references/SENSOR_CORE.md, packages/agentic-workflow/README.md, .changeset/fix-921-fixes-table-status-vocabulary.md
- P6 — Verify, projection, row settle (validator: `bun scripts/local-gate.mjs --skip-network` prints PASS)
  (Implements: S5)
  - Relevant files: docs/ROADMAP.md, docs/generated/units.md

```text
task-spec-link@1
kind | shape | what it orders
link | (Implements: S<n>, S<m>, …) | the requirements this task delivers; metadata, never task text
```

```text
citation-closure@1
kind | shape | what it orders
planned-consumer-cell | (Planned consumer: <surface, surface…>) | a scaffold task's citation; the named surfaces resolve against the unit folder's decisions.md residual-promise@1 rows, and an unresolved or quarantined one refuses the plan by name
requirement-skip-marker | (skip: <reason>) | a criterion served by no task records its skip; the reason must be present — a reasoned skip closes the spec-unlinked refusal, an empty reason refuses (spec-skip-unreasoned)
```

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | measured-run | `roadmap list` buckets all 284 rows under `idea` at HEAD (not only the 10 `pending`): `by-status` = `{idea:284, defined:0, …}`; `roadmapTableRows` returns `string[][]` while `list` reads `row.status ?? row[3]` | `bun packages/agentic-workflow/bin/agentic-workflow.mjs ceremony roadmap list` (this session, HEAD `54cc7f08b`); `packages/agentic-workflow/src/index-document.mjs:311-313`; `docs/fix/684-ceremony-roadmap-upsert/SPEC.md:278` | current | O2 |
| PE-002 | measured-run | `workflow-status` reads all 10 live fixes as `status: "idea"` with the `statusUnknown` observation `roadmap status 'pending' mapped to 'idea' (nearest five-state value)` | live sensor run, `detail.fixes` for 921/920/913/866/834/806/817/842/843/896 (this session) | current | O3 |
| PE-003 | measured-run | `batch-scheduler` marks live `pending` rows `triaged:false` with `no triage yet (roadmap status below planned)` — including #913 and #866, whose issues carry no triage/SPEC | `batch-scheduler --json-only --no-state` live run + `gh issue view 913/866` (this session) | current | O3 |
| PE-004 | measured-run | `row-upsert --status pending` refuses `bad-status`; a status-only update on a fix row replaces the Notes cell with `""` (`notes: flags.summary ?? ""`, `values[bound] ?? ""`) | `packages/agentic-workflow/src/runner/ceremony/roadmap.mjs:58,75`; `packages/agentic-workflow/src/edit/Roadmap.mjs:676`; #925's reproducer | current | O4 |
| PE-005 | committed-source | the owner's semantics for `pending` match the existing fix legend's own words: "registered here, not yet triaged"; the feature five-state machine's `idea` is a different lifecycle (fix #319 D1 kept the two lifecycles separate) | `docs/ROADMAP.md:281-289`; `docs/fix/319-location-index-consolidation/SPEC.md:274-276` | current | O1, O3 |
| PE-006 | measured-run | the issue's motivating example is false: #884's body has 0 `fix-now` tokens and #885's body 0; both verdicts are comments, which `BODY_TRIAGE_RE` intentionally never reads (#470) | `gh issue view 884/885 --json body` counts 0 (this session); `packages/agentic-workflow/src/batch-scheduler/index.mjs:96` | current | O3, D1 |
| PE-007 | committed-source | `unit-route` sends every non-`done`/non-`absent` status with no open rows to `execute`, so a recognized `pending` fix with a unit doc would newly become executable | `packages/agentic-workflow/src/runner/unit-route.mjs:1278,1315-1345` | current | O5 |
| PE-008 | measured-run | the root-gate baseline on this branch is the repo's current state; `scripts/roadmap-settle.test.mjs` live case exits 0 at cut | `bun test scripts/roadmap-settle.test.mjs` (this session) | current | O6 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1, S6 | `ROADMAP_STATUSES` carries `pending`; the `docs/ROADMAP.md` fix legend states `pending` = registered/not triaged and `planned` = registered/triaged and cites the closed owner | P5 | P5 | execute-phase | `bun -e 'import("./packages/agentic-workflow/src/runner/ceremony/roadmap.mjs").then(m=>{if(!m.ROADMAP_STATUSES.includes("pending"))process.exit(1)})'` exits 0 and `rg -n 'registered, not triaged\|registered and triaged' docs/ROADMAP.md` matches both | the import exit and the two legend lines in E lines | verified |
| O2 | S2 | `ceremony roadmap list` buckets the live fixes under their own status: `pending` = 10, `idea` = 0 fix rows; every row is bucketed by its real cell | P3 | P3 | execute-phase | `bun test packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs` exits 0 with the bucketing case and the live-index count case | the case names and counts in an E line | verified |
| O3 | S3, S6 | `workflow-status` reads `pending` with no unknown flag / no design candidate / `detail.fixes.status = "pending"`; the scheduler keeps `triaged: false` with the legend's reason; `planned` stays triaged | P4 | P4 | execute-phase | `bun test scripts/workflow-status-sensor.test.mjs scripts/batch-scheduler.test.mjs` exits 0 with the pending cases | the case names in an E line | verified |
| O4 | S4 | `row-upsert --status pending` writes only the status cell (fix and feature arms, no `--summary`); a bad status still refuses and writes nothing | P3 | P3 | execute-phase | `bun test packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs packages/agentic-workflow/test/edit.test.mjs` exits 0 with the preserve cases | the case names in an E line | verified |
| O5 | S3, S6 | `unit-route` sends a `pending` fix with a unit doc to `/unit-lane --fix <n>`, never to `execute-phase`; `planned`/`in-progress` keep execute | P4 | P4 | execute-phase | `bun test scripts/unit-route.test.mjs` exits 0 with the pending-routes-to-lane case | the case name in an E line | verified |
| O6 | S5 | no new `roadmap-settle` exemption/allowlist; the live index stays green after the row flip and the docs projection is current | P6 | P6 | execute-phase | `bun test scripts/roadmap-settle.test.mjs` exits 0 and `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0 | both readouts in E lines | verified |
| O7 | S4, AC7 | docs and release intent ship in the change: PLAN.md, SKILL.md, SENSOR_CORE.md, README and the changeset name the new semantics | P5 | P5 | execute-phase | `bun scripts/lint-changeset.mjs .changeset/fix-921-fixes-table-status-vocabulary.md` exits 0 and `bun test scripts/vocabulary-parity.test.mjs` exits 0 | the lint and parity readouts in an E line | verified |

## Triaged steps

> The lane's own router cannot run before the unit doc exists; the close-out
> line is replaced by this unit's inline plan. The lane is not invoked (the
> owner ordered `aw-apply` local-minimal). The block below is the router's
> output once the doc exists, refreshed at P1.

```text
TRIAGE — 921-fixes-table-status-vocabulary (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: not created — the local inline workflow forbids creating a relay
relay-seam: ask (relay.seam; absent = ask) — the question stays open
```

## Findings

No OPEN row: the owner's local inline workflow runs no `review-change` and no
`audit-pr`; the owner is the external verifier.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Amendments

- **A1 — 2026-12-12, owner decision (S6), AC3 re-cut before any code.** The
  issue's AC3 demanded `pending` be read by `batch-scheduler`'s `isTriaged`
  with **no** provisional-co-scheduling flag, while its own legend defines
  `pending` as "registered, not yet triaged" and the scheduler's flag is the
  honest projection of that state. The owner ruled: `pending` stays
  untriaged; `planned` is the triaged token. The implemented criterion is
  the amended AC3 above — no `statusUnknown`, real reason text, provisional
  flag preserved because it is true. The falsified #884/#885 evidence is
  recorded (PE-006) and not implemented.

## Log

- **L1** — 2026-12-12, the issue, verbatim:
> ## What's broken
>
> The `## Fixes` table's status legend and the workflow's closed status vocabulary disagree, and every consumer that reads the table through the closed set misreads ten live rows.
>
> The legend in `docs/ROADMAP.md` (§ Fix status legend) defines three fix statuses: `pending` (registered, not yet triaged), `in-progress`, `done`. The table itself uses them — today 10 rows read `pending`. But the ceremony's closed vocabulary (`ROADMAP_STATUSES` in `packages/agentic-workflow/src/runner/ceremony/roadmap.mjs:22`) declares `idea/defined/planned/in-progress/done/declined` — `pending` is not in it. Three consequences, all reproducible at `c27c1afc7`:
>
> 1. `runner roadmap list` buckets every `pending` row under `idea` (the `find ?? "idea"` fallback at `roadmap.mjs:50`) — the bucket named "idea" holds 262 entries, 10 of which are the fixes table's own `pending` rows.
> 2. `workflow-status`'s `parseStatus` (`packages/agentic-workflow/src/runner/sensors/workflow-status.mjs:500-507`) reads `pending` as `status: "idea"` with `statusUnknown: true` — the sensor reports a triage-pending fix as an idea.
> 3. `batch-scheduler`'s `isTriaged` (`packages/agentic-workflow/src/batch-scheduler/index.mjs:896-911`) treats `pending` as below `planned`, so every `pending` issue is scheduled as "no triage yet (roadmap status below planned) — co-scheduling provisional" — the opposite of what the legend means, because the legend's `pending` includes "SPEC drafted" rows (e.g. #884, #885 carry triaged fix-now verdicts in their bodies while their rows read `pending`).
>
> `ceremony roadmap row-upsert` cannot repair a row either: it refuses `pending` as a bad status (`roadmap.mjs:58`) and would rewrite the topic+status+notes cells together with `planned` — drifting the row from its 8 `pending` siblings.
>
> ## Detected in
>
> Correction batch on `fix/910-corpus-sweep-lineage` (PR #914), 2026-12-10: after integrating `origin/main`, `roadmap list` pinned 10 `pending` rows inside its `idea` bucket, and `batch-scheduler` co-scheduled the `pending` issues as untriaged despite two of them (#884, #885) carrying explicit fix-now triage verdicts.
>
> ## Reproduction steps
>
> 1. `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap list --json` — the `idea` bucket contains the 10 rows whose status cell reads `pending`.
> 2. `bun packages/agentic-workflow/bin/agentic-workflow.mjs batch-scheduler` — the `pending` issues appear with `no triage yet (roadmap status below planned)`.
> 3. Read `packages/agentic-workflow/src/runner/ceremony/roadmap.mjs:22` beside `docs/ROADMAP.md` § Fix status legend — the two vocabularies disagree.
>
> ## Expected behaviour
>
> One status vocabulary owns the fixes table. Either the legend's `pending` joins `ROADMAP_STATUSES` (and `parseStatus`/`isTriaged` read it), or the table migrates to `planned` — one decision, applied at the vocabulary owner and the legend together, with `row-upsert` able to express whatever survives.
>
> ## Actual behaviour
>
> The legend's own word is unknown to every machine reader of the table; each reader invents its own answer (`idea`, `unknown`, `untriaged-provisional`), and the three answers disagree with each other.
>
> ## Root cause (if known)
>
> The fixes table predates the ceremony's closed vocabulary and kept its own legend; the vocabulary work (#643's single-source pass and #227's row composer) never reconciled the two owners.
>
> ## Surfaces
>
> - packages/agentic-workflow
> - docs
>
> ## Acceptance criteria
>
> - [ ] One closed vocabulary owns the fixes-table statuses; the legend in `docs/ROADMAP.md` and `ROADMAP_STATUSES` agree cell-for-cell (one owner, the other cites — `IR11`).
> - [ ] `roadmap list` buckets the ten live `pending` (or migrated `planned`) rows under their real status — verifiable by `runner roadmap list --json` counting zero legend-status rows inside `idea`.
> - [ ] `workflow-status` `parseStatus` and `batch-scheduler` `isTriaged` read the surviving token with no `statusUnknown` / provisional-co-scheduling flag for a row that the legend calls registered-but-untriaged.
> - [ ] `ceremony roadmap row-upsert` accepts the surviving token without rewriting cells it was not asked to change.
> - [ ] The root suite passes with no new exemption from `scripts/roadmap-settle.test.mjs`.
>
> ## Rollback strategy (if known)
>
> Revert the vocabulary row and the legend edit together; the two cells are hand-owned and the suite pins the agreement.
>
> ## Severity
>
> medium (functional but degraded)
>
> ## Depends on
>
> none
- **E1** — 2026-12-12, the P2 red run · commit `<HEAD>` · `bun test packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs` · exit 1 · 15 pass / 5 fail — the new vocabulary, bucket and preserve cases (a `bad-status` refusal was observed with `allowed` lacking `pending`) · `bun test packages/agentic-workflow/test/edit.test.mjs -t status-only` · exit 1 · 0 pass / 2 fail — `bun test scripts/workflow-status-sensor.test.mjs -t 921` · exit 1 · 1 pass / 1 fail (`'idea' !== 'pending'`) · `bun test scripts/batch-scheduler.test.mjs -t 921` · exit 1 · 1 pass / 1 fail (`below planned` detail) · `bun test scripts/unit-route.test.mjs -t 921` · exit 1 · 1 pass / 1 fail (`execute` instead of `plan-from-issue`) — justifies: every requested behavior is red before any implementation (contract, failure-path).
- **D2** — 2026-12-12, one pinned expectation re-cut, recorded: `runner.ceremony-p1p2`'s `roadmap: row-upsert settles a fix row and a feature row` asserted that a `--status done` write with no `--summary` leaves the Notes cell `""` — the erase the owner's contract forbids (AC4/S4). The expectation now reads `"a toy fix"`, the row's own value; the case still splices exactly one line, and the new #921 cases prove the fix and feature arms preserve every cell the caller did not pass. This is a contract change ordered by the issue, not a weakened assertion (`IR3`): the assertion got stricter — it now forbids the data loss.

- **E2** — 2026-12-12, `bun test packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs` · exit 0 · 20 pass / 0 fail — the closed set carries `pending`, `roadmap list` buckets every row by its own header-located cells (fixes under `pending`, the `idea` bucket holding only a genuine idea), and both `row-upsert` arms preserve the cells they were not asked to change — justifies: the vocabulary and the writer contract (contract, boundary).
- **E3** — 2026-12-12, `bun test scripts/workflow-status-sensor.test.mjs scripts/batch-scheduler.test.mjs scripts/unit-route.test.mjs` · exit 0 · 88 + 114 + 68 pass / 0 fail — a `pending` fix reads as `pending` with no `statusUnknown`, no design candidate and not startable; the unknown-token fallback (`scheduled → idea`) still names the raw token; the scheduler keeps `triaged: false` for `pending` with the legend's own reason and `planned` stays triaged; a `pending` fix with a unit doc routes to `/unit-lane --fix <n>` while `planned` keeps the execute route — justifies: the readers and the router (contract, failure-path).
- **E4** — 2026-12-12, `bun test packages/agentic-workflow/test/edit.test.mjs` · 41 pass / 3 fail — the two new status-only preserve cases pass (`rowUpsert` keeps slug/depends-on/description, `fixRowUpsert` keeps topic/notes/key link); the three failures are the suite's CLI cases that spawn `node`, reproduced identically with the change stashed (base) in this session — an environment interception, not this unit's regression; `--test-name-pattern "fixrow writes a Fixes row"` alone answers pass (1.97s).
- **E5** — 2026-12-12, live index after the flip: `ceremony roadmap list` · exit 0 · `{idea:53, defined:0, planned:1, pending:9, in-progress:10, done:206, declined:3}` — the nine remaining `pending` fixes bucket under `pending`, #921 itself under `in-progress`, and no fix row sits in `idea` (the one slug shared with the fixes table — `fold-path-guard` — is feature row 880's own stale `idea` cell, whose fix row reads `done`).
- **E6** — 2026-12-12, `runner roadmap-settle` on this tree · exit 0 · 357 unit docs checked · `verdict: PASS` (10.6s) — no new exemption or allowlist entry: the suite's live case is already allowlisted at 30s for exactly this full-tree walk, and the bare `bun test` 5s default trips it identically at base (measured with the change stashed).
- **E7** — 2026-12-12, the currency checks: `bun scripts/lint-changeset.mjs .changeset/fix-921-fixes-table-status-vocabulary.md` · `ok`; `bun test scripts/vocabulary-parity.test.mjs` · 38 pass / 0 fail; `runner docs-generate --check` · `verdict: PASS` after the emitter rewrote the two projections; `runner skill-context` · `PASS context budgets: 38 skills`; `runner skill-context --documents` · `PASS context documents: 8 budgeted documents`.

- **E8** — 2026-12-13, `bun scripts/local-gate.mjs --skip-network` · `local-gate: PASS — 18 step(s) in 571s` · the four network steps skipped (`workspace-install`, `pi-compat-guard`, `dependency-pin-gate`, `dependency-advisories`); `root-suite` exit 0 in 215s over the root suite, `crate-suite-bun` exit 0 in 129s, `crate-suite-node` and `pi-node-compat` exit 0, and `docs-generated-projection`, `unit-lineage`, `skill-context-budgets`, `journal-carrier-check`, `log-immutability`, `identity-resolved`, `secret-scan` all exit 0 — justifies: P6's validator, the whole-tree gate (contract, boundary).

- **E9** — 2026-12-13, the handoff re-run: `bun test packages/agentic-workflow/test/edit.test.mjs` · 44 pass / 0 fail (E4's three CLI-case failures did not reproduce at this tree — the environment interception cleared, and the gate's `crate-suite-bun` agrees at 0 fail); `ceremony roadmap list` · `{idea:53, defined:0, planned:1, pending:9, in-progress:10, done:206, declined:3}` with all nine remaining `pending` fixes in the `pending` bucket and the only fix-table slug in `idea` being feature row 880's own stale `fold-path-guard` cell (E5's disclosure, unchanged); `ROADMAP_STATUSES` · `idea,defined,planned,pending,in-progress,done,declined`; the legend's three semantics lines at `docs/ROADMAP.md:283,288,293` — justifies: the AC1/AC2/AC4 receipts re-read after the gate, nothing typed from memory (contract, boundary).

- **E10** — 2026-12-13, delivery: the branch is pushed (six commits, every push gate green — the full gate `PASS` at `571s`, the docs-only pushes `PASS` at 15 steps because `test-impact` answered `empty`), PR [#955](https://github.com/gtrabanco/agentic-workflow/pull/955) is open against `main`, and the `## Fixes` row settled to `done · [#955](…)` through the fixes writer (`roadmap docs/ROADMAP.md fixrow`, CAS `--expect 17fb01a1…`, `before 17fb01a1` → `after 593a09fa`, one cell moved, key link and notes byte-identical — proven on a scratch copy first); `roadmap-settle` · 357 unit docs, `verdict: PASS`, 0 violations — justifies: the delivery receipt, no hand edit and no self-approval (contract, boundary).

- **E11** — 2026-12-13, the external-verify A2 correction (owner-ordered inline
  batch): the three changeset paths in P5's validator, P5's Relevant files and
  O7's validator read `.changeset/fix-921-fixes-table-status-vocabulary.md` —
  the delivered file's name — instead of the stale
  `…-roadmap-status-vocabulary.md`; `unit-doc validate` → `{ok: true}`,
  `phase-lint` P1–P6 PASS, `lint-changeset` → `ok`, `docs-generate --check` →
  PASS — justifies: the recorded validator command now runs as written
  (contract, boundary).

- **D1** — 2026-12-12, owner decision at cut (S6/A1): `pending` joins the
  closed vocabulary as *registered, not triaged*; `planned` is *registered
  and triaged*. `pending` stays untriaged in the scheduler because that is
  what the legend means; AC3 is re-cut, not implemented as written. The
  #884/#885 body-verdict claim is falsified (PE-006) and is not implemented.

## Next

P1–P6 closed: the ledgers are frozen and `verified`, the root gate is green on
this tree (`E8`), the branch is pushed and PR [#955](https://github.com/gtrabanco/agentic-workflow/pull/955)
is open with the row settled to `done` (`E10`). Nothing is merged and nothing is
done until the owner's verdict — `aw-apply` §8: the owner is the external
verifier and self-approval grants nothing.

Next: the owner's verdict on PR #955. A reported blocker earns one correction
batch against it and one recheck of the touched rows (§9); a new finding goes
back to the owner and ends the turn.

## References

- Issue: https://github.com/gtrabanco/agentic-workflow/issues/921
- PR: https://github.com/gtrabanco/agentic-workflow/pull/955
- Roadmap row: `docs/ROADMAP.md` § Fixes
- #925 — the update-destroys-existing writer class (cell preservation,
  AC4's required coupling)
- #684 PE-009 — the `roadmap list`/`settle` array-vs-object defect (AC2's
  required coupling)
- #319 D1 — the fix lifecycle stays separate from the feature five-state
  machine
- #509 S12 / D12 — the body-verdict triage override, unchanged

## Branch

`fix/921-roadmap-status-vocabulary`

## Depends on

none

## Regression scope

| Previously working behaviour | Test/command |
|---|---|
| `roadmap list` groups feature rows | `bun test packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs` |
| `row-upsert` settle + arm-scoped flag refusal, consumer-shaped fix tables, key preservation | `bun test packages/agentic-workflow/test/runner.ceremony-p1p2.test.mjs packages/agentic-workflow/test/edit.test.mjs` |
| the sensor's unknown-status fallback (`scheduled → idea`) and every envelope pin | `bun test scripts/workflow-status-sensor.test.mjs` |
| the scheduler's body-verdict override, hard blockers, lanes, claims | `bun test scripts/batch-scheduler.test.mjs` |
| the router's closed route table | `bun test scripts/unit-route.test.mjs` |
| the live roadmap settle | `bun test scripts/roadmap-settle.test.mjs` |
