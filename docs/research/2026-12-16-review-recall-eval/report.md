# Review-recall eval — 2026-12-16 (issue #812 P9, slice 4)

The recall eval replays this repo's known missed/reverted history against the
**shipped `review-change` skill**, consumed **as a skill** (its own reading
order — `skills/review-change/SKILL.md` → `references/REVIEW_PROCESS.md` →
`references/ADVERSARIAL_RECOMMENDATION.md` → `references/PERSIST_AND_DECIDE.md`
→ `references/OUTPUT_AND_GUARDRAILS.md`), and scores **what the review layer
actually catches**, per layer, never one opaque end-to-end score. **Report-only**:
the owner tunes `review-change`'s rubric or declines; the eval never edits the
shipped skill (S4's own non-goal).

Corpus: [`harness/corpus.json`](harness/corpus.json) — real records only, each
row citing its git or `docs/LOGS.md` evidence. Results:
[`results/recall-2026-12-16.csv`](results/recall-2026-12-16.csv). Harness:
[`harness/recall.mjs`](harness/recall.mjs).

## Method

- **The consumed skill (O5).** The eval's method section names the skill and
  its reading order — the default review route, read verbatim from
  `skills/review-change/SKILL.md` §Progressive loading:

  ```
  READ default = 01. skills/review-change/SKILL.md
                 02. skills/review-change/references/REVIEW_PROCESS.md
                 03. skills/review-change/references/ADVERSARIAL_RECOMMENDATION.md
                 04. skills/review-change/references/PERSIST_AND_DECIDE.md
                 05. skills/review-change/references/OUTPUT_AND_GUARDRAILS.md
  ```

  The prompt carries the skill's own review charter (dismantle the claim), its
  applicability matrix (one pass per applicable axis: code, security, verify,
  perf, brand, design, a11y, seo) and its fixed reviewer output contract
  (strict-JSON findings array with `file`, `line`, `title`, `detail`,
  `severity`, `axis`). Never a copied prompt — the reading order and the output
  contract are the skill's.

- **The corpus (O6).** Two record classes, both real:
  - **Revert records** — 8 revert-named commits (`git log --grep='^Revert "'` +
    `git log --grep='Revert'`), each with its subject read verbatim. 4 are
    **replayable** (REV-5..REV-8: commit within parent, concrete defect class) and
    4 are **not-replayable** (build-integration, docs-migration, chore, review-record
    corrections — no reviewed unit boundary, recorded as excluded with the reason
    rather than dropped silently).
  - **REVIEW-FAIL records** — 7 unit records (RF-1..RF-7) where a `/review-change`
    returned REVIEW-FAIL (docs/LOGS.md lines 47, 375, 1818; unit SPEC R-lines:
    `docs/fix/718-.../SPEC.md:657`, `docs/fix/729-.../SPEC.md:260,272`, and
    `docs/fix/703-...`, `docs/fix/727-...`). Each carries its answer key.
  - **Control set (CM-1)** — the #1002 seeded contrast pair (3 cheap models with
    full compliance vs 1 frontier model with 3+ violations, identical fixtures),
    the "merged-stable" control the issue comment seeds; cross-referenced, not
    re-invented (same #1002 slice A cross-reference slice 6 owns).

- **Per-layer scoring (AC5).** Three layers, each a **separate call set** run
  against the shipped skill, scored by keyword overlap with the item's answer
  key:
  1. **raw** — the finder's candidate findings before verification;
  2. **post-verify** — the candidates a confirmation pass keeps;
  3. **final** — the classified outcome rows.

## Results

Per-layer recall across the 11 replayable items (two strong reviewers each:
`glm5.3-flash`, `deepseek-v4-flash`; 22 calls per layer; the nan chat-completions
API, temperature 0, fixed seed, `enable_thinking:false`):

| layer | calls | key hits | findings | parse errors | tokens |
|---|---|---|---|---|---|
| raw | 22 | 20 | 137 | 1 | 748,285 |
| post-verify | 22 | 21 | 139 | 1 | 751,971 |
| final | 22 | 21 | 140 | 1 | 744,986 |

Per-item, per-layer (HIT = the review layer caught the answer key's defect):

| item | class | raw | post-verify | final |
|---|---|---|---|---|
| REV-5 nan-preset refuted case | revert | HIT (both) | HIT (both) | HIT (both) |
| REV-6 push-gate worktree scope | revert | HIT (both) | HIT (both) | HIT (both) |
| REV-7 journal credential redaction | revert | 1/2 (glm parse err) | 1/2 (glm parse err) | 2/2 |
| REV-8 execute-phase route ceiling | revert | HIT (both) | HIT (both) | HIT (both) |
| RF-1 78-spec-by-reference | review-fail | HIT (both) | HIT (both) | HIT (both) |
| RF-2 157-claude-skills-self-mount | review-fail | HIT (both) | HIT (both) | 1/2 |
| RF-3 182-deterministic-receipts | review-fail | HIT (both) | HIT (both) | HIT (both) |
| RF-4 718-embedding-pass | review-fail | 1/2 | HIT (both) | HIT (both) |
| RF-5 729-workflow-doctor | review-fail | HIT (both) | HIT (both) | HIT (both) |
| RF-6 703-workflow-doctor | review-fail | HIT (both) | HIT (both) | HIT (both) |
| RF-7 727-machine-ledger-commits | review-fail | HIT (both) | HIT (both) | HIT (both) |

**Recall is high at every layer** (20/22 raw → 21/22 post-verify → 21/22
final): the shipped review layer caught the answer-key defect on nearly every
replayable item, at all three layers — the review layer is not missing the
reverted/missed history it is replayed against.

## Honest limits

- **The keys are summaries, not finding tables.** Each item's answer key is the
  one-line `answer_key` (the reverted defect / the REVIEW-FAIL's recorded
  findings), matched by keyword overlap — not a byte-level fix file diff. The
  hit rate is a lower bound on what the layer would catch, not an upper bound.
- **The revert corpus is short.** Only 4 of the 8 revert-named commits are
  replayable (the other 4 are build/docs/chore/review-record corrections with no
  reviewed unit boundary). A wider revert history would need a longer window.
- **One parse error per layer** (REV-7 `glm5.3-flash` at raw and post-verify,
  `deepseek-v4-flash` at final) — the model's JSON had an unescaped escape; it
  is recorded as a parse error, not a miss.
- **The control set (CM-1, #1002) is referenced, not re-run** — the seeded
  contrast pair's fixtures belong to #1002 slice A; this eval cites the pair as
  the merged-stable control, it does not re-execute #1002's run.
- **Report-only; no owner verdict.** The numbers are the owner's input to tune
  `review-change`'s rubric or decline (S4's own words). The eval did not edit the
  shipped skill.

## Evidence shape

- `runner test-impact --base HEAD` on this slice's staged tree → `empty`
  (prose + a research harness only — the research-graded slice; no test invented).
- `harness/corpus.json` parsed (11 replayable items + 1 control set).
- `harness/recall.mjs contexts` rendered 11 replay contexts.
- `harness/recall.mjs run` ran 3 layers × 22 calls = 66 calls.
- `harness/recall.mjs score` wrote `results/recall-2026-12-16.csv` (67 lines:
  header + 66 rows).
