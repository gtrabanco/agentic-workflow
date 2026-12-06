---
type: fix
scope: small
roadmap_summary: the batch planner serializes cross-lane file-overlap pairs instead of presenting them parallel — one member waits a batch with a `file-overlap` reason, and only an in-flight overlap stays a finding
---

# fix/854-batch-scheduler-serialize-file-overlap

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

## Issue

`#854` — tracked issue in the project's forge. The PR must close it via
`Closes #854` in the body.

## Specs

**S1 — Serialize colliding pairs so the emitted plan carries no cross-lane overlap.**
> ## Expected behaviour
>
> Two issues of the same batch whose file claims intersect must not be presented as running together: one is deferred to the next batch (or ordered inside the other's lane with a `reason.kind` naming the collision), so the emitted plan is collision-free per #449's condition. Findings remain for the cases the planner cannot serialize (e.g. overlap with an already-`launched` unit).

**S2 — An in-flight overlap stays a finding.**
> - Overlap with a `launched` (in-flight) unit stays a finding — the planner cannot serialize against work already running.

**S3 — The standing constraint and the field inventory follow the fix; the report-only narration is deleted.**
> - PLAN.md standing constraint 6 and the field inventory are updated in the same unit; the superseded report-only narration is deleted.

**S4 — A red-first suite case pins that a cross-lane same-batch overlap pair never appears parallel.**
> - Suite coverage: a new test pins that a cross-lane same-batch overlap pair never appears parallel in the emitted plan (red-first per IR4).

**S5 — The deterministic gate is green.**
> - `bun scripts/local-gate.mjs` green.

**S6 — The reported defect's own condition: the emitted plan must satisfy it.**
> A user who follows the plan and launches these issues in parallel gets 3 merge-conflicts. The scheduler should serialize colliding pairs (defer one to a later batch or order them inside one lane) instead of presenting them as parallel.
>
> This violates the original acceptance condition of #449, which required the planner to emit parallel-execution batches "with zero surface collisions" — collisions detected-and-reported do not satisfy "zero collisions".

**S7 — The root cause names the code path the fix must change.**
> `packages/agentic-workflow/src/batch-scheduler/index.mjs`: the #509 fix (S4) deliberately shipped detection without prevention. The planner computes file claims and cross-lane overlap pairs, emits the finding, and continues lane assignment untouched.

## Acceptance criteria

1. **AC-S1** — Given a batch whose two issues sit on different lanes and whose file claims intersect, the emitted plan never presents them in that batch together: one is in a later batch, and `plan.findings` carries no `file-overlap` row for the pair. Proved by the new `W4`/`W5` cases of `bun test scripts/batch-scheduler.test.mjs`.
2. **AC-S2** — A `file-overlap` finding whose pair is an in-flight unit beside another unit (in flight or batch-1) is still emitted, unchanged. Proved by the untouched `W1` and `W3` cases of the same suite.
3. **AC-S3** — `skills/batch-scheduler/references/PLAN.md` constraint 6 states serialization (not report-only) and the `issue.reason.kind` row lists the new `file-overlap` kind; no superseded sentence survives (`rg -n "reported, never re-ordered" skills/batch-scheduler/` → 0). Proved by `bun test scripts/normative-drift.test.mjs` exiting 0 and the `rg` receipt.
4. **AC-S4** — The `W4` case fails against the unmodified planner (the red commit) and passes after it, pinning a cross-lane same-batch overlap pair out of the same batch's parallel set. Proved by the two recorded suite runs.
5. **AC-S5** — `bun scripts/local-gate.mjs` exits 0.
6. **AC-S6** — Nothing else about the plan changes: disjoint lanes stay parallel, same-lane pairs still serialize inside the lane, hard blockers still gate, soft deps still order, and the document stays `batch-plan@4`. Proved by the suite's pre-existing cases (unedited apart from the reason-kind pin) and the differential run against the base commit.
7. **AC-S7** — The lane assignment remains the only place batch membership is decided; the serialization reads `fileClaims`, `model[].surfaces` and `unmetByIssue`/`inFlightByIssue` — no new source, no second parser. Proved by reading the diff of `buildBatchPlan`.

## Impact

- **The planner's batch assignment.** `buildBatchPlan` gains a floor map and a re-derivation loop: a deferral raises one issue's floor, and the layering plus both ordering fixpoints (hard blockers, soft deps) re-run, so a dependent of the deferred issue follows it instead of landing before it.
- **`buildLanes`' signature.** It takes the deferral map through the options object it already carries (no new positional argument), so every caller is unchanged.
- **The reason vocabulary.** `BATCH_REASON_KINDS` gains `file-overlap` — a vocabulary-only change (no field, so `batch-plan@4` stays), mirrored in `batch-plan.schema.json` and pinned by the schema suite.
- **Every consumer that reads a plan:** `runner batch-scheduler`, the `batch-scheduler` skill's human summary, `workflow-status`'s batch signal (it does not read `reason.kind`), and the docs that narrate constraint 6. The `printHumanSummary` output is unchanged in shape; a deferred row's `reason.detail` gains the collision note.
- **The issue's root-cause claim is verified, not assumed:** the planner computes `fileClaims` before batches, emits `file-overlap` from `parallelPairs` after lanes, and never feeds the pair back into `batchOf` (PE-002).

## Surfaces

- packages/agentic-workflow
- packages/agentic-workflow-schema
- scripts
- skills/batch-scheduler
- docs

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `scripts/batch-scheduler.mjs` → `packages/agentic-workflow/src/batch-scheduler/index.mjs` | the CLI's `buildBatchPlan` import picks up the serialization with no signature change | `packages/agentic-workflow/src/batch-scheduler/index.mjs` (re-exported through `scripts/batch-scheduler.mjs`) |
| `@gtrabanco/agentic-workflow-schema` `validateBatchPlan` | accepts the new `file-overlap` reason kind (validator + `batch-plan.schema.json` enum) | `packages/agentic-workflow-schema/src/batch-plan.ts`, `packages/agentic-workflow-schema/batch-plan.schema.json` |
| `packages/pi-agentic-workflow` staged skills tree | the `batch-scheduler` skill's prose moves with the planner (staged at pack time, no committed mirror) | `skills/batch-scheduler/SKILL.md` |
| the guide's `normative-surfaces@1` inventory | no new row: `batch-reason-kind-vocabulary` already declares `BATCH_REASON_KINDS`, and the inventory is drift-checked | `AGENTS.md` (read, not edited) |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| a11y | every surface | n/a — no user-facing rendering surface; the plan is a machine envelope plus a terminal summary |
| security-by-default | the planner's input path | covered — the change reads only already-guarded issue text (`fileClaims` is computed before the change and unchanged); no new forge read, no new spawn |
| error states | a plan the serializer cannot settle | covered — the residual pair stays a `file-overlap` finding, so the guard trip is reported, never silent |
| observability | the reason row | covered — a deferred issue's `reason.kind` is `file-overlap` and its `detail` names the partner and the shared paths |
| i18n-and-copy | committed artifacts | covered — English-only, per IR9 |

The project charter's `Standing requirements` slot is `none`, so this table is answered from the unit's own request and the charter's API posture (fail-closed at every machine boundary).

## Retirements

The report-only reading of constraint 6 is retired with its replacement:
`skills/batch-scheduler/references/PLAN.md` constraint 6 and
`skills/batch-scheduler/SKILL.md`'s guardrail ("`file-overlap` means run them one
at a time … reported, never re-ordered by this skill") state serialization
instead.

- `rg -c "reported, never re-ordered" skills/batch-scheduler/` → 0
- `rg -c "the plan's batches stay as computed" skills/batch-scheduler/` → 0
- `rg -c "never turned into a re-batch" skills/batch-scheduler/` → 0
- the finding code `file-overlap` is **not** retired: it survives for the
  in-flight overlap the planner cannot serialize (S2).

## Non-goals

- Not a new envelope field or a version bump: `batch-plan@4` stays, because the
  only published-vocabulary movement is a reason kind (the #509 D6 precedent).
- Not a re-plan of the in-flight overlap: a unit already running cannot be
  deferred by a planner (S2).
- Not a change to how file claims are derived: `extractFileClaims` and the
  branch-diff union are read as they are.
- Not a claim/completeness pass on the whole partition (a later batch is not
  re-balanced against an earlier one beyond the two ordering fixpoints).
- Not a `workflow-status` change: its batch signal reads `batches[]`, never
  `reason.kind`.

## Risk tier

- **Tier** — `standard` · **Task Size** — understood / contained risk / resumable from diff
- **Named high-risk item** — none — not a high-tier unit

`bun packages/agentic-workflow/bin/agentic-workflow.mjs ceremony tier classify --paths packages/agentic-workflow/src/batch-scheduler/index.mjs packages/agentic-workflow-schema/src/batch-plan.ts packages/agentic-workflow-schema/batch-plan.schema.json scripts/batch-scheduler.test.mjs packages/agentic-workflow-schema/test/batch-plan.test.mjs` reports `standard` (`reason_kind: executable-change`); the cut-time `--base origin/main` run reports `passive` only because the branch carried journal fragments alone at cut, which is the empty-change fail-closed state and not a tier for this diff. Both runs are recorded in `## Log` (E1).

## Future

none

## Future cost

- Every future batch-assignment rule added to `buildBatchPlan` must go through the
  same re-derivation loop (`assignBatches`): a rule that edits `batchOf` directly
  after the floors are applied silently breaks the deferral invariants. The loop's
  comment names this contract.
- A reason kind added later must be mirrored in three places — the schema
  vocabulary, `batch-plan.schema.json`, and the `PLAN.md` field row — because
  nothing generates the JSON Schema from the TypeScript yet.

## Applicable tests

- `scripts/batch-scheduler.test.mjs` — the planner's suite; the new `W4`/`W5`
  cases and the pre-existing `W1`/`W2`/`W3` compatibility proof.
- `packages/agentic-workflow-schema/test/batch-plan.test.mjs` — the closed
  reason-kind pin and the strict-Ajv vectors.

## Known pre-existing issues

- `#843` (fixes-row key capture group) is open. __does-not-affect__ this unit —
  its roadmap row is written by `docs-generate.mjs` in the keyed shape.
- `#509`'s report-only reading (decision S4) is what this unit supersedes; it is
  a closed unit whose decision is narrowed by D1 here, not a defect in it.
  __does-not-affect__ the suite: no #509 test edits.
- A batched issue with no branch contributes only the files its body declares, so
  an overlap on an undeclared file stays invisible. __affects__ this unit's
  claims (it is the declared limit constraint 6 already states) and does not
  widen its scope.
- The host that cut this doc stamped an optional `created_by` whose `model` record
  carries no `version`, which `runner verify` refuses as `provenance-invalid`
  (`malformed-created-by`). __affects__ the doc's stamp only: it is a host defect
  (`deepseek-v4-flash` publishes no version to stamp) and it reproduces on
  `docs/fix/818-corpus-delta-check-intermediate-states/SPEC.md`, so the value is
  dropped here rather than carrying an invented version.

## Tasks

- P1 — Red first: add the collision cases to `scripts/batch-scheduler.test.mjs` — `W4` (two batched issues, different lanes, one shared declared file → one member is in a later batch and no `file-overlap` finding exists), `W5` (the deferred row's `reason.kind` is `file-overlap` naming the partner and the path, and a hard-blocked dependent of the deferred issue follows it), plus the compatibility assertion that disjoint lanes still run in one batch and a same-lane pair still serializes inside its lane — and observe the suite fail against the unmodified planner (validator: `bun test scripts/batch-scheduler.test.mjs` exits 1 with `W4`/`W5` in the failure)
  (Implements: S1, S4, S6)
  - Relevant files: scripts/batch-scheduler.test.mjs
- P2 — Implement the serialization in `packages/agentic-workflow/src/batch-scheduler/index.mjs`: a `floors` map, the extracted `assignBatches()` (layering + hard-blocker and soft-dep fixpoints over gross batches), the collision pass that defers one member of every cross-lane same-batch overlapping pair to the next batch, the guard that leaves a residual pair as a finding, and the `file-overlap` reason row `buildLanes` emits from the deferral map (validator: `bun test scripts/batch-scheduler.test.mjs` exits 0)
  (Implements: S1, S6, S7)
  - Relevant files: packages/agentic-workflow/src/batch-scheduler/index.mjs
- P3 — Publish the reason kind: `file-overlap` joins `BATCH_REASON_KINDS` in `packages/agentic-workflow-schema/src/batch-plan.ts` and the `reason.kind` enum of `packages/agentic-workflow-schema/batch-plan.schema.json`, with the schema suite's pin updated and the validator proved to admit it (validator: `cd packages/agentic-workflow-schema && bun run test` exits 0)
  (Implements: S3)
  - Relevant files: packages/agentic-workflow-schema/src/batch-plan.ts, packages/agentic-workflow-schema/batch-plan.schema.json, packages/agentic-workflow-schema/test/batch-plan.test.mjs
- P4 — Documentation currency in the same change: constraint 6, the `issue.reason.kind` row and the `findings[]` `file-overlap` meaning in `skills/batch-scheduler/references/PLAN.md`, the guardrail sentence in `skills/batch-scheduler/SKILL.md`, the planner's row in `README.md`, the changeset, and this unit's roadmap row through the generator (validator: `bun test scripts/normative-drift.test.mjs` exits 0, `bun scripts/check-skill-context.mjs` exits 0 and `bun scripts/docs-generate.mjs --check` exits 0)
  (Implements: S3)
  - Relevant files: skills/batch-scheduler/references/PLAN.md, skills/batch-scheduler/SKILL.md, README.md, .changeset/, docs/ROADMAP.md
- P5 — Verification: both suites on the running runtime, the differential run of the CLI against a base-commit copy, the `file-overlap` reproducer on the live tree (read-only), the derived test-impact set, and the whole local gate in the foreground (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S1, S2, S3, S4, S5, S6, S7)

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | known | The planner computes `fileClaims` (declared tokens ∪ branch diff) *before* batches and emits `file-overlap` from `parallelPairs` *after* lanes, so the pair never feeds back into `batchOf` — the report-only behaviour the issue names as root cause | `packages/agentic-workflow/src/batch-scheduler/index.mjs:1095-1104` (claims), `:1360-1382` (findings), `:1541-1597` (`parallelPairs`) | current | O1, O7 |
| PE-002 | known | `parallelPairs` already defines "presented parallel" as two rows of one batch on **different lanes**: a pair sharing a surface is excluded because one lane serializes it | `packages/agentic-workflow/src/batch-scheduler/index.mjs:1541-1597` | current | O1, O4 |
| PE-003 | known | Batch membership is one map, `batchOf`, produced by a hard-blocker layering loop and then bumped by a soft-dep fixpoint; the document renumbers batches 1..N from it afterwards, so a deferral must land before `numbersByBatch` | `packages/agentic-workflow/src/batch-scheduler/index.mjs:1237-1296` | current | O2, O5 |
| PE-004 | known | The reproducer of the issue reproduces on a scratch fixture: two triaged issues on disjoint lanes (`scripts` / `docs`) whose `## Where` declares the same `scripts/docs-generate.mjs` land in one batch on two lanes and the plan emits one `file-overlap` finding beside them | scratch fixture under `mktemp -d` + `buildBatchPlan`, run before the change (E2) | current | O1, O8 |
| PE-005 | known | `BATCH_REASON_KINDS` is a closed vocabulary read by the validator and mirrored in `batch-plan.schema.json`; the precedent for adding a member without moving the version is #509's finding-code addition (schema comment, decision D6) | `packages/agentic-workflow-schema/src/batch-plan.ts:39,62-78,369-371`, `packages/agentic-workflow-schema/batch-plan.schema.json:63` | current | O3 |
| PE-006 | unknown | Whether a deferral cascade can need more than one round — a pair deferred into a batch that already carries a colliding partner — is decided by construction, not sampled: the pass repeats until no batch carries a colliding pair, and each round raises one floor, so it terminates; the guard is the honest stop (owner: this unit; re-checked at review) | not sampled beyond the two-fixture cascade in `W5` | current | O5 |
| PE-007 | known | The state file's claim keys are `(issue, lane)` pairs and the plan's `claimed` flag is read from `liveClaims`, neither of which a batch move touches, so no state migration is needed (the issue's rollback note says the same) | `packages/agentic-workflow/src/batch-scheduler/index.mjs:1319-1341`, `:1415-1420` | current | O6 |
| PE-008 | known | The suite runs every case against a `mktemp` scratch root and an injected issue fixture, so the new cases need no live forge, no live tree and no mutable state | `scripts/batch-scheduler.test.mjs:46-52`; the whole file's `scratchRoot()` pattern | current | O8 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1, S6 (AC-S1) | a batch never presents two of its issues in parallel lanes when their file claims intersect: one member is in a later batch, and no `file-overlap` finding exists for the pair | P1 | P2 | `buildBatchPlan`'s collision pass in `packages/agentic-workflow/src/batch-scheduler/index.mjs` | `bun test scripts/batch-scheduler.test.mjs` exits 0, matching the case `W4` and `0 fail` | the suite's green run plus the red run's `W4` failure | verified |
| O2 | S1, S7 (AC-S7) | the deferral re-derives the whole assignment: a hard-blocked dependent of the deferred issue lands after it, and a soft-dep dependent never lands before it | P1 | P2 | `assignBatches` (layering + both fixpoints) | `bun test scripts/batch-scheduler.test.mjs` exits 0, matching the case `W5`'s dependent assertion | the `W5` case's green run | verified |
| O3 | S1, S3 (AC-S1, AC-S3) | a deferred issue's row names the cause: `reason.kind` is `file-overlap` and `reason.detail` names the partner and the shared path — whatever else the row also notes (an untriaged scope, an open soft dep, the lane it now shares); the kind is admitted by the published vocabulary and the JSON Schema | P3 | P2, P3 | `buildLanes`' deferral note + `BATCH_REASON_KINDS` + `batch-plan.schema.json` | `bun test scripts/batch-scheduler.test.mjs` exits 0 (the `W5` and `W8` reason assertions) and `cd packages/agentic-workflow-schema && bun run test` exits 0 | both suites' green runs; reopened by external verify 2026-12-06 (B2) and re-closed at `W8` | verified |
| O4 | S2 (AC-S2) | an overlap the planner cannot serialize — an in-flight unit beside another unit, beside a batch-1 lane, or beside a row the deferral moved past batch 1 — is still emitted as one `file-overlap` finding, with both numbers and the shared path | P1 | P1, P2 | `parallelPairs`, including its deferred-row leg | `bun test scripts/batch-scheduler.test.mjs` exits 0 with `W1`, `W3` and `W7` passing | the three cases' green run; reopened by external verify 2026-12-06 (B1) and re-closed at `W7` | verified |
| O5 | S1 (AC-S6) | the pass terminates: each round raises one issue's floor by at least one batch, a residual pair the guard cannot settle stays a `file-overlap` finding instead of being dropped, and no issue is ever lost from the plan | P1 | P1, P2 | the guard in the collision pass | `bun test scripts/batch-scheduler.test.mjs` exits 0 (a case asserting `summary.batched` equals the launchable count across the cascade) | the suite's green run | verified |
| O6 | S1 (AC-S6) | nothing else moves: disjoint lanes still share one batch, a same-lane pair still serializes inside its lane, hard blockers still gate, soft deps still order, the document stays `batch-plan@4`, and the state file's claim keys are unchanged | P1 | P1, P2 | the pre-existing suite cases, unedited | `bun test scripts/batch-scheduler.test.mjs` exits 0 with `0 fail` and `cd packages/agentic-workflow-schema && bun run test` exits 0 | both suites' green runs plus the differential CLI receipt (`E13`) | verified |
| O7 | S3 (AC-S3) | every surface that narrated the report-only reading states serialization instead, and the superseded sentences are gone — within the context budgets | P4 | P4 | `skills/batch-scheduler/references/PLAN.md`, `skills/batch-scheduler/SKILL.md`, `README.md`, `docs/workflow/SKILLS.md`, the planner's module header | `bun test scripts/normative-drift.test.mjs` exits 0 and `bun scripts/check-skill-context.mjs` exits 0; `rg -c "reported, never re-ordered" skills/batch-scheduler/` prints 0 | the three commands' output; reopened by external verify 2026-12-06 (B3/B4) and re-closed with the two siblings rewritten | verified |
| O8 | S4 (AC-S4) | the pin is red first: the new cases fail against the unmodified planner and pass after it, and every case runs on a scratch root | P1 | P1 | `scripts/batch-scheduler.test.mjs` | `bun test scripts/batch-scheduler.test.mjs` exits 1 before the implementation and exits 0 after | both runs recorded as `E` lines with their counts | verified |
| O9 | S5 (AC-S5) | the deterministic gate passes on the landed change | P5 | P5 | this unit | `bun scripts/local-gate.mjs` exits 0 | the gate's own receipt line | verified |

## Triaged steps

Verbatim from `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-route --triage 854-batch-scheduler-serialize-file-overlap`:

```text
TRIAGE — 854-batch-scheduler-serialize-file-overlap (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/854-batch-scheduler-serialize-file-overlap
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/854-batch-scheduler-serialize-file-overlap/ (charter → docs/fix/854-batch-scheduler-serialize-file-overlap/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 854-batch-scheduler-serialize-file-overlap P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/854-batch-scheduler-serialize-file-overlap/status.md then dispatch_relay(packet: ".agentic-workflow/relays/854-batch-scheduler-serialize-file-overlap", leg: "1") as the final action · legs: 6 = 5 phases + 1 coherence review
```

This lane ran inline under the owner's apply workflow: no Relay packet was cut
for the unit, and the review step is the owner's external verification. The
block never reorders the frozen task list.

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-05, the issue, verbatim:
  ```
  ## What's broken

  The batch-scheduler detects cross-lane file-overlap collisions but only reports them as findings — it does not serialize the colliding pairs. The live plan (source revision of 2026-12-04) presents #825, #831, #832 and #833 as parallel batch-1 lanes with 3 pairs that share real files and would produce merge-conflicts if launched together.

  This violates the original acceptance condition of #449, which required the planner to emit parallel-execution batches "with zero surface collisions" — collisions detected-and-reported do not satisfy "zero collisions".

  Expected behaviour: two issues of the same batch whose file claims intersect must not be presented as running together: one is deferred to the next batch (or ordered inside the other's lane with a `reason.kind` naming the collision). Overlap with a `launched` (in-flight) unit stays a finding.
  ```
- **D1** — 2026-12-06, the planner serializes a same-batch cross-lane colliding pair instead of reporting it beside a parallel presentation, and the `file-overlap` finding survives only for the pair no planner can move (a unit already in flight beside another). Authority: this issue's S1/S2/S6 — #449's condition is a collision-free plan, so #509's report-only reading (its decision S4) is narrowed, not kept.
- **D2** — 2026-12-06, the **higher-numbered** member of a colliding pair is the one that waits a batch, so a newly filed issue never displaces a row an earlier plan already published; `packages/agentic-workflow/src/batch-scheduler/index.mjs` cites this line as `(decision D2)`.
- **D3** — 2026-12-06, batch membership is re-derived through `assignBatches()` — hard-blocker layering, then both ordering fixpoints over a `floors` map — instead of nudging `batchOf` in place, so a dependent of a deferred issue follows it; a future assignment rule belongs in that loop (AC-S7).
- **P1** — 2026-12-06 00:01, the unit doc and its frozen planning ledgers cut before any line of code · b8c6c47ad.
- **P2** — 2026-12-06 00:01, the red cases landed alone in `scripts/batch-scheduler.test.mjs` (`W4`, `W5`, `W6` and their three helpers) · 08a97f738.
- **E1** — 2026-12-06, the same tree re-observed in a `mktemp -d` worktree at 08a97f738 · `bun test scripts/batch-scheduler.test.mjs` · exit 1 · 106 pass, 3 fail — `W4`/`W5`/`W6` red (actual 1, expected 2: the later member is still in batch 1), the other 106 green.
- **P3** — 2026-12-06 00:01, the serialization, the `file-overlap` reason kind and the documentation moved in one commit · b1f522c07.
- **E2** — 2026-12-06, `bun test scripts/batch-scheduler.test.mjs` · exit 0 · 109 pass, 0 fail.
- **E3** — 2026-12-06, `cd packages/agentic-workflow-schema && bun run test` · exit 0 · 984 pass, 0 fail across 58 files.
- **E4** — 2026-12-06, the issue's reproducer as a differential (`mktemp -d` fixture: #10 `scripts` and #11 `docs` both claiming `docs/workflow/GATE_INVENTORY.md`, #13 disjoint) · `bun scripts/batch-scheduler.mjs --root <fixture> --issues-file <fixture>/issues.json --no-state --json-only` from the merge-base tree vs this one · exit 0 both · only the intended delta — #11 moves to batch 2 with `reason.kind: file-overlap`, the `[10,11]` finding disappears, `summary.batches` 1→2 and `summary.findings` 1→0, while `batched`, `blocked`, `launched`, `new_issues`, the lanes and stderr are byte-identical.
- **E5** — 2026-12-06, the live plan, read-only (`--no-state`) at the base tree vs this one · exit 0 both · findings 8→4 and `file-overlap` 6→1: the three pairs the issue reports as parallel (`#825/#833`, `#831/#832`, `#831/#833`) are serialized — #832 and #833 wait batch 2, #832's reason names `#831` and `docs/workflow/SKILL_AUTHORING.md` — and the one surviving `file-overlap` is `[840, 854]` with #854 in flight, which is S2's case.
- **E6** — 2026-12-06, `bun test scripts/normative-drift.test.mjs` · exit 0 · 24 pass, 0 fail.
- **E7** — 2026-12-06, `bun scripts/check-skill-context.mjs` · exit 0 · `PASS context budgets: 33 skills`.
- **E8** — 2026-12-06, `bun scripts/docs-generate.mjs --check` · exit 0 · `Files: 3 checked · 0 missing · 0 stale · 0 orphaned`, `Roadmap: docs/ROADMAP.md — unchanged`, `verdict: PASS`.
- **E9** — 2026-12-06, the retirement receipts · exit 1 (no match, which is the expected zero) · `rg -c` for `reported, never re-ordered`, `the plan's batches stay as computed` and `never turned into a re-batch` under `skills/batch-scheduler/` printed nothing — 0 matches each.
- **E10** — 2026-12-06, `bun scripts/test-impact.mjs --base <merge-base>` · exit 0 · `verdict: targeted`, 3 suites — `scripts/batch-scheduler.test.mjs`, `packages/agentic-workflow-schema/test/batch-plan.test.mjs`, and `scripts/content-guard-discipline.test.mjs`, the third green at 9 pass, 0 fail.
- **G1** — 2026-12-06 15:15, HEAD e5b2ff632274672231a586818e05d227088a03a7 · `bun scripts/local-gate.mjs` · exit 0 · `local-gate: PASS — 21 step(s) in 487s`. Run with the container's ambient `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_{BASE_URL,API_KEY,MODEL,MAX_REQUEST_CHARS}` unset: they are set on this host, and with them the crate's doc-index suites assert `unavailable-embeddings-not-configured` while the code answers `not-indexed` — the same 9 failures reproduce on the base tree, so the cause is ambient and pre-existing, never this unit's. The close-out commit after it touches this doc only; the doc-class steps re-run at that head and the pre-push hook re-gates the pushed one, which is the identical-head rule `gate-ran@1` states.
- **P5** — 2026-12-06 15:16, close-out: O1–O9 flipped to `verified` against the receipts above, the journal fragment written through `journal write`, and the optional `created_by` value dropped from the provenance stamp because the host wrote it with a model record carrying no `model.version` (the schema requires one whenever the line is present) — a host defect, the same line on `docs/fix/818-corpus-delta-check-intermediate-states/SPEC.md`.
- **R1** — 2026-12-06, the external verify at `HEAD 9760bcbae` · verdict `NEEDS-DECISION`, cycle 1, four blockers (B1–B4) and three advisories; the receipt is `external-verify.md` beside this doc.
- **P6** — 2026-12-06, the correction batch's reproducers landed alone in `scripts/batch-scheduler.test.mjs` — `W7` (an in-flight unit's overlap with a row the deferral moved is still a finding, B1) and `W8` (a deferred row's kind is `file-overlap` behind a same-lane occupant and while untriaged, B2) · ed8fa9047.
- **E11** — 2026-12-06, `bun test scripts/batch-scheduler.test.mjs` at ed8fa9047 · exit 1 · 109 pass, 2 fail — `W7` failed with `actual: []` (the finding the deferral dropped), `W8` with `kind=surface-conflict`; the other 109 green.
- **P7** — 2026-12-06, the correction: `parallelPairs` pairs an in-flight unit beside any row the overlap pass deferred (B1), the deferral wins `reason.kind` while every other note stays in `detail` (B2), and the three stale surfaces — `docs/workflow/SKILLS.md`, the module header, the schema's finding-code comment — state the serialization rule (B3/B4/A1) · 40020ab34.
- **F1** — 2026-12-06, blocker B1 folded at 40020ab34: `parallelPairs` gained the deferred-row leg, so the in-flight pair the deferral displaced is emitted again; verified by `W7` green and by the verifier's own `probe.mjs` P3 (21 pass / 0 fail at the corrected head).
- **F2** — 2026-12-06, blocker B2 folded at 40020ab34: the deferral now leads the `reason.kind` chain, with the untriaged note, the open soft deps and the shared lane kept in `detail`; verified by `W8` green (`surface-conflict` and `untriaged` precedence both covered) and by `probe2.mjs` Q1/Q2.
- **F3** — 2026-12-06, blocker B3 folded at 40020ab34: `docs/workflow/SKILLS.md`'s `batch-scheduler` row states the serialization rule with the in-flight exception, mirroring `README.md`; verified by `rg -c "two picks whose branches rewrite one path" docs/workflow/` → 0.
- **F4** — 2026-12-06, blocker B4 folded at 40020ab34: the planner's module header lists the serialization constraint instead of the report-only one; verified by the header text and by the untouched suite staying green.
- **F5** — 2026-12-06, advisory A3 folded on the owner's order: `W1`'s title and its section comment now say what the fixture is — two **in-flight** units on disjoint surfaces whose branches rewrite one file — instead of "two issues of one batch", which the case never was (`summary.launched` 2 and `summary.batches` 0 are asserted in its own body). No assertion changed, so `AC-S2`'s "untouched" still holds for the assertions it names; verified by `bun test scripts/batch-scheduler.test.mjs` → exit 0, 111 pass / 0 fail, `W1` green under its corrected name.
- **E12** — 2026-12-06, the external verifier's own probes re-run against the corrected head · `probe.mjs` 21 pass / 0 fail (P3 now finds the in-flight pair), `probe2.mjs` 6 pass / 1 fail — the remaining one is `Q3`, the construction the verify already discarded: an open soft dep moves its row out of batch 1 at the fixpoint, before the collision pass, so no deferral exists to name and its `detail` carries no overlap note.
- **E13** — 2026-12-06, the differential (`mktemp -d` tree of c086da323 + symlinked workspace deps vs this tree, same fixtures, `--no-state --json-only`): `disjoint`, `sameLane` and `hardBlockerSoftDep` byte-identical; `batchedCollision` and `untriagedDeferred` differ only by the deferral (`#11`/`#81` one batch later with `reason.kind: file-overlap`), the settled `file-overlap` finding, and the two summary counters that follow them — 0 undeclared differences.
- **P8** — 2026-12-06, `origin/main` (967abe152) merged in without a rebase · 150452a6f. The only conflict is the #854 row both sides registered; the unit row wins (`in-progress`, the unit doc's summary) and `bun scripts/docs-generate.mjs` confirms the fixed point (`Roadmap: unchanged`, `docs/generated/units.md` re-projected).
- **P9** — 2026-12-06, `## Triaged steps` pasted from `unit-route --triage` — the step `origin/main`'s lane-era lineage gate (issue #842) re-derives and refused without · 15799b70a.
- **P10** — 2026-12-06, `scripts/test-timeout-allowlist.json` + the corpus-delta real-tree case re-measured: the merged range sweeps 106 commits, so the shipped check costs 28.6s idle and 32.1–32.5s in four concurrent runs and the 30s budget killed the case at 30001ms inside the gate's pool; the bound rises to 90s in both carriers, no assertion touched · 9a23e2f0b.
- **E14** — 2026-12-06, `bun test scripts/batch-scheduler.test.mjs` at 9a23e2f0b · exit 0 · 111 pass, 0 fail. `cd packages/agentic-workflow-schema && bun run test` · exit 0 · 984 pass, 0 fail across 58 files.
- **E15** — 2026-12-06, correction to `E14`: its schema count was carried from the pre-merge run, not re-measured at that head. At this head, `cd packages/agentic-workflow-schema && bun run test` · exit 0 · 985 pass, 0 fail across 58 files (twice, byte-stable) — the extra case is the schema work the merge brought in. The planner count in `E14` stands: 111/0.
- **E16** — 2026-12-06, the verification block at 1a4aad17c, every command in the foreground: `bun test scripts/batch-scheduler.test.mjs` → exit 0, 111 pass / 0 fail; `bun test scripts/normative-drift.test.mjs` → exit 0, 24 pass / 0 fail; `bun scripts/check-skill-context.mjs` → exit 0, `PASS context budgets: 33 skills`; `bun scripts/docs-generate.mjs --check` → exit 0, `verdict: PASS`, roadmap unchanged; `bun scripts/unit-lineage.mjs --branch --stage close` → exit 0, `obligations closed (9)`; `bun scripts/test-impact.mjs --base c086da323` → `verdict: targeted`, 58 suites (the merge's path set, all covered by `G2`'s root suite).
- **G2** — 2026-12-06, `bun scripts/local-gate.mjs` at 9a23e2f0b (ambient `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` unset as in G1) · exit 0 · `local-gate: PASS — 22 step(s) in 503s`, the root suite at 1232 pass / 0 fail / 1 skipped and `unit-lineage` green on the pasted triage block.
- **V1** — 2026-12-06, O3, O4 and O7 reopened by `R1` and re-closed against the receipts above: O3 at `W8`, O4 at `W7`, O7 with the two sisters rewritten; the recheck is the whole suite plus the gate at 9a23e2f0b.

## Next

External verification, round 2: the correction batch answers `R1`'s four blockers
(B1 `parallelPairs`' deferred-row leg, B2 the reason-kind precedence, B3/B4 the
two stale prose sisters), `origin/main` is merged in, and `G2` is green at
`9a23e2f0b` with O1–O9 `verified`. The diff is ready for the owner's re-review
limited to those blockers; nothing here self-approves, and the correction bounds
are §9's — a new finding goes to the owner rather than earning another cycle.

## References

- Issue #854; the acceptance condition it cites, #449; the report-only decision it narrows, #509 (S4, D6); the surface-detection field, #621.
- `skills/batch-scheduler/references/PLAN.md` — the plan grammar this unit edits.

## Branch

`fix/854-batch-scheduler-file-overlap-collision`

## Depends on

none

## Regression scope

| Scenario | Verifies |
|---|---|
| two batched issues on disjoint lanes, disjoint files — one batch, two lanes | `W2`, `S4`, the differential CLI run |
| two batched issues on one lane — serialized inside the lane, no finding | `W2`'s same-lane arm |
| an in-flight unit beside a batch-1 lane whose files intersect — still one finding | `W3` |
| an in-flight unit beside a row the deferral moved past batch 1 — still one finding | `W7` |
| a deferred row's `reason.kind` behind a same-lane occupant, and while untriaged | `W8` |
| two in-flight units whose files intersect — still one finding | `W1` |
| an open native `blocked-by` still gates to a later batch, named in `blocked[]` | `S5`'s cases |
| a soft dep still orders without gating | the suite's soft-dep cases |
| the document is still `batch-plan@4` with the closed core | `S2`'s envelope case, the schema suite |
| a claim persisted under `(issue, lane)` is still honored and still expires | the `C*` cases |
