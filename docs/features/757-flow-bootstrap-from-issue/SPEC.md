---
type: feature
scope: standard
ac-hash: 55970aaba9a0f431d2acdd7155d2dd5fafe72f78f780d3043b9adde822006b26
roadmap_summary: /flow bootstrap from a tracked issue — consume unit-route's plan-from-issue and demote /unit-lane to the internal conductor in pi docs
---

# 757 — flow-bootstrap-from-issue

> One-line: /flow and /draft can bootstrap from a tracked issue number — consume unit-route's plan-from-issue route and demote /unit-lane to internal conductor in docs.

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

## Specs

Requirements, each numbered `S#` and quoting the requester's own words verbatim.

**S1 — /flow bootstrap from a tracked issue number.**
> /flow and /draft can only start from an existing unit folder — resolveUnit fails with unknown unit before the router is ever asked. Yet the router (unit-route) already answers the exact case: a bare issue number with no folder resolves through plan-from-issue to the lane invocation (/unit-lane --fix <n> for the fix index, /unit-lane --from-issue <n> for a roadmap feature row). The driver does not consume that branch. Fix: when the token does not resolve to a folder, ask the router; when it answers plan-from-issue, hand that lane invocation over exactly as it prints it.

**S2 — /draft bootstrap from a tracked issue number.**
> Same bootstrap as /flow: the driver accepts a tracked issue number and hands off the router's plan-from-issue lane invocation.

**S3 — Demote /unit-lane to internal conductor in docs.**
> Re-document the pi command surface so /unit-lane is presented as the internal conductor (the portable SKILL.md flow and /draft hand planning steps to), with /flow and /draft as the user-facing entries — first-class, in narrative flow order per the repo's conventions.

**S4 — Exit codes and refusal grammar stay the driver's.**
> The two bridges (issue tracked in fix index; issue referenced by a roadmap feature row; unknown number) each have an observable outcome, never a silent guess.

**S5 — Update suites.**
> packages/agentic-workflow/test/flow.test.mjs (bootstrap cases + refusal cases) and the pi door's flow-command.test.mjs updated in the same change; sibling red-first ordering per IR4 if a new script appears (none expected).

**S6 — Consume router's answer only, no second router.**
> --yes, --retriage, --record semantics unchanged on the folder-resolved path; refinements explicitly rejected by #669's decisions (D4/D6: no second router) still hold — this consumes the router's answer, it does not re-decide.

## Acceptance criteria

Induced from the owner-authored issue's own scenarios (#757 §Acceptance criteria,
read verbatim by `runner forge-read issue 757 --json`, 2026-11-30) plus the Goal's
"both accept a tracked issue or roadmap number as the seed". Each reader scenario
induces the AC it names; the validator is the test/case that pins it.

- **AC1** — `agentic-workflow flow 752` (a roadmap-referenced issue with no unit
  folder) does not fail with `unknown unit`; it prints the router's
  `plan-from-issue` hand-off (`/unit-lane --from-issue 752`) as its `next:` and
  stops. The identical answer for a fix-index issue names `--fix`. (scenario:
  the owner seeds /flow from a tracked issue; validator: the bootstrap cases in
  `packages/agentic-workflow/test/flow.test.mjs`)
- **AC2** — an issue number tracked in neither surface still refuses
  `unknown unit` (exit 1) — fail-closed, unchanged. (scenario: the owner types a
  number the indexes do not know; validator: the refusal case in
  `flow.test.mjs`)
- **AC3** — with the folder created afterwards, `/flow <NN-slug>` resumes normally
  — the existing folder-resolved behaviour pinned by the same suite.
  (scenario: the owner re-runs after triage created the unit folder; validator:
  the existing resume case in `flow.test.mjs`)
- **AC4** — the pi package's command docs and the LIFECYCLE decision tree present
  `/flow` and `/draft` as the user entries and `/unit-lane` as the internal
  conductor; no rendered-facts or normative-surface row regresses
  (`bun scripts/local-gate.mjs` green). (scenario: a reader decides which entry
  to use from the docs alone; validator: `bun scripts/local-gate.mjs` exit 0 +
  the doc re-read)
