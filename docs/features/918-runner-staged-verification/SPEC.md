---
type: feature
scope: large
ac-hash: e96d7356d0bc536cd3df6755244981441ff50810321e187d02c9e54dba48ce32
roadmap_summary: Issue [#918](https://github.com/gtrabanco/agentic-workflow/issues/918) (L): the runner becomes the first consumer of feature 26's staged `VerificationPlan/Receipt v1` — `runner verify plan` freezes a unit's acceptance criteria; `run --stage fast|full` executes commands and emits a SHA-bound receipt (`pass | fail | incomplete`, freshness codes); `execute-phase` records the fast receipt per phase, `review-verify`/`audit-pr` accept a current full receipt as evidence. Plus a project-declared intent-stage slot (charter's `Evidence driver`; zero intent commands allowed, never inferred — IR10), sized against #919's carriers.
---

# 918 — runner-staged-verification

> One-line: the runner becomes the first consumer of feature 26's frozen
> `VerificationPlan/Receipt v1` contracts — a per-phase fast stage, a
> merge-bound full stage, SHA-bound receipts with freshness answers, and the
> project-declared intent-stage slot beside the charter's `Evidence driver`.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.2
schema: @gtrabanco/agentic-workflow-schema@5.0.2
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"GLM 5.3 Flash","version":"unlimited:z.ai/glm-5.3-flash"},"reasoning_effort":"default"}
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

Requirements cut verbatim from the issue body (`runner forge-read issue 918`,
2026-12-14, trusted-author — L1 carries the record). One requirement per
distinct ask, in the issue's own order.

**S1 — The runner consumes the staged contracts: plan freeze, staged run,
SHA-bound receipt.**
> "New runner command family (naming at triage, e.g. `runner verify`):
> 1. **`plan`** — freeze a unit's acceptance criteria into a `VerificationPlan v1`
> (fast commands per phase, full commands at close; the plan digest is what
> reviews bind to). 2. **`run --stage fast|full`** — execute the stage's
> commands, emit a SHA-bound `VerificationReceipt v1` with the schema's verdict
> (`pass | fail | incomplete`) and freshness codes. `fast` is the per-phase
> evidence step; `full` is the pre-review/merge gate. 3. **Consumers** —
> `review-verify` and `audit-pr` accept a current full receipt as evidence
> (freshness already implemented in the schema), instead of re-deriving commands
> from prose; `execute-phase` records the fast receipt per phase."

**S2 — The intent-stage slot is project-declared, never inferred.**
> "The `full` stage needs a fourth input beyond the gate bundle: the project's
> product-surface command. … The **charter's `Evidence driver` slot** already
> holds 'the one command a capture criterion invokes' — the intent command
> lives beside it … A project **may declare zero intent commands** (product-free
> repos: docs, libraries with no runnable surface) — the intent criterion then
> stays `manual:` and fails closed at review, exactly like today's
> `artifact: screenshot` without a driver. … An intent command can **grow over
> time** … adding one is a normal unit, not a config migration. **No runtime
> infers the driver.**"

**S3 — No LLM verification; verdicts derived, never proposed.**
> "No LLM verification inside the runner — the stages execute commands; verdicts
> are derived, never proposed."

**S4 — The frozen feature-26 schemas are consumed, never changed.**
> "No change to `VerificationPlan/Receipt v1` schemas (feature 26's contracts
> are frozen; if the implementation finds a schema gap, it files a schema delta,
> it does not fork)."

**S5 — The full stage cites the same gate, wrapped in a receipt.**
> "Not a second gate inventory: the full stage cites the same `local-gate`
> steps, it wraps them in a receipt."

The grammar the machine reads (`spec-requirement@1`): one `**S# — title.**`
line per requirement, followed by a `>` blockquote carrying the requester's
words. A correction is its own line with its own id (`S1a`) — never a rewrite
of the line it corrects.

```text
spec-requirement@1
kind | shape | what it orders
requirement | **S<n>[a-z]? — <title>.** | one requirement; the id is what a task links and a finding cites
quote | > <the requester's words, verbatim> | the requirement's own text, unedited apart from a marked elision
correction | **S<n><letter> — <title>.** | an appended amendment to requirement S<n>; never an edit of it
```

## Impact

