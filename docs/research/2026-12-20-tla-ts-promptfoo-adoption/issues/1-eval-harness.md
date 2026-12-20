### Phase 0 — Re-explore `main` (mandatory before implementing)

Before any step: re-read the tree. Verify `GATE_REJECTION_TYPES` /
`TRIAGE_VERDICTS` / `ADVERSARIAL_VERDICTS` / batch-plan vocabularies still
export from `packages/agentic-workflow-schema/src/`, that the fence grammars
(`→ Next:`, `open-questions@1`, `delivery-condition@1`) and the SL-01…09
`screenSkillTree` engine are unchanged in shape, and that no compatible
harness has landed on `main` meanwhile. If the baseline drifted, re-scope
this issue before writing a byte.

---

## Goal

A deterministic skill-eval harness under `tests/evals/` that scores skill
output contracts on every skill-bearing push: the decision layer is plain JS
asserting the *published* schema consts and fence grammars, never an LLM
judge; the model matrix pairs the fleet's cheapest gate model with strong
controls on the same fixtures.

## Business value

Reporting-eval literature shows LLM judges are structurally unreliable as
gates — Wataoka et al. (arXiv:2410.21819, self-preference 0.52), Jin & Chen
(arXiv:2603.00539, over-correction), and "Same Input, Different Scores"
(arXiv:2603.04417, score instability even at temperature 0). Deterministic
asserts make the gate CI-usable (GroundEval, arXiv:2606.22737) because a
flaky judge converts the board into human-hold noise (Memon et al., ICSE
2020 — Google removes non-deterministic tests from the blocking path). The
repo's own November/December harnesses
(`docs/research/2026-11-28-review-on-slices-ab`,
`docs/research/2026-12-16-review-recall-eval`) already proved the protocol
shape; this issue turns it into standing infrastructure.

## In scope

- `tests/evals/` with `promptfooconfig.yaml` (Promptfoo **0.128.0**, MIT,
  engines accept Node 26) as a **workspace-root devDependency only** — never a
  dependency of any published package.
- A deterministic assert module under `tests/evals/assert/` importing only:
  schema consts (`GATE_REJECTION_TYPES`, `GATE_RECEIPT_VERDICTS`,
  `TRIAGE_VERDICTS`, `TRIAGE_CRITERIA_PROVENANCE`, `ADVERSARIAL_VERDICTS`,
  `FINDINGS_TABLE_SEVERITIES`/`_IMPACTS`, batch-plan vocabularies), the three
  published fence grammars (`→ Next:` fences, `open-questions@1`,
  `delivery-condition@1`), and the shipped SL-01…09 `screenSkillTree` engine.
- Two-provider matrix per RESEARCH.md §3.2: gate = `nan/qwen3.6` (unlimited
  row per `packages/pi-nan-agentic-workflow/README.md`); control =
  `nan/glm5.3-flash` + `nan/deepseek-v4-flash`. Decision rule: both-red ⇒
  skill defect; qwen-only-red ⇒ floor-capacity caveat (golden-fixture promise
  intact); strong-only-red never gates.
- CI/local trigger **only** on `skills/**/*.md` path changes, plus
  `workflow_dispatch`; per-run credits, tokens and wall-time recorded to
  `tests/evals/results/<date>-<skill>.csv`.
- Attribution rows (Wataoka, 2603.04417, GroundEval 2606.22737, Newcombe CACM
  2015, Memon ICSE 2020; Promptfoo as an incorporated-tools row) land in
  `docs/research/ATTRIBUTION.md` + README `## References` **in the same PR**.

## Out of scope

- Any `llm-rubric` / model-as-judge gating (the deterministic layer owns all
  green/red decisions).
- Any citation inside a `SKILL.md`; any change to a `SKILL.md` (this work is
  (this work is
  read-only on skills); any surface under `template/`; any shipped-package
  dependency; any new gate-inventory row.

## Surfaces

- tests
- scripts (only if a thin launcher is needed — prefer keeping it inside `tests/evals/`)
- docs/research (ATTRIBUTION.md + README §References rows, same PR)

## Acceptance criteria

1. `tests/evals/assert/` imports only schema consts + the three fence-grammar
   parsers + `screenSkillTree`; `rg 'type: llm-rubric' tests/evals/` exits
   empty **and a test pins that absence**.
2. `promptfooconfig.yaml` declares the two-provider matrix; `npx promptfoo
   eval` red/green is reproducible in CI with an artifact.
3. Trigger is paths-filtered to `skills/**/*.md` (+ `workflow_dispatch`);
   results land in `tests/evals/results/<date>-<skill>.csv` with provider,
   tokens, wall-time, credits per run.
4. Rerun stability (harness QA, never review policy): temperature 0, fixed
   seed, `enable_thinking: false`; two back-to-back runs of the same fixture
   produce byte-identical verdicts or a recorded delta ≤ 1 GT-id (the Nov-28
   tolerance). The repeat count is a measured harness-protocol row, not a
   review-ladder rule — re-reviewing a change is governed solely by
   `review-due` (`REVIEW_DUE_KINDS` / `REVIEW_DUE_REASONS`), and adversarial
   fixtures assert only the shipped `adversarial-verdict@1` triad
   (kill/confirm · keep/drop · stable/unstable), re-scoping unstable rows
   exactly as the shipped ladder does.
5. Red-first honoured: the assert module ships with its red commit *before*
   the harness (IR4).
6. The PR's diff touches **zero skill files**; every new citation exists only
   in `docs/research/ATTRIBUTION.md`, README `## References`, and this
   research note.
7. `[HYPOTHESIS — MEASURE IN PILOT]` recorded in the unit doc: per-quarter
   credit cost (≤ 5 nan-credits conjectured) and first real ambiguity caught.

## Dependencies

| relation | issue | why |
|---|---|---|
| blocked-by | #1042 | Bun 1.5.0 audit — D1/D2 toolchain decisions configure the assert module's runtime and the job runner; must settle first. |
| Related | #1045 | No hard blocker: the assert module may land as `.mjs` under `tests/`; when #1045's P12 reaches this suite, the module converts inside that unit's PR (no parallel conversion, IR6). |

*Native `blocked-by`: #1042 (added at creation via `addBlockedBy`; the native
relationship is authoritative).*

## Open questions / risks

- Repeat count fixed at 2 — a recorded harness-protocol row, explicitly not
  a review-policy decision (re-review stays governed by `review-due`).
- Control-run cost on red fixtures (~2.2 nan-credits/day extrapolated from
  the Nov-28 run's 112 calls) — hypothesis to measure, not evidence.
- Provider endpoints/names must stay out of any shipped package — enforced by
  AC 6's zero-skill-file diff check.

## Pre-submission checks

- [x] I checked the ROADMAP — this is not already planned under a different number.
- [x] I read AGENTS.md and the relevant docs for this area.
