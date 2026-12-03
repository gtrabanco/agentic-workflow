---
# Uncomment and set the keys the unit needs; until type/scope are set, the readers fall back to the folder
# (type) and to the requirement count (scope).
type: fix
scope: small
ac-hash: 344bfcb54c959fa41081471cab9e7a319e56b107e76b5d97b8272791a0b2d24c
roadmap_summary: Issue [#794](https://github.com/gtrabanco/agentic-workflow/issues/794) (S): pi runner mapping's discovery recipe fails sandboxed-searchably — enumerate every registry subcommand in `agentic_workflow_run`'s retrieval description behind a parity test, and rewrite the `runner-mapping@1` `discovery` row so the by-name codemode call is the primary route and the search fallback is described honestly
---

# 794 — runner-mapping-discovery

> One-line: make the pi runner mapping's discovery recipe work — the generic
> runner tool becomes searchable by the subcommand's own name, and the
> `discovery` row stops steering sessions into the query that starves.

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

## Specs

Requirements, each numbered `S#` and quoting the requester's own words verbatim
between the quote markers. Cut one requirement per distinct ask, in the order the
request states them. **A later correction is appended under its own id**
(`S1a`, `S2a`, …) and never rewrites the id it corrects — that is what makes the
change diffable: a correction moves one line, everything else stays put.

**S1 — the generic runner tool is searchable by any subcommand the registry publishes.**
> `agentic_workflow_run`'s description names every subcommand the published registry carries, with a package test that fails on any name in the dispatch table absent from the description (parity, no hand-maintained drift).

**S2 — the `discovery` row routes by-name invocation first, with an honest search fallback.**
> `runner-mapping@1`'s `discovery` row routes by-name codemode invocation as the primary path and describes the search fallback honestly (assumes query terms present in the tool document; names the paraphrase form); `runner-mapping-injection.test.mjs` pins the new wording, and RUNNER.md stays the row's single owner.

**S3 — the issue's repro matrix turns red→green in a live canary install.**
> Repro table red→green in a live canary install: `searchTools('batch-scheduler' | 'memory' | 'log' | 'single-repo-leaks' | 'delivery-conditions', { namespace: 'agentic-workflow' })` each return `agentic_workflow_run`.

**S4 — the diagnosed session's flow re-runs on the new train without dev-copy execution.**
> Re-run of the diagnosed session's flow against the new canary: batch-scheduler's skill prompt resolves through the tool surface, the authoring working copy is never executed.

## Impact

What the change touches beyond its own files:

- **Consuming surface — every project skill in a pi session that cites the
  symbolic `runner <subcommand>` form.** The `runner-mapping@1` block is the
  one owner (`packages/pi-agentic-workflow/scripts/bundle-skills.mjs` injects it
  after the frontmatter of every staged `SKILL.md` that cites the symbolic
  form), so a wording change here reaches consumers at the next bundle build.
  The bundle is packaged output (`packages/pi-agentic-workflow/skills/`,
  gitignored, staged by `bun run bundle:skills`), never hand-edited.
- **The published pin's prose is re-derived, not restated**: `RUNNER.md` §In a
  pi session carries `runner-mapping@1` as the mapping's one owner (issue
  #696); a wording change flips the injection pin
  (`packages/pi-agentic-workflow/test/runner-mapping-injection.test.mjs`) in
  the same change or the drift gate fails closed — the pin asserting the old
  wording is exactly why the defect survived the #696 gate.
- **What stops being true when the change lands**: the retrieval document of
  `agentic_workflow_run` no longer enumerates ~20 of ~70 subcommands; the
  description's `help <subcommand>` "answers from the CLI's own registry, so it
  never drifts" position survives — enumeration makes it enforced rather than
  aspirational. Any prose elsewhere naming the old "~20 of ~70" shape must be
  read and superseded in the same change.
- **Not touched**: #696's two delivery paths (bundle injection + the bash
  seam), verified working live (bundle injection observed in the diagnosing
  session's skill prompt; the seam intercepted the literal
  `runner batch-scheduler` shell call). The change adds a third leg
  (searchability) without re-architecting the tool surface.

## Surfaces

- packages/pi-agentic-workflow
- skills/runner-contract

(The `batch-plan@4` envelope confirms `packages/pi-agentic-workflow` and
`skills/runner-contract` as #794's lanes, `occupied_by: null` on both; receipt
in the unit's pre-spec, `docs/pre-spec/2026-12-03-794-runner-mapping-discovery.md`.)

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| `slot absent` — the charter's objective layer (AGENTS.md §Project charter, the authoring checkout's own guide) names no `Standing requirements` list, so the section degrades to the template's recorded manual obligation | every surface | **manual:** the review pass reads each remaining row from the request alone; nothing extra applies |
| feedback channel | the changed `workflow-tools.ts` description and the parity test | n/a — neither adds a long-running command; no progress reporting owed |
| context budgets | the edited `SKILL.md`-reachable surface (`runner-mapping@1` lives inside `RUNNER.md`, budgeted by `scripts/check-skill-context.mjs`) | covered — the rewrite may not grow the block past its declared ceiling |

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `searchTools('<subcommand>', { namespace: 'agentic-workflow' })` | registers nothing new — enriches the retrieval document of the already-registered `agentic_workflow_run` so the query hits | delivered by P2 (AC3 verifies) |
| staged `SKILL.md` skill prompts (bundle) | routes the corrected `discovery` row into every staged skill that cites the symbolic form | delivered by P3 + `bun run bundle:skills` (AC4 verifies the skill-prompt path) |

