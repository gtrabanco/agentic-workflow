---
# Uncomment and set the keys the unit needs; until type/scope are set, the readers fall back to the folder
# (type) and to the requirement count (scope).
type: fix
scope: small
# ac-hash: <sha256 of the ## Acceptance criteria section — the design step writes it>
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

## Retirements

Strictly additive on the machine side (no surface, token or registration is
removed); the only *replaced* thing is the `discovery` row's wording, which is
superseded prose deleted in the same change under the documentation-currency
rule — the injection pin flips with it. Two plan-time checks close this
section: (a) `rg -n "~20 of ~70|enumerates only" packages/ skills/ docs/`
after the change shows no outstanding restatement of the old enumeration
shape; (b) no other copy of the `discovery` recipe exists — RUNNER.md is the
block's single owner, and the injection test is its machine reader.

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
  same PR or the pi package's suite goes red. Binds every future subcommand
  author (and the canary cut that ships the pi package).
- The `runner-mapping@1` wording pin binds every future wording edit to the
  injection test in the same change — unchanged rule, new wording.

## Applicable tests

The tests this unit will run (triage-decided; the plan step freezes the set):

- packages/pi-agentic-workflow suite (`bun run test` there) — the parity test
  added red-first against the enumerated description, the injection pin
  flipped with the new wording;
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

Seed list, frozen at the plan step (one phase per hand-off at `implement`):

- P1 — red-first: add the package test that refuses an `agentic_workflow_run`
  description missing any name the CLI dispatch table publishes; observe it
  failing against the current ~20-name description (validator:
  `cd packages/pi-agentic-workflow && bun run test` exits 1 on the new test
  alone, suite green on the red commit)
  (Implements: S1)
  - Relevant files: packages/pi-agentic-workflow/test/runner-mapping-description-parity.test.mjs, packages/pi-agentic-workflow/src/extension/workflow-tools.ts
- P2 — enumerate: make the description name every subcommand the published
  registry
  carries, sourced from the crate's own table so parity is structural, not
  hand-maintained (validator: `cd packages/pi-agentic-workflow && bun run
  test` exits 0 with the P1 test green)
  (Implements: S1)
  - Relevant files: packages/pi-agentic-workflow/src/extension/workflow-tools.ts
- P3 — rewrite the `runner-mapping@1` `discovery` row (by-name codemode
  primary; the search fallback described honestly with the paraphrase form)
  and flip the injection pin to the new wording; rebuild the bundle
  (validator: `bun run bundle:skills` exits 0; `test/runner-mapping-injection.test.mjs`
  green)
  (Implements: S2)
  - Relevant files: skills/runner-contract/references/RUNNER.md, packages/pi-agentic-workflow/test/runner-mapping-injection.test.mjs, packages/pi-agentic-workflow/scripts/bundle-skills.mjs
- P4 — verification: the S3 discovery probes against the built tool surface
  (validator: the S3 matrix queries hit `agentic_workflow_run`), plus a gate
  run over the changed files (validator: `bun scripts/local-gate.mjs` exit 0)
  (Implements: S3)
  - Relevant files: packages/pi-agentic-workflow, skills/runner-contract
- P5 (close-out) — the S4 live-canary leg and the receipt stage: after a
  canary cut installs the new train, re-run the diagnosed session's flow
  (skill prompt injection observed; no dev-copy execution) and verify the
  review receipt (validator: `runner review-receipt verify --pr <N>` exit 0 at
  the settled head)
  (Implements: S4)

### Planning evidence

n/a — cut at the plan step (XS/S unit; embedded ledger, one row per
Engineering claim).

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|

n/a — cut at the plan step; the seeded obligations land with the frozen plan.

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
- **P1** — 2026-12-03 00:00, unit cut: pre-spec written and checked PASS
  (`runner elicitation check`, exit 0; probe verdict: degraded —
  `session-ambiguity`, recorded and worked through); SPEC.md created from the
  issue (S1–S4 quoted verbatim); decisions.md seeded (D1 C1+C2, D2 no
  dependencies); roadmap row generated by the emitter (`docs-generate`,
  verdict PASS, row 794 `planned`); triage block pasted above — commit follows.

## Next

The plan step (tier cheap) freezes the seed tasks and the evidence/obligation
ledgers; execution then hands off one phase per turn — the owner is asked
relay-legs or inline host command at that boundary (the triage block's
`relay: bootstrap-needed`).

## References

- Issue [#794](https://github.com/gtrabanco/agentic-workflow/issues/794) (the
  request, the repro matrix, the approach review C1–C4, the four ACs).
- Pre-spec: [docs/pre-spec/2026-12-03-794-runner-mapping-discovery.md](../../pre-spec/2026-12-03-794-runner-mapping-discovery.md).
- Related, already-shipped: #696 (the mapping block's delivery paths),
  #555 (the closed generic door).
- Unit folder carrying the prior incident diagnosis's residual list: [docs/features/91-distributable-ceremony-runner](../91-distributable-ceremony-runner) era context — the mapping block reached consumers via #696's PR; the residual deltas defer to their own triage, never this folder.
