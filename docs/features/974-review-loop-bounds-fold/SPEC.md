---
type: feature
scope: medium
ac-hash: 3021760a466b19b355db68a586c154c23bd493549bdeba44a47aea6ecb9fc324
roadmap_summary: Fold umbrella 2026-12-14: the review-loop bounds family (824/828/829 closed not-planned into this unit) — the script-enforced delta-review convergence cap (824), review-on-slices bound to high tier (828) and the audit-pr session reserved for high tier (829); one lane, three slices, landing order 824 → 828 → 829.
---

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

## Acceptance criteria

Frozen at the cut. The frontmatter's `ac-hash:` is this section's SHA-256,
computed by the owner the contracts name (`sectionText` → `sha256`, the reader
`scaffold-contract` `authoring` re-derives). Each row cites the slice AC it
came from (the three slice issues' ACs, quoted verbatim in `## Specs`) and the
command that proves it.

| # | Criterion | Proved by |
|---|---|---|
| AC-S1a | A review dispatch past the convergence cap (default **2** attempts, owner Q2) is refused by the runner — exit 2, typed envelope, operator-exit vocabulary — never by skill prose; the operator exit stays the owner's decision (#824 AC1) | the cap op's suite exits 0 (the refusal case + exit code 2 + typed envelope) |
| AC-S1b | The attempt count is durable and relay-safe, read from a source the receipts already guarantee (the unit doc's committed `## Log` `R<n>` entries), surviving across sessions and Relay legs; no new ledger family (#824 AC2) | the cap op's suite exits 0 (the durable-read cases; a fresh process reads the count from the committed doc) |
| AC-S1c | The two historical over-cap patterns (unit 746's delta attempts 2–3; unit 799's 14 sessions) replay as rejected fixtures (#824 AC3) | the fixtures' replay cases in the cap suite exit 0 |
| AC-S1d | The cap composes with the findings-corpus budget surface (`correction-budget@1`, `findings-corpus.mjs`) — one owner for the loop's economics, never a second one (#824 Proposal 2) | the composition cases in the cap suite exit 0 |
| AC-S2a | A standard-tier multi-slice unit runs exactly one review, at close; the receipt's scope names the union diff (#828 AC1) | the cadence suite exits 0 (standard close-only) |
| AC-S2b | A mid-lane high-risk signal flips the cadence to slice review with a recorded rerank (#828 AC2) | the cadence suite's rerank cases exit 0 |
| AC-S2c | Replayed 799/757 histories classify under the new cadence with the counted session delta stated (#828 AC3) | the replay cases in the cadence suite exit 0 |
| AC-S2d | The standard tier's `budget_threshold` ground is retired under IR6 (`REVIEW_DUE_REASONS` edited + schema bump + `.changeset/`), high keeps `escalation_line`, `--ask` keeps `user_ask`; both readers (`ceremony review due` + `detail.review_due`) answer the new set (owner D2) | the cadence suite + the schema package suite exit 0; `normative-drift` green over the edited vocabulary row |
| AC-S3a | A standard-tier PR merges with zero audit-pr sessions and the machine gate + receipt records intact (the `review-change:pass` receipt + the gate digest on the PR) (#829 AC1) | the receipt-only closeout suite exits 0 (standard zero session) |
| AC-S3b | A high-tier PR keeps today's ordered terminal stage exactly (`/review-change` then `/audit-pr`) (#829 AC2) | the tier-table cases in the closeout suite exit 0 |
| AC-S3c | Every prose-only check the audit-pr session adds that the machine gate lacks is enumerated and either mechanized (a command the skill runs) or marked `prose-only`, per the owner's criterion — mechanical checks are code, the skill runs a command (owner D3; #829 AC3; row 96) | the enumeration table in `decisions.md` + the closeout suite's wiring cases exit 0 |
| AC-S3d | Closing slice 829 releases issue #891's native blocker (the forge relationship updated when S3 lands, or recorded as the owner's pending act) | the P8 evidence line records the `gh issue view 891` check |
| AC-NG | Non-goals hold: the machine gate's strictness never relaxes; no auto-merge; the relay packet contract is unchanged; the review verdicts' vocabulary is unchanged for S1 | the touched suites assert the invariants; `git diff` names no relaxation |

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
| `ceremony review` (the cap op) | registered in the ceremony CLI's review object; the refusal composes with `correction-budget@1`'s stop vocabulary | landed (P4) |
| `ceremony review due` | the verdict's tier coupling changed per S2 (`scope`, `rerank`, `sessions_replaced`; `budget_threshold` retired, schema vocabulary updated in the same change) | landed (P6) |
| `risk-tiers.md` per-tier table | §Review cadence re-worded to the high-only cadence (the standard row names the union-diff close review; the receipt-only closeout row lands with S3) | cadence re-worded (P6) · closeout row pending (P8) |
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

- P1 — Design pass (fused with P2): resolve the three slices' design decisions in one batched ask — the cap's command placement and count carrier (D1: a `ceremony review` op over the `## Log` `R<n>` entries, cap 2); the standard cadence's ground vocabulary (D2: retire `budget_threshold` under IR6); the audit-pr prose-check enumeration under the owner's mechanical-is-code criterion (D3) (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs unit-doc 974-review-loop-bounds-fold validate` exits 0)
  (Implements: S1, S2, S3)
  - Relevant files: docs/features/974-review-loop-bounds-fold/SPEC.md, docs/features/974-review-loop-bounds-fold/decisions.md, docs/features/974-review-loop-bounds-fold/sources.md
- P2 — Plan pass (fused with P1): cut the tasks per slice in landing order 824, then 828, then 829; the `## Acceptance criteria` frozen with its `ac-hash`; the obligations ledger cut; the test impact set derived (validator: `bun packages/agentic-workflow/bin/agentic-workflow.mjs scaffold-contract authoring docs/features/974-review-loop-bounds-fold/SPEC.md` exits 0 with `ACCEPTANCE MATCH`; `bun packages/agentic-workflow/bin/agentic-workflow.mjs phase-lint docs/features/974-review-loop-bounds-fold/SPEC.md` exits 0)
  (Implements: S1, S2, S3)
  - Relevant files: docs/features/974-review-loop-bounds-fold/SPEC.md, docs/features/974-review-loop-bounds-fold/planning-evidence.md, docs/features/974-review-loop-bounds-fold/planning-obligations.md
- P3 — Slice #824 red commit: the cap op's suite lands alone and fails on the missing module/assertion (validator: `bun test packages/agentic-workflow/test/review-convergence-cap.test.mjs` exits non-zero at the red head)
  (Implements: S1)
  - Relevant files: packages/agentic-workflow/test/review-convergence-cap.test.mjs
- P4 — Slice #824 green commit: a new op on the `ceremony review` object records and reads the per-unit review attempt count from the unit doc's `## Log` `R<n>` entries and refuses past the cap (default 2) with exit 2, a typed envelope and the operator-exit vocabulary; the two over-cap fixtures replay as rejections; composes with `correction-budget@1` (validator: `bun test packages/agentic-workflow/test/review-convergence-cap.test.mjs` exits 0)
  (Implements: S1)
  - Relevant files: packages/agentic-workflow/src/runner/ceremony/review.mjs, packages/agentic-workflow/test/review-convergence-cap.test.mjs, packages/agentic-workflow/test/fixtures/review-convergence-cap/
- P5 — Slice #828 red commit: the tier-coupled cadence suite lands alone (standard close-only, high slice, the mid-lane escalation rerank, the retired ground) (validator: `bun test packages/agentic-workflow/test/review-due-tier-cadence.test.mjs` exits non-zero at the red head)
  (Implements: S2)
  - Relevant files: packages/agentic-workflow/test/review-due-tier-cadence.test.mjs
- P6 — Slice #828 green commit: the `due` verdict and its readers re-coupled to the tier — standard no longer fires a per-boundary `due`; `budget_threshold` retired from `REVIEW_DUE_REASONS` (schema package version bump + `.changeset/`); the `normative-surfaces@1` row updated if the export changes; the superseded `risk-tiers.md` §Review cadence paragraph re-worded to high-only in the same change; the 799/757 recount recorded (validator: `bun test packages/agentic-workflow/test/review-due-tier-cadence.test.mjs` exits 0; `cd packages/agentic-workflow-schema && bun run test` exits 0)
  (Implements: S2)
  - Relevant files: packages/agentic-workflow/src/runner/ceremony/review.mjs, packages/agentic-workflow-schema/src/vocabularies.ts, skills/execute-phase/references/risk-tiers.md, AGENTS.md, .changeset/
- P7 — Slice #829 red commit: the receipt-only closeout suite lands alone (standard zero audit-pr sessions; high keeps the ordered stage; the prose-only enumeration) (validator: `bun test packages/agentic-workflow/test/audit-pr-tier-gate.test.mjs` exits non-zero at the red head)
  (Implements: S3)
  - Relevant files: packages/agentic-workflow/test/audit-pr-tier-gate.test.mjs
- P8 — Slice #829 green commit: `risk-tiers.md` tier table row, the audit-pr skill pages tier-gated, the enumerated mechanical checks mechanized into the machine gate, the LIFECYCLE rows updated, and the #891 blocker release recorded (validator: `bun test packages/agentic-workflow/test/audit-pr-tier-gate.test.mjs` exits 0; `gh issue view 891 --json body` no longer lists #829 blocked-by, with the owner's pending act recorded when the forge relationship is not yet updated)
  (Implements: S3)
  - Relevant files: skills/execute-phase/references/risk-tiers.md, skills/audit-pr/SKILL.md, skills/audit-pr/references/01_MERGE_GATES.md, skills/audit-pr/references/03_AUDIT_PROCESS.md, packages/agentic-workflow/src/audit-pr-gate/index.mjs, docs/workflow/LIFECYCLE.md
- P9 — Verification: root gate green, docs-generate check green, the AC replay fixtures green, the touched suites' invariants asserted (validator: `bun scripts/local-gate.mjs` exits 0; `bun packages/agentic-workflow/bin/agentic-workflow.mjs docs-generate --check` exits 0)
  (Implements: S1, S2, S3)

```text
skip-check@1
criterion | served-by | status
S1 | P1, P2, P3, P4, P9 | served
S2 | P1, P2, P5, P6, P9 | served
S3 | P1, P2, P7, P8, P9 | served
```
*skip: none — every criterion is served; the `(skip: <reason>)` marker is
unused in this unit.*

## Planning evidence

Ledger for an M-unit: `planning-evidence.md` in the unit folder (named here, never duplicated).

## Obligations

M-scope ledger lives beside the doc: `planning-obligations.md` (this unit folder) — O1–O12, all `planned` at triage cut.

## Triaged steps

```text
TRIAGE — 974-review-loop-bounds-fold (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs, release
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap, release: strong
Skipped: none
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: active (leg 5)
```

Pasted verbatim at the triage cut 2026-12-15 (the block then read `Skipped:
release: small scope`, because the unit doc's scope lived in an HTML comment
`unit-route` could not parse); re-pasted verbatim at the P9 lineage repair after
the plan pass converted the frontmatter to a `---` YAML block (`scope: medium`),
so the re-derivation now includes `release`. The lane never re-derives or
reorders this list (owner: `skills/unit-lane/SKILL.md` §Turn contract).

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
- **G1** — 2026-12-15, `runner ceremony tier classify` · exit 0 · HEAD e0525ab045bcf67f617fb64ec9f614e362ac480d · tier `standard`, reason_kind `empty-change`, fail-closed upward on the empty pre-implementation branch.
- **E3** — 2026-12-15, owner answers recorded (decisions.md Q1/Q2): execution runs as **relay legs**; the delta-review convergence cap's default is **2 review attempts**. `runner relay check 974-review-loop-bounds-fold` · exit 0 · `verdict: PASS` (fingerprint `14051282865d38e9`); `runner relay budget` · exit 0 · `measured: 647 est` / `ceiling: 1200 est` — `verdict: PASS`. The check's `dispatch:` line reports the cheap tier's route unresolved (`$.commands.execute-phase` unconfigured) — packet verdict unchanged per `relay-dispatch@1`; the host seam refuses a dispatch whose own route does not resolve.
- **D1** — 2026-12-15, design pass (relay leg 1) — S1 (#824): the cap lives on the existing `ceremony review` object as a new op reading the `R<n>` count from the unit doc's committed `## Log`, cap **2** (owner Q2), refusing past it with exit 2 and the operator-exit vocabulary; composes with `correction-budget@1` rather than duplicating it. Discarded: counting from PR-head REVIEW-PASS markers (needs the forge, not durable offline) and a new top-level `review-budget` command (breaks the closed ceremony family). scope: unit-only
- **D2** — 2026-12-15, design pass (relay leg 1) — S2 (#828): `budget_threshold` is retired from `REVIEW_DUE_REASONS` under IR6 (standard no longer fires a per-boundary `due`); `high` keeps `escalation_line`, `--ask` keeps `user_ask`; the superseded 753 D2 progressive-by-default paragraph in `risk-tiers.md` §Review cadence is re-worded to high-only in the same change; schema package version bump + `.changeset/`. Discarded: re-scoping the token to high (a misleading name) and re-pointing it at the standard close review (a meaning change, not a retirement). scope: unit-only
- **D3** — 2026-12-15, design pass (relay leg 1) — S3 (#829): owner criterion recorded — a check the audit-pr session states that is 100% mechanical (decidable from repo/forge bytes) must be mechanized into the machine gate, whose skill reduces to running commands; only judgement-dependent steps stay `prose-only`. The `RE-REVIEW-OPTIONAL` continuation (#822) is out of scope and left untouched. Enumeration table in `decisions.md`. scope: unit-only
- **E4** — 2026-12-15, P3 executed (relay leg 2) — the convergence-cap suite lands alone at `packages/agentic-workflow/test/review-convergence-cap.test.mjs` with the two over-cap replay fixtures (`packages/agentic-workflow/test/fixtures/review-convergence-cap/746-delta-attempts.md`, `799-fourteen-sessions.md`) · commit `d0f6d0246` · `bun test …/review-convergence-cap.test.mjs` observed RED at that head: 1 pass · 13 fail (the seed case `ceremony review cap` answers `unknown-op` at the red head).
- **E5** — 2026-12-15, P4 executed (relay leg 2) — the green commit `c3168cd2f` adds the `cap` op to `ceremony review` (`packages/agentic-workflow/src/runner/ceremony/review.mjs`): `reviewConvergenceCapVerdict` reads the `R<n>` count from the unit doc's `## Log` (the durable carrier, no new ledger family), answers `review-convergence-cap@1` (`within_cap` at or below the cap, default 2), refuses past it with a ceremonial block (exit 2, `cap_exceeded`, `stop`, `options`) and names `composes_with: correction-budget@1`; README documented in the same commit · `bun test …/review-convergence-cap.test.mjs` observed GREEN: 14 pass · 0 fail · ceremony family suites (ceremony, ceremony-review-due, review.topology, correction-budget) green: 50 pass · 0 fail.
- **E6** — 2026-12-15, relay leg 2 checks: `docs-generate --check` PASS · `cli-coverage` 11 pass · `structural-sibling-pins` 8 pass · `red-first` PASS (0 findings) · package schema suite 1225 pass · obligation tags green (O1–O4 verified). Root gate full run: see the next leg's status (not re-run in this leg beyond the touched families).
- **E7** — 2026-12-15, P5 executed (relay leg 3) — the tier-coupled cadence suite lands alone at `packages/agentic-workflow/test/review-due-tier-cadence.test.mjs` · commit `e8c0d66e8` · `bun test …/review-due-tier-cadence.test.mjs` observed RED at that head: 1 pass · 10 fail — the cases fail on the assertion (`budget_threshold` still published, `ceremony review due` still firing it for standard, no `scope`/`rerank`/`sessions_replaced` on the receipt), the one passing case the AC-NG invariant (the cap untouched).
- **E8** — 2026-12-15, P6 executed (relay leg 3) — the green commit edits the `due` verdict and its readers: `reviewDueVerdict` (`packages/agentic-workflow/src/runner/ceremony/review.mjs`) couples the cadence to the tier (a standard boundary answers `not_due`, `escalation_line` stays high's own), reads an optional `## Rerank` block re-raising the cadence (AC-S2b) and answers `scope` (`slice` for high, `union` for standard), `sessions_replaced` (the counted delta the close pass replaces) and the `rerank` record; `REVIEW_DUE_REASONS` drops the retired `budget_threshold` (`packages/agentic-workflow-schema/src/vocabularies.ts`, IR6, schema build rebuilt); the four suites that pinned the retired ground are updated to the new vocabulary (the path-protection `justification` rows in `decisions.md`); `risk-tiers.md` §Review cadence re-worded to the high-only cadence and the superseded downgrade-exception paragraph deleted; README `due` paragraph updated; `.changeset/974-review-due-tier-cadence.md` declares the schema, crate and pi-package minor bumps; `bun test …/review-due-tier-cadence.test.mjs` observed GREEN: 11 pass · 0 fail · `ceremony review due` 8 pass · `workflow-status-review-due` 5 pass · schema `review-due`/`machine-contract`/`normative-drift` (24 pass) green · version-parity content PASS · `docs-generate --check` PASS · `lint-changeset` ok · `red-first` PASS · `cli-coverage` 11 pass · obligations O5–O7 verified.
- **P1** — 2026-12-15, P1 executed (fused design+plan pass, tier `standard`): three design decisions asked in one batched form and answered by the owner (D1/D2/D3, recorded in `decisions.md`); provenance search journaled in `sources.md` (INV-001…INV-019, CLAIM-001…CLAIM-005); the charter headlight read degraded (`Active objective` / `Standing requirements` slot absent — recorded, not invented: `charter state --guide AGENTS.md --slots "Active objective,Standing requirements"` → `filled 0 · present 0 · absent 2`).
- **P2** — 2026-12-15, P2 executed (fused with P1): `## Acceptance criteria` induced from the three slices' ACs (AC-S1a…AC-S3d + AC-NG), frozen with `ac-hash: 3021760a466b19b355db68a586c154c23bd493549bdeba44a47aea6ecb9fc324`; frontmatter converted from HTML comments to a `---` YAML block so the keys parse; `## Tasks` re-cut P1–P9 with `(validator: …)`, `(Implements: …)` and `Relevant files:` (landing order 824 → 828 → 829); `skip-check@1` (all three served, no skip); obligations ledger O1–O12 and planning-evidence PE-001…PE-013 cut; `phase-lint` PASS 6/6 × 9 phases; `scaffold-contract authoring` → ACCEPTANCE MATCH · `verdict SCAFFOLD OK`; `unit-doc 974-review-loop-bounds-fold validate` → ok, violations `[]`; `verify` RED baseline expected (12 `obligations-open` rows, all `planned`) — never worked around.

- **E9** — 2026-12-15, P7 executed (relay leg 4) — the tier-gated closeout suite lands alone at `packages/agentic-workflow/test/audit-pr-tier-gate.test.mjs` · red head `1180d91a2` (+ two suite assertion corrections before the green commit: `5222adc03` the exit-2 case names a failing gate, `60d657938` the tier-table case anchors on the tier column) · `bun test …/audit-pr-tier-gate.test.mjs` observed RED at that head: 5 pass · 9 fail (the seed invariants pass; `tierCloseout`/`latestAuditGates`/`closeoutCommand` are absent and the tier table + skill page lack the tier-gated entry).
- **E10** — 2026-12-15, P8 executed (relay leg 4) — the green commit `6aa1f393d`: `audit-pr-gate` gains the `acceptance-demonstration` gate (`acceptanceDemonstrationGate`/`latestAuditGates`, reading the unit doc's `## Acceptance criteria` `Proved by` cells — the AC-demonstration check owner D3 mechanized) and the tier-gated closeout (`tierCloseout`: `standard` receipt-only on the machine gate, zero audit-pr sessions; `high` keeps the ordered `/review-change` then `/audit-pr` stage exactly); `unit-route` exports `closeoutCommand(tier)` and its close-out branch reads the recorded tier; `risk-tiers.md` tier table names the standard receipt-only closeout row and keeps the high ordered stage; the `audit-pr` skill page carries the tier-gated entry (high only) with the `prose-only` rows explicit; `LIFECYCLE.md` rung 4 and the README `audit-pr-gate` paragraph updated; the `decisions.md` enumeration refined against the real gate code (the AC-demonstration row now `mechanized`). `bun test …/audit-pr-tier-gate.test.mjs` observed GREEN: 14 pass · 0 fail.
- **E11** — 2026-12-15, P8 evidence for #891 (AC-S3d): `gh issue view 891 --json blockedBy` before the release lists `#829 CLOSED` + `#823 CLOSED`; the native release (`gh api graphql removeBlockedBy`, issueId #891 ← blockingIssueId #829) succeeded — after it, `gh issue view 891 --json blockedBy` lists only `#823 CLOSED`: the slice-829 native blocker is released (the owner's act, executed by the relay leg's authorized `gh`).
- **E12** — 2026-12-15, P9 verification (relay leg 5) — the two inherited root-gate reds were repaired, both in the honest direction (no gate worked around): `unit-lineage` — the pasted triage block diverged because the P2 frontmatter conversion made `scope: medium` parseable, so the re-derivation now serves `release`; the block is re-pasted verbatim (`Steps: …, release`, `Skipped: none`, `relay: active (leg 5)`) and `unit-lineage --branch --stage plan` + `--stage close` both answer `LINEAGE OK … obligations declared/closed (12)`; `reading-coverage` — the two unrowed tree files (`docs/audits/3-2026-12-15.md`, `docs/pre-spec/2026-12-15-974-review-loop-bounds-fold.md`) are rowed in `docs/fix/646-docs-skills-reconciliation/second-read.md` and the sweep answers `305 in scope · 103 full · 211 scanned · 0 finding(s) · verdict: covered`. Two context budgets the slice changes spent were re-based with a declared source row (the manifest's own `ceil(measured x 1.10)` arithmetic): `skills/audit-pr/SKILL.md` trimmed back under its 3695 estimate / 257 lines ceiling, the two audit-pr route ceilings 12227→12312 est / 731→739 lines, and `docs/workflow/LIFECYCLE.md` 241→257 lines / 3080→3432 est.
- **E13** — 2026-12-15, P9 checks (relay leg 5) — `bun scripts/local-gate.mjs --no-bail --jobs 1` → **PASS — 22 step(s) in 1375s** (the parallel `--jobs 4` run hit host load-average 27, producing 8 load flakes — all 8 green on serial re-run: risk-tier-ceremony, run-root-suite, skill-surface-counts, structural-sibling-pins, skill-lint, worktree-guard, relay-packet, secret-scan); `runner verify docs/features/974-review-loop-bounds-fold/SPEC.md` → `VERIFY PASS` (8 checks, violations `[]`); `runner docs-generate --check` → PASS; schema suite 1225 pass · 0 fail; `runner skill-context` → `PASS context budgets: 39 skills`; `runner skill-context --documents` → `PASS context documents: 9 budgeted documents`; `runner skill-context --routes --json` → `failures: []`.

- **E14** — 2026-12-15, release step (owner-ordered PR creation after the relay completed) — the branch pushed (`git push --no-thin origin feat/974-review-loop-bounds-fold`, the pre-push hook ran the offline subset: root-suite exit 0, crate-suite-bun exit 0; suite-node green per the hook's continuation) and **PR [#1005](https://github.com/gtrabanco/agentic-workflow/pull/1005)** opened against `main` (base `main`, head `feat/974-review-loop-bounds-fold`, title = the issue's own title, Closes #974) with the evidence pack rendered from this unit doc's acceptance criteria and `## Log`.

## Next

`/review-change 974-review-loop-bounds-fold` — the PR's review receipt is not yet posted (the coherence verdict is evidence, not a receipt; `runner relay closeout` → `precondition: none — the review receipt is missing or stale`, `→ Next: /review-change 974-review-loop-bounds-fold`). The merge gate (`/audit-pr`) is named only after that receipt verifies current.

## References

- Issue [#974](https://github.com/gtrabanco/agentic-workflow/issues/974) — the umbrella (folds #824 #828 #829)
- Issues [#824](https://github.com/gtrabanco/agentic-workflow/issues/824), [#828](https://github.com/gtrabanco/agentic-workflow/issues/828), [#829](https://github.com/gtrabanco/agentic-workflow/issues/829) — the three slices, each with its own spec and acceptance criteria
- Issue [#891](https://github.com/gtrabanco/agentic-workflow/issues/891) — the blocker S3 releases
- PR [#1005](https://github.com/gtrabanco/agentic-workflow/pull/1005) — the unit's delivery PR
- Roadmap row `974` (docs/ROADMAP.md § Features, status `defined`)
- Pre-spec `docs/pre-spec/2026-12-15-974-review-loop-bounds-fold.md`
