---
type: fix
scope: medium
roadmap_summary: Issue [#842](https://github.com/gtrabanco/agentic-workflow/issues/842) (audit-pr on PR #821, unit 816, 2026-12-04) — the obligations verdict was coded and invoked in exactly one place (audit-pr), so a lane finished its plan step with zero ledgers and paid the failure as a late audit blocker. This unit gives the coded verdict its producer-time and push-time invocation points, unifies the relay's second reader, and adds the pi guard that forces the same explicitness at write time.
---

# fix/842-obligations-verdict-late-fire

> Fix specification — one single unit document. The obligations-ledger rule is fully
> coded (`classifyObligations` refuses an absent ledger, an empty one, and every row
> that is not `verified` or an evidenced `n/a`) and its single invocation point was
> the `unit-lineage` CLI that only `audit-pr` consumes. This unit makes the verdict
> run when the ceremony piece is due — at plan close and at push — collapses the
> relay's divergent reader into that one implementation, and adds the pi guard that
> answers at write time with the reason and the repair command.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi-coding-agent","reasoning_effort":"default"}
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

`#842` — tracked issue in the project's forge. The PR closes it via `Closes #842`
in the body.

## Specs

**S1 — Apply issue #842 to this repository.**
> Apply to this repository: issue #842

**S2 — Plan close resolves a ledger home with at least one row, and the
design-stage / passive / settled documents are never checked.**
> **Plan close** — a doc that carries the plan outputs (`## Tasks` +
> `## Triaged steps`) must resolve a ledger home with ≥1 row; silence fails,
> and a single `n/a: <reason>` row is a full pass (the "no obligations" answer
> is an explicit row, never an absent section). Design-stage docs (no Tasks),
> passive-tier units (no unit doc) and settled units never see the check.

**S3 — Push verifies the branch's unit lineage in the offline gate.**
> **Push** — the branch's unit lineage is verified in the offline gate, so the
> defect is caught at push instead of at merge.

**S4 — The pi guard forces the same explicitness at write time over unit-doc
writes that carry plan outputs with no ledger home.**
> **Pi** — the package forces the same explicitness at write time instead of
> citing it: a guard in the existing `GUARD_NAMES` / `GUARD_MODES`
> (`allow|deny|ask`) family over unit-doc writes that carry plan outputs with
> no ledger home, answering with the reason and the exact repair command.

**S5 — One reader, one verdict: the relay imports the `unit-lineage`
implementation instead of diverging.**
> One reader, one verdict: the relay's `obligationsOf`
> (`packages/agentic-workflow/src/relay/Packet.mjs:524`) imports the
> `unit-lineage` implementation instead of diverging — today it reads only
> `planning-obligations.md` (`:527` throws when the file is missing) and can
> never pass an embedded-home unit (794's shape), so one rule already has two
> behaviours.

**S6 — T1: the verdict gains `--stage plan|close`.**
> **T1 — one reader, two stages.** `Packet.obligationsOf` imports
> `readObligations`/`classifyObligations` (fixing the embedded-home divergence),
> and the verdict gains `--stage plan|close`: `plan` accepts `planned` rows and
> a single evidenced `n/a` row, refuses absent/empty/blank; `close` keeps
> today's semantics.

**S7 — T2: the two deterministic chokepoints, the inventory row, and
`audit-pr` unchanged.**
> **T2 — the two deterministic chokepoints.** `unit-doc validate` (or the
> chosen plan-stage op) fails when plan outputs are present and no ledger home
> resolves; `local-gate` gains a lineage step over the branch's unit;
> `GATE_INVENTORY` gains the missing row; `audit-pr` keeps consuming the same
> op unchanged.

**S8 — T3: extend `GUARD_NAMES` with the ceremony guard, defaulting so a
design-stage write never fires.**
> **T3 — the pi guard.** Extend `GUARD_NAMES` (schema-published vocabulary +
> the four config-policy questions) with the ceremony guard over
> `docs/features/<unit>` writes that carry plan outputs with no ledger home,
> defaulting so design-stage writes never fire — obligation only when the
> piece is due, exactly matching the ceremony-reduction line of the current
> batch (gate bundle decides, LLM ceremony retires to citation).

## Acceptance criteria

One observable criterion per requirement. `AC-S<n>` is the anchor a review reads
per criterion; the issue's own `AC1`–`AC6` are cited where they are the same
statement.

- **AC-S1** — issue #842's three tasks (`T1`, `T2`, `T3`) land in this repository
  with no follow-up issue and no deferred row. Proven by: every obligation row in
  `planning-obligations.md` at `verified`, and `git log --oneline main..HEAD`
  naming the T1/T2/T3 commits.
- **AC-S2** (issue `AC3`) — a plan-done fixture (`## Tasks` with a `P<n>` bullet +
  a pasted `## Triaged steps` block, no ledger home) fails `unit-doc validate`
  naming the repair route; the same doc with either ledger home passes; a
  design-stage doc (Headings present, no plan outputs) is not checked at all.
  Proven by: `bun test scripts/obligations-invocation.test.mjs` exits 0.
- **AC-S3** (issue `AC4`) — `local-gate --list` carries a lineage step, the step is
  offline and not test-gated, and it verifies the branch's unit at the `plan`
  stage. Proven by: `bun test scripts/local-gate.test.mjs` exits 0 and the pinned
  id lists in `scripts/release-workflows.test.mjs`.
- **AC-S4** (issue `AC5`) — the guard's name is in the published `GUARD_NAMES`
  vocabulary, its `guard.<name>.mode` is honoured, and a design-stage write never
  triggers it. Proven by: the schema and pi package suites (`bun run test` in each),
  `bun test scripts/config-guards-doc.test.mjs` exits 0.
- **AC-S5** (issue `AC1`) — `runner relay obligations` passes an embedded-ledger
  unit and `Packet.mjs` carries no second obligations reader.
  Proven by: `bun test packages/agentic-workflow/test/relay-packet.test.mjs`
  exits 0.
- **AC-S6** (issue `AC2`) — `plan` passes `planned` rows and a single evidenced
  `n/a` row and refuses absent / zero-row / blank ledgers; `close` refuses any row
  that is not `verified` or evidenced `n/a`. Proven by:
  `bun test scripts/lane-era-lineage.test.mjs` exits 0.
- **AC-S7** — `GATE_INVENTORY.md` carries the gate's row and its validator
  resolves it. Proven by: `bun packages/agentic-workflow/bin/agentic-workflow.mjs
  prose-gate-inventory` exits 0, and the `## Log` records `audit-pr`'s gate
  document still naming `runner unit-lineage` with no `--stage` (the `close`
  default).
- **AC-S8** — no LLM/ceremony piece is added anywhere: the change adds one
  deterministic gate step, one producer-time check and one write-time guard, and
  `local-gate`'s step count moves by exactly one. Proven by: the pinned step-id
  lists and the absence of any new skill or ceremony-profile piece in the diff.

## Impact

What the fix touches beyond its own lines:

- **`unit-lineage`'s callers.** `packages/agentic-workflow/bin/agentic-workflow.mjs` (the `unit-lineage`
  dispatch), `scripts/unit-lineage.mjs` (the repo shim), `packages/agentic-workflow/src/runner/help.mjs` (the flag
  list), and the `unit-lineage` row in
  `skills/runner-contract/references/RUNNER.md` plus the crate README's row. The
  close stage stays the default, so `audit-pr`'s recipe — which passes no
  `--stage` — keeps today's semantics.
- **The relay's obligations block.** `Packet.obligationsOf` is consumed by
  `scripts/relay-packet.mjs` and `agentic-workflow relay obligations`; the printed
  block (`RELAY-OBLIGATIONS — <slug>` … `verdict:`) and both exit codes are
  preserved literally, because `skills/unit-lane/references/RELAY.md` names them.
- **`unit-doc validate`'s receipt.** The op printed `{ ok, violations }` and always
  exited 0. It now exits 1 on a violation. `create`/`setSection`/`evidence`/
  `progress` keep their shape-only in-memory verdict, so their receipts never
  change.
- **The local gate.** Two suites pin the step-id list verbatim
  (`scripts/local-gate.test.mjs`, `scripts/release-workflows.test.mjs`), the
  pre-push hook's offline subset grows by one non-test step, and
  `docs/workflow/GATE_INVENTORY.md` gains a row that
  `packages/agentic-workflow/src/prose-gate-inventory/` resolves on every push.
- **The config surface.** `GUARD_NAMES` is published by
  `packages/agentic-workflow-schema/src/config.ts` and re-validated by
  `normalizeGuard`, `packages/pi-agentic-workflow/src/config/types.ts`
  (`GuardConfig`) and `docs/workflow/CONFIG.md`'s `guard-reference@1` table —
  which `scripts/config-guards-doc.test.mjs` refuses to drift.
- **Named high-risk surfaces (the `high` tier's own signals).** The verdict names
  three rows, quoted verbatim in `## Risk tier`: `destructive` on
  `packages/agentic-workflow/bin/agentic-workflow.mjs`, `security` on
  `packages/pi-agentic-workflow/test/permission-layer.test.mjs` and `publish` on
  `scripts/release-workflows.test.mjs`. The bin changes are additive (a new
  `validate` branch shape, one import) and never rewrite a file they do not own;
  the permission-layer suite changes one pinned file list to learn the new guard
  module, and its retirement assertions are untouched; the release-workflows
  suite learns one new step id in the list it pins.
- **The pi `tool_call` hook.** `packages/pi-agentic-workflow/src/extension/index.ts`
  already runs three guards on that event; the new one joins the write/edit half,
  after the path-protection gate and before the call is allowed.

## Surfaces

- packages/agentic-workflow
- packages/pi-agentic-workflow
- packages/agentic-workflow-schema
- scripts
- docs/workflow/GATE_INVENTORY.md

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `bin/agentic-workflow.mjs` `unit-lineage` dispatch | forwards `--stage`/`--branch` unchanged; the close stage stays the default (`P1`) | `packages/agentic-workflow/src/unit-lineage/index.mjs` |
| `bin/agentic-workflow.mjs` `unit-doc validate` | imports the plan-close verdict and sets a non-zero exit on a violation (`P3`) | `packages/agentic-workflow/bin/agentic-workflow.mjs` |
| `scripts/relay-packet.mjs` + `agentic-workflow relay obligations` | the same `obligationsOf` call, now backed by the one reader (`P2`) | `packages/agentic-workflow/src/relay/Packet.mjs` |
| `scripts/local-gate.mjs` step table | one new offline step, `argv`-only, no `tests:` marker (`P4`) | `scripts/local-gate.mjs` |
| `packages/pi-agentic-workflow` `tool_call` hook | the new guard joins the write/edit half and answers `{ block, reason }` (`P5`) | `packages/pi-agentic-workflow/src/extension/index.ts` |
| `docs/workflow/CONFIG.md` `guard-reference@1` table | one row per `GUARD_NAMES` value, so the published vocabulary and the human table agree (`P5`) | `docs/workflow/CONFIG.md` |

## Non-functional requirements

The charter (`AGENTS.md` § Project charter) declares no `Standing requirements`
list, so this section answers from the request alone, row by row:

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| security-by-default | the guard and the gate both read repository bytes only; no network, no secret, no shell interpolation of document text | covered — the step is offline and the guard reads the workspace |
| error states | every refusal names its reason and the exact repair command, never a bare exit code | covered — `LINEAGE BLOCKED` + `→ Next:`, the guard's `reason`, the plan-close route |
| observability | the change is legible from the receipt: the gate step id, the verdict line, the guard name | covered — `unit-lineage` in `local-gate --list`, `GATE_INVENTORY` row, `GUARD_NAMES` value |
| i18n-and-copy | n/a — committed artifacts are English-only (charter, `IR9`) | n/a |
| a11y | n/a — no user-facing surface is touched | n/a |

## Retirements

Nothing is retired: the unit is strictly additive except for one behaviour
correction (the relay's second reader is deleted in the change that replaces it —
`IR6`). The computed inventory (`runner residual-classify --inventory --base
main`) answers no `orphan` row at close; the added surfaces and their states:

- `unit-lineage --stage` flag — consumed in this unit (`P1`), so no orphan.
- `unit-lineage --branch` flag — consumed in this unit (`P4`'s gate step).
- `local-gate` step `unit-lineage` — consumed by the gate itself.
- `GUARD_NAMES` value `planLedger` — consumed by the pi extension's `tool_call`
  wiring in the same commit, and by the `guard-reference@1` table.

Deleted in this change, not kept beside its replacement (`IR6`):
`Packet.mjs`'s local obligation table parser (`OBLIGATION_HEADER`,
`OBLIGATION_CELLS`, `cellsOfRow`, `obligationRows`) and its `NO_EVIDENCE` set —
the `unit-lineage` reader replaces them.

## Non-goals

- Not a review-time or audit-time change: `audit-pr`'s recipe and the
  `unit-lineage` close-stage semantics are untouched.
- Not a re-plan of the ledger row contract: `LEDGERS.md` keeps ownership of the
  nine columns, the status vocabulary and the `n/a` evidence rule.
- Not a ceremony addition: no new skill, no new ceremony-profile piece, no new
  review pass.
- Not a rewrite of the unit-doc templates: the templates already carry both ledger
  homes and stay as they are.

## Risk tier

- **Tier** — `high` · **Task Size** — `understood: true` · `contained_risk:
  named` · `resumable_from_diff: true` (`ceremony: unit-doc+review-change`,
  `verification: review-change`)
- **Named high-risk item** — `3 path(s) touch a named high-risk surface:
  destructive (packages/agentic-workflow/bin/agentic-workflow.mjs ·
  ../src/doc/retrieval.mjs · (module-level)), security
  (packages/pi-agentic-workflow/test/permission-layer.test.mjs), publish
  (scripts/release-workflows.test.mjs)` — quoted verbatim from the verdict's
  `reason`, and carried in `## Impact` below.

The tier is **computed, never chosen** (owner:
`skills/execute-phase/references/risk-tiers.md`, block `risk-tier-verdict@1`):
`bun packages/agentic-workflow/bin/agentic-workflow.mjs ceremony tier classify
842-obligations-verdict-late-fire` printed `risk-tier-verdict@1` with
`tier: high` and the three signals `destructive` (the bin), `security` (the
permission-layer suite) and `publish` (the release-workflows suite). The `high`
tier's extra ceremony is the **full review pass**, and this unit runs it as the
owner's external verification instead of `review-change`: the same request that
names issue #842 fixes the process (*"Work inline — never run this repo's own
machinery on its own surgery … hand the diff to me. I am the external verifier"*),
and that instruction is the nearest one in the precedence order (recorded in
`## Log` `D2`).

## Future

none

## Future cost

- Every future unit that touches the obligations rule cites
  `packages/agentic-workflow/src/unit-lineage/index.mjs` as the one reader
  (`IR1`) — the relay, the lane's plan close and the pi guard all import it.
- A future gate step inserted into `local-gate` must update the two pinned id
  lists in the same commit (`scripts/local-gate.test.mjs`,
  `scripts/release-workflows.test.mjs`) — that obligation is now visible in the
  step table itself.

## Applicable tests

- `scripts/lane-era-lineage.test.mjs` — extended: the two stages, the evidence
  rule for a not-applicable row, the row-shape refusal, `--branch` resolution and
  the `audit-pr`-unchanged pin.
- `packages/agentic-workflow/test/relay-packet.test.mjs` — extended: the embedded
  home passes, the block shape is preserved, and no second reader exists.
- `scripts/obligations-invocation.test.mjs` — new: the producer-time chokepoint
  over both unit homes, the design-stage silence, and the push-time step wiring.
- `scripts/local-gate.test.mjs`, `scripts/release-workflows.test.mjs` — the pinned
  step-id lists.
- `packages/pi-agentic-workflow/test/plan-ledger-guard.test.mjs` — new: the write
  guard's due-condition, its reason, and the design-stage silence.
- `packages/agentic-workflow-schema/test/config-contract.test.mjs`,
  `scripts/config-guards-doc.test.mjs` — the published vocabulary and its table.

`bun run test` in `packages/agentic-workflow-schema` and in
`packages/pi-agentic-workflow` are the two package validators; every root suite
above runs bun-first with the documented node fallback.

## Known pre-existing issues

- `scripts/lane-era-lineage.test.mjs` and `packages/agentic-workflow/test/*` run
  under bun-first with the node fallback; a flake in either is reported, not
  excused. **Does not affect** this unit's validators (each is re-run in the
  foreground at close).
- `docs/fix/842-…` carries no `## Evidence` section: the re-cut
  `spec-by-reference` shape replaced it with `## Log` `E`/`G` lines (owner:
  `skills/execute-phase/references/…` / unit #308). **Does not affect** this
  unit — the `E`/`G` lines are the receipts.
- `unit-route --triage` reads the `## Applicable tests` body with a bare
  `/n\/a/i` scan, so any sentence in that section that mentions the token — even
  to name the ledger rule it applies — switches the `tests` step off.
  **Observed in this unit** (2026-12-05): the first triage run answered
  `tests: tests n/a`; the section was reworded, the step returned, and no rule
  was changed. Reported, not repaired here (the router is not this unit's
  surface).
- **The crate suite is red at the head, identically at the base revision**:
  `packages/agentic-workflow/test/doc.hybrid.test.mjs` and
  `doc.query.test.mjs` fail on the embeddings-provider assertions
  (`unavailable-embeddings-not-indexed` where the fixture declares
  `-not-configured`). Measured 2026-12-05 on `main` at `360e897cc`: the same two
  suites fail there (6 suites red at base, 2 at head — the unit's own suites are
  green). The `crate-suite-bun` and `crate-suite-node` steps of the gate are red because
  of it; nothing in this unit touches that surface. The failure is
  environment-contingent (observed 2026-12-06, `## Log` E21): with the four
  `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` variables unset both suites pass (31/0) and
  with this session's set they fail (25 pass · 6 fail). **Reported, not repaired
  here.**
- **The pi package suite is red on six pre-existing cases** (five
  `embed-profile-*` cases and one `#719` tool-seam case), reproduced at the base
  revision under both runtimes; the guard's own suite is green. Same environment
  matrix as the crate pair (observed 2026-12-06, `## Log` E21): full 1227 pass ·
  6 fail, stripped 1233 pass · 0 fail. **Reported, not
  repaired here** (D8 narrowed P5's validator for that reason).
- **`worktree-guard` was red on another unit's worktree**:
  `.worktrees/fix-806-red-first-in-file-test-additions` sat at `360e897cc`
  (merged into `origin/main`), so the gate step reported `STALE` at G2. The
  worktree was removed after G2 and the step is green again (observed
  2026-12-06). Removing another unit's worktree is the owner's call under
  `aw.worktreePrunePolicy` (`deny` by default), and this unit does not touch the
  worktree namespace. **Reported, not repaired here.**
- **`red-first.test.mjs`'s live-history case is red at this head (Findings F6)**:
  `4d9ce83` — this unit's own P4 push-gate commit, written 2026-12-05 14:00,
  48 minutes before #853's case rule at 15:48 — adds 6 case lines to
  `scripts/local-gate.test.mjs` inside the implementation's commit, and the rule
  the merge brought judges every commit in `4a147b4..HEAD` that is not published
  on `origin/main`. Proven pre-existing at the merge tip: a scratch clone at
  `211afd9af` fails identically without this batch's commits. IR2 forbids an
  agent rewriting the published commit, and #806 keeps branch-side violations as
  findings by design (its O16), so the repair is the owner's call — **Needs your
  decision** on the three routes in Findings F6's row: re-cut, amend the rule's
  grandfathering, or merge-through disposition. **Reported, not repaired here.**
- **Seven merged units carry a malformed obligations row** and therefore move
  from `LINEAGE OK` to `LINEAGE BLOCKED` when the one reader's fail-closed row
  shape lands (D7): `96-prose-gate-inventory`, `398-retired-carriers`,
  `413-pi-seam-hooks`, `432-model-memory-tier-0`, `435-project-charter`,
  `436-ceremony-profile`, `777-deps-pin-drift-combined`. Two more
  (`616-journal-carrier`, `668-rendered-facts-skill-counts`) already refused and
  now name the malformed row too. Measured by the 2026-12-05 differential over
  all 322 unit docs (base `main` vs this change). The rows are another unit's
  ledger — repairing them is that unit's work, and `docs/workflow/MIGRATION.md`
  records the change so a reader is told rather than surprised.

## Tasks

- P1 — Export one obligations reader and verdict from `unit-lineage`
  (`planOutputsPresent`, `obligationsVerdict` with `--stage plan|close`, the
  evidenced-`n/a` rule, the row-shape refusal, `--branch` resolution)
  (validator: `bun test scripts/lane-era-lineage.test.mjs` exits 0)
  (Implements: S5, S6)
  - Relevant files: packages/agentic-workflow/src/unit-lineage/index.mjs, scripts/lane-era-lineage.test.mjs
- P2 — `Packet.obligationsOf` consumes that verdict and keeps its block
  (validator: `bun test packages/agentic-workflow/test/relay-packet.test.mjs` exits 0)
  (Implements: S5)
  - Relevant files: packages/agentic-workflow/src/relay/Packet.mjs, packages/agentic-workflow/test/relay-packet.test.mjs
- P3 — `unit-doc validate` runs the plan-close chokepoint over both unit homes
  (validator: `bun test scripts/obligations-invocation.test.mjs` exits 0)
  (Implements: S2, S7)
  - Relevant files: packages/agentic-workflow/bin/agentic-workflow.mjs, scripts/obligations-invocation.test.mjs
- P4 — `local-gate` gains the offline lineage step, both pinned step-id lists are
  updated, and `GATE_INVENTORY` gains the row
  (validator: `bun test scripts/local-gate.test.mjs scripts/release-workflows.test.mjs` exits 0)
  (Implements: S3, S7)
  - Relevant files: scripts/local-gate.mjs, scripts/local-gate.test.mjs, scripts/release-workflows.test.mjs, docs/workflow/GATE_INVENTORY.md
- P5 — the pi guard: published `GUARD_NAMES` value, schema section, guard module,
  wiring, and the `guard-reference@1` row
  (validator: `bun test packages/pi-agentic-workflow/test/plan-ledger-guard.test.mjs` exits 0)
  (Implements: S4, S8)
  - Relevant files: packages/agentic-workflow-schema/src/config.ts, packages/pi-agentic-workflow/src/guards/plan-ledger.ts, packages/pi-agentic-workflow/src/extension/index.ts, docs/workflow/CONFIG.md
- P6 — documentation currency through the owning surfaces (RUNNER.md row, crate
  README row, `LEDGERS.md`/`PLAN.md` citation of the chokepoints, the generated
  projection, the journal fragment)
  (validator: `bun scripts/docs-generate.mjs --check` exits 0)
  (Implements: S1)
  - Relevant files: skills/runner-contract/references/RUNNER.md, packages/agentic-workflow/README.md, skills/pre-execution-review/references/LEDGERS.md, skills/unit-lane/references/PLAN.md, docs/generated/
- P7 — the full offline gate at the head
  (validator: `bun scripts/local-gate.mjs --skip-network` exits 0)
  (Implements: S1)
  - Relevant files: docs/fix/842-obligations-verdict-late-fire/SPEC.md

### Planning evidence

The ledger lives in `planning-evidence.md` (M/L unit: one row per Engineering
claim this change rests on; the column shape is owned by
`skills/pre-execution-review/references/LEDGERS.md`). Never both — no embedded
rows here.

### Obligations

The ledger lives in `planning-obligations.md` (M/L unit: one row per normative
behaviour, compatibility invariant, affected use case and required failure state;
the nine-column shape is owned by
`skills/pre-execution-review/references/LEDGERS.md`). Never both — no embedded
rows here.

## Triaged steps

```text
TRIAGE — 842-obligations-verdict-late-fire (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/842-obligations-verdict-late-fire
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/842-obligations-verdict-late-fire/ (charter → docs/fix/842-obligations-verdict-late-fire/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 842-obligations-verdict-late-fire P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/842-obligations-verdict-late-fire/status.md then dispatch_relay(packet: ".agentic-workflow/relays/842-obligations-verdict-late-fire", leg: "1") as the final action · legs: 8 = 7 phases + 1 coherence review
```


## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|
| F6 | scripts/red-first.mjs:157 · 4d9ce83 | verify | WARNING | blocking | workflow | product owner — merge-through (route c), owner merges |

## Log

- **L1** — 2026-12-05, the request, verbatim:
  ```
  Apply to this repository: issue #842
  ```
- **E1** — 2026-12-05, `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc 816-doc-index-keyword-only validate` · exit 0 · `{"ok": true, "violations": []}` (the reproducer: a plan-done doc with zero ledgers passes the producer-time op).
- **E2** — 2026-12-05, `bun scripts/unit-lineage.mjs --unit 816-doc-index-keyword-only` · exit 1 · `LINEAGE BLOCKED — no obligation ledger found …` (the same unit, refused by the only invocation point, at audit time).
- **E3** — 2026-12-05, `bun scripts/local-gate.mjs --list` · exit 0 · no step id matches `lineage` (no push-time invocation exists).
- **E4** — 2026-12-05, `rg -n "unit-lineage" docs/workflow/GATE_INVENTORY.md` · exit 1 · no row (the gate is not inventoried).
- **E5** — 2026-12-05, `bun scripts/relay-packet.mjs obligations 107-mechanization-inventory` · exit 2 · `RELAY ERROR — planning-obligations.md is missing` (the relay's second reader cannot pass an embedded-home unit).
- **D2** — 2026-12-05, the computed tier is `high` and this unit runs the `high` tier's review pass as the owner's external verification, not as `review-change`: the request that names issue #842 fixes the process (`Work inline — never run this repo's own machinery on its own surgery … hand the diff to me. I am the external verifier`), and an explicit instruction outranks the ceremony the tier asks for. Nothing is self-approved; the verdict is the owner's to give.
- **D1** — 2026-12-05, the triage block's `relay-seam: ask` question is answered **inline** for this unit, not by a relay packet: the same request that names issue #842 also fixes the process (`Work inline — never run this repo's own machinery on its own surgery`), and that instruction is the nearest one in the precedence order. No packet is created, no `dispatch_relay` runs, and the `## Triaged steps` block above stays the router's verbatim output — the answer to its `relay-next` line is this row.
- **E6** — 2026-12-05, `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-route --triage 842-obligations-verdict-late-fire` · exit 0 · `Steps: plan, implement, tests, evidence, review, docs` · `Budget: strong` (pasted verbatim above; see the `## Known pre-existing issues` row for the first run's false `tests n/a`).
- **E7** — 2026-12-05, `bun test scripts/lane-era-lineage.test.mjs` · exit 0 · `41 pass, 0 fail` (the two stages, the evidenced-`n/a` rule, the row shape in both directions, `--branch` resolution, the `audit-pr`-unchanged pin and the export parity — O1–O4, O10, O12).
- **E8** — 2026-12-05, `bun test scripts/obligations-invocation.test.mjs` · exit 0 · `8 pass, 0 fail` (the producer-time chokepoint over both unit homes, the design-stage silence, the plan-done refusal with its repair route — O7, O8).
- **E9** — 2026-12-05, `bun test packages/agentic-workflow/test/relay-packet.test.mjs` · exit 0 · `18 pass, 0 fail` (the embedded home passes, the block keeps its shape, no second reader — O5, O6).
- **E10** — 2026-12-05, `bun test scripts/relay-packet.test.mjs` · exit 0 · `47 pass, 0 fail` (the pre-existing relay obligations cases: the absent-ledger usage refusal, `n/a without evidence`, the malformed row — O3, O5).
- **E11** — 2026-12-05, `bun test scripts/local-gate.test.mjs` · exit 0 · `67 pass, 0 fail` (the step's argv, its non-test marking, its schema-build edge and both pinned id lists — O9, O16).
- **E12** — 2026-12-05, `bun packages/agentic-workflow/bin/agentic-workflow.mjs prose-gate-inventory` · exit 0 · `unit-lineage — script · scripts/obligations-invocation.test.mjs:31 · priority 9 · script` · `verdict: PASS` (O11).
- **E13** — 2026-12-05, `bun run test` in `packages/agentic-workflow-schema` · exit 0 · `983 pass, 0 fail` (the published `GUARD_NAMES` value, the `guard.planLedger` section, the foreign-mode refusal, the regenerated `config.schema.json` — O13).
- **E14** — 2026-12-05, `bun test packages/pi-agentic-workflow/test/plan-ledger-guard.test.mjs` · exit 0 · `10 pass, 0 fail` (the due-condition, the repair reason, the edit derivation, the design-stage silence, the disposition ladder — O14).
- **E15** — 2026-12-05, `bun test scripts/config-guards-doc.test.mjs` · exit 0 · `5 pass, 0 fail` (the `guard-reference@1` row for `planLedger` — O15).
- **E16** — 2026-12-05, `bun scripts/local-gate.mjs --list` · exit 0 · `26` steps, exactly one matching `unit-lineage` (O16: one deterministic gate step, no ceremony piece).
- **E17** — 2026-12-05, `bun scripts/run-root-suite.mjs` · exit 0 · `153 PASS`, no `FAIL` (O17).
- **G2** — 2026-12-05, `bun scripts/local-gate.mjs --skip-network --no-bail` · HEAD aa8bf9e404ec626490edd7af733b2d1cc4c9d723 · exit 1 · 18 offline steps + the machine-ledger prelude: 16 green (including `unit-lineage: exit 0 in 2s` and `root-suite: exit 0 in 365s`) and two pre-existing reds named in `## Known pre-existing issues` — `worktree-guard` (another unit's merged worktree) and `crate-suite-bun` (`doc.hybrid` + `doc.query`) (O9, O17).
- **L2** — 2026-12-06, the correction batch's request, verbatim:
  ```
  Apply to this repository: triage and fix those that deserve to fix but understand the context before fix and check you haven't broke another different thing, if you have done, start the loop again until you fixed full symbol/related stuff
  ```
- **E18** — 2026-12-06, the RED corpus observed on the pre-fix tree (commit `86561a3f5`): `bun test packages/agentic-workflow-schema/test/config-contract.test.mjs` → 27 pass · 1 fail (`S4/S8: both published guard descriptions name every configurable guard`), `bun test scripts/lane-era-lineage.test.mjs` → 41 pass · 1 fail (`--unit and --branch are mutually exclusive — both is a usage refusal`) — both failures are the batch's own reproducers, landed observed-red before any fix.
- **E19** — 2026-12-06, GREEN after the fixes: config-contract → 28 pass · 0 fail (the schema `dist` rebuilt), lane-era-lineage → 42 pass · 0 fail, `config init` in a scratch directory now prints `one override per guard (gitIdentity, toolChoice, receipt, planLedger)`, `config validate --scope project` → `project: ok` over the hand-edited `.pi/agentic-workflow.jsonc`; differential against `360e897cc`: `--unit 816-doc-index-keyword-only` byte-identical (exit 1 both sides), the both-flags input base exit 1 (the branch silently ignored) → head exit 2 (`not both`).
- **E20** — 2026-12-06, the obligation battery re-run in the foreground: relay-packet (crate) 18/0 · relay-packet (script) 47/0 · obligations-invocation 8/0 · local-gate.test 67/0 · config-guards-doc 5/0 · plan-ledger-guard 10/0 · prose-gate-inventory `verdict: PASS` · `bun scripts/local-gate.mjs --list` → 26 steps · schema suite 984/0 · doctor.checks 24/0 · local-config-contract 4/0 · `bun scripts/test-impact.mjs --base 211afd9af` → targeted, 5 suites, every one green here.
- **E21** — 2026-12-06, the environment matrix the disclosure cites: `doc.hybrid.test.mjs` under this session's `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` → 25 pass · 6 fail, with the four variables unset → 31 pass · 0 fail; the pi package suite full → 1227 pass · 6 fail, stripped → 1233 pass · 0 fail — both red clusters are environment-contingent and reproduce identically at the base revision under the same environment.
- **E22** — 2026-12-06, `bun scripts/run-root-suite.mjs` → **exit 1** · 152 PASS · 1 FAIL (`scripts/red-first.test.mjs` — its live-history case: `FINDING scripts/local-gate.mjs — scripts/local-gate.test.mjs adds 6 case line(s) in the implementation's commit (4d9ce83)`) — pre-existing at the merge tip (a scratch clone at `211afd9af` fails identically without this batch's commits), routed as Findings F6; O17 flips back to `planned` because its validator no longer reproduces exit 0 at the head.
- **F1** — 2026-12-06, folded in `baa98a60f`: the guard enumeration names `planLedger` in `config.ts`'s section description (the string `config init` renders), in `CONFIG.md`'s complete-example guard block, and in `.pi/agentic-workflow.jsonc`'s comment plus its `planLedger` comment block — the comment bytes spliced from a scratch `config default` run because the full re-run would drop the owner-decision comment inside `gitIdentity`; RED `E18` → GREEN `E19`.
- **F2** — 2026-12-06, folded in this docs commit: 757's two present-tense relay claims (`docs/features/757-flow-bootstrap-from-issue/SPEC.md` sizing note and its `planning-obligations.md` preamble) past-tensed to history (`consumes` → `consumed`); its `decisions.md` row is append-only and dated, so it stands; no suite reads the prose.
- **F3** — 2026-12-06, folded in `24a895d5c`: `unit-lineage` refuses `--unit` together with `--branch` (exit 2, `not both`) before either selector resolves, so an explicit option is never discarded with empty stderr; the single-selector paths stay byte-identical to base (`E19`); RED `E18` → GREEN `E19`.
- **F4** — 2026-12-06, folded in this docs commit: O17's evidence parenthetical now describes what G2 actually recorded — two pre-existing reds, `worktree-guard` and `crate-suite-bun` — instead of the single crate pair; D10's single-red claim is reconciled by `D12` (it holds of the batch's own gate run `G3`).
- **F5** — 2026-12-06, folded in this docs commit: the Known-issues crate and pi rows now carry the environment-contingence observed in `E21`, and the `worktree-guard` row records the worktree's removal (the step is green again).
- **F7** — 2026-12-06, folded in this docs commit: `promise-coherence` refused the unit doc's Impact narration (`surface-missing` — `bin/agentic-workflow.mjs` does not resolve from the repository root); the caller list now carries the full paths (`packages/agentic-workflow/bin/agentic-workflow.mjs`, `packages/agentic-workflow/src/runner/help.mjs`).
- **E23** — 2026-12-06, the post-fold checks: `promise-coherence` over the unit's four files → **verdict PASS** (0 checked · 9 skipped — the surface claim resolves now; suite-runner and non-allowlisted commands are skipped by design), `unit-doc verify` → refuses exactly as designed (`obligations-open: obligations row O17 is not closed (status: planned)` — the honest open state while F6 waits), `corpus-delta-check` → **PASS** (base `360e897`,1 delta, expectation = measured = findings1201 · reviewMarks217,85 commits swept — the F6 row's `persist` delta declared in `.agentic-workflow/corpus-deltas/deltas/`).
- **G3** — 2026-12-06, `bun scripts/local-gate.mjs --skip-network --no-bail` · HEAD `34ef79aec` · **exit 1** ·19 steps (the machine-ledger prelude +18): prelude clean;13 green — schema-build, version-parity-content, secret-scan, temp-hygiene, tmp-gc, worktree-guard, rigidity-review, docs-generated-projection, `unit-lineage: exit 0`, skill-context-budgets, journal-carrier-check, log-immutability, identity-resolved — and **`root-suite` FAILED (exit 1 in104s)**: `scripts/red-first.test.mjs`'s live-history case is the F6 red (E22), its bail killing three in-flight suites;4 dependents skipped (`crate-suite-bun`, `crate-suite-node`, `schema-node-compat`, `pi-node-compat` — the environment-contingent crate pair did not run in this gate);4 network steps and the3 `pushBase` steps dropped by mode (`corpus-delta-check` ran separately → PASS). One red at this head, and it is F6 — the finding this batch names open (O9, O17).

## Next

**Route (c), decided by the owner (D13): the owner merges PR #851.** Post-merge
the gate's live `publishedOnMain()` grandfathers `4d9ce83`, so `red-first.test.mjs`
passes on main (the mechanism #853 built for its own `PE-014` case) and the branch
passes on its next run. Then — on the owner's word only, since the closure record
is main-side — run `bun scripts/run-root-suite.mjs` at the merged head: exit 0
flips O17 back to `verified` with that receipt and folds F6 out of the Findings
table into a Log `F` line. Until then O17 stays `planned` and F6 stays open with
its route recorded. The correction batch itself is folded (F1–F5, F7); no agent
merges.

## References

- Issue [#842](https://github.com/gtrabanco/agentic-workflow/issues/842) (this
  unit), ancestor [#285](https://github.com/gtrabanco/agentic-workflow/issues/285)
  (made the gate satisfiable), same family
  [#819](https://github.com/gtrabanco/agentic-workflow/issues/819).
- `skills/pre-execution-review/references/LEDGERS.md` §2 — the obligations row
  contract, the status lifecycle and the `n/a` evidence rule.
- `docs/workflow/GATE_INVENTORY.md` — the carrier index this unit adds a row to.

## Branch

`fix/842-obligations-rule-invocation-points`

## Depends on

None.

## Regression scope

| Scenario | Verified by |
|---|---|
| `audit-pr`'s gate reads the close-stage verdict it reads today (`runner unit-lineage --unit <unit>`, no `--stage`) | `bun test scripts/lane-era-lineage.test.mjs` — the gate-document pin |
| A unit with a re-deriving plan receipt still takes the legacy path | `bun test scripts/lane-era-lineage.test.mjs` — the existing legacy cases |
| An embedded-home ledger still passes `runner relay obligations` | `bun test packages/agentic-workflow/test/relay-packet.test.mjs` |
| `unit-doc create`/`setSection`/`evidence`/`progress` receipts keep their shape-only `ok` | `bun test packages/agentic-workflow/test/edit.test.mjs` |
| The pre-push hook's empty-impact verdict still skips only test-bearing steps | `bun test scripts/local-gate.test.mjs` — the impact-gated cases |
| The pi extension's other three guards keep their verdicts | `bun run test` in `packages/pi-agentic-workflow` |
