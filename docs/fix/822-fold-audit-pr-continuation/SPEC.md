---
type: fix
scope: small
---

# fix/822-fold-audit-pr-continuation

> Hand-off coverage gap: after a fold whose repair receipt grants merge currency,
> `fold-findings` never names `/audit-pr` as a continuation and `workflow-status`
> has no repair-receipt signal, so a consumer following the recommended
> hand-off pays a full re-review over a delta the machine layer already
> proved cheap.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.1
schema: @gtrabanco/agentic-workflow-schema@5.0.1
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"glm5.3-flash","version":"nan"}}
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

[#822](https://github.com/gtrabanco/agentic-workflow/issues/822) — `fold-findings and workflow-status never cite the audit-pr continuation when a repair receipt grants merge currency` · labels `bug`, `fix-next` · triaged fix-now 2026-12-04 (medium).

## Specs

**S1 — fold-findings' closing block cites both continuations when currency is granted.**
> When the fold's emitted receipt branch grants currency (`RE-REVIEW-SKIPPED`, or `RE-REVIEW-OPTIONAL` without a recorded re-review decision), the hand-off names both continuations — `/review-change` (ceremony-preferable default) and `/audit-pr` (cost-beneficio default) — with the recorded recommendation order made explicit.

**S2 — workflow-status presents the audit-pr continuation when a current repair receipt sits at the PR head.**
> `workflow-status`, when it can observe a current repair receipt on the PR head, lists `/audit-pr` as an alternative alongside `/review-change` in `next.alternatives`.

The recommendation order is recorded: owner decision D2 (2026-12-04) keeps `/review-change` first and adds `/audit-pr` as a cited alternative — the issue's "cost-beneficio default" wording is superseded by that recorded answer.

## Impact

- Callers: `review-change`/`audit-pr` persist the ledger fold-findings repairs — the ledger schema (owned by `review-change`/`audit-pr`) is untouched; only the `→ Next:` branch rows and the sensor's read surface change.
- Consumers: every unit closing through the fold loop; the `workflow-status` envelope consumers (machine drivers read `next.alternatives` — additive strings only, no schema break expected).
- Mentions that stop being true: `fold-findings`' closing-block decision table (`skills/fold-findings/SKILL.md` closing-block decision table) claiming `all FOLDED → /review-change` only; `skills/workflow-status/references/CRASH_RECOVERY.md:38` remains unrelated.
- Owner decision pending: #698 S9 ordering — ask, do not assume (IR10).

## Surfaces

- `skills/fold-findings` (closing-block decision table + `→ Next:` grammar)
- `skills/workflow-status` (sensor signal + `next.alternatives` emission)
- `packages/agentic-workflow-schema` — `next.alternatives` already exists (`src/index.ts:177`); conditional, no new field anticipated
- `packages/agentic-workflow` — sensor scripts, only if the signal derives from a runner command

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `fold-findings` `→ Next:` (consumer route) | route rows citing `/audit-pr` on currency-granting branches | delivered (be39f3104) |
| `workflow-status` `next.alternatives` | repair-receipt signal → `/audit-pr` listed alongside `/review-change` | pending |

## Non-functional requirements

Batch: the unit follows the workflow template; standing requirements come from the posted issue and the envelope contract — the sensor must not violate the strict envelope parser (AC 4), and prose stays English-only.

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| Envelope strictness | `next.alternatives` emission | planned — strict parser suite keeps/gains green |
| English-only docs | `skills/fold-findings/SKILL.md`, `skills/workflow-status/references/*` | planned |

## Retirements

No surface is superseded: the change is additive (hand-off rows and a sensor signal). Strictly additive — the plan answers with the computed surface inventory if the design adds any.

## Non-goals

- `RE-REVIEW-REQUIRED`, `REPLAN-ROUTE`, `PRODUCT-ROUTE` hand-offs unchanged (AC 3).
- No machine-layer currency change: `CURRENCY_ROUTES` / `judgeRepair` untouched.
- No new `next`/`recommendations` envelope field unless the schema veto demands it (schema is authority, not the issue).
- `audit-pr`'s receipt gate unchanged.

## Risk tier

- **Tier** — standard · **Task Size** — understood · contained · resumable-from-diff; ceremony `unit-doc`, verification `gates`
- **Named high-risk item** — none — not a high-tier unit

## Future

none — nothing was deferred by the requester.

## Future cost

Hand-off prose and the sensor reference must stay in step with any future branch/currency vocabulary change in `repair-receipt` — the review's docs-currency check binds future units there.

## Applicable tests

Phase test discipline: any new workflow-status signal workload ships its suite red-first with a sibling suite for the fold's closing-block grammar check (see the triage block).

## Known pre-existing issues

- fix-819 (`fix-819-fold-ledger-claim-recompute`) may later touch `packages/agentic-workflow`'s repair-receipt crate side — does-not-affect (prose + sensor only), coordinate before any crate change.

## Tasks

Order is dependency-topological: skill prose first, then the sensor surface it cites, then the suites that pin both, then the unit's own verification and release settle.

- P1 — Skill prose: add the currency-grant branch rows to `fold-findings`' closing-block decision table and `→ Next:` block — `/review-change` first (D2), `/audit-pr` cited as the alternative, explicitly named; leave the `RE-REVIEW-REQUIRED` / `REPLAN-ROUTE` / `PRODUCT-ROUTE` rows exactly as they are (validator: `rg -n "audit-pr" skills/fold-findings/SKILL.md` names the branch table and the `→ Next:` rows; `bun test scripts/review-loop-discipline.test.mjs` passes)
  (Implements: S1)
  - Relevant files: skills/fold-findings/SKILL.md
- P2 — Sensor signal: teach `workflow-status` to read the newest repair receipt at the PR head and emit `/audit-pr` in `next.alternatives` alongside `/review-change`; no schema change (`next.alternatives` exists at the schema package); degrade, never crash, when the forge read fails (validator: the sensor suites in `packages/agentic-workflow/test/` covering `workflow-status-review-due` and `workflow-status-sensor` pass; the strict envelope parser accepts the output)
  (Implements: S2)
  - Relevant files: packages/agentic-workflow/src/runner/sensors/workflow-status.mjs, packages/agentic-workflow/test/workflow-status-review-due.test.mjs
- P3 — Red-first suite + docs currency: the sensor signal's own suite lands in its red commit (observed failing) before the surface edits it judges; then update the touched references — `skills/workflow-status/references/SENSOR_SIGNALS.md`, `skills/workflow-status/references/ENVELOPE_FIELDS.md`, `skills/fold-findings/references/FOLD_POLICY.md` — so the docs ship in the same PR (validator: `bun test scripts/workflow-status-sensor.test.mjs` red-then-green is recorded in the unit doc's `## Log` as `E` lines; `bun scripts/check-skill-context.mjs` passes)
  (Implements: S1, S2)
  - Relevant files: skills/workflow-status/references/SENSOR_SIGNALS.md, skills/workflow-status/references/ENVELOPE_FIELDS.md, skills/fold-findings/references/FOLD_POLICY.md, scripts/workflow-status-sensor.test.mjs
