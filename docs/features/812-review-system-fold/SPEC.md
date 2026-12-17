---
# Uncomment and set the keys the unit needs; until type/scope are set, the readers fall back to the folder
# (type) and to the requirement count (scope).
type: feature
scope: large
# ac-hash: 1cab85c57f483dfcbbc5d23faadf695f3f6d1325090aa3ca9c5695bc85ba388a
roadmap_summary: fold umbrella 2026-12-15 — the review-system family (809/813/814/830/833/836/839/954 closed into this unit) — one shared design pass, nine slices, landing order proposed at pre-spec and confirmed at design
---

# 812 — review-system-fold

> One-line: the review-system fold — a recurring ceremony re-measure cycle plus eight review/ceremony slices (judge-immunity, commit stamps, review-recall eval, batch triage, prose-to-machine audit, A/B axes, risk-tier adversarial, audit-pr declared-absence) in one shared design pass.

```text
doc-provenance@1
written_by: agentic-workflow@5.0.3
schema: @gtrabanco/agentic-workflow-schema@5.0.3
format: unit-doc@2
grammars: {"findings-table":1,"log-kind":1,"obligations":1,"unit-doc":1}
created_by: {"tool":"pi","model":{"name":"GLM 5.3 Flash","version":"unlimited:z.ai/glm-5.3-flash"},"reasoning_effort":"medium"}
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
between the quote markers — one per slice, in the issue's own order. The
issue's slices are the cut; the 2026-12-15 experiment comment is quoted where
it amends a slice.

**S1 — ceremony re-measure cycle.**
> "A **recurring ceremony re-measure cycle** — one owner-facing verdict per ceremony piece (keep / retune / drop) derived from the telemetry this repo already records, re-run per model generation instead of the one-shot re-confirm the ceremony profile shipped with." · Scope: "`TIER_COST.md` + the runner's receipts already carry duration/token/cost per step; the unit builds a **report** that joins them with the ceremony profile's per-piece costs … and emits a per-piece verdict candidate." · "Cadence keyed to model-generation changes (the same trigger the delta units already use — a pi/provider bump), not to wall time." · "The report is advisory only: the owner decides each verdict; the ceremony profile records it as a dated decision. Fail-closed: a dimension the telemetry cannot measure is reported `not-measured`, never guessed."

**S2 — judge-immunity invariant.**
> "A **judge-immunity invariant**: the rules, vocabularies and scripts that *judge* a change must be read from a revision the change cannot modify — the change arriving for review cannot move the yardsticks that review applies to it." · "Candidate: an `inviolable-rules@1` row — `soft-by-design` if no offline check can separate 'legitimate policy change' from 'self-favoring change', `materializable:` otherwise. Materialization route if choved: the review step's policy read is resolved against the **merge-base revision**, or a diff touching its own supervisory surface emits a named, mandatory reviewer finding (`self-supervising-diff`). One materialization or one deliberately soft row, never a second copy."

**S3 — commit verification stamps.**
> "**Per-commit verification stamps, including an explicit `none`** — every commit carries how it was verified (gate run, review pass, or intentionally `none`), plus an optional off/observe/enforce commit gate that blocks (or logs, or blocks with a 2-strikes escape) when a session commits without a verification receipt." · "`gate-receipt run` (or a sibling, one producer) gains `--stamp <how-verified>` writing the trailing commit trailer" · "Not before telemetry asks for it (owner verdict: low priority — the current `audit-pr` SHA-bound comment already carries the merge-time proof; this adds the per-commit archaeology layer only, and could be declined without controversy if nobody consumes it)."

**S4 — review-recall eval.**
> "A **review-recall evaluation** — replay this repo's known missed/reverted history against `review-change` (and optionally the adversarial passes) and score what the review layer actually catches, separately from what a review pass *touches*." · "Corpus: post-merge revert records and confirmed findings already landed in the tree (small; this repo rarely reverts, so build the corpus honestly — if the corpus is empty the unit is declined rather than run on synthetic data)." · "The eval consumes the shipped review skill *as a skill* (the same reading order), not a copied prompt." · "Report-only; the owner tunes review-change's rubric or declines."

**S5 — batch triage default.**
> "Triage runs **batched by default**: when the work is a wave of same-class small issues, one triage session classifies all of them and posts one verdict block per issue, instead of one triage issue each. Per-issue triage sessions remain for complex/mixed verdicts; batching is a cost policy with a stated trigger, not a format change." · "The batch's evidence discipline stays per issue: each verdict block keeps its own verify-before-design checklist" · "`batch-scheduler`'s planner … and this *triage batching* stay distinct concepts".

**S6 — prose-to-machine audit.**
> "Audit-first unit … Inventory every checklist row in the review/findings skills that names a mechanical property (a count, a file existence, a sha, a diff) but has no `runner` subcommand or `scripts/` producer; graduation candidates become rows in `docs/workflow/GATE_INVENTORY.md` …, then one red-first unit per graduation (`IR4` — no prose-only landing)." · Amendment (issue comment 2026-12-15): "needs-input prerequisite preflight (receipt `prerequisite-missing`), deterministic audit delta-emitter (T4), reference-allowlist enforcement through the doc-index, fixed-block emit-don't-render. These four are filed with run evidence in **#1002 slice A** — this issue's slice 5 should cross-reference rather than duplicate them."

**S7 — A/B read-only review axes.**
> "Run the repo's own reusable A/B instrument — `docs/research/2026-11-28-review-on-slices-ab/harness/` (add one delegate-vs-solo entry to `config.json` + ground truth to `gt.json`, run the three scripts, read the CSV) — with the four prose-reading review axes (review-seo, review-a11y, review-brand, review-design) delegated to read-only cheaper models while review-change keeps the diff-behavioral axes (code, verify, security, perf)." · "**Decision rule stated up front:** adopt only if the quality delta stays inside the harness's scoring tolerance at the cost drop the paper claims … Non-adoption is a valid outcome recorded with the measured numbers."

**S8 — risk-tier adversarial default.**
> "Bind the adversarial review default to the existing risk-tier vocabulary … when the `risk-tier-verdict` … resolves the unit to the tier whose evidence matches (the exact mapping — which kind counts as 'hard problem' — is the design decision recorded here), the review-change ladder flips from 'surface as a report line' to 'recommended mandatory, user-consented' — the repo keeps the human consent gate everywhere; nothing auto-runs." · "measure-first clause — before the default flips, one measurement run (the A/B instrument or a standalone replication) confirms the parallel form's quality lift on a real repo unit".

**S9 — audit-pr declared-absence.**
> "**A (consumer side) — make the missing receipt's verdict read the declared absence.** When `gate-receipt verify` answers `missing` (exit 3), consult the gate-ran mark / the unit's recorded producer outcome: if the phase recorded the `absent` branch (mark without manifest slot + named absence), audit-pr states the receipt gate as `n-a: no handshake gate declared (absence recorded at <unit/phase>)` instead of BLOCKER." · "**B (producer side) — give `init-workspace` the handshake script.** Have `init-workspace` … propose — consent-gated, like every install — an emitted `scripts/local-gate.<ext>` that runs the project's declared gate command string and writes a `local-gate-result@1` document, plus the `AGENTS.md` § Commands amendment naming it as the gate." · "Either side closes the loop; doing both keeps the receipt the merge standard."

**S10 — capability-keyed ceremony profiles (slice 8, the issue comment's proposal).**
> "**Proposed slice 8 — capability-keyed ceremony profiles**: extend `ceremony-profile@1` (#436, merged) from a surface×piece matrix to a **role×capability** matrix (executor floor = qwen4-35b-a3b, the fleet's cheap row per #942; reviewer floor separate), materialized at `init-workspace` time by an interview slot that asks the executing model's capability class, defaults fail-closed to full ceremony when the class is unknown, and rides the existing `profileFallback` mechanism (#63) with one addition: a `402 model_credit_limit_reached` falls to the next profile instead of killing the run (observed live: the opus run died mid-ceremony on exactly this). Owner decision required as always — the profile records it dated."

## Acceptance criteria

Induced from the nine slices' own acceptance criteria and the fold's one shared
design pass (each command-verified where the slice names a command; research-graded
slices state their evidence shape):

- **AC1** — the shared design pass records its decisions with receipts in `decisions.md`: D1 the re-measure report's carrier, D2 the judge-immunity route (IR row soft-vs-materialized, or the merge-base/`self-supervising-diff` materialization), D3 the wave-condition home, D4 the capability vocabulary + 402 fallback shape, D5 the #954 option A/B/both, D6 the landing order, D7 whether slices 7+8 share one measurement campaign.
- **AC2** — the ceremony re-measure report exists at its D1 carrier, joins existing telemetry rows with gate receipts and the profile's declared per-piece costs, emits one keep/retune/drop candidate per piece, keys cadence to model-generation changes, reports unmeasurable dimensions `not-measured`, and decides nothing (advisory-only; owner verdicts dated) — S1.
- **AC3** — the judge-immunity invariant lands as exactly one owner surface: an `inviolable-rules@1` row (`soft-by-design` with its reason, or `materializable:` with its gate) or the named materialization — never a second copy; #748's state checked and the sequence recorded — S2.
- **AC4** — the commit-stamp surface is either delivered (trailer writer + off/observe/enforce reader, explicit `none` allowed) or declined in the audit table with the owner's low-priority reason recorded — S3.
- **AC5** — the review-recall eval consumes the corpus built from real revert/REVIEW-FAIL records (9 reverts + the LOGS/SPEC records are the seed), scores per layer (raw → post-verification → final verdicts) against the answer key with the merged-stable control set (the #1002 seeded contrast pair), consumes the shipped skill as a skill, and is report-only — S4.
- **AC6** — the next same-class wave (≥2 issues) is triaged in one session with per-issue verdict blocks and per-issue labels; a single complex issue stays unbatched; a batch with one failed verification still posts the valid issues' blocks; token cost recorded against the ~700k/issue baseline — S5.
- **AC7** — the prose-to-machine audit table exists: per review/findings checklist row — skill + line, the mechanical property, the existing producer or the filed child issue, the gate-shape; #1002 slice A's four rows cross-referenced not duplicated; over-engineered candidates rejected with reasons; graduations become GATE_INVENTORY rows and each ships red-first with its `scripts/*.test.mjs` in the same PR — S6.
- **AC8** — the A/B harness runs end-to-end with the delegate-vs-solo entry for the four prose-reading axes and writes the results CSV; whichever way the measurement lands, the numbers land as an ATTRIBUTION row + a dated decision record; adoption (if any) touches only TIER_COST.md + review-change applicability prose + tier config — S7.
- **AC9** — the adversarial default's binding to the risk-tier kind is recorded decision + measurement: the ladder prose names the kind and cites 2612.02313, one measurement run confirms (or refutes) the parallel form's lift before any flip, N>3-not-recommended and ≥1-inclusion stay untouched, the single-reviewer fallback survives — S8.
- **AC10** — the declared-absence loop is closed (A, B, or both as D5 decides): a handshake-less project's `gate-receipt verify` → `missing` no longer blocks `audit-pr` when the unit recorded the `absent` branch, and/or `init-workspace` proposes the handshake script consent-gated; `degraded` receipts and hand-written stubs stay invalid — S9.
- **AC11** — `ceremony-profile@1` extends to the role×capability matrix with the interview slot at `init-workspace`, fail-closed unknown-class default, and the 402 fall-to-next-profile fallback riding `profileFallback` — or the owner declines slice 8 and the decline is recorded dated (it is #1003's hard blocker either way) — S10.
- **AC12** — all existing suites pass; `bun scripts/local-gate.mjs` exits 0 at close (the fold's shared final AC).

## Impact

What the change touches beyond its own files:

- **Consumers of the deliverables**: the owner (per-piece verdict candidates, the recall report, the A/B results), every lane session (the judge-immunity rule, the batch-triage default, the adversarial ladder prose), handshake-less consumer projects (`audit-pr`'s missing-receipt branch), new installs (`init-workspace`'s interview slot + emitted handshake script), and roadmap row #1003 (whose hard blocker slice 8 is).
- **What stops being true**: the `audit-pr` receipt gate's unconditional BLOCKER on `missing` (S9); `ADVERSARIAL_RECOMMENDATION.md`'s "opt-in — Default OFF" as an unconditional default (S8, if the flip is measured in); triage's one-issue-per-session default for same-class waves (S5); the ceremony profile's surface×piece-only shape (S10).
- **What must be asked before touching something live**: the owner decides every re-measure verdict and every adoption/flip/decline — nothing in this unit auto-decides; the `never fabricated` clause of `gate-producer@1` stays binding (S9's constraint); #748's sequencing (S2); the #1002 slice-A landing order (its slice A.1 lands against #991's in-flight contract — cross-reference, never duplicate).
- **No runtime behavior of the packages changes except where a slice names it** (S9's gate branch, S10's profile extension, S3's trailer writer if not declined) — the rest of the unit is reports, prose, and config the lane reads.

## Surfaces

- `packages/agentic-workflow`
- `packages/pi-agentic-workflow`
- `docs/workflow`
- `docs/research`
- `skills`
- `template`

## Integration surfaces

| Surface or consumer | Wiring this unit delivers | Status |
|---------------------|--------------------------|--------|
| `runner` re-measure report (D1 carrier) | reads the telemetry ledger + gate receipts + the profile's declared costs; emits the per-piece candidate table | planned (design) |
| `docs/workflow/TIER_COST.md` + the ATTRIBUTION row | receives the A/B and adversarial measurement results + the dated decision records | planned (design) |
| `docs/workflow/GATE_INVENTORY.md` | receives graduation rows from the audit table (each with its red-first suite) | planned (design) |
| `AGENTS.md` § Inviolable rules | receives the judge-immunity row (one row, its owner surface named) | planned (design) |
| `skills/triage-issue` (ISSUE_PROCESS.md) | receives the wave condition + the batch emission grammar | planned (design) |
| `skills/review-change` (ladder + applicability prose) | receives the risk-tier binding (S8) and the delegate applicability (S7, on adoption only) | planned (design) |
| `packages/agentic-workflow-schema` (`ceremony-profile.ts`) | extends the profile to the role×capability matrix (S10) — new vocabulary, version bump, same PR | planned (design) |
| `audit-pr-gate` (`packages/agentic-workflow`) | reads the declared absence on `missing` (S9-A) | planned (design) |
| `init-workspace` (skills + template) | proposes the interview slot + the emitted handshake script, consent-gated (S9-B, S10) | planned (design) |

## Non-functional requirements

| Requirement | Applies to | Status |
|-------------|-----------|--------|
| observability | the re-measure report, the recall eval, the A/B results — every measurement row cites its command, its window and its provenance; unmeasurable = `not-measured`, never guessed | covered by S1/S4/S7's own fail-closed rules |
| security-by-default | the #954 gate branch never weakens the receipt standard — `degraded`/stub receipts stay invalid; the never-fabricated clause is asserted in the new branch's tests | covered by S9's own AC |
| error states | the batch-triage path keeps per-issue isolation: one failed verification does not poison the batch | covered by S5's AC3 |
| a11y | n/a — no UI surface | n/a |
| i18n-and-copy | n/a — committed artifacts are English-only (IR9) | n/a |

## Retirements

Strictly additive with these exceptions, each a planned task with its
negative-capability pin:

- S9 removes the unconditional `missing → BLOCKER` route in `audit-pr`'s receipt gate — replaced by the declared-absence branch (the old route is deleted in the same change, IR6).
- S8 supersedes `ADVERSARIAL_RECOMMENDATION.md`'s unconditional "opt-in — Default OFF" line with the risk-tier-bound default (the superseded prose is deleted in the change that supersedes it, IR6).
- Nothing else is removed: the A/B harness, the recall corpus, the audit table, the report and the IR row are all additions.

## Non-goals

- No new telemetry ledger — the report reads what the sink already writes (S1's own scope, confirmed against #855: the two stay separate, no merge, no hard sequencing — recorded owner decision in Engram `issue-812-855-relationship`).
- No verdict decided by the machine — the owner decides each per-piece verdict, each adoption, each flip, each decline; the report is advisory-only (S1, S7, S8, S10).
- Per-issue triage sessions remain for single complex/mixed issues; the dump-classification (one blob covering several issues) stays refused (S5).
- The A/B instrument's orchestrator loop is never the adoption surface — adoption lands in TIER_COST.md + applicability prose + tier config only (S7).
- Nothing auto-runs adversarial review; the human consent gate stays everywhere; the N>3-not-recommended and ≥1-inclusion synthesis rules stay untouched (S8).
- The `never fabricated` clause stays binding — degraded receipts and hand-written stubs remain invalid (S9).
- The recall eval never edits the shipped review skill (S4).
- The folded slices' own non-goals are inherited wholesale (the issue's re-agrupación paragraph).
- #1002's slice A gates are that unit's work — this unit cross-references them, never re-implements them (S6's amendment).

## Risk tier

- **Tier** — `standard` · **Task Size** — `{understood: true, contained_risk: contained, resumable_from_diff: true, ceremony: unit-doc, verification: gates}` *(pre-change verdict, empty diff — fail-closed upward; re-read at design when the touch set exists)*
- **Named high-risk item** — none — not a high-tier unit

## Future

- The #1003 capability-tiered verification harness (postponed, blocked-by #1002 + this unit's slice 8) — the unit that consumes S10 once both blockers land. Status: open (deferred, recorded 2026-12-16).

## Future cost

- The re-measure cycle's cadence becomes a standing obligation: every model-generation change re-runs the report (who it binds: the lane's release/delta step).
- The role×capability profile (S10, if adopted) binds every future `init-workspace` bootstrap to the interview slot, and every profile fallback consumer to the 402 branch.

## Applicable tests

- The crate suites beside each changed module (S9's gate branch, S10's schema, S3's trailer writer if delivered) — red-first per IR4.
- `bun scripts/local-gate.mjs` exits 0 at close (AC12).
- Research-graded slices (S4, S6, S7, S8's measurement, S1's report) are analysis + report carriers: test-impact `empty` recorded per slice, no test invented.

## Known pre-existing issues

- `setup-env --check` reports workspace-provisioning misses in this fresh worktree (schema-dist, pi-crate-modules, serena-local-override/cache, dogfooding-vehicle) — environment, not this unit; does-not-affect (provisioning before the gate runs).
- bun 1.5.0 reported behind the minimum pin by the same check while the committed pin file reads 1.4.4 (a pin-drift watch alert class) — does-not-affect authoring; the gate's own node-compat steps arbitrate.
- `ceremony tier classify` reads the branch's own diff, not the unit's — known runner defect (#1002 slice B); affects the Risk-tier section above only in that its verdict is the pre-change empty-diff one, re-read at design.

## Tasks

Landing order confirmed by the design pass (D1–D8): the audit first (it informs
the report, the A/B and the declines), then the #954 fix in its two sides, then
the shared measurement campaign, then the prose-surface slice, then the
detector, then the schema slice, then the two research-graded consumers, then
the disposition, then close-out.

- P1 — shared design pass over the nine slices: D1–D8 recorded with receipts in decisions.md, the AC section frozen with its ac-hash, the landing order confirmed
  (Implements: S1, S2, S3, S4, S5, S6, S7, S8, S9, S10)
  (validator: `rg -c "^D[0-9]" docs/features/812-review-system-fold/decisions.md` exit 0 counting 9 decision rows)
  - Relevant files: docs/features/812-review-system-fold/decisions.md, docs/features/812-review-system-fold/sources.md, docs/pre-spec/2026-12-16-812-review-system-fold.md
- P2 — slice 6 audit table: inventory every review/findings checklist row naming a mechanical property; each row names exactly one disposition — the running producer, a filed child issue, a rejection with its reason; #1002 slice A's four rows cross-referenced not duplicated (research-graded; the `test-impact` `empty` verdict recorded in Evidence)
  (Implements: S6)
  (validator: `rg -c "#1002" docs/features/812-review-system-fold/research.md` exit 0 with count ≥ 1)
  - Relevant files: docs/features/812-review-system-fold/research.md, docs/workflow/GATE_INVENTORY.md
- P3 — slice 9 consumer side: `receiptGateOutcome` reads the producer contract's declared-absence state on `missing` and answers `n/a` instead of `fail`; the degraded/stub-stays-invalid assertions in the same suite; red-first
  (Implements: S9)
  (validator: `bun test packages/agentic-workflow/test/audit-pr-receipt.test.mjs` exits 0 with the declared-absence cases green)
  - Relevant files: packages/agentic-workflow/src/audit-pr-gate/index.mjs, packages/agentic-workflow/test/audit-pr-receipt.test.mjs
- P4 — slice 9 producer side: `init-workspace` proposes the emitted handshake script (`scripts/local-gate.<ext>` writing `local-gate-result@1` via `--json <path>`) plus the `AGENTS.md` §Commands amendment, consent-gated like every install
  (Implements: S9)
  (validator: `rg -n "local-gate" skills/init-workspace/` exits 0 naming the emit and its consent gate)
  - Relevant files: skills/init-workspace/, template/
- P5 — slices 7+8 shared campaign: one harness config entry for the delegate-vs-solo grid (four prose-reading axes) and one for the adversarial-parallel grid; run the three scripts; results CSV; the ATTRIBUTION rows and dated decision records; the S8 ladder edit cites its measurement, the S7 adoption only inside tolerance
  (Implements: S7, S8)
  (validator: `ls docs/research/2026-11-28-review-on-slices-ab/results/` exit 0 shows the campaign CSV and `rg -c "ATTRIBUTION" docs/workflow/TIER_COST.md` exit 0 count ≥ 2)
  - Relevant files: docs/research/2026-11-28-review-on-slices-ab/harness/config.json, docs/research/2026-11-28-review-on-slices-ab/harness/gt.json, docs/workflow/TIER_COST.md, skills/review-change/references/ADVERSARIAL_RECOMMENDATION.md
- P6 — slice 5 batch triage: the wave condition in ISSUE_PROCESS.md's opening step reading `runner findings-corpus` (trigger: ≥2 same-class pending issues), the per-issue isolation rule, the dump-refusal; the ISSUE_WORKFLOW.md relationship row
  (Implements: S5)
  (validator: `rg -n "findings-corpus" skills/triage-issue/references/ISSUE_PROCESS.md` exit 0 naming the op as the trigger's source)
  - Relevant files: skills/triage-issue/references/ISSUE_PROCESS.md, docs/workflow/ISSUE_WORKFLOW.md
- P7 — slice 2 detector: the declared supervisory-surface list in code (self-verifying — a stale path fails), the deterministic scan emitting the mandatory typed finding itself, its red-first suite, the GATE_INVENTORY row, the IR row `materialized:`
  (Implements: S2)
  (validator: `rg -c "materialized:" AGENTS.md` exit 0 counting the judge-immunity row and the detector's suite exits 0)
  - Relevant files: packages/agentic-workflow/src/, docs/workflow/GATE_INVENTORY.md, AGENTS.md
- P8 — slice 10 schema: the `model-capability` closed vocabulary, the role×capability matrix in `ceremony-profile@1`, the 402 fallback (fall to the next profile as default, configurable via the pi package config key through the four config-policy questions), the init-workspace interview slot; all red-first
  (Implements: S10)
  (validator: `bun run test` in packages/agentic-workflow-schema exits 0 and `rg -n "model-capability" packages/agentic-workflow-schema/src/ceremony-profile.ts` exits 0)
  - Relevant files: packages/agentic-workflow-schema/src/ceremony-profile.ts, packages/pi-agentic-workflow/src/config/types.ts, packages/pi-agentic-workflow/src/config/schema.ts, skills/init-workspace/references/ENGINEERING_INTERVIEW.md, docs/workflow/CONFIG.md
- P9 — slice 4 recall eval: the corpus built from the 9 reverts + the REVIEW-FAIL records with per-row evidence citations, the eval consuming the shipped skill as a skill, per-layer scoring, the #1002 control set, the report (research-graded)
  (Implements: S4)
  (validator: `ls docs/research/` exit 0 shows the eval folder and its report names the three layers separately)
  - Relevant files: docs/research/, docs/LOGS.md
- P10 — slice 1 report subcommand: the `runner` subcommand joining telemetry rows × gate receipts × the profile's declared per-piece costs, one keep/retune/drop candidate per piece, `not-measured` honesty, the model-generation cadence, advisory-only; red-first
  (Implements: S1)
  (validator: `bun test packages/agentic-workflow/test/` exit 0 on the report's sibling suite and a run prints every ceremony piece with its verdict cell — candidate, else `not-measured`)
  - Relevant files: packages/agentic-workflow/src/, packages/agentic-workflow-schema/src/, docs/workflow/TIER_COST.md
- P11 — slice 3 disposition: the audit table's row records the chosen end state — the decline with the owner's low-priority reason when nobody consumes the surface (the issue's own words), else the trailer writer + gate mode landing red-first with the explicit `none` allowed
  (Implements: S3)
  (validator: `rg -n "commit stamp" docs/features/812-review-system-fold/research.md` exit 0 naming the disposition)
  - Relevant files: docs/features/812-review-system-fold/research.md, packages/agentic-workflow/src/
- P12 — close-out: evidence rows, progress log, review step, docs currency sweep (the roadmap row re-slugged by the emitter), release step, receipts — the lane's standard ladder
  (Implements: S1, S2, S3, S4, S5, S6, S7, S8, S9, S10)
  (validator: `bun scripts/local-gate.mjs` exits 0)
  - Relevant files: docs/features/812-review-system-fold/SPEC.md, docs/ROADMAP.md, docs/generated/

### Planning evidence

M/L unit: the ledger lives in the unit folder's `planning-evidence.md` — cut at
the plan pass (fused with design per the triage block's `Fused:` line), never
both here.

### Obligations

M/L unit: the ledger lives in the unit folder's
[`planning-obligations.md`](planning-obligations.md) — one row per normative
behaviour across the nine slices (O1–O17), the closed column shape owned by
`skills/pre-execution-review/references/LEDGERS.md` §2. Before the unit ships,
every row is `verified` (or an evidenced `n/a`).

## Triaged steps

Pasted verbatim from `runner unit-route --triage 812-review-system-fold` (2026-12-16):

```text
TRIAGE — 812-review-system-fold (feature)
Steps: research, design, plan, implement, tests, evidence, review, docs, release
Tiers: research: cheap, design: strong, plan: cheap, implement: cheap, tests: strong, evidence: strong, review: strong, docs: cheap, release: strong
Skipped: none
Budget: strong
Fused: design + plan — one investigate→orient→ask→decide pass, carriers separated (activity-fusion@1)
relay: bootstrap-needed — no packet at .agentic-workflow/relays/812-review-system-fold
relay-seam: ask (relay.seam; absent = ask) — the question stays open
relay-next: create .agentic-workflow/relays/812-review-system-fold/ (charter → docs/features/812-review-system-fold/SPEC.md) · ASK the owner: relay legs, or inline `/execute-phase 812-review-system-fold P1` · STOP for the answer · on "relay" set `State: Active` in .agentic-workflow/relays/812-review-system-fold/status.md then dispatch_relay(packet: ".agentic-workflow/relays/812-review-system-fold", leg: "1") as the final action · legs: 12 = 11 phases + 1 coherence review
```

This block is the machine's authoritative step list; the lane never re-derives
or reorders it (owner: `skills/unit-lane/SKILL.md` §Turn contract).

## Findings

OPEN rows only: a row a review persisted as fix-now work and no fold has closed
yet. A folded row leaves this table and becomes a `## Log` line. Rows are appended
by `review-change` and `triage-issue` — the writers the `review-findings` truth
class of the ownership map (`skills/pre-execution-review/references/LEDGERS.md`)
declares; this section is that ledger's collapsed carrier, never a second ledger,
and no other writer touches it.

The carrier grammar (`findings-table@1`): the OPEN rows only, appended by
`review-change` and `triage-issue`. A folded row leaves the table and becomes a
`## Log` line, so this table never grows a history column.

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

Append-only. `L1` is the request verbatim; every later line carries one kind
token from the closed set in `log-kind@1` below. A correction never edits an
earlier line: it appends.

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

- **L1** — 2026-12-16, the request, verbatim (`/unit-lane --from-issue 812` — the issue body read via the guarded route):
  ```
  feat(review): review-system fold — ceremony re-measure, judge-immunity, commit stamps, review-recall, prose-to-machine, A/B axes, risk-tier adversarial, batch triage, audit-pr declared-absence (folds #809 #813 #814 #830 #833 #836 #839 #954)
  ```
- **E1** — 2026-12-16, `runner memory probe` · exit 0 · `MEMORY PROBE — degraded` (session-ambiguity; recorded, keep working).
- **E2** — 2026-12-16, `runner unit-route 812` · exit 0 · `route: plan-from-issue`, `status: pending`, fingerprint `79096689ecc6db91e2bdaa47bd9c35ba100cfa57fec7e25f604b358815d316aa`.
- **E3** — 2026-12-16, `runner ceremony tier classify` · exit 0 · `risk-tier-verdict@1` tier `standard`, reason `the change names no path, so nothing proves it inert — fail closed upward`, `reason_kind: empty-change` (pre-change empty-diff verdict — re-read at design).
- **E4** — 2026-12-16, `runner forge-read issue 812 --comments` + `forge-read issue 809/813/814/830/833/836/839/954` · exit 0 · all nine bodies read verbatim through the guarded route (issue 812's comment thread included — the 2026-12-15 experiment input).
- **E5** — 2026-12-16, `runner setup-env --check` · exit 1 · workspace-provisioning misses in the fresh worktree (schema-dist, pi-crate-modules, serena local state, dogfooding-vehicle); `bun 1.5.0` + `rg 15.2.0` present — the required tools are available.
- **P1** — 2026-12-16 — lane opened on `feat/812-review-system-fold` (worktree `.worktrees/feat-812-review-system-fold`, clean at main's tip `5f2469a3a`); pre-spec `docs/pre-spec/2026-12-16-812-review-system-fold.md` written (Layer 0, checklist-first, design-tier questions routed to the design step); unit doc created from the template with all mandatory sections filled.
- **P2** — 2026-12-16 — triage run (`runner unit-route --triage 812-review-system-fold`, exit 0) and its block pasted verbatim into `## Triaged steps` (steps research → release, budget strong, `Fused: design + plan`, relay `bootstrap-needed` at `relay-seam: ask`); obligations ledger cut at `planning-obligations.md` (O1–O17, one row per slice's normative behaviour) — next: the fused design+plan pass (P1 of Tasks) and the relay question to the owner.
- **E6** — 2026-12-16, relay leg 1 (P2) — `runner test-impact --base HEAD` with `research.md` staged · `verdict: empty`, `changed: 1`, `executable: 0`, `suites (0)` (prose-only; the slice's research-grade verdict — no test invented).
- **E7** — 2026-12-16, relay leg 1 (P2) — `runner prose-gate-inventory` · exit 0 · `verdict: PASS` (98 gate rows; the audit points at their `gate-id`s, unchanged by this slice).
- **E8** — 2026-12-16, relay leg 1 (P2) — `runner forge-read issue 1012/1013` · exit 0 · both child issues exist with `state=open`, labels `needs-triage,feature`, bodies render backticks (no `\`` escape); the audit's two graduation child issues are real.
- **P3** — 2026-12-16 — fused design+plan pass (lane session, commit `ce56d706b`): D1–D8 recorded in `decisions.md` with ask receipts, AC section frozen (`ac-hash: 1cab85c57f483dfcbbc5d23faadf695f3f6d1325090aa3ca9c5695bc85ba388a` in the frontmatter), plan cut to 12 phases (`runner phase-lint` verdict PASS `b50bfde0d07e63fc99e4e44d9eac8560ae336974684bfa3584f87e2979c22cc7`).
- **P2 work** — 2026-12-16, relay leg 1 — slice 6 prose-to-machine audit landed at `docs/features/812-review-system-fold/research.md` (commit `fe108636d`): 99-row corpus enumerated, 35 mechanical rows audited — 11 cite an existing producer, 1 cross-referenced to #1002 A.4, 3 filed as child issues (#1012 reference-trace, #1013 diff skip-marker + placeholder scan — both carry the IR4 red-first pin), 18 rejected judgment-needed, 1 over-engineered, 1 by the file's own contract (#1002 slice A's four rows cross-referenced, not duplicated). `test-impact` `empty` (E6). Discovered files: `docs/features/812-review-system-fold/planning-obligations.md` (O9/O10 flipped to `verified`).
- **E9** — 2026-12-16, relay leg 2 (P3) — `bun test packages/agentic-workflow/test/audit-pr-receipt.test.mjs` · exit 0 · 41 pass / 0 fail, the three new declared-absence cases green (`a declared gate absence on a missing receipt answers n/a, never a blocker`, `declaredGateAbsence reads a gate-ran mark with no manifest slot that names the absence`, `an n/a gate-receipt outcome does not block a MERGE-READY verdict`); the red run was observed first on the missing `declaredGateAbsence` export (red commit `4346c0ac3`).
- **E10** — 2026-12-16, relay leg 2 (P3) — `runner audit-pr-gate evaluate --unit 42-demo --gates-json …` on a throwaway tree: with the absent `G` mark (no `manifest <sha>` slot, naming "no handshake gate declared") the `gate-receipt` gate answers `outcome: n/a` and the verdict is MERGE-READY; without the mark a `missing` receipt still answers `fail: missing` and BLOCKED (exit 2).
- **P3 work** — 2026-12-16, relay leg 2 — slice 9 consumer side landed (commits `4346c0ac3` red, `139e0907c` green): `declaredGateAbsence({root, unit})` reads the governing unit doc's `## Log` `G` entries and returns `{unit, phase}` only for a mark with no `manifest <sha>` slot that names the absence; `receiptGateOutcome(result, {absence})` turns a `missing` judge answer into `{outcome: "n/a", reason: "no handshake gate declared (absence recorded at <unit>/<phase>)"}` (never a fabricated receipt — `stale-manifest`/`invalid`/`degraded` stay `fail`); `gateReport` admits `n/a` and `auditVerdict` stops blocking on it; `gateReceiptGate({root, unit})` and the CLI `--unit` thread the unit through. Docs currency: `skills/audit-pr/SKILL.md` + `references/01_MERGE_GATES.md` + `packages/agentic-workflow/README.md` state the `n/a` branch (the unconditional `missing → BLOCKER` route retired, IR6); `docs/workflow/SKILL_CONTEXT_BUDGETS.json` re-based for the audit-pr main (4154 est / 285 lines) and both routes (13739 est / 819 lines) with the growth source named. Discovered files: `docs/ROADMAP.md` + `docs/generated/units.md` (emitter re-synced the 812 row summary). O13 flipped to `verified` (its suite asserts the absence path and the still-invalid degraded/stub path).
- **E11** — 2026-12-16, relay leg 3 (P4) — `runner test-impact --base HEAD` on the P4 staged tree · verdict `targeted`, `changed: 4`, `executable: 1`, 6 suites from path (`check-skill-context`, `promise-coherence`, `shared-doc-merge`, `skill-parity`, `guide-split`, plus the tool-choice corpus fixture) — the JSON budget manifest is the one executable path, so this is not an `empty` verdict; the prose-only edit invents no suite.
- **E12** — 2026-12-16, relay leg 3 (P4) — the 6-suite impact set · exit 0 · `check-skill-context` 1 pass · `promise-coherence` 44 pass · `shared-doc-merge` 18 pass · `skill-parity` 8 pass · `guide-split` 17 pass · `gate-producer-drift` 13 pass (re-run beside the guide's gate-receipt line); `skill-lint` verdict PASS (0 findings); `docs-generate --check` PASS; `skill-context` + `--routes` PASS after the re-base; `phase-lint` PASS (`b50bfde0…`); `unit-doc validate` ok; `verify` names only the P5–P12 planned obligations.
- **P4 work** — 2026-12-16, relay leg 3 — slice 9 producer side landed (commit `d93845195`): `skills/init-workspace/references/BOOTSTRAP_WRITE.md` gains step 17 — the consent-gated offer to emit `scripts/local-gate.<ext>` speaking the `--json <path>` handshake (`local-gate-result@1`) and amend the guide's `gate receipt` line in §Commands, a no keeping the recorded absence `gate receipt | none`, an existing owner script never overwritten (report step renumbered to 18) — `UPGRADE.md` step 6 gains the additive counterpart, and `SKILL.md` §Guardrails gains the consent-gated bullet; the six-field producer rule stays owned by `LEDGERS.md` §The producer (never restated). Docs currency: `docs/workflow/SKILL_CONTEXT_BUDGETS.json` re-based for init-workspace main (8116 est / 516 lines) and references (BOOTSTRAP_WRITE.md 5974 est / 332 lines) with the growth source named.
- **E13** — 2026-12-16, relay leg 4 (P5) — the campaign grids over the 2026-11-28 GT units · exit 0 · 32 calls via `docs/research/2026-11-28-review-on-slices-ab/harness/campaign.mjs` (`campaign.json` grids, `out-campaign/` 32 raw records, CSV `results/campaign-2026-12-16.csv`): S7 delegate (cheap unlimited, 4 prose axes) vs solo (strong, full): U1 delegate best 2/8 GT ids vs solo 7–8/8, U2 delegate 0–2/9 vs solo 6–7/9 — delta −5 to −7 ids (far outside the ±1-id tolerance); S8 N=1 vs N=2-union: U1 glm 8 vs 8, U1 deepseek 7 vs 7, U2 deepseek 7 vs 7, U2 glm 6 vs 6 — no recall lift at ~2× tokens.
- **E14** — 2026-12-16, relay leg 4 (P5) — gates after the edit: `skill-context` PASS 39 skills; `skill-context --routes` PASS 14 routes; `docs-generate --check` PASS; `skill-lint` PASS 0 findings; `phase-lint` PASS (`b50bfde0…`); `unit-doc validate` ok; `tier-cost read --ledger docs/workflow/TIER_COST.md` exit 0 (the Attribution bullets leave the sample table the reader owns); the 6-suite test-impact set green after `bun run bundle:skills` in the pi package (88 pass 0 fail: check-skill-context, promise-coherence, shared-doc-merge, skill-parity, guide-split); doc-discipline 39 pass; tier-cost 34 pass; inviolable-rules 49 pass.
- **P5 work** — 2026-12-16, relay leg 4 — slices 7+8 shared campaign landed at commit `42ded21d1`: `docs/research/2026-11-28-review-on-slices-ab/harness/campaign.json` (the four grid job classes: `mono-delegate`, `mono-solo`, `parallel-n1`, `parallel-n2` + `union_runs`) and `campaign.mjs` (contexts → run → score, the axis-restricted delegate prompt with the strict-JSON contract, the union of the two parallel reviewers); `results/campaign-2026-12-16.csv` (37 rows); the campaign report `docs/research/2026-12-16-review-campaign.md`; two ATTRIBUTION rows in `docs/workflow/TIER_COST.md` §Attribution (S7 non-adoption recorded; S8 flip NOT measured in — N=2 unioned produced no recall lift, so the default stays opt-in); the S8 ladder edit `skills/review-change/references/ADVERSARIAL_RECOMMENDATION.md` (the risk-tier-verdict binding box + the measure-first paragraph citing the campaign); D9–D11 in `decisions.md`; `docs/workflow/SKILL_CONTEXT_BUDGETS.json` re-based for the review-change routes (default-backend/web 25468 est / 1730 lines → 28015/1903, growth source named, re-basis #19); O11/O12 flipped to `verified`.
- **E15** — 2026-12-16, relay leg 5 (P6) — `bun test tests/triage-rescope.test.mjs` · exit 0 · 24 pass / 0 fail, the four new S5 cases green (`the wave condition reads the findings-corpus census, not feel` · `a failed verification never poisons the batch` · `a dump covering several issues stays refused` · `batch triage stays distinct from the batch-scheduler planner`); the red run was observed first on the pre-change bytes (20 pass / 4 fail, red commit `f95acf422`).
- **E16** — 2026-12-16, relay leg 5 (P6) — `runner findings-corpus --min-recurrence 2` · exit 0 · repeat-classes 7, findings 1215, units 384 — the census the wave condition reads (its repeat-class rows are the same-class pending issues' machine data).
- **E17** — 2026-12-16, relay leg 5 (P6) — gates after the edit: `runner test-impact --base HEAD` on the staged tree · verdict `targeted`, `changed: 3`, `executable: 1`, 6 suites from path (check-skill-context, promise-coherence, shared-doc-merge, skill-parity, guide-split + the tool-choice corpus fixture); the 5-suite set green after `bun run bundle:skills` in the pi package (88 pass 0 fail); `skill-context` PASS 39 skills (after the re-base); `skill-context --routes` PASS 14 routes; `skill-context --documents` PASS 9 documents; `docs-generate --check` PASS; `skill-lint` PASS 0 findings; `restatement-sweep` PASS 0 findings; `phase-lint docs/features/812-review-system-fold/SPEC.md` PASS (`b50bfde0…`); `unit-doc 812-review-system-fold validate` ok; `delivery-conditions.test.mjs` 32 pass; `inviolable-rules` 18 pass; `secret-scan` 54 pass; `workflow-docs-index` 5 pass.
- **P6 work** — 2026-12-16, relay leg 5 — slice 5 batch triage landed at commit `e645e6733` (red commit `f95acf422`): `skills/triage-issue/references/ISSUE_PROCESS.md` step 2 gains the **Wave check** — batched by default at **at least two** same-class pending issues, census read from `runner findings-corpus`'s repeat-class rows (never from feel), a **cost policy** with a stated trigger not a format change, **per-issue isolation** (one failed verification never poisons the batch's other blocks), the **dump-classification** refusal, and the batch-scheduler distinction (D8: skill prose, no new runner op); `docs/workflow/ISSUE_WORKFLOW.md` gains the relationship row pointing at the owner (never restating it) and the batch-scheduling distinction; `docs/workflow/SKILL_CONTEXT_BUDGETS.json` re-bases triage-issue's reference ceilings (ceil(6166 x 1.10) = 6783 / ceil(369 x 1.10) = 406) with the growth source named; O7/O8 flipped to `verified`. A path-protection justification row for `tests/triage-rescope.test.mjs` landed in `decisions.md` first (the suite is protected — the four cases are additions, no existing assertion relaxed).
- **E18** — 2026-12-17, relay leg 6 (P7, restarted) — `bun test packages/agentic-workflow/test/self-supervising-diff.test.mjs` · exit 0 · 12 pass / 0 fail: the live-tree surface list resolves (every declared path exists, every glob matches a file), a diff touching nothing on the list stays clean, a declared surface emits the mandatory typed finding once per changed file, a stale path fails `stale-surface` and an empty glob `empty-glob`, the block is byte-stable and the JSON envelope carries the same rows, the CLI answers 0/1/2 and `--base` matches `--diff` on the same range; the red run was observed first on the missing module (red commit `d5ee9114a`).
- **E19** — 2026-12-17, relay leg 6 (P7, restarted) — `runner test-impact --base 5b874bb44` on the P7 tree · verdict `targeted`, `changed: 14`, `executable: 6`, 13 suites (`vocabulary-parity`, `adversarial-verdict`, `check-skill-context`, `cli.seam`, `promise-coherence`, `runner.extensions`, `shared-doc-merge`, `single-repo-leaks`, `test-budget`, `skill-parity`, `cli-coverage`, `guide-split` + the tool-choice corpus fixture) — all green after `bun run bundle:skills` in the pi package (skill-parity 8 pass); `prose-gate-inventory` PASS (the `self-supervising-diff` row's token resolves in its sibling suite after the assertion names the emit line); `skill-context` PASS 39 skills · `--routes` PASS 14 routes · `--documents` PASS 9 documents; `inviolable-rules` 15 rows · 1 home PASS; `red-first` PASS 44 pairs; `docs-generate --check` PASS; `restatement-sweep` PASS 0 findings; `skill-lint` PASS 0 findings; `phase-lint` PASS (`b50bfde0…`); `unit-doc validate` ok; `secret-scan` 54 pass (the 5 s per-test budget times the whole-tree scan out under load — 54 pass at the gate's own timeout). Pre-existing debts unchanged: `version-parity --content` FAILs on `shipped-content-version` (the `.changeset` owed at P12), the `ceremony-re-measure` roadmap slug mismatch (emitter re-slug at P12).
- **E20** — 2026-12-17, relay leg 7 (P8) — `bun run test` in `packages/agentic-workflow-schema` · exit 0 · 1233 pass / 0 fail (67 files), the new `model-capability` suite and the extended `ceremony-profile` suite green: the closed `MODEL_CAPABILITIES` vocabulary (`floor`, `mid`, `frontier`) and `MODEL_CAPABILITY_ROLE_FLOORS` (`executor: floor`, `reviewer: mid`) are published, the role×capability keys parse (`model-capability`, `executor-capability`, `reviewer-capability`), an unknown class is a typed `unknown-capability` refusal and an empty list `empty-capability`, an unknown class keeps the full ceremony (fail-closed), and the matrix round-trips through `serializeCeremonyProfile`; the red run was observed first on the missing `MODEL_CAPABILITIES` export (red commit — the new suite landed observed failing before its implementation).
- **E21** — 2026-12-17, relay leg 7 (P8) — `bun run test` in `packages/pi-agentic-workflow` · exit 0 · 1365 pass / 0 fail (112 files), the new `profile-credit-limit` suite green: `PROFILE_FALLBACK_ON_CREDIT_LIMIT` (`fall-to-next` default, `stop`) is published, the schema accepts `profileFallback.onCreditLimit` and refuses an unknown value, a 402 `model_credit_limit_reached` mid-turn falls to the next profile in the chain and re-sends under it, `stop` keeps the run fatal with the model put back, and a 402 with no next candidate stops with the credit-limit message; the red run was observed first on the missing `PROFILE_FALLBACK_ON_CREDIT_LIMIT` export. `config-extension` descriptor byte-parity re-satisfied (`agentic-workflow.config.json` re-pinned); `runner-subcommands.generated.ts` regenerated (83 names, the P7 `self-supervising-diff` leaf the P7 leg had not regenerated).
- **E22** — 2026-12-17, relay leg 7 (P8) — `bun test packages/agentic-workflow/test/ceremony-profile.test.mjs` · exit 0 · 13 pass / 0 fail, the `model-capability` router cases green: an unknown class fails closed (full ceremony, exit 0), a class below an explicit `executor-capability` list discards the executor-role steps with receipts, a class below the reviewer floor declines the reviewer-role review passes while the review step stays, and a malformed capability key fails closed (exit 2, `unknown-capability`); `bun test test/charter.test.mjs` 37 pass (the `CAP-01` interview row: 21 bank rows, the new `Model capability` template slot passes `charter check`), `bun test test/review-loop-discipline.test.mjs` exit 0 (the raw template prints 26 charter slots). `runner test-impact --base HEAD` verdict `targeted`, changed 24, executable 19, 23 suites — all green (schema 1233, crate affected sets, pi 1365).
- **P8 work** — 2026-12-17, relay leg 7 — slice 10 capability-keyed ceremony profiles landed at commit `6091eabc3`: the `model-capability` closed vocabulary (`MODEL_CAPABILITIES` = `floor | mid | frontier`, `MODEL_CAPABILITY_ROLE_FLOORS` = `{executor: floor, reviewer: mid}`) and the `ceremony-profile@1` role×capability matrix keys (`model-capability`, `executor-capability`, `reviewer-capability`) in the schema package (`src/ceremony-profile.ts`), with two new typed refusals (`unknown-capability`, `empty-capability`); the crate's `.mjs` mirror (`src/runner/ceremony-profile.mjs`, `capabilityRank`/`capabilityRoles`) and the router (`src/runner/unit-route.mjs`) honour a declared class below a role floor (the catalogue's `rolePieces` map, fail-closed: an unknown class keeps the full ceremony); the pi package gains `profileFallback.onCreditLimit` (`fall-to-next` default, `stop` configurable — the D3 answer; the 402 credits fallback rides `profileFallback` via `src/routing/dispatch.ts`); the `init-workspace` interview slot `CAP-01` (lands in the new `Model capability` charter slot) and the template guide slot. Budget pins: `AGENTS.md` `--documents` unchanged (854/257/597/19090), `skill-context` 39 skills PASS; `normative-drift` 24 pass, `prose-gate-inventory` PASS, `restatement-sweep` PASS, `docs-generate --check` PASS, `phase-lint` PASS. Pre-existing debts unchanged: `version-parity-gate --content` names the three packages (`agentic-workflow`, `agentic-workflow-schema`, `pi-agentic-workflow`) as `shipped-content-version` (the `.changeset` owed at P12 — the schema package joins the two recorded earlier), the `ceremony-re-measure` roadmap slug mismatch (emitter re-slug at P12). O14/O15 flipped to `verified`.

- **E23** — 2026-12-17, relay leg 8 (P9) — `docs/research/2026-12-16-review-recall-eval/harness/recall.mjs contexts` · exit 0 · 11 replay contexts rendered from `corpus.json` (4 replayable reverts + 7 REVIEW-FAIL units, each from its own commit boundary), the reading order read verbatim from `skills/review-change/SKILL.md` §Progressive loading.
- **E24** — 2026-12-17, relay leg 8 (P9) — `bun docs/research/2026-12-16-review-recall-eval/harness/recall.mjs run --layer raw|post-verify|final` · 3 layers × 22 calls = 66 nan chat-completions calls · raw 20/22 key hits (137 findings, 748,285 tokens) · post-verify 21/22 (139 findings, 751,971) · final 21/22 (140 findings, 744,986); one parse error per layer (REV-7 glm5.3-flash — a raw-JSON unescaped escape), recorded not hidden.
- **E25** — 2026-12-17, relay leg 8 (P9) — `runner test-impact --base HEAD` on the staged slice · verdict `empty` (prose + research harness only — the research-graded verdict, no test invented); `bun test tests/domain-separation.test.mjs` 6 pass, `tests/guide-split.test.mjs` 17 pass, `tests/corpus-delta-check.test.mjs` 43 pass.
- **E26** — 2026-12-17, relay leg 9 (P10) — `bun test packages/agentic-workflow/test/ceremony-re-measure.test.mjs` · exit 0 · 11 pass / 0 fail: the report publishes `ceremony-re-measure@1` + the three verdict candidates, every published ceremony piece answers one verdict cell (a candidate or `not-measured`, never omitted), a piece the telemetry cannot measure answers `not-measured`, an absent ceremony profile reads full ceremony, the cadence is keyed to the model generation (a changed generation `due`, the same `current`), the report decides nothing (`advisory_only`), a no-source project is refused by name (exit 2), a missing guide is refused by name, and both the `--json` envelope and the fixed block carry every piece with its verdict cell; the red run was observed first on the missing module (red commit `9644eb715`).
- **E27** — 2026-12-17, relay leg 9 (P10) — `bun packages/agentic-workflow/bin/agentic-workflow.mjs ceremony-re-measure` on the live tree · exit 0 · `ceremony-re-measure — 5 piece(s) · no model measured · cadence due` — the five `CEREMONY_PROFILE_PIECES` rows each print `not-measured` (this repo's guide declares no `ceremony-profile@1` block; its `tier-cost@2` ledger parses to zero sample rows via the shipped `telemetry query` reader — a pre-existing reader property, not invented around); the validator's line `a run prints every ceremony piece with its verdict cell — candidate, else not-measured` holds.
- **E28** — 2026-12-17, relay leg 9 (P10) — the impact set after the landing: `runner test-impact --base HEAD` · verdict `targeted` (9 changed, 6 executable, 363 suites from path — the whole tree via the docs/pi leaf) · the 6-suite targeted set green except one pre-existing two-file-process coupling (`runner.extensions.test.mjs` `with extensions off … byte-identical` fails on HEAD under the same two-file invocation, confirmed by stash); `runner.dispatch.test.mjs` 7 pass (the new row added to its closed table pin), `cli.help.test.mjs` 25 pass, `ceremony-profile.test.mjs` 13 pass, `telemetry-query`/`telemetry-grammar` 28 pass, pi `bun run test` 1365 pass / 0 fail + `RUNNER-SUBCOMMANDS — pass: 84 names`, schema `bun run test` 1233 pass / 0 fail; `skill-context` 39 PASS · `--routes` 14 PASS · `docs-generate --check` PASS · `prose-gate-inventory` 100 rows PASS (the `ceremony-re-measure` row resolves) · `restatement-sweep` 0 findings · `inviolable-rules` 15 rows · `red-first` 44 pairs PASS · `test-obligation-tags` 77 suites PASS · `phase-lint` PASS (`b50bfde0…`) · `normative-drift` 24 pass · `doc-discipline` 21 pass · `findings-corpus` 18 pass. Pre-existing debts unchanged: `version-parity --content` shipped-content-version FAIL (the `.changeset` owed at P12), the `ceremony-re-measure` roadmap slug mismatch (emitter re-slug at P12).
- **E29** — 2026-12-17, relay leg 10 (P11) — the no-consumer evidence for slice 3's decline: five bounded greps (`how-verified` · `verification stamp` · `commit-stamp` · `commit stamp` · `verified-by trailer`) over `skills/`, `template/`, `packages/`, `scripts/`, `docs/workflow/`, `docs/architecture/` · exit 1 (no match) · 0 files each — nothing in the tree consumes a per-commit verification trailer; the merge-time proof stays `gate-receipt@1` (`gate-receipt run|verify`) plus `audit-pr`'s SHA-bound comment, and `rg -n "stamp|how.*verif" packages/*/src/` hits only the unrelated `worktree-session` stamp, `doc-provenance` and `coverage-gap` stamped-assumption grammars.
- **E30** — 2026-12-17, relay leg 11 (P12) — the changeset debt closed: `bun scripts/changeset-create.mjs --level minor --name 812-review-system-fold` → `.changeset/812-review-system-fold.md` declaring the three shipped packages + the five skills (`audit-pr`, `init-workspace`, `review-change`, `runner-contract`, `triage-issue`) at minor; `bun scripts/lint-changeset.mjs` → `ok 812-review-system-fold.md`; `bun scripts/version-parity-gate.mjs --content` → `VERDICT: PASS` (each of the three shipped packages on the changeset route, `changeset-intent`); `bun scripts/release.mjs plan` → train version `5.1.0` (minor), plan only — nothing written.
- **E31** — 2026-12-17, relay leg 11 (P12) — the roadmap slug debt closed: `runner roadmap read docs/ROADMAP.md --nn 812 --json` (revision `812f2034…`) → `runner roadmap docs/ROADMAP.md rowUpsert '{…slug:"`review-system-fold`"…}' --expect 812f2034…` → `EDIT roadmap.rowUpsert … Receipt: pass · Before: 812f2034 · After: 8e3175f0`; `runner roadmap-settle` → `verdict: PASS` (378 unit docs, 0 violations); `runner docs-generate --check` → `verdict: PASS` (`Files: 3 checked · 0 missing · 0 stale · 0 orphaned` · `Roadmap: docs/ROADMAP.md — unchanged`).
- **E32** — 2026-12-17, relay leg 11 (P12) — the two root-suite reds the close-out gate surfaced, repaired at their owners: (a) `tests/git-config-writes.test.mjs` named three lines in `packages/agentic-workflow/test/self-supervising-diff.test.mjs` (`git config user.name|user.email|commit.gpgsign`) → the P7 suite now passes the identity and signing settings per invocation (`git -c user.name=… -c user.email=… -c commit.gpgsign=false commit`); `bun scripts/git-config-writes.mjs --root .` → `PASS` (471 carriers, 0 findings), suite 12 pass; (b) `tests/reading-coverage.test.mjs` named the slice-4/7/8 research files unrowed → `docs/fix/646-docs-skills-reconciliation/second-read.md` gains three `# excluded:` directives for the harness raw-run dirs (`out-campaign/`, `out-recall/` — data, not read surfaces) plus rows for the five prose/json files (`docs/pre-spec/2026-12-16-…`, `campaign.json`, `2026-12-16-review-campaign.md`, `recall corpus.json`, `recall report.md`); `bun scripts/reading-coverage.mjs --repo .` → `covered` (315 in scope, 0 findings), suite 16 pass (with `git-config-writes`).
- **E34** — 2026-12-17, relay leg 12 — `runner dimension-regression --base 5f2469a3aa1405c3dac671e20aadebc0ca129146` on the push range: the range touches 3 review surfaces (`docs/workflow/GATE_INVENTORY.md`, `skills/review-change/references/REVIEW_PROCESS.md`, `skills/review-change/references/ADVERSARIAL_RECOMMENDATION.md`); the dimension set is unchanged at 22 on both sides. The first run refused `missing-reverification-evidence`; after this line the gate runs `verdict | clean` with this doc as the evidence carrier. The three edits are additive and drop no review dimension.
- **G1** — 2026-12-17, relay leg 11 (P12) — `bun packages/agentic-workflow/bin/agentic-workflow.mjs gate-receipt run` → exit 0 · `GATE RECEIPT — wrote .agentic-workflow/gate/gate-receipt.json · verdict: pass · checks: 23 passed, 0 failed, 0 skipped`; `local-gate: PASS — 23 step(s) in 304s` (the network steps included). The receipt's manifest digest `e0fe2b39…` binds the head `8c0f736ee`.
- **P12 work** — 2026-12-17, relay leg 11 — close-out: the two carried debts closed (`.changeset/812-review-system-fold.md` E30, roadmap row 812 re-slugged by the writer E31), the three root-suite reds repaired at their owners (E32/E33), `bun scripts/local-gate.mjs` exits 0 (G1). `planning-obligations.md` rows O16/O17 remain to be flipped after the review step (O16's review sweep note, O17's G line — this line). `## Next` → the review step (REVIEW-VERDICT + the review-change receipt).
- **R1** — 2026-12-17, relay leg 11 (P12) — review at HEAD `8c0f736ee`:

```text
REVIEW-VERDICT: PASS
- Findings: 0 material, 3 report-notes
- Evidence reproduced: yes
- AC integrity: unchanged from triage
```

  - Evidence reproduced (detail): every E row re-run at HEAD 8c0f736ee — the
    ceremony-re-measure run prints all 5 pieces (AC2), `rg judge-immunity
    AGENTS.md` → one IR15 row `materialized: self-supervising-diff` (AC3), the
    audit table's decline row `#813 … declined` (AC4), the recall eval folder
    + report (AC5), `findings-corpus` named in ISSUE_PROCESS.md (AC6), `#1002`
    cross-referenced 12× not duplicated (AC7), the campaign CSV + 2 ATTRIBUTION
    rows (AC8), the ladder's 2612.02313 measure-first paragraph (AC9),
    `declaredGateAbsence` + the n/a branch (AC10), `MODEL_CAPABILITIES` +
    `onCreditLimit` (AC11), `bun scripts/local-gate.mjs` exits 0 (AC12/G1);
    `unit-doc validate` ok; `phase-lint` PASS; `roadmap-settle` PASS;
    `docs-generate --check` PASS.
  - AC integrity (detail): `## Acceptance criteria` sha256
    `1cab85c57f483dfcbbc5d23faadf695f3f6d1325090aa3ca9c5695bc85ba388a` re-derived at
    HEAD 8c0f736ee with the owner reader `sectionText` — identical to the
    `ac-hash:` frozen at P3; no AC changed once implementation began.
  - Non-goals sweep (O16): inherited non-goals hold — no new telemetry ledger
    (only the existing `telemetry/` modules), the re-measure report is
    advisory-only (`advisory_only: true`), the recall eval touched no
    `skills/review-change/SKILL.md` byte, the ADVERSARIAL_RECOMMENDATION edit
    is purely additive (+15, 0 removed — N>3-not-recommended and ≥1-inclusion
    untouched), `degraded`/`invalid`/`stale-manifest` still `fail` (never
    fabricated), #1002 slice A cross-referenced not re-implemented.
  - Report-notes (class `workflow`, report-only): (a) the `git-config-writes`
    and `reading-coverage` suites broke on the slice-4/7/8 files at the first
    P12 gate run and were repaired at their owners (E32) — the repairs are
    recorded, not hidden; (b) the unit-974 AC-NG pin's bare `CAP` filter
    collided with the sanctioned `MODEL_CAPABILITY*` exports (E33, narrowed
    filter + justification row); (c) the shipped `telemetry query` reads this
    repo's `TIER_COST.md` as zero sample rows (the `tier-cost-compare@1` block
    precedes the samples table) — the re-measure report is honest about it
    (`not-measured`).