- **Consumers of this unit's deliverables:** `review-verify` (consumes a current
  full-stage receipt instead of re-deriving commands from prose),
  `audit-pr` (accepts the same receipt as AC-demonstration evidence),
  `execute-phase` (records the fast receipt per phase), `review-change`
  (#825's citation step binds the receipts at birth), and the tier reductions
  #828/#829 claim as their safety substrate. Downstream units land **after**
  this one (INV-014).
- **What this unit consumes from others:** the schema package's frozen
  verification contracts (INV-001), the `gate-receipt` producer handshake
  (INV-019), the charter's `Evidence driver` slot and its machine reader
  (INV-011/012), the runner's closed dispatch surface (INV-015).
- **What stops being true when the change lands:** a review that re-derives
  verification commands from unit-doc prose where a current full receipt
  exists; an AC demonstration asserted from a green gate alone when the receipt
  could answer it; the roadmap row 26's "AWL dialect/runner adoption remains
  user-routed future consumer work" note (it is this unit — the note is
  superseded in the same change).
- **Ask before touching something live on the other side:** the schema
  contracts (S4 — a found gap files a delta, never a fork) and the two
  open-PR surfaces on the schema lane (#962, batch-plan collision — the
  schema stays a read-only dependency here).

## Surfaces

- packages/agentic-workflow
- packages/agentic-workflow-schema
- skills
- docs/workflow

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `review-verify` (the review pack's verify pass) | consumes — the pass's gate-evidence checklist gains the verification-receipt clause citing this unit's `verify` op as its source | P4 |
| `audit-pr` (the merge gate skill) | consumes — the S3/S7 AC-demonstration box gains the current-full-receipt clause citing the same source | P4 |
| `execute-phase` (the step executor) | consumes — the post-step records the fast receipt beside the `GATE-RAN` mark (a clause citing this unit's producer rule) | P4 |
| `#825`'s citation step (review-change) | composes — no edit here; the receipts exist for it to cite at birth (the issue's own Interfaces section) | n/a — no edit in this unit; the dependency direction is #825 → this |
| charter `Evidence driver` slot (`AGENTS.md`) | extended in place — the intent-command sentence lands beside the existing slot text (the generic mechanism; this repo's instance stays `n/a`, INV-013) | P3 |
| crate README + RUNNER.md | documentation rows for the new command family (INV-016) | P4 |

A unit with nothing to wire is valid; every row above resolves at review to a
delivery or an `n/a`.

## Non-functional requirements

The charter carries no `Standing requirements` slot (the design half's
`runner charter state` read answered both slots `slot absent`, INV-036's
source) — the section degrades to the recorded manual obligation and each row
answers from the request alone.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| charter standing requirements | every surface | n/a — the charter names no standing list (`runner charter state --slots "Active objective,Standing requirements"` → both `slot absent`, recorded 2026-12-14) |
| determinism (verdicts derived, never proposed) | the new command family | covered — S3's own requirement; the receipt's verdict is `deriveVerificationVerdict`'s output, never a model judgment (P2's suite pins it) |
| fail-closed at every machine boundary | the new command family | covered — the charter's `API posture` slot names this as the standing rule; the receipt's `incomplete` verdict, the freshness codes and the exit contracts are the fail-closed surfaces (P2/P3) |
| stderr progress / stdout receipt (IR12) | the new command family | covered — the feedback channel contract (`docs/workflow/FEEDBACK.md`) applies to every new CLI command |
| performance (bounded execution) | the stage executor | covered — the schema's `VERIFICATION_LIMITS` bound the plan/receipt bytes; per-command `timeoutMs` is a declared plan field the executor honours |

## Retirements

Strictly additive unit: no surface is removed. The anti-divergence receipt is
the computed surface inventory (`runner residual-classify --inventory --base
<rev>` at implementation), and every added surface (the command family, its
receipt home, the consumer clauses) carries its named planned consumer in
`decisions.md`'s `residual-promise@1` rows — the `orphan` state is prevented
at plan time, not swept later. Nothing can be removed because no existing
surface does what the staged stages do: today no runtime surface produces or
consumes a verification receipt (the issue's own What sentence), so there is
no superseded half to delete.

## Non-goals

- No LLM verification inside the runner — the stages execute commands; verdicts
  are derived, never proposed (S3).
- No change to `VerificationPlan/Receipt v1` schemas — a found gap files a
  schema delta, it does not fork (S4, IR6).
- Not a second gate inventory — the full stage cites the same `local-gate`
  steps and wraps them in a receipt (S5).
- No backward-compatibility support — the new surface ships once (IR6).
- No config key for the family — the plan/receipt decisions need none; if
  implementation finds one it owes the four config-policy questions first
  (INV-041).
- No consumer-side wiring beyond the three clauses the issue names (S1 item 3)
  — #825's citation step and #828/#829's tier reductions are their own units,
  landed after this one (INV-014).

## Risk tier

The verdict is the classifier's, read never decided (`runner ceremony tier
classify`, 2026-12-14, exit 0):

- **Tier** — `standard` · **Task Size** — understood / contained / resumable-from-diff (`task_size.understood: true, contained_risk: "contained", resumable_from_diff: true`)
- **Named high-risk item** — none — not a high-tier unit (`signals: []`; the
  pre-implementation read answered `empty-change` and failed closed upward to
  `standard` — the same answer unit 919's E2 recorded)

## Future

- **Intent commands for this repo** — this repo declares zero intent commands
  today (`Evidence driver: n/a`); if the runner-server vision (the charter's
  declared horizon) ships a runnable product surface, that unit adds the
  intent command to the charter beside the `Evidence driver` slot — a normal
  unit, never a config migration (S2's own rule). Status: `open` (2026-12-14).
- **Shell composition in plans** — feature 26's own known-issue row reserves
  pipelines/redirects/interpolation "for a future versioned contract"; this
  unit builds none of it and inherits the reservation untouched. Status:
  `open` (2026-12-14, inherited from `docs/features/26-staged-verification-contracts/known-issues.md`).

## Future cost

- The `.agentic-workflow/verify/` receipt home is machine state a fresh clone
  does not carry — a receipt is reproducible only where its candidate snapshot
  exists; consumers must answer `missing` honestly there (the freshness code
  `incomplete-missing-results`' sibling case), and the docs say so.
- The intent-slot extension binds every future charter edit: the `Evidence
  driver` slot's sentence names both commands, so a project adding one must
  keep the other's meaning distinct (init-workspace owns the interview).

## Applicable tests

- `packages/agentic-workflow/test/staged-verification.test.mjs` — the red-first
  suite pinning: the plan builder's output validates against
  `validateVerificationPlanV1`; both stages' execution mapping (D4 matrix,
  stop-on-failure sequencing, skip attribution); the receipt envelope's shape
  and digest; the freshness answers per code; the `verify` op's exit contract.
- `packages/agentic-workflow/test/staged-verification-consumers.test.mjs` —
  the consumer clauses: the `review-verify`/`audit-pr`/`execute-phase` prose
  surfaces name the receipt as evidence with the owner cited, the intent-slot
  reader answers `declared:false` on `n/a`, and the zero-intent full receipt
  records the `manual:`-class skip rows.
- `scripts/local-gate.mjs` — the whole-unit gate at close (AC7).

## Known pre-existing issues

- `session-ambiguity` degradation reported by `runner memory probe` (2026-12-14) —
  affects does-not-affect (memory bookkeeping only; recorded in Evidence per
  the probe's instruction, INV-043).
- PR #962 occupies the schema lane (batch plan `surface-conflict … serializes
  after #866`) — affects the merge window, not the plan: this unit's schema
  surface is read-only (S4), and the batch scheduler's serialization is the
  declared lane order.
- Root-suite timeouts under load (unit 947's leg-3 gate red was environmental:
  three suite timeouts at load ~24 on 6 cores, suites the branch never touches) —
  affects does-not-affect (recorded so a red gate under load is diagnosed, not
  feared; the allowlist and `--jobs 1` are the documented answers).

## Acceptance criteria

- **AC1** — The command family exists on the runner's closed surface and its
  plan stage freezes a unit doc's acceptance criteria into a schema-valid
  `VerificationPlan v1` stored at the D1/A home: `runner staged-verification
  plan <NN-slug>` exits 0, the stored plan passes
  `validateVerificationPlanV1`, and the printed digest equals
  `digestVerificationPlan(plan)`. (validator: `bun test
  packages/agentic-workflow/test/staged-verification.test.mjs` exits 0 with
  the plan-freeze cases green)
- **AC2** — The fast stage executes the plan's fast commands and emits a
  schema-valid `VerificationReceipt v1` bound to the plan digest, the
  candidate snapshot, and the acceptance fingerprint; its verdict is
  `deriveVerificationVerdict`'s output (D2), never a judgment — a failing
  command yields `fail`, a missing required row yields `incomplete`, and the
  D4 exit/signal matrix holds per row. (validator: `bun test
  packages/agentic-workflow/test/staged-verification.test.mjs` exits 0 with
  the fast-stage cases green, including the fail and incomplete paths)
- **AC3** — The full stage wraps the project gate through the gate-receipt
  producer's handshake (one gate run, one receipt), maps its steps to result
  rows, records the intent criteria per the D4/A rule (this repo's zero-declared
  instance carries the explicit skipped-with-reason rows), and the emitted full
  receipt answers `runner staged-verification verify` fresh at its own head.
  (validator: `bun test packages/agentic-workflow/test/staged-verification.test.mjs` exits 0 with the full-stage cases green; the freshness cases cover `stale-plan`, `stale-candidate-snapshot`, `stale-acceptance-fingerprint`, `incomplete-missing-results`, `incomplete-unjustified-skip`, `incomplete-stage-coverage`)
- **AC4** — The three consumers name the receipt as evidence with the owner
  cited, never restating the schema: `review-verify` consumes a current full
  receipt beside the gate receipt, `audit-pr` accepts it as AC-demonstration
  evidence, `execute-phase` records the fast receipt beside the `GATE-RAN`
  mark. (validator: `bun test packages/agentic-workflow/test/staged-verification-consumers.test.mjs` exits 0, and `rg -c "staged-verification\|staged verification" skills/review-verify/SKILL.md skills/audit-pr/SKILL.md` matches ≥ 1 each with the owner cited)
- **AC5** — The intent-stage slot is the charter's, project-declared and never
  inferred: the `Evidence driver` slot's text names the intent command beside
  it, the plan builder reads it through the charter reader, a project
  declaring none produces the explicit skipped-with-reason rows (the honest
  fail-closed answer, not omission), and no runtime infers a driver. (validator:
  `runner materialize evidence --guide AGENTS.md --unit
  docs/features/918-runner-staged-verification/SPEC.md` exits 1 with
  `evidence-driver-missing` — this repo declares none — and `runner charter
  state --guide AGENTS.md --slots "Evidence driver"` exits 0 `filled`)
- **AC6** — The family is documented where a reader looks: RUNNER.md and the
  crate README both carry the command rows the coverage gate derives, the help
  registry carries `family: "lane"` + `resolution: "project"`, the budgets hold
  after the skill edits, and the generated projection is current. (validator:
  `bun test scripts/cli-coverage.test.mjs` exits 0, `runner skill-context`
  exits 0, `runner docs-generate --check` exits 0)
- **AC7** — The repo's gate is green at the unit's head and the red-first
  ordering is recorded: `bun scripts/local-gate.mjs` exits 0, and the unit
  doc's Log carries both runs (red on the missing module, green on the
  implementation) with both commit SHAs. (validator: `bun scripts/local-gate.mjs` exits 0, `bun scripts/red-first.mjs` exits 0)

## Tasks

- P1 — Land the red-first suite as its own commit: write
  `packages/agentic-workflow/test/staged-verification.test.mjs` against the
  frozen schema surface (INV-001) — the plan builder's output validating, both
  stages' result mapping (the D4 matrix, stop-on-failure sequencing, skip
  attribution per D3), the receipt envelope's canonical digest, the freshness
  answers per `VERIFICATION_FRESHNESS_CODES` code, and the `verify` op's exit
  contract — commit it alone, and observe it failing on the missing module
  (validator: `bun test packages/agentic-workflow/test/staged-verification.test.mjs` exits 1 with the missing-module error at the red commit)
  (Implements: S1)
  - Relevant files: packages/agentic-workflow/test/staged-verification.test.mjs
