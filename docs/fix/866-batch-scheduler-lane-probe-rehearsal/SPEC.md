---
type: fix
scope: medium
ac-hash: bc354b2b7ff2c12bede1006d4f2451ee80daa4c04f3809c9273b9aa8fa99346a
roadmap_summary: Issue [#866](https://github.com/gtrabanco/agentic-workflow/issues/866) (M): the batch scheduler rehearses every co-live pair of in-flight lane branches with headless `git merge-tree` and emits a `lane-probe` finding naming the partners, the conflicting paths and the recommended merge order; the same findings pass stops reporting a cycle for a wait that only sits behind an in-flight unit.
---

# fix/866-batch-scheduler-lane-probe-rehearsal

> One-line: between launch and merge the planner only warned about pairs it
> could see, never rehearsed the combined state — a headless `git merge-tree`
> over each co-live pair of live lane branches turns that gap into a
> `lane-probe` finding (findings only, read-only, deterministic), and the same
> pass no longer mistakes a transitive wait behind an in-flight unit for a
> cycle.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"deepseek-v4-flash","version":"deepseek-v4-flash"},"reasoning_effort":"high"}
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

`#866` — tracked issue in the project's forge:
[#866](https://github.com/gtrabanco/agentic-workflow/issues/866). The PR closes
it via `Closes #866`. Applied through the owner's local minimal-mode workflow
(`/aw-apply`): the planning ledgers are frozen in this folder at cut, no
`review-change`/`audit-pr`/fold cycle runs on this change, and the owner is the
external verifier. Unit home: `docs/fix/` (the roadmap fix row is
`866 | batch-scheduler-lane-probe-rehearsal`).

## Specs

**S1 — the order: apply the issue to this repository and open the PR.**
> Apply to this repository: issue #866 create the PR when finish

**S2 — the gap and the probe shape.**
> Between two lanes in flight, the planner can only warn (`file-overlap` findings name partner + paths, per #854's serialization pass) — but between **launch and merge** nothing rehearses the combined state. Today's live trio is the concrete caller of that gap: **855 × 859/863 share 11+ files** (the plan's own finding names a disjoint-surface claim while the branch diffs do overlap: `docs/ROADMAP.md`, `docs/workflow/CONFIG.md`, `packages/agentic-workflow-schema/src/config.ts`, …). … the same plumbing makes a zero-cost rehearsal here.
>
> 1. Every N minutes during an active wave, and always right before a merge: for each pair of live lanes (branch vs branch): `git merge-tree <common base> <a> <b>` and list conflicting paths; emit a **`lane-probe` finding** (a new additive entry in `BATCH_FINDING_CODES`, batch-plan@4 stays) naming partner issues + paths + the recommended merge order.

**S3 — findings only, offline-fail-closed, no model.**
> A finding output only: no side edits, no protected-ref writes, no LLM — pure git plumbing + the planner's existing findings printer; the probe runs with the same offline-fail-closed degradations the scheduler already declares.

**S4 — the current wave's merge-order policy recorded as data.**
> The current wave's merge-order policy is recorded as data the probe would have surfaced: **859 → 863 → 855** (N-1 lands first; 863's relay leg is nested under 859's worktree; 855 waits for the exports map 859 ships).

**S5 — read-only on the git side.**
> Read-only on the git side: `merge-tree` does not create working-tree state; no `commit` is touched.

**S6 — red-first, two commits, over fixture branches.**
> Red-first, two commits: the suite pinning the probe's finding emissions (x counting over fixture branches that genuinely conflict + one that doesn't) then the implementation with CI parity on the schema package.

**S7 — every co-live pair is reported, never silently skipped.**
> `runner batch-scheduler` reports every co-live pair of lanes' rehearsal result, including a "no rehearsal executed" degradation if the branch tips can't be resolved (fail-closed, non-silent).

**S8 — the vocabulary extension lands in both packages in the same PR.**
> The finding vocabulary extension lands in both the schema package and the crate module in the same PR (the vocabulary-residency rule rejects the one-sided fix).

**S9 — the ambient-degradation machinery.**
> The probe runs with the ambient-degradation machinery (e.g. `unavailable-git-rehearsal-<cause>`), never a silent skip.

**S10 — one measured cost row in the tier-cost ledger.**
> TIER_COST.md gains one measurement row per probe cost (it must stay under the 3-minute push-gate wall the unit-840 constraint plans, or it stays opt-in).

**S11 — the probe's gate row in the inventory.**
> GATE_INVENTORY.md gains the probe's gate row in the same PR (docs currency ships with the unit).

**S12 — transitive waits are not cycles (the second defect, same pass).**
> The existing scope is the scheduler’s findings pass over in-flight lanes. Before relying on its output for the release chain, cover a second defect in the same pass. At main 6b5cabd13 see `packages/agentic-workflow/src/batch-scheduler/index.mjs:1276–1359`. Using `runner batch-scheduler --no-state --json-only --issues-file <fixture>` with #1045 actually in flight and synthetic B waiting for #1045, C waiting for B produced `cycle: [C]` despite no back edge. Removing the in-flight prerequisite from the release simulation cleared the false cycle. Never implement by suppressing all cycles during active work.

**S13 — the red-first cycle corpus and the semantics it must preserve.**
> Red-first cases: linear wait, fan-in, long chain and a genuine B ↔ C loop, including mixed real loops and in-flight dependencies. Do not report a cycle from the wait alone. Preserve real cycle and downstream semantics and re-evaluate eligibility after the active work completes.

**S14 — verify against a simulated release graph.**
> Verify against a simulated release graph. A legitimate blocked tracker remains blocked, not runnable. Recheck file-overlap and blind-spot diagnostics independently. Preserve the original probe criteria above.

**S15 — the non-goals.**
> - Not a merge BOT: the probe emits findings; the owner merges per the recommendation.
> - Not protected-ref policy: never writes a branch, never runs merge --squash; rehearsal only.
> - No LLM, no model-in-loop: deterministic git plumbing only.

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

Frozen at the cut; `ac-hash:` in the frontmatter is this section's SHA-256
(heading and the next `## ` excluded). One criterion per requirement, each
naming the check that proves it.

- **AC1 (S1)** — the unit lands as conventional commits on
  `feat/866-speculative-merge-rehearsal` (tests before implementation) and the
  PR opens against `main` with `Closes #866`; `git log --oneline main..HEAD`
  lists only this unit's commits.
- **AC2 (S2)** — `buildBatchPlan` emits exactly one
  `code: "lane-probe"` finding per conflicting co-live pair, with `numbers` in
  ascending order naming both partner issues and a `detail` naming the
  conflicting paths plus the recommended merge order (`#<low> before #<high>`);
  `batch-plan@4` and its field set are unchanged.
- **AC3 (S3)** — the probe produces findings and degradations only: no branch,
  ref or commit is written, no model is consulted, and a failed read degrades in
  the plan instead of aborting it; the source still carries no session spawn,
  worktree creation or `git merge`/`commit` call.
- **AC4 (S4)** — the current wave's merge-order policy (`859 → 863 → 855`) is
  recorded as data in the unit doc's decision log and the finding's
  recommendation rule is the deterministic lower-issue-number-first direction
  (the planner's existing serialization direction).
- **AC5 (S5)** — after a rehearsal the scratch repository's working tree is
  clean (`git status --porcelain` empty) and `git for-each-ref` is byte-identical
  to the pre-rehearsal read: `merge-tree` leaves no working-tree state and
  touches no ref.
- **AC6 (S6)** — the new suite cases (conflicting fixture branches + one clean
  pair) land in their own commit observed failing before the implementation
  commit; the schema package build (`bun run build`) and its suite stay in CI
  parity (the suite is the schema package's own and the JSON Schema twin
  matches `BATCH_FINDING_CODES`).
- **AC7 (S7)** — every co-live pair yields one of three outcomes: a
  `lane-probe` finding (conflict), a clean pair result printed in the human
  summary, or a pair-named `unavailable-git-rehearsal-*` degradation — never an
  omission; the CLI narrows the pair set to the launched issues the plan itself
  reports.
- **AC8 (S8)** — `BATCH_FINDING_CODES` in
  `packages/agentic-workflow-schema/src/batch-plan.ts` and the finding enum in
  `batch-plan.schema.json` both carry `lane-probe`, the pinned vocabulary test
  names it, and the crate module produces it; `validateBatchPlan` accepts the
  code and still refuses an unknown one.
- **AC9 (S9)** — an unresolvable branch tip, a non-repository root and a
  failing `merge-tree` call each produce a declared
  `unavailable-git-rehearsal-<cause>` entry in `degraded[]` (the plan still
  validates and prints), and never a fabricated conflict or a silent skip.
- **AC10 (S10)** — `docs/workflow/TIER_COST.md` carries one `ATTRIBUTION`
  measurement row for the probe naming the command, the date, the measured
  per-call cost and the verdict against the 180 s push-gate wall; the ledger's
  reader still exits 0.
- **AC11 (S11)** — `docs/workflow/GATE_INVENTORY.md` carries the probe's gate
  row in the same PR (a `script` row pinned to the suite case token) and the
  prose-gate-inventory suite passes.
- **AC12 (S12)** — the reproducer no longer reports a cycle: with #1045 in
  flight, B waiting on #1045 and C waiting on B, `findings` carries no `cycle`,
  both waiters appear in `blocked[]` and neither is batched; a cycle is never
  suppressed globally during active work.
- **AC13 (S13)** — the red-first corpus covers linear wait, fan-in, long chain
  and a genuine B ↔ C loop, including mixed real loops and in-flight
  dependencies: none of the waits alone reports a cycle, every genuine loop and
  its downstream members still do, and eligibility re-evaluates after the
  active work completes (the former waiters batch in order).
- **AC14 (S14)** — on the simulated release graph a legitimate blocked tracker
  stays blocked and not runnable and the file-overlap and blind-spot
  diagnostics still fire independently of the in-flight wait.
- **AC15 (S15)** — no merge bot, no protected-ref write, no `merge --squash`,
  no LLM: the probe path only spawns the bounded `git` plumbing reads.

## Impact

- `packages/agentic-workflow/src/batch-scheduler/index.ts` — the cycle pass
  (`unresolvable`) learns to distinguish a wait that resolves once the in-flight
  unit lands (a transitive wait) from a genuine cycle; a new
  `collectLaneRehearsal` collector (git plumbing, like `collectLaunchEvidence`)
  rehearses every co-live pair with `git merge-tree --write-tree --name-only
  --no-messages`, `buildBatchPlan` turns conflict pairs into `lane-probe`
  findings and carries the collector's degradations, the CLI wires the
  collector after the launch evidence, and `printHumanSummary` prints one
  rehearsal line per pair.
- `packages/agentic-workflow-schema/src/batch-plan.ts` — `BATCH_FINDING_CODES`
  gains the additive `lane-probe` member; `batch-plan.schema.json`'s finding
  enum carries it; no field is added, so `batch-plan@4` stays.
- `packages/agentic-workflow-schema/test/batch-plan.test.ts` — the pinned
  vocabulary set names `lane-probe`.
- `packages/agentic-workflow-schema/test/batch-scheduler.test.ts` — the
  red-first corpus: the cycle matrix (linear wait, fan-in, long chain, genuine
  loop, mixed loop + in-flight, downstream, re-evaluation, diagnostics
  independence) and the rehearsal cases (conflicting fixture branches, clean
  pair, unresolvable tip, non-repository root, merge-tree failure, CLI
  read-only).
- `skills/batch-scheduler/references/PLAN.md` and `skills/batch-scheduler/SKILL.md`
  — the `lane-probe` finding, the `unavailable-git-rehearsal-<cause>`
  degradation family, the probe's standing constraint and the corrected cycle
  sentence; the context budgets re-measure and re-pin if the growth crosses a
  ceiling.
- `README.md`, `docs/workflow/SKILLS.md`, `packages/agentic-workflow/README.md`
  — the batch-scheduler narration carries the probe and the cycle rule.
- `docs/workflow/GATE_INVENTORY.md` — the probe's gate row.
- `docs/workflow/TIER_COST.md` — the probe's measurement row.
- `.changeset/866-batch-scheduler-lane-probe-rehearsal.md` — patch intent for
  `@gtrabanco/agentic-workflow` and `@gtrabanco/agentic-workflow-schema`.
- `docs/ROADMAP.md` / `docs/generated/units.md` — the unit row and projection
  through their writers/emitter.

## Surfaces

- packages/agentic-workflow
- packages/agentic-workflow-schema
- skills/batch-scheduler
- docs

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `runner batch-scheduler` CLI | collects the launch evidence, then the lane rehearsal over it, before `buildBatchPlan` | planned |
| `buildBatchPlan` (pure) | accepts the rehearsal result and emits `lane-probe` findings + the collector's degradations | planned |
| schema package `BATCH_FINDING_CODES` | additive `lane-probe` member, mirrored in `batch-plan.schema.json` | planned |
| `printHumanSummary` | one rehearsal line per co-live pair (clean or conflicting paths) | planned |

## Non-functional requirements

The charter names no standing requirements list for this slot; each row answers
the request and the repository's inviolable rules (IR1, IR6, IR9, IR12).

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| error states | unresolvable branch tip, non-repository root, failing `merge-tree` | covered — each degrades by name (`unavailable-git-rehearsal-*`), never a silent skip, never a fabricated conflict |
| observability | rehearsal result and degradations | covered — findings and `degraded[]` in the envelope, one human-summary line per pair |
| performance | the probe per run | covered — measured ~6.6 ms per `merge-tree` call over fixture branches; zero calls when fewer than two lanes are in flight |
| i18n-and-copy | committed artifacts | covered — English-only (IR9) |
| one-owner (IR1) | finding vocabulary | covered — the schema package owns `BATCH_FINDING_CODES`; the crate consumes and produces the member, never a second list |
| stderr-only (IR12) | CLI output | covered — the machine envelope and summary stay on stdout; degradations ride the envelope as before |

## Retirements

Nothing is retired: the change is additive (one finding code, one degradation
family, one collector) plus a corrected cycle predicate. No command, flag, field
or block line is removed; the superseded "every unbatched non-deferred issue is
a cycle" reading of `unresolvable` is replaced by the fixed predicate, and the
existing `cycle` finding keeps its code and detail.

## Non-goals

- Not a merge bot: the probe emits findings; the owner merges per the
  recommendation.
- Not protected-ref policy: never writes a branch, never runs `merge --squash`;
  rehearsal only.
- No LLM, no model-in-loop: deterministic git plumbing only.
- No new envelope field and no `batch-plan` version bump; no new CLI flag
  (the probe rides the existing `runner batch-scheduler` run).

## Risk tier

The tier is computed, never chosen:
`bun packages/agentic-workflow/bin/agentic-workflow.ts ceremony tier classify --paths packages/agentic-workflow-schema/src/batch-plan.ts,packages/agentic-workflow-schema/batch-plan.schema.json,packages/agentic-workflow-schema/test/batch-plan.test.ts,packages/agentic-workflow/src/batch-scheduler/index.ts,packages/agentic-workflow-schema/test/batch-scheduler.test.ts,skills/batch-scheduler/SKILL.md,skills/batch-scheduler/references/PLAN.md,docs/workflow/GATE_INVENTORY.md,docs/workflow/TIER_COST.md,docs/fix/866-batch-scheduler-lane-probe-rehearsal/SPEC.md,.changeset/866-batch-scheduler-lane-probe-rehearsal.md,README.md,docs/workflow/SKILLS.md,packages/agentic-workflow/README.md`
answered `standard`, `reason_kind: executable-content`, `signals: []`,
`task_size: {understood: true, contained_risk: contained, resumable_from_diff: true, ceremony: unit-doc, verification: gates}`.

- **Tier** — `standard` · **Task Size** — `understood + contained + resumable` (ceremony: unit-doc, verification: gates)
- **Named high-risk item** — none — not a high-tier unit

## Future

none — nothing deferred.

## Future cost

| Standing obligation | Who it binds |
|---|---|
| A co-live rehearsal result is reported per pair: conflict finding, clean result or pair-named degradation — never an omission | every future change to the rehearsal collector |
| The cycle pass distinguishes an in-flight wait (direct or transitive) from a genuine cycle; a cycle is never suppressed globally | every future change to `assignBatches` / `unresolvable` |
| The finding vocabulary stays owned by the schema package; the crate consumes and produces the member, never a second list | every future batch finding-code addition |
| A new git read in the planner is bounded plumbing with a declared `unavailable-*` degradation | every future planner git read |

## Applicable tests

- `packages/agentic-workflow-schema/test/batch-scheduler.test.ts` — the cycle
  corpus, the fixture-branch rehearsal cases and the CLI case.
- `packages/agentic-workflow-schema/test/batch-plan.test.ts` — the closed
  finding vocabulary and the JSON Schema twin.
- `packages/agentic-workflow/test/prose-gate-inventory.test.ts` — the gate
  inventory row.

## Known pre-existing issues

- `git merge-tree --write-tree` (the parseable plumbing form) requires git
  2.38+; the three-argument form the issue names prints a localized textual
  diff. The probe resolves branch tips with `rev-parse` first and treats an
  unexpected `merge-tree` exit as a declared degradation, so an older git
  degrades by name instead of misreading a failure as a conflict. Does not
  affect the change: the repository pins no git floor, and the degradation path
  is pinned by the suite.

## Tasks

- P1 — Cut this unit doc with its frozen planning ledgers, acceptance criteria and computed risk tier (validator: `bun packages/agentic-workflow/bin/agentic-workflow.ts phase-lint docs/fix/866-batch-scheduler-lane-probe-rehearsal/SPEC.md` prints `verdict PASS`)
  (Implements: S1)
  - Relevant files: docs/fix/866-batch-scheduler-lane-probe-rehearsal/SPEC.md, docs/fix/866-batch-scheduler-lane-probe-rehearsal/planning-evidence.md, docs/fix/866-batch-scheduler-lane-probe-rehearsal/planning-obligations.md
- P2 — Land the RED corpus alone in one commit and observe it fail: the cycle matrix (linear wait, fan-in, long chain, genuine B↔C loop, mixed loop with in-flight, downstream, re-evaluation, diagnostics independence), the fixture-branch rehearsal cases (conflicting pair, clean pair, unresolvable tip, non-repository root, merge-tree failure, CLI read-only) and the schema vocabulary pin (validator: `bun test packages/agentic-workflow-schema/test/batch-scheduler.test.ts packages/agentic-workflow-schema/test/batch-plan.test.ts` exits 1 naming the new cases)
  (Implements: S6, S13)
  - Relevant files: packages/agentic-workflow-schema/test/batch-scheduler.test.ts, packages/agentic-workflow-schema/test/batch-plan.test.ts
- P3 — Extend the finding vocabulary in the schema package (`BATCH_FINDING_CODES`, the JSON Schema finding enum, the pinned vocabulary test) and produce the member from the crate module (validator: `bun test packages/agentic-workflow-schema/test/batch-plan.test.ts` exits 0)
  (Implements: S7, S8)
  - Relevant files: packages/agentic-workflow-schema/src/batch-plan.ts, packages/agentic-workflow-schema/batch-plan.schema.json, packages/agentic-workflow-schema/test/batch-plan.test.ts, packages/agentic-workflow/src/batch-scheduler/index.ts
- P4 — Fix the cycle pass: a wait that resolves once the in-flight unit lands (direct and transitive) is deferred, never reported as a cycle, while a genuine loop and its downstream stay reported and eligibility re-evaluates after the active work completes (validator: `bun test packages/agentic-workflow-schema/test/batch-scheduler.test.ts` exits 0 and the pre-existing `S7`/`B4` cycle cases stay green)
  (Implements: S12, S13, S14)
  - Relevant files: packages/agentic-workflow/src/batch-scheduler/index.ts
- P5 — Implement the lane-probe rehearsal: the git-plumbing collector over co-live lane branches, the pure finding emission and degradation wiring in `buildBatchPlan`, the human-summary lines and the CLI wiring (validator: `bun test packages/agentic-workflow-schema/test/batch-scheduler.test.ts` exits 0 and the clean-pair case emits no `lane-probe` finding)
  (Implements: S2, S3, S5, S7, S9, S15)
  - Relevant files: packages/agentic-workflow/src/batch-scheduler/index.ts
- P6 — Ship the documentation currency and state surfaces: PLAN.md, SKILL.md, README.md, docs/workflow/SKILLS.md, packages/agentic-workflow/README.md, the GATE_INVENTORY gate row, the TIER_COST measurement row and the changeset (validator: `bun test packages/agentic-workflow/test/prose-gate-inventory.test.ts packages/agentic-workflow/test/check-skill-context.test.ts` exits 0)
  (Implements: S4, S10, S11)
  - Relevant files: skills/batch-scheduler/references/PLAN.md, skills/batch-scheduler/SKILL.md, README.md, docs/workflow/SKILLS.md, packages/agentic-workflow/README.md, docs/workflow/GATE_INVENTORY.md, docs/workflow/TIER_COST.md, .changeset/866-batch-scheduler-lane-probe-rehearsal.md, docs/workflow/SKILL_CONTEXT_BUDGETS.json
- P7 — Record the evidence lines, flip every obligation to `verified`, write the journal fragment, settle the roadmap row through its writer, regenerate the docs projection, run the deterministic gate and open the PR with `Closes #866` (validator: `bun scripts/local-gate.ts --skip-network --jobs 2` prints PASS)
  (Implements: S1)
  - Relevant files: docs/fix/866-batch-scheduler-lane-probe-rehearsal/SPEC.md, docs/fix/866-batch-scheduler-lane-probe-rehearsal/planning-obligations.md, docs/ROADMAP.md, docs/generated/units.md

The link grammar (`task-spec-link@1`): every task bullet names the requirements
it delivers on its own `(Implements: …)` line, and `phase-lint` refuses a bullet
with no link, a link to an undeclared id, and a base requirement no bullet
implements.

```text
task-spec-link@1
kind | shape | what it orders
link | (Implements: S<n>, S<m>, …) | the requirements this task delivers; metadata, never task text
```

The citation-closure grammar (`citation-closure@1`): the two cells the closed
citation set adds beside the link grammar. A scaffold task cites its planned
consumer on its own `(Planned consumer: <surface, surface…>)` line; every named
surface resolves against the unit folder's `decisions.md` `residual-promise@1`
rows, and an unresolved or quarantined one refuses the plan by name. A
criterion no task serves records its skip on the requirement line as
`(skip: <reason>)`; the reason must be present — a reasoned skip closes the
`spec-unlinked` refusal, an empty reason refuses (`spec-skip-unreasoned`).

```text
citation-closure@1
kind | shape | what it orders
planned-consumer-cell | (Planned consumer: <surface, surface…>) | a scaffold task's citation; the named surfaces resolve against the unit folder's decisions.md residual-promise@1 rows, and an unresolved or quarantined surface refuses by name
requirement-skip-marker | (skip: <reason>) | a criterion served by no task records its skip; the reason must be present — a reasoned skip closes the refusal, an empty reason refuses
```

### Planning evidence

This is an M/L unit: the planning-evidences ledger is the separate file
[`planning-evidence.md`](planning-evidence.md) beside this document, never both.

### Obligations

This is an M/L unit: the obligations ledger is the separate file
[`planning-obligations.md`](planning-obligations.md) beside this document, never
both.

## Triaged steps

> Local-minimal apply route (owner-ordered, `## Log` L2): plan → implement →
> evidence → docs, with the owner as the external verifier.

```text
TRIAGE — 866-batch-scheduler-lane-probe-rehearsal (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
Route: local-minimal (owner-ordered /aw-apply) — the owner is the external verifier
```

## Findings

No OPEN row: this unit runs the owner's local inline apply workflow (no
`review-change`, no `audit-pr`); the owner is the external verifier.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-21, the operator's order, verbatim:
  ```
  Apply to this repository: issue #866 create the PR when finish
  ```
- **L2** — 2026-12-21, the operator's governing workflow for this application: the local, unpublished `/aw-apply` procedure (verbatim intent resolution, red-first corpus, fixtures before the real tree, frozen planning ledgers, findings only, the owner is the external verifier).
- **D1** — 2026-12-21, decision recorded before any target-surface byte: `local-minimal` route — the computed risk tier is `standard` (`executable-content`, no escalating signals), the owner ordered the local apply, no `review-change`/`audit-pr`/fold cycle runs.
- **D2** — 2026-12-21, the probe's recommended merge order is deterministic: the lower-numbered issue merges first (the same direction the planner's `file-overlap` serialization pass already uses — the higher-numbered member waits, so a newly filed issue never displaces a published row, #854 D2). Recorded wave policy the probe would surface: **859 → 863 → 855** (S4).
- **E1** — 2026-12-21, baseline at cut (`main` `7bafdc887`): `bun test packages/agentic-workflow-schema/test/batch-scheduler.test.ts packages/agentic-workflow-schema/test/batch-plan.test.ts` · exit 0 · 146 pass / 0 fail; reproducer on a `mktemp -d` scratch repo with 1045 in flight, 201 blockedBy 1045 and 202 blockedBy 201: `bun packages/agentic-workflow/bin/agentic-workflow.ts batch-scheduler --root <scratch> --no-state --json-only --issues-file <fixture>` · exit 0 · `findings: [{code: "cycle", numbers: [202]}]` despite no back edge.
- **P1** — 2026-12-21, unit doc cut with its frozen planning ledgers, acceptance criteria and computed risk tier (`standard`, `executable-content`): `phase-lint` PASS (7/7), `unit-doc validate` `{"ok": true, "violations": []}` · `ff28d8ef9`.
- **P2** — 2026-12-21, RED corpus landed alone in `b6ef22175`: 8 cycle cases (linear wait, fan-in, long chain, genuine loop, mixed loop with in-flight, downstream, re-evaluation, diagnostics independence), 6 lane-probe cases (LP1–LP6) and the schema vocabulary pin.
- **E2** — 2026-12-21, RED run at `b6ef22175` with the base implementation restored (worktree temp swap, restored after): `bun test packages/agentic-workflow-schema/test/batch-scheduler.test.ts packages/agentic-workflow-schema/test/batch-plan.test.ts` · exit 1 · 149 pass / 12 fail — the 12: `batch-plan: the closed vocabularies are exactly the published sets`, `batch-plan: the lane-probe finding is additive in the validator and the projection (#866)`, `cycle: a linear wait behind an in-flight unit is blocked, never a cycle`, `cycle: fan-in waits behind an in-flight unit are never a cycle`, `cycle: a long chain behind an in-flight unit is never a cycle`, `cycle: file-overlap and blind-spot diagnostics stay independent of the in-flight wait`, and LP1–LP6 (O5, O1, O2, O4, O6–O9).
- **P3** — 2026-12-21, `BATCH_FINDING_CODES` += `lane-probe` in the schema package with its JSON Schema twin and the pinned vocabulary test · `6e9801ab1`.
- **E3** — 2026-12-21, `bun test packages/agentic-workflow-schema/test/batch-plan.test.ts` · exit 0 · 27 pass / 0 fail; `bun run --cwd packages/agentic-workflow-schema build` · exit 0 (O10).
- **P4** — 2026-12-21, the cycle pass distinguishes a wait behind an in-flight unit (direct and transitive) from a genuine loop · `9a94b9572`.
- **E4** — 2026-12-21, `bun test packages/agentic-workflow-schema/test/batch-scheduler.test.ts` after P4 · exit 0 · all 8 cycle cases green plus the pre-existing `S7`/`B4`/`B5` cases (O1–O4).
- **P5** — 2026-12-21, the lane-probe rehearsal: `collectLaneRehearsal` (headless `git merge-tree --write-tree --name-only --no-messages` over the co-live live branches, tips resolved with `rev-parse` first), the pure `lane-probe` finding emission and degradation wiring in `buildBatchPlan`, the human-summary rehearsal lines and the CLI wiring · `8092016e6`.
- **E5** — 2026-12-21, GREEN at `8092016e6`: `bun test packages/agentic-workflow-schema/test/batch-scheduler.test.ts packages/agentic-workflow-schema/test/batch-plan.test.ts` · exit 0 · 161 pass / 0 fail; `bun test test` in `packages/agentic-workflow-schema` · exit 0 · 1262 pass / 0 fail; `bun run --cwd packages/agentic-workflow typecheck` · exit 0; `bun run --cwd packages/agentic-workflow-schema build` · exit 0 (O6–O11).
- **E6** — 2026-12-21, differential against a `git archive main` copy in `/tmp` (removed after): the plain two-issue fixture (no co-live pair, no in-flight wait) prints byte-identical stdout/stderr and exit 0; the transitive-wait fixture's only stdout delta is the removed `cycle` finding and `summary.findings` 1 → 0; the conflicting co-live fixture's only delta is the added `lane-probe` finding and `summary.findings` 1 → 2; `--infer-surfaces 201` byte-identical (exit 0) and `--bogus` byte-identical (exit 2) (O11, regression scope).
- **P6** — 2026-12-21, documentation currency and state surfaces: `skills/batch-scheduler/references/PLAN.md`, `skills/batch-scheduler/SKILL.md`, `README.md`, `docs/workflow/SKILLS.md`, `packages/agentic-workflow/README.md`, the `docs/workflow/GATE_INVENTORY.md` gate row (`lane-probe-rehearsal`), the `docs/workflow/TIER_COST.md` probe-cost measurement row, the context-budget re-pins and the changeset · `b3783dc15`.
- **E7** — 2026-12-21, documentation validators at `b3783dc15`: `bun packages/agentic-workflow/bin/agentic-workflow.ts skill-context` · exit 0 · `PASS context budgets: 40 skills`; `skill-context --documents` · exit 0 · `PASS context documents: 9 budgeted documents`; `bun test packages/agentic-workflow/test/prose-gate-inventory.test.ts` · exit 0 · 22 pass / 0 fail; `bun test packages/agentic-workflow/test/check-skill-context.test.ts` · exit 0 · 1 pass / 0 fail; `bun scripts/tier-cost.ts read --ledger docs/workflow/TIER_COST.md` · exit 0; `bun scripts/lint-changeset.ts .changeset/866-batch-scheduler-lane-probe-rehearsal.md` · exit 0 · `ok`; `bun packages/agentic-workflow/bin/agentic-workflow.ts promise-coherence` · exit 0 · `verdict PASS` · 67 checked / 28 skipped; `rg -c 'lane-probe'` matched each of `batch-plan.ts`, `batch-plan.schema.json`, `batch-plan.test.ts`, `index.ts`; `rg -n 'merge --\|pr merge\|commit\\(\|fetch\\(' packages/agentic-workflow/src/batch-scheduler/index.ts` · exit 1 (no match) (O11–O14).
- **E8** — 2026-12-21, review-surface re-verification for the `docs/workflow/GATE_INVENTORY.md` row (S11): `runner dimension-regression --base 7bafdc887` (run as `bun packages/agentic-workflow/bin/agentic-workflow.ts dimension-regression --base 7bafdc887`) · base 22 dimensions, head 22 dimensions, 1 changed review surface (`docs/workflow/GATE_INVENTORY.md`), no dimension dropped — the only refusal was the missing run entry this line records.
- **P7** — 2026-12-21, state surfaces: `runner docs-generate` regenerated `docs/generated/units.md` and the roadmap summary · `22acfdd39`; the changeset also declares `@gtrabanco/pi-agentic-workflow` (the version-parity gate requires it for the changed `skills/` content) · `87df3d29d`; obligations O1–O14 flipped to `verified` · `8e70d6a5b`.
- **G1** — 2026-12-21, `bun scripts/local-gate.ts --skip-network --jobs 2` at `87df3d29d` · exit 0 · `local-gate: PASS — 17 step(s) in 535s` (the 180 s wall was exceeded by the full run: 535 s, `crate-suite-bun` 348 s — the note the gate prints beside its verdict).
- **P7b** — 2026-12-21, the branch pushed as `feat/866-speculative-merge-rehearsal` (the pre-push offline gate · exit 0 · `local-gate: PASS — 20 step(s) in 340s`), PR [#1095](https://github.com/gtrabanco/agentic-workflow/pull/1095) opened with `Closes #866`, and the roadmap fix row settled through `ceremony roadmap row-upsert --slug 866-batch-scheduler-lane-probe-rehearsal --status "done · [#1095](https://github.com/gtrabanco/agentic-workflow/pull/1095)" --expect b0983ef4…`.
- **R2** — 2026-12-21, review (close-out, cycle 1, whole-branch diff against main, coordinator session; the external verify at `96b4c34af` was VERIFIED with 0 blockers — `external-verify.md` is its carrier). Verdict `REVIEW-PASS` · 0 material findings, 0 report-notes, two close-out currency defects found and repaired in-pass with no OPEN row: (1) the pasted triage block had gone stale against the served re-derivation (no `Budget:` line, an older `Skipped:` wording) and `unit-lineage --stage close` answered BLOCKED — repaired by re-pasting the served block verbatim, never by editing the lineage reader; (2) the O11 obligation row carried the unescaped regex pipes of the no-merge-call pin inside its validator cell (on this write a 9-column table row parsed as 13; the same defect sat in E7's own cell) — repaired with escaped `\|`, validator semantics byte-identical. Re-run at the close-out head: `scaffold-contract authoring` → `ACCEPTANCE MATCH` (ACs byte-identical to the frozen `ac-hash:`), the vocabulary and read-only spot checks reproduced (`rg -c '"lane-probe"'` ≥ 1 in all four published carriers; the no-merge-call `rg` still exits 1), the suites re-run (161 pass / 0 fail), and the doc validators re-run green (`skill-context` 40 skills, `--documents` 9, `prose-gate-inventory` 22/0, `tier-cost read` ok, `lint-changeset` ok, `promise-coherence` 67/28 PASS, `phase-lint` PASS, `docs-generate --check` PASS). Skipped axes: design / a11y / SEO / brand — no UI, no public web surface and no product copy in the diff; `review-debt` n/a (no findings to transform). Topology per the recorded standard tier (`ceremony review topology`): fused-inline, isolated `review-verify` — the isolated run-yourself surface is the receipt stage's own full-gate producer run (G2), re-run whole after the passthrough degraded the first envelope.
- **E9** — 2026-12-21, close-out re-verification at `88b52a68`: `runner memory probe` · exit 0 · `MEMORY PROBE — degraded` (`session-ambiguity` answered `failed:doctor-error` — 2 ambiguous-active-runtime-sessions findings and 20 foreign sync targets; host-side session bookkeeping, not a store outage — recorded once, worked past); `unit-doc 866-batch-scheduler-lane-probe-rehearsal validate` · `{"ok": true, "violations": []}`; `unit-lineage --unit 866-batch-scheduler-lane-probe-rehearsal --stage close` after the R2 paste repair · `LINEAGE OK — lane-era (triage block re-derives) · obligations closed (15)`; `retention-debt --json` · row `eligible`, trim candidate `external-verify.md` only (offered at close, not applied).
- **G2** — 2026-12-21, close-out receipt stage — the full local gate run as the producer (`runner gate-receipt run`, the `scripts/local-gate.ts` `--json` handshake, all steps — no `--only`, no `--skip-network`, no `--` passthrough: the 859/1052 precedent that any passthrough marks the receipt degraded and a degraded receipt is never merge evidence) executed at this carrier's final tree — its `provenance.head_sha` and `manifest.digest` name the exact head and bytes it signed, and `gate-receipt verify` answers `current` at the settle head (`local-gate: PASS — 21 step(s) in 426s`, envelope verdict `pass`, 21 checks passed / 0 failed / 0 skipped; the envelope rides gitignored at `.agentic-workflow/gate/gate-receipt.json`) · exit 0
- **D4** — 2026-12-21, corpus-delta carrier compaction (`corpus-deltas/README.md` § Base compaction, the count trigger the carrier owns): the merge of `main` (`7e832bf9`) left the carrier expecting `findings 1163` where the tree measures `1169` — the `20261221-719-nan-default-embed-fold-1` delta (−12, main lineage, `953e09661872`) and this unit's carrier fold delta `20261221-866-...-fold-1` (−20, branch lineage, `e782e15fd`) both price the same six folded-but-unremoved `719` rows (F1–F5, F7); once both `after` commits are ancestors of the merge, the sweep realizes both and subtracts those six twice. Re-priced per commit: branch parent `64a32fbe` measured 1194 (PASS), branch parent − the 25 merge-resolved rows = 1169 measured. No delta can declare the reconciliation (a delta's own before/after leg must equal the measured movement between two commits, and no such interval exists), so the contract's one sanctioned mutation applies: base re-frozen at `bdcbf2c` with the scanner's measured counts (findings 1169 · reviewMarks 248 — at-or-after every absorbed event, verified over all 34 delta `after`s), the 34 delta files absorbed and deleted (`corpus-deltas/deltas/` now empty), `bun scripts/corpus-delta-check.ts --check` exit 0 (`expectation 1169 · reviewMarks 248 = measured`). The threshold was crossed independently (34 > 24 files). Upstream follow-up owed: the sweep's realized-delta walk double-subtracts overlapping fold events across a merged DAG — file an issue naming both deltas.

## Review verdict

Cycle 1, close-out review of the whole-branch diff against main (the external verify at `96b4c34af` had already answered VERIFIED, 0 blockers — `external-verify.md`). Per the recorded standard tier's topology (`ceremony review topology 866-batch-scheduler-lane-probe-rehearsal`: fused-inline, isolated `review-verify`), the applicable finder axes ran in the coordinator session; the isolated run-yourself surface is the receipt stage's full-gate producer run (G2). The two close-out currency repairs (the served triage block re-pasted; the O11/E7 validator cells' regex pipes escaped, semantics byte-identical) are the block's one report-note; their full record is R2's body above. Skipped axes: design / a11y / SEO / brand — no UI, no public web surface, no product copy; `review-debt` n/a (no findings to transform).

```text
REVIEW-VERDICT: PASS
- Findings: 0 material, 1 report-notes
- Evidence reproduced: yes
- AC integrity: unchanged from triage
```

Reproduction of the block's lines (outside the fixed block — the grammar owns its four lines only): the batch-scheduler/batch-plan suites re-run (161 pass / 0 fail), the four-carrier `lane-probe` count and the no-merge-call pin reproduced, the doc validators re-run green, `scaffold-contract authoring` re-derived `ACCEPTANCE MATCH`; skipped axes design / a11y / SEO / brand — no UI, no public web surface, no product copy; `review-debt` n/a (no findings to transform).

## Next

Owner external verification of PR [#1095](https://github.com/gtrabanco/agentic-workflow/pull/1095)
(`Closes #866`): the unit doc, the two frozen ledgers and the evidence lines
in `## Log` are the verification record.

## References

- Issue [#866](https://github.com/gtrabanco/agentic-workflow/issues/866) — `Closes #866`.
- `docs/ROADMAP.md` fix row `866 | batch-scheduler-lane-probe-rehearsal`.
- Issue #854 (the `file-overlap` serialization pass whose direction the merge-order rule follows) and #865 (the cohesion split that reads the same `fileClaims`).

## Branch

`feat/866-speculative-merge-rehearsal`

## Depends on

none (#1045 landed at `c5c998327`).

## Regression scope

| Scenario | Verification |
|---|---|
| a genuine blocked-by loop is still a `cycle` finding and its members stay unbatched, with downstream members reported | `packages/agentic-workflow-schema/test/batch-scheduler.test.ts` cases `S7: a cyclic blocker wait is a finding and the cycle members are excluded from batches`, `cycle: a genuine loop is still reported`, `cycle: downstream of a genuine cycle is still reported` |
| an in-flight blocker stays `blocked[]` with the `(open, unit in flight)` reason and is never batched | the suite's `B4: an in-flight blocker is blocked, never a cyclic wait` case (unchanged) |
| a soft dep on an in-flight unit stays non-orphaned and non-gating | the suite's `B5` case (unchanged) |
| the closed `batch-plan@4` envelope, its field inventory and `validateBatchPlan` behavior are unchanged apart from the additive `lane-probe` code | `packages/agentic-workflow-schema/test/batch-plan.test.ts` and the suite's parity/envelope cases |
| file-overlap serialization and `blind-spot` findings are untouched by the cycle change | the suite's `W1`–`W8`, `F5` and `cycle: file-overlap and blind-spot findings stay independent of the in-flight wait` cases |
| the planner stays spawn-free outside its bounded git plumbing and makes no network call beyond `gh` | the suite's `S9: the script contains no session spawn, worktree creation or unit launch` case |
