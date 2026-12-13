---
type: fix
scope: small
roadmap_summary: the pre-push hook's empty impact verdict no longer stands down the suites that assert this checkout's own documents — the live-tree readers run on every docs-only push, inside the declared budget.
---

# fix/940-push-range-tree-state

> One-line: a second push of an open branch hands the gate a one-commit range, a
> docs-only commit answers `verdict: empty`, and the hook skipped every
> test-bearing step — including the root suites that assert the checkout the
> push publishes. The empty verdict now keeps its code-side skip and runs a
> declared class of live-tree readers instead, so a red tree state cannot leave
> through a prose-only push.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"deepseek-v4-flash","version":"deepseek-v4-flash"},"reasoning_effort":"medium"}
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

`#940` — the pre-push hook's narrow push range lets a docs-only commit publish a
red live-tree state. The PR closes it via `Closes #940`.

## Specs

**S1 — a docs-only range still verifies the tree-state invariants it feeds.**
> A push whose range is docs-only still verifies the tree-state invariants that the changed docs feed — or the skip is scoped to steps that provably read nothing the range touched.

**S2 — the empty verdict never stands down a check the pushed bytes feed.**
> The empty verdict should never stand down a check whose input the pushed bytes themselves change (the live-tree readers read the checkout the commit just modified).

**S3 — the reported reproducer cannot publish.**
> A docs-only commit that breaks `roadmap-settle`'s live-tree case cannot publish through the pre-push hook (the hook runs the tree-state steps regardless of the range verdict, or the empty verdict is computed over a base that includes the tree the push publishes).

