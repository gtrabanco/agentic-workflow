---
type: fix
scope: medium
ac-hash: f419bbdc05b684bc2e5996c6856d99c5dc6ac83d98f472a99158f3d9d6a22e39
# roadmap_summary written at P1 through the fixrow writer
---

# fix/1161-ceremony-carriers-fold

> One umbrella for the five ceremony-carrier defect families the 2026-12-29
> cross-project audit reproduced in ≥2 consumer projects each: the relay
> dispatched-cursor + checkout lease (S1), the journal/session writer's git-base
> resolution chain and valid-commit-subject rule (S2), session-close's
> idempotency and stall cooperation (S3), the contract readers accepting the
> shape the templates themselves emit (S4), and the relay budget's advisory
> degradation plus measured-corpus ceiling calibration (S4b). Cut on the
> already-prepared branch (`fix/1161-ceremony-carriers-fold`, worktree
> `.worktrees/feat-1161-ceremony-carriers-fold` —
> flat-worktree-name mismatch is recorded, `docs/workflow/WORKTREES.md` rename
> precedence) by the owner's `--from-issue #1161` invocation with relay legs as
> the seam answer (q2).

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi-web","model":{"name":"z.ai/glm-5.3-flash","version":"unlimited:z.ai/glm-5.3-flash"},"reasoning_effort":"max"}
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
planning-correction-913-verify-advisories.md | trimmable
planning-correction-873-dup-rows.md | trimmable
planning-correction-916-verify-advisories.md | trimmable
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

`#1161` — tracked issue in the project's forge. Required. The PR must close it
via `Closes #1161` in the body (or the forge's equivalent auto-close
convention).

## Specs

Requirements, each numbered `S#` and quoting the requester's own words verbatim
between the quote markers. Cut one requirement per distinct ask, in the order
the issue states them. **A later correction is appended under its own id**
(`S1a`, `S2a`, …) and never rewrites the id it corrects.

**S1 — relay dispatched cursor; typed re-dispatch refusal.**
> **S1 — relay cursor + lease:** `Legs: N → M · dispatched (session <id>)` written at dispatch; re-dispatch over an active cursor is a typed refusal (owner `--force` override recorded as a decision row); a reality-check gate (HEAD/origin probe) before slice selection; a documented single-writer-per-checkout rule with a stale-lease TTL.

**S2 — journal/session writer git-base chain + valid subjects.**
> **S2 — journal/session writer:** git-facts base resolution chain (upstream → default branch → explicit `--base`), never `origin/main` first; refuse-or-replace a fragment whose mechanical header is invalid (Placeholder `Summary: x` never ships); commit subjects that pass the scaffold's own commitlint conventions.