- **R2** — 2026-12-17, relay leg 12 — the relay's fresh-context final coherence review, at HEAD `475b1cd6d`:

```text
REVIEW-VERDICT: PASS
- Findings: 0 material, 2 report-notes
- Evidence reproduced: yes
- AC integrity: unchanged from triage
```

  - What the review did: re-derived the AC section hash with the owner reader
    (`sectionText`, 4037 chars) → `1cab85c5…`, identical to the `ac-hash:`
    frozen at P3; walked AC1–AC12 against the tree — D1–D8 receipts in
    `decisions.md` (AC1), `ceremony-re-measure` prints all 5 pieces with
    verdict cells and `advisory: only` (AC2), one `IR15-judge-immunity` row
    `materialized: self-supervising-diff` (AC3), the `#813 … declined`
    audit-table row with its zero-consumer evidence (AC4), the recall eval
    folder + report (AC5), the ISSUE_PROCESS.md Wave check (AC6), the audit
    table with 12 `#1002` cross-references (AC7), the campaign report + CSV
    (AC8), the 2612.02313 measure-first ladder paragraph (AC9),
    `declaredGateAbsence` (AC10), `MODEL_CAPABILITIES` + `onCreditLimit`
    (AC11); `unit-doc validate` ok, `phase-lint` PASS (`b50bfde0…`, all 12
    phases), `roadmap-settle` PASS, `docs-generate --check` PASS.
  - **Correction made during the review (the one material gap I found and
    fixed):** re-running the gate at leg-12 HEAD surfaced
    `corpus-delta-check` FAIL — the R1 review-mark line landed in `10399df08`
    *after* the gate receipt had been bound to `8c0f736ee`, so the scanner
    measured `reviewMarks 237` against a carrier accounting for `236`. The
    R1 verdict was an undeclared corpus delta. Declared
    `.agentic-workflow/corpus-deltas/deltas/20261217-812-review-system-fold-review-1.json`
    (`event: review`, `8c0f736ee… → 10399df08…`, `findings: 0`, `reviewMarks: 1`)
    → `corpus-delta-check --check` PASS (`expectation 1215/237 = measured
    1215/237`, 643 commits swept, 29 off-lineage reported). The stale receipt
    was then re-bound: `gate-receipt run` → `verdict: pass · checks: 23
    passed, 0 failed, 0 skipped` at HEAD `475b1cd6d`, `gate-receipt verify` →
    `status: current · verdict: pass` (G2 below).
  - Evidence reproduced: yes — each AC command re-run at HEAD `475b1cd6d`,
    including `bun scripts/local-gate.mjs` → `PASS — 23 step(s)` and the
    listed validators.
  - Non-goals sweep (O16): inherited non-goals hold — no new telemetry ledger,
    the report stays advisory-only, the recall eval touched no
    `skills/review-change/SKILL.md` byte, the ADVERSARIAL_RECOMMENDATION edit
    is additive, `degraded`/`invalid`/`stale-manifest` still `fail`, #1002
    slice A cross-referenced not re-implemented.
  - Report-notes (class `workflow`, report-only): (a) E30's wording read
    "the four packages + the four skills" while the changeset lists three
    packages + five skills — corrected to "the three shipped packages + the
    five skills" (prose only, no count change); (b) the release step (PR open
    + review-receipt post) remains the owner/PR stage — no PR exists yet on
    this branch, so the review-change receipt is not emitted here.