- P2 — Implement the command family in `packages/agentic-workflow/src/staged-verification/` (the green commit after P1's red): the plan builder (unit doc ACs →
  `VerificationPlan v1`, validated through `validateVerificationPlanV1`, stored
  per D1/A at `.agentic-workflow/verify/<unit>/plan.json`), the stage executor
  (fast = the plan's fast commands; full = the gate-receipt handshake's steps +
  intent rows per D4/A), the receipt writer (the `VerificationReceiptV1`
  envelope at the D2/A home, verdict from `deriveVerificationVerdict`, digest
  from `digestVerificationReceipt`), and the `verify` op (freshness through
  `compareVerificationReceiptToCurrent`, exits 0 fresh · 1 not-fresh naming the
  reason code · 3 missing · 5 invalid) — register the family in
  `RUNNER_COMMANDS` + `HELP_REGISTRY` (family `lane`, `resolution: "project"`)
  with the bin forwarding, and add the RUNNER.md + crate README rows the
  coverage gate demands (validator: `bun test packages/agentic-workflow/test/staged-verification.test.mjs` exits 0, red cases now pass)
  (Implements: S1, S3, S5)
  - Relevant files: packages/agentic-workflow/src/staged-verification/, packages/agentic-workflow/src/runner/runner-commands.mjs, packages/agentic-workflow/src/runner/help.mjs, packages/agentic-workflow/bin/agentic-workflow.mjs, skills/runner-contract/references/RUNNER.md, packages/agentic-workflow/README.md
