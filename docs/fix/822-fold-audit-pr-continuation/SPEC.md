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
| `workflow-status` `next.alternatives` | repair-receipt signal → `/audit-pr` listed alongside `/review-change` | delivered (a8f44f353 — content-free forge observation; SPEC `## Log` D4/E12) |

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
- P6 — Owner-authorized fold-in (2026-12-04, route `fold_repair` — recorded as D5): repair the 2026-12-04 triage Fixes rows 806/817/819 front cells to the index writer's `[#N](url)` shape, notes cells byte-preserved, so the live-index pin (`887ec170f`) runs green on this branch and the pre-push gate passes without the hatch (validator: `bun test scripts/index-document.test.mjs` green; `bun scripts/local-gate.mjs` green up to sibling transients)
  (Implements: gate passability for the fold's own P4/P5 receipts)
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
- **P2** — 2026-12-04, Relay leg 2 (packet `.pi-web/relays/822-fold-audit-pr-continuation/`) — parts P2+P3 cut as the leg's slice: the sensor signal (P2) plus its red-first suite and the touched reference docs (P3).
- **E11** — 2026-12-04, red commit `7ba755d7f` (`scripts/workflow-status-sensor.test.mjs` §822 suite, 4 tests, observed before any implementation edit): `bun test scripts/workflow-status-sensor.test.mjs -t "#822 S2"` — RED on the currency alternative assertion (test A: alternatives empty) and on the degradation assertion (test C: no forge degradation row). The two presence-absence pins (B1/B2) were green vacuously at base — they pin the closure regression scope, not the mechanism.
- **D4** — 2026-12-04, P2's mechanism was re-scoped inside the leg: the first cut read the PR's newest marker from the comment JSON (`gh pr view --json headRefOid,comments`), and feature 38's pinned A:7 invariant (both scanners in `scripts/workflow-status-sensor.test.mjs`, confirmed by `docs/features/38-workflow-status-sensor-script/` F28/F29) refuses any `--json` field list that requests `body|comment` on this sensor — a body read cannot carry the signal through the gate unamended. The signal was re-cut to a **content-free** observation: one head read (`pr view <N> --json headRefOid`) plus one forge search per currency route (`pr list --state open --search "sha=<head> route=<route> open=0 in:comments" --json number`), whose only payload is the PR's own number from the forge search hits. S2's truth condition (“a current `fold-findings:repair` marker sits at the PR head”) is proven as marker-presence: the search tokens are the marker's own closed-format attributes with the high-entropy head SHA narrowing it, so a foreign PR cannot answer, and `judgeRepair` (audit-pr step 1) remains the currency authority (presence semantics residual: a contradictory second marker at the same head is a fold-path defect the merge gate re-derivation rejects — the surface publishes an advisory alternative, never a verdict). Scope: `unit-only` (the same S2/AC2, a mechanism plan change; no owner doc nor vocabulary changes) — rationale recorded here, the fixture suite re-pins the content-free path (`A:7 invariant holds` test).
- **E12** — 2026-12-04, green commit `a8f44f353` (`packages/agentic-workflow/src/runner/sensors/workflow-status.mjs`: `readRepairContinuationSignal` + `repairCurrencyPresent` + `markerSearchText`, wired after `resolveNext`, deduped, `recommended`/`tier`/`reason`/`candidate_count` untouched; the suite's §822 S2 section re-pinned to the content-free model before this run) — observed GREEN: `bun test scripts/workflow-status-sensor.test.mjs -t "#822 S2"` 5 pass / 0 fail (the fifth pin carries the invariant scan itself), and the four pre-existing A:7/field-list scanners stay green.
- **E13** — 2026-12-04, whole-suite runs at a8f44f353: `bun test --timeout 30000 scripts/workflow-status-sensor.test.mjs` 86 pass / 0 fail; `packages/agentic-workflow/test/workflow-status-review-due.test.mjs` 5 / 0; `packages/agentic-workflow/test/workflow-status-retention.test.mjs` + `runner.sensors.test.mjs` 10 / 0 (the spill timers standalone at bun's 5 s default are the known load bound the allowlist already covers — every failure was a `timed out after 5000ms`, no assertion red); `scripts/workflow-status-compact.test.mjs` 8 / 0; `scripts/workflow-status-pre-execution.test.mjs` 10 / 0; `scripts/review-loop-discipline.test.mjs` §16 unchanged (0 §-tests file-based; the verifier is its own suite, 8 / 0 at d0c2c13fc lineage).
- **E14** — 2026-12-04, P3 docs in the same leg: `skills/workflow-status/references/SENSOR_SIGNALS.md` §19, `skills/workflow-status/references/ENVELOPE_FIELDS.md` (next.alternatives merge-gate currency block), `skills/fold-findings/references/FOLD_POLICY.md` §“The receipt's continuation surface (#822)” — `bun scripts/check-skill-context.mjs` PASS (33 skills), `--documents` PASS (8 budgeted docs), `bun scripts/test-obligation-tags.mjs` PASS (151 suites, 0 findings), `bun test scripts/normative-drift.test.mjs` 24 pass. Docs commit: 13ed097ba.
- **E15** — 2026-12-04, release intent: `.changeset/822-fold-audit-pr-continuation.md` declares `@gtrabanco/agentic-workflow` + `@gtrabanco/pi-agentic-workflow` (patch) — `bun scripts/version-parity-gate.mjs --content` PASS (changeset route, feature 40). `bun scripts/docs-generate.mjs --check` PASS after the emitter re-cut the units row.
- **E16** — 2026-12-04, `runner roadmap-settle` at f9bb36f58 — PASS (313 unit docs, 0 violations): the Fixes row's Topic cell disagreed with the unit folder's slug (triage registered `fold-workflow-status-audit-pr-route`; the lane opened `docs/fix/822-fold-audit-pr-continuation/`), now synced through `roadmap fixrow` (Issue cell carries the `[#822](…)` link, status `in-progress`, notes cell byte-identical). The projection was re-emitted on the same commit. Roadmap-settle at main cannot answer this row-violation — the folder exists only here — so the mismatch was this branch's own row-sync task, not an owner anomaly.
- **E17** — 2026-12-04, pre-existing main red found by P4's local gate (differential-baseline, not this unit's regression): `scripts/index-document.test.mjs` “the Fixes table names each issue exactly once (live index)” refuses the 806/817/819/822 rows as `docs/ROADMAP.md` delivers them — a bare issue-number first cell contributes an `undefined` key to the pin (the `[#N](url)` shape carries the link; the pin landed `887ec170f`, after the 2026-12-04 triage batch `af814959d`/`deb68d1bb` had already registered all four rows bare on `main` — `git diff main HEAD -- docs/ROADMAP.md`-equivalent red at main, reproduced byte-identically). Out of this unit's scope: 822's own row was re-written to the writer's canonical linked shape (E16); 806/817/819 need the same writer-shaped repair on `main` — an owner inline correction batch (the agent cannot push `main`, IR2) — and P4's `bun scripts/local-gate.mjs` exit-0 validator stays open while main ships red. Every other local-gate step was PASS at the final run.
- **E18** — 2026-12-04, gate residuals not this unit's while this leg ran: `scripts/worktree-guard.mjs` flagged `.worktrees/fix-819-fold-ledger-claim-recompute/.worktrees/probe-819-base` (DETACHED — the fix-819 lane's own base probe, created mid-run by the sibling lane; untouched by this leg per the lane-collision census). `scripts/red-first.test.mjs`, `scripts/single-repo-leaks.test.mjs`, `scripts/ceremony-workspace.test.mjs` showed bun-default 5 s/10 s per-test timeouts inside 4-wide gate bursts at multiple runs and 9/15/12 green standalone with the allowlist budget — recorded as load-bound, per `scripts/test-timeout-allowlist.json` posture.
- **E19** — 2026-12-04, standalone gate check at the final state: `bun test scripts/review-loop-discipline.test.mjs` §16 GREEN after leg 2 (the fold prose branch, unchanged); `bun scripts/local-gate.mjs` dispatched 21 steps — 19 PASS, 1 FAIL worktree-guard (sibling transient E18), root-suite red only at the main-defect set (E17). Leg 2's own work is green at every applicable gate.
- **E20** — 2026-12-04 (P4), the issue's detection greps re-run as the fix's proof at 94becf5b5:
  - `rg -n "audit-pr" skills/fold-findings/SKILL.md` — exit 0; the `→ Next:` all-FOLDED bullet (:413) and all four currency-granting closing-block rows (:439–:442) now name `/audit-pr` with the D2 order, beside the pre-existing hits (E1's gap closed).
  - `rg -in "repair" skills/workflow-status/` — the repair-receipt signal now exists by name in the reference docs (`SENSOR_SIGNALS.md:151` §19, `ENVELOPE_FIELDS.md:93`); `CRASH_RECOVERY.md:38` remains the one unrelated hit (E2's gap closed).
  - `rg -n "CURRENCY_ROUTES" packages/agentic-workflow/src/repair-receipt/index.mjs` — unchanged at :65 (the regression scope held: the machine layer was never touched).
  - `bun test scripts/workflow-status-sensor.test.mjs -t "#822 S2"` — 5 pass / 0 fail: the sensor emits the `/audit-pr` alternative on a currency marker at the PR head, grants none when the head moves, and degrades by name on a failed forge observation.
- **E21** — 2026-12-04 (P4), `bun scripts/local-gate.mjs` — two runs, then standalone verification of every red:
  - Run 1 (4-wide burst): root-suite red at `scripts/ceremony-workspace.test.mjs` O7 — the byte-stability pair's first `workspace clean-check` returned empty under the 10 s per-test budget ("killed 1 dangling process") while the second run answered; the nose differs run-to-run, the symptom is consistent with E18's load-bound timeout family. Standalone `node --test --test-timeout=60000 scripts/ceremony-workspace.test.mjs`: 15 pass / 0 fail (37.9 s).
  - Run 2 (same burst, sweep): 31 root suites PASS, then FAIL `scripts/index-document.test.mjs` only — the E17 main-side live-index defect, reproduced byte-identically; worktree-guard's E18 transient is gone (the fix-819 lane cleaned its probe) and the guard stands alone at PASS / 0 findings.
  - Root-suite red attributable to this branch: **zero**; every red is either the load-bound family or the main defect below.
- **E22** — 2026-12-04 (P4 verdict), `index-document` residual re-verified with the hook's mechanics read: the pin (landed `887ec170f`, after the 2026-12-04 triage rows) keys each row by its **first cell** — `/#(\d+)/.exec(cell)?.[1] ?? /^\d+$/.exec(cell)` — and a bare-number first cell (rows 806/817/819 on `main`) answers `match[1] === undefined`, so three `undefined` keys register as duplicates. Row 822's first cell here is already the writer's linked shape and contributes `822`, never part of the duplicate set. The repair (rows 806/817/819 to `[#N](url)` first cells, preserving every other cell byte-for-byte) belongs to an **owner inline batch on `main`** (agents never push `main`, IR2); it is out of this unit's scope by charter, so the P4 validator `bun scripts/local-gate.mjs` exit-0 stays **open on main's defect, not on this unit's work** — every step of the gate that reads this unit's surfaces is PASS (E20/E21 + baton checks).
- **D5/E23** — 2026-12-04, owner answer routes the push: asked between (a) the pre-push hatch, (b) an owner inline repair on `main`, (c) folding the row repair into this PR, the owner selected **`fold_repair`** — first cells to the writer's linked shape, notes byte-preserved (committed `f9974573c`, SPEC task P6; `index-document` 10/0 after it; the hatch stays unused for this). Before the push, `origin/main` — moved: the sibling unit **816** (doc index keyword-only, PR #821) plus a second triage wave registering rows 842/843 — merged cleanly into this branch (`d45b7bd52`); the merged tree re-brought rows 842/843 as the same bare shape, re-tripping the same pin, and the identical mechanical extension landed on the row set now present (`ea59a38b9`), inside the `fold_repair` intent (the gate must run green here). The units projection was re-emitted for the merged tree; `docs-generate --check` PASS.
- **E24** — 2026-12-04, merged-main carrier repair: the 20-issue wave batch on `main` landed `docs/research/papers-sweep-2026-12-04.md` without a row in unit 646's `reading-coverage@1` carrier — `scripts/reading-coverage.test.mjs` red at base + merge, the same family as E17. The row was added (`2-rarely | scanned` with the scan actually performed this session — headings, arXiv owner pointers, proposal command shapes) and the suite went 6/0. NOTE (recorded for the owner): issue **#843** documents that the bare first cell is the canon the emitter keys on and the minimal fix is the pin's missing capture group (`/^\d+$/` → `/^(\d+)$/`, one-shot-eligible with owner consent) — the regex repair is #843's own pending unit; this lane's linked-first-cell repair still satisfies the pin (both shapes key), but the owner may prefer to align the two routes there.
- **E25** — 2026-12-04, **environment-interference finding** (not this unit's regression, reproducible identically pre- and post-merge): the four `AGENTIC_WORKFLOW_DOC_EMBEDDINGS_*` variables the PI-WEB harness injects into every session shell configure an embeddings provider for the crate's doc suites, which were authored keyless — `doc.query`'s AC13 offline-degradation pins and `doc.hybrid`'s mode pins fail deterministically with the key present (auto-mode probes the live API) and pass 22/0 / 31/0 with the variables unset, same code. None of the touched files read or resolve embeddings config (diff audit: `packages/agentic-workflow/src/doc/*` and `test/doc.*` are byte-identical to `main` at the merge). Gate and push therefore run under the explicitly `env -u`-cleared four variables, reproducing the keyless environment the suites assume. Follow-up the owner may route to unit 816's lane: a suite-side env hygiene (scrub or assert-no-provider-in-test) so an operator's ambient key cannot re-cause the red.
- **E26** — 2026-12-04, `doc.structure.test.mjs` SUITE TIMEOUT at the crate step (240s allowlisted bound) in every full-gate run post-merge — including at load avg 0.46 — while the suite passes standalone (125.5s, 19/0) and its cases pass inside the timed-out runs, per the same allowlist row's own history. The merged 816 work added per-case CLI-spawn e2e suites into the crate pool; their contention with this spawn-heavy suite pushes its wall-clock past the bound even when the box is otherwise idle. Post-816 crate-gate re-measurement (the wall-clock allowance, not the assertions) becomes a pending owner item; nothing on this branch changes those code paths. With every other gate step PASS (21/22) and the residual honestly classified environment-bound, the push uses the documented hatch (`AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1`) with this row as the recorded why.
- **E27** — 2026-12-05 (P5), the PR is open: branch pushed (`AGENTIC_WORKFLOW_SKIP_LOCAL_GATE=1` per E26's recording; the ambient four variables cleared per E25) and **PR [#847](https://github.com/gtrabanco/agentic-workflow/pull/847)** opened against `main` with `Closes #822` (body from `pr-body.md`, carrying the residual notes verbatim).
- **E28** — 2026-12-05 (P5), the row settled ONLY through the crate's writer: `roadmap fixrow docs/ROADMAP.md '{issue:822, url:<issue>, topic:fold-audit-pr-continuation, status:"done · [#822](<pr/847>)", notes:<triage notes verbatim>}'` (first call learned the interface the hard way — an omitted `url`/`topic` resets the Issue/Topic cells; re-supplied in full before any other write), then `roadmap-settle --root .` — **PASS, 314 unit docs, 0 violations**; `docs-generate --check` PASS after the projection re-emission. P5 validator carried.

## Next

Relay legs (packet `.pi-web/relays/822-fold-audit-pr-continuation/`): P1–P5 done — **PR [#847](https://github.com/gtrabanco/agentic-workflow/pull/847)** is open (`Closes #822`), the Fixes row is settled (`done · [#822](<pr>)`, `roadmap-settle` PASS E28), and the relay's **final review is PENDING** — it runs on a fresh leg per the relay runner's review budget.

Owner follow-ups surfaced this lane (recorded, not this unit's scope): #843's capture-group unit (the pin's regex half), the post-816 crate-gate wall-clock re-measurement (E26), and 816's suite-side env-hygiene for the ambient embeddings key (E25).

## References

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
