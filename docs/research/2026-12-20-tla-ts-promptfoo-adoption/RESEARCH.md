# TLA-ts + Promptfoo adoption — research & issue plan (2026-12-20)

**Question:** plan the adoption of **TLA-ts** (formal verification of pure logic)
and **Promptfoo** (skill evaluation) as **project-level internal verification
infrastructure** — CI/local gates before releases — never as product surface,
never as runtime dependencies of the published packages, and never as citations
inside `SKILL.md`.

**Method:** direct inspection of the tree (`rg` / read), metadata verified against
the live npm registry and the GitHub API on 2026-12-20, every paper cross-checked
against arXiv, and the forge re-read so the plan **composes with** the issues that
already own this thread instead of duplicating them.

**Status:** research only. No code was written, no commit was made, no issue was
created from this session. The issue drafts below are ready for `gh issue create`
when the owner consents.

---

## 0. Forge alignment (read first)

This thread is **already partly filed**. The verified state on 2026-12-20:

| Issue | Content | State | Relation to this plan |
|---|---|---|---|
| [#1053](https://github.com/gtrabanco/agentic-workflow/issues/1053) | tla-ts model checking as **dogfooding verification** for the crate (post-#1045) | OPEN, `feature` | **The TLA umbrella.** This plan refines it: it adds the interval-interleaving matrix, the minimum cardinatilies (#865 hub ≥3), the CI-isolation recipe and the `tests/formal/` shape as concrete ACs. It does not reopen its scope decision. |
| [#1054](https://github.com/gtrabanco/agentic-workflow/issues/1054) | Exhaustive invariant-verification *pattern* for the future runner-server | OPEN, `feature` | Out of scope here (product-vision). `Related` from #1053; untouched. |
| [#1045](https://github.com/gtrabanco/agentic-workflow/issues/1045) | TypeScript conversion of the runner crate + repo tooling | OPEN, **in flight** | The migration blocker TLAs stand on. Worktree `feat-1045-runner-crate-typescript` sits 512 commits ahead of `main`: crate `src/` is 100% `.ts` with `strict: true`, 82/83 test suites converted. |
| [#1042](https://github.com/gtrabanco/agentic-workflow/issues/1042) | Bun 1.5.0 migration audit (D1–D10) | OPEN | #1053 declares it a second blocker (toolchain decisions configure the runtime the models run under). This plan inherits that dependency per-issue. |
| [#812](https://github.com/gtrabanco/agentic-workflow/issues/812) slices / #753 | Review-eval harnesses with committed ground truth | shipped experiments | The **methodological template** the Promptfoo pilot reuses (gt.json, ±1 GT-id tolerance, temperature 0, strict-JSON output contracts). |

**Composition rule applied below:** the TLA side is **one new issue** (CI
isolation + first pilot model), folded into #1053's scope as its execution
sibling — not a second umbrella. The Promptfoo side is genuinely new (no
existing issue owns skill-eval CI), so it gets its own setup issue + per-skill
pilot issues.

---

## 1. Verified external evidence (all checked 2026-12-20)

### 1.1 TLA-ts (`aidenybai/tla-ts`, npm package `tla`)

| Claim | Verified value | Source + honesty note |
|---|---|---|
| Package / CLI | npm `tla` **0.0.23**, `bin: { tla }`, MIT (repo LICENSE reads "MIT License, Copyright (c) 2026 Aiden Bai") | npm registry + `gh api repos/aidenybai/tla-ts/license` — both checked |
| Maturity | GitHub API reports license `NOASSERTION` on the **repo** while the package + LICENSE are MIT; ~1.2k stars; 0.0.x version | `gh api repos/aidenybai/tla-ts` |
| Node requirement | The **repo pins Node 26.15.1** in `.node-version`; the reasoning toolchain (vite-plus 1.11, `engines: ^22.18.0 \|\| ^24.11.0 \|\| >=26.0.0`) needs Node ≥ 26; the npm package itself declares **no `engines` field**; its docs' output comes from Node 26.5.1 | repo files + tla-ts.com/docs/installation.md |
| Conformance | **95.88 % test262** (51,538 tests passing, Dec 7 reading published on tla-ts.com; curve 32 % Nov 10 → 95.88 % Dec 7) | **author-self-reported**; no third-party reproduction found (stringers.io confirms the benchmark debate) |
| Speed | 2.2× TLC on two-phase commit (4.32 s → 2.01 s single worker), 1.5× dining philosophers, 2.4× over 542 consistency models (403.3 s → 986.6 s… read as 2.4× wall); 8-worker speedups converge to 1.1–1.5× | **author-self-reported** on an M4 Pro, median of 3 runs |
| Verdict | `experimental` — viable as **unit evidence**, not as a release gate. Matches #1053's own "unit evidence, never a gate" framing. | this session's judgment, consistent with #1053 |

### 1.2 Promptfoo

| Claim | Verified value | Source |
|---|---|---|
| Package | npm **0.128.0**, MIT (acquired by OpenAI 2026-03-09, README states it "remains open source and MIT licensed") | npm registry + repo README |
| Node requirement | `engines: ^22.22.2 \|\| ^24.15.0 \|\| >=26` → the repo's Node 26 pin satisfies it | npm registry |
| Deterministic assertions | `equals`, `contains`, `is-json`, `regex`, and JS/Python `javascript` assertions run with **zero LLM calls**; `llm-rubric` is the model-graded escape hatch we do **not** use for gating | promptfoo.dev/docs/guides/llm-as-a-judge (its own "Layer 1 deterministic / Layer 2 LLM judge" layering) |
| CI shape | `promptfoo eval` + JSON output; matrix of providers × prompts × test cases | docs |

### 1.3 Papers (each cross-checked on arXiv)

| Paper | Verified content | Use here |
|---|---|---|
| **Newcombe et al., CACM 2015** — "How Amazon Web Services Uses Formal Methods" (doi:10.1145/2699417; assets.amazon.science PDF) | TLA+/TLC at AWS: a 35-step data-loss DynamoDB replication bug that survived design review, code review and testing; 10 large systems / 7 teams (S3, DynamoDB, EBS, lock manager) | The industrial anchor: model checking finds bugs **sampled testing cannot**, on *protocol-order* defects — exactly the batch-scheduler relay class |
| **Wataoka et al., arXiv:2410.21819** — "Self-Preference Bias in LLM-as-a-Judge" | GPT-4 measures self-preference **0.52** on a −1..+1 metric; the bias tracks *lower perplexity / familiarity*, not just self-generation | The reason the eval fleet's judge is **deterministic JS**, never an LLM that authored the debatable text |
| **Jin & Chen, arXiv:2603.00539** — "Are LLMs Reliable Code Reviewers?" | Already in ATTRIBUTION.md; systematic **over-correction** of requirement conformance when an LLM judges | Same class: LLM judges are structurally unreliable *against the spec they were trained to like* |
| Deterministic-judge grounding — **arXiv:2603.04417** ("Same Input, Different Scores": same prompt, temperature 0, fixed seed → still a random draw; score stability breaks across models) + **GroundEval, arXiv:2606.22737** (deterministic, trace-observable replacement for LLM-as-judge, formalized determinism properties, regression-gate use) | Verified titles/abstracts | The eval's determinism requirement: same fixture, same model, temperature 0 fixed-seed → byte-comparable verdicts; and the argument that *deterministic* assertions — not judges — make CI gating usable |
| **Görz et al., arXiv:2505.06177** ("An Empirical Study of Fuzz Harness Degradation", FSE '26) | ⚠️ **Citation correction found.** README §References already cites this id as "the validator-determinism rule grounding" — but the paper is about *fuzz-harness degradation over time*, not judge determinism. The repo's *interpretation* (unmaintained validators drift) is legitimate defense-of-the-paper, but the "network/wall-clock/randomness re-fails a frozen criterion" wording is this repo's own synthesis, not the paper's. | Recorded here as a wording-debt row; the two true determinism papers above are the better anchors, and the fix issue (below) carries the optional re-anchoring |
| **Memon et al., ICSE 2020 — "Flaky Tests at Google and How We Mitigate Them"** + Google CI report (45880.pdf) | ~16 % of 4.2M Google tests have some flakiness; 1.5 % of executions flake; flakes block/delay releases so non-deterministic tests are **removed from the blocking CI path** | Why model-graded evals never gate: a flaky judge converts the board toIR5-style human-revision-hold; only deterministic assertions gate |
| **aidenybai/tla-ts benchmarks** | Self-reported as above | `[HYPOTHESIS — MEASURE IN PILOT]` for this repo's own specs: unknown until the pilot runs |

### 1.4 Existing in-repo empirical anchors (the pilot builds on these, not on paper claims)

| Anchor | Evidence already in the repo |
|---|---|
| **Cheap-model gate works here** | `[2026-11-28-review-on-slices-ab]`: qwen3.6 slices recall **7/8 and 6/9** vs mono 5/8 and 3/9; 112 calls, temperature 0, fixed seeds |
| **Floor > frontier on contract compliance** | `[2026-12-15-model-capability-fixture]`: qwen4-35b-a3b executed the executor path byte-exact with 9 files read; frontier gpt-6-astra violated 3+ constraints (16 files, non-verbatim blocks, failed trap) |
| **Recall-eval harness exists** | `[2026-12-16-review-recall-eval]`: shipped-skill replay with per-layer scoring, corpus.json with git-cited records |
| **qwen3.6 is unbounded on this provider** | `packages/pi-nan-agentic-workflow/README.md`: `qwen3.6` / `qwen4-35b-a3b` / `gemma4` = "no counter — unlimited" rows; strong control `glm5.3-flash` / `deepseek-v4-flash` |
| **Skill-lint's SL checks are the deterministic shell** | `scripts/skill-lint.mjs` + `packages/agentic-workflow/src/skills/screen.mjs` (SL-01…SL-09 engine, shipped) + normative grammars `→ Next:` (SKILL.md fences), `open-questions@1` (TURN_CONTRACT.md:138), `delivery-condition@1` (ISSUE_PROCESS.md:338) — the exact values a deterministic JS validator asserts |

---

## 2. Candidate audit for TLA-ts — pure-logic inventory with exact locations

All paths `main` today; each module's `.ts` status read from the #1045 worktree
(`feat-1045-runner-crate-typescript`, 512 commits ahead). The `.mjs → .ts`
column is how each issue's blocked-by is phrased: **tla-ts consumes TS source**,
so a `npx tla file.ts` run on a module still shipped as `.mjs` would need a
convert-in-place step, which #1045 refuses (one PR per unit; no translation
layers). The plan therefore ties each model to the module's #1045 conversion,
not to a parallel conversion.

| # | Module (main today) | In-flight home on #1045 | Pure surface | I/O coupling | TLA-ts verdict | Min. cardinality | Formal invariant (the property the model asserts) |
|---|---|---|---|---|---|---|---|
| 1 | `packages/agentic-workflow/src/batch-scheduler/index.mjs` — `refineLanesByCohesion` (:1594), `parallelPairs` (:1896), `COHESION_HUB_THRESHOLD = 3` (:1572) | `…/batch-scheduler/index.ts` | 100 % pure: inputs `model`, `batchOf`, `fileClaims`, `overlapDefers`; deterministic greedy walk, "no LLM and no network" (its own S4 comment) | None inside the function; `buildBatchPlan` (:1056) reads `fs`/git only at its edges | **Direct verification** of the refined sub-functions (`npx tla refine-lanes.ts`) + an abstract `tests/formal/batch-scheduler.tla.ts` orchestrating a bounded issue universe | **≥3 issues claiming one shared file** (the #865 hub regime ≡ `COHESION_HUB_THRESHOLD = 3`); also 2 issues testing hub-absence (the strictly-additive branch) and ≥1 untokenizable issue (the never-dropped branch) | **Lane exclusivity:** `□ ¬(sameLane(i,j) ∧ ∃f ∈ claims(i) ∩ claims(j))` — no batch ever schedules two issues into the same lane while they claim the same file; and **hub serialization:** hub claimants always share one serial sub-group; and **no-drop:** every input issue appears in `refined` output; and **termination:** the greedy colouring always terminates with a partition (no partial colouring can be returned) |
| 2 | `scripts/unit-cycle.mjs` — `OUTCOME` set (:59) + `decide()` (:157) + `phaseOrder()` (:73) + `sensedDirtyFrom/designedFrom/researchDoneFrom` peripherals | `scripts/unit-cycle.ts` (P12 tail; scripts tree is per-#1045 too) | **`decide` is fully pure** (own comment: "The control decisions are pure (`decision`) and proven offline in `unit-cycle.test.mjs` with an injected executor"); terminal outcomes closed: `done|needs-input|budget-exhausted|no-progress|failed` | `sense()` (:388) and the act spawns are the I/O shell; `decide` never touches them | **Direct verification** — the entire function is one exported pure loop tick. The 5-state machine the roadmap *documents* (`idea→defined→planned→in-progress→done`) is enforced elsewhere (`ceremony/roadmap.mjs` gate + execute-phase's own-status precondition); unit-cycle's `decide` is the *sequencing* machine over that state. Both are candidates; `decide` is the cleaner first model | ≤ 32 fields; the model state is decided by `dirty`, `branch`, `pendingInput`, `docExists`, `triageSteps`, `researchDone`, `designed`, `phasesDeclared/Done`, `testsOk`, `evidenceDone`, `docsDone`, `releaseDone`, `roadmapSettled`, `receipt`, `openFindings`, `prevAction`, `foldCycles`, `maxCycles` (+ budget caps) | **Terminal coherence:** every state satisfying the done-condition (receipt `current` ∧ audit merge-ready ∧ no open findings) reaches `OUTCOME.DONE` in ≤ `maxCycles + 3` actions; **no-progress detection:** a non-committed 40-budget act always lands `no-progress` or a fail; **budget soundness:** fold never exceeds `maxCycles`; **fail-closedness:** `dirty ∨ branch=main ∨ ledgerError` always stops before any step is emitted |
| 3 | `packages/agentic-workflow/src/runner/risk-tiers.mjs` — `classifyTier()` (:247), `sizeTierOf()` (:224), plus `capabilities.mjs`'s `analyseSource/destructiveOf` (805 lines, pure text analyser) | `…/runner/risk-tiers.ts` (+ `capabilities.ts`) | Pure by its own contract: "no clock, no environment, no network, no git"; ambiguity escalates upward (fail-closed) | Vocabulary imported from `@gtrabanco/agentic-workflow-schema` (published const, not I/O) | **Direct verification** of `classifyTier` over a corpus of fixture paths; the `HIGH_RISK_PATHS` regex table (:86) and the extensions sets (:60) become the model's data | ≥ 2 paths per signal group (auth/security/ci/publish covers the 4 named surfaces), ≥ 1 unknown-extension path (the fail-closed branch), ≥ 1 comment-only JS file, ≥ 1 prose file — **minimum 4 shapes** so the escalation waiver is exercised | **Fail-closed escalation:** `□ ∀f: unknown(f) ⇒ tier ≥ standard ∧ tier ≠ passive` — an unprovable path never lowers the tier; and **monotonicity:** adding a path never lowers the verdict; and **named-surface totality:** every `high` verdict names ≥1 signal from `RISK_TIER_SIGNAL_KINDS` (the #360 S5 reason _kind_ contract) |
| 4 | `packages/agentic-workflow/src/batch-scheduler/vocabulary.mjs` + `ROADMAP_STATUSES` (`ceremony/roadmap.mjs:24`) + the 5-state order `idea→defined→planned→in-progress→done` (`workflow-status.mjs:112`) — the roadmap **status machine** | `…/runner/ceremony/roadmap.ts`, `…/sensors/workflow-status.ts` | Closed token sets over a 7-token vocabulary; order relation is data, not code | None (pure comparators) | **Abstract model** `tests/formal/roadmap-state.tla.ts`: the transition system `idea→defined→planned→in-progress→done` with `declined/closed` as absorbing, checked against every consumer gate (unit-route, execute-phase own-status, settle) | 7 tokens exhaustive (the whole vocabulary, not a sample) | **No skip transitions:** `□ ¬(jumps from an earlier tier straight to in-progress)` — every reachable path visits each predecessor; **absorbing terminals:** `done`/`declined` have no outgoing edge; **declined is orthogonal:** the gate reads it as a stop, never silently resets |
| 5 | `packages/agentic-workflow/src/runner/turn-contract.mjs` + `open-questions@1` routes (`NEEDS_INPUT_ROUTES = design | unit-lane | init-workspace`) | `…/turn-contract.ts` | The refusal/continuation grid is a small closed state machine (`CONTINUATION_REFUSALS`, `needs-input` route vocabulary in schema) | The mjs carrier spawns `phase-lint` (I/O) but the *router logic* over it is pure | #1053's own candidate ("turn-contract protocol — today the exact surface where nobody can enumerate exhaustively"); comes naturally as abstract `tests/formal/needs-input.tla.ts` | ≥ 2 routes × ≥ 2 refusal kinds (≥ 4 states) | **Route totality:** every refusal resolves to exactly one route in `NEEDS_INPUT_ROUTES` ∪ `none`; **no dead-end:** a continuation with `Decision: open` never returns exit 0 |

English-only committed artifacts: this report's stray multilingual fragments
`□` and `⇒` in the invariant cells render as ASCII (`always`, `implies`) when the pilot commits land — recorded here so the first unit that touches this note repairs it.

BORROWED from the toy model's advice and the tool's own ceiling (`number` =
−3..3, arrays ≤ 3 in the tool's default normalization — #1053 already records
this AKa): for batch-scheduler, 3–6 issues × 1–3 files each (≤ 10²⁰ states fit
comfortably); for `decide`, the state vector is 18 booleans + counters (≈2¹⁸ ≈
260k states — the same order as the published 282k-state two-phase-commit run,
2.0 s on TLA-ts's own table). `[HYPOTHESIS — MEASURE IN PILOT]`: the real
run-times here are conjecture until the pilot logs them.

### What stays in `bun test` (the boundary)

- Anything with **clock, network, git or filesystem** — the I/O shells
  (`sense()`, `makeAct()`, `readOneIssue`, the `gh` spawn layer). Model-checked
  logic must be procedure-pure; the seams (`options = {}` injectors) stay as tests.
- **Property-formation** checks that defend *formatting* (skill-lint SL-01…09,
  secret-scan) — pattern-class, not state machines; fuzz/property harnesses
  (#812's corpus) are the right tool, already in place.
- The **publish/AOT/sha** gates — integration, not logic.
- Every `*.test.mjs` suite: the red-first sibling rule keeps every new script's
  suite first; a formal model is *evidence beside* the suite, never a suite
  replacement. `bun test` remains the only gate the lane trusts (TLA verdicts
  carry `unit evidence, never a gate`, matching #1053).

---

## 3. Skill-eval design — deterministic assertions, cheap-fleet matrix

### 3.1 The assertion layer (no LLM judge)

The validator is a JS module in `tests/evals/assert/` that imports from
**`@gtrabanco/agentic-workflow-schema`** (workspace dep, MIT, already installed)
and asserts the *published* machines directly:

| Asserted value | Source const (schema pkg) / grammar | Where it bites |
|---|---|---|
| Gate rejection traces | `GATE_REJECTION_TYPES` = `dependency, status, phase-lint, path-protection, stale-or-missing-receipt, stale-unit-doc` | an eval answer carrying a trace must name a type **from the vocabulary** — anything else fails |
| Gate receipts | `GATE_RECEIPT_VERDICTS` (`pass/fail/degraded`), `GATE_CHECK_STATUSES` | crafted receipt evaluations |
| Triage | `TRIAGE_VERDICTS`, `TRIAGE_CRITERIA_PROVENANCE` | triage-issue scripted runs |
| Reviews | `ADVERSARIAL_VERDICTS` (`kill/confirm`), `FINDINGS_TABLE_SEVERITIES` (`BLOCKER/CRITICAL/WARNING/SUGGESTION`), `FINDINGS_TABLE_IMPACTS` | review-change outputs |
| Roadmap machine | `ceremony/roadmap.mjs`'s 7-token `ROADMAP_STATUSES`; skip-logic from the own-status gate | route proposals |
| Batch plans | `BATCH_PLAN_SCHEMA` (`batch-plan@4`), `BATCH_REASON_KINDS`, `BATCH_FINDING_CODES`, `BATCH_SIZE_HINTS` — validated against `batch-plan.schema.json` with `ajv` (already a schema dep) | batch-scheduler scripted runs |
| Skill prose shapes | `→ Next:` fence grammar (skill frontmatter contract), `open-questions@1` field block (TURN_CONTRACT.md), `delivery-condition@1` rows (ISSUE_PROCESS.md:338), SL-01…09 screen checks (the shipped `screenSkillTree`) | whether the skill text still steers the model to the *machine-shaped* exit |

Output parse: `is-json` first, then one `javascript` assert per contract. Every
verdict is **byte-reproducible**: temperature 0, fixed seed, `enable_thinking:
false` — the same protocol the November/December harnesses already recorded, per
arXiv:2603.04417's finding that even temperature-0 runs are stochastic draws,
which is exactly why the *judge* must be deterministic code, not a second model.

### 3.2 The model matrix

| Slot | Model | Role | When it runs |
|---|---|---|---|
| **Gate (frequent)** | `nan/qwen3.6` (35B/3B-A3B, unlimited row per pi-nan README) | the structural-ambiguity tripwire: does the *weakest fleet member* still exit through the machine grammar | every push/PR touching a `SKILL.md` in the matrix |
| **Control (strong)** | `nan/glm5.3-flash` + `nan/deepseek-v4-flash` | the discriminating control: strong model on the same fixture in parallel | same push, **always for a red fixture** (`[HYPOTHESIS — MEASURE IN PILOT]` for cost — speculate ≤ 2.2 nan-credit/campaign day, mirroring the Nov-28 run's 2.2-credit cost on 112 calls) |
| Decision rule | both red = **skill defect** (instruction ambiguity — fold as `fix-now`); qwen-only red = **floor-capacity caveat** (golden-fixture "any model" promise intact for the contract); strong-only-red never gates | from floor-vs-frontier evidence in the capability fixture |

The fleet/decision-rule is the *same* shape proven in
`2026-11-28-review-on-slices-ab` and `2026-12-16-review-recall-eval` — no new
methodology is being invented; the reproductions are third-party-readable.

### 3.3 Scope: five evaluated skills (pilot)

`triage-issue` (224 lines), `unit-lane` (402), `execute-phase` (391),
`review-change` (320), `batch-scheduler` (executor side — the batch-plan
envelope consumer). Selection rationale: each carries a *machine-verifiable*
exit contract (a schema const or a published fence grammar mirrors its
output), and three of them are the executor path the golden fixture already
targets. Each skill gets one issue; none of the five skills is *edited by*
this work (read-only fixtures).

---

## 4. In-Scope / Out-of-Scope matrix

| | **In scope (project)** | **Out of scope (product / distribution)** |
|---|---|---|
| TLA-ts | `tests/formal/*.tla.ts` directory under repo tooling; a manual template job; models as unit evidence; the interval-interleaving matrix against #1045's TS conversions | no skill, no `template/`, no shipped gate, no new gate inventory row, no crate dependency added, no runtime dependency in any published package, no `SKILL.md` word, no doc in `template/` |
| Promptfoo | `tests/evals/` with `promptfooconfig.yaml` + the deterministic assert module in JS (workspace dep); manual/CI job that runs on skill-bearing pushes; `ATTRIBUTION.md` + README §References row updates in the same PR | no `llm-rubric` gating, no red-team prompt distribution to `template/`, no provider endpoints in any shipped package, no model names in any `SKILL.md`, no eval fixture shipped to target installs |
| Both | `docs/research/` notes; this file; ATTRIBUTION ledger rows with `idea adapted` vs `evidence only` correct | **Any academic citation inside `SKILL.md`** — skill files keep token budgets; the bibliography lives only in `docs/research/` and `ATTRIBUTION.md` and README §References (per the strict rule in this session's charter) |

---

## 5. Decision table → where each row lands (deliverable 1)

`Design Decision` → `Evidencia` → `Repo-replicable Metric` → `Docs Destination`

| Design Decision | Evidence (paper / industrial / benchmark) | Repo-replicable Metric | Docs Destination |
|---|---|---|---|
| Model-checked *states* applied to `batch-scheduler`'s pure core, verdicts as unit evidence (never a gate) | Newcombe et al., CACM 2015 (DynamoDB 35-step data-loss bug); tla-ts conformance 95.88 % + 2×–2.4× TLC on self-reported benchmarks | the `tests/formal/batch-scheduler.tla.ts` run logs distinct-states + wall-time on this repo's own specs, pasted into the pilot unit doc; success = ≥1 violation not found by the existing batch-scheduler suites (`packages/agentic-workflow/test/` + the fixture-driven scheduler cases), or the honest empty verdict (a recorded research null) | ATTRIBUTION.md row (`idea adapted`, `#1053`) + this note; no README change |
| Model the *evaluation harness* itself as pure `decide()` before the server needs it | same Newcombe et al. 2015 + #1053/#1054 fork | `scripts/unit-cycle.ts` pilot run: distinct states ≈ 2¹⁸ order, wall-time logged | ATTRIBUTION.md row (`idea adapted`, same issue) |
| Eval assertions are deterministic JS importing schema consts, never `llm-rubric`, never model-as-judge | Wataoka arXiv:2410.21819 (self-preference 0.52); Jin & Chen arXiv:2603.00539 (over-correction); arXiv:2603.04417 (temperature-0 instability) + GroundEval arXiv:2606.22737 (trace-observable deterministic judging) + Google-flaky ICSE'20 (flaky judges are CI poison) | `tests/evals/assert/*.mjs`: each assert imports exactly one schema const; `grep 'type: llm-rubric' tests/evals/` returns empty — an enforceable AC | ATTRIBUTION.md row (`idea adapted`) + README §References: Wataoka + Jin & Chen (J&C already there) + 2603.04417 + GroundEval 2606.22737 |
| Cheap-vs-strong on the same fixture, strong only as control (not default caller) | `[2026-11-28-review-on-slices-ab]` (qwen3.6 7/8 slices vs glm/deepseek 8/9); `[2026-12-15-model-capability-fixture]` (floor byte-exact, frontier violates 3+ contracts) | per-run `results/all-calls.csv` rows carrying provider, tier, tokens — same columns the Nov-28 CSV already uses | ATTRIBUTION.md row (`evidence only`, extend the existing #753 row) |
| Eval runs gated on **skill-adjacent pushes only** (path filter), temperature 0 + fixed seed | arXiv:2603.04417 + the repo's own Nov/Dec run protocol (temperature 0, fixed seeds, `enable_thinking:false`) | workflow job `paths:` filter; rerun-twice key-spread < 1 GT-id (the Nov-28 tolerance) | this note + the eval issue body |
| Formal models live beside pure modules under `tests/formal/`, exactly one directory, excluded from `run-root-suite`'s top-level scan | tla-ts's own `.tla.ts` suggestion; #1053's already-scoped model separation | `scripts/run-root-suite.mjs: suites()` only reads top-level `*.test.mjs` — a `tests/formal/` subdirectory is structurally invisible to the gate; `find tests/formal -type d` = 1 | this note + the TLA issue body |
| `[HYPOTHESIS — MEASURE IN PILOT]` — formal model-checking catches a defect on *this* tree that suites missed (else archive as research) | no published evidence for this repo; #1053 already names both exits | the pilot unit doc's verdict section names either the found violation or the honest null | #1053's own "why now" |
| `[HYPOTHESIS — MEASURE IN PILOT]` — qwen3.6 flags ≥ 1 real skill ambiguity per quarter; per-quarter credit cost ≤ 5 nan credits | internal only (two past harnesses as precedent) | `tests/evals/results/*.csv` with per-run credits | the eval pilot issue's Log |

**README §References additions** (each new row carries its own one-line
justification, in the file's existing style):
- + Wataoka arXiv:2410.21819 (`self-preference 0.52`)
- + "Same Input, Different Scores" arXiv:2603.04417 (`judge instability at temperature 0`)
- + GroundEval arXiv:2606.22737 (`deterministic judge as the CI-usable form`)
- + Newcombe et al. CACM 2015 (`formal methods at AWS`)
- + Memon et al. ICSE 2020 (flaky tests, CI non-blocking rule)
- + tla-ts repo + Promptfoo repo as the *Incorporated projects & tools* table rows in ATTRIBUTION.md (both `idea adapted` — no bytes vendored; the provenance-header rule applies only when bytes are copied, and nothing is copied here)

**Wording-debt rows (honesty):**
1. The README §References line citing **arXiv:2505.06177** as a determinism
   anchor describes **FSE '26 fuzz-harness-degradation content**; the
   "network/wall-clock/randomness" phrasing is our synthesis. Optional fix in
   the same ATTRIBUTION PR: re-anchor to 2603.04417 + GroundEval while keeping
   2505.06177's own (correct) reading: *validators degrade unmaintained*.
2. tla-ts's 95.88 % / 2× numbers stay labelled **author-self-reported** in every
   artifact that quotes them (ATTRIBUTION.md row wording does this).

---

## 6. Issue payloads — FILED (#1066–#1071 + the #1053 comment)

A parallel author-issues pass and this session both rendered drafts into
payloads; the single canonical carrier is **`issues/`** in this folder, whose
`RUNBOOK.md` now records the FILED state: the harness (#1066, blocked-by
#1042), the three pilots (#1067–#1069, blocked-by #1066), the TLA-ts pilot
(#1070, blocked-by #1053 + #1045 + #1042, bun-first recipe) and the optional
wording repair (#1071, independent). The Bun runtime-finding comment is live on
#1053 (comment 7890400392). A parallel-filing collision (#1061–#1065, filed
seconds apart by the other session) was resolved by closing those five with
locator comments to the survivors — the incident and its lesson are recorded in
the RUNBOOK and in issue #1066's comment trail.

## 7. Sequencing and blocking graph

```
                    (project-only infra — no releases, no gate inventory changes)

 #1042 (toolchain decisions)──────┐
                                  ├──► Issue 5 (TLA-ts pilot + CI isolation)
 #1045 (crate → strict TS)────────┤      └── blocked-by #1053 (frame) / blocks #1054 re-eval
 #1053 (TLA umbrella)─────────────┘

 #1042 (toolchain decisions)──────┐
                                  ├──► Issue 1 (eval harness setup, ATTRIBUTION+README)
 (no TS blocker — tests may land .mjs and convert inside #1045 P12)   │
                                  ├──► Issue 2 (triage + unit-lane pilot)
                                  ├──► Issue 3 (execute-phase pilot)
                                  └──► Issue 4 (review-change + batch-scheduler pilot)
```

Issue 2–4 are file-disjoint from Issue 5 and from each other (their `##
Surfaces` cells share the lane keys `scripts` + `docs` — the planner serializes
same-lane issues, so these run as one lane or sequentially unless
`batchScheduler.surfaces` declares finer keys; their real disjointness is the
file claims each AC names, which is what `--infer-surfaces` records per issue).

---

## 8. Green-light record — EXECUTED (2026-12-20)

- The owner's go: "Entonces sí, ejecuta los payloads" + "Pon el comentario en
  #1053 también". Executed same day:
  comment → #1053 (7890400392); issues #1066–#1071 per the RUNBOOK, native
  blocked-by verified via GraphQL; the #1061–#1065 collision closed as
  duplicates-back-to-survivors.
- Sub-decisions resolved in the filed bodies: repeat count = 2 (protocol row,
  not review policy); payload 6 = separate independent issue; payload 5 =
  sibling issue with bun-first recipe and Node-26 fallback.
- Remaining work begins at #1066's Phase 0 (re-derive on `main`), gated by the
  #1042 toolchain decisions per its native blocker.