**S4 — the inert-range skip stays.**
> The existing empty-verdict behaviour for genuinely inert ranges stays (unit 104's own suite stays green).

**S5 — the push budget still holds.**
> The hook's budget (`PRE_PUSH_BUDGET_SECONDS`) still holds for the ordinary docs-only push.

## Acceptance criteria

- **AC1 (S1, S2, S3)** — a docs-only push range (`test-impact` verdict `empty`)
  plans and runs the declared live-tree readers, and the class contains
  `scripts/roadmap-settle.test.mjs`, the issue's reproducer: the step survives
  the empty verdict exactly as `docs-generated-projection` and `unit-lineage`
  already do. Proven by `bun test scripts/local-gate.test.mjs` (the empty-plan
  case and the class case).
- **AC2 (S4)** — the empty verdict still drops the code-side test-bearing steps
  (the schema build, both crate suites, the node-compat legs), and every other
  step the gate runs today is still planned: the inert-range skip is narrowed,
  never removed. Proven by the same suite's plan expectations, both directions.
- **AC3 (S5)** — the docs-only class the hook spends is measured and recorded in
  `scripts/pre-push-budget.json`, and the class total stays under
  `PRE_PUSH_BUDGET_SECONDS`. Proven by the receipt's `docs-only` row plus the
  suite's budget case.

## Impact

- `scripts/local-gate.mjs` — the step table gains one row (`tree-state-readers`)
  and the empty-verdict arm gains the class it never stands down; the header's
  skip prose says so.
- `scripts/local-gate.test.mjs` — the plan expectations for the empty, targeted
  and full arms change with the new row, plus the class case.
- `scripts/release-workflows.test.mjs` — pins the step id set; the new id joins
  that list.
- `scripts/pre-push-budget.json` — the `docs-only` class is re-measured.
- `AGENTS.md` §"Where the gate runs" — the skip rule names the arm it keeps and
  the arm it drops; the guide's own ceiling is re-based by that measured delta
  (`docs/workflow/SKILL_CONTEXT_BUDGETS.json`, the recorded hand edit the
  `documents` section requires).
- Consumers of the step table (`--list`, `--dry-run`, `--only`, the machine
  result document) read one more row; nothing reads a count.

## Surfaces

- scripts
- packages/agentic-workflow

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| the `pre-push` hook (`hookBody()`) | inherits the new step: the hook passes `--push-base`, the gate decides the empty arm, so no hook byte changes | landed — `hookBody()` unchanged, `scripts/local-gate.mjs` |
| `run-root-suite.mjs` selected-suite invocation | the declared suites are handed over positionally, the invocation the pool already supports | landed — `scripts/run-root-suite.mjs` `parseArgs` (unchanged) |
| `scripts/pre-push-budget.json` (`pre-push-budget@1`) | the `docs-only` class row carries the post-change measurement | landed — the receipt |

## Non-functional requirements

The charter's standing list applies to this repository as written; the one row
that bites here is the push's own latency, answered by AC3's measured receipt
(the class runs in the pool, beside the offline steps, `--jobs auto`).

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| performance (the push budget) | the `pre-push` hook's docs-only class | measured and recorded in `scripts/pre-push-budget.json` |
| a11y / security-by-default / i18n-and-copy | not a user-facing surface | `n/a` — the change touches no rendered surface |

## Retirements

Strictly additive: one step row and one exported class. No surface, token or
contract is retired, and `rg -c 'tree-state-readers' scripts/local-gate.mjs`
answers 3 after the change — the step row (line 298), the module-head prose
that names its arm contract (line 43), and the DEPS edge it holds (line 629);
nothing outside this file names it. (Corrected 2026-12-12: the cut copy claimed
1; the two extra mentions are the references the step needs, not a duplicated
step — advisory A1.)

## Non-goals

- Widening the skip to other verdicts, or re-deriving `test-impact`'s verdict:
  the verdict stays the code-side oracle it is (unit 104's design).
- Any package-level suite: a prose-only range can also feed
  `packages/*/test`'s tree readers, but running those legs on every docs-only
  push cannot fit the declared budget — recorded as a debt row with its
  re-trigger (`## Findings` has no open row; the decision is D1).
- Touching `test-impact`'s `INERT_EXTENSIONS`, the hook body, or the range
  resolution (`remote_sha` / merge-base): the defect is the skip's scope, not
  the range.

## Risk tier

- **Tier** — `standard` · **Task Size** — understood, contained, resumable from diff
- **Named high-risk item** — none — not a high-tier unit

```text
risk-tier-verdict@1
tier: standard
reason: 1 path(s) carry executable content: scripts/local-gate.mjs
reason_kind: executable-content
task_size: understood=true contained_risk=contained resumable_from_diff=true ceremony=unit-doc verification=gates
signals: none
```

## Future

none

## Future cost

- The declared class is a list a future live-tree reader must join: a new root
  suite that asserts this checkout's documents is added to `TREE_STATE_SUITES`
  in the same change that lands it. Binds the unit that adds such a suite.

## Applicable tests

- `bun test scripts/local-gate.test.mjs` (the class, the three plan arms, the
  argv composition)
- `bun test scripts/release-workflows.test.mjs` (the step id set)
- the declared class itself, run by the gate: `bun scripts/run-root-suite.mjs`
  over `TREE_STATE_SUITES`

## Known pre-existing issues

- `scripts/index-document.test.mjs` is red on this branch's base (duplicate
  `## Fixes` rows for issues #928 and #915 in `docs/ROADMAP.md`, byte-identical
  pairs). **Affects this unit**: it is a live-tree reader inside the declared
  class, so the class run is red for a reason this unit did not cause — and with
  the empty verdict no longer standing the class down, every docs-only push now
  reports it instead of publishing over it. A row removal has no writer (issue
  #926), so it is routed to the owner (D4), never hand-edited.
- `scripts/contributor-route.test.mjs`'s S5 case claimed every branch that
  edited `AGENTS.md` as its own subject and refused that branch's `scripts/`
  paths. **Affected this unit** (this unit edits the guide); repaired at the
  case's subject rule (F1), not by widening its roots.

## Tasks

- P1 — RED: `scripts/local-gate.test.mjs` pins the declared live-tree class, the
  empty-verdict arm that runs it, and the two arms that must not; the step id
  joins `scripts/release-workflows.test.mjs`'s pinned list. Observed failing on
  the missing class (validator: `bun test scripts/local-gate.test.mjs` exits 1
  with the new cases failing)
  (Implements: S1, S2, S3)
  - Relevant files: scripts/local-gate.test.mjs, scripts/release-workflows.test.mjs
- P2 — implement the class and its step in `scripts/local-gate.mjs`; the empty
  arm keeps `tests: true` as its skip predicate and drops the step on every
  other arm (validator: `bun test scripts/local-gate.test.mjs` exits 0)
  (Implements: S1, S2, S3, S4)
  - Relevant files: scripts/local-gate.mjs
- P3 — re-measure the docs-only class and record it in the budget receipt
  (validator: `bun test scripts/local-gate.test.mjs` exits 0 and
  `scripts/pre-push-budget.json`'s `docs-only` row is under
  `PRE_PUSH_BUDGET_SECONDS`)
  (Implements: S5)
  - Relevant files: scripts/pre-push-budget.json
- P4 — document the two arms in `AGENTS.md` §"Where the gate runs" and re-base
  the guide's measured ceiling (validator: `runner skill-context --documents`
  exits 0)
  (Implements: S1, S2)
  - Relevant files: AGENTS.md, docs/workflow/SKILL_CONTEXT_BUDGETS.json
- P5 — verification: run the declared class and the touched offline steps in the
  foreground, close every obligation row (validator: `bun scripts/local-gate.mjs
  --skip-network --only tree-state-readers,docs-generated-projection,unit-lineage`
  exits 0 modulo the pre-existing `index-document` red named above)
  (Implements: S1, S2, S3, S4, S5)
  - Relevant files: docs/fix/940-push-range-tree-state/SPEC.md
- P6 — correction batch (external-verify 2026-12-12): root-cause and clear the
  stale-base duplicate-rows Known (integrate main — the branch carries the
  shared-file conflict resolution, the merge committed on the branch), and
  re-pin the Retirement count claim. Validator: `bun test scripts/index-document.test.mjs`
  exits 0 and the doc validates
  (Implements: A1, A2)
  - Relevant files: docs/ROADMAP.md, docs/fix/940-push-range-tree-state/SPEC.md, docs/workflow/SKILL_CONTEXT_BUDGETS.json, AGENTS.md

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | code | the empty verdict skips exactly the steps carrying `tests: true`, and range-bound steps are dropped when no base is proven | `scripts/local-gate.mjs` `main()` + `stepArgv` (HEAD `22272dfb`) | read this session | O1, O4, O6 |
| PE-002 | code | `run-root-suite.mjs` runs a named suite subset from positional arguments | `scripts/run-root-suite.mjs` `parseArgs` (HEAD `22272dfb`) | read this session | O2 |
| PE-003 | measurement | the whole root suite cannot ride every docs-only push: 158 suites, 1,874 s serial / 554 s wall at `--jobs 4`, load average 8.76 — over the 480 s `PRE_PUSH_BUDGET_SECONDS` | `bun scripts/run-root-suite.mjs --jobs 4` in this worktree, log read this session | measured 2026-12-12 | D1 (a subset, not the whole suite) |
| PE-004 | measurement | a unit doc whose `## Next` carries a PR URL while its row is `in-progress` reddens exactly one root suite: `scripts/roadmap-settle.test.mjs` | corrupted `git clone` of this branch, `bun scripts/run-root-suite.mjs --jobs 4` before and after the corruption | measured 2026-12-12 | O3 |
| PE-005 | measurement | a bogus `AGENTS.md` normative-surface row and a dropped phrase a reader asserts redden `check-skill-context`, `normative-drift`, `prose-gate-inventory`, `contributor-route` in the same run | same clone, second corruption pass | measured 2026-12-12 | O2, D2 (which suites join the class) |
| PE-006 | measurement | the declared class costs ~15 s wall at load 12 / `--jobs 4` (`roadmap-settle` 14.6 s dominant); adding `check-skill-context` would make it ~39 s | `bun scripts/run-root-suite.mjs --jobs 4 <the six suites>` in this worktree | measured 2026-12-12 | O5, D2 |
| PE-007 | measurement | `AGENTS.md`'s document ceiling has no slack: estimate 18,457 == `estimateMax`, so any net addition re-bases the manifest row | `check-skill-context` readout `estimate 18480 > 18457` after a one-line addition to the guide | measured 2026-12-12 | O7 |
| PE-008 | measurement | `scripts/index-document.test.mjs` is red at this branch's base (duplicate `#928`/`#915` Fixes rows) | `bun test scripts/index-document.test.mjs` at HEAD `22272dfb` | measured 2026-12-12 | O8 (the class run's known red) |
| PE-009 | git-history | main removed the duplicate `#928`/`#915` Fixes rows at `935571483` (2026-12-12 07:05, "merge-integration artifact"); main is green since | `git show 935571483`, `git show origin/main:docs/ROADMAP.md` (1 row per issue) | read this session | O10 |
| PE-010 | git-history | this branch's base `22272dfb` (2026-12-11 23:14) predates that removal, so the branch carries the stale duplicates — the Known red is a stale-base artifact, not independent corruption | `git log -1 --format=%ci 22272dfb`, `git show 22272dfb:docs/ROADMAP.md` (2 rows) | read this session | O10 |
| PE-011 | code | merging main into the branch touches four shared files (`AGENTS.md`, `docs/ROADMAP.md`, `docs/workflow/SKILL_CONTEXT_BUDGETS.json`, `scripts/contributor-route.test.mjs`); the budgets json has both sides' estimate edits marked — AGENTS.md must be re-measured after the merge | `git merge-tree 22272dfb HEAD origin/main` (semantic-conflict readout) | read this session | O12 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | S1, S2, S3, AC1 | a docs-only push range runs the live-tree readers: the empty verdict never drops the class | P2 | P2 | execute-phase | `bun test scripts/local-gate.test.mjs` exits 0 with the empty-plan case naming `tree-state-readers` | the suite readout in an E line | verified |
| O2 | S2, AC1, PE-005 | the class is the declared live-tree readers and every entry is an existing root suite; the reproducer suite is in it | P2 | P2 | execute-phase | `bun test scripts/local-gate.test.mjs` exits 0 with the class case (existence, uniqueness, `roadmap-settle` membership) | the suite readout in an E line | verified |
| O3 | S3, AC1, PE-004 | the reproducer is closed: the declared class run includes the suite that reddens on an unsettled PR URL | P5 | P5 | execute-phase | `bun scripts/run-root-suite.mjs scripts/roadmap-settle.test.mjs` exits 0 | the command readout in an E line | verified |
| O4 | S4, AC2 | genuinely inert ranges keep their skip: the code-side test-bearing steps stay out of the empty plan, and every other step stays in it | P2 | P2 | execute-phase | `bun test scripts/local-gate.test.mjs` exits 0 with the plan expectations in both directions | the suite readout in an E line | verified |
| O5 | S5, AC3, PE-006 | the hook budget holds for the ordinary docs-only push: the class is measured and the total stays under `PRE_PUSH_BUDGET_SECONDS` | P3 | P3 | execute-phase | `bun test scripts/local-gate.test.mjs` exits 0 (the budget receipt case) and the `docs-only` row's `after` is below 480 | the receipt row in an E line | verified |
| O6 | S1, AC1 | no duplicate work: the class step never runs on an arm where `root-suite` runs (targeted verdict, refusal, or a full local run) | P2 | P2 | execute-phase | `bun test scripts/local-gate.test.mjs` exits 0 with the targeted and no-`--push-base` plans excluding `tree-state-readers` | the suite readout in an E line | verified |
| O7 | S1, S2, PE-007 | the guide states both arms and its own measured ceiling still passes | P4 | P4 | execute-phase | `runner skill-context --documents` exits 0 | the command readout in an E line | verified |
| O8 | S1, S2, PE-008 | the class run's only red is the pre-existing `index-document` defect, disclosed rather than excused | P5 | P5 | execute-phase | `bun scripts/run-root-suite.mjs scripts/index-document.test.mjs` exits 1 naming the duplicate `#928`/`#915` keys at both the base and this change | the command readout in an E line | verified |
| O9 | regression, AC2 | the step table's readers keep their contracts: `--list`, `--dry-run`, `--only` and the machine result document read the new row without changing the others | P2 | P2 | execute-phase | `bun test scripts/local-gate.test.mjs scripts/release-workflows.test.mjs` exits 0 | the suite readout in an E line | verified |
| O10 | A2 (external-verify 2026-12-12, Known) | the duplicate `#928`/`#915` Fixes rows are gone from the branch — by integrating main (removal `935571483`), never by hand-deleting a row (issue #926) | P6 | P6 | aw-local-apply (correction batch) | `bun test scripts/index-document.test.mjs` exits 0 | the suite readout in an E line | verified |
| O11 | A1 (external-verify 2026-12-12, advisory) | the frozen doc's Retirement claim states the true count (3) with the two referencing lines named, and the strict fence reader accepts the amended doc | P6 | P6 | aw-local-apply (correction batch) | `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc validate docs/fix/940-push-range-tree-state/SPEC.md` exits 0 | the command readout in an E line | verified |
| O12 | S3 of the apply instruction (no collateral break) | the integration and the doc amendment break nothing: the touched suites, the class run and the budgeted documents all stay green | P6 | P6 | aw-local-apply (correction batch) | `bun test scripts/local-gate.test.mjs scripts/contributor-route.test.mjs` exits 0 and `runner skill-context --documents` exits 0 | the command readouts in E lines | verified |

## Triaged steps

Cut from `runner unit-route --triage 940-push-range-tree-state` at the ledger cut
— the machine's authoritative step list for this unit is the one below:

```text
TRIAGE — 940-push-range-tree-state (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
```

This unit runs the `implement`, `tests`, `evidence` and `docs` steps inline
(the owner's local-minimal instruction); no relay packet is created.

## Findings

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|
| A1 | docs/fix/940-push-range-tree-state/SPEC.md:132 (Retirements) | prose-accuracy | low | the frozen doc claims `rg -c 'tree-state-readers' scripts/local-gate.mjs` answers 1; the tree answers 3 — the step row plus the module-head prose (line 43) and the DEPS edge (line 629) that reference it | advisory | fix-now (correction batch, 2026-12-12) |
| A2 | docs/ROADMAP.md:292,326 / docs/fix/940-push-range-tree-state/SPEC.md (Known row) | tree-state | high | the duplicate `#928`/`#915` Fixes rows this unit disclosed are a *stale-base artifact*: the branch's base `22272dfb` (2026-12-11 23:14) predates main's removal `935571483` (2026-12-12 07:05, merge-integration artifact). Main is already green. | known → root-caused 2026-12-12 | fix-now (integrate main into the branch; never hand-delete a row) |

## Log

- **L1** — 2026-12-12, issue #940 as filed, verbatim (elided for length, the
  full text is `gh issue view 940`): "A second push of an open branch resolves
  the pre-push hook's base to the branch's prior remote tip (the `remote_sha`
  branch of the hook's base resolution), so the push range is one commit wide. A
  docs-only commit in that range answers `runner test-impact --base <tip>` with
  `verdict: empty`, and the hook skips every test-bearing step — including the
  live-tree checks (`roadmap-settle`'s live-tree case, `unit-lineage`, the
  doc-readers)."
- **D1** — 2026-12-12, owner: the class is a declared subset of the root suite,
  not the whole suite. PE-003 (554 s wall at load 8.76, 480 s budget) rules the
  whole suite out; the class is the suites a prose-only change can redden
  (PE-004, PE-005), measured at ~15 s (PE-006).
- **D2** — 2026-12-12, owner: `check-skill-context` is deliberately **not** in
  the class — its tree-state half (the budgets) already runs on every push as
  the `skill-context-budgets` step, and its remaining assertions are prose
  currency, not tree state; at ~24 s it would also be the class's cost outlier.
- **D3** — 2026-12-12, owner: `docs/fix/940-push-range-tree-state/` cut from the
  fix template with the ledgers embedded (XS/S arm), the tier computed at
  `standard` (`ceremony tier classify --paths …`), not chosen.
- **P1** — 2026-12-12 07:05, the ledgers cut and the Fixes row written through
  `ceremony roadmap row-upsert --slug 940-push-range-tree-state --status
  in-progress` (the pin carries no `fixrow` op; the refusal names no such
  service, and this writer covers both tables) · `878ed0a1a`.
- **E1** — 2026-12-12, `bun test scripts/local-gate.test.mjs` at the RED commit · exit 1 ·
  `SyntaxError: Export named 'TREE_STATE_SUITES' not found`, and
  `bun test scripts/release-workflows.test.mjs` failed the step-id pin.
- **P2** — 2026-12-12 07:16, the RED pins landed alone · `f62b23d84`.
- **P3** — 2026-12-12 07:20, the class, the step and the empty arm landed ·
  `ee4ee4967`.
- **E2** — 2026-12-12, the reproducer in a throwaway clone (`fix/940` + one
  docs-only commit that leaves `roadmap-settle` red): the *base* gate
  `bun scripts/local-gate.mjs --skip-network --push-base HEAD~1 --no-bail` ·
  exit 0 · `local-gate: PASS — 15 step(s) in 4s`, while
  `bun scripts/run-root-suite.mjs scripts/roadmap-settle.test.mjs` · exit 1 ·
  `pr-url-unsettled … docs/fix/863-relay-leg-dispatch-reference/SPEC.md:404`.
- **E3** — 2026-12-12, the same push with the fixed gate · exit 1 ·
  `local-gate: FAILED at tree-state-readers` (the class ran, `roadmap-settle`
  in flight behind the pre-existing red, the push refused).
- **E4** — 2026-12-12, the class run, `bun scripts/run-root-suite.mjs <the six
  suites>` · 5 PASS / 1 FAIL · the only red is `scripts/index-document.test.mjs`
  (the pre-existing duplicate rows); wall 9.3–9.6 s at load 5.8–6.8.
- **E5** — 2026-12-12, `bun scripts/run-root-suite.mjs scripts/roadmap-settle.test.mjs` · exit 0 · `PASS (4.7s)`.
- **E6** — 2026-12-12, `bun scripts/run-root-suite.mjs scripts/index-document.test.mjs` · exit 1 · `actual: [ "928", "915" ]  expected: []`.
- **E7** — 2026-12-12, `bun test scripts/local-gate.test.mjs` · exit 0 · 73 pass, 0 fail.
- **E8** — 2026-12-12, `bun test scripts/release-workflows.test.mjs` · exit 0 · 32 pass, 0 fail.
- **E9** — 2026-12-12, `runner skill-context --documents` · exit 0 · `PASS context documents: 8 budgeted documents`.
- **E10** — 2026-12-12, `runner test-obligation-tags` · exit 0 · 158 suites, 0 findings.
- **E11** — 2026-12-12, the differential over four arms (base gate vs this
  change, same scratch tree): `--list` gains one id; `--dry-run` byte-identical;
  `--dry-run --only root-suite,workspace-install --skip-network` byte-identical;
  `--dry-run --push-base HEAD --skip-network` (empty verdict) gains exactly one
  planned step and one count. No other byte moved.
- **F1** — 2026-12-12, `scripts/contributor-route.test.mjs`'s S5 subject rule
  repaired: the case claimed any branch that touched one of its files as its own
  delivery (the guide is one of them), so this unit's legitimate `scripts/` paths
  were refused. The subject is now the unit the branch name declares; the strong
  half is unchanged and a new case pins the stranger's branch.
  `3441529d1`.
- **D4** — 2026-12-12, owner-routed: the duplicate `#928`/`#915` `## Fixes` rows
  are a live-tree red with no row-removal writer (issue #926). Reported, never
  hand-deleted; the class now surfaces it on every docs-only push.
- **G1** — 2026-12-12, `bun scripts/local-gate.mjs --skip-network --no-bail` ·
  exit 1 · `local-gate: FAILED root-suite`, 4 dependents skipped, every other
  step PASS; `bun scripts/run-root-suite.mjs --jobs 4` · 157 PASS / 1 FAIL
  (`scripts/index-document.test.mjs`).
- **G2** — 2026-12-12, the same gate re-run at the final head (`5159d6594`):
  `bun scripts/run-root-suite.mjs --jobs 4` · exit 1 · 157 PASS / 1 FAIL, the only
  red `scripts/index-document.test.mjs` (the pre-existing duplicate rows);
  wall 3 m 50 s at load 4.2.
- **E12** — 2026-12-12, `runner docs-generate --check` · exit 0 · `verdict: PASS`.
- **P4** — 2026-12-12 07:52, an explicit `--only tree-state-readers` kept its
  step instead of being dropped by the arm it does not belong to; the RED case
  landed first (`233eb6ebd`) and the arm honoured the selection (`da56db528`).
- **E13** — 2026-12-12, `bun test scripts/local-gate.test.mjs` · exit 0 · 74 pass, 0 fail;
  `bun scripts/local-gate.mjs --only tree-state-readers --dry-run --skip-network` ·
  exit 0 · `plan: tree-state-readers`; `bun scripts/red-first.mjs` · exit 0 · 0 findings.
- **P6** — 2026-12-12, correction batch (external-verify 2026-12-12's advisory + Known):
  A1 — the Retirement claim re-pinned to the true count (3) with the referencing
  lines named; A2 — root-caused to the stale base (PE-010) and fixed by
  integrating main (`935571483`'s removal), never by hand-deleting a row.
- **E14** — 2026-12-12, `bun packages/agentic-workflow/bin/agentic-workflow.mjs
  unit-doc validate docs/fix/940-push-range-tree-state/SPEC.md` · exit 0 · the
  amended doc validates.
- **E15** — 2026-12-12, the main integration merged into this branch (`fe4d1eb87`:
  ROADMAP resolved to main's deduped table with the #940 row re-written through
  `ceremony roadmap row-upsert`; budgets json re-pinned to the union's measured
  18,554 via a merge-union source row); `bun test
  scripts/index-document.test.mjs` · exit 0 · 10 pass, 0 fail (O10) — the Known
  red is closed on this branch too. `bun test scripts/local-gate.test.mjs
  scripts/release-workflows.test.mjs scripts/contributor-route.test.mjs` · exit
  0 · 116 pass (O12). `runner skill-context --documents` · exit 0 (O12).
  `bun scripts/run-root-suite.mjs <the six class suites>` · 6 PASS / 0 FAIL —
  the class is fully green on the integrated head, `index-document` included
  (the pre-existing red was base-stale, never this unit's).
- **P7** — 2026-12-12, `bun packages/agentic-workflow/bin/agentic-workflow.mjs
  unit-doc 940-push-range-tree-state validate` · exit 0 · `violations: []` after
  the O10–O12 flips (E14 + this run: two validate passes, both green).

## Next

Owner verdict on the diff: the external verify is the owner's, no `review-change`
/ `audit-pr` / fold cycle runs on this change, and the merge is theirs. One thing
is theirs to decide beside it: `docs/ROADMAP.md` carries the `#928`/`#915`
`## Fixes` rows twice (byte-identical pairs), `scripts/index-document.test.mjs`
refuses it, and no writer removes a row (issue #926) — that red predates this
unit and is now visible on every docs-only push.

## References

- Issue #940 — this unit.
- Issue #104 / PR #415 — the empty-verdict skip this unit narrows.
- Issue #926 — the Fixes-row removal gap that makes the pre-existing
  `index-document` red a report, not a hand edit.
- `scripts/local-gate.mjs` — the step table and the empty arm.

## Branch

`fix/940-push-range-tree-state`

## Depends on

none

## Regression scope

- A full local run (`bun scripts/local-gate.mjs`) plans exactly the steps it
  planned before, plus no new one: the class step is the impact arm's only.
  `bun test scripts/local-gate.test.mjs` (the `--dry-run` case).
- A targeted verdict or an impact refusal still runs the whole offline
  selection, minus the class step: same suite, the targeted and degrade cases.
- The hook's argv is unchanged: `bun test scripts/local-gate.test.mjs` (the hook
  body case).
