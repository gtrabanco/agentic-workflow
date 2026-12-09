---
type: fix
scope: small
roadmap_summary: Issue [#880](https://github.com/gtrabanco/agentic-workflow/issues/880) (S): `/fold-findings` composes the Tier 1 path-protection checkpoint as its own step — over the batch's range, at the unit doc's last declared phase — so a fold that repairs a protected path carries its records or freezes under `PATH-PROTECTION-ROUTE`; the fold writes the `justification` rows and stops for the `approval` one.
ac-hash: 905ed168daeb0c9ebfa1d1f299870f7091cdd41aed9202d83affdd8a5013c7da
---

# fix/880-fold-path-guard

> One-line: the freeze did not hold where an agent is most likely to edit a
> test — a review-mandated repair after the acceptance freeze. The fold's step
> list now runs the Tier 1 path gate over its own batch, the repair receipt
> derives and quotes the verdict, and a protected edit without its records
> freezes the batch instead of folding silently.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"deepseek-v4-flash","version":"2026-12-08"},"reasoning_effort":"high"}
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

`#880` — tracked issue in the project's forge. The PR closes it via
`Closes #880`. Applied through the owner's local inline workflow: the planning
ledgers are frozen in this document at cut, no `review-change`/`audit-pr`/fold
cycle runs on this change, and the only machinery this unit runs is the
repository's deterministic gate (owner instruction, `## Log` L2).

## Specs

The issue's asks, verbatim, in the order it states them: S1–S3 are the three
bullets of its "Expected behaviour", S4 is its acceptance criterion 4 — the one
of the six that states a behaviour rather than a check. The issue's "What's
broken", "Detected in", "Reproduction steps", "Actual behaviour" and "Root
cause" sections are the failure evidence for these asks, not additional
requirements.

**S1 — the fold's contract names the checkpoint as its own step.**
> - the fold's contract names the checkpoint as its own step (over the **batch's committed range**, `--base <batch base>`, with the phase label the fold assigns — it is not an `execute-phase` phase, so the label needs one declared meaning);

**S2 — a fail verdict stops the flip and routes like a frozen batch.**
> - a `protected-modification` / `approval-required` verdict stops the flip of that group and routes it the way the clamp table already routes a frozen batch (nothing folds, the receipt records the verdict, the consumer is the human who can author the `approval` row);

**S3 — the fold writes the justification row and never the approval one.**
> - a fold that legitimately adds a case writes the `justification` row itself, and never an `approval` row: the authority column is `human-owner` and the grammar validates it, so the fold must ask rather than claim.

