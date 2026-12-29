# Papers sweep — 2026-12-29 (all development stages + the 6.0.0 generalization axis)

Fifth literature sweep, commissioned with an explicit widening: every stage of
software development **and** the post-6.0.0 scope claim — the workflow must apply
to any field of knowledge, minimally to engineering and scientific research.
Dedup base: everything already indexed in `docs/research/ATTRIBUTION.md` (~100
rows) plus the four prior sweeps (2026-09-15 token economy, 2026-11-02 main,
2026-11-06 merge gates, 2026-12-04 proposals). Every paper below was verified
absent from the repo (rg over docs/ and packages/ returns zero) before entering.

Window since the fourth sweep closed: bulk is 2026-12, with a few important
2026-10/11 papers earlier sweeps missed. Verdicts follow the 2026-12-04
convention (SEGURO / POSIBLE / INTERESANTE / DESCARTABLE) and, per owner
direction recorded there, **every SEGURO/POSIBLE lands with a proposal** — no
cap, deletion-classed improvements included. Nothing is implemented in this
session; this file is the deliverable.

## 1. Terrain summary

The green terrain of this window is **measurement of the workflow's own
assumptions**: adherence to written process rules (quantified for the first
time), the marginal value of consensus review layers, whether the mandatory
agent is better than the instruments we already own. The field is also
producing the first **domain-instance** results (scientific software, quant
finance, wireless research) against which our "any field" claim can be tested
instead of asserted. Doctrine this sweep confirms beyond its own prior state:
frozen acceptance criteria, escalate-on-verified-failure, cross-family
validators, machine gates over prose rules, evidence rows over raw
trajectories. What is genuinely **new** below: (a) a measured base rate for
prose-rule adherence and its inertia after deletion (2612.12229), (b) the
independence-of-verification-routes principle for multi-check evidence
(2612.04471), (c) the many-valid-solutions acceptance class with
solution-adaptive verifiers and taste judging (2612.35119), (d) a
cost-audit protocol that  

reads directly onto our review A/B harness (2612.40969).

## 2. Paper table (deduped — new only)

