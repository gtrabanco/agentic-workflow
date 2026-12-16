---
# Uncomment and set the keys the unit needs; until type/scope are set, the readers fall back to the folder
# (type) and to the requirement count (scope).
type: feature
scope: large
# ac-hash: <sha256 of the ## Acceptance criteria section — the design step writes it>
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

- P1 — shared design pass over the nine slices: price D1–D7 with receipts, batched ask through DESIGN.md (one form-turn, recommended options + why), confirm the landing order (Implements: S1–S10) (validator: `rg -n "D1" docs/features/812-review-system-fold/decisions.md` names every decision id with its resolution)
  - Relevant files: docs/pre-spec/2026-12-16-812-review-system-fold.md, skills/unit-lane/references/DESIGN.md, docs/workflow/TIER_COST.md, packages/agentic-workflow-schema/src/ceremony-profile.ts, packages/agentic-workflow/src/audit-pr-gate/index.mjs
- P2 — slice 6: the prose-to-machine audit table (research-graded; cross-reference #1002 slice A, file graduation children, record declines with reasons) (Implements: S6) (validator: the table exists naming per row the producer or the child issue; `runner test-impact --base main` → `empty` recorded in Evidence)
  - Relevant files: docs/features/812-review-system-fold/research.md, docs/workflow/GATE_INVENTORY.md
- P3 — slice 9 as D5 decides (A, B, or both): the audit-pr-gate declared-absence branch and/or the init-workspace handshake emit, each red-first with its sibling suite (Implements: S9) (validator: the new branch's suite exits 0; `bun test packages/agentic-workflow/test/audit-pr-gate*.test.mjs` exits 0)
  - Relevant files: packages/agentic-workflow/src/audit-pr-gate/index.mjs, packages/agentic-workflow/test/, skills/init-workspace/, template/
- P4 — slices 7+8 as D7 decides (shared campaign or separate): the A/B harness entries, the runs, the results CSV, the ATTRIBUTION rows, the dated flip/decline records, the S8 ladder edit behind its measurement (Implements: S7, S8) (validator: the results CSV exists at the harness's declared path; `rg -n "ATTRIBUTION" docs/workflow/TIER_COST.md` names both measurements)
  - Relevant files: docs/research/2026-11-28-review-on-slices-ab/harness/, docs/workflow/TIER_COST.md, skills/review-change/references/ADVERSARIAL_RECOMMENDATION.md
- P5 — slice 5: the batch-triage wave condition + per-issue emission grammar in ISSUE_PROCESS.md (Implements: S5) (validator: the wave condition names its machine source; the grammar block cites its owner)
  - Relevant files: /home/agent/.pi/agent/npm/node_modules/@gtrabanco/pi-agentic-workflow/skills/triage-issue/references/ISSUE_PROCESS.md → the skills/ tree's own copy, docs/workflow/ISSUE_WORKFLOW.md
- P6 — slice 2: the judge-immunity owner surface as D2 decides (one IR row, or the materialization) after #748's state is resolved (Implements: S2) (validator: `rg -n "judge-immunity" AGENTS.md` → one row naming its state and owner, or the materialization's gate exists)
  - Relevant files: AGENTS.md, docs/architecture/ARCHITECTURAL_INVARIANTS.md
- P7 — slice 10: the role×capability profile extension (schema + interview slot + 402 fallback) or the recorded dated decline (Implements: S10) (validator: `bun run test` in packages/agentic-workflow-schema exits 0; the `init-workspace` interview bank carries the slot or the decline row exists)
  - Relevant files: packages/agentic-workflow-schema/src/ceremony-profile.ts, packages/pi-agentic-workflow/src/config/types.ts, skills/init-workspace/references/ENGINEERING_INTERVIEW.md
- P8 — slice 4: the review-recall eval — corpus build from the real revert/REVIEW-FAIL records, per-layer scoring, control set, report (research-graded) (Implements: S4) (validator: the report exists; the corpus rows cite their git evidence)
  - Relevant files: docs/research/ (new harness folder), docs/LOGS.md (read-only corpus source)
- P9 — slice 1: the ceremony re-measure report at its D1 carrier — joins telemetry × gate receipts × profile costs, per-piece candidates, `not-measured` honesty, cadence note (research-graded) (Implements: S1) (validator: the report exists naming every piece with keep/retune/drop candidate or `not-measured`)
  - Relevant files: docs/workflow/TIER_COST.md (or the D1 carrier), docs/ROADMAP.md
- P10 — slice 3 disposition: delivered (trailer writer + gate mode, red-first) or declined in the audit table with the low-priority reason (Implements: S3) (validator: either the suite exits 0 or the decline row exists in the audit table)
  - Relevant files: packages/agentic-workflow/src/ (gate-receipt producer), docs/features/812-review-system-fold/research.md
- P11 — close-out: evidence rows, progress log, review step, docs currency sweep (the roadmap row re-slugged by the emitter), release step, receipts — the lane's standard ladder (Implements: S1–S10) (validator: `bun scripts/local-gate.mjs` exits 0)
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

## Next

Run the triage and paste the authoritative step list: `runner unit-route --triage 812-review-system-fold`, then the design pass (P1) through DESIGN.md's batched ask.

## References

- Issue #812 (the fold carrier, its slices and the 2026-12-15 experiment comment) — https://github.com/gtrabanco/agentic-workflow/issues/812
- Folded slices: #809, #813, #814, #830, #833, #836, #839, #954 (closed into this unit; their bodies live in their own issue history)
- Related (soft): #1002 (slice A cross-referenced by S6, not duplicated; its seeded contrast pair is S4's control set), #1003 (S10 is its hard blocker), #855 (kept separate — the recorded no-merge decision), #748 (S2 sequences after its state is resolved), #991 (S9's in-flight exit contract — slice A.1 soft-order), #63 / #436 (the profileFallback mechanism and ceremony-profile@1 S10 extends)
- Roadmap: `docs/ROADMAP.md` row 812 (slug `ceremony-re-measure` — superseded by `review-system-fold` at the docs step via the emitter)
- Pre-spec: `docs/pre-spec/2026-12-16-812-review-system-fold.md`
- Prior fold precedents: `docs/pre-spec/2026-12-15-974-review-loop-bounds-fold.md`, `docs/pre-spec/2026-12-14-976-telemetry-corpus-fold.md` (the lane-collision/reversibility table shape)