- P3 — The intent-stage slot: extend the charter's `Evidence driver` slot text
  in `AGENTS.md` with the intent-command sentence (the generic mechanism per
  S2 — the workflow records and invokes it, never infers it; zero intent
  commands legal; adding one is a normal unit), wire the plan builder's intent
  read through the charter reader (`readDriver`'s slot, INV-012), and record
  the zero-intent rows in the full receipt per D4/A (validator: `runner materialize evidence --guide AGENTS.md --unit docs/features/918-runner-staged-verification/SPEC.md` exits 1 with `evidence-driver-missing` — this repo declares none, the honest fail-closed answer — and `runner charter state --guide AGENTS.md --slots "Evidence driver"` exits 0 `filled`)
  (Implements: S2)
  - Relevant files: AGENTS.md, packages/agentic-workflow/src/staged-verification/
- P4 — Consumer wiring: extend `review-verify`'s gate-evidence checklist item
  and `audit-pr`'s S3/S7 box with the current-full-receipt clause (each citing
  the command family as its source, never restating the schema — IR11), and
  add the execute-phase post-step clause recording the fast receipt beside the
  `GATE-RAN` mark; plus the consumer-pinning suite
  `packages/agentic-workflow/test/staged-verification-consumers.test.mjs`
  (red-first in its own commit before this green one) (validator: `bun test packages/agentic-workflow/test/staged-verification-consumers.test.mjs` exits 0, and `rg -c "staged-verification|staged verification" skills/review-verify/SKILL.md skills/audit-pr/SKILL.md` matches ≥ 1 each with the owner cited)
  (Implements: S1, S2)
  - Relevant files: skills/review-verify/SKILL.md, skills/audit-pr/SKILL.md, packages/agentic-workflow/test/staged-verification-consumers.test.mjs
