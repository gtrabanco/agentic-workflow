---
# Uncomment and set the keys the unit needs; until type/scope are set, the readers fall back to the folder
# (type) and to the requirement count (scope).
type: fix
scope: xs
# ac-hash: <sha256 of the ## Acceptance criteria section — the design step writes it>
# roadmap_summary: <one line shown in the roadmap's Summary/Notes cell; unset falls back to the One-line>
---

# fix/817-ceremony-persist-bypasses-guard

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi-web","model":{"name":"glm5.3-flash"}}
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

`#817` — `ceremony findings still block — review-change's persist step hand-writes ledger rows, bypassing the workflow-cannot-block guard` ([#817](https://github.com/gtrabanco/agentic-workflow/issues/817)). The PR must close it via `Closes #817`.

## Specs

**S1 — Route every persist append through the refuse-on-write machine.**
> Route every persist append through `runner ceremony findings append` so the refuse-on-write machine is the only path — the prose then carries the routing, not the enforcement.

**S2 — State the owning-stage map and the report-only carve-out at the write point.**
> And/or state the owning-stage map + the `workflow · report-only` carve-out at the write point inside `review-change`'s persist step (it currently lives only in the classifier and `fold-findings`).

Both halves of the issue's fix direction are in scope (the "and/or" is the owner's either-both option; the pre-spec records `questions: none` — the issue's field data makes the combination the minimal complete closure).

## Impact

- The bypass is a **prose defect, not a machine defect**: `runner ceremony findings append` already refuses `unknown-vocabulary` (severity/impact/class), `workflow-cannot-block`, `workflow-needs-current-carrier` and `blocker-cannot-be-advisory` before any byte moves (`packages/agentic-workflow/src/runner/ceremony/findings.mjs` — `requireVocabulary`, `requireWorkflowIsReportOnly`). The machinery is unchanged by this unit.
- Callers/consumers of what changes: every `review-change` cycle that persists fix-now findings; `fold-findings` consumes the same carrier unchanged; `review-implementation`'s `CLASSIFY.md` stays the owning-stage map's authority (the write point cites it, `IR11` — never restates it).
- Prose pins (the assertions already reading the persist reference — the regression surface this fix stays inside): `scripts/review-loop-discipline.test.mjs` (sole-flipper citation, severity phrasing, confirmed-candidate phrasing, `GATE-RAN`, no `→ BLOCKER` arrows, `machine-ledger-commit@1` marker), `scripts/next-recommendations.test.mjs` (the `<F1> + <F2> + <F3>` hand-off phrasing, `route: product` lane bullets, `recommendation, not a to-do list`), `scripts/machine-ledger-policy.test.mjs` (the policy-block citation), `scripts/workflow-status-pre-execution.test.mjs` (follows the persist columns as documentation).
- Nothing live on the forge side moves: the CLI's exit codes and refusal codes are not touched, so no consumer of `ceremony findings` outputs changes.

## Surfaces

The batch planner ran (exit 0, head `07a80234ed86`, 2026-12-04): this unit's row reads `surface-conflict` only at **lane granularity** (`docs` lane, occupied by the open PR #805 / `feat/799-declared-delta-corpus-pins`); at file level 799's branch touches `skills/execute-phase/SKILL.md` + `skills/unit-lane/references/RELAY.md` only, while this unit touches `skills/review-change/**` — zero file overlap, so the lane proceeds on its own branch.

- docs

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| findings carrier write path (`review-change` persist step → unit doc's `## Findings` table) | linked: the persist step's append instruction now names the one machine writer (`runner ceremony findings append --slug <unit> …`) instead of a hand-spliced row | delivered in this unit (P1/P2) |

## Non-functional requirements

The project charter declares no `Standing requirements` list (the slot's census lives in `AGENTS.md` § Project charter — only the four always-on charter pieces), so this section degrades to its stated `manual:` review obligation: no a11y/security/observability/i18n surface exists in a prose-only skill-reference change.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| a11y | every surface | n/a — no UI surface |
| security-by-default | the non-functional gate `runner ceremony findings append` | covered — the CLI is unchanged; the prose stops routing around it |
| error states | the persist step's refusal narrative | covered — the write point names the three refusal codes the reviewer now sees |
| observability | n/a — no runtime surface | n/a |
| i18n-and-copy | the committed prose | covered — English-only, `IR9` |

## Retirements

Nothing is removed and no new installable surface ships: the change re-words an instruction inside one existing reference and cites an existing CLI. `runner residual-classify --inventory` is n/a because the diff adds no named surface — a citation of `findings-table@1`'s existing machine writer is not a surface.

## Non-goals

- **No CLI/schema change.** The refusal machine and the published vocabularies (`FINDINGS_TABLE_SEVERITIES`, `FINDINGS_TABLE_IMPACTS`, `PRE_EXECUTION_FINDING_CLASSES`) are the authority — they do not move.
- **No new corpus-level gate** (the issue's "optionally" bullet): a scanner that refuses an off-vocabulary `class` cell in the findings carrier is a separate unit — recorded in `## Future`, never silently absorbed.
- **No verdict-formula or fold-skill semantics change.** `review-implementation` and `fold-findings` stay owners of their own rules; the persist step cites them.
- **The legacy `review-findings.md` side file stays what the machine already declares it**: read-only for the writer (`legacy-carrier-readonly`) — a legacy unit cannot be routed through the CLI; its hand-written path is frozen pre-#308 history, not a repair target here.

## Risk tier

```text
{"contract": "risk-tier-verdict@1", "tier": "standard", "reason": "the change names no path, so nothing proves it inert — fail closed upward", "reason_kind": "empty-change", "task_size": {"understood": true, "contained_risk": "contained", "resumable_from_diff": true, "ceremony": "unit-doc", "verification": "gates"}, "signals": [], "paths": {"changed": [], "escalating": []}}
```

- **Tier** — `standard` · **Task Size** — `understood, contained_risk=contained, resumable_from_diff=true, ceremony=unit-doc, verification=gates`
- **Named high-risk item** — `none — not a high-tier unit`

## Future

- 2026-12-04 · **optional corpus gate** — "Optionally: the gate or the corpus scanner refuses `class` values outside the published set in the findings carrier, so a hand-written invalid row cannot survive a push." (issue #817 `## Fix direction`, verbatim) · **status: open** — a separate unit if the owner prioritizes it; this unit does not implement it.

## Future cost

| Obligation | Binds |
|---|---|
| If `runner ceremony findings append`'s flags or refusal codes change shape, the persist step's invocation line drifts — the prose names the command, so its wording must be re-checked at that surface's next change (owner of the check: `scripts/review-loop-discipline.test.mjs`'s persist assertions, extended in P3 if the rewrite adds a new pinned phrase). | `review-change`'s persist step prose |

## Applicable tests

- `bun test scripts/review-loop-discipline.test.mjs` — the persist reference's prose pins (sole-flipper citation, severity phrasing, confirmed-candidate phrasing, `GATE-RAN`, no scale arrows, `machine-ledger-commit@1` marker) are asserted directly against this file (P1, P3).
- `bun test scripts/next-recommendations.test.mjs` + `bun test scripts/machine-ledger-policy.test.mjs` — the hand-off phrasings and policy-block citation the rewrite must keep intact (P3).
- `bun scripts/check-skill-context.mjs` — the persist reference is budgeted; the re-wording must stay inside the ceiling (P2).
- `bun scripts/local-gate.mjs` — the project gate (P3).

## Known pre-existing issues

- **#806** — red-first gate cannot see in-file test additions: `does-not-affect` (no new suite or in-file suite edit here).
- **#818** — corpus-delta-check verifies only delta endpoints (issue subject): `does-not-affect` (no corpus-append in this unit).
- **index-document duplicate-Fixes pin — repaired in this PR (issue #843)** — `scripts/index-document.test.mjs` (the one-issue-key-per-Fixes-row pin, 887ec170f) keyed every canonical bare-number row (`| 806 |`, `| 817 |`, `| 819 |` — the exact shape the emitter and fix #790 keyed by first-cell NN) as `undefined`, because its fallback `/^\d+$/.exec(cell)` carries no capture group while the key is read as `match[1]`; the assert then fired on a document with **no duplicate issue keys at all**. Reproduced in this session at the branch base `07a80234e` and at `origin/main` (`deb68d1bb`); root cause and the why-it-was-never-seen-red timeline are issue #843 — `main` breaks at `af814959d`, the second bare-number row, whose prose-only push answers `test-impact: empty` and so never runs the one suite that reads that file. The owner directed the repair into this PR (`/^\d+$/` → `/^(\d+)$/.exec` — the expectation is untouched, the fallback now does what it was written to do), observed green at 10 pass / 0 fail under `bun test` and `node --test`, `Closes #843`. The systemic half — an `empty` `test-impact` verdict skipping the suite that reads a prose path — stays #843's open owner decision.
- Memory probe degraded (`session-ambiguity · sync_target_closed_space`): `does-not-affect` — recorded, unit keeps working.

## Tasks

The plan declaration the protected-path gate reads (one home: this block; the
block's grammar and defaults are owned by
`packages/agentic-workflow/src/path-policy.mjs` — the shipped policy is what a
missing config degrades to):

```text
path-protection-plan@1
freeze-after: none
kind | path | justification
```

- P1 — Rework step 11's append instruction so the migrated-carrier route names the one machine writer: dedupe via `runner ceremony findings read --slug <unit>` first, then append through `runner ceremony findings append --slug <unit> --axis … --severity … --impact … --class … --route … --target/--file`; a missing/absent carrier is the CLI's own refusal (`carrier-table-missing`), never a hand-made header; keep every pinned phrase the suites assert (validator: `bun test scripts/review-loop-discipline.test.mjs` exits 0)
  (Implements: S1)
  - Relevant files: skills/review-change/references/PERSIST_AND_DECIDE.md
- P2 — Correct the migrated schema sentence's `class` list to the published owning-stage set (add the omitted `workflow`) and state the `workflow · report-only` carve-out at the write point, citing `CLASSIFY.md`'s owning-stage map and `fold-findings` S8 as their owners (`IR11` — cited, never restated), with the commit paragraph's machine-claimed writer named beside `machine-ledger-commit@1` (validator: `bun scripts/check-skill-context.mjs` exits 0)
  (Implements: S2)
  - Relevant files: skills/review-change/references/PERSIST_AND_DECIDE.md
- P3 — Verification: the four named suites green, skill-context budgets green, the CLI refusal evidenced on this unit (a `workflow · blocking` append attempt refused with exit 1 — the `fail()` refusal family, observed and re-derived, `packages/agentic-workflow/src/runner/lib.mjs:54-58`; the machine's `block()` ceremonial family is the other exit code, 2) before any byte moves — recorded as an Evidence row + `## Log` `E` line), and the full project gate green (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S1, S2)

### Planning evidence

| id | authority-kind | claim | source | freshness | affected-decision-or-obligation |
|---|---|---|---|---|---|
| PE-001 | known | The refuse-on-write machine exists, validates severity/impact/class against the published sets, and refuses a `workflow` carrier row whose impact is not `report-only` before any byte moves | `packages/agentic-workflow/src/runner/ceremony/findings.mjs:47-63,180-203` (`requireVocabulary`, `requireWorkflowIsReportOnly`, `blocker-cannot-be-advisory`) | current | O1, O2 |
| PE-002 | known | Step 11's append instruction is a hand-write: it says *"append a row (create the file with the header row when missing)"* and cites no `runner ceremony findings` route | `rg -n "append a row" skills/review-change/references/PERSIST_AND_DECIDE.md` → step 11, with no `ceremony findings` citation inside the step | current | O1 |
| PE-003 | known | Step 11's migrated schema sentence publishes a five-value class list (`product/plan/source/environment/runtime`) while the canonical set carries six — `workflow` is missing at the write point | `packages/agentic-workflow-schema/src/vocabularies.ts:39-44` (`PRE_EXECUTION_FINDING_CLASSES` cited as exactly the six-value set) — and the schema quote inside the step | current | O2 |
| PE-004 | known | The CLI refuses to create or write the legacy side file (`legacy-carrier-readonly`) and refuses a doc carrier with no findings table (`carrier-table-missing`) — so a missing carrier is a repair-from-template case, never a hand-made header | `packages/agentic-workflow/src/runner/ceremony/findings.mjs:96-110` (`FATAL_ON_WRITE`, legacy guard) | current | O1, O3 |
| PE-005 | known | The four suites already pin the persist reference's phrasings — the rewrite must keep every asserted pattern green, and no new test is owed (prose-only change, existing assertions carry the regression) | `scripts/review-loop-discipline.test.mjs:48,54,56,66,67,68,137,138,443,521,669,670,706,707`; `scripts/next-recommendations.test.mjs:51,63,74`; `scripts/machine-ledger-policy.test.mjs:195`; `scripts/workflow-status-pre-execution.test.mjs:60` | current | O4 |

### Obligations

| obligation-id | authority-source | affected-use-case-or-invariant | phase | task | implementation-owner | validator | required-evidence | status |
|---|---|---|---|---|---|---|---|---|
| O1 | issue #698 S3 (ceremony findings never block) | no carrier write route reachable from `review-change`'s persist step bypasses the vocabulary/carve-out machine | P-k | P1 | the persist step's append paragraph (`PERSIST_AND_DECIDE.md`) | `bun test scripts/review-loop-discipline.test.mjs` exits 0 + `runner ceremony findings append` refusal evidence | suite green; an `E` line carrying the `workflow-cannot-block` refusal (exit 1 — the machine's own suite pins `code === 1`, `packages/agentic-workflow/test/runner.ceremony-findings.test.mjs:284`; E3 + E12) | verified |
| O2 | `PRE_EXECUTION_FINDING_CLASSES` (published owning-stage set) | step 11's schema sentence names all six owning stages, `workflow` included, with the `report-only` carve-out stated beside it | P-k | P2 | the migrated-carrier schema sentence (`PERSIST_AND_DECIDE.md`) | `bun scripts/check-skill-context.mjs` exits 0 | budget green; the carve-out's owning citations visible in the diff (E4, E8, E11) | verified |
| O3 | `legacy-carrier-readonly` + `carrier-table-missing` (the CLI's own refusals) | the prose never instructs a hand-made header — a missing carrier routes to repair, never bypasses the machine | P-k | P1 | the append paragraph's "carrier missing" line | `bun test scripts/review-loop-discipline.test.mjs` exits 0 | suite green; refusal codes named in the rewritten prose (E3) | verified |
| O4 | prose-pin set (the four suites above) | every pinned phrasing survives the rewrite byte-wise or the suite fails closed | P-k | P3 | the four suites themselves | `bun test <suite>` ×4 exits 0 | four green runs in Evidence (E10) | verified |

## Triaged steps

```text
TRIAGE — 817 (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .pi-web/relays/817-ceremony-persist-bypasses-guard
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .pi-web/relays/817-ceremony-persist-bypasses-guard/ (charter → docs/fix/817-ceremony-persist-bypasses-guard/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 817-ceremony-persist-bypasses-guard P1` · STOP for the answer · on "relay" set `State: Active` in .pi-web/relays/817-ceremony-persist-bypasses-guard/status.md then dispatch_relay(packet: ".pi-web/relays/817-ceremony-persist-bypasses-guard", leg: "1") as the final action · legs: 4 = 3 phases + 1 coherence review
```

This block is the machine's authoritative step list; the lane never re-derives, reorders or invents steps (owner: `skills/unit-lane/SKILL.md` §Turn contract).

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed
yet. A folded row leaves this table and becomes a `## Log` line. Rows are appended
by `review-change` and `triage-issue` — the writers the `review-findings` truth
class of the ownership map (`skills/pre-execution-review/references/LEDGERS.md`)
declares; this section is that ledger's collapsed carrier, never a second ledger,
and no other writer touches it.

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

- **L1** — 2026-12-04, the issue, verbatim (`gh issue view 817`):
  ```
  # ISSUE: ceremony findings still block — review-change's persist step hand-writes ledger rows, bypassing the `workflow-cannot-block` guard

  The ceremony rule (#698 S3 — *a ceremony-shaped finding never blocks the merge*) is enforced in exactly one executable place: `runner ceremony findings append` (`packages/agentic-workflow/src/runner/ceremony/findings.mjs`, `requireWorkflowIsReportOnly` → refusal code `workflow-cannot-block`, plus `workflow-needs-current-carrier` and `blocker-cannot-be-advisory`). The prose rule lives in two other skills: `review-implementation` (`CLASSIFY.md` — "the findings writer refuses any class/impact other than `workflow · report-only`"; the owning-stage map routes `workflow` to the upstream advisory) and `fold-findings` (S8 — "a `workflow` row is not folded").

  `review-change`'s **persist step** (step 11, `references/PERSIST_AND_DECIDE.md`) instructs the reviewer to append rows **directly into the carrier** ("append a row (create the file with the header row when missing)") with no `runner ceremony findings` citation and no mention of the owning-stage vocabulary or the report-only carve-out at the write point. Every hand-written row therefore bypasses the only machine that refuses a ceremony blocker, and the skill that composes all reviews routes around the rule it cites as its classifier's authority.

  Field data (PR #805, unit `801-delta-corpus-pins`): two consecutive review cycles persisted ceremony findings as `fix-now · blocking` (commits `1edc5fcc9`, `117ab6172`), inside and outside the published class vocabulary; consequence — a feature-complete, gate-green PR holds an open REVIEW-FAIL on rows whose own contracts say they must never block.

  Fix direction (owner decides): route every persist append through `runner ceremony findings append`; and/or state the owning-stage map + the `workflow · report-only` carve-out at the write point; optionally a gate/corpus scanner refusing off-vocabulary `class` values in the carrier.

  Links: authority chain #698 (closed), prior art #301, #260. Same repo family: #806. Found by: `review-change` cycle 2 field data over PR #805.
  ```
- **L2** — 2026-12-04, dispatch `--from-issue #817` (unit-lane); pre-spec `docs/pre-spec/2026-12-04-817-ceremony-findings-persist-guard.md` (`ELICITATION CHECK PASS`, 0 questions); memory probe `degraded` (session-ambiguity · sync_target_closed_space — recorded, unit keeps working).
- **G1** — 2026-12-04, HEAD `a34a08e352b647021b4ea4df2ea8f0461ab7c53c`, the producer run (`bun packages/agentic-workflow/bin/agentic-workflow.mjs gate-receipt run` — the working-copy crate at this worktree; the pi-web codemode bucket's 30 s wall cap cannot hold the gate, so the same bin runs it as the authoring vehicle does) · exit 1 — red only at `root-suite`'s `scripts/index-document.test.mjs` (the base-reproduced pre-existing pin named under Known pre-existing issues); 15 checks passed, 1 failed, 5 skipped; the red mark is recorded, never consumed as a pass, and every later gate (P2, P3, close-out) re-runs at its own head; `manifest 50adf58d3ff3ff11d9a4346b68a95de1f3d08755ed43e4b7ce65df1768564ec9`.
- **E1** — 2026-12-04, `runner test-impact --base 07a80234e` · exit 0 · `TEST IMPACT — empty · verdict: empty · changed: 4 · executable: 0 · reason: no executable path changed — record this verdict, run no TDD ceremony, invent no test` — prose-only phase, the existing four suites carry the regression (PE-005), no new test owed.
- **E2** — 2026-12-04, the four persist-pin suites: `bun test scripts/review-loop-discipline.test.mjs` / `scripts/machine-ledger-policy.test.mjs` / `scripts/next-recommendations.test.mjs` / `scripts/workflow-status-pre-execution.test.mjs` · each exit 0 · `26 pass / 0 fail across 4 files` — every pinned persist phrasing survives the rewrite (the sole-flipper citation, the severity-ladder phrasing, the confirmed-candidate sentence with `finding-mark@1`, `GATE-RAN`, no scale arrows, the `machine-ledger-commit@1` marker, the `<F1> + <F2> + <F3>` hand-offs, the policy-block citation).
- **E3** — 2026-12-04, refusal-narrative and routing receipts, re-derived: `rg -n --fixed-strings "create the file with the header" skills/review-change/references/PERSIST_AND_DECIDE.md` · exit 1 (the hand-made-header instruction is gone); `rg -n "ceremony findings (read|append)" …` · exit 0 · lines 48-49 (the machine route is step 11's only append instruction); `rg -n "workflow-cannot-block|legacy-carrier-readonly|carrier-table-missing|unknown-vocabulary|blocker-cannot-be-advisory" …` · exit 0 · lines 58-60 (the reviewer sees the refusal codes at the write point).
- **E4** — 2026-12-04, `bun scripts/check-skill-context.mjs` · exit 0 · `PASS context budgets: 33 skills` · `--routes` exit 0 after the declared re-basis in `docs/workflow/SKILL_CONTEXT_BUDGETS.json`: the machine-route wording pushed the four `review-change:*` composed routes past their #16 ceilings, so the ceilings re-set to `ceil(measured × 1.10)` with the growth source named in each route's `sources` row and in `policy.declared` (re-basis #17 — default-backend and default-web 23420 est / 1595 lines → 25762/1755, synthesize 24105/1630 → 26516/1793, adversarial 26640/1800 → 29305/1981); the pi package's release intent joins the same change (`.changeset/817-ceremony-persist-machine-route.md`, the changeset route the version-parity content gate accepts for a skills-only change).
- **E5** — 2026-12-04, the gate's first producer run (`runner gate-receipt run`) · exit 1 — red only at `version-parity-content`: the skills tree changed while `@gtrabanco/pi-agentic-workflow` carried no release intent (`GATE REJECTION — shipped-content-version`); repaired on the same step by adding `.changeset/817-ceremony-persist-machine-route.md` (the gate's changeset route — the same answer the release flow grants a skills-only change), never a version bump in this PR; red run recorded, then re-run for the G line below.
- **E6** — 2026-12-04, the unchanged-scope repairs the producer surface named: the reading-coverage gate named `docs/pre-spec/2026-12-04-817-ceremony-findings-persist-guard.md` unrowed — repaired by rowing it `full` in `docs/fix/646-docs-skills-reconciliation/second-read.md` (the same repair the 757/766/747 rows record; the pre-spec was read end-to-end first), `bun test scripts/reading-coverage.test.mjs` · exit 0; and `docs/generated/units.md` was stale by this unit's own rows — regenerated with `bun scripts/docs-generate.mjs` · exit 0 · `--check` PASS.
- **E7** — 2026-12-04, the full no-bail root suite at this head: `bun scripts/run-root-suite.mjs` · exit 1 — exactly one FAIL (`scripts/index-document.test.mjs`, the duplicate-Fixes pin) · 150 suites PASS; reproduced at the branch base `07a80234e` and at `origin/main` the same way, recorded under Known pre-existing issues. The gate's remaining red is that pin, never this unit's surfaces.
- **E8** — 2026-12-04, `bun scripts/check-skill-context.mjs` · exit 0 · `PASS context budgets: 33 skills` · `--routes` exit 0 at this head: step 11's migrated schema sentence now names all six published owning stages (`workflow` included) and states the `workflow · report-only` carve-out beside the refusal codes, citing `CLASSIFY.md`'s owning-stage map and `fold-findings` S8 as their owners (`IR11`); the added bytes moved the persist reference to 3,580 est / 240 lines, so the ceilings re-basis #18 lands: review-change's `referenceEstimateMax` 3434 → ceil(3580 x 1.10) = 3938 (the 350-cell line ceiling unchanged and the file stays inside it), and the four `review-change:*` estimate+line ceilings re-set to ceil(measured × 1.10) = adversarial 29465/1989, default-backend and default-web 25923/1764, synthesize 26677/1802 — growth source = issue #817 S2's carve-out sentence, named in each per-route sources row and in `policy.declared`. The byte beside `machine-ledger-commit@1`: step 11's commit paragraph now names `runner ceremony findings append` as the machine-claimed writer of the exempted machine-owned ledger row.
- **E9** — 2026-12-04, the named pin suites re-run at this head after the carve-out splice: `bun test scripts/next-recommendations.test.mjs` · 8 pass / 0 fail, `bun test scripts/machine-ledger-policy.test.mjs` · 8 pass / 0 fail, `bun test scripts/workflow-status-pre-execution.test.mjs` · 10 pass / 0 fail, and `node --test scripts/review-loop-discipline.test.mjs` · exit 0 · pass 1 / fail 0 — every pinned persist phrasing survives the S2 rewrite (the sole-flipper citation, the severity-ladder phrasing naming the canonical table conversion via `CLASSIFY.md`, the confirmed-candidate sentence, `GATE-RAN`, no scale arrows, the `machine-ledger-commit@1` marker with the named writer beside it, the `<F1> + <F2> + <F3>` hand-offs, the policy-block citation).
- **G2** — 2026-12-04, the producer run at this head (`bun packages/agentic-workflow/bin/agentic-workflow.mjs gate-receipt run` — the working-copy crate; the pi-web codemode bucket's 30 s wall cap cannot hold the gate) · exit 1 — red only at `root-suite`'s `scripts/index-document.test.mjs` (the duplicate-Fixes pin, the base-reproduced pre-existing row under Known pre-existing issues); 15 checks passed, 1 failed, 5 skipped; `verdict: fail`, receipt `.agentic-workflow/gate/gate-receipt.json` — the red mark is the recorded pre-existing pin, never consumed as a pass, and every later gate (P3, close-out) re-runs at its own head.
- **E10** — 2026-12-04, the four persist-pin suites re-run at the P3 head: `node --test scripts/review-loop-discipline.test.mjs` · exit 0 · pass 1 / fail 0 (the suite is node-invoked by design, same shape as E9); `bun test scripts/next-recommendations.test.mjs` · 8 pass / 0 fail; `bun test scripts/machine-ledger-policy.test.mjs` · 8 pass / 0 fail; `bun test scripts/workflow-status-pre-execution.test.mjs` · 10 pass / 0 fail — every pinned persist phrasing green at this head (O4).
- **E11** — 2026-12-04, `bun scripts/check-skill-context.mjs` · exit 0 · `PASS context budgets: 33 skills`; with `--routes` · exit 0 · `PASS route budgets: 14 routes` — the P2 re-basis budgets hold at this tree (O2).
- **E12** — 2026-12-04, the refusal re-triggered on this unit: `runner ceremony findings append --slug 817-ceremony-persist-bypasses-guard --axis correctness --severity CRITICAL --impact blocking --class workflow --route fold --file skills/review-change/references/PERSIST_AND_DECIDE.md --line 48` · exit 1 · stdout `{"error": "workflow-cannot-block", "class": "workflow", "impact": "blocking"}` — the machine refused before any byte moved (`git status --porcelain` empty before and after). Exit 1 is the `fail()` refusal family (`packages/agentic-workflow/src/runner/lib.mjs:54-58`); exit 2 is the machine's other family, the `block()` ceremonial envelope (`{"blocked": true}`), `lib.mjs:73-79` — the crate's own suite pins `code === 1` for this exact refusal (`packages/agentic-workflow/test/runner.ceremony-findings.test.mjs:284-285`), so the SPEC's four "exit 2" phrasings (the P3 task, O1's required-evidence, `## Next`, this table's refusal row above) named the wrong code family and were corrected to the observed machine value on the same citation (D1). (O1, O3)
- **E13** — 2026-12-04, the full project gate at the P3 head on a shared, loaded box (load 11-12; three concurrent session gates running — worktrees fix-819, feat-799, fix-822): `bun scripts/local-gate.mjs` (bail) · exit 1 in 132s — red only at `root-suite`'s `scripts/index-document.test.mjs` duplicate-Fixes pin, the base-reproduced pre-existing row; bail killed three in-flight suites. The no-bail full suite at the same head: 145 suites PASS plus load-driven per-test/suite-bound flakes (ceremony-findings-ledger, ceremony-workspace, setup-env's `.engram` edge, single-repo-leaks S3). Every flaked and every bail-killed name re-run through the runner's allowlisted standalone invocation at the same head and PASSing: `bun scripts/run-root-suite.mjs scripts/ceremony-findings-ledger.test.mjs` · PASS 79.6s; `... scripts/ceremony-workspace.test.mjs` · PASS 33.9s; `... scripts/setup-env.test.mjs` · PASS 15.4s; `... scripts/single-repo-leaks.test.mjs` · PASS 19.7s; `bun test scripts/gate-receipt.test.mjs` · 10 pass / 0 fail; `bun test scripts/identity-hook-parity.test.mjs` · 15 pass / 0 fail; `bun test scripts/identity-resolved.test.mjs` · 5 pass / 0 fail. The gate's only durable red at this head is the pre-existing `index-document` pin (reproduced at the base and at `origin/main`), never repaired inside this unit (`IR3`). (O1-O4)
- **D1** — 2026-12-04, decision: the plan's "refused with exit 2" prediction is refuted by the machine and corrected in the plan prose, never in the machine or a pin — the P3 task, O1's required-evidence, `## Next`, and the regression-scope row now name exit 1 with the two exit-code families cited from `lib.mjs` and the crate suite's pin. Scope unchanged: S1/S2 untouched, the machine untouched (charter boundary — the persistence machine is the authority, not the repair); the correction is plan-prose-vs-machine-value reconciliation under the same counter-evidence discipline an evidence row records (S5).
- **G3** — 2026-12-04, the producer run at the P3 head (`bun packages/agentic-workflow/bin/agentic-workflow.mjs gate-receipt run` — the working-copy crate; the pi-web codemode bucket's 30 s wall cap cannot hold the gate) · exit 1, `verdict: fail` — red at `worktree-guard`, **not this unit's tree**: the audit's one finding is `FINDING .worktrees/fix-819-fold-ledger-claim-recompute/.worktrees/probe-819-base — DETACHED`, a leftover probe worktree created by the concurrent fix-819 session for its own base comparison (re-rolled twice, the same single finding both times); this session owns no part of it and does not delete another session's work in flight, so the red mark is recorded here verbatim and left for its own session's clean-up. Bail skipped the remaining 15 checks (5 passed, 1 failed, 15 skipped; receipt `.agentic-workflow/gate/gate-receipt.json`; the log carries the finding line). The unit-level gate story at this tree is E13: `local-gate.mjs` red only at the pre-existing `index-document` pin, all other reds load-flakes proven standalone green. The coherence review leg and the closeout stage re-run their own gate at their own heads and will observe or not observe the foreign finding as it then stands.
- **P3** — 2026-12-04, P3 (verification) closed: the four pin suites (E10), the budgets both modes (E11), the refuse-on-write machine evidenced on this unit before any byte moved (E12), and the full project gate recorded at this tree — its durable unit-relevant red being the pre-existing `index-document` pin, with the producer receipt additionally red at the foreign fix-819 probe worktree (E13, G3); the plan's exit-code phrasing reconciled to the machine (D1) → next: the coherence review leg (relay leg 4), then the closeout receipt stage (`runner relay closeout 817`).
- **E14** — 2026-12-04, the coherence review leg re-runs the evidence at review head `2a89064d2` (the reviewer's own runs, never a consumed previous receipt): `node --test scripts/review-loop-discipline.test.mjs` · exit 0 · pass 1 / fail 0; `node --test scripts/next-recommendations.test.mjs` · exit 0 · 8 / 0; `node --test scripts/machine-ledger-policy.test.mjs` · exit 0 · 8 / 0; `node --test scripts/workflow-status-pre-execution.test.mjs` · exit 0 · 10 / 0; `bun scripts/check-skill-context.mjs` · exit 0 · `PASS context budgets: 33 skills`; `--routes` · exit 0 · `PASS route budgets: 14 routes`; `bun scripts/docs-generate.mjs --check` · exit 0 · `verdict: PASS`; `runner ceremony findings append … --class workflow --impact blocking` · exit 1 · `workflow-cannot-block`, `git status --porcelain` empty before and after (zero byte moves); `runner diff-guard --base 07a80234e` · exit 1 · `BREACH — Lines: 401 > 400 · Files: 8 > 8` (the gate inventory's unit-size bound over the dirty tree including these record edits; the delivery head measures 401 — exception recorded, D2).
- **D2** — 2026-12-04, decision: the diff-size exception is recorded with the real counts, nothing shrunk — the accumulated delivery diff `git diff --numstat 07a80234e 2a89064d2` is **401 lines (+377/−24) across 8 files**, one line over the unit-size ceiling's 400 (the 8 files sit exactly at the file ceiling). Every phase boundary re-ran inside its bound (P1 `diff-guard` PASS — 72 lines / 5 files; P2 and P3 record-only diffs single-file), so the breach is the aggregate of four committed slices, not any one step. Options per the guard's own block — shrink (deleting the changeset, the budgets re-basis rows or the SPEC carriers deletes receipts, banned), re-triage the budget mid-unit (breaks the charter's leg structure — legs are 3 phases + 1 coherence review), or record the exception — the recorded exception is the lane's established path (feature 67 P1/P3/P4/P5, unit 747 D5/D6, fix 356, feature 753's re-run-with-real-counts). No honest split exists: the 8 files snap together — the persist splice plus the budgets re-bases it forces, the changeset the parity gate requires, the carriers the unit must update, the projection the emitter owns. Scope unchanged (unit-only decision). `— next: the closeout receipt stage.`
- **G4** — 2026-12-04, the leg-4 head's producer run at pre-commit HEAD `47bae0415` (`bun packages/agentic-workflow/bin/agentic-workflow.mjs gate-receipt run`) · exit 1, `verdict: fail` — red only at `worktree-guard`, the FOREIGN finding unchanged from G3: `.worktrees/fix-819-fold-ledger-claim-recompute/.worktrees/probe-819-base — DETACHED`, the concurrent fix-819 session's probe worktree, owned and cleaned by that session and never touched by this unit (5 passed, 1 failed, 15 skipped by bail; receipt `.agentic-workflow/gate/gate-receipt.json`). Bail stopped the run before `root-suite`, so the base-reproduced `index-document` pin was not reached this run — its status is the recorded pre-existing red (E7/E13), and the closeout stage re-runs the gate at the record head beside this line's commit.
- **E15** — 2026-12-04, the findings-corpus re-pin the recorded `R1` forces: the push gate's first bloom ran the full offline subset — `findings-corpus` red (`reviewMarks` 210 ≠ 209, the corpus grew by the unit's own review mark — observed, never forced: nothing shrunk), re-run as evidence; the pin is repaired by the corpus's own growth under the test's documented re-pin maintenance (`scripts/findings-corpus.test.mjs`'s comment chain — 746, 798's `R1`–`R3`, 794's integration, unit 817's `R1`) so `reviewMarks` 209 → 210 with the 817 record named as the growth source, and `bun test scripts/findings-corpus.test.mjs` · exit 0 · 17 pass / 0 fail at this head. The re-pin and the review record land in one commit — the corpus's own maintenance beside the record that grew it — scope unchanged.
- **R1** — 2026-12-04, the review run (relay leg 4, the sanctioned fresh-context whole-result review): HEAD `2a89064d2` (the delivery head; the review-record commit follows) reviewed over the accumulated diff `07a80234e..2a89064d2` — S1: the persist step's hand-write instruction is gone (`rg --fixed-strings "create the file with the header"` · exit 1) and the one append instruction reads `runner ceremony findings read` → `append --slug <unit>` with `--target`/`--file`/`--line` all present in the machine's parsed flag set (`ceremony/findings.mjs` `parseFlags`); S2: the six-value owning-stage list with `workflow` named plus the `workflow · report-only` carve-out beside the refusal codes, citing `CLASSIFY.md`'s owning-stage map and `fold-findings` S8 as their owners (`IR11`); AC integrity: `## Specs` byte-identical to the triage cut (`diff` of the section `a34a08e35`→HEAD · empty); obligations changed only by D1's machine-reconciled exit-code correction and the status fill receipt — the violation being documented, not a re-edit of the requirements. Report-notes (never blocks): the budgets manifest's re-basis #17/#18 entries share one physical line plus a stray blank line in the four route `sources` blocks (valid JSON, every budget check green — cosmetic); the SPEC's frontmatter `type:`/`scope:` stay commented (the sibling fix units mirror the same fallback shape and `docs-generate --check` resolves it). Verdict below; the closeout ladder follows.
- **E16** — 2026-12-04, the owner-directed test repair this PR carries (`Closes #843`): `scripts/index-document.test.mjs`'s bare-number key fallback read `/^\d+$/.exec(cell)` while the key is `match[1]` — no capture group — so every canonical `| 806 |` / `| 817 |` / `| 819 |` row keyed `undefined` and the one-row-per-issue pin fired on a document that has no duplicate issue keys (`main` breaks at `af814959d`, the second bare row; that prose-only push answers `test-impact: empty`, so the one suite that reads that file never ran on it — issue #843 carries the root cause and the systemic half). Repaired to `/^(\d+)$/.exec(cell)`, expectation untouched, observed at this head: `bun test scripts/index-document.test.mjs` · 10 pass / 0 fail and `node --test` the same; `runner unit-lineage` · LINEAGE OK; `bun scripts/docs-generate.mjs --check` · PASS; `bun test scripts/findings-corpus.test.mjs` · 17 pass / 0 fail (no carrier row was added, so the frozen `findings` 1197 holds — no re-pin). Four pre-push gate attempts followed, **none red on this unit's change**: (1) `crate-suite-bun` → `doc.structure` SUITE TIMEOUT at 241.5s against its own `suiteTimeoutMs` 240000 → standalone 19 pass / 0 fail; (2) `doc.query` 3 fail + `doc.hybrid` 6 fail — **environment**, this sandbox exports `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*`, with those four vars unset 22 pass / 0 fail and 31 pass / 0 fail, and both suites fail identically on the `main` checkout (my diff touches neither file); (3)(4) `root-suite` → `single-repo-leaks` S3 subprocess timeouts at the 10s per-test budget under load 12.7–13.9 on 6 cores with four concurrent sessions, zero assertion failures, standalone 12 pass / 3 fail then 13 pass / 2 fail — the same timeout class, not an assertion. The push is therefore sent with the documented escape hatch `AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` (the reason recorded in the PR body, per `local-gate.mjs`'s own instruction), never `--no-verify` and never a silent skip. Consequence recorded for the next audit: the `REVIEW-PASS` receipt at `5950eb19` is now stale over an affecting delta (`scripts/index-document.test.mjs` and this SPEC) → `/review-change`, scope manifest `833a6379…`.

REVIEW-VERDICT: PASS
- Findings: 0 material, 2 report-notes
- Evidence reproduced: yes
- AC integrity: unchanged from triage

## Next

The coherence review (relay leg 4) is recorded above (R1 — verdict PASS, 0 material findings). The remaining stage is the closeout receipt: PR open on `main`, `runner review-receipt emit` posting the SHA-bound receipt, and `runner relay closeout 817` printing the ladder — its `→ Next:` block routes `/audit-pr <PR-url>` only when the receipt verifies current, never before.
 · findings (REVIEW-FAIL) → /fold-findings repairs them; a fresh /review-change follows the fold
 · merge gate after REVIEW-PASS → /audit-pr

## References

- Issue: [#817](https://github.com/gtrabanco/agentic-workflow/issues/817) · authority chain: #698 (closed), prior art #301, #260 · family: #806, #805 (field data)
- Roadmap row: `docs/ROADMAP.md` § Fixes · `ceremony-persist-bypasses-guard`
- Pre-spec: `docs/pre-spec/2026-12-04-817-ceremony-findings-persist-guard.md`

## Branch

`fix/817-ceremony-findings-persist-guard`

## Depends on

None — independent.

## Regression scope

| Scenario | Verified by |
|---|---|
| The persist reference's pinned phrasings (sole-flipper citation, severity phrasing, confirmed-candidate phrasing, `GATE-RAN`, no scale arrows, `machine-ledger-commit@1` marker, `<F1> + <F2> + <F3>` hand-offs, policy-block citation) | `bun test scripts/review-loop-discipline.test.mjs`, `scripts/next-recommendations.test.mjs`, `scripts/machine-ledger-policy.test.mjs` — all exit 0 |
| The CLI's refusal codes and vocabularies unchanged (`workflow-cannot-block`, `unknown-vocabulary`, `blocker-cannot-be-advisory`) | an Evidence row: the refusal re-triggered on this unit, exit 1, zero byte changes |
| Skill-context budgets for the review-change surface | `bun scripts/check-skill-context.mjs` exits 0 |