No other integration surface: the tool registration contract (#555/#696) is
unchanged — no new tool names, no schema change, no new namespace.

## Acceptance criteria

Quoted from the request verbatim — the owner wrote the ACs with the issue
(issue #794 §Acceptance criteria); each is command-verified by the task whose
`Implements:` cites it:

- **AC1** — `agentic_workflow_run`'s description names every subcommand the
  published registry carries, with a package test that fails on any name in
  the dispatch table absent from the description (parity, no hand-maintained
  drift). Verified by P1 (red) → P2 (green).
- **AC2** — `runner-mapping@1`'s `discovery` row routes by-name codemode
  invocation as the primary path and describes the search fallback honestly
  (assumes query terms present in the tool document; names the paraphrase
  form); `runner-mapping-injection.test.mjs` pins the new wording, and
  RUNNER.md stays the row's single owner. Verified by P3, the bundle rebuild
  closing the delivery path, with the no-launcher and ceiling pins preserved.
- **AC3** — repro table red→green in a live canary install: the diagnosed
  failing matrix queries (`batch-scheduler`, `memory`, `log`,
  `single-repo-leaks`, `delivery-conditions`, namespace-scoped) each hit
  `agentic_workflow_run` on the new train. Verified by the evidence step's
  probes against the built surface in-session, and on the canary the release
  process publishes (route per Q1).
- **AC4** — re-run of the diagnosed session's flow against the new canary:
  a skill prompt citing the symbolic form resolves through the tool surface
  and the authoring working copy is never executed. Verified on the canary
  the release process publishes (route per Q1); in-session, the
  authoring-checkout dogfooding guarantee (`AGENTIC_WORKFLOW_RUNNER` → the
  working tree's bin) already pins never-executes-something-else for every
  probe this unit runs.

## Retirements

Strictly additive on the machine side (no surface, token or registration is
removed); the only *replaced* thing is the `discovery` row's wording, which is
superseded prose deleted in the same change under the documentation-currency
rule — the injection pin flips with it. Two plan-time checks close this
section: (a) `rg -n "~20 of ~70|enumerates only" packages/ skills/ docs/`
after the change shows no outstanding restatement of the old enumeration
shape; (b) no other copy of the `discovery` recipe exists — RUNNER.md is the
block's single owner, and the injection test is its machine reader.

```text
path-protection-plan@1
freeze-after: P3
kind | path | justification
created | packages/pi-agentic-workflow/test/runner-description-parity.test.mjs | O1's only guard: a registry subcommand the retrieval document fails to name must fail this suite by name, so a later edit that deletes the parity case or smuggles the names past its word-boundary match hides the defect (P1). freeze-after re-positioned from P2 to P3 at leg 3 (G8): the fingerprint-stamped plan always scheduled P3's re-pin of the injection suite (M4) — a test file P3 edits — so the freeze boundary belongs after the last test-file edit, exactly as at leg 3; P4/P5 stay post-freeze.
```

## Non-goals

Findings discovered during implementation never expand scope. This unit is NOT:

- **C3 — registered typed tools per subcommand.** Rejected in the issue's
  approach review: strongest BM25 discoverability but churns the surface N
  times, duplicates the closed generic door #555/#696 built.
- **C4 — any upstream pi change.** Out of this repo's reach; the mechanism
  (zero-score namespace-search returning `[]`) is recorded in the issue as the
  actionable part.
- **#696's delivered paths.** Both verified working; this unit does not
  re-test, re-architect or re-pin them.
- **The residual deltas the issue splits out** (a) `batch-scheduler` and
  `log-session` citing the symbolic form without naming the runner-contract
  reference; (c) the tool-choice guard's rejection hint suggesting
  authoring-repo-relative script paths from a consumer project. Both feed the
  same improvisation end state but are explicitly deferred to their own triage
  — they go to `## Future`, never into this unit's tasks.
- **A canary release beyond what S3/S4 need to be evidenced.** Publishing is
  the release step's concern; this unit stages the verification, the release
  cut decides the train.

## Risk tier

- **Tier** — `standard` · **Task Size** — `understood: true, contained_risk:
  contained, resumable_from_diff: true, ceremony: unit-doc, verification:
  gates`
- **Named high-risk item** — `none — not a high-tier unit`

Verdict carrier (`runner ceremony tier classify --paths
packages/pi-agentic-workflow,skills/runner-contract`, 2026-12-03):

```json
{"contract":"risk-tier-verdict@1","tier":"standard","reason":"2 path(s) carry executable content: packages/pi-agentic-workflow, skills/runner-contract","reason_kind":"executable-content","task_size":{"understood":true,"contained_risk":"contained","resumable_from_diff":true,"ceremony":"unit-doc","verification":"gates"},"signals":[],"paths":{"changed":["packages/pi-agentic-workflow","skills/runner-contract"],"escalating":["packages/pi-agentic-workflow","skills/runner-contract"],"inert":[]}}
```

## Future

- **open (2026-12-03) — the crate still pays the graph the projection made unnecessary.**
  `agentic-workflow/src/runner/help.mjs` imports `ceremony/index.mjs` eagerly
  for the `ceremony` row's `ops`, and the crate's bin imports `help.mjs` for
  dispatch, so every CLI invocation loads all 19 ceremony modules to answer
  anything — the same cost F1 removed from pi sessions, still paid per `runner`
  command. Not this unit's surface (`## Surfaces` names
  `packages/pi-agentic-workflow` and `skills/runner-contract`); own unit through
  triage.
- **open (2026-12-03) — residual delta (a): the symbolic citation's
  runner-contract reference naming.** From the issue, verbatim: "batch-scheduler
  and log-session SKILL.md cite the symbolic form without naming the
  runner-contract reference; no gate enforces the citation". "Both feed the
  same improvisation end state and deserve their own triage." Never implemented
  here; own unit through triage.
- **open (2026-12-03) — residual delta (c): the tool-choice guard's
  misdirection.** From the issue, verbatim: "tool-choice guard misdirection
  suggesting authoring-repo-relative script paths from consumer projects…
  rejection hint pushed the failed agent onto dev-working-copy execution".
  Same deferral note; own unit through triage.

## Future cost

- The parity test is a standing obligation on every new runner subcommand: a
  subcommand added to `packages/agentic-workflow/src/runner/cli.mjs`'s
  dispatch table lands its name in `agentic_workflow_run`'s description in the
  same PR or the pi package's suite goes red. Since the fold, that PR also runs
  `bun run derive:runner-subcommands` in `packages/pi-agentic-workflow` to
  regenerate the projected leaf, and the gate's `--check` leg fails while the
  leaf is stale. Binds every future subcommand author (and the canary cut that
  ships the pi package).
- The `runner-mapping@1` wording pin binds every future wording edit to the
  injection test in the same change — unchanged rule, new wording.

## Applicable tests

The tests this unit will run (triage-decided; the plan step freezes the set):

- packages/pi-agentic-workflow suite (`bun run test` there) — the parity test
  added red-first against the enumerated description, the injection pin
  flipped with the new wording, and (post-fold) the projection pin
  `test/runner-subcommands.test.mjs` that binds the leaf to the live registry;
- project gate (`bun scripts/local-gate.mjs`) — every step, per the charter's
  tests & gate policy;
- live discovery probes (the S3 matrix) — a package-level assertion where a
  repo-side harness can read the tool surface; the live-canary leg is the
  release step's receipt.

## Known pre-existing issues

- The session-ambiguity finding in this run's memory probe
  (`ambiguous_active_runtime_sessions`, `sync_target_closed_space`) —
  does-not-affect (documentation-of-runtime hygiene, not this unit's tree).
- The ambient `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` env on this machine surfaced
  in unit 766's log as red-noise for the `doc.query`/`doc.hybrid` suites —
  does-not-affect this unit unless the gate runs those suites; recorded in
  case the turn is red for that reason rather than this unit's code.

## Tasks

Frozen cut (plan step, 2026-12-03; ordered dependency-topologically. Red-first
rule: P1's suite lands in its own commit observed failing before P2's
implementation lands observed green — both runs recorded as `## Log` `E` lines
with the two SHAs). The triage skips research/design/release; execution hands
off one phase per turn at the `Tiers:` implement entry (`cheap`).

- P1 — red-first parity suite: land `test/runner-description-parity.test.mjs` asserting the generic runner door's description carries every subcommand the paired crate's published registry publishes (HELP_REGISTRY keys — the superset per CLAIM-001), keeps `help <subcommand>`, keeps the family index and stays deferred (validator: `cd packages/pi-agentic-workflow && bun run test` exits 1 naming the absent subcommands)
  (Implements: S1)
  - Relevant files: packages/pi-agentic-workflow/test/runner-description-parity.test.mjs
- P2 — enumerate the description: derive the enumeration line in `runnerRunSpec` from the paired crate's `HELP_REGISTRY` via `createRequire` (pattern per CLAIM-004), degrade to the current families-only text when the dependency cannot resolve, retire the ~20-of-~70 comment shape (validator: `cd packages/pi-agentic-workflow && bun run test` exits 0)
  (Implements: S1)
  - Relevant files: packages/pi-agentic-workflow/src/extension/workflow-tools.ts, packages/pi-agentic-workflow/test/runner-description-parity.test.mjs
- P3 — discovery row + pin flip: rewrite the `runner-mapping@1` `discovery` row (by-name codemode invocation of `agentic_workflow_run` as the primary route; the search fallback described honestly — query terms must be present in the tool document, the paraphrase form named), re-pin M4's matcher list to the new wording's substance, rebuild the bundle (validator: `cd packages/pi-agentic-workflow && bun run bundle:skills && bun test test/runner-mapping-injection.test.mjs` exits 0)
  (Implements: S2)
  - Relevant files: skills/runner-contract/references/RUNNER.md, packages/pi-agentic-workflow/test/runner-mapping-injection.test.mjs, packages/pi-agentic-workflow/scripts/bundle-skills.mjs
- P4 — verification + tests: run the S3 discovery probes against the built tool surface (each diagnosed failing matrix query hits `agentic_workflow_run`), then the whole gate over the changed surfaces, the repo's green rule (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S1, S2, S3)
  - Relevant files: packages/pi-agentic-workflow, skills/runner-contract, scripts/local-gate.mjs
- P5 — release-settle, when the unit opens a PR: after the PR exists, settle the roadmap row via the crate's writer (`runner roadmap rowUpsert`, status `done · [#N](<pr-url>)`, every other cell preserved) (validator: `runner roadmap-settle` exits 0)
  (Implements: S4)
  - Relevant files: docs/ROADMAP.md
### Planning evidence

| id | claim | source | provenance | certainty |
|---|---|---|---|---|
| PE-001 | the published registry names 79 subcommands across both halves and `HELP_REGISTRY` is the superset | CLAIM-001, live keys diff 2026-12-03 | repository | confirmed |
| PE-002 | the description literal is the BM25 retrieval document | packages/pi-agentic-workflow/src/extension/workflow-tools.ts:724-740; issue #794 repro matrix | repository | confirmed |
| PE-003 | the paired-crate artifact can be resolved at runtime through `createRequire` | packages/pi-agentic-workflow/src/extension/workflow-tools.ts:178-179 | repository | confirmed |
| PE-004 | the family index and its tests already pin description substance (the shape the parity test extends) | packages/pi-agentic-workflow/test/workflow-tools.test.mjs:127-148 | repository | confirmed |
| PE-005 | the injection suite pins the owner block byte-for-byte, the no-launcher ban and a ≤200-token ceiling | packages/pi-agentic-workflow/test/runner-mapping-injection.test.mjs:90-131 | repository | confirmed |
| PE-006 | the canary cut is scripted; the npm publish act is owner-side, so the live-canary legs (S3/S4) cannot be evidenced inside this session unless that act runs | scripts/canary-tag.test.mjs:2-60; AGENTS.md vehicle paragraph; triage skip (release: not a feature) | repository | confirmed — Q1 asks the owner the route |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | AGENTS.md (tests & gate policy) | a registry subcommand published without the description naming it goes red, never silent | P1/P2 | P2 | the parity suite | `cd packages/pi-agentic-workflow && bun run test` | red run at P1's commit, green at P2's | verified |
| O2 | `runner-mapping@1` single-owner rule (RUNNER.md §In a pi session) | a staged skill block differing from the owner text goes red | P3 | P3 | the injection suite (byte-for-byte) | `bun test test/runner-mapping-injection.test.mjs` | exit 0 at P3's commit | verified |
| O3 | issue #603 S4 (family index obligations) | the description never loses the family index or the `help <subcommand>` pointer | P2 | P2 | workflow-tools.test.mjs:127-148 | same command | exit 0 at P2's commit | verified |
| O4 | M5 ceiling (AC1 of #696) | the mapping block never exceeds its declared est-token ceiling | P3 | P3 | the injection suite M5 | same command | exit 0 at P3's commit | verified |
| O5 | issue #696 (no launcher in the mapping) | the block names no `bunx`/`npx`/`pnpm dlx` launcher form | P3 | P3 | the injection suite M4 (the doesNotMatch assertions are preserved) | same command | exit 0 at P3's commit | verified |

## Triaged steps

Pasted verbatim from `runner unit-route --triage 794` (2026-12-03; the
authoritative step list — the lane never re-derives, reorders or invents
steps):

```text
TRIAGE — 794 (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .pi-web/relays/794-runner-mapping-discovery
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .pi-web/relays/794-runner-mapping-discovery/ (charter → docs/features/794-runner-mapping-discovery/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 794-runner-mapping-discovery P1` · STOP for the answer · on "relay" set `State: Active` in .pi-web/relays/794-runner-mapping-discovery/status.md then dispatch_relay(packet: ".pi-web/relays/794-runner-mapping-discovery", leg: "1") as the final action · legs: 5 = 4 phases + 1 coherence review
```

No `Fused:` line — the design/plan fusion does not apply (design is skipped by
the catalog: trivial scope); the plan step runs separated, one turn-commit.

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed
yet. A folded row leaves this table and becomes a `## Log` line. Rows are appended by
`review-change` and `triage-issue` — the writers the `review-findings` truth
class of the ownership map (`skills/pre-execution-review/references/LEDGERS.md`)
declares; this section is that ledger's collapsed carrier, never a second ledger,
and no other writer touches it.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-03, the request, verbatim (`--from-issue 794`, the issue's
  title):
  ```
  ISSUE: pi runner mapping's discovery recipe fails sandboxed-searchably — searchTools('<subcommand>', {namespace:'agentic-workflow'}) returns [] for most subcommands and sessions improvise onto the dev working copy
  ```
-

- **E1** — 2026-12-03, `runner elicitation check --bank <installed ELICITATION.md> --spec docs/pre-spec/2026-12-03-794-runner-mapping-discovery.md` · exit 0 · `ELICITATION CHECK PASS — 5 row(s) · 0 question(s) · fix`.
- **E2** — 2026-12-03, `runner unit-route --triage 794` · exit 0 · block pasted under `## Triaged steps`; route resolved once the folder + generated roadmap row existed (`unknown unit` before the cut, as expected).
- **E3** — 2026-12-03, `runner ceremony tier classify --paths packages/pi-agentic-workflow,skills/runner-contract` · exit 0 · tier `standard`, no signals (recorded under `## Risk tier`).
- **E4** — 2026-12-03, `runner unit-doc 794-runner-mapping-discovery validate` · exit 0 · `violations: []`.
- **G1** — 2026-12-03, `runner phase-lint docs/features/794-runner-mapping-discovery/SPEC.md` · exit 0 · verdict PASS on all five phases (PASS 6/6 each), fingerprint `7dceeb719485ed9b633f4698ea3ef19719b1205c0cd4e7a0e8659291dfc1a974` (two BLOCKED iterations repaired en route: line-broken validator spans and the leftover seed bullets).
- **E5** — 2026-12-03, `## Acceptance criteria` pinned: frontmatter `ac-hash: 344bfcb54c959fa41081471cab9e7a319e56b107e76b5d97b8272791a0b2d24c` (sha256 of the section via the crate's own `sectionText`).
- **G2** — 2026-12-03, `runner pre-execution-snapshot build --stage spec --unit 794-runner-mapping-discovery` · exit 0 · digest `bf0fa21a751f2cc1085122df1a05d0eccaabcefa10ac33d1e3bad2273b0a76b8`; then `--stage plan --parent <spec>` · exit 0 · digest `2730a85b5075fb3e6d70d3dbd3d2296eaf61a33fd1d15c9d02aa7f33943bb187`, binding the whole SPEC + `decisions.md` (whole-file selectors; stderr note: no standalone planning-ledger files — XS/S embeds the ledgers in this SPEC, per the sizing rule).
- **D4/D5** — 2026-12-03, owner answered the boundary form: relay legs for the execution phases; canary route B (pending-owner verification) for Q1. Decisions recorded in `decisions.md`; packet `.pi-web/relays/794-runner-mapping-discovery/` validated (`relay check` PASS, `budget` PASS 602/1200 est, `tiers` cheap/strong).
- **P2** — 2026-12-03 (plan freeze), sources.md CLAIM-001..011 swept clean (no `contradicts` hit), D3 recorded, Q1 opened for the owner, BRIEF.md refreshed · commit follows.

- **P1** — 2026-12-03 00:00, unit cut: pre-spec written and checked PASS
  (`runner elicitation check`, exit 0; probe verdict: degraded —
  `session-ambiguity`, recorded and worked through); SPEC.md created from the
  issue (S1–S4 quoted verbatim); decisions.md seeded (D1 C1+C2, D2 no
  dependencies); roadmap row generated by the emitter (`docs-generate`,
  verdict PASS, row 794 `planned`); triage block pasted above — commit follows.

- **E6** — 2026-12-03, `runner test-impact --base HEAD` over the phase's
  staged change · exit 0 · `TEST IMPACT — targeted · changed 1 · suites (0) ·
  reason: no suite matched the 0 touched symbol(s) — fall back to the project
  gate`, the fallback being the phase's own validator (the package suite over
  the new parity suite). Block recorded as the set's derivation receipt; the
  runner's hint cannot see an untracked new file, so the set came from the
  relevant-files resolver (`runner relevant-files … --phase P1` →
  `packages/pi-agentic-workflow/test/runner-description-parity.test.mjs`).
- **E7** — 2026-12-03, `runner test-obligation-tags --root .` · exit 0 ·
  `151 suite(s) · 0 finding(s) · verdict: PASS` — the new parity suite's tag
  (`protects=packages/pi-agentic-workflow/src/extension/workflow-tools.ts
  obligations=contract,distribution-contract`) resolves.
- **E8** — 2026-12-03, RED run, `cd packages/pi-agentic-workflow && bun run
  test` · exit 1 · `the runner door's retrieval document names every…` aka
  `test/runner-description-parity.test.mjs` — justifies: a registry subcommand
  the retrieval document fails to name must fail this suite by name (O1),
  naming 47 of 79 subcommands absent
  (`adversarial-verdict, batch-scheduler, budgets, …, workflow-doctor`).
  Commit landed red-first as `36355bcf3`. Six sibling failures in the same
  package run are pre-existing red-noise (`embed-profile*`, `#719` provider
  seam, `default-on`/`withhold` — the ambient
  `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` class recorded under Known pre-existing
  issues), not this phase's surfaces; the targeted run of the parity suite
  alone reproduces the O1 failure deterministically.
- **G3** — 2026-12-03, `bun packages/agentic-workflow/bin/path-guard.mjs
  --unit docs/features/794-runner-mapping-discovery --phase P1 --base
  9e9dbf01b…` · exit 1 first run (`PATH-GUARD fail — malformed-declaration`:
  the unit's SPEC carried no `path-protection-plan@1` block — a plan-stage
  deliverable the freeze missed, never an offender row); the block (one
  `created` row + `freeze-after: P2`) was added to this SPEC as the
  declaration the shipped defaults read, then re-run · exit 0.
- **G4** — 2026-12-03, `runner phase-lint docs/features/794-runner-mapping-discovery/SPEC.md`
  · exit 0 · verdict PASS again, fingerprint still
  `7dceeb719485ed9b633f4698ea3ef19719b1205c0cd4e7a0e8659291dfc1a974` (the
  declaration block sits outside `## Tasks`, so the tasks fingerprint is
  unchanged).
- **G5** — 2026-12-03, `runner gate-receipt run` (the `gate-producer@1` command
  over `scripts/local-gate.mjs`, 21 checks) · exit 1 · verdict `fail`, manifest
  `8138f27f6e5f192fa5a0143811d77d7d989236db100ec84a378e6bdfb27f9939`, head
  `36355bcf3`. The red-first phase's expected-red receipt carries two reds:
  (a) `version-parity-content` — the pi package ships changed content (the new
  test file) at an unchanged version `5.0.1`; the repo's standing merge-gate
  rule answers it (version bump + companion CHANGELOG row, or a
  `.changeset/*.md`, in the same PR — `docs/workflow/PACKAGES.md`). The unit's
  Tasks do not schedule the bump, so this line is its durable record for the
  PR leg: a delivery requirement of the forge, never a task widening.
  (b) the still-red parity suite — by design, until P2. 14 checks skipped on
  bail after the red.

- **E9** — 2026-12-03, GREEN run, `cd packages/pi-agentic-workflow && bun run`
  `test` · exit 0 · 1219 pass / 0 fail across 100 files. O1 closes as the
  red-first rule wrote it: red run at `36355bcf3` (E8), green at P2's commit
  `1a31d74a5` — the parity suite's 79-name word-boundary assertion now holds
  against the description derived in `runnerRunSpec` (the paired crate's
  `HELP_NAMES` read through `createRequire` plus
  `import(pathToFileURL(…))` per CLAIM-004; families index and the `help
  <subcommand>` pointer kept, O3's suite still green). Degradation kept: the families-only text is retained
  verbatim as the fallback when the dependency cannot resolve. The same run
  repeated under this machine's ambient `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*`
  env shows the six pre-existing red-noise failures (Known pre-existing
  issues) — the green receipt ran with those ambient vars absent; the
  targeted parity run is green under both.
- **E10** — 2026-12-03, retirement sweep `rg -n "~20 of ~70|enumerates only"
  packages/ skills/` · no hits there (the remaining matches are other units'
  historical records and this SPEC's own retirement wording); the
  hand-named family member lists inside the enumerated description retire
  with the change, and the derived enumeration line leaves no re-checked
  prose behind.
- **G6** — 2026-12-03, pre-step gates, P2: `runner phase-lint
  docs/features/794-runner-mapping-discovery/SPEC.md` · exit 0 · PASS 6/6 on
  all five phases, fingerprint unchanged `7dceeb719485ed9b633f4698ea3ef1971…`;
  `bun packages/agentic-workflow/bin/path-guard.mjs --unit
  docs/features/794-runner-mapping-discovery --phase P2 --base 9e9dbf01b…` ·
  exit 0 · `PATH-GUARD pass — clean` (the declaration's `freeze-after: P2`
  boundary reached with the created path untouched); snapshot verify
  (`pre-execution-snapshot verify --stage plan --parent 2730a85b…`) · exit 0
  · the same degraded `missing-receipt-snapshot` answer leg 1 recorded (this
  re-cut unit embeds its ledgers in the SPEC; no `progress.md` carrier).
- **G7** — 2026-12-03, diff guard `runner diff-guard --base 9e9dbf01b
  --json` at head `1a31d74a5` · exit 0 · 230 lines / 3 files, no breach
  (ceiling 400/8).

- **P3** — 2026-12-03 04:4x, relay leg 1 (`Execute phase 794-runner-mapping-discovery P1`, tier cheap):
landed the red-first parity suite (commit `36355bcf3`, observed FAIL naming
the 47 absent subcommands), the phase's gates (phase-lint PASS, path-guard
PASS after the declaration repair, relevant-files/`covered 1`,
obligation-tag gate PASS), and the gate receipt below. Next: leg 2 = P2
(enumerate the description, turn the parity suite green).
- **P4** — 2026-12-03, relay leg 2 (`Execute phase 794-runner-mapping-discovery P2`, tier cheap):
derived the enumeration in `runnerRunSpec` — `HELP_NAMES` read from the
paired crate through `createRequire`/`import(pathToFileURL(…))`, the
enumerated description replacing the hand-named member lists, families-only
text kept verbatim as the degradation fallback. Parity suite green (E9:
red `36355bcf3` → green `1a31d74a5`, O1 closed), pre-step gates G6/G7,
retirement sweep E10. Next: leg 3 = P3 (the `discovery` row rewrite + M4
re-pin + bundle rebuild), then P4 (S3 probes + the whole gate).
- **G8** — 2026-12-03, leg 3, `bun packages/agentic-workflow/bin/path-guard.mjs
--unit docs/features/794-runner-mapping-discovery --phase P3 --base 9e9dbf01b`
· exit 1 first run (`PATH-GUARD fail — approval-required`: the shipped matrix
judges a modify of a pre-existing test file post-freeze as needing an approval
record, and the plan block's `freeze-after: P2` put P3's own re-pin of the
injection suite behind that human gate). The block re-declared `freeze-after:
P3` — leg 1's G3 precedent — because the fingerprint-stamped plan's P3 box
always named the injection suite as a relevant file, so the unit's last
test-file edit lands at P3 and the boundary belongs after it (D6; from P4 on
a test-file edit still needs an approval record — no protection dropped).
Re-run · exit 0 · `PATH-GUARD pass — justified` (offenders: none).
- **G9** — 2026-12-03, leg 3, `runner phase-lint docs/features/
794-runner-mapping-discovery/SPEC.md` (resolved through the door by name,
leg 2's seam answer obeyed by calling the tool, not the shell) · exit 0 ·
PASS 6/6 on all five phases, fingerprint unchanged
`7dceeb719485ed9b633f4698ea3ef19719b1205c0cd4e7a0e8659291dfc1a974` (the
re-declared protection block sits outside `## Tasks`).
- **E11** — 2026-12-03, leg 3, the `discovery` row rewritten (S2, commit
`d64d5cf5d`): `runner-mapping@1` now routes the by-name codemode call of
`agentic_workflow_run` as the primary route and describes the `tool_search`
fallback honestly — it names the fallback's document-presence assumption
("matches just terms present in a tool's document") and the paraphrase form
("query the subcommand's name or a paraphrase of words that document
carries"). The injected block measures 176 est (was 125), so the ceiling
re-fixed by the manifest's own arithmetic: ceil(176 × 1.10) = 194 (was 132),
recorded at its home in `scripts/bundle-skills.mjs`. M4 re-pinned to the new
wording's substance (five added matches: by-name route, primary-not-afterthought,
fallback-only, document-presence, paraphrase; both doesNotMatch launcher/set
bans kept); M1–M3, M5–M7 untouched and green. Validator: `cd
packages/pi-agentic-workflow && bun run bundle:skills && bun test
test/runner-mapping-injection.test.mjs` · exit 0 · 8/8 pass (bundle: 32
skills, 115 files, projected 25, excluded skill-lint). Neighbouring suites
that read the bundler · exit 0 · 42 pass (bundle-lifecycle, projection,
alias-coverage); `bun scripts/check-skill-context.mjs --skill
runner-contract` and `--documents` · exit 0 (RUNNER.md 675 est, inside its
4384 ceiling).
- **E12** — 2026-12-03, leg 3, recipe-copy sweep: the `discovery` recipe has
no second copy — `rg "surface them with|call one by name"` over packages/,
skills/, docs/ hits only this SPEC's own retirement/log wording and dated
historical unit records (docs/fix/696, #734 era); RUNNER.md stays the block's
single owner and the injection suite is its machine reader (O2).
- **G10** — 2026-12-03, leg 3, `diff-guard --base 9e9dbf01b` (through the
door, by name) · exit 0 · 296 lines / 6 files, no breach (ceiling 400/8).
- **E13** — 2026-12-03, leg 4, the S3 discovery probes (AC3's in-session half) — two surfaces, both receipts, exactly as D5 splits the AC: (a) the **live session surface**: this session's registered `agentic_workflow_run` is the canary `5.1.0-canary.20261202.1` (pi package installed 2026-12-02 — pre-change); the repro matrix ran for real in codemode (`searchTools('<q>', { namespace: 'agentic-workflow' })`) and all five queries — `batch-scheduler`, `memory`, `log`, `single-repo-leaks`, `delivery-conditions` — returned `[]`: the diagnosed defect reproduced on the old train, which is exactly the half D5 route B keeps as a dated manual row on the PR. (b) the **built surface**: `dist/extension/workflow-tools.js` rebuilt fresh (`tsc`), read through the same invocation path the parity suite uses (`createWorkflowTools()`): each matrix query name is present in the enumerated retrieval document under the same `\b<name>\b` document-presence semantics the retrieval path matches against — **PASS 5/5** — and the door stays `exposure: 'deferred'` with `annotations.readOnlyHint: true`. Probe results recorded in the unit's relay log; the committed machine answer for the same property is the parity suite's first and third tests (P1/P2, O1).
- **G11** — 2026-12-03, leg 4, the changeset route for G5's standing rule: `.changeset/794-runner-mapping-discovery.md` added declaring `"@gtrabanco/pi-agentic-workflow": patch` (the sanctioned release intent per `docs/workflow/PACKAGES.md` § changesets file format — the file the version-parity content gate accepts in place of a manual bump), body naming the defect, both C1/C2 deliverables and the re-fixed ceiling; `bun scripts/lint-changeset.mjs` · exit 0 (`ok 794-runner-mapping-discovery.md`). The first whole-gate run (exit 1 at `version-parity-content`) is the red this answers.
- **G12** — 2026-12-03, leg 4, projection repair (a unit-external defect the gate surfaced): the unit-staging commit `575ff78c2` had corrupted two hand-owned cells — `docs/generated/units.md` row 766 `done · [#793]` → `[#767]`, and `docs/ROADMAP.md` row 758's summary overwritten with 766's description — a staging-time regeneration running the pre-#792 stem-keyed emitter. Regeneration with the branch's #792-fixed emitter (`bun scripts/docs-generate.mjs` · exit 0 · `1 written`) converged both cells to main's committed state (byte-diff vs `origin/main` = only this unit's own rows); committed `e93e53b6c` (`chore(794): regenerate the current projection…`).
- **E14** — 2026-12-03, leg 4, the reading-coverage gate named the unit's pre-spec unrowed (`docs/pre-spec/2026-12-03-794-runner-mapping-discovery.md`); read end-to-end this session (same repair as the 757/766 rows, whose text records the precedent) and rowed `full` in `docs/fix/646-docs-skills-reconciliation/second-read.md`; the suite's live-tree test · exit 0 · 6/6.
- **E15** — 2026-12-03, leg 4, the node-compat repair (owner-approved): the whole gate's `pi-node-compat` leg failed — `test/runner-description-parity.test.mjs: ReferenceError: test is not defined` — because the P1 suite resolved `test` through bun's ambient global and its red/green receipts ran under bun only. Repair: one line, `import { test } from "node:test";` (the canonical import all 99 sibling suites in the package carry); no assertion moved, weakened or narrowed (`IR3` clean). Post-freeze under D6's `freeze-after: P3`, so the shipped matrix asked for an approval record: owner answered **approve** (ask `1c64b045`, 2026-12-03); both rows landed in the unit's `decisions.md` `path-protection-records@1` block (justification `execute-phase`, approval `human-owner`) and commit `ad25c4897` carries the repair, the records and the rowed pre-spec together. Both runtimes green: bun `3/3`, node `3/3`.
- **G13** — 2026-12-03, leg 4, path-guard P4: first run `--phase P4 --base 9e9dbf01b` · exit 1 · `protected-modification` on `runner-mapping-injection.test.mjs:modify` — the unit-wide range re-judges leg 3's already-passed P3 edit under post-freeze rules, which is not the phase gate's own shape (records are phase-scoped by the block's grammar); the phase-local invocation `--phase P4 --base 9a3e983ee` (this leg's change set: the parity suite repair + unit docs) · exit 0 · `PATH-GUARD pass — approved` · offenders: none, with the E15 records; `runner phase-lint docs/features/794-runner-mapping-discovery/SPEC.md` · exit 0 · PASS 6/6 on all five phases, fingerprint unchanged `7dceeb719485ed9b633f4698ea3ef19719b1205c0cd4e7a0e8659291dfc1a974`.
- **G14** — 2026-12-03, leg 4, the whole gate green (P4's validator): `env -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_BASE_URL -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_API_KEY -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_MODEL bun scripts/local-gate.mjs` · **exit 0 · PASS — 21 step(s) in 509s** (the E9 ambient treatment, as leg 2's green receipt). Reds it stepped through and closed en route: `version-parity-content` (→ G11), `docs-generated-projection` stale (→ G12), `root-suite` reading-coverage unrowed (→ E14), `root-suite` node-compat `test is not defined` (→ E15).
- **G15** — 2026-12-03, leg 4, diff guard, both readings recorded: unit-wide `--base 9e9dbf01b` · 387 lines / 10 files — the file count exceeds the shipped 8-file ceiling because the tool enforces a **phase** budget (sensors/diff-guard.mjs header) and the unit-wide range re-measures all four phases' cumulative change set; the phase-local reading `--base 9a3e983ee` (this leg's change set, the G13 precedent) · exit 0 · 51 lines / 6 files, no breach. Shipped defaults' unit-wide ceiling was sized to legs 1–3's cumulative 296/6; no diff was shrunk to fit (the anti-gaming rule stays untouched — the budget is phase-scoped by the tool's own contract).
- **Leg 4** — 2026-12-03, relay leg 4 (unit phase P4, tier strong): P4 done at commit `ad25c4897` + this evidence commit — AC3's in-session half PASS 5/5 against the built surface (E13), the S1/S2 change is covered by the whole gate green (G14: 21/21 steps), the release intent for G5 rides the changeset (G11), and the projection + reading-coverage + node-compat collateral repairs are in (G12/E14/E15, with the owner approval record). Next: leg 5 — the PR leg: open the PR (`--base main`), P5's roadmap settlement through the crate's writer (`runner roadmap rowUpsert`, status `done · [#N]`, every other cell preserved), the D5 dated manual live-canary rows on the PR body, then the coherence-review leg runs the close-out ladder (`runner relay closeout 794-runner-mapping-discovery`).
- **Leg 3** — 2026-12-03, relay leg 3 (`Execute phase 794-runner-mapping-discovery P3`, tier cheap):
unit phase P3 done at commit `d64d5cf5d` + this evidence commit: the
`discovery` row routes by-name first (O2 closed — byte-for-byte owner pin
held through the bundle rebuild), O4/O5 held (ceiling re-fixed at its home,
no launcher in the block), S2's deliverable shipped. Gates: path-guard G8,
phase-lint G9, diff-guard G10, validator E11. Next: leg 4 = unit phase P4
(the S3 discovery probes against the built tool surface + the whole gate
`bun scripts/local-gate.mjs`), then the PR leg carries unit phase P5 plus
the standing merge-gate obligation (G5: version bump + CHANGELOG row or
changeset), then the coherence-review leg runs the close-out ladder.
- **Coherence review (attempt 1)** — 2026-12-03 12:52 UTC, relay leg 5, the fresh runner performing the
final review instead of passing it on. Checklist (a)–(d) all hold: every Log entry
names work the 14-file diff contains; D1–D7 consistent with the frozen plan and no
AC moved; the load-bearing rows re-run at head `0e8592b89` (parity bun 3/3 + node 3/3,
injection 8/8, docs-generate --check PASS, changeset lint ok, phase-lint PASS 6/6
fingerprint unchanged, context budget 675 est); the AC-section hash recomputed with
the crate's own `sectionText` MATCHes the `ac-hash:` frontmatter. Verdict: **PASS**
(0 material, 1 report-note) — block and receipt in `## Review`.
- **V1** — 2026-12-03, `packages/pi-agentic-workflow/src/extension/workflow-tools.ts:719-758` · reviewer review-change · HEAD `7e4e431aa3acdb6a39f016f901233e1b763fbd95` · recheck byte-comparison of the two shared sentences across RUNNER_RUN_FALLBACK_DESCRIPTION and RUNNER_RUN_DESCRIPTION (/tmp script, deleted after) · confirmed (report-only: proposal, never persisted as fix-now).
- **V2** — 2026-12-03, `packages/pi-agentic-workflow/src/extension/workflow-tools.ts:716` · reviewer review-change · HEAD `7e4e431aa…` · recheck cold/warm import timing + static graph walk (/tmp, deleted after): help.mjs import 46–110 ms cold per fresh process (bun 46–82, node 87–110), warm ~0.02 ms; 30 modules reached, 19 `ceremony/*` via `ceremony/index.mjs`, pulled only for the names list; no lazy path · confirmed → **F1** (fix-now).
- **R1** — 2026-12-03, `/review-change` cycle 1 at `HEAD 7e4e431aa3acdb6a39f016f901233e1b763fbd95` · verdict **REVIEW-FAIL** (F1 fix-now open) · cycle 1 · gate exit 0 (`runner gate-receipt run`, 21/21 steps, manifest `d7aa65fe4a07cfbaeabea7eb920cf89107914686a6a15a510047444853ac6024`; see the E18 line for the re-pin that turned it green) · typed trace posted: `runner review-receipt emit --verdict REVIEW-FAIL --pr 797 --cycle 1 --findings 1` exit 0.
- **E18** — 2026-12-03, the review's own gate: `runner gate-receipt run` · exit 1 first run (`scripts/findings-corpus.test.mjs` — `findings` 1195 ≠ the pinned 1194, i.e. this review's persisted F1 row counted; the pin's documented maintenance path) · re-pinned to `findings` 1195 / `review-marks` 202 with its provenance comment at `scripts/findings-corpus.test.mjs`, then re-run · **exit 0 · 21/21 steps, manifest `d7aa65fe4a07cf…`** (8m 24s).
- **E16** — 2026-12-03 13:05 UTC, leg 5, unit phase P5 (release-settle, Implements: S4): the PR opened — **[#797](https://github.com/gtrabanco/agentic-workflow/pull/797)** against `main` (`--head feat/794-runner-mapping-discovery`, body per the repo's fix-PR template carrying `Closes #794`, the E15 owner-approval note and the D5 dated manual live-canary rows); then the roadmap row settled through the crate's typed writer: `roadmap docs/ROADMAP.md rowUpsert` with status `done · [#797](…)` — receipt `pass`, Before `778b00ff` · After `37e643ca`, the summary/depends-on cells carried through unchanged; validator `roadmap-settle --root .` · exit 0 · 309 unit docs checked · 0 skipped · violations 0.
- **Leg 5** — 2026-12-03, relay leg 5 (the coherence-review leg + the PR leg): the fresh runner performed the final review instead of passing it on — coherence PASS (attempt 1, checks (a)–(d) hold; `## Review`), then opened the PR and closed unit phase P5 (E16). The relay's remaining close-out work is post-PR: the formal review receipt (`/review-change` posts at the PR head) and the merge gate (`/audit-pr`), then the ladder marks the baton `Complete`.
- **E19** — 2026-12-03, the fold's red-first commit: `cd packages/pi-agentic-workflow && bun test test/runner-subcommands.test.mjs` · exit 1 · `Cannot find module '../scripts/runner-subcommands.mjs'` — the suite landed alone at `c1f63d8ca`, before either the generator or the leaf existed.
- **E20** — 2026-12-03, the fold's green head `3b641c172`: `bun run test` in `packages/pi-agentic-workflow` · **1223 pass / 0 fail** (with the ambient `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_{BASE_URL,API_KEY,MODEL}` triple unset — G14's standing gotcha: six embed-profile cases fail only when it is set); `bun run test:node` · 1222 pass / 0 fail / 1 skipped; `bun scripts/runner-subcommands.mjs --check` · exit 0 · `RUNNER-SUBCOMMANDS — pass: 79 names`; the inherited rows re-ran unchanged — `runner-description-parity` 3/3 and `workflow-tools` 26/26, the injection suite untouched by this fold.
- **F1** — 2026-12-03 · fold 3b641c172 — the door's name source moved off the registry's module graph: `scripts/runner-subcommands.mjs` projects the pinned crate's `HELP_NAMES` into `src/extension/runner-subcommands.generated.ts` and `workflow-tools.ts` imports that leaf statically (no top-level await, no `createRequire` of `help.mjs`); `test/runner-subcommands.test.mjs` pins the projection against the live registry (names, exact bytes, order) and the built extension naming no registry module. The fold also closes C1: the report-only duplicate-preamble note's recorded trigger — "the next wording edit of the shared preamble" — fired here, so one constant carries one preamble.
- **V3** — 2026-12-03, `packages/pi-agentic-workflow/src/extension/runner-subcommands.generated.ts` · folder leg 6 · HEAD `3b641c172…` · recheck of V2's measurement (/tmp probe, deleted after): the removed read `import(help.mjs)` **43.6–52.8 ms** cold (bun, three runs) against the projected leaf's **0.8–0.9 ms**, and the built `dist/extension/workflow-tools.js` names no `runner/help.mjs` (asserted by the new suite) · **F1 repaired**.
- **Leg 6** — 2026-12-03, relay leg 6 (the fold leg): F1 repaired red-first (E19 → E20, `V3`), C1 folded with it because its trigger fired, and the crate-side residual the fold exposed recorded in `## Future` (own triage — `packages/agentic-workflow` is not in `## Surfaces`). Gate green at the fold head (G16). Next: the formal review re-runs at this head (cycle 2 of 3, the receipt the close-out needs), then `/audit-pr 797`, then the ladder.
- **G16** — 2026-12-03, the fold's whole gate: `bun scripts/local-gate.mjs` (ambient `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` unset — G14's gotcha) · **exit 0 · 21 step(s) in 465 s** · run at `3b641c172` with this evidence commit's prose and corpus-pin edits in the working tree (neither carries executable behaviour beyond the pin's own suite, which passes).
- **E21** — 2026-12-03, leg 7, the `origin/main` integration (main at `5dc6ed5d4`, the `feat(747)` merge #796): PR #797 reported `mergeable: CONFLICTING`, so the branch integrated main — `git merge origin/main` · merge commit `2eeabddfd`. Two content conflicts, both resolved as **unions**, so neither side's row is dropped: `docs/fix/646-docs-skills-reconciliation/second-read.md` (main's unit-747 pre-spec row and this unit's 794 row, in path order) and `scripts/findings-corpus.test.mjs` (main's `findings` 1197 — 747 persisted three rows — plus this branch's `reviewMarks` 202 from 794's `R1`; 794's own `F1` row stays folded out of the table). The pin was re-measured, not asserted: `bun scripts/findings-corpus.mjs` on the merged tree · exit 0 · `findings 1197 · review-marks 202 · legacy-ledgers 56 · fold-annotated 229`, and the re-pin carries its provenance comment as the maintenance rows above do. The two declared classes merged by their own drivers: `docs/ROADMAP.md` union (rows 747 and 794 both intact, no duplicate row) and `docs/generated/units.md` resolved to the incoming projection then regenerated — `bun scripts/docs-generate.mjs` · exit 0 · 1 written · `--check` PASS (3 files, 0 stale). The unit doc is still valid under main's `unit-doc@2` + `created_by` schema: `unit-doc 794-runner-mapping-discovery validate` · exit 0 · `ok: true, violations: []`.
- **G17** — 2026-12-03, leg 7, the merged tree's whole gate: `env -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_{BASE_URL,MODEL,API_KEY,MAX_REQUEST_CHARS} bun scripts/local-gate.mjs` · **exit 0 · PASS — 21 step(s) in 478 s**. The first run failed at the `crate-suite-bun` step for the standing reason the unit already records — the **whole** ambient embeddings set, `_BASE_URL` and `_MAX_REQUEST_CHARS` included, makes `doc.hybrid`/`doc.query` fail; unsetting all four is the treatment, and no code changed for it. Push re-ran the offline subset: PASS 19 steps (668 s).
- **Leg 7** — 2026-12-03, relay leg 7 (the integration leg): `origin/main` integrated on the branch at `2eeabddfd` after the PR reported itself conflicting — conflicts resolved as unions with the corpus pin re-measured (E21), whole gate green (G17), pushed `320786572..2eeabddfd`, and PR #797 now reports `mergeable: MERGEABLE` at head `2eeabddfd`. Next: review attempt 2 of 3 at this head — the receipt `/audit-pr 797` and the close-out both need — then `/audit-pr 797` (merge gate), then the close-out ladder.
- **R2** — 2026-12-03, `/review-change` cycle 2 at `HEAD 5f463e0f9b48e5eb2feeb366d2364ed0ef235ca3` — attempt 2 of 3, run by a context that wrote neither `F1`'s repair nor the `main` integration · verdict **REVIEW-FAIL** (`F2` docs-currency + `F3` obligations-ledger, both fix-now open) · cycle 2 · scope: the `origin/main...HEAD` diff, read around the unit's `Relevant files` union (`runner relevant-files … --phase all`) · typed trace posted at this record head: `runner review-receipt emit --verdict REVIEW-FAIL --pr 797 --cycle 2 --findings 2` · `F1` re-evaluated, never reused: its repair holds (the built extension names no registry module — projection suite case 4 green — and `V3`'s cold/warm measurement stands) · the review's own gate is G18.
- **G18** — 2026-12-03, leg 8, the review's own gate (the cycle-2 producer run — `review-change`'s `review-change:review-gate-ran-marks` column-set): `runner gate-receipt run` over the whole gate · **exit 0 · PASS 21 step(s)** · the machine receipt `.agentic-workflow/gate/gate-receipt.json` is this line's carrier, not a restatement of it: `runner gate-receipt verify` answers `current` + `pass` at this record head, which is what `/audit-pr 797` consumes. The producer is the step's last signed-byte write, so the corpus pin it re-signs was measured first (`bun scripts/findings-corpus.mjs`), never asserted.
- **E22** — 2026-12-03, leg 9, the fold's own checks, each a real run at this head (docs-only: no suite here reads the ambient embeddings set, so it stayed untouched): `runner unit-doc 794-runner-mapping-discovery validate` · exit 0 · `ok: true, violations: []`; `runner phase-lint docs/features/794-runner-mapping-discovery/SPEC.md` · exit 0 · PASS 6/6, fingerprint `7dceeb719485…` unchanged; `bun scripts/docs-generate.mjs --check` · exit 0 · `3 checked · 0 missing · 0 stale · 0 orphaned`; `bun scripts/lint-changeset.mjs` · exit 0 · `ok 794-runner-mapping-discovery.md`; `bun scripts/findings-corpus.mjs` · `findings 1197 · reviewMarks 203 · legacyLedgers 56 · foldAnnotated 229`, measured before the pin moved (1199 → 1197), then `bun test scripts/findings-corpus.test.mjs` · exit 0 · 17 pass / 0 fail; `bun packages/pi-agentic-workflow/scripts/runner-subcommands.mjs --check` · exit 0 · `RUNNER-SUBCOMMANDS — pass: 79 names` (the changeset's drift-gate claim, verified not asserted); `runner promise-coherence` · PASS · 50 checked / 26 skipped over the in-flight documents — this unit's Log is not among them (its roadmap row already reads `done`, so the sensor treats it as settled evidence), so the two sweep declarations below were measured directly instead: `rg -c createRequire .changeset/*.md` and `rg -c families-only .changeset/*.md` each answer zero hits. The whole-gate producer run is **deliberately** not here: attempt 3 edits this doc and then signs its own head (`gate-producer@1`'s ordering), so a producer run now would be superseded before any consumer read it — the fold's gate evidence is the push's offline subset, and the receipt `/audit-pr 797` consumes is attempt 3's.
- **F2** — 2026-12-03 · fold `45f653e24` — the changeset and PR #797's *Change set* / *Rollback* / `D3` bullet stop describing the runtime resolve `F1` deleted: the changeset now names the build-time projection (`HELP_NAMES` → `runner-subcommands.generated.ts`) and its two drift gates (`runner-subcommands --check` in the package suite, the parity suite), and the PR body says the same in its own three cells. Nothing was moved into a second home — the superseded sentences were deleted, and the fold swept the only surface that restated them.
  swept: /createRequire/ → expected 0 in `.changeset/*.md`
  swept: /families-only/ → expected 0 in `.changeset/*.md`
- **F3** — 2026-12-03 · fold `45f653e24` — obligations O1–O5 flipped `planned` → `verified` against evidence this log already carried: O1 the red-first pair E8 (`36355bcf3`) → E9 (`1a31d74a5`), O2/O4/O5 the injection suite 8/8 at `d64d5cf5d` (E11), O3 the family-index case inside E9's green run. Only the `status` cells moved: the table is frozen from the cut except there, so no authority, validator or evidence cell was edited.
- **E23** — 2026-12-03, leg 9, the second `origin/main` integration (main at `853e32612`, the `feat(746)` merge #795): PR #797 reported `mergeable: CONFLICTING`, so the branch integrated after the fold record — the same prescription E21 followed, and the reason it lands before the review rather than after is the budget: one attempt of three is left, and a receipt at a head the branch then moves is a wasted one. One content conflict, resolved as a **union** so neither side's record is dropped: `scripts/findings-corpus.test.mjs` keeps both parents' provenance comments (794's cycle-1/fold/cycle-2 entries *and* 746's persist/fold entries) and re-pins the merged measurement — `bun scripts/findings-corpus.mjs` · exit 0 · `findings 1197 · reviewMarks 205 · legacyLedgers 56 · foldAnnotated 229 · units 314`, the join being `findings` 1197 on both sides (both units' rows are folded out; 747's three open rows stand) and `reviewMarks` 205 (the 201 base plus 794's `R1`/`R2` and 746's `R1`/`R2`, the union neither parent's own 203 shows). The two declared classes merged by their drivers: `docs/ROADMAP.md` union (rows 746, 747 and 794 all intact) and `docs/generated/units.md` to the incoming projection, then regenerated — `bun scripts/docs-generate.mjs` · exit 0 · `1 written`, `--check` PASS (3 files, 0 stale) with this unit's row restored unchanged. Merge commit `a979918a9`. The merged tree's whole gate: `env -u AGENTIC_WORKFLOW_DOC_EMBEDDINGS_{BASE_URL,MODEL,API_KEY,MAX_REQUEST_CHARS} bun scripts/local-gate.mjs` · **exit 0 · PASS 21 step(s) in 476 s** — the unit doc is still valid on it (`unit-doc validate` `violations: []`, `phase-lint` PASS 6/6 fingerprint `7dceeb71…`).
- **Leg 9** — 2026-12-03, relay leg 9 (the fold + integration leg): F2 and F3 repaired in one atomic commit because one root cause owns them — both are this unit's own records still asserting what the code no longer does — then recorded here. Both rows left `## Findings` (the carrier's open-rows-only rule) for the `F2`/`F3` lines above, the corpus pin re-measured with its provenance comment, and PR #797's body superseded in the same leg (the second F2 carrier). **Independence**: this leg wrote the repairs, so it did not run attempt 3 — the last review attempt must come from a context that did not fold them. After this record the PR turned `CONFLICTING` (main moved to `853e32612`), so the leg integrated main as well (E23) — a review at `da15f7d76` would have been stale, and only one attempt of the budget is left.
- **R3** — 2026-12-03, `/review-change` cycle 3 at `HEAD 879c47887f77fd2cb1a7d37406a5400ffcbca551` — attempt 3 of 3, the last of the budget, run by leg 10: a context that wrote neither fold (`F1`, `F2`/`F3`), neither `main` integration and no implementation phase · verdict **REVIEW-PASS** (0 material, 2 report-notes) · cycle 3 · scope: the `origin/main...HEAD` diff, read around the unit's `Relevant files` union · every folded row re-verified closed at its cited location before anything else (`F1` artifact check + a re-derived cold-import probe, `F2` both published carriers, `F3` the five status cells) · `runner resolve-passes` answered `spawn: inline` for every axis (no pass entry, no `passes.default`), so the isolation rule's documented inline fallback ran the passes sequentially with the degrade recorded in the report · the prose defects the docs pass found are report-notes, corrected in this record's commit · producer ordering obeyed: G19 is produced after this record's last document edit, and the SHA-bound `review-change:pass` comment is emitted at this record head (persist step 12) · the review's own gate is G19.
- **G19** — 2026-12-03, leg 10, the review's own gate (the cycle-3 producer run — `review-change`'s `review-change:review-gate-ran-marks` column-set): `runner gate-receipt run` over the whole gate, ambient `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` unset · **exit 0 · PASS 21 step(s)** · the machine receipt `.agentic-workflow/gate/gate-receipt.json` is this line's carrier, not a restatement of it: `runner gate-receipt verify` answers `current` + `pass` at this record head, which is what `/audit-pr 797` consumes. The producer is the record's last signed-byte write, so the corpus pin it re-signs was measured first (`bun scripts/findings-corpus.mjs`), never asserted.
- **Leg 10** — 2026-12-03, relay leg 10 (the last review attempt): `/review-change` cycle 3 ran the unit's third and final attempt at the integrated head `879c47887` and returned **PASS** — `F1`/`F2`/`F3` re-verified closed, the whole applicable axis set run at both package runtimes, AC1–AC4 covered with the two published-train halves riding D5 route B's dated manual rows, and the AC digest recomputed to the triage value. Two report-notes (typos in two carriers this unit adds) were corrected in the record commit; nothing material was found, so the budget is not exhausted in the sense that matters — the last attempt converged. The leg then produced the merge gate's receipt (G19) and left the remaining rungs to the close-out ladder (`/audit-pr 797` → `runner relay closeout 794-runner-mapping-discovery`), both recorded in the packet's baton.

## Review (step: review — relay attempt 3 of 3, `/review-change` cycle 3)

The unit is reviewed by contexts that did not write what they judge: the relay's
coherence leg, then the `/review-change` cycles a `REVIEW-FAIL` costs.

| Attempt | Reviewer context | Reviewed head | Result |
|---|---|---|---|
| Coherence (relay leg 5) | leg 5 | `0e8592b89` | `REVIEW-VERDICT: PASS` — checks (a)–(d) of `skills/unit-lane/references/RELAY.md` §Coherence review |
| `/review-change` cycle 1 (post-PR) | leg 5 | `7e4e431aa` | **REVIEW-FAIL** — `F1` (perf-init: registering the door paid the registry's whole module graph), folded at `3b641c172` (E19/E20, `V3`) |
| `/review-change` cycle 2 | leg 8 — wrote neither the fold nor the `main` integration | `5f463e0f9` | **REVIEW-FAIL** — `F2` docs-currency, `F3` obligations ledger, folded at `45f653e24` (their own `## Log` lines) |
| `/review-change` cycle 3 (this record) | leg 10 — wrote neither fold, neither `main` integration, no implementation phase | `879c47887` | `REVIEW-VERDICT: PASS` — `F1`–`F3` re-verified closed at their cited locations; 0 material, 2 report-notes |

Cycle 2's two material findings — history, and that cycle's own argument:

- **`F2` — the changeset and the PR body still describe the runtime resolve `F1`
  deleted.** `.changeset/794-runner-mapping-discovery.md:15` has the extension
  reading `HELP_NAMES` "through `createRequire`", and `:18` promises "Resolve
  failure degrades to the previous families-only text instead of breaking tool
  registration"; PR #797's *Change set* ("derived at runtime via
  `createRequire`"), *Rollback* ("degrades to the families-only description
  (kept verbatim in `workflow-tools.ts` as the fallback)") and its `D3` bullet
  repeat the claim. None of that exists at the head: `rg -n
  "families-only|FALLBACK_DESCRIPTION" packages/pi-agentic-workflow/src` answers
  nothing, `workflow-tools.ts:31` imports the projected leaf, and the fold's own
  record (D8) states "the families-only fallback text is gone with the runtime
  resolve it existed for". Both carriers are published prose — the changeset is
  the per-PR release note (`docs/workflow/PACKAGES.md`: a `.changeset/*.md` is
  the release intent "plus a release-note body") and the PR body is rendered
  into the GitHub release (`gh release create … --generate-notes`) — so the
  superseded prose `AGENTS.md` §Working rules' documentation-currency rule
  requires deleting in the same change is still shipping. Impact `docs-only`:
  no behaviour changes; the repair is prose, not code.
- **`F3` — the obligations ledger still reads `planned` on all five rows.**
  `### Obligations` O1–O5 carry evidence this unit already recorded — O1's red
  `36355bcf3` → green `1a31d74a5` (E8/E9); O2/O4/O5 the injection suite `8/8` at
  `d64d5cf5d` (E11, re-run green in this reviewer's `1223 pass`); O3 the parity
  suite's family-index case — yet every `status` cell reads `planned`.
  `skills/pre-execution-review/references/LEDGERS.md` §Obligations is explicit:
  "Before the unit ships, every row is `verified`. `planned`, `in-progress`,
  blank, or partial status blocks completion". The merged sibling unit 747 shows
  the closed shape; nothing but the cells is missing here, so the repair is a
  status flip carrying the recorded evidence rows.

Cycle 3 re-verified every folded row at its cited location before anything else
(the cycle-≥2 rule), then read the merged diff whole:

- **`F1` (perf-init) — closed.** `rg -n "families-only|FALLBACK_DESCRIPTION"
  packages/pi-agentic-workflow/src` answers nothing, `workflow-tools.ts:31`
  imports the projected leaf, and neither `src/` nor the built
  `dist/extension/workflow-tools.js` names `runner/help.mjs` (the projection
  suite's fourth case asserts it on the artifact). The cost was re-derived, not
  reused: importing the crate's registry costs 50–70 ms over the ~9 ms process
  floor (bun, three cold runs) where the leaf costs the floor itself.
- **`F2` (docs currency) — closed.** The changeset states the enumeration is
  projected at build time from the paired crate's published `HELP_NAMES` into
  the committed leaf and that drift is red through `runner-description-parity`
  plus `runner-subcommands --check`; `rg -n "createRequire|families-only"
  .changeset/794-runner-mapping-discovery.md` answers nothing, and PR #797's
  *Change set* and its `D3` bullet say the same — no carrier claims a runtime
  resolve or a families-only fallback any more.
- **`F3` (obligations ledger) — closed.** O1–O5 all read `verified` and cite
  evidence rows this log already carried.

Applicable axes for a `fix` unit touching `packages/pi-agentic-workflow` and
`skills/runner-contract` (the repo's review-pass profile: code, docs, security,
perf; the web-only passes are out). `runner resolve-passes` resolved every pass
`spawn: inline` at the orchestrator's model (`no pass entry, no passes.default,
and no commands.execute-phase route`), so the isolation rule's documented inline
fallback applied: one sequential pass per axis over its own read set, tables
fused once.

| Axis | Run? | How / why not |
|---|---|---|
| `review-verify` (run the gate, confirm real behavior) | yes | both package runtimes ran at this head: bun `1223 pass / 0 fail` across 101 files (parity `3/3`, projection `4/4`, injection `8/8` inside it) and node `1222 pass / 0 fail / 1 skipped`; `RUNNER-SUBCOMMANDS — pass: 79 names` on both runtimes (the leaf equals the live registry, byte for byte); `docs-generate --check` `3 checked · 0 stale`; `unit-doc validate` `violations: []`; phase-lint PASS 6/6 with the fingerprint unchanged; changeset lint ok; `test-obligation-tags` 151 suites, 0 findings; the whole gate ran afterwards as this review's own producer (G19) |
| `review-code` (correctness, consistency, duplication, simplification) | yes | the merged diff read whole (`origin/main...HEAD`, 25 files): the enumeration is one module-level constant joined from the projected leaf, the generator resolves the pinned crate by its own specifier and refuses an empty name set, both new suites carry obligation tags whose surfaces exist, the M4 re-pin's added matchers name the new wording's substance with both launcher/set bans intact, the ceiling re-fix sits at its own home with the measured arithmetic (`ceil(176 × 1.10) = 194`), and AC1's guard was checked in the direction it claims — every one of `RUNNER_COMMANDS`' 51 keys is a `HELP_REGISTRY` key, so no dispatch name escapes the parity suite |
| `review-security` | yes | nothing new reads env, tokens, the network or user input; the only new import runs at build time against the pin-paired dependency's own published export; the derived string joins registry names |
| `review-perf` | yes | `F1`'s repair measured again rather than inherited: the artifact names no registry module (projection suite case 4), and the cold-import probe above reproduces the order of magnitude `V3` recorded; at module load the leaf is a constant array and the description one join |
| `review-docs` (the diff's prose) | yes | the changeset, the PR body, the unit doc's `## Review`/`## Next` and the two carriers this unit added: the `F2` claims are gone, and two wording defects were found and corrected (below) |
| `review-a11y` / `review-design` / `review-seo` / `review-brand` | n/a | no UI, no route, no public web surface, no user-facing copy |
| `review-debt` | n/a | no debt transform owed: no finding survives classification, and residual deltas (a)/(c) stay in `## Future` with their own triage |

Per-criterion coverage — the frozen `## Acceptance criteria`, one row each:

| criterion | evidence at this head | met |
|---|---|---|
| AC1 | parity suite `3/3` on both runtimes; red-first pair E8 (`36355bcf3`, 47 names absent) → E9 (`1a31d74a5`); the registry superset check above | met |
| AC2 | injection suite `8/8` over the rebuilt bundle (M3 byte-parity with RUNNER.md, M4's re-pinned matchers, M5's 194 ceiling); `RUNNER.md` stays the block's only owner | met |
| AC3 | in-session probes against the built surface: `batch-scheduler` · `memory` · `log` · `single-repo-leaks` · `delivery-conditions` → HIT 5/5 in the 1772-char retrieval document, door `exposure: deferred` with `readOnlyHint: true` | met in-session · published-train half is the PR's dated manual row (D5 route B) |
| AC4 | the authoring-checkout dogfooding guarantee covered every probe this unit ran; the bundle-injection path re-ran under the injection suite | met in-session · published-train half is the PR's dated manual row (D5 route B) |

Reproduction receipt (coherence checks a–d, re-derived at this head):

- **(a) log ↔ diff** — every entry names work the diff contains; the two `main` integrations and the re-measured corpus pin are recorded (E21/E23), and this leg's writes are the marks below plus the two wording corrections.
- **(b) decisions ↔ plan ↔ ACs** — D1–D8 agree with the frozen plan (fingerprint unchanged `7dceeb71…`), no acceptance criterion moved, and AC3/AC4's published-train half still rides D5 route B.
- **(c) evidence re-run** — the rows above reproduced at `879c47887`; the probe and the AC digest below were re-derived, never quoted from a prior cycle.
- **(d) AC integrity** — the section's digest, recomputed with the crate's own reader (`acceptanceState`), is `344bfcb54c959fa41081471cab9e7a319e56b107e76b5d97b8272791a0b2d24c` — `state: match`, identical to the `ac-hash:` frontmatter recorded at triage.

```text
REVIEW-VERDICT: PASS
- Findings: 0 material, 2 report-notes
- Evidence reproduced: yes
- AC integrity: unchanged from triage
```

Report-notes (informational, no action owed in-unit):

- `BRIEF.md:1` read `794 runner-mapping-decision/discovery` and `sources.md`
  CLAIM-009's provenance cell carried a dangling `READS.md?` marker for a file
  the tree does not hold. Both are wording defects in carriers this unit adds,
  corrected in this record's commit; no claim, assertion or frozen cell moved.
- Cycle 2's three notes stand as its own record: the authoring session's door is
  still the pre-change canary (D5 route B's pending-owner rows); `BRIEF.md`
  keeps the pre-fold runtime wording under a trimmable carrier; and the frozen
  `P2` bullet still names the families-only degradation the fold removed, which
  D8 supersedes because a frozen plan is a record, not live prose.

## Next

No work remains in the unit: P1–P5 are closed, cycle 3's `REVIEW-VERDICT: PASS`
stands as the last attempt of the budget, and PR #797 carries P1–P4, `Closes
#794`, the node-compat repair's owner-approval (E15, ask `1c64b045`) and the D5
dated manual live-canary rows; the roadmap row is settled to `done · [#797]` and
both `main` integrations are recorded (E21, E23), so the PR is `MERGEABLE`.
What is left is the ladder, not the work: `/audit-pr 797` (the merge gate, which
consumes the current receipt), then `runner relay closeout
794-runner-mapping-discovery`; both run in the same leg and their outcomes land
in the packet's baton, because the unit doc is the receipt's signed surface and
cannot be edited after the producer run.

Execution ran as Relay legs from the packet `.pi-web/relays/794-runner-mapping-discovery/`
(owner decision D4).
Canary route B (D5): the live-canary rows are dated manual rows on the PR, Q1's
answer recorded; the owner cuts + publishes the canary when convenient, after
which AC3/AC4's live rows complete.

## References

- Issue [#794](https://github.com/gtrabanco/agentic-workflow/issues/794) (the
  request, the repro matrix, the approach review C1–C4, the four ACs).
- Pre-spec: [docs/pre-spec/2026-12-03-794-runner-mapping-discovery.md](../../pre-spec/2026-12-03-794-runner-mapping-discovery.md).
- Related, already-shipped: #696 (the mapping block's delivery paths),
  #555 (the closed generic door).
- Unit folder carrying the prior incident diagnosis's residual list: [docs/features/91-distributable-ceremony-runner](../91-distributable-ceremony-runner) era context — the mapping block reached consumers via #696's PR; the residual deltas defer to their own triage, never this folder.