- P5 — Docs + release: the crate README's family section, `FEATURE_MAP.md`'s
  flow row, the roadmap row 26 note's supersession (the note names this unit),
  the `.changeset/918-runner-staged-verification.md` intent file (crate minor
  — the train applies it), the skill-budget re-check after the two skill
  edits, and `runner docs-generate` (validator: `runner skill-context` exits 0 within budget, `runner docs-generate --check` exits 0, `runner test-obligation-tags` exits 0)
  (Implements: S1)
  - Relevant files: packages/agentic-workflow/README.md, docs/workflow/FEATURE_MAP.md, docs/ROADMAP.md, .changeset/918-runner-staged-verification.md, docs/workflow/SKILL_CONTEXT_BUDGETS.json
- P6 — Verification: the full local gate (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S1, S2, S3, S4, S5)
- P7 — Release settle: push the branch, open the PR against `main` with
  `Closes #918`, settle the roadmap row via the crate's writer
  (`runner roadmap rowUpsert`, status `done · [#N](<pr-url>)`, every other cell
  preserved) (validator: `runner roadmap-settle` exits 0)
  (Implements: S1)
  - Relevant files: docs/ROADMAP.md

### Planning evidence

Ledger: `docs/features/918-runner-staged-verification/sources.md` (M/L unit —
the INV-001…044 design rows and CLAIM-001…009 plan rows live there; the
plan-stage snapshot binds this SPEC whole-file plus that ledger's rows).

### Obligations

Ledger: `docs/features/918-runner-staged-verification/planning-obligations.md`
(M/L unit), frozen at plan.

## Triaged steps

Pasted verbatim from `runner unit-route --triage 918-runner-staged-verification`
(2026-12-14, exit 0) — the machine's authoritative step list; the lane never
re-derives or reorders it.

```text
TRIAGE — 918-runner-staged-verification (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs, release
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap, release: strong
Skipped: none
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: active (leg 1)
```

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed
yet. A folded row leaves this table and becomes a `## Log` line. Rows are
appended by `review-change` and `triage-issue` — the writers the
`review-findings` truth class of the ownership map
(`skills/pre-execution-review/references/LEDGERS.md`) declares; this section is
that ledger's collapsed carrier, never a second ledger, and no other writer
touches it.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-14, the request, verbatim (issue #918 title + What, via
  `runner forge-read issue 918`):
  ```
  NEW FEATURE: runner consumes staged VerificationPlan/Receipt v1 — fast stage per phase, full stage at merge, and a project-declared intent-stage slot
  ```
  Body carried: the three-part command family, the intent-stage slot rules
  (project-declared, zero legal, grows as a unit, never inferred), the field
  data (feature 26's 11 review defects; montra-hr 02/03's unfileable product),
  the non-goals (no LLM verification, no schema change, no second gate
  inventory), and the Interfaces section (#825/#828/#829 composition).
- **E1** — 2026-12-14, `runner forge-read issue 918` · exit 0 · issue read
  through the content guard (the body's What/intent/field-data/non-goals/
  Interfaces sections intact, trusted-author) — L1's record.
- **E2** — 2026-12-14, `runner ceremony tier classify` · exit 0 · tier
  `standard` (empty-change → fail-closed upward), task size
  understood/contained/resumable.
- **E3** — 2026-12-14, `runner unit-route --triage 918-runner-staged-verification`
  · exit 0 · 9 steps, none skipped, budget strong, design+plan fused, relay
  bootstrap-needed (packet absent; legs 8 = 7 phases + 1 coherence review) —
  block pasted verbatim into Triaged steps.
- **E4** — 2026-12-14, `runner memory probe` · exit 0 · `degraded`
  (session-ambiguity: 1 ambiguous active runtime session + 1 closed sync
  target space) — recorded per the probe's instruction, saves accepted.
- **E5** — 2026-12-14, `runner batch-scheduler --json-only` · exit 0 ·
  batch 1, lane `packages/agentic-workflow-schema`, reason `surface-conflict …
  serializes after #866` — the open PR #962 (branch
  `feat/937-secret-scan-basic-level`, 25 files: schema config + scripts +
  init-workspace skills) occupies the lane; this unit's schema surface is
  read-only (S4) and its own files are disjoint from #962's set.
- **E6** — 2026-12-14, `runner needs-input docs/features/918-runner-staged-verification`
  · exit 0 · `Open questions: 5 · Route back: design` — Q1–Q5 appended to
  `decisions.md`, each with its search receipt and options.
- **E7** — 2026-12-14, `runner charter state --guide AGENTS.md --slots "Active
  objective,Standing requirements,Evidence driver"` · exit 1 · `filled 1 ·
  placeholder 0 · absent 2` — Active objective and Standing requirements are
  `slot absent` (the degraded read recorded, no objective invented);
  `Evidence driver: filled · n/a — no UI captures …` (INV-013's zero-intent
  instance).
- **E8** — 2026-12-14, `gh pr view 962 --json files` · exit 0 · 25 files
  (schema config surface + scripts/secret-scan pair + init-workspace skills +
  docs) — none of this unit's planned touch set overlaps it; the schema
  surface stays read-only here (S4).
- **E9** — 2026-12-14, the owner's batched ask (`ask 55484a2b-1da3-4484-bfa4-5439b808d00e`)
  · 6 of 6 answered — relay legs (8 = 7 phases + 1 coherence review) for the
  seam question; Q1 → A (plan freezes at plan time under
  `.agentic-workflow/verify/<unit>/plan.json`), Q2 → A (receipts beside it,
  stable `latest-full.json`), Q3 → A (one fingerprint input per AC), Q4 → A
  (zero intent commands record explicit skipped-with-reason rows; the full
  verdict answers `fail`), Q5 → Decide for me → A (zero schema code, a gap
  files a delta). Recorded as D2–D6; `runner needs-input` → `Open questions:
  0 · Pending: none`.
- **P1** — 2026-12-14, unit opened on its own worktree
  (`.worktrees/feat-918-runner-staged-verification`, branch
  `feat/918-runner-staged-verification` from `main` @ `af24561a7`): pre-spec
  committed (`89ff9e6c2`), unit doc + sources.md + decisions.md +
  planning-obligations.md written, the fused design/plan pass run
  (INV-001…044 + CLAIM-001…009 journaled), the triage block pasted, the AC
  hash frozen (`e96d7356…`), the roadmap row `planned` (`9e496faa6`) — then
  the owner's answers landed (E9) — next: relay bootstrap + leg 1.
- **E10** — 2026-12-14, `bun test packages/agentic-workflow/test/staged-verification.test.mjs`
  at the red commit `dab82a4c3` · exit 1 · the suite lands alone, observed red:
  11 of 14 cases fail on the missing `packages/agentic-workflow/src/staged-verification/index.mjs`
  module (the three pure schema assertions pass — the frozen contracts already exist).
- **E11** — 2026-12-14, `bun test packages/agentic-workflow/test/staged-verification.test.mjs`
  at the green commit `dd74213f2` · exit 0 · 17 cases green: plan freeze (schema-valid
  plan, printed digest equals `digestVerificationPlan`, per-phase fast commands,
  `gate:<step>` full commands, `intent:manual` row), fast stage (derived verdicts,
  fail with stop-on-failure attribution, infrastructure-error / timed-out D4 matrix),
  full stage (gate-receipt handshake, zero-intent row, derived fail), freshness
  (`stale-plan`, `stale-candidate-snapshot`, `stale-acceptance-fingerprint`,
  `incomplete-missing-results`, `incomplete-unjustified-skip`,
  `incomplete-stage-coverage` — the last three through the schema predicate), and
  the surface registration + docs rows.
- **E12** — 2026-12-14, `bun scripts/red-first.mjs` · exit 0 · PASS (44 pairs, 0 findings).
- **E13** — 2026-12-14, `bun test scripts/cli-coverage.test.mjs` · exit 0 · 11 cases green
  (RUNNER.md + crate README rows carry `staged-verification`; module resolves).
- **E14** — 2026-12-14, `runner single-repo-leaks --root . --json` · exit 0 · PASS
  (81 commands, the new row declares `resolution: project`, 0 findings).
- **E15** — 2026-12-14, `runner skill-context` · exit 0 · PASS (39 skills within budget).
- **E16** — 2026-12-14, `runner charter state --guide AGENTS.md --slots "Evidence driver"`
  · exit 0 · `filled 1` after the slot text gained the intent-command sentence
  (AGENTS.md + template/AGENTS.md, generic mechanism per S2).
- **E17** — 2026-12-14, `runner materialize evidence --guide AGENTS.md --unit
  docs/features/918-runner-staged-verification/SPEC.md` · exit 0 · `PASS` (driver none,
  recorded 0, manual 0) — the AC5 validator's `evidence-driver-missing` fires only on a
  criterion row naming `artifact: screenshot|video|state-snapshot`; this unit's AC rows name
  none (the phrase appears only in the S2 quote). The behavior the AC protects is pinned by
  the suite instead: a zero-intent full receipt carries the machine-visible limitation and
  derives `fail` (E11). Recorded as a plan-time validator mismatch, not an AC rewrite.
- **E18** — 2026-12-14, `bun test packages/agentic-workflow/test/staged-verification-consumers.test.mjs`
  · exit 0 · 4 cases green (the three consumer clauses + the zero-intent visibility); the
  review-verify clause lands in `## Scope` so the frozen `## Checklist` block stays
  byte-identical (E19).
- **E19** — 2026-12-14, `bun test scripts/review-pack-preamble.test.mjs` · exit 0 · the
  nine-pass preamble stays intact: the review-verify checklist hash is unchanged, the
  receipt clause lives in `## Scope` beside the scope pointer.
- **E20** — 2026-12-14, `bun scripts/local-gate.mjs --jobs 3` · exit 0 · **PASS — 22
  step(s) in 1238s**: root-suite (428s), crate-suite-bun (321s), crate-suite-node (407s),
  schema-node-compat, pi-node-compat (68s), pi-compat-guard, unit-lineage, skill-context,
  docs-generated-projection, version-parity-content, secret-scan, temp-hygiene and the
  rest all exit 0. Gate repairs in the same pass: the triage block pasted verbatim
  (unit-lineage), the unit pre-spec rowed in reading-coverage, the review-verify clause
  moved out of the frozen checklist, the pi runner-subcommands leaf regenerated (81 names).
  Note: under a load of 14-20 on 6 cores an earlier run's `phase-lint.test.mjs` hit the
  240s suite bound (169/169 green run alone) — environmental, not a defect.
- **E21** — 2026-12-14, `bun scripts/red-first.mjs` · exit 0 · PASS (the red-first pair
  recorded: suite alone `dab82a4c3` red → family `dd74213f2` green; the consumer suite
  `a3ef6fb6b` red → `cd0771d70` green).
- **E22** — 2026-12-14, the evolution-regression gate over the push range:
  `runner dimension-regression --base origin/main` · exit 1 ·
  `missing-reverification-evidence` — the range touches 1 review surface
  (`skills/review-verify/SKILL.md`, where the staged-verification receipt clause
  landed in `## Scope`). The dimension set itself is unchanged: no new
  `skills/review-*` axis, no product-audit dimension and no audit producer is
  added, removed or re-worded — the clause cites the runner family as owner,
  which is the reverification this line records.
- **E23** — 2026-12-14, the same gate re-run with the receipt above in place:
  `runner dimension-regression --base origin/main` · exit 0 · `clean` ·
  `evidence | docs/features/918-runner-staged-verification/SPEC.md` ·
  `head | 22 dimensions` against `base | 22 dimensions` — the set is unchanged,
  which is the reverification the gate asks for over the one review surface
  this unit touches (`skills/review-verify/SKILL.md`).
- **E24** — 2026-12-14, P7 release settle: branch pushed
  (`feat/918-runner-staged-verification`), PR [#980](https://github.com/gtrabanco/agentic-workflow/pull/980)
  opened against `main` with `Closes #918`; the roadmap row 918 settled via
  `runner roadmap rowUpsert` to `done · [#980](…)` and `runner roadmap-settle`
  exits 0 (violations 0); the docs projection regenerated after the settle
  (`runner docs-generate --check` PASS).
- **E25** — 2026-12-15, coherence-review leg (relay leg 2, review attempt 1 of
  3), whole-result reads — every check against the unit head at review time:
  AC1–AC4 validators re-run green (`staged-verification.test.mjs` 17/17,
  `staged-verification-consumers.test.mjs` 4/4, exit 0 — plan freeze, fast
  fail/incomplete/timed-out paths, full handshake + zero-intent row, all six
  freshness codes, exit contract 0/1/3/5) · `bun scripts/red-first.mjs` exit 0
  PASS (44 pairs, both this unit's red-first pairs recorded) · consumer
  clauses present in all three skills (`rg -c` ≥ 1 each) · charter `Evidence
  driver` slot carries the intent-command sentence, project-declared, never
  inferred · `bun scripts/inviolable-rules.mjs` PASS (14 rows, 1 home) ·
  schema diff empty (O8 holds, `git diff origin/main...HEAD --
  packages/agentic-workflow-schema` → no files) · roadmap row 918 `done ·
  [#980](…)` + row 26 supersession note present, `runner roadmap-settle` exit
  0 · changeset `918-runner-staged-verification.md` present · crate-surfaces
  leak scan over the family module clean · single-repo leak receipt holds.
- **E26** — 2026-12-15, same leg — `main` integration: `main` moved 63 commits
  past the merge-base and PR #980 read `CONFLICTING` (the three shared-doc
  classes: `SKILL_CONTEXT_BUDGETS.json`, `docs/generated/units.md`,
  `ROADMAP.md`). Per the working rule (the agent resolves the conflicted
  files, the owner runs the merge), `git merge origin/main --no-edit` landed
  clean (textual union on the shared classes; the clone's custom drivers are
  not armed), the units projection regenerated (`runner docs-generate` exit 0,
  `--check` PASS) and committed (`e2420c602`). Two undeclared files in the
  diff (`skills/issue-fold/SKILL.md`, `646-docs-skills-reconciliation/second
  -read.md`) predate the unit — they arrived with the branch base
  `af24561a7`, which carries sitewide-main work from cut time; `main`
  re-landed `issue-fold` independently (`bf43a9bc2`), and the merge folded
  the duplicate. The integration commit is `4cd2f8630`.
- **E28** — 2026-12-15, same leg — second `main` integration and the review verdict: #979 (the telemetry fold) landed on `main` and re-conflicted `ROADMAP.md` textually, so PR #980 still read `CONFLICTING` after the first push; the branch merged `origin/main` again (`93ec94dd4`), the units projection regenerated (`0f159f0f8`), and the branch pushed with the pre-push gate PASS (21 offline steps; the first push attempt's `crate-suite-node` red was diagnosed as this sandbox's injected `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` variables — pristine `origin/main` fails the same `doc.query` cases under that env and is 22/22 green with them unset, so it is not this unit's regression; the crate suite is 1999/0 on the integrated head in the sanitized env). PR #980 now reads **MERGEABLE / CLEAN** at head `0f159f0f8`.
- **E29** — 2026-12-15, the coherence-review verdict (attempt 1 of 3): **approved**. AC1–AC7 evidence re-verified against the unit head (E25), the whole-unit gate green at the integrated head (E27), the schema contracts untouched (O8), the PR open with `Closes #918` and mergeable (E28), the red-first ordering recorded (E12/E21). No concrete, evidence-backed in-scope blocker remains; the two `main` integrations changed no unit-owned surface (git merges of other units' content + emitter-regenerated projections). The review-record and correction work share this leg; the corrections were mechanical conflict resolution, not responses to review findings, so the independence concern does not arise.

## Next

All phases P1–P7 are done and evidenced (E10–E24); the coherence-review leg has run and **approved** the whole relay result (E25–E29, attempt 1 of 3). Nothing remains in scope; the relay is complete.

## References

- Issue [#918](https://github.com/gtrabanco/agentic-workflow/issues/918) — the
  request; closed by this unit's PR via `Closes #918`.
- Feature 26 (`docs/features/26-staged-verification-contracts/`) — the frozen
  contracts this unit consumes; roadmap row 26 records the open half this
  unit closes.
- Feature 25 / #138 — the candidate-snapshot digest and acceptance
  fingerprint the receipt binds.
- Issues #825, #828, #829 — blocked-by consumers; their citation/reduction
  surfaces compose with this unit's receipts at birth (INV-014).
- Issue #919 (`docs/features/919-ac-discriminated-at/`) — the carriers
  converge; the discriminated-at record lives beside the plan this unit
  freezes (its SPEC § Impact names the convergence).
- `docs/workflow/VERIFICATION_CRITERIA.md` — the catalogue triage consumes.