- **AC5** — no second router exists: the driver reads `computeRoute`'s answer
  only (D4/D6 hold — this consumes the router's answer, it never re-decides).
  (scenario: the route stays single-authored; validator: the bootstrap cases
  assert the emitted command is the router's own `next:` verbatim)
- **AC6** — `agentic-workflow draft <tracked-issue>` hands the same
  `plan-from-issue` lane invocation over (`/unit-lane --fix <n>` or
  `/unit-lane --from-issue <n>`), exactly as the router prints it. (scenario:
  the owner seeds /draft from a tracked issue; validator: the bootstrap case for
  the draft entry in `flow.test.mjs`)

## Impact

What the change touches beyond its own files: the flow driver (flow.mjs), the unit-route router, the pi package's command door, and all pi/docs surfaces.

## Surfaces

- `packages/agentic-workflow`
- `packages/pi-agentic-workflow`
- `docs`

## Retirements

- **Docs demotion (P5 carries it)** — `/unit-lane` as the user-facing first entry
  in the pi command docs → demoted to the internal conductor (the portable
  `SKILL.md` flow `/draft` hands planning steps to, and the non-pi entry).
  Retirement pieces in the P5 task: the negative-capability pin (no doc names
  `/unit-lane` as the user's first entry), the sweep grep, the before/after
  reference counts.
- **Code surfaces: nothing is removed** — the bootstrap is strictly additive
  over the driver and the router; the anti-divergence receipt is the computed
  surface inventory (`residual-classify --inventory --base main`, run
  2026-11-30: `rows: []` — no added surface ships without a consumer; the code
  answer is therefore exactly `none — the design states why nothing can be
  removed`, with the inventory as its anti-divergence receipt).

The path-protection declaration the checkpoint gate reads (Tier 1, `path-policy.mjs`):

```text
path-protection-plan@1
freeze-after: none
kind | path | justification
not-created | packages/agentic-workflow/test/flow.test.mjs | modified, never created — the suite pre-exists this unit; every phase that touches it records its justification row in decisions.md
not-created | packages/pi-agentic-workflow/test/flow-command.test.mjs | modified at P4, never created — the same shape
```

No protected path is created and none is deleted: the bootstrap is strictly additive over two source files, the suite cases land as edits to the existing files, and only test-file modifications need phase-local justification records.

## Non-goals

- No command-name change, removal or rename — the two doors keep their names.
- No /draft semantics change (--stop-after plan in force, --yes dropped) — unchanged.
- No loop/seven-step-per-invocation semantics — owned by the separate decision issue (#758).
- No adapter sources beyond the two the router already resolves.

## Risk tier

The unit's ceremony is proportional to risk, and the tier is **computed, never chosen**: `runner ceremony tier classify` reads the change's paths and contents and emits `passive | standard | high` (owner: `skills/execute-phase/references/risk-tiers.md`, block `risk-tier-verdict@1`).

- **`standard`** — the ceremony this document describes.

**Task Size = Understood + Contained risk + Resumable-from-diff.**

- **Tier** — `standard` (runner ceremony tier classify 2026-11-30; `reason_kind: empty-change`, fail-closed upward because no path was named) · **Task Size** — understood: true, contained_risk: contained, resumable_from_diff: true (ceremony: unit-doc · verification: gates)
- **Named high-risk item** — `none — not a high-tier unit` (signals: [])

## Future

Ideas the user deferred ("down the road I'd like…"), captured verbatim with a date and a status.

- The unknown-number refusal (an issue that exists on the forge but matches no index row) should read the forge directly — v1 reads the index only; reading the forge live is a triage-time concern (triage-issue), not a driver one.
- The --json envelope (currently a zero-consumer surface, 669 known-issue row 4) gains this decision; if a consumer settles there, that row's debt trigger fires.

## Future cost

- The --json envelope may gain a consumer; the debt trigger from #669 row 4 must be addressed if so.
- The router's plan-from-issue grammar is a normative surface; any change must be reflected in normative-surfaces@1.

## Applicable tests

The tests this unit will run (triage-decided).

- `bun test packages/agentic-workflow/test/flow.test.mjs` (bootstrap + refusal cases)
- `bun test packages/pi-agentic-workflow/test/flow-command.test.mjs`
- `bun scripts/run-root-suite.mjs` (node-compatible subset)
- `bun scripts/local-gate.mjs` (rendered-facts and normative-surface integrity)
- `runner unit-route --triage <test-slug> --json` (router still answers correctly)

## Known pre-existing issues

- **#669** — deterministic lane driver (parent: #669 S2 "the model only executes the step it is handed"; D4/D6: no second router). Affects: this unit constrains itself to the router's plan-from-issue answer, never re-decides.
- **#758** — loop semantics decision (related: soft order, done · [#767](https://github.com/gtrabanco/agentic-workflow/pull/767) — changed from "open" at research 2026-11-30). Does not affect: this unit works regardless of the loop decision.
- **#319** — location index consolidation (F34: plan-from-issue route). Affects: this unit's underlying route resolution depends on #319's lane invocation paths.

Research uncertainties (2026-11-30, the research step; design-owner items, never guessed):
- After a bootstrap hand-off there **is no unit doc**, so the driver's `sense` path (`runTriage`, `unitFacts`) cannot run — whether the bootstrap decision is a separate early branch (before any doc read) or a degraded decision block is a design-tier choice.
- Whether the `/draft` bootstrap differs from the `/flow` bootstrap once the lane command is handed over (the lane stops at the execution hand-off anyway) — design-tier.
- The exact refusal wording for a number in neither index (v1: index-only reads; forge live reads stay a `## Future` row).

## Tasks

P1…Pn with stable IDs, one line each, smallest first. Dependency-topological first, smallest inside a ready set; one phase = one commit.

- P1 — flow.mjs bootstrap branch: on `resolveUnit` returning no matches for a numeric token, consult the router's plan-from-issue resolution through a single-owner path (a pure exported helper inside `unit-route.mjs` that `computeRoute` itself delegates to — assumption A3, no second router) and print the `flow@1` decision block carrying the router's own command as `next:` and `next-step: plan` with the route's read-set, then stop; an untracked number keeps `fail(1, unknown unit: <n>)` unchanged (validator: `bun test packages/agentic-workflow/test/flow.test.mjs` — the roadmap-row bootstrap case prints the router's `--from-issue` command verbatim, exit 0)
  (Implements: S1, S4, S6)
  - Relevant files: packages/agentic-workflow/src/runner/flow.mjs, packages/agentic-workflow/src/runner/unit-route.mjs
- P2 — /draft over the same edit: the draft entry (which runs this program with `--stop-after plan` composed by the door) prints the same router lane invocation with no stop semantics invented — the plan stop is a post-plan rule, and the bootstrap halts before any unit doc is read (validator: `bun test packages/agentic-workflow/test/flow.test.mjs` — the draft-entry bootstrap case prints the identical `next:` and exit 0)
  (Implements: S2, S4)
  - Relevant files: packages/agentic-workflow/src/runner/flow.mjs, docs/features/757-flow-bootstrap-from-issue/planning-obligations.md, docs/features/757-flow-bootstrap-from-issue/decisions.md
- P3 — flow.test.mjs bootstrap + refusal cases: `UNIT_ROUTE_REPO` fixtures with no unit folder — a roadmap-row issue prints `/unit-lane --from-issue <n>` exit 0; a fix-index issue prints `/unit-lane --fix <n>`; an untracked number exits 1 with no `FLOW` block and no `next:` (validator: `bun test packages/agentic-workflow/test/flow.test.mjs` exits 0 with the new cases)
  (Implements: S1, S4, S5)
  - Relevant files: packages/agentic-workflow/test/flow.test.mjs, docs/features/757-flow-bootstrap-from-issue/planning-obligations.md, docs/features/757-flow-bootstrap-from-issue/decisions.md
- P4 — pi door mirror: `flow-command.test.mjs` gains the bootstrap cases — a parsed bootstrap decision dispatches the router's lane command; the refusal surfaces by name (validator: `bun test packages/pi-agentic-workflow/test/flow-command.test.mjs` exits 0)
  (Implements: S1, S2, S5)
  - Relevant files: packages/pi-agentic-workflow/test/flow-command.test.mjs, packages/pi-agentic-workflow/src/extension/flow-command.ts
- P5 — docs demotion: pi README commands table presents `/flow` and `/draft` first-class in narrative flow order and `/unit-lane` as the internal conductor (the portable `SKILL.md` flow that `/draft` hands planning steps to, and the non-pi entry); `docs/workflow/SKILLS.md` flow narrative and `docs/workflow/LIFECYCLE.md` decision tree take a `<unit|issue>` seed with the three bridge outcomes named. Retirement pieces: negative-capability pin — no doc names `/unit-lane` as the user's first entry (validator: `rg -c 'The adaptive unit lane' docs/workflow/SKILLS.md` and the pi README's friendly-commands list no longer leads `/unit-lane`); sweep grep `rg -n "/unit-lane" packages/pi-agentic-workflow/README.md docs/workflow/SKILLS.md docs/workflow/LIFECYCLE.md`; before/after counts recorded in the evidence row (Implements: S3; validators: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S3)
  - Relevant files: packages/pi-agentic-workflow/README.md, docs/workflow/SKILLS.md, docs/workflow/LIFECYCLE.md, docs/workflow/SKILL_CONTEXT_BUDGETS.json
- P6 — verification: the whole unit (validator: `bun scripts/run-root-suite.mjs` exits 0)
  (Implements: S1, S2, S3, S4, S5, S6)
  - Relevant files: packages/agentic-workflow/src/runner/flow.mjs, packages/agentic-workflow/src/runner/unit-route.mjs
- P7 — release settle: after the PR exists, settle roadmap row 757 via the crate's writer (`runner roadmap rowUpsert`, status `done · [#PR]`, every other cell preserved; never a hand edit of the table) (validator: `runner roadmap-settle` exits 0)
  (Implements: S1, S2, S3, S4, S5, S6)
  - Relevant files: docs/ROADMAP.md

- **E1** — 2026-11-30, `runner memory probe` · exit 0 · `MEMORY PROBE — degraded` — http-health/mcp-runner/binary-version/sync-staleness/instance-id ok; `session-ambiguity · failed:doctor-error · sync_target_closed_space: 20 finding(s) detected.` Degradation recorded; the layer stays usable and the unit keeps working.
- **E2** — 2026-11-30, `runner ceremony tier classify` · exit 0 · tier `standard`, task_size: understood/contained/resumable (unit-doc ceremony, gates verification), signals `[]`.
- **E3** — 2026-11-30, `runner unit-route --triage 757` · exit 0 · the triage block pasted verbatim into `## Triaged steps` above (authoritative step list; `Skipped: release: small scope`).
- **E4** — 2026-11-30, `runner elicitation check --bank skills/unit-lane/references/ELICITATION.md --spec docs/pre-spec/2026-11-30-757-flow-bootstrap-from-issue.md` · exit 0 · `ELICITATION CHECK PASS — 5 row(s) · 0 question(s) · feature`.
- **E5** — 2026-11-30, `runner test-impact --base origin/main` — after the docs-only lane-state change: verdict `empty` (no executable path changed — no TDD ceremony this commit; recorded per `skills/execute-phase/references/TEST_IMPACT.md`).
- **E6** — 2026-11-30, research **skipped-research exit** — the repository answers the unit's descriptive questions at `path:line`, no external fetch owed: (1) the seam: `resolveUnit` no-match fails `unknown unit` before the router is asked — `packages/agentic-workflow/src/runner/flow.mjs:415-416`; (2) the router already answers the no-folder numeric token — fix-index number → `/unit-lane --fix <n>`, roadmap row → `/unit-lane --from-issue <n>`, an untracked number → exit 1 — `packages/agentic-workflow/src/runner/unit-route.mjs:1213-1226`; (3) `/draft` and `/flow` are one program (`flow.mjs` header, `:6`). The two design-tier uncertainties stay open (see the § Known pre-existing-issues research block), never guessed from this receipt.

### Planning evidence

Sizing: S/XS home — the planning-evidence ledger embeds in this doc (no `planning-evidence.md` file). The obligations ledger moved to the separate-file shape at P1 (2026-11-30): the relay-obligations reader (`Packet.mjs obligationsOf`) consumes only `planning-obligations.md`, so its exit-0 check was refused against the embedded shape; the table lives in [planning-obligations.md](planning-obligations.md) now (IR11: the file is the owner, this section points).

One row per Engineering claim (the closed column order and vocabularies are owned by `skills/pre-execution-review/references/LEDGERS.md`).

| id | claim | source | provenance | certainty |
|---|---|---|---|---|
| PE-001 | `computeRoute` fails the process inside its own body (its `fail()` exits) for an untracked token, so the driver's pre-filter with `resolveUnit` + numeric guard must run before the consult, or the refusal would arrive in the router's frame instead of the driver's `FLOW REFUSAL` grammar (S4) | `packages/agentic-workflow/src/runner/unit-route.mjs:1234-1237`, `packages/agentic-workflow/src/runner/flow.mjs:139-141`; the repair rides assumption A3 (decisions.md) | repository | confirmed |
| PE-002 | the pi door dispatches only from the block's `next:` / `next-step:` fields, so the bootstrap keeps the `flow@1` block shape for the door to hand the lane command over | `packages/pi-agentic-workflow/src/extension/flow-command.ts:104-115,190-214` | repository | confirmed |
| PE-003 | the fixture mechanism for the new suite cases is `UNIT_ROUTE_REPO` throwaway trees (with `PI_WEB_SESSION` cleared) — no committed fixture tree exists | `packages/agentic-workflow/test/flow.test.mjs:15-44,155` | repository | confirmed |
| PE-004 | `/draft` is the same program with `--stop-after plan` always composed and `--yes` dropped at the door; the driver's explicit stop is honoured whatever `--yes` says | `packages/pi-agentic-workflow/src/extension/flow-command.ts:63-87`, `packages/agentic-workflow/src/runner/flow.mjs:65-72` | repository | confirmed |
| PE-005 | the docs demotion retires no code surface: `/unit-lane` stays a discoverable, invocable skill (the portable conductor); only its presentation rank in pi docs moves | `docs/workflow/SKILLS.md:68-83`; #757 §Out of scope | owner answer | confirmed |
| PE-006 | `fixIndexIssues`/`roadmapIssues` are the router's internal index readers consulted only inside `unit-route.mjs` today — the extraction keeps them router-owned | `packages/agentic-workflow/src/runner/unit-route.mjs:1213-1226` | repository | confirmed |

### Obligations

The obligations ledger lives beside this document in [planning-obligations.md](planning-obligations.md) (the relay-obligations reader's own carrier; kept by `retention-declaration@1`) — this section points, never copies (IR11).

## Triaged steps

```text
TRIAGE — 757-flow-bootstrap-from-issue (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: release: small scope
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: complete
```

The block is the machine's authoritative step list, re-pasted verbatim from `runner unit-route --triage 757-flow-bootstrap-from-issue` at the fold of F4 — the leg-0 paste predated the `Budget:`, `Fused:` and relay annotations the machine now answers, and the lineage gate refused the paste until it reproduced the re-derivation. The lane never re-derives or reorders the machine's list: `Steps:` and `Skipped:` are word-identical to the original paste; the fused annotation is what the machine answers today (the design and plan steps were carried in separated lane commits, `878fa05a9` and `3d47c48a6`). Release skipped (small scope); its work (branch hygiene, PR creation, forge reconciliation) still ran as part of the close-out ladder and the release-shaped tasks.

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed yet.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

Append-only. `L1` is the request verbatim; every later line carries one kind token from the closed set.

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

- **L1** — 2026-11-28, the request, verbatim:
  ```
  /flow bootstrap from a tracked issue — consume unit-route's plan-from-issue and demote /unit-lane to the internal conductor in pi docs
  ```
- **L2** — 2026-11-30, `unit-lane --from-issue #757` re-enters the lane in the worktree `feat/757-flow-bootstrap-from-issue` (SPEC committed at `35aa9a686`, roadmap row 757 `idea`); the lane resumes at triage.
- **P1** — 2026-11-30, lane state bootstrapped: pre-spec written and checked (E4), tier verdict read (E2), triage pasted (E3), memory probed degraded (E1), decisions.md opened with no open questions → `2159740bf`, next: the `research` step.
- **P2** — 2026-11-30, `research` step ran as a skipped-research exit (E6): repo-answered receipts at `flow.mjs:415-416`, `unit-route.mjs:1213-1226`, `flow.mjs:6`; three design-tier uncertainties recorded in § Known pre-existing issues → `761213b67`, next: the `design` step.
- **P3** — 2026-11-30, `design` step: provenance search journaled (sources.md INV-001…INV-013); the three research uncertainties closed on tier-0 owner answers, no questions owed; `## Acceptance criteria` induced from #757's scenarios (AC1–AC6) and frozen (`ac-hash: 55970aab…`); assumptions A1/A2 and the `residual-promise@1` row recorded in decisions.md; BRIEF.md written; `agentic-workflow verify SPEC.md` → ok, no violations → `878fa05a9`, next: the `plan` step.
- **E7** — 2026-11-30, `bun packages/agentic-workflow/bin/agentic-workflow.mjs verify docs/features/757-flow-bootstrap-from-issue/SPEC.md` · exit 0 · `"ok": true`, violations `[]`.
- **P4** — 2026-11-30, `plan` step: delta claims journaled (sources.md CLAIM-001…004) and swept (no `contradicts` hit); assumption A3 recorded (single-owner consumption shape, PE-001); tasks cut fresh P1–P7 (every bullet `(Implements: S…)` with a backticked validator; P2's `draft.mjs` citation carried into `flow.mjs`); both planning ledgers cut embedded (S/XS home); roadmap row 757 → `planned` via `runner roadmap rowUpsert --expect` (CAS: `841c3f10`); phase-lint PASS 6/6 across seven phases, doc findings resolved; `verify` receipt E7 still ok → commit, next: the execution hand-off. The `## Acceptance criteria` section is untouched since the design freeze — `ac-hash` recomputes `match`.
- **E8** — 2026-11-30, `bun packages/agentic-workflow/bin/agentic-workflow.mjs test-impact --base 3d47c48a6` · exit 0 · `TEST IMPACT — targeted`, tier rg, changed 3 / executable 3, suites (10) from path: `flow.test.mjs` (the phase's validator), `scripts/unit-route.test.mjs` (the router's), plus the eight path-matched suites run below (symbols: `renderBootstrap`, `resolvePlanFromIssue`).
- **E9** — 2026-11-30, red (tests-first): `bun test packages/agentic-workflow/test/flow.test.mjs` · exit 1 · 16 pass / 1 fail — the new roadmap bootstrap case failed on the unimplemented branch: `AssertionError: FLOW REFUSAL — unknown unit: 752`, `1 !== 0`; the untracked-refusal pin and all fifteen pre-existing cases were green (justifies: the roadmap bridge of AC1/O1 — the failing first run is the moment the obligation is named).
- **E10** — 2026-11-30, green: same command · exit 0 · 17 pass / 0 fail — the roadmap bootstrap case asserts `next: /unit-lane --from-issue 752` byte-for-byte, exit 0, `stop: none`, no approval block, read-set `docs/ROADMAP.md`.
- **E11** — 2026-11-30, the targeted set, per TEST-IMPACT's block: flow.test.mjs 17/0 · scripts/unit-route.test.mjs 64/0 · findings-carrier 8/0 · index-document 10/0 · ledger-ownership 15/0 · batch-scheduler 106/0 · lane-era-lineage 24/0 · normative-drift 24/0 · unit-doc-contract 21/0 · review-loop-discipline aggregate `PASS` (its bun registration runs one suite-level test, `0 pass / 0 fail` reporting is its shape) — all exit 0.
- **E12** — 2026-11-30, live receipts: `flow 746` (real repo: roadmap issue, no folder) · exit 0 · `next: /unit-lane --from-issue 746`, `next-step: plan`, `stop: none`, read-set `docs/ROADMAP.md`, fingerprint identical across two runs; `flow 752` · exit 0 · the folder-resolved path unchanged (AC3); `flow 31337` · exit 1 · `FLOW REFUSAL — unknown unit: 31337`; `rg -c "fixIndexIssues\|roadmapIssues" packages/agentic-workflow/src/runner/flow.mjs` · no match (exit 1) — O7's read-never-re-decides shape held at the phase (the review R-run re-reads the diff).
- **P5** — 2026-11-30 16:06 — phase **P1 (implement)**: `resolvePlanFromIssue` extracted in `unit-route.mjs` as the plan-from-issue resolution's single owner (`computeRoute` delegates; pure, never fails the process — assumption A3's shape), and the driver's bootstrap branch in `flow.mjs` consults it on a no-folder numeric token before any doc read, prints the `flow@1` block carrying the router's answer (`next:` verbatim, `next-step: plan`, the route's read-set) and returns; `--stop-after plan` composes nothing there (the plan stop is post-plan), an untracked number keeps `unknown unit` exit 1. Tests-first: the roadmap bootstrap case and the untracked-refusal pin landed before the implementation (red E9 → green E10); the fix-index case waits for P3 (its own task bullet). Carrier repairs recorded on the way: `path-protection-plan@1` declaration added (the checkpoint gate refused without it), the obligations ledger extracted to `planning-obligations.md` (the relay-obligations reader's separate-file shape, noted in decisions.md), P2's `Relevant files` gains the ledger path → `7cf990c19` (the phase's code commit; this record commit carries the line) — next: P2 (the draft entry over the same edit).
- **E13** — 2026-11-30, `bun test packages/agentic-workflow/test/flow.test.mjs` · exit 0 · 18 pass / 0 fail — the new draft-entry case (O4) asserts byte-identical stdout against the plain bootstrap (`next: /unit-lane --from-issue 752` verbatim, `stop: none`, no approval block even under `--stop-after plan`); its first run is green because it pins the branch P1's phase already implemented — coverage-only, per the phase's justification row in decisions.md (no assertion touched, none weakened).
- **E14** — 2026-11-30, live receipts: `bun packages/agentic-workflow/bin/agentic-workflow.mjs flow 746` · exit 0 · `next: /unit-lane --from-issue 746`, `stop: none`; the same token with `--stop-after plan` (what the pi door composes for `/draft`, PE-004) · exit 0 · stdout diff empty against the plain run — the draft entry composes nothing at bootstrap: the plan stop is a post-plan rule and the bootstrap halts before any unit doc is read.
- **E15** — 2026-11-30, `bun test packages/agentic-workflow/test/flow.test.mjs` · exit 0 · 19 pass / 0 fail — the new fix-index bridge case (O2) asserts `next: /unit-lane --fix 503` verbatim, exit 0, `stop: none`, `next-step: plan`, no approval block, read-set empty (`docs/fix/README.md` absent in the fixture tree); the untracked-refusal case completing O3 (exit 1, `FLOW REFUSAL — unknown unit: 999`, no stdout) stays green unchanged in the same run. Both cases green on first-expectation: O2's branch has answered since P1's `7cf990c19`, O3's case has been in the suite since P1's untracked-refusal pin — the test's own earlier mis-assertion (empty read set vs the helper's `(none)` rendering) was repaired inside the case before its first pass, never a pre-existing assertion.
- **E16** — 2026-11-30, live receipts (real repo): `flow 663` (a pending fix-index row with no unit folder) · exit 0 · `next: /unit-lane --fix 663`, `next-step: plan`, `stop: none`, read-set `docs/fix/README.md` (the real index carries it) · `flow 999999` · exit 1 · stdout empty · `FLOW REFUSAL — unknown unit: 999999` — the fix bridge and the fail-closed refusal hold on the real tree.
- **G1** — 2026-11-30, HEAD `86ebc3471eec6ae90c5b1f012724c4d8446dbbea` (the base commit with the phase's working tree) — phase P2's pre/post gate battery, all exit 0: `phase-lint` PASS 7/7 (fingerprint `d3e81e0e735d44986db9ed873393fc462b924990edbff119a9f888ddf66d65fc`); `path-guard --phase P2 --base 86ebc3471` · pass — justified (2 justification rows, checked 2; degraded missing-config: shipped defaults); `diff-guard --base 86ebc3471` · PASS 26 lines / 4 files; `relevant-files <unit-doc> --base 86ebc3471` · pass (covered 3, unlogged 0); `test-impact --base 86ebc3471` · targeted (executable 1 — `flow.test.mjs`, the phase's validator; suite-fallback reason `no suite matched the 0 touched symbol(s)`); `relay check` · PASS.
- **G2** — 2026-11-30, HEAD `d6d590c6f33ae1cfdd0ffb962317153c184a913f` (the base commit with the phase's working tree) — phase P3's gate battery, all exit 0: `phase-lint` PASS 7/7 (fingerprint `d3e81e0e735d44986db9ed873393fc462b924990edbff119a9f888ddf66d65fc`, unchanged — the phase edits no Tasks bullet); `path-guard --phase P3 --base d6d590c6f` · pass — justified (justification rows: 4, checked 4; degraded missing-config: shipped defaults); `diff-guard --base d6d590c6f` · PASS 42 lines / 4 files (limit 8); `relevant-files <unit-doc> --base d6d590c6f` · pass (covered 3, logged 0, unlogged 0 — the 4th changed file is the unit doc itself); `test-impact --base d6d590c6f` · targeted (executable 1 — `flow.test.mjs`, the phase's validator; suite-fallback reason `no suite matched the 0 touched symbol(s)`); `relay check` · PASS (fingerprint `201f7330d0b88828`); `relay obligations` · exit 1 · 8 rows, verified 4 (O1–O4), open 4 (O5–O8 planned) — the known fail-closed mid-unit shape, not a phase gate.
- **P6** — 2026-11-30 16:14 — phase **P2 (implement, test-only)**: the draft-entry bootstrap case landed in `flow.test.mjs` — the driver prints the identical `flow@1` block with and without `--stop-after plan` (the plan stop is a post-plan rule; no stop semantics invented at bootstrap), so `/draft` seeded from a tracked issue hands the router's lane invocation over exactly as `/flow` does (O4 verified; AC6's roadmap-row shape). No code change: the branch P1 built already returns before any stop composition. Phase-close appends: decisions.md's path-protection record block gains P2's justification row before the suite edit (the checkpoint gate's order), and P2's `Relevant files` gains decisions.md (the relevant-files gate named it at phase close) → `12c85a252` (the phase's commit; this record commit carries the line) — next: P3 (the fix-index bridge case O2 + the dedicated refusal case O3).
- **P7** — 2026-11-30 16:32 — phase **P3 (implement, test-only)**: the fix-index bridge case landed in `flow.test.mjs` — a fix-index number with no unit folder prints `next: /unit-lane --fix 503` verbatim, exit 0, `stop: none`, `next-step: plan`, empty read-set (the fixture's `docs/fix` carries no README) — the third bridge outcome of S1/S4 (O2 verified; the rejection case completing O3 was already in the suite since P1's untracked-refusal pin and stayed green unchanged in the same run, O3 verified). No code change: `resolvePlanFromIssue`'s fix-index branch has answered since `7cf990c19`. Phase-close appends before the suite edit: decisions.md's path-protection record block gains P3's justification rows; at phase close the obligations ledger marks O2/O3 verified and repairs its one recorded drift (O5's `phase` cell P3 → P4, the Tasks bullets are the plan — noted in decisions.md); the P3 `Relevant files` gains the ledger and decisions paths (the relevant-files gate named them) → `296b69f94` (the phase's commit; this record commit carries the line) — next: P4 (the pi door mirror).
- **E17** — 2026-11-30, `bun test packages/pi-agentic-workflow/test/flow-command.test.mjs` · exit 0 · 12 pass / 0 fail — the three new door-mirror cases (O5): a bootstrap decision dispatches the router's lane command byte-for-byte on both bridges (`next: /unit-lane --from-issue 752` and `next: /unit-lane --fix 663`, blocks mirroring the driver's own `renderBootstrap` shape), `/draft` still composes its explicit `--stop-after plan` and dispatches the same planning hand-off (a bootstrap's `next-step: plan` is in the door's `PLANNING_STEPS`), and a bootstrap refusal surfaces by name (`FLOW REFUSAL — unknown unit: 999999`, exit 1) on both doors with nothing dispatched. All green on first-expectation: the door code (PE-002) has dispatched the block's `next:` verbatim since the door's own initial suite — coverage-only, per decisions.md's P4 justification rows landed before the suite edit.
- **E18** — 2026-11-30, live receipts (real repo, the door's own compiled `parseDecision` over a real driver run): `flow 663` · exit 0 · block parsed to `next: /unit-lane --fix 663`, `next-step: plan`, `stop: none` — exactly the command the router's `plan-from-issue` answer names, handed verbatim to the dispatch seam · `flow 999999` · exit 1 · stdout empty · `FLOW REFUSAL — unknown unit: 999999` — the refusal reaches the door's error surface by name.
- **G3** — 2026-11-30, HEAD `cfd9d526954ef93aa70996587760ec5ec0b123e5` (the base commit with the phase's working tree) — phase P4's pre/post gate battery: `phase-lint` PASS 7/7 (fingerprint `d3e81e0e735d44986db9ed873393fc462b924990edbff119a9f888ddf66d65fc`, unchanged); `relay check` · PASS; `path-guard --phase P4 --base cfd9d5269` · exit 0 · pass — justified (checked 2; degraded missing-config: shipped defaults); `diff-guard --base cfd9d5269` · exit 0 · PASS 48 lines / 2 files (limit 8); `relevant-files <unit-doc> --base cfd9d5269` · exit 0 · pass (covered 2, logged 0, unlogged 0); `test-impact --base cfd9d5269` · targeted (executable 1 — `flow-command.test.mjs`, the phase's validator; suite-fallback reason `no suite matched the 0 touched symbol(s)`); `relay obligations` · FAIL verdict on open O6–O8 planned (exit 0 print) — the known fail-closed mid-unit shape, not a phase gate.
- **E19** — 2026-11-30, `bun scripts/check-skill-context.mjs --documents` · exit 0 · PASS 8 budgeted documents — `docs/workflow/LIFECYCLE.md` re-measured 219 lines / 2,800 est against its cut ceiling (215 / 2,589): the ceilings are re-based in `docs/workflow/SKILL_CONTEXT_BUDGETS.json` by the manifest's own ceil × 1.10 arithmetic to 241 / 3,080, the growth source (the tracked-issue seed prose, P5) recorded in that row's `sources`. The `documents` section has no emitter, so the row is a recorded hand edit per the manifest's own rule.
- **E20** — 2026-11-30, the retirement pins, live: `rg -c 'The adaptive unit lane' docs/workflow/SKILLS.md` → no match, exit 1 — the section presenting the lane as the entry is gone (the negative-capability pin holds); the pi README's friendly-commands bullet now leads with the doors (`/flow <unit>` / `/draft <unit>`), not `/unit-lane`. Before/after counts of the sweep grep `rg -c '/unit-lane'` per surface: pi README 2 → 2 (the commands-table conductor row and the `/flow` bootstrap row that names the lane command it hands over), `docs/workflow/SKILLS.md` 17 → 15 (the demoted section's heading and prose), `docs/workflow/LIFECYCLE.md` 13 → 16 — the last count grows because the bootstrap section and the decision tree name the *printed* lane commands (`/unit-lane --from-issue <n>` / `--fix <n>`), which are the driver's hand-off spellings, never a user entry; every retained spelling is either the conductor's own section or a printed hand-off.
- **G4** — 2026-11-30, HEAD `97926a11a4fdebabb9d1ed41f9304fe2e19864b6` (the work commit; the record commit carries this line) — phase P5's gate battery. Pre-work gates (working tree, `--base 8481d3feeb77cf0c99effe88e143aeb573e67b95`): `phase-lint` PASS 7/7 (fingerprint `d3e81e0e735d44986db9ed873393fc462b924990edbff119a9f888ddf66d65fc`, unchanged); `relay check 757` · PASS (fingerprint `34fc05404968061d`); `path-guard --phase P5 --base 8481d3fee` · exit 0 · pass — clean (checked 4; degraded missing-config: shipped defaults); `diff-guard --base 8481d3fee` · exit 0 · PASS 81 lines / 4 files (limit 8); `relevant-files` · exit 0 · pass — covered 4, unlogged 0 (the P5 `Relevant files` gained `docs/workflow/SKILL_CONTEXT_BUDGETS.json`, the gate-named file); `test-impact --base 8481d3fee` · targeted (executable 1 — the budgets manifest; the path-matched suites: check-skill-context 1/0 · guide-split 17/0 · promise-coherence 37/0 · shared-doc-merge 18/0 · pi skill-parity 8/0 — all exit 0). The phase's validator, `bun scripts/local-gate.mjs`: **exit 0 · PASS 21 steps** on the fifth run — four honest reds repaired first, in order: (1) `version-parity-content` — this branch's first local-gate run ever, and both shipped packages' content has changed since `origin/main` with no intent on file → the changeset route the gate itself names (`.changeset/757-flow-bootstrap-from-issue.md`, both packages `patch`, `lint-changeset` exit 0); (2) `docs-generated-projection` — `docs/generated/units.md` stale against the roadmap row the plan step re-planned (`idea` → `planned`) → re-emitted by `bun scripts/docs-generate.mjs`, the emitter its only writer; (3) root-suite `reading-coverage` — unit 757's own pre-spec had grown an unrowed in-scope file at P1 → read end-to-end and a `full` row added to the #646 second-read ledger, `bun scripts/reading-coverage.mjs --scope docs-skills` → covered, 0 findings; (4) the crate suite's three doc-index cases red only under this session's exported `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` provider vars — the AC13 fixtures premise is "no provider configured", and an ambient configured provider answers `unavailable-embeddings-not-indexed` instead; the branch touches no doc-index code (`git diff --name-only origin/main...HEAD -- packages/agentic-workflow/src` = `flow.mjs`, `unit-route.mjs`), so the red is an environment carryover, not branch code → the PASS run sheds the four vars (the crate suite is 91/91 green under either run's env); `relay obligations 757` · exit 1 · 8 rows, verified 5 (O1–O6), open 2 (O7–O8) — the known fail-closed mid-unit shape, not a phase gate.
- **P9** — 2026-11-30 18:40 — phase **P5 (docs)**: the demotion landed across the three surfaces — the pi README's friendly-commands bullet leads with the doors and its commands table names `/unit-lane` the internal conductor; `docs/workflow/SKILLS.md` retitles the lane section **The internal conductor** and names `/flow`/`/draft` the user entries (narrative flow order, the `<unit|issue>` seed named); `docs/workflow/LIFECYCLE.md` gains the bootstrap section (the three plan-from-issue outcomes) and its entries table and decision tree take the seed. Retirement pieces live (E20: the negative pin, the sweep, the before/after counts). Gate repairs riding the phase, each recorded in G4: the budgets re-base (E19), the changeset intent, the regenerated projection, the coverage row. AC4's doc half is done; O6 verified with E19/E20 + the local-gate receipt → work commit `97926a11a4fdebabb9d1ed41f9304fe2e19864b6` (the docs alone; this record commit carries the line) — next: P6 (the whole unit's verification, `bun scripts/run-root-suite.mjs`).

- **E21** — 2026-11-30, `env -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BASE_URL -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_API_KEY -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MODEL -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MAX_REQUEST_CHARS bun scripts/run-root-suite.mjs` (the four provider vars shed per G4's environment note) · exit 0 · root gate: 150 suite(s) · 4 worker(s) — every suite PASS, zero reds (O8's validator; HEAD at run `dadddd64752005c38f597f65e8c0724047d1b75b`).
- **E22** — 2026-11-30, the unit's own suites reproduced at the same HEAD (the root gate covers `scripts/*.test.mjs`; these two live in the packages): `bun test packages/agentic-workflow/test/flow.test.mjs` · exit 0 · 19 pass / 0 fail — AC3's existing folder-resolved resume cases stay green in the same run as the bootstrap and refusal cases; `bun test packages/pi-agentic-workflow/test/flow-command.test.mjs` · exit 0 · 12 pass / 0 fail (O5's door mirror rides the same run).
- **E23** — 2026-11-30, the O7 pin: `rg -c "fixIndexIssues\|roadmapIssues" packages/agentic-workflow/src/runner/flow.mjs` · no match (exit 1) — the driver imports and calls only `resolvePlanFromIssue` (`flow.mjs:40,452`), never an index reader of its own.
- **R1** — 2026-11-30, HEAD `dadddd64752005c38f597f65e8c0724047d1b75b` — the no-second-router review over the full unit diff (`git diff d5249674..HEAD -- flow.mjs unit-route.mjs`): VERDICT PASS · cycle R1 · O7 closed — `resolvePlanFromIssue` is the single owner inside `unit-route.mjs` (fix-index branch, then the roadmap branch, `null` otherwise) and `computeRoute` delegates to it; the driver's bootstrap branch consumes the returned record (`next:` verbatim, or the driver's own `unknown unit` refusal) and gains no predicate over the fix index or the roadmap (#669 D4/D6 hold).
- **G5** — 2026-11-30, HEAD `dadddd64752005c38f597f65e8c0724047d1b75b` (the phase's validator ran at this HEAD; the record commit carries this line) — phase P6's gate battery, all exit 0: the phase's validator `bun scripts/run-root-suite.mjs` **exit 0 · 150 suites all PASS** (E21, the four provider vars shed); `phase-lint` PASS 7/7 (fingerprint `d3e81e0e735d44986db9ed873393fc462b924990edbff119a9f888ddf66d65fc`, unchanged); `relay check 757` · PASS (fingerprint `5c38763fb59107e5`); `path-guard --phase P5 --base 8481d3fee` · exit 0 · pass — clean (checked 9; degraded missing-config: shipped defaults); the record battery at the same HEAD: `diff-guard --base dadddd647` · PASS 19 lines / 2 files (limit 8), `relevant-files --base dadddd647` · pass (covered 1, unlogged 0), `test-impact --base dadddd647` · verdict `empty` (no executable path changed — no TDD ceremony, none invented), `relay obligations 757` · exit 0 · 8 rows, verified 8, open 0 · verdict PASS (the ledger closure the unit has been riding open for), and `verify SPEC.md` · exit 0 · `"ok": true`, violations `[]` (the obligations-closure check now holds; its known fail-closed mid-unit shape is resolved).
- **P10** — 2026-11-30 17:22 — phase **P6 (verification)**: the whole unit's verification ran — the root gate green with the four provider vars shed (E21), AC3's resume pins reproduced in both package suites (E22), and O7's review pass closed on it (E23's pin + R1's unit-diff read). The obligations ledger closes at 8/8: O7 and O8 → verified this phase. No code change and no suite edit — the decision is the record, and this P-line lands inside the record commit that carries it → next: the coherence-review leg (checklist a–d, the `ac-hash` recompute at review), then P7 (release settle).
- **E24** — 2026-11-30, the coherence review's own verification runs at HEAD `7e669ca25929a90b1c9367d2197a16c16c06e422`, all observed live: `bun test packages/agentic-workflow/test/flow.test.mjs` · exit 0 · 19/0; `bun test packages/pi-agentic-workflow/test/flow-command.test.mjs` · exit 0 · 12/0; `flow 746` · exit 0 · `next: /unit-lane --from-issue 746` verbatim (AC1 roadmap bridge); `flow 663` · exit 0 · `next: /unit-lane --fix 663` verbatim (AC1 fix bridge); `flow 999999` · exit 1 · `FLOW REFUSAL — unknown unit: 999999`, stdout empty (AC2); `flow 752` · exit 0 · the folder-resolved path unchanged (`planned: yes`, the full step list — AC3); `rg -c "fixIndexIssues\|roadmapIssues" packages/agentic-workflow/src/runner/flow.mjs` · no match, exit 1 (AC5's read pin). The packet sensors at the same HEAD: `relay check 757` · PASS (fingerprint `80682f198d810875`); `relay obligations 757` · exit 0 · 8/8 verified · verdict PASS; `relay budget 757` · PASS (1081 est / 1200 ceiling).
- **R2** — 2026-11-30, HEAD `7e669ca25929a90b1c9367d2197a16c16c06e422` — the coherence review (the relay's final review, attempt 1 of 3, fresh context): VERDICT PASS · cycle R2 · no in-scope blocker. Checklist: (a) `docs/features/757-flow-bootstrap-from-issue/SPEC.md` carries the plan, the ACs, the tasks and the evidence — `bun packages/agentic-workflow/bin/agentic-workflow.mjs verify SPEC.md` · exit 0 · violations `[]`; `scaffold-contract authoring 757-flow-bootstrap-from-issue` · exit 0 · `SCAFFOLD OK` with the acceptance state `match` — declared = computed `55970aaba9a0f431d2acdd7155d2dd5fafe72f78f780d3043b9adde822006b26` (the ac-hash recompute at review; the canonical `sectionText` reader, never a second parser); (b) the six ACs re-evidenced live (E24) plus the recorded receipts (E10/E12/E13–E22): each AC's validator case ran green at this HEAD; (c) the Tasks P1–P7 every bullet carries its backticked validator, one phase = one commit and one leg = one phase held across legs 1–6 (P1 `7cf990c19` … P6 `7e669ca25`); (d) the evidence rides the SPEC (`## Evidence` + `## Log`), the obligations ledger closed 8/8. Scope boundaries held on the diff (`origin/main...HEAD`, 18 files): no command rename, no `/draft` semantics change (E14/E13 byte-identical pin), no loop code touched, the router's two branches are the only bootstrap sources and the driver consumes `resolvePlanFromIssue`'s answer only (R1's single-owner read re-checked on the diff). Review budget spent: 1 of 3.
- **E25** — 2026-11-30 (release settle), the first push attempt red on its own gate: `git push -u origin feat/757-flow-bootstrap-from-issue` (the four `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` provider vars shed per G4's environment note) · the pre-push hook ran `local-gate: FAILED at root-suite` — `scripts/findings-corpus.test.mjs` refused `197 !== 195` (reviewMarks): leg 7's R2 review record had appended the branch's genuinely recorded review marks to the corpus after the pin's last re-base. Repair per the 753 precedent (the pin's designed maintenance, provenance recorded, never a relaxation): `scripts/findings-corpus.test.mjs` reviewMarks pin 195 → 197 with the dated source note — `bun test scripts/findings-corpus.test.mjs` · exit 0 · 17/0. Commit `a30737cde`.
- **E26** — 2026-11-30, the push green: same command after the re-pin · the pre-push hook ran `local-gate: PASS — 19 step(s) in 618s` and `origin/feat/757-flow-bootstrap-from-issue` exists (the branch's first push).
- **E27** — 2026-11-30, the pull request: `gh pr create --base main` · exit 0 · [#776](https://github.com/gtrabanco/agentic-workflow/pull/776), `Closes #757` in the body, both packages' patch changeset linked.
- **E28** — 2026-11-30, the roadmap settle (never a hand edit): `roadmap read docs/ROADMAP.md` · revision `841c3f10…` (the table unmoved since P4's planned CAS) → `roadmap docs/ROADMAP.md rowUpsert --expect 841c3f10…` · receipt `ok: true`, `before 841c3f10 → after 3374f50e`, row 757 status `done · [#776](https://github.com/gtrabanco/agentic-workflow/pull/776)` with the dependsOn cell preserved. `bun scripts/docs-generate.mjs` · exit 0 · 1 written (the projection's 757 row moved `planned` → `done · [#776]`); `roadmap check docs/features/757-flow-bootstrap-from-issue/SPEC.md` · violations `[]`; `roadmap-settle` · exit 0 · `302 unit docs checked · 0 fixes skipped` · `violations: 0` — the P7 validator's own exit.
- **P11** — 2026-11-30 18:10 (release settle, conductor leg 8), HEAD `a30737cde5b32badb67b127b4681cdf17ada1dfe` at push: the branch pushed with the local gate green (E25/E26), PR [#776](https://github.com/gtrabanco/agentic-workflow/pull/776) opened with `Closes #757` (E27), roadmap row 757 settled `done · [#776](https://github.com/gtrabanco/agentic-workflow/pull/776)` through `roadmap rowUpsert --expect` (CAS `841c3f10 → 3374f50e`; `roadmap-settle` exit 0, E28), the findings-corpus re-pin recorded with provenance (E25) — next: the close-out ladder `/review-change` at the settled head → the receipt current at the PR head → `/audit-pr`.
- **G5** — 2026-11-30, HEAD `6ceae7011ed03a38a34f64208b6e736d453e88ff` (the release-settle head, this append pending) — the review's gate receipt run: `gate-receipt run` (default gate `scripts/local-gate.mjs`; the four `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` ambient vars shed per E11's environment note) · producer-exit 0 · `checks: 21 passed, 0 failed, 0 skipped` · verdict `pass` · manifest digest `e3028a25...db0d5` (envelope `.agentic-workflow/gate/gate-receipt.json`, gitignored); a first detached attempt recorded producer-exit 1 red on the six `embeddings-model-mismatch` crate cases with the ambient vars inherited — the same environment note, re-run shed.
- **R3** — 2026-11-30, HEAD `6ceae7011ed03a38a34f64208b6e736d453e88ff` — the close-out ladder's formal review (RECRUITED fresh /review-change passes after the release settle; isolated per-axis pass contexts + the run-it verification): VERDICT FAIL · cycle 3 · findings F1/F2/F3 open (the `## Findings` rows above) · following gate exit 0 (G5). Passes: code — 4 candidates (F1 fingerprint mode-divergence WARNING, F2 stranded JSDoc WARNING docs-only, F3 silently swallowed `--record` WARNING, F4 README seed bullet SUGGESTION report-only note); security — PASS (no findings); perf — PASS (no findings, 8 checks + 3 n/a); verify — PASS (AC1–AC6 all met; the three bridges, the refusal, the `--stop-after plan` byte-identity and the resume path re-run live, E24's receipts reproduced); design/a11y/brand/SEO — skipped (no UI or user-facing web surface); adversarial — not requested. Reviewer finding-choice: F4 stays a report-only note (a SUGGESTION never blocks and is never persisted); the three fix-now rows are routed to the fold cycle with the isolated candidates verified against the reviewed head's bytes (the V1–V3 lines below), counter-evidence none — next: `/fold-findings` repairs F1–F3, then the post-correction review (attempt 2 of 3).
- **V1** — 2026-11-30, HEAD `6ceae7011ed03a38a34f64208b6e736d453e88ff` — the F1 row's verification: reproducer `bun packages/agentic-workflow/bin/agentic-workflow.mjs flow 746` text-mode fingerprint `be87c3eb...1a2f12638` ≠ the same run's `--json` fingerprint `59cf07fd...057cbf81e4a` (exit 0 both) while the folder-resolved `flow 752` agrees across modes (`ae08a79f...02ce7eefd` both) — confirmed; the repair is one shared record both modes hash, never an assertion edit.
- **V2** — 2026-11-30, HEAD `6ceae7011ed03a38a34f64208b6e736d453e88ff` — the F2 row's verification: direct read of `unit-route.mjs:1199-1210` — the route-record/failure-paths JSDoc ('Failure paths are the printer's own (fail/exits)') sits above `resolvePlanFromIssue`, whose own doc declares 'Pure — it never fails the process', while `computeRoute` at `:1231` carries no doc — confirmed.
- **V3** — 2026-11-30, HEAD `6ceae7011ed03a38a34f64208b6e736d453e88ff` — the F3 row's verification: reproducer `flow 746 --record` → exit 0, stderr empty (`(empty)`), no decisions row written; the `--record`/`--yes` write block (`:521-526`) sits after both bootstrap returns (`:456/:468-469`), and USAGE `:159` documents `--record` as a write — confirmed.
- **F1** — 2026-11-30, fold commit `f008c1f8d` — the shared bootstrap record: the text block and the JSON document both hash one `bootstrapRecord` (`session: null` explicit — there is no session at a bootstrap), so neither mode can diverge from the other's answer again. Red-first regression: the mode-agreement case failed on the pre-fix tree (text fingerprint ≠ JSON fingerprint, the F1 divergence it pins) and passed after the diff; `flow 746` agrees across modes live (`59cf07fde2be12b72b92bd1cc35f1d0657a0146305dc2806ff020057cbf81e4a` both; exit 0 both). The `--json` document's field set is unchanged; only the text fingerprint column moved to the shared value.
- **F2** — 2026-11-30, fold commit `f008c1f8d` — the route-record/failure-paths JSDoc moved onto `computeRoute` (F2's verbatim move; F2's own 'Pure' doc unchanged on `resolvePlanFromIssue`). Docs-only; no behavior claim, no suite edit.
- **F3** — 2026-11-30, fold commit `f008c1f8d` — the named stderr notice on the bootstrap path: the inert write flags are announced by name, exit 0 holds, the decision still prints. Red-first regression: the write-flags case failed on the pre-fix tree (empty stderr where the notice belongs) and passed after the diff; live `flow 746 --record --yes --retriage` → exit 0, one stderr line (`FLOW — bootstrap 746: --yes --retriage --record compose nothing — no unit doc exists yet, the hand-off is the end`), stdout intact. The whole batch's gate ran as the producer over the staged folds (gate receipt verdict `pass`, 21 passed / 0 failed) and the push ran the offline subset green (19 steps).
- **E29** — 2026-11-30, the audit's gate evidence at the record-settled head `9e787aaade4afd3d69f58cc650bf5f67234a3dc8`: `audit-pr-gate hygiene --pr 776 --apply` → clean (tree-clean / branch-pushed / pr-ready all pass); `gate-receipt verify` → current · pass at the same bytes; `unit-lineage --unit 757-flow-bootstrap-from-issue` → **BLOCKED** — the pasted `## Triaged steps` block carries no `Budget:` line, the one triage answer the re-derivation adds that the leg-0 paste predates (the machine's own route: `/unit-lane 757-flow-bootstrap-from-issue --retriage`); `gh pr view 776` → MERGEABLE / CLEAN / not draft / `Closes #757`; no unit-referencing issue born since divergence (descope sweep of the branch's first commit date, `2026-11-30`); no `Capability closure` block in the SPEC → the audit's dated warning (non-blocking). The blocker persisted as F4 → per the audit's own routing, the fold repairs it.
- **F4** — 2026-11-30, fold — the triage block re-paste: the `## Triaged steps` fenced block re-pasted verbatim from `runner unit-route --triage 757-flow-bootstrap-from-issue` at the current head (the lane never re-derives the machine's list; the paste is the machine's own today-answer, which now also carries the `Budget:` annotation the leg-0 paste predates, plus the `Fused:` and relay annotations), and the block's explaining prose updated to the machine's current answer. The lineage gate's own demand was the paste refresh, never a content dispute: three of the four compared lines answered identically — `Steps:` and `Skipped:` word-for-word, `Budget:` missing from the paste — and no acceptance criterion, task or AC touched. Claim evidence reproduced live before the record: `unit-lineage` → `LINEAGE OK — lane-era (triage block re-derives) · obligations closed (8)`, `verify SPEC.md` → ok, findings-corpus 17/0. Swept-was-declared:
  swept: /No `Fused:` line/ → expected 0 in docs/features/757-flow-bootstrap-from-issue/SPEC.md
- **E30** — 2026-11-30, the fold's claim evidence, reproduced live at HEAD (40-hex in the fold commit): `runner unit-lineage` → `LINEAGE OK — lane-era (triage block re-derives) · obligations closed (8)`; `runner relay obligations 757` → exit 0 · 8/8 verified; `bun test scripts/findings-corpus.test.mjs` → 17/0; `bun packages/agentic-workflow/bin/agentic-workflow.mjs verify docs/features/757-flow-bootstrap-from-issue/SPEC.md` → `ok: true`, violations `[]`; reconciliation: the `relay` annotation inside the re-derived block answers `complete` (the packet flap this leg) — the lineage check compares `Steps:`/`Skipped:`/`Budget:` only, so the state-dependent annotations ride inside the machine's own block and are compared to nothing.
- **V5** — 2026-11-30, HEAD of the fold commit — the F4 row's verification: direct read of the re-pasted block's compared lines — `Steps:` and `Skipped:` word-identical to the paste they replace, `Budget: strong` now present, the whole fenced block the machine's own stdout captured from `unit-route --triage 757-flow-bootstrap-from-issue`; the re-derivation `unit-lineage` answers `LINEAGE OK`, so the paste is the machine's answer re-derived from the doc's own bytes — confirmed; the stale prose that claimed no fusion annotation is deleted, not re-quoted.
- **V4** — 2026-11-30, HEAD `f008c1f8d` — the fold's claim evidence, reproduced live: `flow 746` text fingerprint `59cf07fde2be12b7…` == the same run's `--json` fingerprint (F1); `flow 746 --record --yes --retriage` → exit 0, the one-line notice naming all three flags (F3); `flow 752` untouched (`FLOW — 752-pi-delta-verification`, exit 0); `flow 999999` → exit 1, `FLOW REFUSAL — unknown unit: 999999`; flow.test 21/0 · flow-command 12/0 · unit-route 64/0 · findings-corpus 17/0 (the re-pin at the folded tree: findings `1193`, reviewMarks `198`) · `verify SPEC.md` → `ok: true`, violations `[]`.
- **R4** — 2026-11-30, HEAD `04dc8a02793fb3cb350fea38b2d59ec5b0ac280c` — the post-correction review (relay leg 10, ladder attempt 2 of 3, delta mode per the repair receipt's `RE-REVIEW-REQUIRED (delta)` route): VERDICT PASS · cycle 4 (the unit's completed review marks R1–R3; the relay ladder governs the attempt count, and a clean delta pass owes no new row) · `## Findings` stays empty · following gate exit 0 — the producer `gate-receipt run` over this exact head: 21 passed / 0 failed (a first attempt went red on the session's own environment — the vehicle's `AGENTIC_WORKFLOW_RUNNER` override leaked into the pi package's launch/mirror suites — re-run shed of the override; not a branch defect, recorded per the E11/E25 environment-note precedent). Delta method: every `folded: yes` row re-verified gone at its cited location before anything (F1: text/`--json` fingerprints agree `59cf07fde2be12b72b92bd1cc35f1d0657a0146305dc2806ff020057cbf81e4a` on `flow 746`, exit 0 both; F2: the failure-paths JSDoc read directly on `computeRoute` at `unit-route.mjs:1228-1231`, `resolvePlanFromIssue` keeps its `Pure` doc; F3: `flow 746 --record --yes --retriage` → exit 0, one stderr line naming the three flags, stdout intact); the fold diff `b7dae50d3..04dc8a027` measured against the escalation triggers — 6 files / 132 changed lines, every changed line within 50 lines of its cited row (observed starts: `flow.mjs` 176-488 within 50 of cited 180/464, `unit-route.mjs` 1197/1222-1230 within 50 of cited 1199-1210), the two extra files the fold's own record carriers (the F/V4 lines, the journal fragment) and the two test files the batch's own regression cases/pin re-pin cited in the F lines — no width or size trigger fired. Structural preconditions: acceptance blob `ACCEPTANCE MATCH` (the canonical `scaffold-contract authoring` reader), `verify SPEC.md` → `ok: true` violations `[]`, the four sibling suites green at the head (flow 21/0 · flow-command 12/0 · unit-route 64/0 · findings-corpus 17/0). Passes ran isolated per axis (fresh subagent contexts, model inherited through `resolve-passes` — the operator table's own inline floor, stated): code — PASS, 0 candidates; security — PASS, 0 candidates (the notice's only interpolation is the digit-gated token); perf — PASS, 0 candidates (the shared record is composed once per process; CLI wall 346-570 ms); verify — PASS, 0 candidates (its receipts: the four suites, `verify`, the three bridges, the refusal, the resume path and the O7 no-second-router pin all reproduced green). design/a11y/brand/SEO skipped — the unchanged recorded reasons of cycle 3 (no UI or user-facing web surface); adversarial — not requested. Carried forward: R1's single-owner verdict and R2/R3's verify evidence (the fold touched only the printer/notice shapes the delta re-read). Genuinely-new candidates admitted: none (`#205` S10 rule: no changed-bytes finding survived); classification degrades inline over the empty table — nothing to route, no open finding; no `CONVERGENCE-ANOMALY`. Next per the ladder: the REVIEW-PASS receipt at the record-settled head `--scope-base main`, then `relay closeout` → `/audit-pr #776`.

## Next

The relay seam was answered: the unit's phases ran as relay legs (owner
choice, recorded in the packet's charter), one phase per leg under the
executor's own contract. P1–P6 landed, the obligations ledger closed 8/8 at
P10, the coherence review passed (R2, attempt 1 of 3), P11 settled the
release (PR [#776](https://github.com/gtrabanco/agentic-workflow/pull/776)
with `Closes #757`, roadmap row `done · [#776]`), leg 9 folded F1–F3
(tests-first, one atomic batch), and the post-correction delta review passed
(R4, attempt 2 of 3 — no finding row; the `## Findings` table stays empty).
Remaining: the close-out ladder's choreography — the SHA-bound REVIEW-PASS
receipt at the record-settled head (`--scope-base main`), then `runner relay
pcloseout` → `/audit-pr #776`, the relay Complete and stop for the owner's
merge. The receipt posts on the PR, never as a tree commit — the review
receipt boundary.

## References

- Issue: [#757](https://github.com/gtrabanco/agentic-workflow/issues/757)
- PR: [#776](https://github.com/gtrabanco/agentic-workflow/pull/776)
- Roadmap: row 757
- #669 — deterministic lane driver (parent, D4/D6 no second router)
- #758 — loop semantics decision (related, soft order)
- #319 — location index consolidation (plan-from-issue route, F34)