| arXiv / source | Title (short) | Verdict | Lands on |
|---|---|---|---|
| 2612.12229 | Coding Agents (Don't) Adhere to Process Requirements | **SEGURO** | prose-gate retriage, materialization rungs, deletion safety (P1) |
| 2612.35119 | Senior SWE-bench (ICLR 2027) | **SEGURO** | verification-contract acceptance classes, review-quality axis justification (P4) |
| 2612.40969 | A Cost Audit of Model Calls, Consensus and Review | **SEGURO** | review A/B harness protocol, marginal-axis deletion authority (P2, P14) |
| 2612.04471 | Verification by design for AI-generated scientific software | **SEGURO** | independent verification routes in the criteria catalogue (P3) |
| 2611.13042 | Trust, but verify, audit and attribute (research results) | **SEGURO** | research-contract worked example, human decision points (P6) |
| 2603.10249 | DUCTILE — agentic orchestration of engineering analysis | **SEGURO** | orchestration positioning for the generalization claim (P10) |
| 2612.23943 | WiScientist — verifiable wireless research harness | **SEGURO** | research contract per project kind (P6) |
| 2608.19799 | SWE-bench Science (20 scientific domains) | **POSIBLE** | domain-fed failure taxonomy for interview/criteria (P5) |
| 2608.25202 | Spec-Driven Development as Prescribed and as Practiced | **POSIBLE** | SPEC content boundary, spec-decay currency citation (P7) |
| 2505.13360 | What Prompts Don't Say (underspecification) | **POSIBLE** | elicitation question priority, ask-dont-infer base rate (P8) |
| 2602.01011 | Multi-Agent Teams Hold Experts Back (ICML 2026) | **POSIBLE** | review topology anti-averaging guard (P9, P14) |
| 2611.22525 | When Agent Skills Go Stale | **POSIBLE** | skill-staleness revalidation trigger (P11) |
| 2607.10113 | Dynamic Agent Skills lifecycle survey | **POSIBLE** | discovered-skill lifecycle evidence for #591 (P11) |
| 2605.26200 | Workflow Closure Is Not Scientific Closure | **POSIBLE** | same-family validator failure evidence (P12) |
| 2608.19652 | StateMemBench — memory tracks evolving state | **POSIBLE** | claim-staleness@1 evidence note (P13) |
| 2612.21946 | SWE-Quant — quant-finance coding benchmark | **POSIBLE** | substrate classes a non-code domain must declare (P13) |
| 2612.41291 | 3DGameAgentBench — multi-turn requirement regressions | **POSIBLE** | ac-hash evidence note (P13) |
| 2609.17394 | Coding Agents Have Converged (leaderboard nesting) | **POSIBLE** | ≥2-model fixture protocol (P2 rule e) |
| 2611.31316 | Diffs Are Cheap, Show Me the Trajectory | **POSIBLE** | evidence-rows-not-trajectories review guard (P15) |
| 2611.23260 | SE for LLM-Based Agents — lifecycle survey (355 papers) | **POSIBLE** | charter/project-kind vocabulary for the runner horizon (P16) |
| 2604.21910 | From Research Question to Scientific Workflow | **POSIBLE** | deterministic-layer thesis citation (P10) |
| 2602.16733 | Scaling Reproducibility (execution/verification split) | **POSIBLE** | escalate-on-verified-failure reinforcement (P1 note) |
| 2606.04781 | AIP — execution graphs for skills | **POSIBLE (guard)** | subtraction: per-skill graphs rejected (P14) |
| 2604.15468 | The Semi-Executable Stack | **INTERESANTE** | 6.0.0 scope positioning (plans/workflows as engineered artifacts) |
| 2606.27045 | The Spec Growth Engine | **INTERESANTE** | adjacent prior art; our projections already solve its failure modes |
| 2612.21946-adjacent SWE-bench ProMax / The End of SE (2606.05608) / EmbedEval / agent-workflow survey 2508.01186 | misc | **DESCARTABLE** | no surface; position or benchmark-only papers with nothing to adopt |

## 3. The 6.0.0 generalization axis — what the window says

Four requirements a generalization claim must satisfy, now with evidence:

1. **The workflow orchestrates, the domain verifies** (2603.10249 — certified
   aerospace/automotive practice; 2604.21910 — the same decomposition as an
   architecture: intent layer → deterministic workflow generators → knowledge
   skills). Our phase graph + runner is already this shape; the claim to write
   down is the *boundary*: the workflow never replaces domain verification, it
   schedules it, gates it and attributes it.
2. **The research contract is a charter instance** (2611.13042 claims +
   acceptance conditions frozen *before* experimentation + fidelity audit +
   human decision points; 2612.23943 the same for a full research pipeline).
   No new vocabulary needed — our charter, criteria catalogue and frozen
   acceptance map onto it; what's missing is the worked example that shows a
   project kind "research" filling them.
3. **Domain failure maps are project-fed, not invented** (2608.19799's four
   scientific failure mechanisms are exactly the shape our criteria catalogue
   exists for); this is the ask-dont-infer boundary for review coverage.
4. **Substrate classes decide feasibility** (2612.21946: execution-verified
   tasks in a non-software-native domain need an executable harness, reference
   outputs and a fail-closed sandbox). Our `substrate-coverage@1` block is the
   machine owner for declaring these per project.

## 4. Proposals — every SEGURO/POSIBLE paper lands (no cap)

### P1 — Adherence base rate pinned at the prose-gate retriage site (2612.12229)

**Proposal:** the prose-gate retriage block gains its measured base rate, and
the deletion workflow gains a quantified safety rule.

**Primary observed:** 771 process requirements harvested from 51 instruction
sources; four models on 100 SWE-bench Pro tasks. Original rules are followed
at **38.4%–52.5%** on average; after a rule is *removed from the prompt* it is
still followed at **28.2%–42.4%** (inertia); reversal asymmetry differs by
model family. 2602.16733 independently instantiates our
escalate-on-verified-failure doctrine (an adaptive LLM coordinator dispatched
*only when a stage fails its validation gate*) in large-scale reproducibility
work.

**Concrete change:** in `docs/workflow/GATE_INVENTORY.md`, after the
Governance-Decay row's prose-gate warning, one sentence naming 2612.12229 with
the two numbers; in `skills/unit-lane/references/TESTS.md` (deletion
authority §), one sentence: a *deleted* prose rule's behavior is not gone at
28–42% observed adherence elsewhere — rule deletions in skills therefore
travel with the detector/golden-fixture pair, not a bare edit.

**Verification:** `rg -c "2612.12229" docs/ skills/ | wc -l` = 1 file
(IR11, no second copy); `runner skill-context --routes` budgets pass.

**Cost:** 30min · none.

### P2 — Cost-audit protocol rules for the review A/B harness (2612.40969 + 2609.17394)

**Proposal:** every future arm of the 2026-11-28 harness satisfies five
protocol rules taken from the cost audit and the leaderboard-nesting study.

**Primary observed:** an agent costs 1.3–2.9× the direct call with no
detectable accuracy gain; consensus/review layers cost **3.5–4.5×**; the
reviewer raises the agent from 80.0→87.7% while **reaching 87.3% alone**;
a failed member's consensus still reports success. 2609.17394: adjacent
leaderboard pairs are statistically inseparable on aggregate; only
**per-instance verdict nesting** resolves orderings.

**Concrete change:** in
`docs/research/2026-11-28-review-on-slices-ab/VERIFICATION.md`, add the rules:
(a) every review arm is compared against a *reviewer-alone* baseline,
(b) cost per phase is reported, (c) what reached the reply prompt is stated,
(d) a failed member must surface as failure, never as agreement,
(e) arms report per-instance verdicts so nesting, not aggregate deltas,
carries the conclusion.

**Verification:** `rg -c "2612.40969" docs/research/ | wc -l` = 1; the campaign
harness still parses (`harness/campaign.ts` untouched).

**Cost:** 30min · none.

### P3 — Independent verification routes in the criteria catalogue (2612.04471)

**Proposal:** an acceptance criterion that claims multi-check evidence must
name verification routes that can *fail differently*; two rows sharing a
producer are one route, not two.

**Primary observed:** crystal elastic tensor computed via two formulations +
an external implementation under acceptance frozen before any code existed;
agreement within 1% — yet "agreement provides incomplete evidence of
correctness: checks can share numerical errors"; ten lessons; graded
robustness protocols based on **independence of verification routes, not
consensus**.

**Concrete change:** `docs/workflow/VERIFICATION_CRITERIA.md` gains one
criterion rule (dual-check acceptance names independent routes; same-producer
rows collapse to one). The machine half — a `runner materialize-audit`
sub-check flagging same-producer dual rows — is filed as a follow-up on the
#1050 rung ladder (it is a materialization-candidate audit, not a new gate).

**Verification:** `rg -c "2612.04471" docs/ | wc -l` = 1; the catalogue's
criteria-count pin still passes.

**Cost:** 30min doc · follow-up issue for the machine check.

### P4 — Two acceptance classes in verification-contract (2612.35119)

**Proposal:** acceptance criteria are classified at SPEC time into
*single-valid-behavior* (frozen tests suffice) and *many-valid-solutions*
(solution-adaptive verifier + grounded quality judging); the second class is
the measured justification for the quality review axes.

**Primary observed:** 100 senior tasks with naturally underspecified
instructions (26% of SWE-bench Pro median length); two grading mechanisms —
a verification agent that writes verifier tests *adapted to each solution* and
a grounded taste judge; best correctness 60.7% vs best correctness+taste
34.6%; correctness and taste rankings often **diverge**.

**Concrete change:** `skills/verification-contract/SKILL.md` + the criteria
catalogue template gain the class split with one sentence pinning the
divergence stat as the reason quality axes stay when behavioral tests pass.

**Verification:** `rg -c "2612.35119" skills/ docs/ | wc -l` = 1;
`bun scripts/check-skill-context.mjs` budget holds.

**Cost:** 45min.

### P5 — Domain-fed failure taxonomy in the interview/criteria route (2608.19799)

**Proposal:** the engineering interview's domain questions are keyed to a
published failure taxonomy for scientific software instead of free-form.

**Primary observed:** 119 tasks, 98 repos, 20 scientific domains; best agent
pass@1 < 50%; four recurring failure mechanisms — scientific
knowledge/abstraction deficits, misguided exploration or surface-level repair,
incomplete repair coverage/integration, failure to generalize beyond observed
cases.

**Concrete change:** `skills/init-workspace/references/ENGINEERING_INTERVIEW.md`
gains one rubric row asking the owner which of the four mechanisms their domain
projects historically suffer, feeding the criteria catalogue per project.

**Verification:** `rg -c "2608.19799" skills/ | wc -l` = 1; interview bank
block budget holds.

**Cost:** 30min.

### P6 — Research-contract worked example (2611.13042 + 2612.23943)

**Proposal:** a project-kind note showing that for research projects the
charter *is* the research contract.

**Primary observed:** 2611.13042 (checked against the 719-manuscript AI
release): validated agent-usable tools, a claim-by-claim fidelity audit ("a
passing check certifies the artefact, not the claim"), **four fixed human
decision points**, and a human–AI dialog report attributing contributions —
explicitly domain-independent. 2612.23943: a research harness (contract +
controller) around an off-the-shelf executor, criteria registered before
experimentation, numbers traceable to computations.

**Concrete change:** `template/README.md` (or `docs/workflow/REPLICATE.md`)
gains a short worked example mapping: research contract ↔ charter; rules
frozen before code ↔ acceptance criteria `ac-hash`; fidelity audit ↔ criteria
catalogue + evidence rows; four human decision points ↔ plan approval, review
verdicts, merge, release (our gate-humans pairs); dialog report ↔ the unit
doc's provenance stamp attribution.

**Verification:** `rg -c "2611.13042" template/ docs/ | wc -l` = 1 file carrying
both ids of this proposal; cross-references resolve.

**Cost:** 30min.

### P7 — SPEC content boundary refined with spec-decay evidence (2608.25202)

**Proposal:** the SPEC authoring guidance states the artifact-class boundary
found at scale and the measured motivation for docs-currency machinery.

**Primary observed:** 470,795 spec files across 73,030 repos + 21
interviews: implementation detail in specs helps agents *and* accelerates spec
decay; SDD used selectively (mostly new features); the benefit may be
"cognitive forcing" as much as the artifact; spec-code checks happen mostly at
change completion, not continuously.

**Concrete change:** one paragraph in `docs/workflow/FEATURE_WORKFLOW.md`:
SPEC.md carries intent + acceptance criteria; implementation detail lives in
the Tasks section (trimmable); the continuous-check gap is exactly what our
push-gate docs-currency + audit-docs drift checks own — named as the repo's
answer to the paper's decay finding, plus one honest sentence: if the benefit
is partly cognitive forcing, our telemetry (#855) is the arbiter, not faith.

**Verification:** `rg -c "2608.25202" docs/ | wc -l` = 1.

**Cost:** 30min.

### P8 — Conditional requirements asked first (2505.13360)

**Proposal:** elicitation question ordering justified by guessability classes.

**Primary observed:** 41.1% of unspecified requirements are guessed by default
yet traces are fragile — underspecified prompts are **2× as likely to regress**
across model/prompt changes; format requirements guess at 70.7% vs conditional
requirements at **22.9%**; full specification overwhelms.

**Concrete change:** `skills/unit-lane/references/ELICITATION.md`: the
interview bank orders conditional questions first (least guessable), format
questions last (most guessable — a waste of a question); one sentence citing
the base rate next to the existing ask-dont-infer rule.

**Verification:** `rg -c "2505.13360" skills/ | wc -l` = 1; elicitation
checklist block intact.

**Cost:** 30min.

### P9 — Anti-averaging guard pinned at review topology (2602.01011)

**Proposal:** the review-topology block records *why* convergence is
authority-weighted rather than deliberative, with this paper as the reason.

**Primary observed:** self-organizing LLM teams underperform their best member
by 8–41.1%; the mechanism is **integrative compromise** (averaging expert and
non-expert views), which grows with team size and correlates negatively with
performance; consensus-seeking buys adversarial robustness — an explicit
trade-off.

**Concrete change:** near `review-topology@1` in `skills/review-change/SKILL.md`,
one evidence sentence: axes are restricted prompts with their own checklists
and the classifier weights by authority (counter-evidence dismissal), never
averages peer verdicts — the measured failure mode of consensus teams.

**Verification:** `rg -c "2602.01011" skills/ | wc -l` = 1; SKILL.md context
budget holds.

**Cost:** 30min.

### P10 — Orchestration-boundary position paragraph (2603.10249 + 2604.21910)

**Proposal:** the generalization claim is written as a boundary, not an
assertion.

**Primary observed:** 2603.10249 (aerospace/automotive practice): the LLM
agent is the orchestration layer connecting engineers to *verified and trusted
domain tools*; adaptability comes from the agent, rigor and traceability from
the deterministic tools; engineers keep plan review and output validation per
certification policy; note of the "exhausting supervisory role" risk.
2604.21910: the same decomposition as architecture — identical intents must
yield identical workflows by construction, confining non-determinism to intent
extraction.

**Concrete change:** `docs/workflow/REPLICATE.md` §"What this workflow is":
one paragraph — the workflow orchestrates domain verification and never
replaces it; per-domain skills/runtimes stay the certified carriers; and the
deterministic-layer thesis (charter→identical phase graphs) is named as our
`ac-hash`/fingerprint continuity.

**Verification:** `rg -c "2603.10249" docs/ | wc -l` = 1; REPLICATE context
budget holds.

**Cost:** 30min.

### P11 — Skill-staleness revalidation trigger (2611.22525 + 2607.10113)

**Proposal:** when a host/model/platform bump lands, affected skill families
re-validate before the next unit claims their numbers.

**Primary observed:** stale skill state cuts task performance by >10pp or
raises execution cost ~40% vs no skill; success can hold while savings
collapse; **selective maintenance** (replaying checks from successful runs, no
extra model calls) recovers up to 67pp, repaying its token cost after ~21–42
uses; the lifecycle survey documents maintenance-off collapse ("unmaintained
libraries fall below no skill") — #591's anti-rot requirement gains its
citation.

**Concrete change:** the golden-fixture methodology (GOLDEN_FIXTURE.md) gains
a trigger sentence: a platform bump (pin-watch batch, runner canary, model
default change) schedules fixture re-runs for the touched skill families;
per-family selective revalidation mirrors the paper's repair economics.

**Verification:** `rg -c "2611.22525" docs/ | wc -l` = 1; the fixture suites
still pass untouched.

**Cost:** 30min prose · fixture re-runs ride existing suites.

### P12 — Same-family validator citation for the adversarial contract (2605.26200)

**Proposal:** the cross-family rule gains the auto-research failure evidence.

**Primary observed:** an audit of auto-research systems: proponents/validtors
on L1/L2/L3 are same-family, the validator is internal review across
same-family agents — the loop closes (workflow closure) while external
correction never happens (scientific closure is missing).

**Concrete change:** `skills/review-change/references/ADVERSARIAL_SETUP.md`
adds one sentence: same-family review validators are the measured failure mode
of automated research loops; the cross-model-family critic option exists for
exactly this.

**Verification:** `rg -c "2605.26200" skills/ | wc -l` = 1.

**Cost:** 30min.

### P13 — Substrate and carrier evidence notes (2612.21946 + 2612.41291 + 2608.19652)

**Proposal:** three existing machine blocks gain their external failure
datasets as evidence sentences — no vocabulary changes.

**Primary observed:** 2612.21946 — execution-verified finance-domain benchmark
with offline read-only fail-closed sandbox and 26,847 executable assertions;
2612.41291 — 25 of 53 deliveries that passed every final-turn test silently
broke an earlier requirement; 2608.19652 — memory systems fail at tracking
superseded state; state-first structures nearly double current-state accuracy.

**Concrete change:** `packages/agentic-workflow/README.md`:
substrate-coverage@1 gains the SWE-Quant sentence (a non-code domain must
declare an executable harness, reference outputs, a fail-closed sandbox);
claim-staleness@1 gains the StateMemBench sentence (the carrier already
records supersessions as history; the paper validates the design).

**Verification:** `rg -c "2612.21946" packages/ | wc -l` = 1;
`bun run check:pre-execution-schemas` untouched (prose only).

**Cost:** 30min.

### P14 — Subtraction guards: what the window says NOT to add or to remove (2606.04781, 2602.01011, 2612.40969, 2612.35119)

**Proposal (deletions/anti-additions):**

1. **No per-skill execution graphs.** AIP formalizes skills as
   schema-validated execution graphs; our structure carrier is the runner's
   phase contract plus `phase-contract`'s eight lint rules. Duplicating graph
   structure per skill adds a second vocabulary with no measured gain —
   rejected; SKILL_AUTHORING gains one "non-goals" line so the idea doesn't
   return as folklore.
2. **No consensus-by-default review layers.** Consensus/review cost 3.5–4.5×
   with intervals excluding gains > 1.9 points on objective layers; teams
   average away expertise. Deletion authority for review axes stays with
   measured marginal recall (the S7/S8 arms, the #972 economy fold) — never
   with cost alone.
3. **But no wholesale deletion of quality axes either.** Correctness and taste
   rankings diverge (60.7% vs 34.6% leaders flip order) — the quality review
   axes measure something tests do not. The honest negative for the
   subtraction mandate: nothing in this window justifies removing a whole
   review axis, skill or package; the justified subtraction is *measured
   marginal axis pruning* and *rule deletions that carry a detector*
   (P1's inertia numbers).

**Verification:** `rg -c "2606.04781" docs/ | wc -l` = 1; the guard is prose
in SKILL_AUTHORING's non-goals, budget-holding.

**Cost:** 30min.

### P15 — Evidence rows, not raw trajectories (2611.31316)

**Proposal:** review axes read the curated evidence slice, never raw session
transcripts — now with a measured guard.

**Primary observed:** trajectories help review but interleave the useful
signal with command output, superseded code and wrong assumptions; the
question is *how reviewers select and organize process evidence*, and raw
access is not automatically useful.

**Concrete change:** one sentence in the review pack's input guidance (owner:
review-change): the `## Evidence` / `## Log` rows are the curated trajectory;
feeding raw transcripts to a reviewer is a documented anti-pattern.

**Verification:** `rg -c "2611.31316" skills/ | wc -l` = 1.

**Cost:** 30min.

### P16 — Project-kind vocabulary for the runner horizon (2611.23260)

**Proposal:** the survey's five lifecycle stages (RE / A&D / I&I / T&A / M&E),
with its "engineering agents ≠ agents doing software engineering" distinction,
become the citation for the charter's project-kind slot and the future
runner/server governance story.

**Primary observed:** 355 papers; each lifecycle stage gets one practice
recommendation; no paper covers all five stages — the cross-stage gap is
exactly the seam a deterministic runner fills (our charter already answers
requirements → criteria catalogue; architecture → phase graph; implementation
→ crate; testing → fixtures + tla pilot; maintenance → pin-watch + telemetry).

**Concrete change:** the charter's project-kind question in
`skills/init-workspace` gains one optional follow-up that maps the project
onto the five stages, so init probes the missing stage instead of guessing.

**Verification:** `rg -c "2611.23260" skills/ | wc -l` = 1; interview budgets
hold.

**Cost:** 30min.

## 5. Honest negatives

Searched the window specifically for evidence to delete whole skills, review
axes, packages or doc files. None found — same result as the 2026-12-04 sweep.
The closest calls, reported rather than buried:

- 2612.40969 licenses deleting consensus-layer cost, but our review pack is
  axis-restricted + authority-classified, not consensus; its protocol rules
  (P2) buy us the *measurement* rather than the deletion.
- 2608.19799's "<50% pass@1 on scientific repos" could be read as "the
  workflow won't help low-capability domains" — it argues the opposite for us:
  acceptance freezing and route independence are exactly the paper's
  recommendations for closing the gap.
- 2606.04781 (AIP) is a positive paper about skills whose adoption we reject
  as a scope guard (P14) — recorded as a reasoned rejection, not an oversight.
- 2612.12229 quantifies that *deleting* prose instructions is not purely
  subtractive: 28–42% adherence persists. Rule deletions therefore need
  observation infrastructure, which caps how fast we can ever subtract prose.

Deliberately not indexed beyond the table (dedup or no adoptable surface):
2606.27045 (adjacent prior art — our projections + audit-docs already implement
its drift enforcement, better deterministically), 2604.15468 (position paper;
its "prompts/plans/workflows accumulate debt" thesis is our docs-currency rule
applied to agent artifacts — cite opportunistically in 6.0.0 positioning
prose), the four DESCARTABLE rows in §2.

## 6. Landing order (suggested)

1. P1, P2, P9, P12, P15 — cheap evidence pins where a measured number now backs
   an existing rule (30min each, no schema changes, `test-impact: empty`).
2. P3–P6, P8, P13 — catalogue/template/interview refinements on the
   verification-contract side; P3's machine half rides #1050.
3. P4, P10, P16 — wording-level doctrine carriers for the 6.0.0 generalization
   claim (they write the boundary, the acceptance classes, the project-kind
   probe).
4. P7, P11 — the two that need a unit-scale follow-up (SPEC boundary guidance
   touching template files; the fixture re-run trigger concretely scheduled by
   pin-watch batches).

Nothing here creates new vocabulary; every change points at an existing
machine block, which keeps the normative-drift gate quiet. All numbers above
are as reported by the cited papers' abstracts or results sections; none has
been independently reproduced by this repo, and per our own doctrine they stay
`evidence only` until a surface adopts a mechanism.