- P4 — Verification: run the issue's original detection greps as the fix's proof (`rg -n "audit-pr" skills/fold-findings/SKILL.md` now names the branch table and the `→ Next:` rows; the sensor emits the `/audit-pr` alternative), paste the results into the unit doc's `## Log` as `E` lines (validator: `bun scripts/local-gate.mjs` exits 0)
  (Implements: S1, S2)
  - Relevant files: docs/fix/822-fold-audit-pr-continuation/SPEC.md
- P5 — Release settle: after the PR opens against `main` with `Closes #822`, settle the roadmap row via the crate's writer (`runner roadmap fixrow`, status `done · [#822](<pr-url>)`, every other cell preserved) (validator: `runner roadmap-settle` exits 0)
  (Implements: S1, S2)
  - Relevant files: docs/ROADMAP.md

## Triaged steps

```text
TRIAGE — 822 (fix)
Steps: plan, implement, tests, evidence, review, docs
Tiers: plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: research: trivial scope, design: trivial scope, release: not a feature
Budget: strong
relay: bootstrap-needed — no packet at .pi-web/relays/822-fold-audit-pr-continuation
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .pi-web/relays/822-fold-audit-pr-continuation/ (charter → docs/fix/822-fold-audit-pr-continuation/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 822-fold-audit-pr-continuation P1` · STOP for the answer · on "relay" set `State: Active` in .pi-web/relays/822-fold-audit-pr-continuation/status.md then dispatch_relay(packet: ".pi-web/relays/822-fold-audit-pr-continuation", leg: "1") as the final action · legs: 1 = 0 phases + 1 coherence review
```

- **P** — 2026-12-04 20:55 UTC, lane opened: risk tier read (standard), pre-spec written, SPEC cut from the issue verbatim, triage pasted above · next: plan ask.

## Findings

OPEN rows only, appended by `review-change` / `triage-issue`.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-04, the issue, verbatim:
  ```
  ### What's broken

  After `review-change` + `fold-findings`, the machine layer already accepts a
  `fold-findings:repair` receipt as merge currency for both `RE-REVIEW-SKIPPED`
  and `RE-REVIEW-OPTIONAL` (`CURRENCY_ROUTES` in
  `packages/agentic-workflow/src/repair-receipt/index.mjs`), and `audit-pr` Step
  1 honours it via `judgeRepair` (`skills/audit-pr/references/03_AUDIT_PROCESS.md`).
  But neither hand-off surface ever names `/audit-pr` as the continuation:

  - `fold-findings`' `→ Next:` block always routes `all FOLDED` to
    `/review-change` (delta or full); no branch of the closing-block decision
    table cites `/audit-pr`, even when the emitted receipt provably grants
    currency.
  - `workflow-status` never reads `fold-findings:repair` markers at all — no
    repair-receipt signal exists — so its `next.recommended`/`alternatives`
    cannot present the audit-pr continuation either, despite the envelope
    already carrying `next.alternatives` and a `recommendations` slot.

  Impact: a consumer following the recommended hand-off pays a full
  re-review ceremony over a delta the repair receipt has already proved
  docs-only/ceremony with a green gate and zero open `BLOCKER`/`CRITICAL`
  rows. The coverage argument: on a docs-only delta there is no code for
  `review-code` to judge; coherence is covered by `audit-docs`, the gate
  already ran, and ceremony-signal mining lives in `product-audit`'s journal
  dimension (`journal-corpus@1`) plus `aw-doctor`'s upstream-facing half.
  Re-review over that delta is ceremony without surface.

  ### Expected behaviour

  When the fold's emitted receipt branch grants currency (`RE-REVIEW-SKIPPED`,
  or `RE-REVIEW-OPTIONAL` without a recorded re-review decision), the hand-off
  names both continuations — `/review-change` (ceremony-preferable default)
  and `/audit-pr` (cost-beneficio default) — with the recorded recommendation
  order made explicit. `workflow-status`, when it can observe a current repair
  receipt on the PR head, lists `/audit-pr` as an alternative alongside
  `/review-change` in `next.alternatives`.

  ### Actual behaviour

  `fold-findings` cites only the re-review route (or skip, with no named
  consumer); `workflow-status` cannot present either option because it does
  not read repair receipts.

  ### Root cause (if known)

  The repair-receipt currency contract (#698) landed the machine side
  (`judgeRepair`, `CURRENCY_ROUTES`) and the `audit-pr` consumer side, but the
  two producer/recommendation surfaces (`fold-findings` closing block,
  `workflow-status` signals) were not wired to surface the audit-pr
  continuation.

  ### Surfaces

  - skills/fold-findings
  - skills/workflow-status
  - packages/agentic-workflow-schema (if `next`/`recommendations` gains a field)
  - packages/agentic-workflow (sensor scripts, if the signal derives from a runner command)

  ### Acceptance criteria

  1. After a fold whose receipt branch grants currency, the printed `→ Next:`
     cites both continuations, with the recommendation order matching the
     verified owner position, and names `/audit-pr` explicitly.
  2. `workflow-status` emits `/audit-pr` in `next.alternatives` (or the recorded
     mechanism) when a current `fold-findings:repair` marker sits at the PR
     head; no envelope schema violation (strict parser passes).
  3. `RE-REVIEW-REQUIRED`, `REPLAN-ROUTE`, `PRODUCT-ROUTE` hand-offs are
     unchanged — they keep routing to re-review/lane as today.
  4. Any new signal or field ships with its suite red-first and the
     normative-surface rows updated where the grammar table requires them.
  5. Docs currency: the touched skills' prose and the sensor reference docs
     updated in the same PR.

  ### Severity

  medium (functional but degraded)

  ---
  *Written by an AI at the owner's request.*
  ```
- **E1** — 2026-12-04, `rg -n "audit-pr" skills/fold-findings/SKILL.md` · exit 0 — `/audit-pr` appears at :21, :65, :392, :397 only; never in the `→ Next:` branch table.
- **E2** — 2026-12-04, `rg -in "repair" skills/workflow-status/` · exit 0 — one unrelated hit (`CRASH_RECOVERY.md:38`); no repair-receipt signal.
- **E3** — 2026-12-04, `rg -n "CURRENCY_ROUTES" packages/agentic-workflow/src/repair-receipt/index.mjs` · exit 0 — line 65: `["RE-REVIEW-SKIPPED", "RE-REVIEW-OPTIONAL"]`.
- **E4** — 2026-12-04, `rg -n "judgeRepair|repairJudge" skills/audit-pr/references/03_AUDIT_PROCESS.md` · exit 0 — Step 1 already consumes repair currency.
- **E5** — 2026-12-04, `rg -n "alternatives" packages/agentic-workflow-schema/src/index.ts` · exit 0 — `next.alternatives` exists (string[], :177; validated :453; allowed :675).
- **D1** — 2026-12-04, memory probe degraded (session-ambiguity · doctor-error) — recorded, work continues.
- **D2** — 2026-12-04, risk tier verdict: standard (empty-change fail-closed upward).
- **E6** — 2026-12-04, workspace census (git status over the five open sibling worktrees) · exit 0 — no lane collision with the pre-spec's declared surfaces.
- **P1** — 2026-12-04, plan decided — owner D2 (review-first) and D3 (relay legs) recorded in decisions.md; tasks P1–P5 cut closes the plan step. BRIEF drafted alongside. Commit: this one.
- **E7** — 2026-12-04, `bun test scripts/review-loop-discipline.test.mjs` at 4aad1e4a7 (red commit, P3 discipline applied to P1's prose via the sibling suite) — observed RED: `the all-FOLDED bullet also cites /audit-pr when the receipt grants currency (#822)` fails on the pre-fix skill prose.
- **E8** — 2026-12-04, `bun test scripts/review-loop-discipline.test.mjs` at be39f3104 (P1 prose commit) — observed GREEN: section 16 pins hold (both continuations cited, D2 order, four currency rows, RE-REVIEW-REQUIRED row re-review-only).
- **E9** — 2026-12-04, `rg -n "audit-pr" skills/fold-findings/SKILL.md` at be39f3104 — exit 0; now names the `→ Next:` all-FOLDED row (:413) and the four currency-granting closing-block rows (:439–:442) beside the pre-existing hits.
- **E10** — 2026-12-04, `bun scripts/check-skill-context.mjs` and `bun scripts/test-obligation-tags.mjs` at be39f3104 — PASS (context budgets: 33 skills; obligation tags: 151 suites, 0 findings).

## Next

Relay leg 1 (P1 — the fold's skill prose) from packet `.pi-web/relays/822-fold-audit-pr-continuation/`.

## References

- Issue [#822](https://github.com/gtrabanco/agentic-workflow/issues/822)
- Roadmap fix row 822 (issue #822, triaged fix-now 2026-12-04)
- #698 (repair-receipt contract), #702 (audit-pr receipt consumption), #301 (closed, pre-#260)
- Pre-spec: `docs/pre-spec/2026-12-04-fold-audit-pr-continuation.md`

## Branch

`fix/822-fold-audit-pr-continuation`

## Depends on

none — independent of every open fix.

## Regression scope

- `RE-REVIEW-REQUIRED` / `REPLAN-ROUTE` / `PRODUCT-ROUTE` closing-block branches: `rg -n "audit-pr" skills/fold-findings/SKILL.md` must keep their rows intact and the hand-off suite (`scripts/review-loop-discipline.test.mjs`) stays green.
- Envelope strictness: `bun test packages/agentic-workflow-schema` (or the schema suites per root gate) stays green; `next.alternatives` shape unchanged.
- Workflow-status sensor suite: `scripts/workflow-status-sensor.test.mjs` stays green for non-repair paths.
