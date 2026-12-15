<!-- type: feature -->
<!-- scope: medium -->
<!-- roadmap_summary: Fold umbrella 2026-12-14: the review-loop bounds family (824/828/829 closed not-planned into this unit) — the script-enforced delta-review convergence cap (824), review-on-slices bound to high tier (828) and the audit-pr session reserved for high tier (829); one lane, three slices, landing order 824 → 828 → 829. -->

# 974 — review-loop-bounds-fold

> One-line: the review-loop bounds family lands as one unit in three slices — the script-enforced delta-review convergence cap (#824), review-on-slices bound to the high tier (#828), and the audit-pr session reserved for the high tier with standard closing receipt-only (#829, releases #891's blocker).

```text
doc-provenance@1
written_by: agentic-workflow@5.0.2
schema: @gtrabanco/agentic-workflow-schema@5.0.2
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"GLM","version":"5.3 Flash"},"reasoning_effort":"high"}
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
between the quote markers. One requirement per distinct ask, in the order the
request states them — the umbrella names three slices, so three requirements;
each slice's own issue carries its detail and is cited, never copied.

**S1 — the delta-review convergence cap gains its refusing carrier (#824).**
> **#824 — script-enforced delta-review convergence cap** (S/M): the row-50 prose cap gains its refusing carrier — the runner records and reads the per-unit review attempt count (durable, relay-safe), refuses a dispatch past the cap (exit 2, typed envelope, operator-exit vocabulary); the two historical over-cap patterns replay as rejected fixtures; composes with the findings-corpus budget surface.

**S2 — review-on-slices runs for the high tier only (#828).**
> **#828 — review-on-slices for the high tier only** (S/M): high-tier units review per-slice; standard lanes review the union diff once at close.

**S3 — the audit-pr session runs for the high tier only; standard closes receipt-only (#829).**
> **#829 — audit-pr session for the high tier only** (S/M): standard-tier PRs close receipt-only (machine gate + `review-change:pass` receipt); `audit-pr` session reserved for `high`. **Closing this slice releases #891's native blocker.**

## Impact

What consumes the change, what it consumes, and what stops being true:

- **Consumers of S1** — `review-change`'s dispatch path (the loop's attempt boundary), the findings-corpus budget surface (`correction-budget@1`, `findings-corpus.mjs`) that the cap must compose with rather than duplicate, and Relay lanes (the count must survive across sessions — the unit doc's committed `## Log` is the durable carrier candidate).
- **Consumers of S2** — `ceremony review due`'s verdict vocabulary (`REVIEW_DUE_KINDS`/`REVIEW_DUE_REASONS`, schema-published) and its readers: `execute-phase`'s task-boundary computation and `workflow-status`'s `detail.review_due` projection. A standard-tier unit's `budget_threshold` ground changes meaning or retirement under IR6.
- **Consumers of S3** — the per-tier table in `skills/execute-phase/references/risk-tiers.md`, the audit-pr skill pages (`01_MERGE_GATES.md`, `03_AUDIT_PROCESS.md`), the `audit-pr-gate` wiring (`runner-commands.mjs`), and issue #891's native blocker (released when S3 lands).
- **What stops being true** — "standard-tier units review per-slice" (the progressive-by-default cadence, `risk-tiers.md` §Review cadence); "the audit-pr session runs at close for every tier"; "the review loop's cap is prose-routed only" (CONVERGENCE-ANOMALY prints, nothing stops).
- **Ask-before-touching** — none live on the other side: no published consumer outside this repo reads these surfaces; the relay packet contract is explicitly unchanged (#828 Non-goals).

## Surfaces

- packages-agentic-workflow (the ceremony review/tier subcommands, the correction-budget/findings-corpus surface, the audit-pr-gate wiring)
- skills-execute-phase (risk-tiers.md, the review-due consumption)
- skills-review-change (REVIEW_PROCESS.md loop bounds)
- skills-audit-pr (the tier-gated entry)
- docs-workflow (LIFECYCLE.md loop-closure rows)

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `ceremony review` (the cap op) | registered in the ceremony CLI's review object; the refusal composes with `correction-budget@1`'s stop vocabulary | pending |
| `ceremony review due` | the verdict's tier coupling changed per S2; the schema vocabulary updated in the same change if grounds change | pending |
| `risk-tiers.md` per-tier table | the standard-tier row names the union-diff close review and the receipt-only closeout | pending |
| `audit-pr` skill pages | the tier-gated entry documented; the machine gate unchanged | pending |
| issue #891 | native blocker `#829` released at S3 landing | pending |

## Non-functional requirements

The project charter's `Standing requirements` slot: none declared for these
surfaces beyond the repo-wide rules already binding (English-only committed
artifacts, stderr-only feedback, fail-closed envelopes). Per-row answers:

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| error states | the cap's refusal (S1): typed envelope, exit 2, operator-exit vocabulary — never a silent pass | covered by S1's acceptance criteria |
| observability | the refusal names the count, the cap and the options; the `due` verdict names its ground | covered by S1/S2 acceptance criteria |
| security-by-default | no secrets, no new external input surface | n/a — internal CLI and docs change only |
| a11y / i18n-and-copy | committed artifacts English-only; no UI surface | n/a |

## Retirements

What the slices retire, per IR6 (a superseded surface is deleted in the change
that supersedes it):

- **S2 candidate** — the standard tier's slice-review cadence (the `budget_threshold` boundary accounting as a `due` ground for standard). Whether the ground token survives (scoped to high), gains a guard, or is superseded is the design step's decision with the vocabulary's consumers swept; the retirement lands in the same change that re-couples the cadence, never as a kept second behaviour.
- **S3 candidate** — the prose that directs a standard-tier PR through an audit-pr session (`audit-pr` pages, `risk-tiers.md` closeout row, LIFECYCLE.md rows), deleted/reworded in the same change that re-tiers the session.

An empty answer would state why nothing can be removed; here the two candidates
are named and their final shape is the design step's, with the sweep receipts
recorded in the unit doc.

## Non-goals

From the umbrella and the three issues, verbatim invariants:

- The machine gate's strictness never relaxes; no auto-merge; the operator exit remains the owner's decision — the script refuses and stops, never auto-fixes forward.
- No change to the review verdicts' vocabulary (S1); no weakening of the blocking-gate citation rule.
- No change to delta-review mechanics or the attempt cap's value semantics (S2 is independent of S1's lever).
- The relay packet contract unchanged — Relays keep their fresh-context coherence reviewer per leg; S2 changes the cadence for in-repo lanes only.
- No new receipt family: the existing `review-change:pass` + gate receipts are the pair (S3).
- The `audit-pr-gate` machine bundle keeps the same commands, exit codes and freshness rules.

## Risk tier

The tier is computed, never chosen — `runner ceremony tier classify` read the
branch's diff; on the empty pre-implementation branch it failed closed upward:

```json
{"contract":"risk-tier-verdict@1","tier":"standard","reason":"the change names no path, so nothing proves it inert — fail closed upward","reason_kind":"empty-change","task_size":{"understood":true,"contained_risk":"contained","resumable_from_diff":true,"ceremony":"unit-doc","verification":"gates"},"signals":[],"paths":{"changed":[],"escalating":[]}}
```

- **Tier** — `standard` · **Task Size** — understood + contained risk + resumable-from-diff; ceremony `unit-doc`, verification `gates`
- **Named high-risk item** — none — not a high-tier unit

## Future

- 2026-12-15 — *delegated-authority envelope (#891)* — status: open (its native blocker #829 is released by this unit's S3; the issue itself stays a separate roadmap row, `idea`, never implemented here).

## Future cost

- The cap's count carrier (S1) becomes a standing obligation: every review dispatch path must record attempts through it — bound: `review-change` and any future dispatch route.
- The tier-coupled cadence (S2) binds every future tier addition: a new tier declares its review cadence in `catalog.json`'s topology/cadence declaration or the close review is the default.

## Applicable tests

Red-first suites beside each change (IR4): the cap op's suite (refusal envelope, durable count, the two over-cap fixtures replaying as rejections), the cadence verdict's suite (standard close-only, high slice, the mid-lane escalation), the audit-pr-gate wiring's suite, plus `docs-language`, `skill-lint` and the root gate's steps for the touched prose.

## Known pre-existing issues

- **Memory probe degraded (session-ambiguity: ambiguous_active_runtime_sessions / sync_target_closed_space findings)** — affects the unit's memory-boundary steps' completeness, does-not-affect the delivered code; recorded per the probe output pasted in Evidence.
- **Engram session history shows the pre-#50 review-loop lineage (#159/#205) solved the loop bounds in prose and skill contracts** — context, not a defect; this unit mechanizes the cap per #824.

## Tasks

- P1 — Design pass: resolve the three slices' design decisions in one batched ask (the cap's command placement and count carrier; the standard cadence's ground vocabulary; the audit-pr prose-check enumeration and the continuation's survival), with the verify-before-designing receipts from the pre-spec checked first (Implements: S1, S2, S3)
- P2 — Plan pass: cut the tasks per slice in landing order 824 → 828 → 829, derive the test impact set, name the diff-guard budget per phase (Implements: S1, S2, S3)
- P3 — Slice #824 red commit: the cap op's suite lands alone and fails on the missing module/assertion (Implements: S1)
- P4 — Slice #824 green commit: the runner records and reads the per-unit review attempt count and refuses past the cap; the two over-cap fixtures replay as rejections (Implements: S1)
- P5 — Slice #828 red commit: the tier-coupled cadence suite (standard close-only, high slice, mid-lane escalation rerank) (Implements: S2)
- P6 — Slice #828 green commit: the `due` verdict and its readers re-coupled; the superseded standard cadence retired in the same change (Implements: S2)
- P7 — Slice #829 red commit: the receipt-only closeout suite (standard zero audit-pr sessions; high keeps the ordered stage) (Implements: S3)
- P8 — Slice #829 green commit: risk-tiers.md tier table, audit-pr pages, LIFECYCLE rows, and the #891 blocker release recorded (Implements: S3)
- P9 — Verification: root gate green, docs-generate check green, the AC replay fixtures green (Implements: S1, S2, S3)

## Planning evidence

Ledger for an M-unit: `planning-evidence.md` in the unit folder (named here, never duplicated).

## Obligations

M-scope ledger lives beside the doc: `planning-obligations.md` (this unit folder) — O1–O12, all `planned` at triage cut.

## Triaged steps

```text
TRIAGE — 974-review-loop-bounds-fold (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap
Skipped: release: small scope
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: bootstrap-needed — no packet at .agentic-workflow/relays/974-review-loop-bounds-fold
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/974-review-loop-bounds-fold/ (charter → docs/features/974-review-loop-bounds-fold/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 974-review-loop-bounds-fold P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/974-review-loop-bounds-fold/status.md then dispatch_relay(packet: ".agentic-workflow/relays/974-review-loop-bounds-fold", leg: "1") as the final action · legs: 10 = 9 phases + 1 coherence review
```

Pasted verbatim 2026-12-15; this block is the machine's authoritative step list — the lane never re-derives or reorders it (owner: `skills/unit-lane/SKILL.md` §Turn contract).

## Findings

OPEN rows only, appended by `review-change` and `triage-issue` — none yet.

| id | S# / file:line | axis | severity | impact | class | route |
|---|---|---|---|---|---|---|

## Log

- **L1** — 2026-12-15, the request, verbatim:
  ```
  feat(review): review-loop bounds fold — convergence cap script, review-on-slices high-only, audit-pr session high-only (folds #824 #828 #829)
  ```
  (issue #974 body read verbatim via `runner forge-read issue 974 --comments`; the three slice issues #824/#828/#829 read the same route for their specs and acceptance criteria)
- **E1** — 2026-12-15, `runner memory probe` · exit 0 · `MEMORY PROBE — degraded; session-ambiguity failed (ambiguous_active_runtime_sessions: 2 finding(s), sync_target_closed_space: 20 finding(s))` — the degradation is recorded, the unit keeps working (step 7's rule).
- **E2** — 2026-12-15, `runner elicitation check --bank skills/unit-lane/references/ELICITATION.md --spec docs/pre-spec/2026-12-15-974-review-loop-bounds-fold.md` · exit 0 · `ELICITATION CHECK PASS — 5 row(s) · 0 question(s) · feature` (two intermediate receipt-shape findings repaired in place, re-run to pass).
- **G1** — 2026-12-15, `runner ceremony tier classify` · exit 0 · tier `standard`, reason_kind `empty-change`, fail-closed upward on the empty pre-implementation branch.
- **E3** — 2026-12-15, owner answers recorded (decisions.md Q1/Q2): execution runs as **relay legs**; the delta-review convergence cap's default is **2 review attempts**. `runner relay check 974-review-loop-bounds-fold` · exit 0 · `verdict: PASS` (fingerprint `14051282865d38e9`); `runner relay budget` · exit 0 · `measured: 647 est` / `ceiling: 1200 est` — `verdict: PASS`. The check's `dispatch:` line reports the cheap tier's route unresolved (`$.commands.execute-phase` unconfigured) — packet verdict unchanged per `relay-dispatch@1`; the host seam refuses a dispatch whose own route does not resolve.

## Next

Leg 1: P1, the fused design+plan pass (tier: strong), via Relay dispatch.

## References

- Issue [#974](https://github.com/gtrabanco/agentic-workflow/issues/974) — the umbrella (folds #824 #828 #829)
- Issues [#824](https://github.com/gtrabanco/agentic-workflow/issues/824), [#828](https://github.com/gtrabanco/agentic-workflow/issues/828), [#829](https://github.com/gtrabanco/agentic-workflow/issues/829) — the three slices, each with its own spec and acceptance criteria
- Issue [#891](https://github.com/gtrabanco/agentic-workflow/issues/891) — the blocker S3 releases
- Roadmap row `974` (docs/ROADMAP.md § Features, status `defined`)
- Pre-spec `docs/pre-spec/2026-12-15-974-review-loop-bounds-fold.md`
