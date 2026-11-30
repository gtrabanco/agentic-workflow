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
  - Relevant files: packages/agentic-workflow/src/runner/flow.mjs
- P3 — flow.test.mjs bootstrap + refusal cases: `UNIT_ROUTE_REPO` fixtures with no unit folder — a roadmap-row issue prints `/unit-lane --from-issue <n>` exit 0; a fix-index issue prints `/unit-lane --fix <n>`; an untracked number exits 1 with no `FLOW` block and no `next:` (validator: `bun test packages/agentic-workflow/test/flow.test.mjs` exits 0 with the new cases)
  (Implements: S1, S4, S5)
  - Relevant files: packages/agentic-workflow/test/flow.test.mjs
- P4 — pi door mirror: `flow-command.test.mjs` gains the bootstrap cases — a parsed bootstrap decision dispatches the router's lane command; the refusal surfaces by name (validator: `bun test packages/pi-agentic-workflow/test/flow-command.test.mjs` exits 0)
  (Implements: S1, S2, S5)
  - Relevant files: packages/pi-agentic-workflow/test/flow-command.test.mjs, packages/pi-agentic-workflow/src/extension/flow-command.ts
- P5 — docs demotion: pi README commands table presents `/flow` and `/draft` first-class in narrative flow order and `/unit-lane` as the internal conductor (the portable `SKILL.md` flow that `/draft` hands planning steps to, and the non-pi entry); `docs/workflow/SKILLS.md` flow narrative and `docs/workflow/LIFECYCLE.md` decision tree take a `<unit|issue>` seed with the three bridge outcomes named. Retirement pieces: negative-capability pin — no doc names `/unit-lane` as the user's first entry (validator: `rg -c 'The adaptive unit lane' docs/workflow/SKILLS.md` and the pi README's friendly-commands list no longer leads `/unit-lane`); sweep grep `rg -n "/unit-lane" packages/pi-agentic-workflow/README.md docs/workflow/SKILLS.md docs/workflow/LIFECYCLE.md`; before/after counts recorded in the evidence row (Implements: S3; validators: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S3)
  - Relevant files: packages/pi-agentic-workflow/README.md, docs/workflow/SKILLS.md, docs/workflow/LIFECYCLE.md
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

Sizing: S/XS home — both ledgers embed in this doc (no `planning-evidence.md`/`planning-obligations.md` files).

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

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1, AC1 | `flow <roadmap-issue>` prints the router's own `/unit-lane --from-issue <n>` as `next:` and stops, exit 0 | implement | P1 | execute-phase | `bun test packages/agentic-workflow/test/flow.test.mjs` — roadmap bootstrap case asserts exit 0 and the router command byte-for-byte | the case's suite run | planned |
| O2 | S1, AC1 | `flow <fix-issue>` names `--fix` — the fix-index bridge | implement | P1 | execute-phase | same suite, fix bootstrap case | the case's suite run | planned |
| O3 | S4, AC2 | an untracked number still refuses `unknown unit` (exit 1), no `FLOW` block printed — fail-closed unchanged | implement | P1 | execute-phase | same suite, refusal case (exit 1, no `next:` line) | the case's suite run | planned |
| O4 | S2, AC6 | the draft entry hands the same router invocation, exactly as printed; no stop semantics invented at bootstrap | implement | P2 | execute-phase | same suite, draft-entry bootstrap case | the case's suite run | planned |
| O5 | S5, AC6 | the pi door renders the bootstrap: a parsed decision dispatches the router's lane command, the refusal surfaces by name | implement | P3 | execute-phase | `bun test packages/pi-agentic-workflow/test/flow-command.test.mjs` — door bootstrap case | the case's suite run | planned |
| O6 | S3, AC4 | pi docs present `/flow` and `/draft` first-class (narrative flow order) and `/unit-lane` as the internal conductor | docs | P5 | execute-phase | `bun scripts/local-gate.mjs` exits 0 + the doc re-read | local-gate run | planned |
| O7 | S6, AC5 | no second router: the bootstrap reads the router's answer only; `flow.mjs` gains no predicate of its own over the fix index or the roadmap | review | P6 (review pass) | review | `rg -c "fixIndexIssues\|roadmapIssues" packages/agentic-workflow/src/runner/flow.mjs` → 0 after the change; the review R-run reads the diff | review R1 | planned |
| O8 | AC3 | folder-created resume stays pinned — the existing suite keeps its resume cases green | verification | P6 | execute-phase | `bun scripts/run-root-suite.mjs` exit 0 | root-suite run | planned |

## Triaged steps

```text
TRIAGE — 757 (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: release: small scope
```

The block is the machine's authoritative step list; the lane never re-derives or reorders it. No `Fused:` line → design and plan run separated, one turn-commit each. Release skipped (small scope); its work (branch hygiene, PR creation, forge reconciliation) still runs as part of the close-out ladder and the release-shaped tasks.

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

## Next

The execution hand-off: implementation phases P1–P6 run one
`/execute-phase 757-flow-bootstrap-from-issue P<n>` turn each, with the relay
legs-vs-inline question asked of the owner first (`relay seam: ask`; triage
printed `relay: bootstrap-needed`). After the last phase: evidence, review,
docs, then the close-out ladder (P7's release settle included).

## References

- Issue: [#757](https://github.com/gtrabanco/agentic-workflow/issues/757)
- Roadmap: row 757
- #669 — deterministic lane driver (parent, D4/D6 no second router)
- #758 — loop semantics decision (related, soft order)
- #319 — location index consolidation (plan-from-issue route, F34)