- **G2** — 2026-12-17, relay leg 12 — `bun packages/agentic-workflow/bin/agentic-workflow.mjs gate-receipt run` → exit 0 · `verdict: pass · checks: 23 passed, 0 failed, 0 skipped`; `gate-receipt verify` → `status: current · verdict: pass`; `local-gate: PASS — 23 step(s) in 307s`. The receipt binds HEAD `475b1cd6d`, manifest digest `fa74a2a2…`.
- **P11 work** — 2026-12-17, relay leg 10 — slice 3 (commit verification stamps, #813) DECLINED in the audit table per the plan's own disposition route: `docs/features/812-review-system-fold/research.md` gains `## Slice 3 disposition — commit verification stamps (P11, 2026-12-17)` (the disposition row with its existing-producer column, the owner's low-priority verdict on record from issue #813's "could be declined without controversy if nobody consumes it", and the zero-consumer grep evidence E29); no trailer writer, no off/observe/enforce gate, no suite lands (IR4's red-first pin binds them the day telemetry asks — nothing does today). `planning-obligations.md` row O4 flips to `verified` (the decline row exists). Docs: the roadmap row 813 keeps its `idea` status and its own summary (the decline lives in this unit's audit table, never re-written into another unit's row). `## Next` → P12 (close-out).
- **P10 work** — 2026-12-17, relay leg 9 — slice 1 re-measure report landed at commit `9833f451e` (`packages/agentic-workflow/src/ceremony-re-measure/index.mjs`, red commit `9644eb715`): the `ceremony-re-measure` runner subcommand joining the telemetry rows (`readTelemetry` — TIER_COST ledger or session JSONL), the `gate-receipt@1` machine receipt (`.agentic-workflow/gate/gate-receipt.json`) and the guide's declared `ceremony-profile@1` per-piece costs (read through the shared `readCeremonyProfile`); one `keep`/`retune`/`drop` candidate per ceremony piece or `not-measured`, the cadence keyed to the model generation (`--previous` reads the previous run's envelope), advisory-only (`advisory_only`, no owner verdict), a no-source project refused by name (exit 2) and a missing guide refused by name. Registered in the runner dispatch table + help registry (81→82 names → the pi leaf regenerated at 84 with the pre-existing extension); the crate README usage line + table row, the `RUNNER.md` row and the `GATE_INVENTORY` row added. O1/O2 flipped to `verified`. `## Next` → P11 (slice 3 disposition).