**S3 — session-close idempotency + stall cooperation.**
> **S3 — session-close idempotency:** close with entry-already-committed = exit 0; per-session dedupe (hash of the entry's first lines); filler bookkeeping lines to satisfy append-detection rejected; pathspec-scoped staging + foreign-`index.lock` cooperation instead of lock races.

**S4 — readers accept the emitted shapes; budget advisory + calibrated ceiling.**
> **S4 — readers accept the emitted shapes:** staged-verification resolves acceptance from `## Specs` when `## Acceptance criteria` is absent (ac-hash semantics recorded either way); ac-hash window defined by section boundaries (tolerates the adjacent obligations table); relay-check normalizes wrapped receipt lines; fix-index reader accepts the template row shape; `relay budget` degrades to a named advisory (manifest-missing) instead of a hard refusal, and the ceiling is calibrated from a measured handover (the rqe corpus), not picked.

**S5 — checkout lease.**
> **S5 — checkout lease:** shared-checkout coordination for legs/conductors (claim row + stale-lease TTL in the packet).

The acceptance duplicator (`accepted` duplicates, `reproduced`): each slice stated above carries the
issue's own acceptance repro it exists to turn green — (a) re-dispatch over an active cursor
refused typed; (b) journal write on an orphan `main` clone with no `--base` degrades to
default-branch facts, no crash; (c) a second close on an already-closed session exits 0 with no
stub; (d) `staged-verification plan` on a spec-by-reference unit produces a plan; (e) `relay
budget` in a manifest-less workspace answers with the seeded-default advisory.

The grammar the machine reads (`spec-requirement@1`): one `**S# — title.**` line
per requirement, followed by a `>` blockquote carrying the requester's words. A
correction is its own line with its own id (`S1a`) — never a rewrite of the line
it corrects.

```text
spec-requirement@1
kind | shape | what it orders
requirement | **S<n>[a-z]? — <title>.** | one requirement; the id is what a task links and a finding cites
quote | > <the requester's words, verbatim> | the requirement's own text, unedited apart from a marked elision
correction | **S<n><letter> — <title>.** | an appended amendment to requirement S<n>; never an edit of the line it corrects
```

## Impact

- **Callers of what changes:** the pi package's `agentic_workflow_dispatch_relay` and pi-relay's
  `dispatch_relay` (S1 cursor grammar); every journal writer caller (session-close, /log-session
  carriers, the aggregator) (S2); every session that runs `session-close close` (S3);
  `staged-verification plan/run/verify` + `unit-route --triage` on fix units (S4a); every lane and
  driver relying on the 1200-est handover ceiling (S4b); the relay packet's claim semantics (S5).
- **Consumers of what it delivers:** every consumer repo running relay legs on a shared checkout
  (S1/S5); dev-rooted, orphan-`main`, branch-rooted clones running any journal write (S2); agents
  closing sessions (S3); fix-shaped units planned under spec-by-reference (S4a); the 5-of-9
  manifest-less consumers running `relay budget` (S4b).
- **What stops being true:** the raw `Legs: N → M` cursor printf (S1); `origin/main`-first base
  resolution (S2); the "nothing was appended" hard refusal without its two recorded exits (S3);
  legacy-only `## Acceptance criteria` + the fixed-column-count 3-column fix-index read (S4a); the
  1200-est ceiling as a hard floor-or-pass (S4b); no checkout coordination (S5). Narrations naming
  the retired spellings get their supersede lines in the ending slices' commit-diff.
- **What must be asked:** none live — the whole surface is this repo's own crate and its bundles.

## Surfaces

- packages/agentic-workflow/src (the runner crate: relay + journal + session-close +
  staged-verification + routing)
- packages/pi-agentic-workflow/src (pi package host adapters over the crate, incl. pi-web spawn)
- apps/site + docs (no — S2/S3 feed the docs site's diffs only through the changed crates)

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| relay packet (`Legs:` grammar) | Transport-typed cursor span accepted by the checker and composed by the dispatch seam (S1) | P1 landing |
| relay packet (`Claims:` lease checks) | Stale-lease TTL acknowledged in the packet checker; `README.md` relays.lease TTL config documented (S5) | P5 landing |
| journal writer (git facts) | `resolveBase` chain reordered to `origin/<default> → <default> → explicit --base` (S2) | P2 landing |
| session-close close (idempotency) | close on a fully-committed session exits 0 with a `dedupe` field, no new commit (S3) | P3 landing |
| staged-verification + unit-route (`## Specs` acceptance, template column-widen) | Acceptance induction falls back to `## Specs`; fix-index column-count normalizer reads the header width (S4a) | P4 landing |
| relay budget (advisory + calibration) | Budget advisory on absent manifest with a named seeded default; calibrated ceiling written back to this repo's manifest (S4b) | P4 landing |
| pi package spawn (regression scope) | All touched crates keep the pi packages' spawn/test parity; pi-web Relay panel rows unaffected | P6 regression sweep |
| workflow-status typed Envelope (regression scope) | the sensor stays non-crashing and non-widening — incoming slices narrow nothing | P7 |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| a11y | n/a — no user-facing surface; all changes are process-level | n/a |
| security-by-default | every slice | covered: no secret material enters any carrier (S1–S5); journal/session-close commits carry entry prose only |
| error states | every slice | covered: every new refusal names name + shape + repair |
| observability | every slice | covered: refusals report through stderr with `--debug`/`--profile` feedback; every red-gate reports one unambiguous machine shape |
| workflow-status envelope (regression) | the sensor's typed Envelope on a dirty tree mid-fold | covered: P7's regression sweep runs `workflow-status.test.ts` and the sensor never widens |
| i18n-and-copy | n/a | n/a — no committed artifact language |

The charter carries no `Standing requirements` list (slot absent): this section answers the
request alone — every row above is either a delivery or an `n/a`, and the resolution discipline
stays the review pass's read (no sensor parses NFR tables).

## Retirements

- `relay budget`'s hard-refusal on a manifest-less workspace — retired by S4b's named advisory
  (`rg -c 'budgets manifest is missing' packages/agentic-workflow/src` → 0 after S4b).
- `staged-verification`'s `## Acceptance criteria`-only acceptance induction — superseded by the
  `## Specs` fallback (S4a; both shapes stay readable — a dual-shape fallback, IR6-clean: the
  surviving surface keeps its consumer).
- The bare `Legs: N → M` cursor printf — superseded by the transport-typed cursor span (S1). Both
  shapes stay readable (dual-shape fallback).
- `origin/main`-first base resolution — superseded by the chain (S2). `resolveBase` keeps its
  signature; the default candidate list reorders (IR6-clean: signatures stay, semantic reorder).

An empty answer states *why nothing can be removed*: no surface in this fold is removed without
its replacement — every retirement is a deprecation of one reading of a health surface, never an
aperture removal (the issue's `## Out of scope` keeps any aperture loss a distinct unit).

## Non-goals

What this fix is NOT. Regression scope is declared below; findings discovered
during implementation never expand scope beyond the declared regression boundary.

- No backfill migration of existing stale batons/fragments (the reconcile issue owns that: #1163).
- No review skills changes (the #1162 unit owns its own review loop).
- No receipt-scope-manifest changes.
- No consumer-project upgrades (the issue's **each-consumer-upgrades-via-init-workspace** clause says the consumer repos are adopters, not this unit's work).
- No new telemetry, no new dashboard lane, no UI.
- No new open-questions surface — the open IRC (`open-questions@1`) reading contract stays untouched.

## Risk tier

The unit's ceremony is proportional to risk, and the tier is **computed, never
chosen**: `ceremony tier classify` reads the change's paths and contents and
emits `passive | standard | high` (owner:
`skills/execute-phase/references/risk-tiers.md`, block `risk-tier-verdict@1`).
Copy the verdict below verbatim; a tier written from memory is not a tier.

Verdict (2026-12-30, `E3`):

```json
{
  "contract": "risk-tier-verdict@1",
  "tier": "standard",
  "reason": "4 path(s) carry executable content: packages/agentic-workflow/src/journal, packages/agentic-workflow/src/relay, packages/agentic-workflow/src/session-close, …",
  "reason_kind": "executable-content",
  "task_size": {
    "understood": true,
    "contained_risk": "contained",
    "resumable_from_diff": true,
    "ceremony": "unit-doc",
    "verification": "gates"
  },
  "signals": []
}
```

**Task Size = Understood + Contained risk + Resumable-from-diff.** File counts never decide.

- **Tier** — `standard` · **Task Size** — understood; contained_risk: contained; resumable_from_diff: true
- **Named high-risk item** — none — not a high-tier unit

## Future

- none (2026-12-30): no deferred idea has been promised in the issue body or the owner turn.

## Future cost

- The `## Specs` fallback (S4a) introduces acceptance-half-emission ambiguity for consumers that
  upgrade before this PR lands on every lane binding `ac-hash` — bound by the return-of-shape note
  the owner-approve pin ties to on landing (target: init-workspace upgrade prompts).

## Applicable tests

Red-first suites in `packages/agentic-workflow/test/` beside each change, one suite per slice (S1,
S2, S3, S4a, S4b, S5), each starting red. Final P6 regression sweep via `node scripts/run-root-suite.ts`
(re-release through the root gate for the touched crates' owned suites).

## Known pre-existing issues

- The worktree name `feat-1161-ceremony-carriers-fold` mismatches the new branch
  `fix/1161-ceremony-carriers-fold` — affects: **cosmetic only**; each rename is a real change
  (worktree dir renames are a git-internal operation; `docs/workflow/WORKTREES.md` owns the
  rename precedence and its steps) and is out of this fix's scope.
- The crates' `dist/` build outputs are gitignored and rebuilt by the root suites — affects: new
  suites can import the schema package fresh at each red run.

## Tasks

P1…Pn with stable IDs, one line each, smallest first. Final task is verification
when the unit has behavior. Each task carries its validator — a backticked
command plus its expected outcome `(validator: ...)` — an
`(Implements: S1, S2)` link on its own line, and may carry a nested
`Relevant files: <path, path…>` line: **metadata, never a task** (owner:
`skills/phase-contract/SKILL.md`).

- [x] P1 — the relay dispatch-typed cursor span lands: the packet's dispatcher
  appends ` dispatched (session <id> · transport <t>)` behind the leg arrow in
  the baton, the checker plus reviewer plus dispatch seam keep composing from
  it under the dual-shape reading, and the red-first suite pins the
  no-double-dispatch refusal and the reality probe (validator: `bun test
  packages/agentic-workflow/test/relay-cursor-dispatch.test.ts` exits 0)
  (Implements: S1)
  - Relevant files: packages/agentic-workflow/src/relay/Packet.ts, packages/agentic-workflow/src/relay/dispatch.ts, packages/agentic-workflow/test/relay-cursor-dispatch.test.ts
- [x] P2 — the journal/session writer's git-base chain: `resolveBase` reorders to
  upstream, default-branch, explicit `--base` (never `origin/main` first), the
  header refuse-or-replace pass and the commitlint-safe subjects land, and the
  red-first suite pins each of the three (validator: `bun test
  packages/agentic-workflow/test/journal-git-base.test.ts` exits 0)
  (Implements: S2)
  - Relevant files: packages/agentic-workflow/src/journal/block.ts, packages/agentic-workflow/src/journal/write.ts, packages/agentic-workflow/src/journal/headless.ts, packages/agentic-workflow/test/journal-git-base.test.ts
- [x] P3 — session-close idempotency and stall cooperation: entry-already-committed
  exits 0 with a `dedupe` field (hash of the entry's first lines) and no stub is
  written; pathspec-scoped staging keeps sibling work out of the close commit;
  a foreign `index.lock` holder reports a typed stall; the red-first suite pins
  each (validator: `bun test
  packages/agentic-workflow/test/session-close-idempotency.test.ts` exits 0)
  (Implements: S3)
  - Relevant files: packages/agentic-workflow/src/session-close/index.ts, packages/agentic-workflow/test/session-close-idempotency.test.ts
- [x] P4 — S4a readers and S4b budget graduation: acceptance falls back to `##
  Specs` when `## Acceptance criteria` is absent with the ac-hash semantics
  recorded, the ac-hash window is defined by section boundaries, relay-check
  normalizes wrapped receipt lines, the fix-index reader maps row keys by header
  width, and `relay budget` grades from hard throw to the seeded-default advisory
  with the rqe-corpus calibrated ceiling; the red-first suite pins each
  (validator: `bun test
  packages/agentic-workflow/test/readers-accepted-shapes.test.ts` exits 0)
  (Implements: S4)
  - Relevant files: packages/agentic-workflow/src/staged-verification/index.ts, packages/agentic-workflow/src/relay/Packet.ts, packages/agentic-workflow/src/runner/unit-route.ts, packages/agentic-workflow/test/readers-accepted-shapes.test.ts
- [x] P5 — the checkout lease: the `Claims:` row and stale-lease TTL join the
  baton shape, the checker validates the claim shape plus the TTL reading, and
  the red-first suite pins both set and expire semantics (validator: `bun test
  packages/agentic-workflow/test/relay-checkout-lease.test.ts` exits 0)
  (Implements: S5)
  - Relevant files: packages/agentic-workflow/src/relay/Packet.ts, packages/agentic-workflow/test/relay-checkout-lease.test.ts
- [x] P6 — slices-carriers docs: the dual-shape cursor and `Review:` readings, the
  lease shape and the calibrated-ceilings note join README plus
  `docs/workflow/CONFIG.md` plus `docs/workflow/RELAY.md`, the ROADMAP fixes
  cell refreshes through the fixrow writer, and the docs projection's drift
  check reproduces green (validator: `bun
  packages/agentic-workflow/bin/agentic-workflow.ts docs-generate --check`
  exits 0)
  (Implements: S1, S2, S3, S4, S5)
  - Relevant files: README.md, docs/workflow/CONFIG.md, docs/workflow/RELAY.md, docs/ROADMAP.md, packages/agentic-workflow/README.md
- [x] P7 — verification: the issue's five acceptance repros (a)–(e) turn green at
  the head inside their suites, the crate's `typecheck` exits 0, and the repo's
  root suite stays green across the touched surfaces (validator: `node
  scripts/run-root-suite.ts` exits 0)
  (Implements: S1, S2, S3, S4, S5)
  - Relevant files: packages/agentic-workflow/test/relay-cursor-dispatch.test.ts, packages/agentic-workflow/test/journal-git-base.test.ts, packages/agentic-workflow/test/session-close-idempotency.test.ts, packages/agentic-workflow/test/readers-accepted-shapes.test.ts, packages/agentic-workflow/test/relay-checkout-lease.test.ts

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

The closed column order and vocabularies are owned by
`skills/pre-execution-review/references/LEDGERS.md`. This is an M-fold — the
ledger lives in the unit folder's `planning-evidence.md` and this section names
it instead of embedding (never both).

Ledger: `docs/fix/1161-ceremony-carriers-fold/planning-evidence.md` (created at P1).

### Obligations

Ledger: `docs/fix/1161-ceremony-carriers-fold/planning-obligations.md` (created at P1).
Before the unit ships, every row is `verified` (or an evidenced `n/a`).

## Triaged steps

> The `## Triaged steps` block from `unit-route --triage 1161-ceremony-carriers-fold`,
> pasted verbatim (2026-12-30). This block is the machine's authoritative step list; the lane
> never re-derives or reorders it (owner: `skills/unit-lane/SKILL.md` §Turn contract).

```text
TRIAGE — 1161-ceremony-carriers-fold (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .agentic-workflow/relays/1161-ceremony-carriers-fold
relay-seam: ask (relay.seam; absent = relays) — the question stays open
relay-next: create .agentic-workflow/relays/1161-ceremony-carriers-fold/ (charter → docs/fix/1161-ceremony-carriers-fold/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 1161-ceremony-carriers-fold P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/1161-ceremony-carriers-fold/status.md then agentic_workflow_dispatch_relay(packet: ".agentic-workflow/relays/1161-ceremony-carriers-fold", leg: "1") as the final action · legs: 8 = 7 phases + 1 coherence review · final duty (coherence-review leg): push the branch, open the PR with `Closes #<issue>` and the unit doc as verification record, post the `/review-change` receipt at the PR head, record `Review: receipt current at <40-hex>[ · pr <url>]`, and run `runner relay check 1161-ceremony-carriers-fold` to PASS before writing `State: Complete`
```

The triaged list reads `plan, implement, tests, evidence, review, docs`, with `research`, `design`
and `release` skipped (the trivial-scope reading from the template's spec count before this doc's
requirements were cut — the plan step is satisfied by this document's Tasks, the planning
ledgers, and phase-lint's PASS (7/7); every later step executes as its phase's own run in the
relay legs the owner named (q2).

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

Append-only. `L1` is the issue text verbatim; every later line carries one kind
token from the closed set in `log-kind@1` below — a request or correction
(a verbatim quote), an evidence run, a gate run, a folded finding, an owner
decision, a phase's progress, a review run, a finding's verification.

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

- **L1** — 2026-12-30, the issue, verbatim:
  ```
  --from-issue #1161 use relay legs to complete the feature

  ## Source

  Cross-project ceremony audit 2026-12-29 … [the issue body's five families, scope slices S1–S5,
  dependencies (soft order S1 before S5; S4 independent; S2/S3 independent), acceptance (a)–(e),
  out-of-scope: backfill / review skills / receipt scope manifests) — full text at
  https://github.com/gtrabanco/agentic-workflow/issues/1161, recorded verbatim at triage.
  ```
- **E1** — 2026-12-30, `runner memory probe` · exit 0 · degraded — session-ambiguity finding (2) + sync_target_closed_space (20) recorded; Engram 3.9.0 answering; kept working.
- **E2** — 2026-12-30, `runner ceremony tier classify` (branch tip) · exit 0 · `passive` (the narration fragment bytes were the only change at the time; the carrier code had not moved yet).
- **E3** — 2026-12-30, `runner ceremony tier classify --paths packages/agentic-workflow/src/relay,packages/agentic-workflow/src/journal,packages/agentic-workflow/src/session-close,packages/agentic-workflow/src/staged-verification` · exit 0 · `standard` — reason `4 path(s) carry executable content` (`reason_kind: executable-content`), task_size `{understood: true, contained_risk: contained, resumable_from_diff: true}`, ceremony `unit-doc`, verification `gates`, signals `[]` — recorded verbatim in `## Risk tier` above.
- **G1** — 2026-12-30, `unit-route #1161` · exit 1 · `unknown unit` recorded as the lane's classification complexity — the collection resolved at triage (unit-route token #1161 resolves only via the features row `1161` citing another issue's number, #1159 — a shielding collision; the unit's id is 1161-ceremony-carriers-fold).
- **D1** — 2026-12-30, owner (owner-approve via ask_user, q1): PR body carries the full per-slice plan-upfront (all slices' phases, files and validators visible in the PR description from day one), the #1150→#1160 shape.
- **E4** — 2026-12-30, `bun test packages/agentic-workflow/test/relay-cursor-dispatch.test.ts` (red-first, commit `2bc6605b3`) · exit 1 · `SyntaxError: Export named 'markDispatched' not found` — the suite landed red against the missing seam (IR4).
- **P1** — 2026-12-30, S1 relay cursor landed at `cd7c17185`: the transport-typed dispatch span (`· dispatched (session <id> · transport <t>)`) behind the leg arrow, `batonOf` reading it back dual-shape (bare cursor valid), `markDispatched` writing it with a typed `DispatchCursorRefusal` over a live cursor + the owner's `force` override recorded, idempotent same-dispatch, the dispatch seam writing the span at dispatch and refusing a live cursor, `relay check`'s `reality:` HEAD/branch/upstream probe line, and `RELAY.md` documenting the single-writer-per-checkout rule + stale-lease TTL.
- **E5** — 2026-12-30, `bun test packages/agentic-workflow/test/relay-cursor-dispatch.test.ts` (green, `cd7c17185`) · exit 0 · 10 pass; `relay-packet-check` + `relay-transport` + `ceremony-review-relay-inprocess` 105 pass; `relay-packet`/`relay-route`/`relay-identity`/`relay-packet-home`/`relay-config-text` 75 pass; pi-package relay suites 56 pass; pi-package full suite 1054 pass; crate `typecheck` exit 0 (470 files); `run-root-suite.ts --dir packages/agentic-workflow/test` 229 suites, the one pre-existing `index-document` duplicate-Fixes-row (issue 1156) failure unrelated and reproduced on base.
- **E6** — 2026-12-30, `bun test packages/agentic-workflow/test/journal-git-base.test.ts` (red-first, commit `b1744afc1`) · exit 1 · 5 of 9 red — the upstream-first chain, the orphan-`main` degrade, the placeholder-summary refusal and the commitlint-safe subject all failed against the missing S2 seams (IR4).
- **P2** — 2026-12-30, S2 landed at `1701470c3`: `resolveBase` reordered to upstream → default branch (remote HEAD, then main/master/trunk) → explicit `--base` (never `origin/main` first; an unresolvable explicit base still refused); `readSessionFacts` degrades to commit facts alone when `base...HEAD` has no merge base (orphan `main`); `summaryPlaceholder`/`placeholderSummaryRefusal` refuse a placeholder `Summary: x`/`test`/`tbd` on the field path and on a supplied `--content` block (after the structural checks); `commitlintSubject` lowers the leading ASCII letter and drops a trailing full stop so the `docs(log):` subject passes commitlint's `subject-case`/`subject-full-stop`; the naming fixture and the close-subject spelling in two existing suites follow the S2 contract (`f34742c11`).
- **E7** — 2026-12-30, `bun test packages/agentic-workflow/test/journal-git-base.test.ts` (green, `1701470c3`) · exit 0 · 9 pass; journal.write/headless/test/driver/random/corpus + session-close 216 pass across 7 files; `tests/log-immutability.test.ts` + `relay-cursor-dispatch` + `staged-verification` 53 pass; crate `typecheck` exit 0 (471 files).
- **E8** — 2026-12-30, `bun test packages/agentic-workflow/test/session-close-idempotency.test.ts` (red-first, commit `205c10ca9`) · exit 1 · `SyntaxError: Export named 'closeRefusal' not found` — the suite landed red against the missing S3 seams (IR4).
- **P3** — 2026-12-30, S3 landed at `a4849649e`: a repeat close on an already-committed session exits 0 with a `dedupe` field (log: hash of the last committed block's first lines; carrier: the committed fragment name) and makes no commit; `fillerBookkeeping` refuses a placeholder-`Summary`/facts-only/whitespace append as nothing appended; `closeRefusal`/`gitIndexLock` carry typed name + detail + repair; a foreign `index.lock` holder is a typed stall naming the lock and the repair, never removed; staging stays pathspec-scoped (`-- <log>` / `-- <rel>`). Existing fixtures follow the S3 contract: the pure `appendedOnly` cases use a real `Summary`, and the carrier no-new-fragment case re-closes as a dedupe no-op.
- **E9** — 2026-12-30, `bun test packages/agentic-workflow/test/session-close-idempotency.test.ts` (green, `a4849649e`) · exit 0 · 12 pass; session-close.test.ts 32 pass + journal-git-base/journal.write/journal.headless 125 pass across 5 files; crate full suite 231 files 4531 pass, 9 pre-existing failures (`index-document` duplicate Fixes-row issue 1156, `unit-route` fixtures ×6, the envelope row, the extensions-off row) reproduced on base; crate `typecheck` exit 0 (472 files).
- **E10** — 2026-12-30, `bun test packages/agentic-workflow/test/readers-accepted-shapes.test.ts` (red-first, commit `1997318e1`) · exit 1 · 10 of 13 red — the `## Specs` fallback, the boundary `ac-hash` window, the wrapped-receipt normalization, the header-width fix-index key locator and the budget advisory with the calibrated ceiling all failed against the missing S4 seams (IR4).
- **P4** — 2026-12-30, S4 landed at `567c0225f`: `readAcceptanceCriteria` falls back to `## Specs` (`spec-requirement@1` `**S<n> — title.**` lines) when `## Acceptance criteria` is absent, the legacy shape still read; `acceptanceWindowText` defines the `ac-hash` window by section boundaries (the template ledger sub-sections `### Obligations` / `### Planning evidence` / `### Planning obligations` excluded), consumed by `UnitDoc.sectionHash`, `scaffold-contract.acceptanceState` and the staged-verification reader; `reviewCellOf` normalizes a `Review:` field wrapped onto an indented continuation line before the current/stale/not-current read; the fix-index reader locates its `Issue` key column and `Status` column by the table header (`unit-route` `fixTableColumns`), the legacy first-cell read kept as the no-header fallback; `relay budget` degrades a missing manifest to a named `advisory: manifest-missing` graded against the seeded default (1200 est / 120 lines), `SEEDED_LEG_HANDOVER_ESTIMATE_MAX` named in the block, while a present-but-broken manifest keeps its typed refusal; `docs/workflow/SKILL_CONTEXT_BUDGETS.json` calibrates `relays.legHandoverEstimateMax` 1200 → 1549 (ceil(1408 × 1.10) over the measured rqe handover, source note recorded).
- **E11** — 2026-12-30, `bun test packages/agentic-workflow/test/readers-accepted-shapes.test.ts` (green, `567c0225f`) · exit 0 · 14 pass; relay-packet-check 54 pass + relay-cursor-dispatch 10 pass; staged-verification in-process/CLI/consumers 51 pass; unit-route 68 pass; roadmap-check + roadmap-settle + scaffold-contract 77 pass; unit-doc-section-hash + docs-generate + doc.structure + repair-receipt 75 pass; `docs-generate --check` PASS (0 stale); crate `typecheck` exit 0 (473 files); crate full suite 233 files 4543 tests 4534 pass with the same 9 pre-existing failures recorded in E9 (issue-1156 Fixes-row duplicate, unit-route in-process ×6, envelope row, extensions-off row).
- **E12** — 2026-12-30, `bun test packages/agentic-workflow/test/relay-checkout-lease.test.ts` (red-first, commit `ab0de3083`) · exit 1 · `SyntaxError: Export named 'CheckoutLeaseRefusal' not found` — the suite landed red against the missing S5 seams (IR4).
- **P5** — 2026-12-30, S5 landed at `98adec286`: the baton's `Claims: <session> holds leg <leg> · claimed <YYYY-MM-DDTHH:MM:SSZ>` row (`CLAIM_ROW_RE`, `claimRowOf`, `Baton.claim`, dual-shape `null` when absent); `claimLease` writes the claim row and the dispatched cursor together (idempotent for the same holder, typed `CheckoutLeaseRefusal` over a live claim held by another session, reclaim naming the previous holder in `reclaimedFrom` once the claim is older than the TTL, `force` override); `relay check` refuses a malformed claim row by name and prints `claim:` (readback) and `lease:` (`live`/`stale` graded against the TTL, advice never a fault); the new schema key `relay.leaseTtl` (default 900 s, positive integer, `normalizeRelayLeaseTtl`, `RELAY_LEASE_TTL_DEFAULT`/`DEFAULT_RELAY_LEASE_TTL_SECONDS`) is read through the unified config (`leaseTtlOf`), `config.schema.json` regenerated; `relay-status@1` gains the `Claims` row and `CONFIG.md` documents `relay.leaseTtl`. The S1-introduced O8 pi-package fixture repaired: the dispatched-span write made the second (subagent) dispatch of leg 2 collide with the live cursor, so the case resets the baton to its pre-dispatch bytes between the two transports; the CONFIG.md-row pin in `relay-route.test.ts` follows the three-key default.
- **E13** — 2026-12-30, `bun test packages/agentic-workflow/test/relay-checkout-lease.test.ts` (green, `98adec286`) · exit 0 · 11 pass; relay-packet-check + relay-cursor-dispatch + relay-packet + relay-route + relay-transport + relay-identity + relay-packet-home 149 pass; readers-accepted-shapes + session-close-idempotency + journal-git-base 35 pass; schema config-contract 41 pass + config-schema-artifact 2 pass + normative-drift/unit-doc-contract/vocabulary-parity 85 pass; pi-package full suite 1054 pass 0 fail (`bun run --cwd packages/pi-agentic-workflow test`); crate `typecheck` exit 0 (474 files); `docs-generate --check` PASS; `skill-context --documents` PASS; `phase-lint docs/fix/1161-ceremony-carriers-fold/SPEC.md` PASS; crate full suite 233 files, the lone pre-existing `index-document` duplicate-Fixes-row failure (issue 1156) only.
- **P6** — 2026-12-30, P6 docs carriers landed: the crate README's `relay` row carries the check readbacks (`reality:`/`claim:`/`lease:`), the budget advisory (`advisory: manifest-missing`, seeded default 1200 est / 120 lines, broken manifest keeps its typed refusal) and the calibrated ceiling, plus a new `### The baton's carrier shapes — the slices #1161 lands` section naming the dual-shape dispatch cursor (S1), the wrapped `Review:` normalization (S4a), the checkout lease `Claims:`/`relay.leaseTtl` (S5) and the calibrated handover budget (S4b); `skills/unit-lane/references/RELAY.md` documents the wrapped-`Review:` reading in the `relay-closeout@1` row and its rule list plus the handover-ceiling check row; the ROADMAP `## Fixes` cell moves `planned → in-progress` through the `roadmap fixrow` writer (`roadmap read` revision CAS, before `5f1ac5cd` → after `103949ab`) and `docs-generate` re-projects `docs/generated/units.md`; three distributable-prose `#1161` forge citations the S1/S5 slices left in RELAY.md are removed (`skill-lint` PASS, 0 findings).
- **E14** — 2026-12-30, `bun scripts/skill-lint.ts` exit 0 · `verdict: PASS` 0 findings (the three RELAY.md forge-citation leaks removed; the 1133 SL-09 warnings report-only); relay family 160 pass across 8 files; docs-generate + normative-drift + unit-doc-contract 35 pass; `docs-generate --check` PASS; `skill-context --documents` PASS; `skill-context` PASS (40 skills). Root `tests/` suite: two pre-existing failures reproduced without the P6 edits (`tests/bench-aot.test.ts` js-arm `--smoke --json` contract id, `tests/local-gate.test.ts` `--jobs auto` step) — environment/pre-existing, unrelated to the docs change; crate `typecheck` exit 0.
- **E15** — 2026-12-30, P7 verification read at the head `16e7b4665`: the five slice suites green — `bun test` over `relay-cursor-dispatch` 10 · `journal-git-base` 9 · `session-close-idempotency` 12 · `readers-accepted-shapes` 14 · `relay-checkout-lease` 11 → 56 pass 0 fail, each of the issue's five acceptance repros (a)–(e) pinned green by name: (a) a second compose over a live cursor refused typed naming the holder, (b) orphan-`main` clone with no `--base` degrades to default-branch facts (no crash), (c) a repeat close on an already-closed session exits 0 with a `dedupe` field and writes no stub, (d) `staged-verification plan` on a spec-by-reference fix unit exits 0 and writes the plan, (e) `relay budget` on a manifest-less workspace prints the advisory against the seeded default; crate `typecheck` exit 0 (474 files); crate full suite 234 suites, the lone `index-document` duplicate-Fixes-row failure (issue 1156, pre-existing, reproduced on base E9/E11/E13) only; root `tests/` suite 88 suites, the lone `tests/bench-aot.test.ts` `bench-aot@2` contract-id failure reproduced identically on a clean `origin/main` worktree after `bun run build` (pre-existing, not this unit's regression) only; `docs-generate --check` PASS · `skill-lint` PASS (0 findings) · `phase-lint` PASS (7/7) · `roadmap-settle` PASS (0 violations) · `relay check` PASS; pi-package suite 1054 pass 0 fail.
- **P7** — 2026-12-30, verification closed: the five acceptance repros (a)–(e) green at the head, crate `typecheck` exit 0, crate and root suites failing only on the pre-existing `index-document` (issue 1156) and `bench-aot` (js-arm contract id) defects reproduced on base; the obligations ledger closed to 25 `verified` + 2 evidenced `n/a` (`OB17` root suite exit 1 on the pre-existing `bench-aot` failure; `OB24` manual read-only relay-panel record not re-run — pi-relay metadata untouched), leaving only the three review-leg rows (`OB27`, `OB29`, `OB30`) for the coherence-review leg; `relay check` PASS.
- **R1** — HEAD a6195c84b0fe, cycle 1, verdict: PASS · topology the `review-topology@1` receipt reads (`standard` → `fused-inline`, `review-verify` isolated); the durable-subagent route failed on 6/7 attempts with `AGENT_FAILED n.result` (harness envelope, 0 tool calls), review-code completed once, security/perf/verify degraded inline per `PORTABILITY.md` (sequential in-turn passes, each reduced to its table) — the degrade is recorded, never silent; 4 prose-only `cite` rows pass, 13 `rerun` rows consume the gate receipt whose lone red is the pre-existing `index-document` #1156 row (`differential-baseline` base exit 1 / head exit 1 → `PRE-EXISTING`, `report-only`, never a round); found: 3 verified low-grade receipt-honesty candidates (below the materiality floor — report-note, not persisted, deletions refuted), 3 refuted with counter-evidence, 0 fix-now rows; gate exit 1 at the reviewed head on that same pre-existing advisory.
  - V1 — F-cand-1 `claimLease` drops `marked.override` on the stale-reclaim path (outer `override` stays `false` while the span was force-replaced — packages/agentic-workflow/src/relay/dispatch.ts:536-548, reproduced at HEAD) · reviewer review-verify (inline-degraded) · HEAD a6195c84b0fe · recheck: committed probe replay · confirmed (SUGGESTION · report-only · report-note — no row)
  - V2 — F-cand-2 `readSessionFacts` swallows every non-zero `git diff` exit into the empty-files degrade (packages/agentic-workflow/src/journal/block.ts:245, `status !== 0 → touched: []` regardless of the cause) — live-reachable only for the exact `128 no-merge-base` case the suite pins; other exits route through the same branch silently · reviewer review-verify (inline-degraded) · HEAD a6195c84b0fe · recheck: `bun test packages/agentic-workflow/test/journal-git-base.test.ts` green + source read · confirmed (SUGGESTION · report-only · report-note — no row)
  - V3 — F-cand-3 `fillerBookkeeping` re-declares the strip-and-test pattern `summaryPlaceholder` owns (`/^[_\-\s]+$/u` inline at packages/agentic-workflow/src/session-close/index.ts:210 vs `summaryPlaceholder` at journal/block.ts:136; probes `--`, `---`, `_`, `xxxx`, `= = =`, `? ?` — the two predicates agree on every probed input) — the duplication is real but the answers coincide today · reviewer review-code pass (fused session, verified inline) · HEAD a6195c84b0fe · recheck: 6-input probe agreeing both sides · confirmed (SUGGESTION · report-only · report-note — no row)
  - V4 — F-cand-4 `fixTableColumns()` re-parses the roadmap per call in `fixIndexStatus`'s row loop · reviewer review-code pass · HEAD a6195c84b0fe · recheck: direct read of unit-route.ts:546-560 — `roadmapIndex()` memoizes per process (`indexCache`) and the call sits outside the row loop · **refuted** (the candidate cited a tree that does not exist here; at this head the memo and the hoist are in place)
  - V5 — F-cand-5 same-holder `claimLease` no-op leaves a pending cursor untouched · reviewer review-code pass · HEAD a6195c84b0fe · recheck: source read at dispatch.ts:533-536 + the SPEC's S5 same-holder idempotence clause (the early-return IS the reviewed contract) · **refuted** (the cited `src/flow/relay/Packet.ts` path does not exist in this tree)
  - V6 — F-cand-6 cross-suite refusal-prose coupling · reviewer review-code pass · HEAD a6195c84b0fe · recheck: both suites pin their own prose independently; no harmonized-contract coupling exists in this tree · **refuted** (cited SHAs `abc781f26`/`4b89d963` are not this branch's)
- **G2** — 2026-12-30, GATE-RAN · HEAD a62705462 · the review's gate run as producer (gate-producer@1) — full local gate 15 passed/1 failed (test-economy-diet's lone red = the pre-existing index-document #1156 row, differential-baseline PRE-EXISTING), manifest digest b9b0ecbdbb7e

## Next

P1–P7 landed (legs 1–7): S1 relay cursor/refusal/reality probe, S2 journal git-base chain +
header validity + commitlint-safe subjects, S3 session-close idempotency + stall
cooperation, S4 readers accepting the emitted shapes + budget advisory + calibrated ceiling,
S5 checkout lease claim row + stale-lease TTL, P6 docs carriers, P7 verification. The
coherence-review leg remains: push the branch, open the PR with `Closes #1161` (the unit doc as
verification record), run `/review-change` and post the receipt at the PR head, record
`Review: receipt current at <40-hex>[ · pr <url>]`, close the three review-leg obligations
(`OB27`, `OB29`, `OB30`) with the review R-rows, and run `runner relay check` to PASS before
`State: Complete`.

## References

- Issue: https://github.com/gtrabanco/agentic-workflow/issues/1161 (milestone 5.1.0, tracker #1024)
- Roadmap precedent: #1150 (pin-drift-fold) → merged PR #1160 — one branch, one PR, one commit per
  slice.
- Field audit: `docs/research/2026-12-29-ceremony-cross-project-audit/` (the evidence the
  acceptance repros derive from).
- The closed ceremony CLI: `docs/fix/338-closed-ceremony-cli/SPEC.md` (the `ceremony` vocabulary's
  owner).

## Branch

`fix/1161-ceremony-carriers-fold`

## Depends on

Empty — no dependency outside this fold's internal slices (soft order S1 before S5 is handled by
P1→P5's landing order inside this unit).

## Regression scope

| Scenario | Test/command that verifies it |
|---|---|
| pi package spawns the crate at its pinned version for every subcommand used by the lane | `packages/pi-agentic-workflow/test/skill-parity.test.ts` + `typecheck` |
| relay packets dispatched on a pi-web session still reach their conductor's spawn | pi-web session-dispatch v1 smoke, in relay-check's existing transport block |
| schema package's dist rebuild stays green for the root suites | `bun scripts/package-build.ts packages/agentic-workflow-schema` |
| workflow-status envelope never crashes on a dirty tree mid-fold | `packages/agentic-workflow/test/workflow-status.test.ts` |
| crates' existing suites (relay packet, journal write, session-close, staged-verification) pass unchanged | `node scripts/run-root-suite.ts` |

## Next

P1–P7 landed (legs 1–7): S1 relay cursor/refusal/reality probe, S2 journal git-base chain +
header validity + commitlint-safe subjects, S3 session-close idempotency + stall
cooperation, S4 readers accepting the emitted shapes + budget advisory + calibrated ceiling,
S5 checkout lease claim row + stale-lease TTL, P6 docs carriers, P7 verification. The
coherence-review leg remains: push the branch, open the PR with `Closes #1161` (the unit doc as
verification record), run `/review-change` and post the receipt at the PR head, record
`Review: receipt current at <40-hex>[ · pr <url>]`, close the three review-leg obligations
(`OB27`, `OB29`, `OB30`) with the review R-rows, and run `runner relay check` to PASS before
`State: Complete`.

## References

- Issue: https://github.com/gtrabanco/agentic-workflow/issues/1161 (milestone 5.1.0, tracker #1024)
- Roadmap precedent: #1150 (pin-drift-fold) → merged PR #1160 — one branch, one PR, one commit per
  slice.
- Field audit: `docs/research/2026-12-29-ceremony-cross-project-audit/` (the evidence the
  acceptance repros derive from).
- The closed ceremony CLI: `docs/fix/338-closed-ceremony-cli/SPEC.md` (the `ceremony` vocabulary's
  owner).

## Branch

`fix/1161-ceremony-carriers-fold`

## Depends on

Empty — no dependency outside this fold's internal slices (soft order S1 before S5 is handled by
P1→P5's landing order inside this unit).

## Regression scope

| Scenario | Test/command that verifies it |
|---|---|
| pi package spawns the crate at its pinned version for every subcommand used by the lane | `packages/pi-agentic-workflow/test/skill-parity.test.ts` + `typecheck` |
| relay packets dispatched on a pi-web session still reach their conductor's spawn | pi-web session-dispatch v1 smoke, in relay-check's existing transport block |
| schema package's dist rebuild stays green for the root suites | `bun scripts/package-build.ts packages/agentic-workflow-schema` |
| workflow-status envelope never crashes on a dirty tree mid-fold | `packages/agentic-workflow/test/workflow-status.test.ts` |
| crates' existing suites (relay packet, journal write, session-close, staged-verification) pass unchanged | `node scripts/run-root-suite.ts` |
