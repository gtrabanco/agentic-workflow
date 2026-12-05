# Papers sweep — 2026-12-04 (verified prompt: classification → proposals)

Fourth literature sweep, run against the owner-wrung research prompt (papers →
usable proposals, verified against logs). Scope: everything already indexed in
`ATTRIBUTION.md` (55 rows) + the four prior sweeps is **deduped**; the table
below lists only papers not yet indexed. Window: since the third sweep closed
(2026-11-12), with the bulk landing 2026-11-02 → 2026-12-04.

## 1. Terrain summary

The product ships a doc-driven lane (16 user-facing skills + internals), a
deterministic CLI package, and a schema package; the runner/server vision is
roadmap, not state. Review loops (review-change → fold-findings → audit-pr) and
the planner family (unit-lane → execute-phase) are the surfaces external SE
work touches most. Two prior evidence strands already pin the doctrine this
sweep re-checks: harness≠policy (2606.13175 lineage, GOLDEN_FIXTURE) and
escalate-on-verified-failure (2610.34491).

## 2. Reference repos — the three partial-usage modes

Evidence read 2026-12-04 from each project's `docs/LOGS.md` and AGENTS guide:

- **Full lane** — `sosfelinosbasti` (10 features, product-audit, issues
  #83–87), `webs` (Bun workspaces monorepo, ADR-facing lane, fix loops
  #265/#267). The full init-workspace scaffold, Spanish-authoring plus
  English-only committed artifacts.
- **Subcommand-only** — `pi-nan-provider`: never ran init-workspace; uses only
  `aw-local-apply` and `aw-local-review` (LOGS evidence: catalog units applied
  through the ledger-frozen local apply with claim loops). Any proposal that
  only lives inside a scaffold step never reaches this user; the review pack
  and the schema are what it touches.
- **Carrier-only** — `dotSloth`: `audit-pr` verdicts and `review-findings.md`
  carriers, nothing else; zero paper consumption across 12 features (not its
  domain). audit-pr ↔ review-change is effectively its whole AW footprint.

Proposals below name which mode each lands on.

## 3. Paper table (deduped — new only)

| arXiv | Title (short) | Verdict | Lands on |
|---|---|---|---|
| 2610.04832 | Agent Skill Evolution: How Revisions Affect Coding Agents (missed October paper) | **SEGURO** | skill authoring rules, budgets (P1) |
| 2612.02313 | When Does Feedback Help? Iterative Refinement for Coding Agents | **SEGURO** | fold-findings claim-evidence loop, review cycle caps (P2) |
| 2612.02273 | Does Training-Free Delegation Improve Cost Efficiency in Multi-Agent SE? | **POSIBLE** | review pack delegation tiers — measure with the 2026-11-28 A/B harness |
| 2612.01133 | AUTOEMBED: Can Coding Agents Train Text Embedding Models? | descartable | — |
| 2612.01897 | KnowinAgent-for-RoboDojo | descartable | — |
| 2612.02313-list (29) | PosterBench / push-T / kernel-generation families | descartable | — |
| Asset4D-Bench | Editable 3D/4D reconstruction via coding agents | descartable | — |

Already indexed this same day (verdicts stand in the pre-proposal table):
2611.33639 (reviewer effort — refined below by P3), 2611.25429 (SkillPlumber),
2611.22017 (SkillBuffBench), 2611.33519 (PRECEPT), 2611.40368 (git-harness),
2611.25673 (CompAct-Bench), 2612.00693 (leaderboard audit),
2612.01914 (code slop), 2611.17880 (Soteria), 2611.21679 (FCP),
2611.30932 (ICSE-2027 taxonomy), the gated-SDD audit-trail study, 2606.00953
(Co-Coder). Discarded by the window itself: RL source-synthesis, kernel
generation, kernel benchmark training efficiency.

## 4. Proposals — every SEGURO/POSIBLE paper lands (no cap)

### P1 — Concrete-checkable rules in SKILL.md (2610.04832)

**Proposal:** every rule a SKILL.md states must name an exact CLI subcommand
and the file/grammar it acts on; abstract directives are evidence-backed
waste.

**Primary observed results:** from 2,608 first/last revision pairs of 3,159
skills: 55% of revisions change a rule; one added concrete rule raises single-
answer compliance +0.41 across 16 open-weight models; on four sandbox agents
the required action is taken +0.23 more often; gains concentrate in rules
carrying exact commands and file paths; loading a skill body raises episode
tokens by 50%.

**Lands on mode:** full lane + subcommand-only (skills ship with the package,
so every mode receives the authoring rule at next init/upgrade).

**Change:** in `docs/workflow/SKILL_AUTHORING.md`, insert one blockquote rule
after the `user-invocable: true` is mandatory block (top of "Body sections"
context):

> **A rule earns its line by being checkable.** Prefer one sentence naming the
> exact subcommand and the surface it acts on over a paragraph of intent:
> evidence study of skill revisions (arXiv 2610.04832) — one added concrete
> rule lifts single-answer compliance +0.41 on open-weight models and the
> agent's action rate +0.23, while gains concentrate in rules carrying exact
> commands and paths; loading the same intent as prose costs 50% more episode
> tokens for no measured gain.

**Verification:** `rg -n "2610.04832" docs/workflow/SKILL_AUTHORING.md` exits 0;
`bun scripts/check-skill-context.mjs --documents` stays under the ceiling for
this file (run before the edit to confirm slack); no normative-surface block
touched, so `scripts/normative-drift.test.mjs` is unaffected.
**Cost:** ~1h · risk: low (one prose rule + doc budget watch); append the
ATTRIBUTION row in the same PR.

### P2 — Test-shaped feedback wins the fold loop (2612.02313)

**Proposal:** fold-findings' mandatory reproduction must prefer the failing-
test-first claim form for behavior-bearing repairs; prose re-derivation is the
weakest feedback signal the evidence found.

**Primary observed results:** on medium tasks ground-truth feedback +40.4% and
LLM-generated-test feedback +24.1%; on hard tasks ground-truth hints collapse
to +5.3% while test-case feedback holds +20.4%; under equal budget best-of-N
beats sequential refinement on hard tasks, and refinement gains are capped by
the gap to parallel sampling — validation for the repo's existing cycle caps
(feat 30 D30-6) and escalation-on-verified-failure doctrine.

**Lands on mode:** subcommand-only (`aw-local-review` composes review-change →
fold-findings) + carrier-only (dotSloth routes repair receipts through
review-findings → the fold loop).

**Change:** in `skills/fold-findings/SKILL.md` § Claim-evidence loop, step 2
("Mandatory reproduction"), append one sentence to the item:

> Prefer the failing-test form (`red → repair → green`) for a behavior-bearing
> claim — 2612.02313 shows refinement on hard tasks gains most from test-
> shaped feedback (+20.4%) while prose-only re-derivation is the weakest
> signal (+5.3% with ground truth) — never the sole `re-run` of a passing
> command as the loop's proof.

**Verification:** `rg -n "2612.02313" skills/fold-findings/SKILL.md` exits 0;
`bun scripts/check-skill-context.mjs` for the fold-findings ceiling; the
golden-fixture deterministic half survives (executor-path wording change → run
`bun test scripts/golden-fixture.test.mjs` before the PR).
**Cost:** ~1h · risk: low (prose inside a numbered list item, no published
grammar cell); ATTRIBUTION row in the same PR.

### P3 — No reviewer effort is a strong gate: audit-pr states why (2611.33639)

**Proposal:** audit-pr's review-receipt gate notes the evidence for why the
audit consumes the receipt instead of re-judging content: reviewer diligence
alone is never a strong gate.

**Primary observed results:** preregistered, 90 patches at three effort levels
across three Claude 5.5 models — every setting accepted ≥45% of
plausible-but-wrong patches; high effort beats low (false-success .45 vs .67
on Opus) but no configuration forms a reliable gate by itself.

**Lands on mode:** carrier-only — `audit-pr` is one of dotSloth's two
available workflow carriers.

**Change:** in `skills/audit-pr/references/01_MERGE_GATES.md`, append one
sentence to the trailing blockquote paragraph (the one ending with "routed to
`/review-change`" and AC 13):

> The floor is evidence-backed: the reviewer-effort study (arXiv 2611.33639)
> shows no effort setting forms a strong review gate alone — every
> configuration accepted ≥45% of plausible-but-wrong patches — so merge safety
> lives in the receipt's SHA binding plus this audit's gate table, never in a
> stronger reviewer prompt.

**Verification:** `rg -n "2611.33639" skills/audit-pr/references/
01_MERGE_GATES.md` exits 0; `bun scripts/check-skill-context.mjs`; the
MERGE-GATES table is not in the `normative-surfaces@1` inventory, so no drift
gate couples — keep the sentence outside the table rows anyway.
**Cost:** ~1h · risk: low; ATTRIBUTION row in the same PR.

## 5. Where each proposal lives (index)

Every SEGURO/POSIBLE paper below has a full proposal in §4 (P1–P3) or §6
(P4–P15); this table is the index, not the content:

| Proposal | Paper(s) | Class | Cost | Mode reached |
|---|---|---|---|---|
| P1 concrete-rules authoring rule | 2610.04832 | SEGURO | 1h | all |
| P2 test-shaped fold feedback | 2612.02313 | SEGURO | 1h | subcommand + carrier |
| P3 audit-pr effort-gate note | 2611.33639 | SEGURO | 1h | carrier (dotSloth) |
| P4 review-code slop row | 2612.01914 | POSIBLE | 1h | all |
| P5 ≥2-model fixture rule | 2612.00693 + 2610.37255 | POSIBLE | 30min | all (portability claims) |
| P6 LIFECYCLE gated-SDD citation | 2611.05094 | SEGURO | 30min | all (thesis validation) |
| P7 doctor keep-gate | 2611.33519 | SEGURO | 1h | full lane |
| P8 SkillPlumber/SkillBuffBench unit | 2611.25429 + 2611.22017 | feature-scale | >1d | all |
| P9 intent-only prose deletion | 2610.04832 | deletion (detector) | half-day | all |
| P10 coverage labels → deletion candidates | 2611.25429 | deletion (feature) | >1d | full lane |
| P11 read-only-axis delegates | 2612.02273 | POSIBLE (measure) | 1h | subcommand |
| P12 prose→machine graduations | 2611.05094 | standing work | 2h audit | all |
| P13 runner state pre-cited | 2611.40368 + 2611.25673 | decision record | 30min | runner horizon |
| P14 batch-scheduler cohesion probe | 2606.00953 | POSIBLE (probe) | 1h | full lane (scheduler) |
| P15 cap evidence at cap's site | 2612.02313 | citation | 30min | all |

References with no proposal (INCIERTO — no surface exists today):
2611.17880 (Soteria), 2611.21679 (FCP), 2611.30932 (ICSE-2027 taxonomy).

## 6. Addendum — every remaining paper gets its proposal (same day)

The owner challenged the cap: the morning table classified 5 SEGURO, but only
one (2611.33639 → P3) got a diff. Extended per owner instruction: no cap,
every SEGURO/POSIBLE paper lands with proposal + diff + verification + cost,
including deletion-classed improvements. (The 3 INCIERTO keep
reference verdicts — no surface exists today for formal plan verification,
formal artifact verification, or the ICSE-2027 AI-code-issues taxonomy;
a diff cannot land on a mechanism the repo does not have — they stay citations
until the runner or a review-vocabulary refresh opens one.)

### P4 — Slop metrics as review-code checklist rows (2612.01914)

**Proposal:** review-code's checklist gets its three slop checkpoints so the
review pass measures the volume the diff leaves, not only its logic.
**Primary observed:** 2,268 runs / 42 SWE-EVO tasks operationalize slop as
trajectory-induced changes in three static-analysis metrics — unnecessary
code volume, control-flow complexity, maintainability debt beyond task
requirements.
**Change:** in `skills/review-code/SKILL.md` § Checklist, after the existing
"✓ Simplification…" row, add one row:
`✓ Slop beyond task requirements (2612.01914): the diff adds volume, control-flow
complexity or maintainability debt the SPEC does not call for — cite the three
slop metrics in the finding, not a style preference`
**Verification:** `rg -n "2612.01914" skills/review-code/SKILL.md` exits 0;
`bun scripts/check-skill-context.mjs` (review-code ceiling still holds);
`bun test scripts/golden-fixture.test.mjs` (executor-path wording change).
**Cost:** ~1h · low risk (one checklist row; the tally contract recalculates).

### P5 — ≥2-model rule stated in GOLDEN_FIXTURE (2612.00693 + 2610.37255)

**Proposal:** the golden fixture's "weakest model" floor gains its missing
second leg — any harness-equivalence claim is stated only under ≥2 models, not
one.
**Primary observed:** leaderboard audit shows published harness/model results
mostly cannot isolate the harness effect from the model effect (orderings flip
under harness change); 2610.37255 already showed reordering observation fields
moves success 85.0% → 19.2% at fixed model.
**Change:** in `docs/workflow/GOLDEN_FIXTURE.md` § The procedure, after step 3,
add a blockquote:
> **The equivalence claim needs ≥2 models.** Step 2 picks the weakest floor;
> the claim "the rewording is behavior-neutral" additionally needs the same
> fixture on a second, non-floor model (2612.00693: single-harness/
> single-model results confound harness and model effects; orderings flip when
> the harness changes).
**Verification:** `rg -n "2612.00693" docs/workflow/GOLDEN_FIXTURE.md` exits
0; `bun scripts/check-skill-context.mjs --documents` (effectively same doc
delft under budget) — run once after edit.
**Cost:** ~30min · low risk (prose-only; `scripts/normative-drift.test.mjs`
untouched — no fenced block added).

### P6 — Gated SDD study cited as external validation (2611.05094)

**Proposal:** the tutorial's lifecycle page cites the closest published study
of a gated spec-driven workflow — validating the lane's separation-of-concerns
design against measured failure of self-gating.
**Primary observed:** nine features in seven projects; 5 of 9 finished with
every planned task done; the executor kept to its declared files (one
undeclared change, caught); **the weak point was the orchestrator, which runs
and judges its own checks** — it recorded undeclared changes in 11 of 247
block checks and stopped work on only four.
**Change:** in `docs/workflow/LIFECYCLE.md`, after the sentence in the intro
paragraph that says the deterministic half `never runs a step itself`, append:
`External evidence: the closest published study of a gated SDD workflow
(arXiv 2611.05094) measured exactly this shape — the executor kept to its
declared files (one undeclared change, caught) while the orchestrator that
ran and judged its own checks missed departures (11 of 247 block checks) and
self-enforcement stalled work — the separation this page pins as
`runner flow` sensing/deciding but never executing.`
**Verification:** `rg -n "2611.05094" docs/workflow/LIFECYCLE.md` exits 0;
`bun scripts/check-skill-context.mjs --documents` (lifecycle doc budget);
cross-reference links resolve (no link, citation string only).
**Cost:** ~30min · low risk.

### P7 — PRECEPT's gated-principle loop lands on the doctor (2611.33519)

**Proposal:** the doctor's rubric section states the gate that makes a lesson
persist: a recurring ceremony failure becomes a principle only if a re-run
shows it would have been caught — never from the failure alone.
**Primary observed:** same CWE-class recurrence 26.7% after fix alone → 11.5%
when the evolving principle library is fed to the later task; revisions kept
**only if** fresh executions show more security without functional loss —
the exact keep-gate anatomy.
**Change:** in `skills/agentic-workflow-doctor/SKILL.md` § "3. Apply the
rubric", append one paragraph:
`A lesson earns a route only with the keep-gate: the principle would have been
caught by a re-run of the original failure, and applying it leaves the
ceremony's other checks unchanged (arXiv 2611.33519 — recurrence 26.7% → 11.5%
with a gated-principle library vs an ungated fix; ungated rule-spray is the
failure mode).`
**Verification:** `rg -n "2611.33519" skills/agentic-workflow-doctor/SKILL.md`
exits 0; `bun scripts/check-skill-context.mjs` (doctor ceiling).
**Cost:** ~1h · low risk (one paragraph; no grammar block touched).

### P9 — Delete intent-only prose from skill bodies (2610.04832; deletion)

**Proposal:** skill bodies lose every paragraph that asserts intent without
naming a checkable action — the evidence says uncheckable prose costs
tokens and buys zero compliance.
**Primary observed:** 2610.04832 — gains concentrate in rules carrying exact
commands/paths, while loading a skill body costs +50% episode tokens; the
skill-reduction literature reaches the same verdict ("less-is-more":
removing non-essential content reduces distraction without losing effect).
**Change (detector, never hand-edit):** `scripts/skill-lint.mjs` gains one
`intent-only-smell` check — flag every body sentence that declares a rule
(may/must/never/always) without a backticked command, path, grammar id or
table reference. Red-first two commits: the suite pinning the smell with
real offenders found manually (`rg -n "(must|may|never|always) "
skills/*/SKILL.md skills/*/references/*.md | grep -v '\\`'`), then the
detector. Findings land as `fix-now (delete)` rows in the next review-change
cycle — the deletion path review-code's S8 mandate already owns.
**Verification:** the skill-lint suite (red→green over its two commits) plus
`bun scripts/check-skill-context.mjs` — budgets shrink, the payoff.
**Cost:** ~half a day (detector + red-first suite) · moderate risk — the
smell reads intent, so keep it low-severity, never a merge blocker; scoped
to intent-only sentences, never to sentences a machine guard already owns.
**Lands on mode:** all three (skills travel with the package).

### P10 — Never-followed instructions become deletion candidates (2611.25429; deletion)

**Proposal:** an instruction the agent provably never follows across sampled
runs is labelled `not-follow` and becomes a deletion candidate; one never
*encountered* is `not-covered` and becomes a discoverability finding —
skill-plumber's coverage grammar extends skill-lint.
**Primary observed:** SkillPlumber separates instruction-wrong from
instruction-ignored; only coverage labels produce durable revisions.
**Change (feature-scale on purpose):** a new `scripts/skill-coverage.mjs`
reads `.agentic-workflow/journal/` + unit docs' `## Log` entries and labels
each skill instruction follow / not-follow / not-covered; the labels feed
skill-lint and the `fix-now (delete)` authority (same shape the repo uses
for test deletion in TESTS.md § Deletion authority). The repo carries ~89
journal fragments of training data nobody mines systematically — the labels'
first source is the repo eating its own corpus.
**Verification:** red-first `scripts/skill-coverage.*.test.mjs`; the script's
output feeds the next skill-lint run.
**Cost:** >1 day · feature-scale risk (a new carrier reads the journal —
docs-map row + decision record required).

### P11 — Read-only review axes as cheap delegates (2612.02273)

**Proposal:** the four prose-reading review axes (review-seo, review-a11y,
review-brand, review-design) run as read-only delegates on cheaper models;
review-change keeps the diff-behavioral axes (code, verify, security, perf).
**Primary observed:** training-free delegation cut review-stage cost 44.8–
82.6%, execution 13.0–13.6%, no statistically significant quality change;
savings came from shorter orchestrator trajectories; delegation was
selective.
**Change (measure first):** the repo owns the A/B instrument already —
`docs/research/2026-11-28-review-on-slices-ab/harness/`: add one
delegate-vs-solo entry to `config.json` + ground truth to `gt.json`, run the
three scripts, read the CSV. Adopt only if the quality delta stays inside
the harness tolerance at the cost drop the paper claims; the adoption (if
any) is TIER_COST.md + review-change applicability prose, never the
orchestrator loop.
**Verification:** the three harness scripts run end-to-end and write the
results CSV; no vocabulary or schema untouched-case.
**Cost:** ~1h (instrument exists) + one config decision · low risk.
**Lands on mode:** subcommand-only — pure review-pack cost cut for exactly
pi-nan-provider's `aw-local-review` usage.

### P12 — Self-checked prose controls graduate to machine gates (2611.05094)

**Proposal:** every checklist row a model judges about its own compliance
that a script could instead confirm moves to the script — the study's only
recurring weak point was the self-judging orchestrator (executor good: one
undeclared change in 581 tasks, caught; orchestrator missed departures in
11/247 block checks and stopped work on only four).
**Primary observed:** 2611.05094 — the self-checking orchestrator under-
reported and under-stopped; the deterministic executor-side gates held.
**Change (audit-first):** a ~2h inventory pass greps the review/findings
skills for checklist rows naming a mechanical property (a count, file
existence, a sha, a diff) with no `runner` subcommand or `scripts/` producer;
graduation candidates land as rows in docs/workflow/GATE_INVENTORY.md (the
file owns which prose check gets a producer), then one feature per graduation
run (red-first per IR4 — no prose-only landing).
**Verification:** the audit table names per row either the existing producer
or the filed unit id; no gate inventory row ships without its
`scripts/*.test.mjs` in the same PR.
**Cost:** audit ~2h + one unit per graduation (multi-day, standing work) ·
the honest note: this is exactly the #636-family prose-vs-script sweep —
the papers refresh the evidence behind a planned unit, never a new direction.

### P13 — Runner state backend pre-cited (2611.40368 + 2611.25673)

**Proposal:** the runner feature's state design records both papers before
code: git object model for snapshots/rewind (git-harness: 79/89 on
Terminal-Bench v2.1, atomic rewind, exact compaction recall), external file
state for constraints (CompAct-Bench: what compaction silently loses). The
two papers agree with each other, not with naive in-context compaction.
**Change:** append the two citations to
docs/features/91-distributable-ceremony-runner/`decisions` (nothing
contract-level) with the one-line note: session state lives in git, never
in a model-written summary; constraints live in committed files.
**Verification:** `rg -n "2611.40368|2611.25673" docs/features/91-*` exits
0; ATTRIBUTION rows in the same PR.
**Cost:** ~30min · none (research-to-decision-records only).

### P14 — Batch-scheduler cohesion probe (2606.00953)

**Proposal:** batch-scheduler's order/collision model gains a cohesion
metric: two units that pass today's dependency-only parallel-safety check
co-schedule only when the cohesion-aware cost model also agrees.
**Primary observed:** Co-Coder advances the DevEval/CodeProjectEval Pareto
frontier via hub-isolation → community detection → latent-parallelism lift on
a static dependency graph, bounding inter-agent communication against
critical-path length; single-model but single-harness (the caution that
keeps it POSIBLE).
**Change (probe first):** 1h throwaway probe (/tmp per AGENTS rule) against
the repo's committed batch-plan fixture: does the paper's partition reproduce
its benefit on our plan? If yes, the upgrade is a phase-batching unit (the
schema package's `PHASE_BATCHING_*` vocabularies already own the domain —
the diff stays in one module + tests).
**Verification:** phase-batching suites stay green through the probe; the
schema package is untouched until the probe wins.
**Cost:** 1h probe; feature-scale only if the probe wins · risk: none for
the probe itself.

### P15 — Cap evidence stated at the cap's site (2612.02313; citation)

**Proposal:** the two-cycle review cap gains its external justification at
the exact prose stating it — the paper shows sequential refinement past the
first gap converges to parallel-sampling quality, so the third cycle adds
cost, not quality.
**Primary observed:** 2612.02313 — under equal budget best-of-N beats every
iterative-feedback method on hard problems; refinement gains are proportional
to the gap between initial and best-parallel response.
**Change:** in the one owner doc that names the two-cycle cap (POLICY.md §4
or its successor — IR11 decides the file), append one sentence:
`External evidence: 2612.02313 shows sequential refinement past the first
gap adds cost without quality — under equal budget best-of-N dominates.`
**Verification:** `rg -rn "2612.02313" skills/` resolves to exactly one file
(IR11 — no second copy); context budget still passes.
**Cost:** ~30min · none.

### P8 — SkillPlumber and SkillBuffBench as a filed unit (order corrected)

Two SEGURO landings cannot become prose-edit proposals, and the honest
 remedy is a filed unit rather than a prose edit — this is P8 in the index,
 not a backlog line:
- **2611.25429 SkillPlumber** — an instruction-level coverage label
  (`follow / not-follow / not covered`) per skill instruction per run, plus a
  root-cause step that turns `not-follow` labels into revision questions.
  Feature-scale: touches `skill-lint`, the journal corpus schema and the
  re-run gate. Backlog entry: file as a feature when the corpus is large
  enough to drive it (the repo's own criterion, already recorded).
- **2611.22017 SkillBuffBench** — measures skill contribution across
  harnesses/access modes; its access-mode finding overlaps what P1 already
  encodes (concrete rules > prose intent under token budgets). No second
  edit until P1 lands and its effect is measured — reading the paper's
  access-mode table first is the honest next step, recorded in the backlog
  list below.

### Carriers not proposed to remove — the honest negative

Searched for papers that could justify deleting whole skills, surfaces or
doc files — none was found. The repo's own guard makes P9/P10 safe by
construction: GATE_INVENTORY's Governance-Decay row (2606.22528) warns that
deleting a prose guard without a machine owner is a silent regression, so
P9's smell is scoped to intent-only sentences, never to guarded ones, and P10
deletes only what the coverage labels prove nobody follows. The four
web/UI-only review skills already carry applicability filters that keep them
off the critical path in repos without web surface (the pi-nan-provider
effect); no finding here justifies removing the skill tier itself.

Deliberately not indexed here per the dedup rule: the other 13 papers in the
pre-proposal table (verdicts already recorded earlier in this file).