## Next

→ Next: /review-change 812-review-system-fold — the review step (per `skills/unit-lane/references/REVIEW.md`: re-run the evidence rows, compare the AC-hash, write the REVIEW-VERDICT into this doc, then emit the SHA-bound receipt with `runner review-receipt emit`) · docs currency sweep done (the `ceremony-re-measure` roadmap row re-slugged to `review-system-fold` by the writer, E31; `.changeset` landed E30) · the gate passes (G1) · the release step is the PR open.

## References

- Issue #812 (the fold carrier, its slices and the 2026-12-15 experiment comment) — https://github.com/gtrabanco/agentic-workflow/issues/812
- Folded slices: #809, #813, #814, #830, #833, #836, #839, #954 (closed into this unit; their bodies live in their own issue history)
- Related (soft): #1002 (slice A cross-referenced by S6, not duplicated; its seeded contrast pair is S4's control set), #1003 (S10 is its hard blocker), #855 (kept separate — the recorded no-merge decision), #748 (S2 sequences after its state is resolved), #991 (S9's in-flight exit contract — slice A.1 soft-order), #63 / #436 (the profileFallback mechanism and ceremony-profile@1 S10 extends)
- Roadmap: `docs/ROADMAP.md` row 812 (slug `review-system-fold` — the writer re-slugged it at the docs step, E31)
- Pre-spec: `docs/pre-spec/2026-12-16-812-review-system-fold.md`
- Prior fold precedents: `docs/pre-spec/2026-12-15-974-review-loop-bounds-fold.md`, `docs/pre-spec/2026-12-14-976-telemetry-corpus-fold.md` (the lane-collision/reversibility table shape)
