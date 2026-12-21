### Phase 0 — Re-explore `main` (mandatory before implementing)

Re-read `skills/review-change/SKILL.md` (`adversarial-verdict@1` block),
`packages/agentic-workflow-schema/src/batch-plan.ts` (`BATCH_REASON_KINDS`,
`BATCH_FINDING_CODES`, `BATCH_SIZE_HINTS`) and
`batch-plan.schema.json`; and
`docs/research/2026-12-16-review-recall-eval/harness/corpus.json` to confirm
the committed corpus is still the right ground truth. Drift ⇒ re-scope
before writing. Fixtures remain read-only against both skills.

---

## Goal

The fourth pilot pair: `review-change`'s adversarial-verdict envelope and
`batch-scheduler`'s `batch-plan@4` envelope, asserted mechanically — so the
review pack and the parallel-batching contract are scored on every future
skill push against committed history, not prompt-author taste.

## Business value

The recall eval measured per-layer recall on the shipped review skill from a
committed corpus (20-stage answer keys, 137–140 findings); this suite reuses
that corpus verbatim so results are comparable across quarters and the
hypothesis (does the cheap gate catch real ambiguities?) accumulates
evidence instead of anecdotes.

## In scope

- `review-change` fixtures from the recall eval's committed corpus
  (`corpus.json`); outputs asserted: `adversarial-verdict@1` shape against
  `ADVERSARIAL_VERDICTS`/`_REFLECTOR_VERDICTS`/`_STABILITY`; severity column
  ∈ `FINDINGS_TABLE_SEVERITIES`; findings' file/line resolve to real repo
  paths in the corpus.
- `batch-scheduler` executor-side runs: ajv validation against
  `batch-plan.schema.json` (`batch-plan@4`) + enum membership for
  `BATCH_REASON_KINDS` / `BATCH_FINDING_CODES` / `BATCH_SIZE_HINTS`;
  malformed plans red.
- Review philosophy is inherited, never reinvented: verdicts use the shipped
  `adversarial-verdict@1` triad (`kill|confirm`, reflector `keep|drop`,
  stability `stable|unstable` per issue #358 / CIVER); `unstable` rows are
  re-scoped before persisting exactly as the shipped ladder orders; and any
  fixture re-run of a review surface cites a `REVIEW_DUE_REASONS` value —
  the harness repeat counter never triggers re-review (harness QA ≠ review
  policy).
- Both model arms on the same fixture pair; CSVs carry the recall eval's
  column set so the runs stay comparable.
- `[HYPOTHESIS — MEASURE IN PILOT]`: qwen/strong disagreement rate on
  adversarial-verdict runs (the number future reviewer-ladder recuts read).

## Out of scope

- Editing either skill; new schema vocabulary; LLM-judged layers;
  product/template surfaces; re-running the recall eval itself (that harness
  has its own carrier).

## Surfaces

- tests
- docs/research (results CSV, cross-referenced with the recall eval report)

## Acceptance criteria

1. `adversarial-verdict@1` outputs parse; the full triad asserted — verdicts
   ∈ `ADVERSARIAL_VERDICTS` (`kill|confirm`), reflector ∈
   `ADVERSARIAL_REFLECTOR_VERDICTS` (`keep|drop`), stability ∈
   `ADVERSARIAL_STABILITY_VERDICTS` (`stable|unstable`); severity
   ∈ `FINDINGS_TABLE_SEVERITIES`; corpus file/line references resolve.
2. `batch-plan@4` outputs pass ajv against `batch-plan.schema.json`; every
   enum-typed field ∈ its schema const; a malformed plan reds.
3. Both arms run; per-layer recall logged in the recall eval's column set.
4. The disagreement-rate hypothesis row is recorded in the unit doc's Log on
   first run.
5. The PR diff touches zero skill files (read-only fixtures only).

## Dependencies

| relation | issue | why |
|---|---|---|
| blocked-by | #1066 (skill-eval harness) | Needs the assert module, provider matrix and trigger wiring. |

*Native `blocked-by`: the harness issue (added at creation).*

## Open questions / risks

- The recall corpus predates any post-eval skill wording; where wording
  drifted, the fixture decides with the corpus (committed history wins) and
  the drift itself is reported as a candidate finding, not silently patched.

## Pre-submission checks

- [x] I checked the ROADMAP — this is not already planned under a different number.
- [x] I read AGENTS.md and the relevant docs for this area.