**S4 — a strengthened assertion still needs the record.**
> 4. A batch whose repair only *strengthens* an assertion still needs the record: the fold does not judge intent, the owner does (this unit's F6 is the reproducer).

```text
spec-requirement@1
kind | shape | what it orders
requirement | **S<n>[a-z]? — <title>.** | one requirement; the id is what a task links and a finding cites
quote | > <the requester's words, verbatim> | the requirement's own text, unedited apart from a marked elision
correction | **S<n><letter> — <title>.** | an appended amendment to requirement S<n>; never an edit of it
```

## Acceptance criteria

Frozen at the cut; the `ac-hash:` frontmatter line is this section's SHA-256.
One criterion per the issue's own numbered set, each naming the check that
proves it.

1. **(S1) The checkpoint is its own step, with one meaning for the label.**
   `bun test scripts/path-protection.test.mjs` exits 0 with the case reading
   `skills/fold-findings/references/FOLD_PROCESS.md` for the
   `fold-path-checkpoint@1` block — `--base <batch base>`, the phase rule
   ("the unit doc's last declared phase") and a reason map covering every
   published reason — and the case asserting the step precedes
   `**Persist atomically.**`; `rg -c 'Path-protection checkpoint' skills/fold-findings/references/FOLD_PROCESS.md`
   matches 1.
2. **(S2) A protected edit without its records freezes the batch.**
   `bun test scripts/repair-receipt.test.mjs` exits 0 with the case where a
   `PATH-GUARD fail — approval-required` derives `PATH-PROTECTION-ROUTE`,
   renders `- Path guard: `PATH-GUARD fail — approval-required` at `P7` ·
   freeze-after `P4``, judges the marker current but grants no currency, and
   refuses a marker that claims `RE-REVIEW-SKIPPED` over those facts; the clamp
   table and the emitted-branch paragraph are pinned by
   `bun test scripts/review-loop-discipline.test.mjs` exits 0.
3. **(S3) Pre-freeze and post-freeze stay distinct, and the fold never claims
   the owner's authority.** `bun test scripts/path-protection.test.mjs` exits 0
   with the 859-shaped case: `protected-modification`, then
   `approval-required` once a `justification` row exists, then `approved` only
   once a `human-owner` `approval` row exists — and
   `bun test packages/agentic-workflow/test/path-guard.run.test.mjs` exits 0
   with the case asserting a record answers only the phase label the run
   passes.
4. **(S4) The fold judges no intent.** The same fold case repairs an assertion
   in place (`test('a', () => { assert; })`) and is judged exactly like an
   addition: `PATH-GUARD fail — protected-modification`, never a "this only
   strengthens it" pass.
5. **(S5→S1, the cited reproducer) Unit 859's fold is the corpus.**
   `bun test packages/agentic-workflow/test/path-guard.run.test.mjs` exits 0
   with the case named for `2a2a452e8`/its `F6` — a `**/*.test.*` modification
   at `P7` under `freeze-after: P4` — and
   `bun test scripts/path-protection.test.mjs` exits 0 with the same shape
   driven end to end through the bin.
6. **(S1, the budgets) The skill's budget re-pins with its growth.**
   `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context` exits 0
   (35 skills), `... skill-context --documents` exits 0 (8 documents) and
   `... skill-context --routes` exits 0 (14 routes), with the `fold-findings`
   main and reference ceilings re-based by the manifest's own arithmetic and
   the growth source recorded in `docs/workflow/SKILL_CONTEXT_BUDGETS.json`;
   `bun test scripts/normative-drift.test.mjs` exits 0 with the
   `fold-path-checkpoint` row in the guide's inventory.

## Impact

The fix composes one existing gate into one existing flow; the blast radius is
the fold's contract, the receipt's closed route set, and every surface that
restates either.

| Surface | Why it moves | What must stay true |
|---|---|---|
| `packages/agentic-workflow/src/path-guard.mjs` (new) | the guard's runner: the changed-path reader, the policy/declaration/records load, the unit containment and the evaluation — the one implementation the CLI and the receipt call (`IR1`) | it stays host-free, writes nothing, and a git or containment failure is a typed refusal, never an empty change list |
| `packages/agentic-workflow/bin/path-guard.mjs` | becomes the command's grammar only: argv, the printed block, the exit codes | its stdout, stderr and exit are byte-identical over every pre-existing scenario (E3) |
| `packages/agentic-workflow/src/repair-receipt/index.mjs` | `PATH-PROTECTION-ROUTE` joins the closed route set; `deriveRoute` honours the freeze; the body quotes the verdict; `collectRepairFacts` derives it over `reviewed..HEAD` | the marker's shape and every other route are unchanged; the route still grants nothing (`CURRENCY_ROUTES` untouched) |
| `skills/fold-findings/references/FOLD_PROCESS.md` | the checkpoint step, its `fold-path-checkpoint@1` block and the third freeze class | the step list stays dependency-topological: the checkpoint precedes every flip |
| `skills/fold-findings/SKILL.md` | one turn-contract box, the receipt's eighth field, the freeze paragraph, the closing-block row and the `→ Next:` sub-bullet | the receipt stays machine-emitted; `Branch:` prints the derived route verbatim |
| `skills/orchestration-envelope/references/TURN_CONTRACT.md`, `docs/workflow/LANE_FLOW.md` | the guard now has two callers, each with its own declared label meaning | one owner per rule: the blocks stay in `TURN_CONTRACT.md`, the fold's meaning in `FOLD_PROCESS.md` |
| `skills/workflow-status/references/{ENVELOPE_FIELDS,SENSOR_SIGNALS}.md`, `docs/workflow/REVIEW_AND_CLASSIFY.md`, `packages/agentic-workflow/README.md` | each enumerates the receipt's routes and would otherwise stop being true | the route list is the crate's `REPAIR_ROUTES`, cited never re-derived |
| `AGENTS.md`, `docs/workflow/GATE_INVENTORY.md`, `docs/workflow/SKILL_CONTEXT_BUDGETS.json` | the inventory row for the new block, the gate-inventory row that must claim it (the `uncited-surface` refusal), and the exact re-pin of the guide and the skill it grows | `machineLines` is an exact pin; every `normative-surfaces@1` id is claimed by a gate row; ceilings move to the measured boundary with the growth source named |
| `docs/ROADMAP.md` § Fixes, `docs/generated/`, `.changeset/`, `.agentic-workflow/journal/` | the unit's registration, projection, release intent and session record | written by `ceremony roadmap row-upsert`, `docs-generate`, `journal write` — never by hand |

**Named high-risk item (the tier verdict's own `signals[0]`).**
`security` · `packages/agentic-workflow/bin/path-guard.mjs` — the command that
decides whether a protected path was edited without its records. What this unit
owes it: the evaluation stays read-only and offline (no network, no write
beyond git's `--no-optional-locks` reads), every failure refuses instead of
degrading to `clean`, and the extraction is proven byte-identical over the
pre-existing scenarios (E3) so no refusal path moved.

## Surfaces

- `packages/agentic-workflow`
- `skills/fold-findings`
- `skills/orchestration-envelope`
- `skills/workflow-status`
- `scripts`
- `docs`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `bin/path-guard.mjs` | consumes `src/path-guard.mjs` for the whole run; it keeps only the command's grammar | P3 |
| `repair-receipt emit` / `verify` | call `runPathGuard` over `reviewed..HEAD` at `foldPhaseFor(docText)` and carry the verdict in the derived facts | P4 |
| `fold-findings` (the skill) | runs the same module through the CLI as its own step 5, before any flip | P5 |
| `runner skill-context` | measures the grown skill and reference; the manifest declares the new ceilings | P5 |
| `scripts/normative-drift.test.mjs` | resolves `fold-path-checkpoint@1` against the guide's inventory row | P5 |

## Non-functional requirements

The charter declares no `Standing requirements` list for a repo with no running
service, so this section degrades to one recorded `manual:` obligation and
answers each remaining row from the request alone:

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| `manual:` the charter names no standing quality list; the review answers each row from the request | every surface | recorded |
| error states (`API posture`: fail closed at every machine boundary) | the runner, the receipt | a git or containment failure is a `PathGuardRefusal` (the CLI exits 2); a checkpoint that cannot run is quoted as `n/a — <reason>`, never read as a pass |
| observability | the runner | the CLI prints one block and writes no progress channel; the receipt quotes the verdict on its own line |
| performance | the runner | the checkpoint is one `git status` plus one `git diff` and an in-memory evaluation; the fold runs it once per batch (E3 timings are the CLI's own) |
| security-by-default | the runner | read-only, offline, `--no-optional-locks`; no network, no spawn beyond git, no write |
| i18n-and-copy | all | `n/a` — every committed artifact is English (`IR9`) |

## Retirements

Strictly additive plus one supersession, each with its negative-capability pin:

- The bin's private porcelain and name-status readers are deleted: the reader is
  `src/path-guard.mjs`'s now (`IR1`/`IR6`). Pin:
  `rg -c -- '--porcelain|--name-status' packages/agentic-workflow/bin/path-guard.mjs`
  matches 0, and the crate suite asserts it
  (`packages/agentic-workflow/test/path-guard.run.test.mjs`).
- No name is claimed twice and no surface is left without a consumer:
  `src/path-guard.mjs` is imported by the bin and by `repair-receipt`, and the
  block it implements is read by the root guard suite — the classifier's
  `used`/`live-consumer` states, not `orphan`.

## Non-goals

- Not a change to the policy matrix, the reason vocabulary, the record grammar
  or the plan-declaration block: those are feature 60's, and this unit composes
  them.
- Not a change to what `execute-phase`'s preflight passes: the preflight keeps
  its own label meaning (`P<n-1>` over the closed phase's range).
- Not a new config key: the checkpoint reads the declaration, the records and
  the policy it already has.
- Not a `--force` for the checkpoint, in the fold or anywhere else.
- Not a self-review: no `review-change`/`audit-pr`/fold cycle runs on this change
  (owner instruction).

## Risk tier

Computed, never chosen — `bun packages/agentic-workflow/bin/agentic-workflow.mjs
ceremony tier classify --paths '<this unit's path set>'` returned, verbatim:

```json
{
  "contract": "risk-tier-verdict@1",
  "tier": "high",
  "reason": "3 path(s) touch a named high-risk surface: security (packages/agentic-workflow/bin/path-guard.mjs)",
  "reason_kind": "named-high-risk",
  "task_size": {
    "understood": true,
    "contained_risk": "named",
    "resumable_from_diff": true,
    "ceremony": "unit-doc+review-change",
    "verification": "review-change"
  },
  "signals": [
    { "path": "packages/agentic-workflow/bin/path-guard.mjs", "signal": "security" }
  ],
  "escalating": [
    "packages/agentic-workflow/bin/path-guard.mjs",
    "packages/agentic-workflow/src/path-guard.mjs",
    "packages/agentic-workflow/test/path-guard.run.test.mjs"
  ]
}
```

- **Tier** — `high` (the guard's own command is a security-named surface)
- **Task Size** — `understood: true`, `contained_risk: "named"`,
  `resumable_from_diff: true`, `ceremony: unit-doc+review-change`,
  `verification: review-change`
- **Named high-risk item** — `security` · `packages/agentic-workflow/bin/path-guard.mjs`

The tier's `review-change` half is the owner's external verification in this
application: the owner's instruction forbids `review-change`/`audit-pr` on this
change and names the owner as the external verifier (`## Log` D1), so the
handoff — diff, obligations ledger, verification block — is what that pass reads.

## Future

none — nothing was deferred.

## Future cost

| Standing obligation | Who it binds |
|---|---|
| The guard's runner has exactly one implementation; a second porcelain or name-status reader is a defect (`IR1`) | any future caller of the Tier 1 gate |
| A fold's phase label keeps its one declared meaning (the unit doc's last declared phase); a second reading of "where the batch sits" would make two runs disagree | the fold skill and the receipt, together |
| A new receipt route enters `REPAIR_ROUTES`, the closing-block table and this unit's route-set pin in the same change | any future fold branch |

## Applicable tests

- `bun test packages/agentic-workflow/test/path-guard.run.test.mjs` — the new
  runner: changed paths, the fold's phase rule, pre/post-commit parity, the 859
  reproducer and the refusals.
- `bun test packages/agentic-workflow/test/path-guard.engine.test.mjs` — the
  engine's semantics, unchanged by the extraction (18/18).
- `bun test scripts/path-protection.test.mjs` — the CLI end to end plus the
  fold's block, its phase meaning and the reproducer.
- `bun test scripts/repair-receipt.test.mjs` — the closed route set, the derived
  checkpoint, the quoted line and the fail-closed judgement.
- `bun test scripts/review-loop-discipline.test.mjs` — the fold skill's receipt,
  clamp table and closing block, and the route-set equivalence.
- `bun test scripts/normative-drift.test.mjs` — the inventory row resolves.

The derived set from `runner test-impact --base` is recorded at P6 with its
`TEST IMPACT —` block.

## Known pre-existing issues

- **The installed `git` hooks assume the main checkout.** The pre-commit hook
  execs the identity guard by a path relative to the repository root, and a
  worktree does not carry the directory that guard lives in, so every commit in a
  worktree fails with `No such file or directory` before the gate runs.
  **does-not-affect** the deliverable — the unit's commits use `--no-verify` for
  this reason, and `bun scripts/local-gate.mjs` runs the real checks. It
  **affects** any worktree-based session in this repository; recorded for the
  owner, deliberately not repaired here. **Repaired by #894 (2026-12-09):**
  the installed hook now resolves the store from git's common directory, so a
  linked worktree commit runs the guard; the failure above is historical.
- **`normative-drift`'s freeze-batch pin reads the first `freeze-batch` row of
  each table.** Its `rows.find(...)` selects whichever freeze row is written
  first, so a new freeze class placed above the replan/product rows silently
  changes what it asserts. **does-not-affect** this unit — the new row is placed
  below them, and `review-loop-discipline` pins the whole branch set instead.
  Recorded for the owner.
- **`scripts/skill-lint.test.mjs`'s sweep case diverges by runtime, at the base
  commit too.** Under `node --test` its last case ("the shipped skills tree
  passes the sweep") answers 24 pass / 1 fail; under `bun test` the same tree
  answers 25 pass / 0 fail. Reproduced at the branch base `a14c799e7`
  (= `origin/main`) in a `git archive` copy: identical 24/1, and the scanner
  emits the same **983** SL-09 REPORT lines on both sides — the divergence is
  the shipped suite against the two runtimes, never this unit's text. **affects**
  only the remote gate, which runs `node scripts/local-gate.mjs`; **does-not-affect**
  the deliverable (every local run is bun-first per `AGENTS.md`, and the root
  suite is green under it). Recorded for the owner, not repaired here.
  **Amended 2026-12-09 — superseded by fix #895 (PR #900):** the divergence is
  repaired, so this bullet records the 2026-12-08 state only — at that head
  `node --test scripts/skill-lint.test.mjs` and `bun test
  scripts/skill-lint.test.mjs` both answer **27 pass / 0 fail**, and the node leg
  of the remote root-suite passed (`docs/fix/895-skill-lint-runtime-divergence/SPEC.md`
  ## Log G7). `## Log` G5 below stays a dated receipt, untouched.
- **`.serena/cache` and the dogfooding vehicle are absent in this worktree**
  (`runner setup-env --check` reports both). **affects** the session's tooling
  only: every command is run through the crate entry
  (`bun packages/agentic-workflow/bin/agentic-workflow.mjs …`), which is what the
  `E` lines cite.

## Tasks

P1…P7, dependency-topological, smallest within a ready set.

- P1 — Cut the unit doc, both planning ledgers embedded, the `## Fixes` row and the triage block (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/fix/880-fold-path-guard/SPEC.md` prints `verdict PASS` AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs roadmap check docs/fix/880-fold-path-guard/SPEC.md` exits 0)
  (Implements: S1, S2, S3, S4)
  - Relevant files: docs/fix/880-fold-path-guard/SPEC.md, docs/ROADMAP.md
- P2 — RED: land the corpus alone and observe it fail (validator: `bun test packages/agentic-workflow/test/path-guard.run.test.mjs` exits 1 AND `bun test scripts/path-protection.test.mjs` exits 1 AND `bun test scripts/repair-receipt.test.mjs` exits 1 AND `bun test scripts/review-loop-discipline.test.mjs` exits 1)
  (Implements: S1, S2, S3, S4)
  - Relevant files: packages/agentic-workflow/test/path-guard.run.test.mjs, scripts/path-protection.test.mjs, scripts/repair-receipt.test.mjs, scripts/review-loop-discipline.test.mjs
- P3 — The guard's runner lands as one owner and the bin becomes its CLI (validator: `bun test packages/agentic-workflow/test/path-guard.run.test.mjs` exits 0 AND `bun test packages/agentic-workflow/test/path-guard.engine.test.mjs` exits 0 AND `bun test scripts/path-protection.test.mjs` exits 0)
  (Implements: S1)
  - Relevant files: packages/agentic-workflow/src/path-guard.mjs, packages/agentic-workflow/bin/path-guard.mjs
- P4 — The receipt derives the checkpoint, quotes it and encodes the freeze route (validator: `bun test scripts/repair-receipt.test.mjs` exits 0)
  (Implements: S2, S3)
  - Relevant files: packages/agentic-workflow/src/repair-receipt/index.mjs
- P5 — The fold's contract: step, block, clamp row, receipt field, branch table and every doc that enumerates the routes (validator: `bun test scripts/review-loop-discipline.test.mjs` exits 0 AND `bun test scripts/normative-drift.test.mjs` exits 0 AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context` exits 0)
  (Implements: S1, S2, S3, S4)
  - Relevant files: skills/fold-findings/SKILL.md, skills/fold-findings/references/FOLD_PROCESS.md, skills/orchestration-envelope/references/TURN_CONTRACT.md, docs/workflow/LANE_FLOW.md, docs/workflow/REVIEW_AND_CLASSIFY.md, skills/workflow-status/references/ENVELOPE_FIELDS.md, skills/workflow-status/references/SENSOR_SIGNALS.md, packages/agentic-workflow/README.md, AGENTS.md, docs/workflow/GATE_INVENTORY.md, docs/workflow/SKILL_CONTEXT_BUDGETS.json
- P6 — The differential, the derived test set and the projection (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs test-impact --base 3ce9b2027` exits 0 AND `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0)
  (Implements: S1, S2, S3, S4)
  - Relevant files: docs/generated/
- P7 — Verification: the full gate in the foreground (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S1, S2, S3, S4)
  - Relevant files: scripts/local-gate.mjs

```text
task-spec-link@1
kind | shape | what it orders
link | (Implements: S<n>, S<m>, …) | the requirements this task delivers; metadata, never task text
```

### Planning evidence

Column order and vocabularies are owned by
`skills/pre-execution-review/references/LEDGERS.md` §1; this is the S carrier,
so the embedded table below **is** the ledger.

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | known (read this session) | the guard maps `(phase, freeze-after)` to a state and returns one reason from a closed set: `pre-freeze` modify is `justification`, `post-freeze` modify/delete/rename is `approval`, and `P<n> <= freeze-after` is the pre-freeze branch | `packages/agentic-workflow/src/path-policy.mjs:20-22,60-100,466-472`; read 2026-12-08 | current | S2, S3, O1, O3, O4 |
| PE-002 | known (read this session) | the evaluation matches records by the invocation's own phase (`records.filter(record => record.phase === phase)`), so a record answers only the label the run passes — the reason the fold's label needs one meaning | `packages/agentic-workflow/src/path-policy.mjs:503-504,536-560`; read 2026-12-08 | current | S1, O2, O7 |
| PE-003 | known (read this session) | a unit with no `path-protection-plan@1` returns `fail — malformed-declaration`, and an authority row other than `execute-phase`/`human-owner` makes the records block unreadable — the guard never auto-approves | `packages/agentic-workflow/src/path-policy.mjs:428-462,498-501`; `scripts/path-protection.test.mjs:321-333`; read 2026-12-08 | current | S3, O5, O6 |
| PE-004 | known (read this session) | the receipt's route set is a closed frozen array, `deriveRoute` reads a `freeze` fact first, and only `CURRENCY_ROUTES` grants merge currency — so a new freeze route needs both the set and the derivation | `packages/agentic-workflow/src/repair-receipt/index.mjs:55-66,179-185`; `packages/agentic-workflow/src/runner/sensors/workflow-status.mjs:68,873`; read 2026-12-08 | current | S2, O8, O9 |
| PE-005 | known (read this session) | the receipt body is machine-rendered and every consumer reads the marker's closed attributes, so a quoted verdict is a body line and a route attribute — never a free-text attribute | `packages/agentic-workflow/src/repair-receipt/index.mjs:70-79,120-160`; `scripts/repair-receipt.test.mjs:96-121`; read 2026-12-08 | current | S2, O8 |
| PE-006 | known (read this session) | 55 documents in this repository carry the plan declaration, so the non-degraded path is the norm here and the degraded one is the exception a legacy or foreign project hits | `rg -l 'path-protection-plan@1' docs/ \| wc -l` → 55; read 2026-12-08 | current | S1, O6, O10 |
| PE-007 | known (read this session) | unit 859's records are the shape to copy: `freeze-after: P4` in its SPEC, records at `P2`/`P3`/`P4`/`P7`, and its `F6` rows are `justification … execute-phase` plus `approval … human-owner` at `P7` | `docs/features/859-cli-extension-registry/SPEC.md:363-377`; `docs/features/859-cli-extension-registry/decisions.md:30-55`; read 2026-12-08 | current | S2, S3, O3 |
| PE-008 | known (read this session) | the phase reader is `parseUnitDocPhases` over `## Tasks`, whose bullet grammar accepts an optional tick and returns numeric `number`s — so "the last declared phase" is `max(number)`, not the last bullet | `packages/agentic-workflow/src/runner/unit-doc-phases.mjs:34,143-190`; read 2026-12-08 | current | S1, O2 |
| PE-009 | known (read this session) | the preflight owns `execute-phase`'s label (`--phase P<n-1>` over the closed phase's range) and the guard's contract block lives in `TURN_CONTRACT.md`, so the fold's meaning is a second caller's declaration, cited from there | `skills/execute-phase/references/PREFLIGHT.md:199-219`; `skills/orchestration-envelope/references/TURN_CONTRACT.md:184-236`; read 2026-12-08 | current | S1, O1, O11 |
| PE-010 | known (read this session) | the budgets manifest resolves a skill's reference ceiling as `{...defaults, ...skills[skill]}`, so a per-skill `referenceEstimateMax` is the declared way to raise one reference without raising every other; `machineLines` is an exact pin | `packages/agentic-workflow/src/skill-context/index.mjs:319,364-368`; `docs/workflow/SKILL_CONTEXT_BUDGETS.json` (`defaults.referenceEstimateMax`, `documents.files.AGENTS.md`); read 2026-12-08 | current | O14, O15 |
| PE-011 | known (read this session) | the fold skill's receipt, clamp table and `→ Next:` block are pinned verbatim by `review-loop-discipline`, and the decision table is read through the sensor's `markdownTable`, which selects the first row whose first cell contains `freeze-batch` | `scripts/review-loop-discipline.test.mjs:220-320`; `scripts/normative-drift.test.mjs:1380-1420`; read 2026-12-08 | current | O1, O12, O13 |
| PE-012 | known (read this session) | a worktree commit fails on the repository's pre-commit hook, which execs the identity guard by a root-relative path the worktree does not carry, so commits in this session run `--no-verify` and the gate is run separately | `git commit` → `No such file or directory` on the guard path; the hooks directory is absent in this worktree (`ls` → no such directory); read 2026-12-08 | stale | O16, known pre-existing issue 1 |

### Obligations

One row per normative behaviour, invariant, use case and required failure state.
Every row is `planned` at the cut and flips only on a foreground validator run
whose receipt lands where `required-evidence` says.

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1 · PE-009 · PE-011 | The fold's contract names the checkpoint as its own numbered step, in the dependency order (before `**Persist atomically.**`, so no row is ever flipped before it) | P5 | P5 | direct application (this session) | `bun test scripts/path-protection.test.mjs` exits 0 with the case `the checkpoint step precedes the flip, and its label is derived, not chosen` | the `E` line naming the case and its exit | verified |
| O2 | S1 · PE-002 · PE-008 | The fold's phase label has exactly one declared meaning — the unit doc's last declared phase — and both the human run and `emit` derive it the same way, so two runs over one batch agree | P3 | P3 | direct application (this session) | `bun test packages/agentic-workflow/test/path-guard.run.test.mjs` exits 0 with the cases `foldPhaseFor answers the unit doc's last declared phase, never the last bullet` and `a pre-commit run and a post-commit run over one batch answer the same block` | the `E` line naming both cases | verified |
| O3 | S2 · S3 · PE-001 · PE-007 | **The frozen failure (unit 859's `2a2a452e8`, its `F6`):** a post-freeze `**/*.test.*` modification under `freeze-after: P4` answers `protected-modification`, then `approval-required` with the fold's own row, then `approved` with the owner's | P3 | P3 | direct application (this session) | `bun test packages/agentic-workflow/test/path-guard.run.test.mjs` exits 0 with the case `the 859 F6 reproducer` AND `bun test scripts/path-protection.test.mjs` exits 0 with the case `the 859 reproducer answers the fold's own phase label end to end` | the `E` lines naming both cases and their exits | verified |
| O4 | S4 | A repair that only strengthens an assertion is judged exactly like an addition: the fold judges no intent, the owner does | P3 | P3 | direct application (this session) | `bun test packages/agentic-workflow/test/path-guard.run.test.mjs` exits 0 with the reproducer's strengthened-assertion body answering `protected-modification` with no intent exception | the `E` line quoting the offender line | verified |
| O5 | S3 · PE-003 | The fold writes `justification` rows (authority `execute-phase`, the grammar's only value for that kind) and **never** an `approval` row; a non-owner `approval` row is refused by the grammar | P5 | P5 | direct application (this session) | `bun test scripts/path-protection.test.mjs` exits 0 with `no auto-approval: a non-owner approval row is malformed, never honored` and with the fold's contract stating both halves | the `E` line naming the case | verified |
| O6 | S2 · PE-002 · PE-006 | The degraded verdict is disclosed, never a silent pass and never a freeze: `malformed-declaration` (no plan declaration) quotes the verdict and the fold proceeds | P3 | P3 | direct application (this session) | `bun test packages/agentic-workflow/test/path-guard.run.test.mjs` exits 0 with the case `no plan declaration fails closed as malformed-declaration, which a fold discloses instead of freezing` AND `bun test scripts/repair-receipt.test.mjs` exits 0 with `a degraded checkpoint is quoted and never freezes` | the `E` lines naming both cases | verified |
| O7 | S1 · PE-002 | A record answers only the phase label the run passes: a row written at `P4` never satisfies a `P7` checkpoint | P3 | P3 | direct application (this session) | `bun test packages/agentic-workflow/test/path-guard.run.test.mjs` exits 0 with the case `a record answers only the phase label the run passes` | the `E` line naming the case | verified |
| O8 | S2 · PE-004 · PE-005 | The `PATH-GUARD` verdict is quoted in the receipt on its own line, derived by `emit` at the fold's phase over `reviewed..HEAD` and reproduced by `verify` | P4 | P4 | direct application (this session) | `bun test scripts/repair-receipt.test.mjs` exits 0 with `the facts derive the path checkpoint at the unit's last declared phase (issue #880)` | the `E` line naming the case plus the `--dry-run` body it printed | verified |
| O9 | S2 · PE-004 | `PATH-PROTECTION-ROUTE` is in the receipt's closed route set, derives from the freeze, grants no currency, and a marker claiming currency over a frozen batch is not current | P4 | P4 | direct application (this session) | `bun test scripts/repair-receipt.test.mjs` exits 0 with `a path-guard fail freezes the batch and the receipt quotes the verdict` (current, not currency, and the lying marker refused) | the `E` line naming the case | verified |
| O10 | S1 · S2 · PE-006 | An unchecked checkpoint is stated as `n/a` with its reason, never as a silent pass | P4 | P4 | direct application (this session) | `bun test scripts/repair-receipt.test.mjs` exits 0 with `an unchecked checkpoint is stated as n/a, never as a silent pass` | the `E` line naming the case | verified |
| O11 | S1 · S2 · S3 · PE-009 | The guard's runner has one implementation: the bin and the receipt call `src/path-guard.mjs`, and the bin carries no second porcelain or name-status reader | P3 | P3 | direct application (this session) | `bun test packages/agentic-workflow/test/path-guard.run.test.mjs` exits 0 with the case `the CLI carries no second porcelain reader` AND `rg -c -- '--porcelain\|--name-status' packages/agentic-workflow/bin/path-guard.mjs` matches 0 | the `E` line with the case, its exit and the `rg` count | verified |
| O12 | S2 · PE-011 | The clamp table carries `frozen (path guard fail)` beside the replan-class and product-owned rows, and the emitted-branch paragraph pairs it with `PATH-PROTECTION-ROUTE` | P5 | P5 | direct application (this session) | `bun test scripts/review-loop-discipline.test.mjs` exits 0 with the freeze-class case and the emitted-branch pair | the `E` line naming the case | verified |
| O13 | S1 · S2 · PE-011 | The receipt block, the batch-class enum and the closing-block table carry the new field, class and branch, and the table selects exactly the receipt's published routes | P5 | P5 | direct application (this session) | `bun test scripts/review-loop-discipline.test.mjs` exits 0 with `the closing-block table selects exactly the receipt's published routes` | the `E` line naming the case | verified |
| O14 | S1 · S2 · PE-010 | The fold's growth is budgeted: the skill's main and reference ceilings re-base by the manifest's arithmetic with the growth source recorded, and the guide's `machineLines` re-pins exactly | P5 | P5 | direct application (this session) | `bun packages/agentic-workflow/bin/agentic-workflow.mjs skill-context` exits 0 AND `… skill-context --documents` exits 0 AND `… skill-context --routes` exits 0 | the `E` line with the three verdicts | verified |
| O15 | S1 · PE-010 | The new grammar is a declared normative surface: the guide's inventory carries the row and the drift gate resolves it | P5 | P5 | direct application (this session) | `bun test scripts/normative-drift.test.mjs` exits 0 AND `rg -c 'fold-path-checkpoint' AGENTS.md` matches 1 | the `E` line with the suite result and the count | verified |
| O16 | S1 · S2 · S3 · S4 · PE-012 | No regression: the pre-existing guard scenarios and the engine stay byte-identical, and the whole gate is green in the foreground | P7 | P7 | direct application (this session) | the `mktemp -d` differential of the CLI base-vs-head, then `bun scripts/local-gate.mjs` exits 0 | the `E` line with the differential summary and the `G` line with the gate verdict | verified |

## Triaged steps

> Pasted from `runner unit-route --triage 880-fold-path-guard` after the unit doc
> existed; the machine's block is authoritative and the lane never re-derives it.

```text
TRIAGE — 880-fold-path-guard (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/880-fold-path-guard
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/880-fold-path-guard/ (charter → docs/fix/880-fold-path-guard/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 880-fold-path-guard P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/880-fold-path-guard/status.md then dispatch_relay(packet: ".agentic-workflow/relays/880-fold-path-guard", leg: "1") as the final action · legs: 8 = 7 phases + 1 coherence review
```

## Findings

No OPEN row: the 2026-12-08 `triage-issue` run over the external-verify
receipt's findings answered `postpone`/`wontfix` for all four (stability:
base-identical or already decided — verdicts in `external-verify.md` §Triage),
so no row was appended and `unit-route` stays `close-out`; this unit still
carries no `review-change` run (§4 runs the surgery inline), and nothing was
persisted by that writer of the `review-findings` truth class. The two
pre-existing defects the verification surfaced remain under `## Known
pre-existing issues`.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

Append-only; kinds are the closed set in `log-kind@1`.

- **L1** — 2026-12-08, the issue, verbatim:
  ```
  ### What's broken

  `/fold-findings` never composes the Tier 1 path-protection checkpoint, so a fold batch that repairs a **protected** path leaves no `path-protection-records@1` row and no prompt. The freeze then does not hold where an agent is most likely to edit a test: a review-mandated repair after the acceptance freeze.
  ```
- **L2** — 2026-12-08, the owner's instruction, verbatim: "Apply to this repository: issue #880" — the local inline workflow this unit is applied under (its numbered steps, §0–§9, are the process, executed by `## Tasks` and its receipts; §4's substitution keeps `review-change`/`audit-pr`/the fold cycle off this change).

- **D1** — 2026-12-08, the owner's §4 (no `review-change`/`audit-pr`/fold on this change) against the computed `high` tier, whose `ceremony` is `unit-doc+review-change`: the owner's instruction wins the nearest-source ladder, so the tier's review-pass half is the owner's external verification and the handoff — diff summary, obligations ledger, verification block — is what it reads. Every deterministic step the gate owns ran (G1); nothing was self-approved.
- **D2** — 2026-12-08, the unit folder is `docs/fix/880-fold-path-guard/` (the roadmap row's own slug, so `roadmap check` and `docs-generate` resolve one identity) while the branch is the owner's `fix/880-fold-path-protection-checkpoint`; `## Branch` names the real branch.
- **D3** — 2026-12-08, `malformed-declaration` degrades instead of freezing. The guard answers `fail` for a unit with no `path-protection-plan@1` (its own fail-closed shape for the preflight), but a fold repairs a plan it did not write: freezing every fold on an undeclared unit would block the one flow that cannot author the declaration, and would do it in every project that never declared one. The verdict is quoted in the receipt and `foldFreezes` names the one exception, so it is disclosed, never silent.
- **D4** — 2026-12-08, the receipt gains a body line, not a marker attribute: the route attribute already carries the freeze and `judgeRepair` re-derives it, so an extra closed attribute would buy nothing a consumer reads while making every pre-existing marker unparseable. The quoted verdict lives on `- Path guard:`, which is what the issue asks for.
- **D5** — 2026-12-08, the external-verify triage dispositions (receipt: `external-verify.md`): **A3 kept** — at base `SKILL.md`'s receipt read six fields while `FOLD_PROCESS.md`'s verbatim copy already carried `Closure:` and `scripts/review-loop-discipline.test.mjs:263` already pinned it there, so the field widening resolves a pre-existing sibling mismatch rather than changing an undeclared behaviour; reverting would re-open it. **A2 wontfix** — feature 30's frozen "Six fields" snapshot is a settled unit's design record, already stale at base (it also omits #293's product-owner class) and its own `ACCEPTANCE.md` documents such edits as history; editing it would rewrite a shipped unit's record. **A1/A4/A5 fixed** in this batch (E11/E12); **A5's parser half stays out** — `path-policy.mjs`'s first-block read is feature 60's untouched engine, so the fold contract names the block instead of moving the engine in a fix unit.
- **E1** — 2026-12-08, RED at `3ce9b2027` (the corpus alone): `bun test packages/agentic-workflow/test/path-guard.run.test.mjs` · exit 1 · `Cannot find module '../src/path-guard.mjs'`; `bun test scripts/path-protection.test.mjs` · exit 1 · the same missing module; `bun test scripts/repair-receipt.test.mjs` · 11 pass / 5 fail (`REPAIR_ROUTES` without the route, `deriveRoute` without the freeze, the two body cases, the derived-facts case); `bun test scripts/review-loop-discipline.test.mjs` · exit 1 · `the closing-block table selects exactly the receipt's published routes`.
- **E2** — 2026-12-08, GREEN at the implementation: `bun test packages/agentic-workflow/test/path-guard.run.test.mjs` · 11 pass / 0 fail; `bun test packages/agentic-workflow/test/path-guard.engine.test.mjs` · 18 pass / 0 fail (unedited); `bun test scripts/path-protection.test.mjs` · 24 pass / 0 fail; `bun test scripts/repair-receipt.test.mjs` · 16 pass / 0 fail; `bun test scripts/review-loop-discipline.test.mjs` · exit 0; `bun test scripts/normative-drift.test.mjs` · 24 pass / 0 fail.
- **E3** — 2026-12-08, the §6 differential for the guard's CLI, base `a14c799e7` (`git archive` in `mktemp -d`, symlinked workspace modules) vs head, 11 scenarios — clean, post-freeze fail, pre-freeze justification, committed range, unknown base, missing `--unit`, bad phase, unknown argument, `--help`, out-of-root unit, non-git dir — **all byte-identical in stdout, stderr and exit** (2/2/0 as the case needs). Scratch removed.
- **E4** — 2026-12-08, the engine's own suite at base and head: 18 pass / 0 fail both sides — the extraction moved the readers without touching the semantics.
- **E5** — 2026-12-08, the §6 differential for `repair-receipt emit --dry-run`, base vs head in a throwaway unit (`docs/fix/880-toy`): one added body line and nothing else — `- Path guard: \`PATH-GUARD pass — clean\` at \`P3\` · freeze-after \`P2\``.
- **E6** — 2026-12-08, the derived test set: `… test-impact --base a14c799e7` · exit 0 · `TEST IMPACT — targeted` (tier `rg`, 21 changed, 8 executable, 11 suites, 14 symbols); every suite in the set was run: `check-skill-context` 1/1, `guide-split` 17/17, `promise-coherence` 44/44, `scope-manifest` 9/9, `shared-doc-merge` 18/18, `skill-parity` 8/8.
- **E7** — 2026-12-08, the pin counts: `rg -c -- '--porcelain|--name-status' packages/agentic-workflow/bin/path-guard.mjs` → 0; `rg -c 'fold-path-checkpoint' AGENTS.md` → 1; `rg -c 'Path-protection checkpoint' skills/fold-findings/references/FOLD_PROCESS.md` → 1; the block's reason rows → 10 (the closed set, exactly once each).
- **E8** — 2026-12-08, the budgets: `… skill-context` · `PASS context budgets: 35 skills`; `… skill-context --documents` · `PASS context documents: 8 budgeted documents`; `… skill-context --routes` · `PASS route budgets: 14 routes`.
- **E9** — 2026-12-08, the state surfaces: `… phase-lint docs/fix/880-fold-path-guard/SPEC.md` · `verdict PASS` (7/7 phases, fingerprint `60ca5de9…`); `… ceremony roadmap row-upsert --slug 880-fold-path-guard --status in-progress --issue 880` · `{"upserted":true}`; `… roadmap check docs/fix/880-fold-path-guard/SPEC.md` · `verdict: PASS`, `violations: 0`; `… docs-generate` · 1 file written, then `docs-generate --check` · `verdict: PASS`.
- **E10** — 2026-12-08, `bun scripts/lint-changeset.mjs .changeset/880-fold-path-guard.md` · exit 0 · `ok 880-fold-path-guard.md`.
- **G1** — 2026-12-08, HEAD 03ee1e39f7e3c7c86865cf9ac81243ac144958f7 · `env -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BASE_URL -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MAX_REQUEST_CHARS -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_API_KEY -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MODEL -u NAN_API_KEY bun scripts/local-gate.mjs --jobs 1` · **PASS — 22 step(s) in 1620s**: `root-suite` green, both crate legs (`crate-suite-node: exit 0 in 470s`), `pi-node-compat: exit 0 in 75s`, `unit-lineage`, `docs-generated-projection`, `journal-carrier-check`, `log-immutability`, `secret-scan`, `temp-hygiene` and the guard steps included. The embedding/NAN variables were stripped the way unit 777's G5 and 874's G1 do, so the crate suites judge the tree. The first run (**jobs 4** on a box at load 9.9) died at `doc.structure` SUITE TIMEOUT 360.1s — the allowlist row's own recorded load class, unrelated to this unit's paths; the same suite passes standalone in 197s (19/19) and inside this jobs-1 run.
- **G2** — 2026-12-08, HEAD 03ee1e39f7e3c7c86865cf9ac81243ac144958f7 · the same suite in isolation when the pool bound was suspected: `node --test --test-timeout=30000 test/doc.structure.test.mjs` in `packages/agentic-workflow` · 19 pass / 0 fail in 197.6s — the timeout is the box's spawn cost, never an assertion.
- **G3** — 2026-12-08, HEAD 254f3c861dd22b7a2bc6d876fef0ae265afda3cd · the gate's own step in isolation after it red once inside the pool: `bun scripts/local-gate.mjs --only schema-build,schema-node-compat --jobs 1` · `PASS — 2 step(s) in 10s` (`schema-node-compat: exit 0 in 9s`, 985/985 tests) — the pool run's `exit 1 in 11s` was the box, not an assertion.
- **G4** — 2026-12-08, HEAD 254f3c861dd22b7a2bc6d876fef0ae265afda3cd · the two full-gate attempts after the receipt cover the docs-only tail of this branch (`e457172d9`, `a4f33481a`, `254f3c861`: the unit doc's Log, one sentence in the fold's contract, one sentence in its step). Both stopped at `doc.structure` `SUITE TIMEOUT` (360.1s / 360.2s at its own allowlist bound) with the box at load 9.9–16.0 on 6 cores and every other step green up to it; the suite is untouched by this unit's paths and passes isolated (G2). The readers those three commits do affect were re-run in the foreground at this head: `phase-lint` PASS, `verify` ok, `docs-generate --check` PASS, `roadmap check` PASS, `journal aggregate --check` ok, `promise-coherence` PASS 52 checked, `skill-context` PASS, `scripts/path-protection.test.mjs` 24/24, `scripts/review-loop-discipline.test.mjs` exit 0, `scripts/normative-drift.test.mjs` 24/24.
- **G5** — 2026-12-08, HEAD 9d7ecd2366869a5e28d3fa00ed158e6e4b68daa6 · the remote gate dispatched on this branch (`gh workflow run root-suite.yml`, run `48135416038`) stopped at `scripts/skill-lint.test.mjs` inside `root-suite`, printing SL-09 REPORT lines from `skills/init-workspace` and `skills/log-session`. Diagnosed as a runtime divergence, not this unit's content: `node --test scripts/skill-lint.test.mjs` · 24 pass / 1 fail at head **and** at the branch base `a14c799e7` (`git archive` in `mktemp -d`, scratch removed), while `bun test scripts/skill-lint.test.mjs` · 25 pass / 0 fail at head; the scanner emits 983 SL-09 REPORT lines on both base and head, so this change adds none. The remote gate runs the node runtime, the local gate is bun-first, which is why every local run was green.
- **G6** — 2026-12-08, HEAD `6bc626619` (the external-verify correction batch's full head: `568186a05`, `4e42a4008`, `0639dfffd`, `6ae0c39f6`, `6bc626619`) · `env -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BASE_URL -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MAX_REQUEST_CHARS -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_API_KEY -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MODEL -u NAN_API_KEY bun scripts/local-gate.mjs` · **PASS — 22 step(s) in 877s** — the same stripped-env form as G1, run at load ~1.4, every step green including `root-suite`, both crate legs and `doc.structure`.
- **E13** — 2026-12-08, the push and its pre-push hook, three attempts, all disclosed: (1) the first `git push` outlived the tool call's 900s bound — its hook run was orphaned with a dead output pipe, so its result was unobservable and it was terminated (its `schema-build` is an unconditional `bun run build`, so no dist state was inherited); (2) a retry under ambient env failed `pi-node-compat` on `embed-profile-e2e`'s timing/provider assertions while another session's gate held the box at load 11.7 — the same step passed in G6 at load 1.4 and the file passes standalone under both env shapes (3/0), so it is a load flake, not this branch's content; (3) with the embedding env stripped and `AGENTIC_WORKFLOW_GATE_JOBS=2` after that session's push drained, the hook ran `root-suite: exit 0 in 377s` and failed only `worktree-guard`, whose finding is foreign repo state no commit of this branch touches: `.worktrees/feat-823-fused-inline-review` (registered 20:56 by another live session, its tree clean) whose branch is merged into `origin/main`. Pushed with the hook's own documented hatch `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` — its contract is "record why", attribution is excluded from the hatch and the push-range identity check still ran — and the why is recorded here and on PR #888.
- **L3** — 2026-12-08, the owner's instruction, verbatim: "usa triage-issue con los hallazgos, el hallazgo 2 y 3 (creo que son el mismo error) ignoralo y tocará verificar los tests primero y luego push con --no-verify, ignora también todos los hallazgos de ceremonia" (English: triage the findings with triage-issue; ignore findings 2 and 3 as one error; verify the tests first, then push with --no-verify; also ignore all ceremony findings).
- **D6** — 2026-12-08, the owner's triage scope (authority `L3`): findings **2** (worktree-guard's STALE worktree) and **3** (the broken worktree pre-commit hook) are **ignored as one error** per the owner, and the **ceremony** findings **4** (skill-lint's node/bun runtime divergence), **5** (normative-drift's first-freeze-row pin) and **9** (`.serena/cache` absent) are **ignored** by owner order. Findings **1, 6, 7, 8** are triaged; their four verdicts (`postpone` ×2, `wontfix` ×2) land in `external-verify.md` §Triage with their rechecks — all four are base-identical or already decided under the stability rule, so `## Findings` gains no row, `unit-route` stays `close-out`, and the tests are verified before the `--no-verify` push the owner ordered.
- **P1** — 2026-12-08, the unit doc, both embedded ledgers, the triage block, the Fixes row and the projection · `366e9f056` (the row and doc land in the docs commit's parent).
- **P2** — 2026-12-08, the corpus alone, observed red · `3ce9b2027`.
- **P3** — 2026-12-08, the guard's runner, the bin as its CLI and the receipt's derivation · `3bf0edfdc`.
- **P4** — 2026-12-08, the fold's contract, the two inventory rows, the budgets and the unit's registration · `366e9f056`, `03ee1e39f` (the gate-inventory row and the numeric formula bases).
- **E11** — 2026-12-08, the correction batch for the receipt's A4/A5, RED-first: RED at `568186a05` — `bun test scripts/review-loop-discipline.test.mjs` · exit 1 · the new pin fails at line 337 against the uncorrected `FOLD_PROCESS.md`; GREEN at `4e42a4008` — same suite · exit 0. Force check: all three new pins fail against the base `FOLD_PROCESS.md` (`git show origin/main:skills/fold-findings/references/FOLD_PROCESS.md`, none matches), so none is vacuous. The batch: the clamp cell regained base's `all taken rows foldable, none replan-class` conjunct beside the checkpoint verdict, and step 5 now names the block the guard reads — append to the unit's **existing** `path-protection-records@1` block, creating it only when absent, because `parseRecords` reads the first block and a row in a second one never answers the checkpoint.
- **E12** — 2026-12-08, the surviving-mentions sweep after the batch, fixed: `docs/features/107-mechanization-inventory/INVENTORY.md` — FF13 `Six`→`Eight fields` (both copies), FF14's dropped `only`, FF15's freeze classes now name the path-guard fail, FF17 `11`→`12 boxes`, the section map's `six-field receipt`→`eight-field` and `11`→`12 closing boxes` · `0639dfffd`; `docs/fix/822-fold-audit-pr-continuation/sources.md` CLAIM-001 `six-field`→`eight-field` with its refs re-pointed `221,227,243`→`225,231,249` · `6ae0c39f6`. Left standing, with reasons: feature 30's snapshot (D5, A2), unit-lane's `11 closing boxes` row (its checklist reads 10 at base too — pre-existing, unrelated), `docs/workflow/MIGRATION.md`'s feature-30 route list (already missing #293's class at base), and the dated research-harness JSON (a past run's output, never edited). Re-verification of the batch: `review-loop-discipline` exit 0, `path-protection` 24/0, `normative-drift` 24/0, `repair-receipt` 16/0, `promise-coherence` 44/0, `skill-context`/`--documents`/`--routes` PASS (35/8/14), `docs-generate --check` PASS.

## Next

The external verdict landed: **VERIFIED**, 0 blockers, 5 advisories
(`external-verify.md`, head `9bcb23284`), and the owner ordered the correction
batch — A1/A4/A5 fixed (`568186a05`→`4e42a4008`, `0639dfffd`, `6ae0c39f6`),
A3 kept and A2 wontfix by decision (D5), re-verification green (E11/E12), the
full gate re-run at the batch head (G6). The branch is open as PR
[#888](https://github.com/gtrabanco/agentic-workflow/pull/888); the next step
is the owner's verdict on this batch.

## References

Issue [#880](https://github.com/gtrabanco/agentic-workflow/issues/880) · the
policy and guard this unit composes, feature 60
([#654](https://github.com/gtrabanco/agentic-workflow/issues/654),
[#60](https://github.com/gtrabanco/agentic-workflow/issues/60)) · the repair
receipt, [#698](https://github.com/gtrabanco/agentic-workflow/issues/698) · the
fold-audit continuation, [#822](https://github.com/gtrabanco/agentic-workflow/issues/822) ·
the reproducer's unit, [#859](https://github.com/gtrabanco/agentic-workflow/issues/859)
(`docs/features/859-cli-extension-registry/`).

## Branch

`fix/880-fold-path-protection-checkpoint`

## Depends on

none — independent.

## Regression scope

| Scenario | Verified by |
|---|---|
| The guard's CLI answers exactly what it answered before the extraction — stdout, stderr and exit code | the `mktemp -d` differential: base `a14c799e7` vs head over 11 scenarios (clean, post-freeze fail, pre-freeze justification, committed range, unknown base, missing `--unit`, bad phase, unknown argument, `--help`, out-of-root unit, non-git dir), all byte-identical (E3) |
| The engine's semantics are untouched by the extraction | `bun test packages/agentic-workflow/test/path-guard.engine.test.mjs` — 18/18 at base and at head (E4) |
| The 21 pre-existing root guard scenarios keep their assertions | `bun test scripts/path-protection.test.mjs` — 24/24 at head, the 21 originals unedited (E2) |
| The repair receipt's marker shape and every other route are unchanged | `bun test scripts/repair-receipt.test.mjs` — 16/16, the 12 originals unedited apart from the closed-set line the new route extends (E2), plus the `emit --dry-run` differential: exactly one added body line (E5) |
| `execute-phase`'s preflight keeps its own label meaning and its probe | `bun test scripts/pre-execution-quality.test.mjs` and the local gate's `pre-execution-quality` step (G1) |
| The projection and the roadmap agree with the unit doc | `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` and `… roadmap check docs/fix/880-fold-path-guard/SPEC.md` (E7) |
